# SIE – Frauen finden Frauen

App, mit der Frauen in ganz Österreich Ärztinnen, Therapeutinnen und Dienstleisterinnen finden – mit Filter nach Sprache, Kasse, Öffnungszeit und Bezirk.

**19 App-Sprachen:** Deutsch, English, Türkçe, Bosanski, Hrvatski, Srpski, Shqip, Français, Italiano, Kurdî, Polski, Română, Русский, Slovenčina, Čeština, Magyar, Español, العربية, فارسی. Beim ersten Start wählt man die Sprache, später unter „Ich → App-Sprache“. Arabisch und Persisch laufen von rechts nach links. Die Texte stehen in `web/lang/<sprache>.js` und lassen sich dort leicht ändern.

**Meine Ärzte:** Praxen aus der Suche mit dem Herz speichern und eigene Ärzte selbst eintragen (mit Fachrichtung, Telefon, Adresse, Sprachen und Notiz), nach Fachrichtung sortiert. Bleibt nur auf dem Handy, nichts geht an die Datenbank.

**Alle Fachrichtungen:** Antippen eines Bereichs öffnet die Liste der Fachrichtungen (27 bei Ärztinnen, dazu Zahn und Therapie).

**Sortieren** der Ergebnisse: nach Nähe (fragt nach dem Standort), nach passender Sprache, geöffnete zuerst oder nach Name.

Ein Code, zwei Wege:

- **Web-App** (Ordner `web/`) – läuft in jedem Browser, auch auf dem iPhone
- **Android-APK** – GitHub baut sie automatisch aus demselben `web/`-Ordner

Ohne Schlüssel läuft die App im **Beispiel-Modus** mit drei klar markierten Beispiel-Praxen. So kannst du sie sofort testen.

---

## Woher kommen die Praxen?

- **OpenStreetMap** (gratis, ohne Schlüssel): Bei jedem Build holt `scripts/osm-import.js` alle Praxen in Österreich und behält nur jene, die **laut Name** von einer Frau geführt werden (z. B. „Dr.in“, „Ärztin“, weiblicher Vorname). In der App sind sie mit „Frau laut Name“ markiert. Die Statistik steht im Actions-Lauf als Hinweis.
- **Eigene Datenbank** (Supabase): geprüfte Einträge mit grünem Häkchen.
- **Ärztekammer**: Sobald die Datei da ist, kommt ein eigener Import dazu.

## 1. Auf GitHub hochladen → APK bekommen

1. Neues Repository anlegen (z. B. `SIE-App`).
2. **Den ganzen Inhalt dieses Ordners** hochladen, also `web/`, `android/`, `supabase/`, `.github/`, `.gitignore` und `README.md`.
   Wichtig: Der Ordner `.github` ist versteckt. Beim Hochladen im Browser mitziehen!
3. Reiter **Actions** → „APK bauen“ läuft von selbst (dauert ca. 3–5 Min.).
4. Fertigen Lauf öffnen → unten bei **Artifacts** → `SIE-App-APK` herunterladen → entpacken → `SIE-App.apk` installieren.

Die APK ist immer mit demselben Schlüssel signiert (`android/app/sie.keystore`). Updates lassen sich also einfach drüber installieren.

## 2. Eigene Datenbank (Supabase, gratis)

1. Auf supabase.com ein Projekt anlegen.
2. **SQL Editor** → New query → Inhalt von `supabase/datenbank.sql` einfügen → **Run**.
3. **Project Settings → API**: die „Project URL“ und den „anon public“-Schlüssel kopieren.
4. Beides als **GitHub-Secrets** eintragen: Repo → Settings → Secrets and variables → Actions → *New repository secret*: `SUPABASE_URL` und `SUPABASE_ANON_KEY`. (Nicht in `web/config.js` schreiben – das Repo ist öffentlich.)

**Einträge anlegen:** Table Editor → `anbieterinnen` → Insert row.

