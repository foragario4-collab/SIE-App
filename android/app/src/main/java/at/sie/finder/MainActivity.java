package at.sie.finder;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/www/index.html";
    private static final String UPDATE_QUELLE = "https://github.com/foragario4-collab/SIE-App/releases/";
    private static final int REQ_STANDORT = 42;

    private WebView web;
    private GeolocationPermissions.Callback standortCallback;
    private String standortOrigin;
    private String wartendesUpdate;
    private volatile boolean updateLaeuft = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#FAF7F5"));
        w.setNavigationBarColor(Color.parseColor("#FFFFFF"));
        int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        w.getDecorView().setSystemUiVisibility(flags);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#FAF7F5"));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setGeolocationEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " SieApp/" + versionsNummer());

        web.addJavascriptInterface(new Bruecke(), "SieNative");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) {
                    return false;
                }
                oeffneExtern(u);
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (hatStandortRecht()) {
                    callback.invoke(origin, true, false);
                } else {
                    standortOrigin = origin;
                    standortCallback = callback;
                    requestPermissions(new String[]{
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                    }, REQ_STANDORT);
                }
            }
        });

        setContentView(web);

        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl(START);
        }
    }

    // ───────── Brücke zur Web-App (nur für die eigene, lokal geladene Seite) ─────────
    private class Bruecke {
        @JavascriptInterface
        public int version() {
            return versionsNummer();
        }

        @JavascriptInterface
        public void updateLaden(final String url) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    starteUpdate(url);
                }
            });
        }
    }

    private int versionsNummer() {
        try {
            PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
            if (Build.VERSION.SDK_INT >= 28) {
                return (int) pi.getLongVersionCode();
            }
            return pi.versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    // ───────── In-App-Update ─────────
    private void starteUpdate(final String url) {
        if (url == null || !url.startsWith(UPDATE_QUELLE) || updateLaeuft) {
            return;
        }
        if (!getPackageManager().canRequestPackageInstalls()) {
            wartendesUpdate = url;
            js("window.sieUpdateStatus && window.sieUpdateStatus('erlaubnis', 0)");
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName())));
            } catch (ActivityNotFoundException e) {
                js("window.sieUpdateStatus && window.sieUpdateStatus('fehler', 0)");
            }
            return;
        }
        updateLaeuft = true;
        new Thread(new Runnable() {
            @Override
            public void run() {
                herunterladen(url);
            }
        }).start();
    }

    private void herunterladen(String adresse) {
        HttpURLConnection c = null;
        try {
            File ordner = new File(getCacheDir(), "updates");
            if (!ordner.exists() && !ordner.mkdirs()) {
                throw new Exception("Ordner");
            }
            final File ziel = new File(ordner, "SIE-App.apk");
            URL u = new URL(adresse);
            int umleitungen = 0;
            while (true) {
                c = (HttpURLConnection) u.openConnection();
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                int code = c.getResponseCode();
                if (code >= 300 && code < 400 && umleitungen < 5) {
                    String ort = c.getHeaderField("Location");
                    c.disconnect();
                    c = null;
                    if (ort == null) {
                        throw new Exception("Umleitung");
                    }
                    u = new URL(u, ort);
                    if (!"https".equals(u.getProtocol())) {
                        throw new Exception("Unsichere Adresse");
                    }
                    umleitungen++;
                    continue;
                }
                if (code != 200) {
                    throw new Exception("HTTP " + code);
                }
                break;
            }
            long gesamt = c.getContentLengthLong();
            InputStream in = c.getInputStream();
            FileOutputStream out = new FileOutputStream(ziel);
            try {
                byte[] puffer = new byte[16384];
                long geladen = 0;
                int n;
                int letzte = -1;
                while ((n = in.read(puffer)) != -1) {
                    out.write(puffer, 0, n);
                    geladen += n;
                    if (gesamt > 0) {
                        int p = (int) (geladen * 100 / gesamt);
                        if (p != letzte) {
                            letzte = p;
                            js("window.sieUpdateStatus && window.sieUpdateStatus('laden', " + p + ")");
                        }
                    }
                }
            } finally {
                out.close();
                in.close();
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    installieren(ziel);
                }
            });
        } catch (Exception e) {
            updateLaeuft = false;
            js("window.sieUpdateStatus && window.sieUpdateStatus('fehler', 0)");
        } finally {
            if (c != null) {
                c.disconnect();
            }
        }
    }

    private void installieren(File apk) {
        updateLaeuft = false;
        try {
            Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".dateien", apk);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
            js("window.sieUpdateStatus && window.sieUpdateStatus('fertig', 100)");
        } catch (Exception e) {
            js("window.sieUpdateStatus && window.sieUpdateStatus('fehler', 0)");
        }
    }

    private void js(final String code) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (web != null) {
                    web.evaluateJavascript(code, null);
                }
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (wartendesUpdate != null && getPackageManager().canRequestPackageInstalls()) {
            String url = wartendesUpdate;
            wartendesUpdate = null;
            starteUpdate(url);
        }
    }

    // ───────── Rest ─────────
    private boolean hatStandortRecht() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void oeffneExtern(Uri u) {
        String scheme = u.getScheme() == null ? "" : u.getScheme();
        Intent i = new Intent("tel".equals(scheme) ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, u);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            String text = "geo".equals(scheme)
                    ? "Keine Karten-App gefunden (z. B. Organic Maps installieren)"
                    : "Keine passende App gefunden";
            Toast.makeText(this, text, Toast.LENGTH_LONG).show();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_STANDORT && standortCallback != null) {
            boolean ok = false;
            for (int r : grantResults) {
                if (r == PackageManager.PERMISSION_GRANTED) {
                    ok = true;
                }
            }
            standortCallback.invoke(standortOrigin, ok, false);
            standortCallback = null;
            standortOrigin = null;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) {
            web.saveState(outState);
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.removeJavascriptInterface("SieNative");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