- `kategorie`: `aerztin`, `zahn`, `therapie` oder `dienst`
- `fachrichtung` (leer = allgemein):
  - aerztin: `allgemein` (Hausärztin), `frauen` (Gynäkologie), `kinder`, `augen`, `haut`, `hno`, `innere`, `kardio`, `gastro`, `endo` (Hormone/Diabetes), `lunge`, `nephro` (Niere), `rheuma`, `neuro`, `psych`, `kjpsych` (Kinder- & Jugendpsychiatrie), `ortho`, `unfall`, `chirurgie`, `plastisch`, `uro`, `onko`, `radio`, `labor`, `schmerz`, `physmed`
  - zahn: `kfo` (Kieferorthopädie), `kieferchir`, `kinderzahn`
  - therapie: `psycho`, `klinpsych` (Klinische Psychologie), `physio`, `hebamme`, `ergo`, `logo`, `diaet`
  - dienst: `friseur`, `kosmetik`, `fahrschule`, `anwalt`, `steuer`, `fitness`
- `sprachen`: z. B. `{Türkisch,Deutsch}`. Erlaubt sind Türkisch, Deutsch, Bosnisch, Kroatisch, Serbisch, Arabisch, Englisch, Albanisch, Französisch, Italienisch, Kurdisch, Persisch, Polnisch, Rumänisch, Russisch, Slowakisch, Spanisch, Tschechisch, Ungarisch.
- `kassen`: z. B. `{ÖGK,BVAEB,SVS}` (auch `Wahlärztin`, `Privat`, `KFA Wien`)
- `lat` / `lng`: Koordinaten. Ohne sie wird der Eintrag nur über den Ortsnamen gefunden.
- `oeffnungszeiten`: z. B. `{"mo":"08:00-14:00","di":"08:00-12:00, 14:00-18:00"}`
- `geprueft` = **true**, sonst ist der Eintrag unsichtbar.

**Vorschläge aus der App** landen mit `geprueft = false` in derselben Tabelle. Prüfen und auf `true` setzen, dann erscheinen sie.
**Fehlermeldungen** stehen in der Tabelle `meldungen`.

## 3. Google Places (mehr Treffer, ungeprüft)

1. console.cloud.google.com → Projekt anlegen → **„Places API (New)“** aktivieren (Abrechnung muss eingerichtet sein, es gibt ein monatliches Gratis-Kontingent).
2. APIs & Dienste → Anmeldedaten → API-Schlüssel erstellen.
3. **Schlüssel einschränken** (wichtig, er steht offen im Code):
   - Anwendungseinschränkung: *Websites*, erlaubt:
     - `https://appassets.androidplatform.net/*` (für die APK)
     - deine Web-Adresse, z. B. `https://sie-app.pages.dev/*`
   - API-Einschränkung: nur *Places API (New)*
4. Schlüssel als GitHub-Secret `GOOGLE_API_KEY` eintragen.
5. Unter Abrechnung → Budgets ein **Budget mit Benachrichtigung** anlegen und in der API unter Kontingente ein **Tageslimit** setzen, damit nie Kosten entstehen können.

Google weiß nicht, ob dort eine Frau arbeitet oder welche Sprache sie spricht. Darum stehen Google-Treffer immer unten unter „Weitere Treffer“ und sind mit „von Google“ markiert. Über „Angaben ergänzen“ können Nutzerinnen sie in deine Datenbank vorschlagen.

## 4. Web-App online stellen (optional)

Den Ordner `web/` z. B. bei Cloudflare Pages hochladen (Upload assets). Fertig.

---

**Signaturschlüssel:** Secrets `KEYSTORE_BASE64` und `KEYSTORE_PASSWORD`. Ohne sie baut GitHub mit einem Einmal-Schlüssel, und Updates lassen sich nicht drüber installieren.

Nach dem Ändern von Secrets: Actions → „APK bauen“ → *Run workflow*. Dann wird die APK mit den neuen Schlüsseln gebaut.
