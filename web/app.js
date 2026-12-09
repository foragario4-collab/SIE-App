/* SIE – Frauen finden Frauen
 * Eine Web-App (läuft im Browser und als Android-APK).
 * Daten: eigene Supabase-Datenbank (geprüft) + Google Places (ungeprüft).
 * Texte: web/lang/<sprache>.js
 */
(function () {
  'use strict';

  // ───────────────────────── Grundeinstellungen ─────────────────────────
  var CFG = window.SIE_CONFIG || {};
  var SB_URL = String(CFG.SUPABASE_URL || '').replace(/\/+$/, '');
  var SB_KEY = String(CFG.SUPABASE_ANON_KEY || '');
  var G_KEY = String(CFG.GOOGLE_API_KEY || '');
  var HAS_SB = !!(SB_URL && SB_KEY);
  var HAS_G = !!G_KEY;
  var DEMO = !HAS_SB && !HAS_G;
  var IS_APP = /SieApp/.test(navigator.userAgent);
  var IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  var NATIV = window.SieNative && typeof window.SieNative.updateLaden === 'function' ? window.SieNative : null;
  var BUILD = 0;
  try { BUILD = NATIV ? NATIV.version() : (window.SIE_BUILD || 0); } catch (e) { BUILD = window.SIE_BUILD || 0; }
  var RELEASE_API = 'https://api.github.com/repos/foragario4-collab/SIE-App/releases/latest';
  var UPDATE_QUELLE = 'https://github.com/foragario4-collab/SIE-App/releases/';

  // ───────────────────────── Sprachen der App ─────────────────────────
  var TEXTE = window.SIE_LANG || {};
  var DE = TEXTE.de || {};
  // Rechts-nach-links-Sprachen (Arabisch, Persisch) stehen bewusst am Ende der Liste
  var APP_SPRACHEN = ['de', 'en', 'tr', 'bs', 'hr', 'sr', 'sq', 'fr', 'it', 'ku', 'pl', 'ro', 'ru', 'sk', 'cs', 'hu', 'es', 'ar', 'fa']
    .filter(function (c) { return !!TEXTE[c]; });
  // App-Sprache → gesprochene Sprache (so wie sie in der Datenbank steht)
  var APP_ZU_SPRACHE = {
    de: 'Deutsch', en: 'Englisch', tr: 'Türkisch', bs: 'Bosnisch', hr: 'Kroatisch', sr: 'Serbisch', ar: 'Arabisch', sq: 'Albanisch', fr: 'Französisch',
    it: 'Italienisch', ku: 'Kurdisch', fa: 'Persisch', pl: 'Polnisch', ro: 'Rumänisch', ru: 'Russisch',
    sk: 'Slowakisch', es: 'Spanisch', cs: 'Tschechisch', hu: 'Ungarisch'
  };
  // Eigenname jeder gesprochenen Sprache (für alle App-Sprachen außer Deutsch)
  var EIGENNAME = {
    'Türkisch': 'Türkçe', 'Deutsch': 'Deutsch', 'Bosnisch': 'Bosanski', 'Kroatisch': 'Hrvatski', 'Serbisch': 'Srpski', 'Arabisch': 'العربية', 'Englisch': 'English',
    'Albanisch': 'Shqip', 'Französisch': 'Français', 'Italienisch': 'Italiano', 'Kurdisch': 'Kurdî', 'Persisch': 'فارسی',
    'Polnisch': 'Polski', 'Rumänisch': 'Română', 'Russisch': 'Русский', 'Slowakisch': 'Slovenčina', 'Spanisch': 'Español',
    'Tschechisch': 'Čeština', 'Ungarisch': 'Magyar'
  };
  var L = DE;
  var LANG = 'de';

  function t(key, vars) {
    var s = L[key];
    if (s == null) s = DE[key];
    if (s == null) s = key;
    if (vars) {
      Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    }
    return s;
  }
  function sprachName(s) { return LANG === 'de' ? s : (EIGENNAME[s] || s); }
  function kasseName(k) { return k === 'Wahlärztin' ? t('kasse_wahl') : k === 'Privat' ? t('kasse_privat') : k; }
  function zahl(d, stellen) {
    try {
      return new Intl.NumberFormat((LANG === 'bs' ? 'hr' : LANG === 'ku' ? 'tr' : LANG) + '-u-nu-latn', { maximumFractionDigits: stellen, minimumFractionDigits: stellen }).format(d);
    } catch (e) {
      return d.toFixed(stellen);
    }
  }

  // ───────────────────────── Symbole ─────────────────────────
  function svg(w, inner, extra) {
    return '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + inner + '</svg>';
  }
  var IC = {
    pin: function (w) { return svg(w || 14, '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"></path><circle cx="12" cy="9.5" r="2.5"></circle>'); },
    search: function (w) { return svg(w || 18, '<circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path>'); },
    back: function () { return svg(18, '<path d="M15 5l-7 7 7 7"></path>', ' stroke-width="2.2" class="flip"'); },
    heart: function (filled) { return svg(20, '<path d="M12 20s-8-4.5-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.5 12 20 12 20z"' + (filled ? ' fill="currentColor"' : '') + '></path>'); },
    phone: function () { return svg(17, '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"></path>'); },
    route: function () { return svg(17, '<path d="M3 11l18-8-8 18-2-8-8-2z"></path>'); },
    info: function () { return svg(18, '<circle cx="12" cy="12" r="9"></circle><path d="M12 11v5M12 8h.01"></path>'); },
    down: function () { return svg(16, '<path d="M6 9l6 6 6-6"></path>', ' style="color:#8C8188"'); },
    tick: function () { return svg(18, '<path d="M5 12.5l4.5 4.5L19 7"></path>', ' class="tick" stroke-width="2.4"'); },
    right: function () { return svg(16, '<path d="M9 6l6 6-6 6"></path>', ' class="flip" style="color:#B5AAB0"'); },
    sort: function () { return svg(14, '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"></path>'); },
    plus: function () { return svg(17, '<path d="M12 5v14M5 12h14"></path>'); },
    edit: function () { return svg(18, '<path d="M4 20h4L19 9l-4-4L4 16v4z"></path><path d="M14 6l4 4"></path>'); },
    globe: function () { return svg(14, '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"></path>'); },
    check: function (w) {
      w = w || 15;
      return '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="#2F7D5B" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="' + esc(t('geprueft')) + '"><path d="M5 12.5l4.5 4.5L19 7"></path></svg>';
    }
  };

  // ───────────────────────── Stammdaten ─────────────────────────
  var SPRACHEN_TOP = ['Türkisch', 'Deutsch', 'Bosnisch', 'Kroatisch', 'Serbisch', 'Arabisch', 'Englisch'];
  var SPRACHEN_MEHR = ['Albanisch', 'Französisch', 'Italienisch', 'Kurdisch', 'Persisch', 'Polnisch', 'Rumänisch', 'Russisch', 'Slowakisch', 'Spanisch', 'Tschechisch', 'Ungarisch'];
  var SPRACHEN = SPRACHEN_TOP.concat(SPRACHEN_MEHR);
  // Wörter, die in der Suche eine Sprache bedeuten
  var SPRACH_WOERTER = {
    'türkisch': 'Türkisch', 'türkçe': 'Türkisch', 'turkish': 'Türkisch', 'deutsch': 'Deutsch', 'german': 'Deutsch',
    'bosnisch': 'Bosnisch', 'bosanski': 'Bosnisch', 'kroatisch': 'Kroatisch', 'hrvatski': 'Kroatisch', 'serbisch': 'Serbisch', 'srpski': 'Serbisch', 'српски': 'Serbisch',
    'arabisch': 'Arabisch', 'arabic': 'Arabisch', 'عربي': 'Arabisch', 'englisch': 'Englisch', 'english': 'Englisch',
    'albanisch': 'Albanisch', 'shqip': 'Albanisch', 'französisch': 'Französisch', 'français': 'Französisch',
    'italienisch': 'Italienisch', 'italiano': 'Italienisch', 'kurdisch': 'Kurdisch', 'kurdî': 'Kurdisch',
    'persisch': 'Persisch', 'farsi': 'Persisch', 'فارسی': 'Persisch', 'polnisch': 'Polnisch', 'polski': 'Polnisch',
    'rumänisch': 'Rumänisch', 'română': 'Rumänisch', 'russisch': 'Russisch', 'русский': 'Russisch',
    'slowakisch': 'Slowakisch', 'spanisch': 'Spanisch', 'español': 'Spanisch',
    'tschechisch': 'Tschechisch', 'ungarisch': 'Ungarisch', 'magyar': 'Ungarisch'
  };

  var KASSEN = ['ÖGK', 'BVAEB', 'SVS', 'KFA Wien', 'Wahlärztin', 'Privat'];

  // q = Suchbegriff für Google (bleibt deutsch, weil die Praxen in Österreich sind)
  // k = Erkennungswörter für die freie Suche (mehrsprachig)
  // einzel = deutsche Berufsbezeichnung fürs Profil
  var KAT = {
    aerztin: {
      icon: '<path d="M6 3v6a4 4 0 0 0 8 0V3"></path><path d="M10 13v3a5 5 0 0 0 10 0v-2"></path><circle cx="20" cy="12" r="2"></circle>',
      fach: [
        { id: '', einzel: 'Ärztin', q: 'Ärztin', k: ['ärztin', 'arzt', 'doktor', 'doctor', 'doktorka', 'lekarz', 'врач', 'طبيب', 'پزشک', 'médecin', 'medico', 'médico', 'orvos', 'lékař', 'lekár', 'mjek', 'medic'] },
        { id: 'allgemein', einzel: 'Ärztin für Allgemeinmedizin', q: 'Ärztin Allgemeinmedizin', k: ['hausärzt', 'hausarzt', 'allgemeinmed', 'aile hekim', 'pratisyen', 'general pract', 'porodič', 'opšt', 'opć', 'généraliste', 'háziorvos'] },
        { id: 'frauen', einzel: 'Fachärztin für Frauenheilkunde', q: 'Frauenärztin Gynäkologin', k: ['frauenärzt', 'frauenarzt', 'gyn', 'frauenheil', 'ginek', 'jinek', 'kadın doğum', 'гинек', 'نسائي', 'نساء', 'زنان', 'nőgyógy', 'gynéc', 'ginec', 'schwanger'] },
        { id: 'kinder', einzel: 'Fachärztin für Kinderheilkunde', q: 'Kinderärztin', k: ['kinderärzt', 'kinderarzt', 'kinderheil', 'çocuk doktor', 'çocuk hekim', 'pedijat', 'pediatr', 'pédiatr', 'педиатр', 'أطفال', 'کودک', 'gyermekorv'] },
        { id: 'augen', einzel: 'Fachärztin für Augenheilkunde', q: 'Augenärztin', k: ['augenärzt', 'augenarzt', 'göz', 'oftalm', 'ophtalm', 'okulist', 'окулист', 'عيون', 'چشم', 'szemész'] },
        { id: 'haut', einzel: 'Fachärztin für Dermatologie', q: 'Hautärztin Dermatologin', k: ['hautärzt', 'hautarzt', 'dermat', 'cildiye', 'дерматолог', 'جلد', 'پوست', 'allerg'] },
        { id: 'hno', einzel: 'Fachärztin für HNO', q: 'HNO Ärztin', k: ['hno', 'hals-nasen', 'kulak burun', 'лор-', 'أنف', 'گوش'] },
        { id: 'innere', einzel: 'Fachärztin für Innere Medizin', q: 'Internistin', k: ['internist', 'innere med', 'dahiliye', 'интернист', 'باطنية', 'داخلی', 'belgyógy'] },
        { id: 'kardio', einzel: 'Fachärztin für Kardiologie', q: 'Kardiologin', k: ['kardio', 'herz', 'kardiyo', 'cardio', 'кардио', 'قلب'] },
        { id: 'gastro', einzel: 'Fachärztin für Gastroenterologie', q: 'Gastroenterologin', k: ['gastro', 'magen', 'darm', 'гастро', 'هضم', 'گوارش', 'mide'] },
        { id: 'endo', einzel: 'Fachärztin für Endokrinologie', q: 'Endokrinologin Diabetes', k: ['endokrin', 'endocrin', 'diabet', 'schilddrüs', 'tiroid', 'эндокрин', 'غدد', 'دیابت', 'قند'] },
        { id: 'lunge', einzel: 'Fachärztin für Lungenheilkunde', q: 'Lungenfachärztin', k: ['lunge', 'pneumo', 'pulmo', 'göğüs hast', 'пульмо', 'صدر', 'ریه', 'tüdő'] },
        { id: 'nephro', einzel: 'Fachärztin für Nephrologie', q: 'Nephrologin', k: ['nephro', 'niere', 'nefro', 'böbrek', 'нефро', 'كلى', 'کلیه'] },
        { id: 'rheuma', einzel: 'Fachärztin für Rheumatologie', q: 'Rheumatologin', k: ['rheuma', 'romat', 'reumat', 'rhumat', 'ревмат', 'روماتيزم', 'روماتولوژ'] },
        { id: 'neuro', einzel: 'Fachärztin für Neurologie', q: 'Neurologin', k: ['neurolo', 'nörolo', 'невролог', 'أعصاب', 'مغز و اعصاب', 'migräne'] },
        { id: 'psych', einzel: 'Fachärztin für Psychiatrie', q: 'Psychiaterin', k: ['psychiat', 'psikiyat', 'psihijat', 'психиатр', 'نفسي', 'روانپزشک', 'pszichiát'] },
        { id: 'kjpsych', einzel: 'Fachärztin für Kinder- und Jugendpsychiatrie', q: 'Kinder- und Jugendpsychiaterin', k: ['jugendpsych', 'kinderpsych', 'çocuk psikiyat', 'pédopsych', 'детский психиатр'] },
        { id: 'ortho', einzel: 'Fachärztin für Orthopädie', q: 'Orthopädin', k: ['orthopäd', 'ortoped', 'orthop', 'ортопед', 'عظام', 'ارتوپد'] },
        { id: 'unfall', einzel: 'Fachärztin für Unfallchirurgie', q: 'Unfallchirurgin', k: ['unfallchirurg', 'unfall', 'travmat', 'traumatolog', 'травмат'] },
        { id: 'chirurgie', einzel: 'Fachärztin für Chirurgie', q: 'Chirurgin', k: ['chirurg', 'cerrah', 'hirurg', 'хирург', 'جراح', 'surgeon'] },
        { id: 'plastisch', einzel: 'Fachärztin für Plastische Chirurgie', q: 'Plastische Chirurgin', k: ['plastisch', 'plastik cerrah', 'plastic surg', 'пластич'] },
        { id: 'uro', einzel: 'Fachärztin für Urologie', q: 'Urologin', k: ['urolog', 'уролог', 'مسالك', 'اورولوژ'] },
        { id: 'onko', einzel: 'Fachärztin für Hämatologie und Onkologie', q: 'Onkologin', k: ['onkolo', 'oncolo', 'krebs', 'hämato', 'онколог', 'أورام', 'سرطان'] },
        { id: 'radio', einzel: 'Fachärztin für Radiologie', q: 'Radiologin Röntgen', k: ['radiolog', 'röntgen', 'ultraschall', 'radyoloj', 'рентген', 'أشعة', 'رادیولوژ'] },
        { id: 'labor', einzel: 'Labor', q: 'Labor Blutabnahme', k: ['labor', 'blutabnahme', 'лаборат', 'مختبر', 'آزمایشگاه', 'tahlil'] },
        { id: 'schmerz', einzel: 'Fachärztin für Anästhesie und Schmerztherapie', q: 'Schmerztherapie Ärztin', k: ['schmerz', 'anästh', 'ağrı', 'боль', 'ألم', 'درد'] },
        { id: 'physmed', einzel: 'Fachärztin für Physikalische Medizin', q: 'Physikalische Medizin Ärztin', k: ['physikal', 'fiziksel tıp', 'médecine physique'] }
      ]
    },
    zahn: {
      icon: '<path d="M7 3c-2 0-3 1.5-3 4 0 3 1.5 5 2 9 .3 2.5 1 5 2.5 5S10 17 12 17s2 4 3.5 4 2.2-2.5 2.5-5c.5-4 2-6 2-9 0-2.5-1-4-3-4s-3 1-5 1-3-1-5-1z"></path>',
      fach: [
        { id: '', einzel: 'Zahnärztin', q: 'Zahnärztin', k: ['zahnärzt', 'zahnarzt', 'zahn', 'diş', 'zubar', 'zubař', 'zubár', 'stomatolog', 'dentist', 'dental', 'стомат', 'أسنان', 'دندان', 'fogorv', 'fogász'] },
        { id: 'kfo', einzel: 'Kieferorthopädin', q: 'Kieferorthopädin', k: ['kieferortho', 'zahnspange', 'ortodont', 'orthodont', 'ортодонт', 'تقويم', 'ارتودنس'] },
        { id: 'kieferchir', einzel: 'Kieferchirurgin', q: 'Kieferchirurgin', k: ['kieferchir', 'mund-kiefer', 'çene cerrah', 'maxillo', 'maksilofac', 'челюстно'] },
        { id: 'kinderzahn', einzel: 'Kinderzahnärztin', q: 'Kinderzahnärztin', k: ['kinderzahn', 'çocuk diş', 'pedodon', 'odontopediat', 'детский стомат', 'دندانپزشک کودک', 'أسنان أطفال'] }
      ]
    },
    therapie: {
      icon: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"></path>',
      fach: [
        { id: '', einzel: 'Therapeutin', q: 'Therapeutin', k: ['therapeut', 'terapist', 'terapeut', 'thérap', 'терапевт'] },
        { id: 'psycho', einzel: 'Psychotherapeutin', q: 'Psychotherapeutin', k: ['psychothera', 'psikoterap', 'psihoterap', 'психотерап', 'روان‌درمان', 'pszichoterap'] },
        { id: 'klinpsych', einzel: 'Klinische Psychologin', q: 'Klinische Psychologin', k: ['psycholog', 'psikolog', 'psiholog', 'психолог', 'نفساني', 'روانشناس', 'pszichol'] },
        { id: 'physio', einzel: 'Physiotherapeutin', q: 'Physiotherapeutin', k: ['physio', 'fizyoterap', 'fizioterap', 'физиотерап', 'علاج طبيعي', 'فیزیوتراپ', 'gyógytorn', 'kinési'] },
        { id: 'hebamme', einzel: 'Hebamme', q: 'Hebamme', k: ['hebamm', 'geburt', 'ebelik', 'babica', 'midwife', 'акушер', 'قابلة', 'ماما', 'sage-femme', 'szülésznő'] },
        { id: 'ergo', einzel: 'Ergotherapeutin', q: 'Ergotherapeutin', k: ['ergother', 'ergoter', 'эрготерап'] },
        { id: 'logo', einzel: 'Logopädin', q: 'Logopädin', k: ['logopäd', 'logoped', 'dil konuşma', 'логопед', 'orthophon'] },
        { id: 'diaet', einzel: 'Diätologin', q: 'Diätologin Ernährungsberatung', k: ['diätolog', 'ernähr', 'diyet', 'beslenme', 'диетолог', 'تغذية', 'تغذیه', 'nutri', 'dietet'] }
      ]
    },
    dienst: {
      icon: '<circle cx="6" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"></path>',
      fach: [
        { id: '', einzel: 'Dienstleisterin', q: 'nur Frauen', k: ['dienstleist'] },
        { id: 'friseur', einzel: 'Friseurin', q: 'Friseurin Damensalon', k: ['friseur', 'frisör', 'kuaför', 'kuafor', 'frizer', 'парикмах', 'حلاق', 'کوافور', 'coiff', 'parrucch', 'fodrász', 'kadeř'] },
        { id: 'kosmetik', einzel: 'Kosmetikerin', q: 'Kosmetikerin', k: ['kosmetik', 'nagelstud', 'güzellik', 'kozmet', 'косметолог', 'تجميل', 'زیبایی', 'estetic'] },
        { id: 'fahrschule', einzel: 'Fahrlehrerin', q: 'Fahrschule Fahrlehrerin', k: ['fahrlehr', 'fahrschul', 'führerschein', 'sürücü', 'ehliyet', 'autoškol', 'vozačk', 'автошкол', 'قيادة', 'رانندگی', 'auto-école'] },
        { id: 'anwalt', einzel: 'Rechtsanwältin', q: 'Rechtsanwältin', k: ['anwält', 'anwalt', 'avukat', 'advokat', 'адвокат', 'юрист', 'محام', 'وکیل', 'avocat', 'avvocat', 'ügyvéd'] },
        { id: 'steuer', einzel: 'Steuerberaterin', q: 'Steuerberaterin', k: ['steuerber', 'muhasebe', 'mali müşavir', 'porezn', 'налог', 'ضرائب', 'مالیات'] },
        { id: 'fitness', einzel: 'Fitnessstudio nur für Frauen', q: 'Fitnessstudio nur für Frauen', k: ['fitness', 'spor salonu', 'teretana', 'фитнес', 'باشگاه'] }
      ]
    }
  };
  var KAT_ORDER = ['aerztin', 'zahn', 'therapie', 'dienst'];
  // Reihenfolge für die Texterkennung: spezielle Bereiche zuerst ("Zahnärztin" soll nicht bei "Ärztin" landen)
  var ERKENN_ORDER = ['zahn', 'therapie', 'dienst', 'aerztin'];

  function fachLabel(kat, id) { return t('L_' + kat + '_' + (id || 'all')); }
  function fachKurz(kat, id) { return t('K_' + kat + '_' + (id || 'all')); }

  var ORTE = [
    ['Wien', 48.2082, 16.3738], ['Amstetten', 48.1229, 14.8720], ['Baden', 48.0067, 16.2308], ['Bludenz', 47.1547, 9.8222],
    ['Braunau am Inn', 48.2583, 13.0333], ['Bregenz', 47.5031, 9.7471], ['Dornbirn', 47.4125, 9.7417], ['Eisenstadt', 47.8456, 16.5233],
    ['Feldkirch', 47.2370, 9.5980], ['Graz', 47.0707, 15.4395], ['Hallein', 47.6833, 13.1000], ['Innsbruck', 47.2692, 11.4041],
    ['Kapfenberg', 47.4440, 15.2930], ['Klagenfurt', 46.6247, 14.3053], ['Klosterneuburg', 48.3053, 16.3256], ['Krems', 48.4100, 15.6100],
    ['Leoben', 47.3765, 15.0915], ['Leonding', 48.2792, 14.2533], ['Lienz', 46.8297, 12.7690], ['Linz', 48.3069, 14.2858],
    ['Mödling', 48.0856, 16.2833], ['Salzburg', 47.8095, 13.0550], ['Schwechat', 48.1386, 16.4708], ['Spittal an der Drau', 46.7963, 13.4958],
    ['St. Pölten', 48.2047, 15.6256], ['Steyr', 48.0427, 14.4213], ['Traun', 48.2220, 14.2370], ['Villach', 46.6111, 13.8558],
    ['Wels', 48.1575, 14.0289], ['Wiener Neustadt', 47.8151, 16.2465], ['Wolfsberg', 46.8406, 14.8442]
  ];

  var BEZIRKE = [
    ['1010', 'Innere Stadt'], ['1020', 'Leopoldstadt'], ['1030', 'Landstraße'], ['1040', 'Wieden'], ['1050', 'Margareten'],
    ['1060', 'Mariahilf'], ['1070', 'Neubau'], ['1080', 'Josefstadt'], ['1090', 'Alsergrund'], ['1100', 'Favoriten'],
    ['1110', 'Simmering'], ['1120', 'Meidling'], ['1130', 'Hietzing'], ['1140', 'Penzing'], ['1150', 'Rudolfsheim-Fünfhaus'],
    ['1160', 'Ottakring'], ['1170', 'Hernals'], ['1180', 'Währing'], ['1190', 'Döbling'], ['1200', 'Brigittenau'],
    ['1210', 'Floridsdorf'], ['1220', 'Donaustadt'], ['1230', 'Liesing']
  ];
  var UMKREISE = [5, 10, 25, 50];
  var SORTEN = ['naehe', 'sprache', 'offen', 'name'];

  // Beispiel-Einträge (nur wenn noch keine Schlüssel eingetragen sind)
  var BEISPIELE = [
    { id: '1', name: 'Beispiel-Praxis A', kategorie: 'aerztin', fachrichtung: 'frauen', strasse: 'Musterstraße 1', plz: '1100', ort: 'Wien', lat: 48.1760, lng: 16.3790, telefon: '', sprachen: ['Türkisch', 'Deutsch'], kassen: ['ÖGK', 'BVAEB', 'SVS'], nur_frauen_team: true, oeffnungszeiten: { mo: '08:00-14:00', di: '08:00-14:00', mi: '08:00-14:00', do: '12:00-18:00', fr: '08:00-12:00' }, geprueft: true },
    { id: '2', name: 'Beispiel-Praxis B', kategorie: 'aerztin', fachrichtung: 'allgemein', strasse: 'Musterstraße 2', plz: '1160', ort: 'Wien', lat: 48.2120, lng: 16.3080, telefon: '', sprachen: ['Bosnisch', 'Serbisch', 'Deutsch', 'Englisch'], kassen: ['ÖGK'], nur_frauen_team: false, oeffnungszeiten: { mo: '07:30-12:00', di: '07:30-12:00, 15:00-18:00', mi: '07:30-12:00', do: '07:30-12:00', fr: '07:30-11:00' }, geprueft: true },
    { id: '3', name: 'Beispiel-Praxis C', kategorie: 'zahn', fachrichtung: '', strasse: 'Musterstraße 3', plz: '1030', ort: 'Wien', lat: 48.1980, lng: 16.3950, telefon: '', sprachen: ['Arabisch', 'Deutsch'], kassen: ['Wahlärztin'], nur_frauen_team: true, oeffnungszeiten: { mo: '09:00-17:00', mi: '09:00-17:00', fr: '09:00-13:00' }, geprueft: true },
    { id: '4', name: 'Beispiel-Praxis D', kategorie: 'aerztin', fachrichtung: 'frauen', strasse: 'Musterstraße 4', plz: '1020', ort: 'Wien', lat: 48.2170, lng: 16.3950, telefon: '', sprachen: ['Deutsch', 'Türkisch', 'Englisch', 'Persisch'], kassen: ['ÖGK', 'SVS'], nur_frauen_team: true, oeffnungszeiten: { mo: '13:00-19:00', di: '08:00-13:00', mi: '13:00-19:00', do: '08:00-13:00' }, geprueft: true }
  ];

  // ───────────────────────── Speicher ─────────────────────────
  function lade(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function speichere(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* Speicher nicht verfügbar */ }
  }

  var gespeichert = lade('sie_set', {});
  var S = {
    lang: TEXTE[gespeichert.lang] ? gespeichert.lang : '',
    eingerichtet: !!gespeichert.eingerichtet,
    ort: (function (o) { if (o && o.standort && !o.art) { o.art = 'gps'; delete o.standort; } return o; })(gespeichert.ort) || { name: 'Wien', lat: 48.2082, lng: 16.3738 },
    nurGeprueft: !!gespeichert.nurGeprueft,
    mitGoogle: gespeichert.mitGoogle !== false,
    sprachen: Array.isArray(gespeichert.sprachen) ? sprachenNorm(gespeichert.sprachen).filter(function (s) { return SPRACHEN.indexOf(s) !== -1; }) : [],
    kat: null, fach: '', q: '',
    kassen: [], offen: false, bezirk: '', radius: 25, sort: 'naehe',
    alle: [], main: [], rest: [],
    loading: false, fehler: '', lastKey: '', gesucht: false,
    update: null, updStatus: '', updP: 0
  };
  var cache = {};       // "quelle:id" → Eintrag
  var favs = lade('sie_fav', {});
  var meine = lade('sie_meine', []);   // selbst eingetragene Ärzte
  if (!Array.isArray(meine)) meine = [];
  var loeschTimer = null;
  var suchNr = 0;
  var navCount = 0;
  var mapObj = null;
  var formSprachen = [];
  var formKassen = [];

  function einstellungenSpeichern() {
    speichere('sie_set', { lang: S.lang, eingerichtet: S.eingerichtet, ort: S.ort, nurGeprueft: S.nurGeprueft, mitGoogle: S.mitGoogle, sprachen: S.sprachen });
  }
  function istWien() { return S.ort && S.ort.name === 'Wien'; }
  function radiusKm() { return istWien() ? 15 : S.radius; }
  function ortArt() { return S.ort.art || (S.ort.standort ? 'gps' : ''); }
  function ortName() { return ortArt() === 'gps' ? t('mein_standort') : S.ort.name; }

  function setzeSprache(code) {
    LANG = TEXTE[code] ? code : 'de';
    L = TEXTE[LANG];
    document.documentElement.lang = LANG;
    document.documentElement.dir = L.dir === 'rtl' ? 'rtl' : 'ltr';
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.getElementById('tabbar').setAttribute('aria-label', t('suche_aria'));
  }

  // ───────────────────────── Helfer ─────────────────────────
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel) { return document.querySelector(sel); }
  function fachInfo(kat, fach) {
    var k = KAT[kat];
    if (!k) return null;
    for (var i = 0; i < k.fach.length; i++) if (k.fach[i].id === (fach || '')) return k.fach[i];
    return k.fach[0];
  }
  function km(a, b, c, d) {
    var R = 6371, toR = Math.PI / 180;
    var dLat = (c - a) * toR, dLng = (d - b) * toR;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a * toR) * Math.cos(c * toR) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function kmText(d) {
    if (d == null || isNaN(d)) return '';
    return zahl(d, d < 10 ? 1 : 0) + ' km';
  }
  function initialen(name) {
    var n = String(name || '').replace(/\b(DDr|Dr|Mag|Prof|Univ|med|dent|Dipl|MSc|BSc|PhD)\.?(in|a)?\b\.?/gi, ' ')
      .replace(/[^\p{L}\s-]/gu, ' ').trim().split(/[\s-]+/).filter(function (w) { return w && !/(ärztin|arzt|praxis|ordination|zentrum|therapie|hebamme|^in$)/i.test(w); });
    if (!n.length) return '·';
    return ((n[0][0] || '') + (n.length > 1 ? n[n.length - 1][0] : '')).toUpperCase();
  }
  function farbe(id) {
    var s = String(id), h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return 'c' + (h % 3);
  }
  function schluessel(e) { return e.src + ':' + e.id; }
  function hatUeberschneidung(a, b) {
    for (var i = 0; i < a.length; i++) if (b.indexOf(a[i]) !== -1) return true;
    return false;
  }
  function wunschSprachen() {
    if (S.sprachen.length) return S.sprachen;
    var s = APP_ZU_SPRACHE[LANG];
    return s ? [s] : [];
  }

  var toastTimer = null;
  function toast(text) {
    var el = $('#toast');
    el.textContent = String(text).replace(/ …/g, '\u00a0…');
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }

  // ───────────────────────── Öffnungszeiten ─────────────────────────
  var TAGE = ['so', 'mo', 'di', 'mi', 'do', 'fr', 'sa'];
  function zeitMin(x) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(x).trim());
    return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : null;
  }
  function slots(text) {
    if (!text) return [];
    return String(text).split(',').map(function (p) {
      var z = p.split(/[-–]/);
      var a = zeitMin(z[0] || ''), b = zeitMin(z[1] || '');
      return a != null && b != null ? [a, b] : null;
    }).filter(Boolean);
  }
  function uhr(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return h + (m ? ':' + (m < 10 ? '0' : '') + m : '');
  }
  function heuteDb(zeiten) {
    if (!zeiten || typeof zeiten !== 'object') return null;
    var now = new Date();
    var sl = slots(zeiten[TAGE[now.getDay()]]);
    var jetzt = now.getHours() * 60 + now.getMinutes();
    return { offen: sl.some(function (s) { return jetzt >= s[0] && jetzt < s[1]; }), slots: sl };
  }
  function heuteText(e) {
    if (e.src === 'g') {
      if (e.gHeute) return (e.offenJetzt === true ? t('h_offen') + ' · ' : e.offenJetzt === false ? t('h_zu') + ' · ' : '') + '\u2068' + e.gHeute + '\u2069';
      if (e.offenJetzt === true) return t('h_offen');
      if (e.offenJetzt === false) return t('h_zu');
      return '';
    }
    if (!e.hz) return '';
    if (!e.hz.slots.length) return t('h_heute_zu');
    // \u2066…\u2069 hält Uhrzeiten auch in Arabisch/Persisch in der richtigen Reihenfolge
    var z = '\u2066' + e.hz.slots.map(function (s) { return uhr(s[0]) + '–' + uhr(s[1]); }).join(', ') + '\u2069';
    var u = t('uhr');
    return (e.hz.offen ? t('h_offen') : t('h_zu') + ' · ' + t('h_heute')) + (e.hz.offen ? ' · ' : ' ') + z + (u ? ' ' + u : '');
  }

  // ───────────────────────── Einträge vereinheitlichen ─────────────────────────
  // Alte Einträge mit "BKS" gelten für Bosnisch, Kroatisch und Serbisch
  function sprachenNorm(arr) {
    if (!Array.isArray(arr)) return null;
    var out = [];
    arr.forEach(function (x) {
      (x === 'BKS' ? ['Bosnisch', 'Kroatisch', 'Serbisch'] : [x]).forEach(function (y) { if (out.indexOf(y) === -1) out.push(y); });
    });
    return out;
  }

  function ausDb(r, demo) {
    var hz = heuteDb(r.oeffnungszeiten);
    var e = {
      src: demo ? 'demo' : 'db', id: String(r.id), name: r.name || '',
      kat: KAT[r.kategorie] ? r.kategorie : 'aerztin', fach: r.fachrichtung || '',
      strasse: r.strasse || '', plz: r.plz || '', ort: r.ort || '',
      lat: typeof r.lat === 'number' ? r.lat : null, lng: typeof r.lng === 'number' ? r.lng : null,
      telefon: r.telefon || '', website: r.website || '',
      sprachen: sprachenNorm(r.sprachen),
      kassen: Array.isArray(r.kassen) && r.kassen.length ? r.kassen : null,
      team: typeof r.nur_frauen_team === 'boolean' ? r.nur_frauen_team : null,
      hz: hz, offenJetzt: hz ? hz.offen : null,
      geprueft: !!r.geprueft, demo: !!demo, googleId: r.google_place_id || ''
    };
    e.adresse = [e.strasse, (e.plz + ' ' + e.ort).trim()].filter(Boolean).join(', ');
    return e;
  }

  function ausGoogle(p) {
    var plz = '', ort = '';
    (p.addressComponents || []).forEach(function (c) {
      var ty = c.types || [];
      if (ty.indexOf('postal_code') !== -1) plz = c.longText || '';
      if (ty.indexOf('locality') !== -1) ort = c.longText || '';
    });
    if (!plz) { var m = /\b(\d{4})\b/.exec(p.formattedAddress || ''); if (m) plz = m[1]; }
    var gHeute = '';
    var tage = p.regularOpeningHours && p.regularOpeningHours.weekdayDescriptions;
    var offen = p.currentOpeningHours && typeof p.currentOpeningHours.openNow === 'boolean' ? p.currentOpeningHours.openNow : null;
    if (tage && tage.length === 7) {
      var d = tage[(new Date().getDay() + 6) % 7] || '';
      gHeute = d.indexOf(': ') !== -1 ? d.slice(d.indexOf(': ') + 2) : d;
    }
    return {
      src: 'g', id: p.id, name: (p.displayName && p.displayName.text) || '',
      kat: '', fach: '', gTyp: (p.primaryTypeDisplayName && p.primaryTypeDisplayName.text) || '',
      strasse: '', plz: plz, ort: ort, adresse: (p.formattedAddress || '').replace(/, (Österreich|Austria|Avusturya)$/, ''),
      lat: p.location ? p.location.latitude : null, lng: p.location ? p.location.longitude : null,
      telefon: p.nationalPhoneNumber || '', website: p.websiteUri || '',
      sprachen: null, kassen: null, team: null,
      offenJetzt: offen, gHeute: gHeute, geprueft: false, demo: false, googleId: p.id
    };
  }

  function ausEigen(o) {
    var e = {
      src: 'own', id: String(o.id), name: o.name || '', kat: KAT[o.kat] ? o.kat : '', fach: o.fach || '',
      strasse: o.strasse || '', plz: o.plz || '', ort: o.ort || '', lat: null, lng: null,
      telefon: o.telefon || '', website: '', sprachen: Array.isArray(o.sprachen) && o.sprachen.length ? sprachenNorm(o.sprachen) : null,
      kassen: null, team: null, hz: null, offenJetzt: null, geprueft: false, demo: false, googleId: '', notiz: o.notiz || ''
    };
    e.adresse = [e.strasse, (e.plz + ' ' + e.ort).trim()].filter(Boolean).join(', ');
    return e;
  }
  function eigenFinden(id) { return meine.filter(function (o) { return String(o.id) === String(id); })[0] || null; }

  function kurzVon(e) { return e.src === 'g' ? (e.gTyp || '') : (e.kat ? fachKurz(e.kat, e.fach) : ''); }
  function einzelVon(e) {
    if (e.src === 'g') return e.gTyp || '';
    if (!e.kat) return '';
    if (LANG === 'de') { var f = fachInfo(e.kat, e.fach); if (f) return f.einzel; }
    return fachKurz(e.kat, e.fach);
  }
  function nameVon(e) { return e.name || t('ohne_name'); }

  // ───────────────────────── OpenStreetMap-Daten (fest in der App) ─────────────────────────
  var OSM = null, osmLaden = null;
  function ausOsm(x) {
    var e = ausDb({
      id: x.i, name: x.n, kategorie: x.k, fachrichtung: x.f || '', strasse: x.s || '', plz: x.z || '', ort: x.o || '',
      lat: x.a, lng: x.b, telefon: x.t || '', website: x.w || '', oeffnungszeiten: x.h || null, geprueft: false
    }, false);
    e.src = 'osm';
    e.lautName = true;
    e.gemischt = !!x.m;
    return e;
  }
  function ladeOsm() {
    if (!osmLaden) {
      osmLaden = fetch('data/praxen.json')
        .then(function (r) { return r.ok ? r.json() : { praxen: [] }; })
        .then(function (d) { OSM = (d.praxen || []).map(ausOsm); OSM.forEach(function (e) { cache[schluessel(e)] = e; }); return OSM; })
        .catch(function () { OSM = []; return OSM; });
    }
    return osmLaden;
  }
  function osmSuche(ctx) {
    return ladeOsm().then(function (liste) {
      var grenze = ctx.radius * 1.2;
      return liste.filter(function (e) {
        if (ctx.kat && e.kat !== ctx.kat) return false;
        if (ctx.fach && e.fach !== ctx.fach) return false;
        return km(ctx.lat, ctx.lng, e.lat, e.lng) <= grenze;
      });
    });
  }

  // ───────────────────────── Datenquellen ─────────────────────────
  function sbHeaders(extra) {
    var h = { apikey: SB_KEY };
    if (SB_KEY.indexOf('sb_') !== 0) h.Authorization = 'Bearer ' + SB_KEY;
    for (var k in extra) h[k] = extra[k];
    return h;
  }

  function sbSuche(ctx) {
    var r = ctx.radius;
    var dLat = r / 111, dLng = r / (111 * Math.cos(ctx.lat * Math.PI / 180));
    var box = 'and(lat.gte.' + (ctx.lat - dLat).toFixed(5) + ',lat.lte.' + (ctx.lat + dLat).toFixed(5) +
      ',lng.gte.' + (ctx.lng - dLng).toFixed(5) + ',lng.lte.' + (ctx.lng + dLng).toFixed(5) + ')';
    var p = new URLSearchParams();
    p.set('select', '*');
    p.set('geprueft', 'eq.true');
    if (ctx.kat) p.set('kategorie', 'eq.' + ctx.kat);
    if (ctx.fach) p.set('fachrichtung', 'eq.' + ctx.fach);
    p.set('or', ctx.ortName ? '(' + box + ',ort.ilike."' + ctx.ortName.replace(/"/g, '') + '")' : '(' + box + ')');
    p.set('limit', '500');
    return fetch(SB_URL + '/rest/v1/anbieterinnen?' + p.toString(), { headers: sbHeaders({}) })
      .then(function (res) {
        if (!res.ok) throw new Error(t('db_err') + ' (' + res.status + ')');
        return res.json();
      })
      .then(function (rows) { return rows.map(function (x) { return ausDb(x, false); }); });
  }

  function sbEinzeln(id) {
    return fetch(SB_URL + '/rest/v1/anbieterinnen?select=*&id=eq.' + encodeURIComponent(id), { headers: sbHeaders({}) })
      .then(function (res) { if (!res.ok) throw new Error(t('db_err')); return res.json(); })
      .then(function (rows) { return rows[0] ? ausDb(rows[0], false) : null; });
  }

  function sbEinfuegen(tabelle, daten) {
    return fetch(SB_URL + '/rest/v1/' + tabelle, {
      method: 'POST',
      headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
      body: JSON.stringify(daten)
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (x) { throw new Error(x || String(res.status)); });
      return true;
    });
  }

  var G_FELDER = ['id', 'displayName', 'formattedAddress', 'addressComponents', 'location', 'nationalPhoneNumber', 'websiteUri',
    'currentOpeningHours.openNow', 'regularOpeningHours.weekdayDescriptions', 'primaryTypeDisplayName'];

  function gSprache() { return L.google || 'de'; }

  function gFehler(res) {
    return res.text().then(function (x) {
      var msg = t('g_err') + ' (' + res.status + ')';
      try { var j = JSON.parse(x); if (j.error && j.error.message) msg = 'Google: ' + j.error.message; } catch (e) { /* kein JSON */ }
      throw new Error(msg);
    });
  }

  function gSuche(ctx) {
    var body = {
      textQuery: ctx.text, languageCode: ctx.gLang, regionCode: 'AT', pageSize: 20,
      locationBias: { circle: { center: { latitude: ctx.lat, longitude: ctx.lng }, radius: Math.min(50000, ctx.radius * 1000) } }
    };
    return fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json', 'X-Goog-Api-Key': G_KEY,
        'X-Goog-FieldMask': G_FELDER.map(function (f) { return 'places.' + f; }).join(',')
      },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (!res.ok) return gFehler(res);
      return res.json();
    }).then(function (j) { return (j.places || []).map(ausGoogle); });
  }

  function gEinzeln(id) {
    return fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(id) + '?languageCode=' + gSprache() + '&regionCode=AT', {
      headers: { 'X-Goog-Api-Key': G_KEY, 'X-Goog-FieldMask': G_FELDER.join(',') }
    }).then(function (res) { if (!res.ok) return gFehler(res); return res.json(); }).then(ausGoogle);
  }

  // ───────────────────────── Suche ─────────────────────────
  function suchKontext() {
    var f = S.kat ? fachInfo(S.kat, S.fach) : null;
    var on = ortArt() ? '' : S.ort.name;
    var basis = f ? f.q : S.q;
    return {
      kat: S.kat, fach: S.fach, q: S.q, lat: S.ort.lat, lng: S.ort.lng, ortName: on,
      radius: radiusKm(), text: (basis + (on ? ' ' + on : '')).trim(), gLang: gSprache(),
      google: HAS_G && S.mitGoogle && !S.nurGeprueft
    };
  }

  function suchen(erzwingen) {
    var ctx = suchKontext();
    var key = JSON.stringify(ctx);
    if (!erzwingen && key === S.lastKey) { filtern(); return; }
    S.lastKey = key;
    var nr = ++suchNr;
    S.loading = true; S.fehler = ''; S.gesucht = true;
    zeichnen(true);

    var auftraege = [];
    auftraege.push(osmSuche(ctx));
    if (DEMO) {
      auftraege.push(ladeOsm().then(function (liste) {
        if (liste.length) return [];
        return BEISPIELE.filter(function (b) {
          if (ctx.kat && b.kategorie !== ctx.kat) return false;
          if (ctx.fach && b.fachrichtung !== ctx.fach) return false;
          return true;
        }).map(function (b) { return ausDb(b, true); });
      }));
    }
    if (HAS_SB) auftraege.push(sbSuche(ctx).catch(function (e) { S.fehler = e.message; return []; }));
    if (ctx.google) auftraege.push(gSuche(ctx).catch(function (e) { S.fehler = e.message; return []; }));

    Promise.all(auftraege).then(function (teile) {
      if (nr !== suchNr) return;
      var alle = [], gIds = {};
      teile.forEach(function (x) { alle = alle.concat(x); });
      alle.forEach(function (e) { if (e.src !== 'g' && e.googleId) gIds[e.googleId] = true; });
      alle = alle.filter(function (e) { return !(e.src === 'g' && gIds[e.id]); });
      alle.forEach(function (e) {
        e.dist = e.lat != null && e.lng != null ? km(S.ort.lat, S.ort.lng, e.lat, e.lng) : null;
        cache[schluessel(e)] = e;
      });
      S.alle = alle;
      S.loading = false;
      if (S.fehler) toast(S.fehler);
      filtern();
    });
  }

  function sortierer() {
    function d(e) { return e.dist == null ? 1e9 : e.dist; }
    var wunsch = wunschSprachen();
    function punkte(e) {
      if (!e.sprachen) return -1;
      var p = 0;
      wunsch.forEach(function (s, i) { if (e.sprachen.indexOf(s) !== -1) p += 10 - Math.min(i, 9); });
      return p;
    }
    if (S.sort === 'sprache') return function (a, b) { return (punkte(b) - punkte(a)) || (d(a) - d(b)); };
    if (S.sort === 'offen') return function (a, b) { return ((b.offenJetzt === true) - (a.offenJetzt === true)) || (d(a) - d(b)); };
    if (S.sort === 'name') return function (a, b) { return nameVon(a).localeCompare(nameVon(b), LANG); };
    return function (a, b) { return d(a) - d(b); };
  }

  function filtern() {
    var q = S.kat ? '' : S.q.toLowerCase();
    var r = radiusKm();
    var main = [], rest = [];
    S.alle.forEach(function (e) {
      if (S.nurGeprueft && (e.src === 'g' || e.src === 'osm')) return;
      if (q && e.src !== 'g') {
        var heu = (nameVon(e) + ' ' + fachKurz(e.kat, e.fach) + ' ' + fachLabel(e.kat, e.fach) + ' ' + e.adresse).toLowerCase();
        if (heu.indexOf(q) === -1) return;
      }
      if (istWien() && S.bezirk) { if (e.plz !== S.bezirk) return; }
      else if (e.dist != null && e.dist > r * (e.src === 'g' ? 1.2 : 1) && !(e.src !== 'g' && e.ort && e.ort.toLowerCase() === S.ort.name.toLowerCase())) return;
      if (S.offen && e.offenJetzt !== true) return;
      var unbekannt = false;
      if (S.sprachen.length) {
        if (e.sprachen && e.sprachen.length) { if (!hatUeberschneidung(S.sprachen, e.sprachen)) return; }
        else unbekannt = true;
      }
      if (S.kassen.length) {
        if (e.kassen) { if (!hatUeberschneidung(S.kassen, e.kassen)) return; }
        else unbekannt = true;
      }
      if (e.src === 'g' || unbekannt) rest.push(e); else main.push(e);
    });
    var cmp = sortierer();
    main.sort(cmp);
    rest.sort(cmp);
    S.main = main; S.rest = rest;
    zeichnen(true);
  }

  // Freitext auswerten: Bereich, Fachrichtung und Sprache erkennen
  function freitext(text) {
    var x = text.toLowerCase();
    var neueSprachen = [];
    Object.keys(SPRACH_WOERTER).forEach(function (w) {
      if (x.indexOf(w) !== -1) {
        var s = SPRACH_WOERTER[w];
        if (neueSprachen.indexOf(s) === -1) neueSprachen.push(s);
        x = x.split(w).join(' ');
      }
    });
    // Eine konkrete Fachrichtung schlägt den allgemeinen Bereich; sonst gewinnt das längste passende Wort
    var gefunden = null, bestRang = -1;
    ERKENN_ORDER.forEach(function (k) {
      KAT[k].fach.forEach(function (f) {
        f.k.forEach(function (w) {
          if (x.indexOf(w) === -1) return;
          var rang = (f.id ? 1000 : 0) + w.length;
          if (rang > bestRang) { bestRang = rang; gefunden = { kat: k, fach: f.id }; }
        });
      });
    });
    return { treffer: gefunden, sprachen: neueSprachen, rest: x.replace(/\s+/g, ' ').trim() };
  }

  // ───────────────────────── Bausteine ─────────────────────────
  function profilLink(e) { return '#/profil/' + e.src + '/' + encodeURIComponent(e.id); }

  function karte(e) {
    var meta = [kurzVon(e), (e.plz + ' ' + e.ort).trim(), kmText(e.dist)].filter(Boolean).join(' · ');
    var tags = [];
    if (e.sprachen && e.sprachen.length) {
      var wunsch = wunschSprachen();
      var sortiert = e.sprachen.slice().sort(function (a, b) {
        return (wunsch.indexOf(b) !== -1) - (wunsch.indexOf(a) !== -1);
      });
      sortiert.slice(0, 2).forEach(function (s, i) {
        var hervor = S.sprachen.length ? S.sprachen.indexOf(s) !== -1 : i === 0;
        tags.push('<span class="tag' + (hervor ? ' lang' : '') + '">' + esc(sprachName(s)) + '</span>');
      });
    }
    if (e.src === 'own') tags.push('<span class="tag">' + esc(t('tag_eigen')) + '</span>');
    if (e.demo) tags.push('<span class="tag demo">' + esc(t('tag_beispiel')) + '</span>');
    else if (e.src === 'g') tags.push('<span class="tag g">' + esc(t('tag_google')) + '</span>');
    else if (e.src === 'osm') tags.push('<span class="tag g">' + esc(t('tag_name_frau')) + '</span>');
    if (e.offenJetzt === true) tags.push('<span class="tag open">' + esc(t('tag_offen')) + '</span>');
    else if (e.kassen && e.kassen.some(function (k) { return k !== 'Wahlärztin' && k !== 'Privat'; })) tags.push('<span class="tag">' + esc(t('tag_kasse')) + '</span>');
    return '<a class="card" href="' + profilLink(e) + '">' +
      '<div class="ava ' + farbe(e.id) + '">' + esc(initialen(e.name)) + '</div>' +
      '<div class="card-b">' +
      '<div class="name"><span>' + esc(nameVon(e)) + '</span>' + (e.geprueft ? IC.check(15) : '') + '</div>' +
      (meta ? '<div class="meta">' + esc(meta) + '</div>' : '') +
      (tags.length ? '<div class="tags">' + tags.join('') + '</div>' : '') +
      '</div></a>';
  }

  function hero() { return t('hero').split('\n').map(esc).join('<br>'); }

  // ───────────────────────── In-App-Update ─────────────────────────
  function updatePruefen(manuell) {
    if (!NATIV) return;
    var jetzt = Date.now();
    if (!manuell && jetzt - (lade('sie_upd_t', 0) || 0) < 6 * 3600 * 1000) {
      var gemerkt = lade('sie_upd', null);
      if (gemerkt && gemerkt.nr > BUILD) { S.update = gemerkt; updateAnzeigen(); }
      return;
    }
    fetch(RELEASE_API, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (d) {
        speichere('sie_upd_t', jetzt);
        var nr = parseInt(String(d.tag_name || '').replace(/\D/g, ''), 10) || 0;
        var apk = (d.assets || []).filter(function (a) { return /\.apk$/i.test(a.name || ''); })[0];
        var url = apk ? String(apk.browser_download_url || '') : '';
        if (nr > BUILD && url.indexOf(UPDATE_QUELLE) === 0) {
          S.update = { nr: nr, url: url };
          speichere('sie_upd', S.update);
        } else {
          S.update = null;
          speichere('sie_upd', null);
          if (manuell) toast(t('upd_aktuell'));
        }
        updateAnzeigen();
      })
      .catch(function () { if (manuell) toast(t('upd_fehler')); });
  }

  function updateBanner() {
    if (!S.update) return '';
    var laeuft = S.updStatus === 'laden';
    var unten = laeuft
      ? '<div class="upd-bar"><i style="width:' + Math.max(3, S.updP) + '%"></i></div>'
      : '';
    return '<div class="upd">' +
      '<div class="upd-t"><b>' + esc(t('upd_neu')) + '</b><span>' + esc(laeuft ? t('upd_laden', { p: S.updP }) : t('upd_text', { n: '1.0.' + S.update.nr })) + '</span>' + unten + '</div>' +
      (laeuft ? '' : '<button type="button" data-act="upd-start">' + esc(t('upd_btn')) + '</button>') +
      '</div>';
  }

  function updateAnzeigen() {
    Array.prototype.forEach.call(document.querySelectorAll('.upd-slot'), function (el) { el.innerHTML = updateBanner(); });
  }

  // wird von der Android-App aufgerufen
  window.sieUpdateStatus = function (status, p) {
    S.updStatus = status;
    S.updP = p || 0;
    if (status === 'erlaubnis') toast(t('upd_erlaubnis'));
    else if (status === 'fehler') { S.updStatus = ''; toast(t('upd_fehler')); }
    else if (status === 'fertig') { S.updStatus = ''; toast(t('upd_fertig')); }
    updateAnzeigen();
  };

  // ───────────────────────── Seiten ─────────────────────────
  // Einrichtung: 1 App-Sprache → 2 Ort → 3 Sprache der Ärztin
  var EIN = { schritt: 1, lang: '' };

  function einLeiste(weiterOk, letzter) {
    return '<div class="ein-leiste">' +
      '<div class="ein-punkte" aria-hidden="true">' + [1, 2, 3].map(function (n) { return '<i' + (n === EIN.schritt ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' +
      '<div class="ein-knoepfe' + (EIN.schritt === 1 ? ' einzeln' : '') + '">' +
      (EIN.schritt > 1 ? '<button type="button" class="btn" data-act="ein-zurueck">' + esc(t('zurueck')) + '</button>' : '') +
      '<button type="button" class="btn primary" data-act="ein-weiter"' + (weiterOk ? '' : ' disabled') + '>' + esc(letzter ? t('ein_fertig') : t('ein_weiter')) + '</button>' +
      '</div></div>';
  }

  function seiteEinrichtung() {
    var html = '<div class="screen ein">';
    if (EIN.schritt === 1) {
      var liste = APP_SPRACHEN.map(function (c) {
        var on = c === EIN.lang;
        return '<button type="button" class="opt' + (on ? ' on' : '') + '" data-act="ein-lang" data-v="' + c + '" dir="ltr" aria-pressed="' + on + '"><span lang="' + c + '" dir="auto">' + esc(TEXTE[c].name) + '</span>' + IC.tick() + '</button>';
      }).join('');
      html += '<div class="start-head"><div class="brand">SIE</div>' +
        '<h1 class="hero">' + (EIN.lang ? esc(t('ein_sprache_t')) : 'Sprache · Language<br>Dil · Jezik') + '</h1></div>' +
        '<div class="box" style="margin:22px 20px 0;padding:0 16px">' + liste + '</div>' +
        einLeiste(!!EIN.lang, false);
    } else if (EIN.schritt === 2) {
      var art = ortArt();
      var karte = function (act, icon, titelText, unter, aktiv) {
        return '<button type="button" class="ein-wahl' + (aktiv ? ' on' : '') + '" data-act="' + act + '">' +
          '<span class="cat-ic">' + icon + '</span><span class="ein-wahl-t"><b>' + esc(titelText) + '</b><span>' + esc(unter) + '</span></span>' +
          (aktiv ? IC.tick() : IC.right()) + '</button>';
      };
      html += '<div class="start-head"><div class="brand">SIE</div>' +
        '<h1 class="hero">' + esc(t('ein_ort_t')) + '</h1><p class="lead">' + esc(t('ein_ort_sub')) + '</p></div>' +
        '<div class="ein-liste">' +
        karte('ein-gps', svg(18, '<circle cx="12" cy="12" r="3"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3"></path><circle cx="12" cy="12" r="7"></circle>'), t('ein_gps'), art === 'gps' ? t('ein_gewaehlt', { x: t('mein_standort') }) : t('ein_gps_sub'), art === 'gps') +
        karte('ein-adresse', IC.pin(18), t('ein_adresse'), art === 'adresse' ? t('ein_gewaehlt', { x: S.ort.name }) : t('ein_adresse_sub'), art === 'adresse') +
        karte('ort', svg(18, '<path d="M3 21h18M5 21V8l7-5 7 5v13"></path><path d="M9 21v-6h6v6"></path>'), t('ein_stadt'), !art ? t('ein_gewaehlt', { x: S.ort.name }) : t('ein_stadt_sub'), !art) +
        '</div>' + einLeiste(true, false);
    } else {
      html += '<div class="start-head"><div class="brand">SIE</div>' +
        '<h1 class="hero">' + esc(t('ein_spricht_t')) + '</h1><p class="lead">' + esc(t('ein_spricht_sub')) + '</p></div>' +
        '<div class="section"><div class="chips">' + chipsHtml(SPRACHEN, S.sprachen, 'ein-spricht', sprachName) + '</div></div>' +
        einLeiste(true, true);
    }
    return html + '</div>';
  }

  function seiteSprachwahl() {
    var aktuell = S.lang || LANG;
    var liste = APP_SPRACHEN.map(function (c) {
      var on = c === aktuell;
      return '<button type="button" class="opt' + (on ? ' on' : '') + '" data-act="ui-lang" data-v="' + c + '" dir="ltr"><span lang="' + c + '" dir="auto">' + esc(TEXTE[c].name) + '</span>' + IC.tick() + '</button>';
    }).join('');
    return '<div class="screen">' +
      '<div class="start-head"><div class="brand">SIE</div>' +
      '<h1 class="hero">' + hero() + '</h1></div>' +
      '<div class="section"><div class="label" style="display:flex;align-items:center;gap:6px">' + IC.globe() + 'Sprache · Language · Dil · Jezik</div>' +
      '<div class="box" style="margin:0;padding:0 16px">' + liste + '</div></div>' +
      '</div>';
  }

  function seiteStart() {
    var chips = SPRACHEN_TOP.map(function (s) {
      var on = S.sprachen.indexOf(s) !== -1;
      return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="lang" data-v="' + esc(s) + '" aria-pressed="' + on + '">' + esc(sprachName(s)) + '</button>';
    }).join('');
    var mehrAn = S.sprachen.filter(function (s) { return SPRACHEN_TOP.indexOf(s) === -1; });
    chips += '<button type="button" class="chip' + (mehrAn.length ? ' on' : '') + '" data-act="lang-mehr">' +
      (mehrAn.length ? esc(mehrAn.map(sprachName).join(', ')) : '\u2066+ ' + SPRACHEN_MEHR.length + '\u2069') + '</button>';
    var cats = KAT_ORDER.map(function (k) {
      return '<button type="button" class="cat" data-act="kat" data-v="' + k + '">' +
        '<div class="cat-ic">' + svg(18, KAT[k].icon) + '</div>' +
        '<div class="cat-t">' + esc(fachLabel(k, '')) + '</div></button>';
    }).join('');
    return '<div class="screen">' +
      '<div class="start-head">' +
      '<div class="row-between"><div class="brand">SIE</div>' +
      '<button type="button" class="pill" data-act="ort">' + IC.pin(14) + '<span>' + esc(ortName()) + '</span></button></div>' +
      '<h1 class="hero">' + hero() + '</h1>' +
      '<p class="lead">' + esc(t('lead')) + '</p>' +
      '</div>' +
      '<div class="upd-slot">' + updateBanner() + '</div>' +
      '<form id="sform" class="searchbox" role="search">' +
      '<span style="color:#8C8188">' + IC.search(18) + '</span>' +
      '<input id="sinput" type="search" enterkeyhint="search" autocomplete="off" placeholder="' + esc(t('ph')) + '" aria-label="' + esc(t('suche_aria')) + '" value="' + esc(S.kat ? '' : S.q) + '">' +
      '</form>' +
      '<div class="section"><div class="label">' + esc(t('spricht')) + '</div><div class="chips">' + chips + '</div></div>' +
      '<div class="section"><div class="label">' + esc(t('bereiche')) + '</div><div class="grid2">' + cats + '</div></div>' +
      (DEMO && OSM !== null && !OSM.length ? '<div class="info">' + IC.info() + '<div>' + esc(t('demo')) + '</div></div>' : '') +
      '</div>';
  }

  function titel() {
    if (S.kat) return fachLabel(S.kat, S.fach);
    if (S.q) return '„' + S.q + '“';
    return t('alle_bereiche');
  }

  function seiteErgebnisse() {
    var unter = ortName() + ' · ' + (S.sprachen.length ? t('spricht_x', { x: S.sprachen.map(sprachName).join(', ') }) : t('alle_sprachen'));
    var sprachChip = S.sprachen.length === 0 ? t('f_sprache') : (S.sprachen.length === 1 ? sprachName(S.sprachen[0]) : t('f_n_sprachen', { n: S.sprachen.length })) + ' ✕';
    var kassenChip = S.kassen.length === 0 ? t('f_kassen') : (S.kassen.length === 1 ? kasseName(S.kassen[0]) : t('f_n_kassen', { n: S.kassen.length }));
    var ortChip = istWien()
      ? (S.bezirk ? S.bezirk + ' ' + (BEZIRKE.filter(function (b) { return b[0] === S.bezirk; })[0] || ['', ''])[1] : t('f_bezirk'))
      : t('f_umkreis', { n: S.radius });
    var html = '<div class="screen">' +
      '<div class="head"><button type="button" class="round" data-act="zurueck-start" aria-label="' + esc(t('zurueck')) + '">' + IC.back() + '</button>' +
      '<button type="button" class="head-t" data-act="fach"><div class="t"><span>' + esc(titel()) + '</span>' + IC.down() + '</div>' +
      '<div class="s">' + esc(unter) + '</div></button></div>' +
      '<div class="filters">' +
      '<button type="button" class="fchip' + (S.sprachen.length ? ' on' : '') + '" data-act="f-lang">' + esc(sprachChip) + '</button>' +
      '<button type="button" class="fchip' + (S.kassen.length ? ' on' : '') + '" data-act="f-kassen">' + esc(kassenChip) + '</button>' +
      '<button type="button" class="fchip' + (S.offen ? ' on' : '') + '" data-act="f-offen" aria-pressed="' + S.offen + '">' + esc(t('f_offen')) + '</button>' +
      '<button type="button" class="fchip' + ((istWien() && S.bezirk) || (!istWien() && S.radius !== 25) ? ' on' : '') + '" data-act="f-bezirk">' + esc(ortChip) + '</button>' +
      '<button type="button" class="fchip" data-act="f-sort" aria-label="' + esc(t('sortieren') + ': ' + t('s_' + S.sort)) + '">' + IC.sort() + esc(t('sk_' + S.sort)) + '</button>' +
      '</div>';

    if (S.loading) {
      return html + '<div class="count">' + esc(t('suche_laeuft')) + '</div><div class="list"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></div>';
    }
    var n = S.main.length;
    var wort = S.kat ? fachLabel(S.kat, S.fach) : '';
    if (n || !S.rest.length) html += '<div class="count">' + esc(n === 1 ? t('gefunden1') : (S.kat ? t('gefunden', { n: n, was: wort }) : t('karte_n', { n: n }))) + '</div>';
    if (n) html += '<div class="list">' + S.main.map(karte).join('') + '</div>';
    else if (!S.rest.length) {
      html += '<div class="empty"><b>' + esc(S.fehler ? t('fehler_titel') : t('leer_titel')) + '</b>' +
        esc(S.fehler || t('leer_text')) +
        '<br><a class="btn-link" href="#/vorschlagen">' + esc(t('vorschlagen')) + '</a></div>';
    }
    if (S.rest.length) {
      var restTitel = S.sprachen.length || S.kassen.length ? t('rest_unbekannt') : t('rest_google');
      html += '<div class="sub-h">' + esc(restTitel) + '</div><div class="list">' + S.rest.map(karte).join('') + '</div>';
    }
    if (n || S.rest.length) {
      html += '<div class="info">' + IC.info() + '<div>' + esc(t('info_haken')) + '</div></div>';
    }
    return html + '</div>';
  }

  function seiteProfil(e) {
    if (!e) {
      return '<div class="screen"><div class="prof-head"><button type="button" class="round" data-act="zurueck" aria-label="' + esc(t('zurueck')) + '">' + IC.back() + '</button></div>' +
        '<div class="empty"><b>' + esc(t('nf_titel')) + '</b>' + esc(t('nf_text')) + '</div></div>';
    }
    var fav = !!favs[schluessel(e)];
    var tel = e.telefon ? 'tel:' + e.telefon.replace(/[^\d+]/g, '') : '';
    var route;
    if (e.lat != null && e.lng != null) {
      if (IS_APP) route = 'geo:' + e.lat + ',' + e.lng + '?q=' + e.lat + ',' + e.lng + '(' + encodeURIComponent(nameVon(e)) + ')';
      else if (IS_IOS) route = 'https://maps.apple.com/?daddr=' + e.lat + ',' + e.lng;
      else route = 'https://www.google.com/maps/dir/?api=1&destination=' + e.lat + ',' + e.lng;
    } else if (e.adresse) {
      route = IS_APP ? 'geo:0,0?q=' + encodeURIComponent(e.adresse) : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.adresse);
    } else route = '';

    var sub = einzelVon(e);
    var eigen = e.src === 'own';
    var hinweis = e.demo ? '<span class="tag demo">' + esc(t('beispiel_eintrag')) + '</span>' : (e.src === 'g' ? '<span class="tag g">' + esc(t('google_nb')) + '</span>' : e.src === 'osm' ? '<span class="tag g">' + esc(t('osm_nb')) + '</span>' : (eigen ? '<span class="tag">' + esc(t('tag_eigen')) + '</span>' : ''));

    var spricht;
    if (e.sprachen && e.sprachen.length) {
      var wunsch = wunschSprachen();
      spricht = '<div style="display:flex;flex-wrap:wrap;gap:6px">' + e.sprachen.map(function (s, i) {
        var hervor = wunsch.length ? wunsch.indexOf(s) !== -1 : i === 0;
        return '<span class="ptag' + (hervor ? ' lang' : '') + '">' + esc(sprachName(s)) + '</span>';
      }).join('') + '</div>';
    } else {
      spricht = '<div style="font-size:14px;color:#6B6168">' + esc(t('nicht_bekannt')) +
        (e.src === 'g' || e.src === 'osm' ? ' · <a href="#/vorschlagen/' + e.src + '/' + encodeURIComponent(e.id) + '" style="font-weight:500;text-decoration:none">' + esc(t('ergaenzen')) + '</a>' : '') + '</div>';
    }

    var zeilen = '';
    if (e.adresse) zeilen += '<div class="box-row"><span class="k">' + esc(t('adresse')) + '</span><span class="v" dir="auto">' + esc(e.adresse) + '</span></div>';
    var heute = heuteText(e);
    if (heute) {
      var kl = e.offenJetzt === true ? 'v-open' : (e.offenJetzt === false ? 'v-closed' : '');
      zeilen += '<div class="box-row"><span class="k">' + esc(t('heute')) + '</span><span class="v ' + kl + '">' + esc(heute) + '</span></div>';
    }
    if (e.kassen) zeilen += '<div class="box-row"><span class="k">' + esc(t('f_kassen')) + '</span><span class="v">' + esc(e.kassen.map(kasseName).join(', ')) + '</span></div>';
    if (e.src === 'osm' && e.gemischt) zeilen += '<div class="box-row"><span class="k">' + esc(t('team')) + '</span><span class="v">' + esc(t('team_gemischt')) + '</span></div>';
    if (e.team !== null) zeilen += '<div class="box-row"><span class="k">' + esc(t('team')) + '</span><span class="v">' + esc(e.team ? t('team_frauen') : t('team_gemischt')) + '</span></div>';
    if (e.telefon) zeilen += '<div class="box-row"><span class="k">' + esc(t('telefon')) + '</span><span class="v" dir="ltr">' + esc(e.telefon) + '</span></div>';
    if (e.notiz) zeilen += '<div class="box-row"><span class="k">' + esc(t('notiz')) + '</span><span class="v" style="white-space:pre-line">' + esc(e.notiz) + '</span></div>';
    if (e.website) zeilen += '<div class="box-row"><span class="k">' + esc(t('website')) + '</span><span class="v"><a href="' + esc(e.website) + '" target="_blank" rel="noopener" style="text-decoration:none">' + esc(t('oeffnen')) + '</a></span></div>';

    var fuss = eigen
      ? '<button type="button" class="btn-link" data-act="eigen-loeschen" data-id="' + esc(e.id) + '" style="color:#A1372E">' + esc(t('loeschen')) + '</button>'
      : e.src === 'g' || e.src === 'osm'
      ? esc(t('kennst')) + ' <a href="#/vorschlagen/' + e.src + '/' + encodeURIComponent(e.id) + '">' + esc(t('angaben_erg')) + '</a>' +
        (e.src === 'osm' ? ' · <a href="#/melden/osm/' + encodeURIComponent(e.id) + '">' + esc(t('melden')) + '</a>' : '')
      : esc(t('falsch')) + ' <a href="#/melden/' + e.src + '/' + encodeURIComponent(e.id) + '">' + esc(t('melden')) + '</a>';

    return '<div class="screen">' +
      '<div class="prof-head"><button type="button" class="round" data-act="zurueck" aria-label="' + esc(t('zurueck')) + '">' + IC.back() + '</button>' +
      (eigen
        ? '<a class="round accent" href="#/meine/bearbeiten/' + encodeURIComponent(e.id) + '" aria-label="' + esc(t('bearbeiten')) + '">' + IC.edit() + '</a></div>'
        : '<button type="button" class="round accent" data-act="fav" data-k="' + esc(schluessel(e)) + '" aria-label="' + esc(fav ? t('nicht_merken') : t('merken')) + '" aria-pressed="' + fav + '">' + IC.heart(fav) + '</button></div>') +
      '<div class="prof-top"><div class="ava big ' + farbe(e.id) + '">' + esc(initialen(e.name)) + '</div>' +
      '<div class="prof-name"><span>' + esc(nameVon(e)) + '</span>' + (e.geprueft ? IC.check(18) : '') + '</div>' +
      (sub ? '<div class="prof-sub">' + esc(sub) + '</div>' : '') + hinweis + '</div>' +
      '<div class="actions">' +
      '<a class="btn primary' + (tel ? '' : ' off') + '" href="' + (tel || '#') + '"' + (tel ? '' : ' aria-disabled="true" tabindex="-1"') + '>' + IC.phone() + esc(t('anrufen')) + '</a>' +
      '<a class="btn' + (route ? '' : ' off') + '" href="' + esc(route || '#') + '"' + (route && route.indexOf('http') === 0 ? ' target="_blank" rel="noopener"' : '') + (route ? '' : ' aria-disabled="true" tabindex="-1"') + '>' + IC.route() + esc(t('route')) + '</a>' +
      '</div>' +
      '<div class="box"><div class="box-col"' + (zeilen ? '' : ' style="border-bottom:0"') + '><div class="l">' + esc(t('spricht')) + '</div>' + spricht + '</div>' + zeilen + '</div>' +
      (e.demo ? '' : '<div class="foot">' + fuss + '</div>') +
      '</div>';
  }

  function seiteMeine() {
    var liste = Object.keys(favs).map(function (k) { return favs[k]; }).concat(meine.map(ausEigen));
    var gruppen = {};
    liste.forEach(function (e) {
      if (e.src !== 'g' && e.src !== 'own' && e.hz === undefined) e.hz = null;
      cache[schluessel(e)] = e;
      e.dist = e.lat != null && e.lng != null ? km(S.ort.lat, S.ort.lng, e.lat, e.lng) : null;
      var g = kurzVon(e) || t('sonstige');
      (gruppen[g] = gruppen[g] || []).push(e);
    });
    var namen = Object.keys(gruppen).sort(function (a, b) {
      if (a === t('sonstige')) return 1;
      if (b === t('sonstige')) return -1;
      return a.localeCompare(b, LANG);
    });
    var html = '<div class="screen"><div class="page-title"><h1>' + esc(t('tab_gemerkt')) + '</h1></div>' +
      '<div class="actions" style="grid-template-columns:minmax(0,1fr)"><a class="btn" href="#/meine/neu">' + IC.plus() + esc(t('meine_neu')) + '</a></div>';
    if (!liste.length) {
      return html + '<div class="empty"><b>' + esc(t('gem_leer')) + '</b>' + esc(t('gem_leer_t')) + '</div></div>';
    }
    namen.forEach(function (n) {
      var g = gruppen[n].sort(function (a, b) { return nameVon(a).localeCompare(nameVon(b), LANG); });
      html += '<div class="sub-h">' + esc(n) + '</div><div class="list">' + g.map(karte).join('') + '</div>';
    });
    return html + '</div>';
  }

  function fachAuswahlHtml(kat, fach) {
    var wert = kat ? kat + '|' + (fach || '') : '';
    var html = '<option value=""' + (wert ? '' : ' selected') + '>—</option>';
    KAT_ORDER.forEach(function (k) {
      html += '<optgroup label="' + esc(fachLabel(k, '')) + '">' + KAT[k].fach.map(function (f) {
        var v = k + '|' + f.id;
        return '<option value="' + v + '"' + (v === wert ? ' selected' : '') + '>' + esc(f.id ? fachKurz(k, f.id) : fachLabel(k, '')) + '</option>';
      }).join('') + '</optgroup>';
    });
    return html;
  }

  function seiteEigen(o) {
    var v = o || {};
    return '<div class="screen">' +
      '<div class="head"><button type="button" class="round" data-act="zurueck" aria-label="' + esc(t('zurueck')) + '">' + IC.back() + '</button>' +
      '<div class="head-t"><div class="t"><span>' + esc(o ? t('bearbeiten') : t('meine_neu')) + '</span></div><div class="s">' + esc(t('eigen_hint')) + '</div></div></div>' +
      '<form id="eform" class="form" novalidate>' +
      (o ? '<input type="hidden" name="eid" value="' + esc(o.id) + '">' : '') +
      '<label class="field"><span>' + esc(t('v_name')) + '</span><input name="name" required maxlength="120" value="' + esc(v.name || '') + '"></label>' +
      '<label class="field"><span>' + esc(t('v_fach')) + '</span><select name="fach">' + fachAuswahlHtml(v.kat, v.fach) + '</select></label>' +
      '<label class="field"><span>' + esc(t('telefon')) + '</span><input name="telefon" type="tel" dir="ltr" maxlength="40" value="' + esc(v.telefon || '') + '"></label>' +
      '<label class="field"><span>' + esc(t('adresse')) + '</span><input name="strasse" maxlength="160" value="' + esc(v.strasse || '') + '"></label>' +
      '<div style="display:grid;grid-template-columns:110px minmax(0,1fr);gap:10px">' +
      '<label class="field"><span>' + esc(t('v_plz')) + '</span><input name="plz" inputmode="numeric" maxlength="5" value="' + esc(v.plz || '') + '"></label>' +
      '<label class="field"><span>' + esc(t('v_ort')) + '</span><input name="ort" maxlength="80" value="' + esc(v.ort || '') + '"></label></div>' +
      '<div class="field"><span>' + esc(t('spricht')) + '</span><div class="chips">' + chipsHtml(SPRACHEN, formSprachen, 'v-lang', sprachName) + '</div></div>' +
      '<label class="field"><span>' + esc(t('notiz')) + '</span><textarea name="notiz" maxlength="500" placeholder="' + esc(t('notiz_ph')) + '">' + esc(v.notiz || '') + '</textarea></label>' +
      '<button type="submit" class="btn primary" style="margin-top:6px">' + esc(t('speichern')) + '</button>' +
      '</form></div>';
  }

  function schalter(key, an, text, klein) {
    return '<div class="switch-row"><div>' + esc(text) + (klein ? '<small>' + esc(klein) + '</small>' : '') + '</div>' +
      '<button type="button" class="switch' + (an ? ' on' : '') + '" role="switch" aria-checked="' + an + '" aria-label="' + esc(text) + '" data-act="schalter" data-k="' + key + '"></button></div>';
  }

  function seiteIch() {
    function status(ok, text) { return '<div class="switch-row"><div>' + esc(text) + '</div><div class="status"><span class="dot' + (ok ? ' ok' : '') + '"></span>' + esc(ok ? t('verbunden') : t('nicht_einger')) + '</div></div>'; }
    return '<div class="screen"><div class="page-title"><h1>' + esc(t('tab_ich')) + '</h1></div>' +
      '<div class="box" style="margin-top:20px">' +
      '<button type="button" class="link-row" data-act="app-sprache"><span>' + esc(t('app_sprache')) + '</span><span class="v" style="display:flex;align-items:center;gap:6px">' + esc(L.name) + IC.right() + '</span></button>' +
      '<button type="button" class="link-row" data-act="ort"><span>' + esc(t('mein_ort')) + '</span><span class="v" style="display:flex;align-items:center;gap:6px">' + esc(ortName()) + IC.right() + '</span></button>' +
      '</div>' +
      '<div class="box">' +
      schalter('nurGeprueft', S.nurGeprueft, t('nur_gepr'), t('nur_gepr_t')) +
      (HAS_G ? schalter('mitGoogle', S.mitGoogle, t('mit_g'), t('mit_g_t')) : '') +
      '</div>' +
      '<div class="box">' +
      '<a class="link-row" href="#/vorschlagen"><span>' + esc(t('vorschlagen')) + '</span>' + IC.right() + '</a>' +
      '<button type="button" class="link-row" data-act="einrichtung"><span>' + esc(t('einrichtung')) + '</span>' + IC.right() + '</button>' +
      '</div>' +
      '<div class="box">' + status(HAS_SB, t('db')) + status(HAS_G, 'Google Places') + '</div>' +
      '<div class="upd-slot">' + updateBanner() + '</div>' +
      '<div class="box">' +
      '<div class="switch-row"><div>' + esc(t('version')) + '</div><div class="status" dir="ltr">' + (BUILD ? '1.0.' + BUILD : 'Web') + '</div></div>' +
      (NATIV ? '<button type="button" class="link-row" data-act="upd-check"><span>' + esc(t('upd_suchen')) + '</span>' + IC.right() + '</button>' : '') +
      '</div>' +
      '<div class="foot" style="margin-top:18px;line-height:19px">' + esc(t('about')) + '</div>' +
      '<div class="foot" style="margin-top:8px;font-size:12px">' + esc(t('osm_quelle')) + '</div>' +
      '</div>';
  }

  function seiteKarte() {
    var punkte = S.main.concat(S.rest).filter(function (e) { return e.lat != null && e.lng != null; });
    var unter = S.gesucht ? (t('karte_n', { n: punkte.length }) + ' · ' + titel()) : t('karte_hint');
    return '<div class="screen"><div class="page-title"><h1>' + esc(t('tab_karte')) + '</h1><div style="font-size:13px;color:#6B6168;margin-top:4px">' + esc(unter) + '</div></div>' +
      '<div class="map-wrap"><div id="map" role="region" aria-label="' + esc(t('tab_karte')) + '"></div></div></div>';
  }

  function chipsHtml(liste, an, act, namen) {
    return liste.map(function (s) {
      var on = an.indexOf(s) !== -1;
      return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="' + act + '" data-v="' + esc(s) + '" aria-pressed="' + on + '">' + esc(namen(s)) + '</button>';
    }).join('');
  }

  function fachOptionen(kat, wahl) {
    var k = KAT[kat] || KAT.aerztin;
    return k.fach.map(function (f) {
      return '<option value="' + f.id + '"' + (f.id === wahl ? ' selected' : '') + '>' + esc(f.id ? fachKurz(kat, f.id) : t('v_allg')) + '</option>';
    }).join('');
  }

  function seiteVorschlag(vorlage) {
    var v = vorlage || {};
    var kat = v.kat || S.kat || 'aerztin';
    return '<div class="screen">' +
      '<div class="head"><button type="button" class="round" data-act="zurueck" aria-label="' + esc(t('zurueck')) + '">' + IC.back() + '</button>' +
      '<div class="head-t"><div class="t"><span>' + esc(t('vorschlagen')) + '</span></div><div class="s">' + esc(t('v_sub')) + '</div></div></div>' +
      '<form id="vform" class="form" novalidate>' +
      (v.id ? '<input type="hidden" name="gid" value="' + esc(v.id) + '">' : '') +
      (v.osmLat != null ? '<input type="hidden" name="olat" value="' + esc(v.osmLat) + '"><input type="hidden" name="olng" value="' + esc(v.osmLng) + '">' : '') +
      '<label class="field"><span>' + esc(t('v_name')) + '</span><input name="name" required maxlength="120" value="' + esc(v.name || '') + '"></label>' +
      '<label class="field"><span>' + esc(t('bereich')) + '</span><select name="kategorie" id="vkat">' + KAT_ORDER.map(function (k) {
        return '<option value="' + k + '"' + (k === kat ? ' selected' : '') + '>' + esc(fachLabel(k, '')) + '</option>';
      }).join('') + '</select></label>' +
      '<label class="field"><span>' + esc(t('v_fach')) + '</span><select name="fachrichtung" id="vfach">' + fachOptionen(kat, v.fach || '') + '</select></label>' +
      '<label class="field"><span>' + esc(t('adresse')) + '</span><input name="strasse" maxlength="160" autocomplete="street-address" value="' + esc(v.strasse || v.adresse || '') + '"></label>' +
      '<div style="display:grid;grid-template-columns:110px minmax(0,1fr);gap:10px">' +
      '<label class="field"><span>' + esc(t('v_plz')) + '</span><input name="plz" inputmode="numeric" maxlength="4" value="' + esc(v.plz || '') + '"></label>' +
      '<label class="field"><span>' + esc(t('v_ort')) + '</span><input name="ort" maxlength="80" value="' + esc(v.ort || (ortArt() ? '' : S.ort.name)) + '"></label></div>' +
      '<label class="field"><span>' + esc(t('telefon')) + '</span><input name="telefon" type="tel" dir="ltr" maxlength="40" value="' + esc(v.telefon || '') + '"></label>' +
      '<div class="field"><span>' + esc(t('spricht')) + '</span><div class="chips">' + chipsHtml(SPRACHEN, formSprachen, 'v-lang', sprachName) + '</div></div>' +
      '<div class="field"><span>' + esc(t('f_kassen')) + '</span><div class="chips">' + chipsHtml(KASSEN, formKassen, 'v-kasse', kasseName) + '</div></div>' +
      '<label class="field"><span>' + esc(t('v_team')) + '</span><select name="team"><option value="">' + esc(t('v_weiss')) + '</option><option value="ja">' + esc(t('v_ja')) + '</option><option value="nein">' + esc(t('v_nein')) + '</option></select></label>' +
      '<button type="submit" class="btn primary" style="margin-top:6px">' + esc(t('v_senden')) + '</button>' +
      '</form></div>';
  }

  function seiteMelden(e) {
    var gruende = [1, 2, 3, 4, 5, 6].map(function (i) { return '<option value="' + i + '">' + esc(t('g' + i)) + '</option>'; }).join('');
    return '<div class="screen">' +
      '<div class="head"><button type="button" class="round" data-act="zurueck" aria-label="' + esc(t('zurueck')) + '">' + IC.back() + '</button>' +
      '<div class="head-t"><div class="t"><span>' + esc(t('m_titel')) + '</span></div><div class="s">' + esc(e ? nameVon(e) : '') + '</div></div></div>' +
      '<form id="mform" class="form" novalidate>' +
      '<label class="field"><span>' + esc(t('m_was')) + '</span><select name="grund">' + gruende + '</select></label>' +
      '<label class="field"><span>' + esc(t('m_details')) + '</span><textarea name="text" maxlength="1000"></textarea></label>' +
      '<button type="submit" class="btn primary">' + esc(t('m_senden')) + '</button>' +
      '</form></div>';
  }

  // ───────────────────────── Router ─────────────────────────
  function route() {
    var h = (location.hash || '#/').slice(1);
    var teile = h.split('/').filter(Boolean).map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    return { name: teile[0] || 'start', a: teile[1] || '', b: teile[2] || '' };
  }

  function eintragHolen(src, id) {
    var k = src + ':' + id;
    if (cache[k]) return Promise.resolve(cache[k]);
    if (favs[k]) return Promise.resolve(favs[k]);
    if (src === 'osm') {
      return ladeOsm().then(function (liste) { return liste.filter(function (x) { return x.id === id; })[0] || null; });
    }
    if (src === 'own') {
      var o = eigenFinden(id);
      return Promise.resolve(o ? ausEigen(o) : null);
    }
    if (src === 'demo') {
      var b = BEISPIELE.filter(function (x) { return x.id === id; })[0];
      return Promise.resolve(b ? ausDb(b, true) : null);
    }
    if (src === 'db' && HAS_SB) return sbEinzeln(id).catch(function () { return null; });
    if (src === 'g' && HAS_G) return gEinzeln(id).catch(function () { return null; });
    return Promise.resolve(null);
  }

  var letzteRoute = '';
  var aktTab = 'suche';
  function zeichnen(gleicheSeite) {
    var r = route();
    var app = $('#app');
    var tabbar = $('#tabbar');

    document.body.classList.toggle('ein-aktiv', !S.lang || !S.eingerichtet);
    if (!S.lang || !S.eingerichtet) {
      tabbar.style.display = 'none';
      var gleich = gleicheSeite && letzteRoute === 'einrichtung/' + EIN.schritt;
      letzteRoute = 'einrichtung/' + EIN.schritt;
      app.innerHTML = seiteEinrichtung();
      if (gleich) { var sc0 = app.querySelector('.screen'); if (sc0) sc0.classList.add('ohne-anim'); }
      else window.scrollTo(0, 0);
      return;
    }
    tabbar.style.display = '';

    var routeKey = r.name + '/' + r.a + '/' + r.b;
    var scrollen = !gleicheSeite || routeKey !== letzteRoute;
    letzteRoute = routeKey;

    if (mapObj && r.name !== 'karte') { mapObj.remove(); mapObj = null; }

    // Unterseiten (Profil, Formulare) behalten den Reiter, von dem man gekommen ist
    var tabZu = { start: 'suche', ergebnisse: 'suche', karte: 'karte', meine: 'meine', gemerkt: 'meine', ich: 'ich' };
    if (tabZu[r.name]) aktTab = tabZu[r.name];
    else if (r.name === 'profil' && r.a === 'own') aktTab = 'meine';
    var tab = aktTab;
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (el) {
      var on = el.getAttribute('data-tab') === tab;
      el.classList.toggle('on', on);
      if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    });

    if (r.name === 'ergebnisse') {
      app.innerHTML = seiteErgebnisse();
    } else if (r.name === 'profil') {
      var k = r.a + ':' + r.b;
      if (cache[k] || favs[k] || r.a === 'demo' || r.a === 'own') {
        eintragHolen(r.a, r.b).then(function (e) { app.innerHTML = seiteProfil(e); });
      } else {
        app.innerHTML = '<div class="screen"><div class="prof-head"><button type="button" class="round" data-act="zurueck" aria-label="' + esc(t('zurueck')) + '">' + IC.back() + '</button></div><div class="list" style="padding-top:24px"><div class="skel"></div><div class="skel"></div></div></div>';
        eintragHolen(r.a, r.b).then(function (e) {
          if (route().b !== r.b) return;
          if (e) cache[schluessel(e)] = e;
          app.innerHTML = seiteProfil(e);
        });
      }
    } else if (r.name === 'karte') {
      app.innerHTML = seiteKarte();
      karteZeichnen();
    } else if (r.name === 'meine' || r.name === 'gemerkt') {
      if (r.a === 'neu' || (r.a === 'bearbeiten' && r.b)) {
        var eo = r.a === 'bearbeiten' ? eigenFinden(r.b) : null;
        if (scrollen) formSprachen = eo && Array.isArray(eo.sprachen) ? eo.sprachen.slice() : [];
        app.innerHTML = seiteEigen(eo);
      } else {
        app.innerHTML = seiteMeine();
      }
    } else if (r.name === 'ich') {
      app.innerHTML = seiteIch();
    } else if (r.name === 'vorschlagen') {
      if ((r.a === 'g' || r.a === 'osm') && r.b) {
        eintragHolen(r.a, r.b).then(function (e) {
          if (scrollen) { formSprachen = []; formKassen = []; }
          app.innerHTML = seiteVorschlag(e ? { id: r.a === 'g' ? e.id : '', name: e.name, kat: e.kat, fach: e.fach, adresse: e.strasse || e.adresse.replace(/,?\s*\d{4}\s.*$/, ''), plz: e.plz, ort: e.ort, telefon: e.telefon, osmLat: e.lat, osmLng: e.lng } : null);
        });
      } else {
        if (scrollen) { formSprachen = []; formKassen = []; }
        app.innerHTML = seiteVorschlag(null);
      }
    } else if (r.name === 'melden') {
      eintragHolen(r.a, r.b).then(function (e) { app.innerHTML = seiteMelden(e); });
    } else {
      app.innerHTML = seiteStart();
    }
    if (scrollen) window.scrollTo(0, 0);
    else { var sc = app.querySelector('.screen'); if (sc) sc.classList.add('ohne-anim'); }
  }

  window.addEventListener('hashchange', function () {
    navCount++;
    schliesseBlatt();
    if (route().name === 'ergebnisse' && !S.loading && S.lang) suchen(false);
    else zeichnen(false);
  });

  // ───────────────────────── Karte (Leaflet) ─────────────────────────
  var leafletLaden = null;
  function ladeLeaflet() {
    if (window.L && window.L.map) return Promise.resolve(window.L);
    if (leafletLaden) return leafletLaden;
    leafletLaden = new Promise(function (ok, nein) {
      var css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
      document.head.appendChild(css);
      var js = document.createElement('script');
      js.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
      js.onload = function () { ok(window.L); };
      js.onerror = function () { leafletLaden = null; nein(new Error(t('karte_fehler'))); };
      document.head.appendChild(js);
    });
    return leafletLaden;
  }

  function karteZeichnen() {
    ladeLeaflet().then(function (Lf) {
      var el = document.getElementById('map');
      if (!el || route().name !== 'karte') return;
      if (mapObj) { mapObj.remove(); mapObj = null; }
      mapObj = Lf.map(el, { zoomControl: false, attributionControl: true }).setView([S.ort.lat, S.ort.lng], istWien() ? 12 : 11);
      Lf.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; OpenStreetMap'
      }).addTo(mapObj);
      Lf.control.zoom({ position: 'bottomright' }).addTo(mapObj);
      var punkte = S.main.concat(S.rest).filter(function (e) { return e.lat != null && e.lng != null; });
      var grenzen = [];
      punkte.forEach(function (e) {
        var google = e.src === 'g';
        Lf.circleMarker([e.lat, e.lng], {
          radius: 9, weight: 3, color: '#FFFFFF', fillOpacity: 1, fillColor: google ? '#C77A2E' : '#7A3E65'
        }).addTo(mapObj).bindPopup('<a href="' + profilLink(e) + '">' + esc(nameVon(e)) + '</a><br>' + esc(kurzVon(e)) + (google ? '<br><span style="color:#8A4B12">' + esc(t('tag_google')) + '</span>' : ''));
        grenzen.push([e.lat, e.lng]);
      });
      if (ortArt()) Lf.circleMarker([S.ort.lat, S.ort.lng], { radius: 6, weight: 3, color: '#FFFFFF', fillColor: '#3D7BF7', fillOpacity: 1 }).addTo(mapObj);
      if (grenzen.length > 1) mapObj.fitBounds(grenzen, { padding: [36, 36], maxZoom: 15 });
      else if (grenzen.length === 1) mapObj.setView(grenzen[0], 15);
      setTimeout(function () { if (mapObj) mapObj.invalidateSize(); }, 60);
    }).catch(function (e) {
      var el = document.getElementById('map');
      if (el) el.innerHTML = '<div class="empty" style="margin-top:60px"><b>' + esc(t('keine_karte')) + '</b>' + esc(e.message) + '</div>';
    });
  }

  // ───────────────────────── Auswahl-Blatt ─────────────────────────
  var blatt = null;
  function oeffneBlatt(opts) {
    // opts: { titel, optionen:[{v,t}], mehrfach, gewaehlt:[], fertig:function(werte) }
    blatt = { opts: opts, wahl: (opts.gewaehlt || []).slice() };
    blattZeichnen();
  }
  function blattZeichnen() {
    if (!blatt) return;
    var o = blatt.opts;
    var liste = o.optionen.map(function (op) {
      var on = blatt.wahl.indexOf(op.v) !== -1;
      return '<button type="button" class="opt' + (on ? ' on' : '') + '" data-act="opt" data-v="' + esc(op.v) + '" aria-pressed="' + on + '"><span' + (op.dir ? ' dir="auto"' : '') + '>' + esc(op.t) + '</span>' + IC.tick() + '</button>';
    }).join('');
    var kopf = '<b>' + esc(o.titel) + '</b>' +
      (o.mehrfach ? '<span style="display:flex;gap:8px">' + (blatt.wahl.length ? '<button type="button" data-act="blatt-reset" style="color:#6B6168">' + esc(t('reset')) + '</button>' : '') + '<button type="button" data-act="blatt-ok">' + esc(t('fertig')) + '</button></span>' : '<button type="button" data-act="blatt-zu">' + esc(t('schliessen')) + '</button>');
    var offen = document.querySelector('#sheet-root .sheet');
    if (offen && offen.getAttribute('data-art') === 'liste') {
      // schon offen: nur Kopf und Liste tauschen – sonst fährt das Fenster jedes Mal neu hoch
      offen.querySelector('.sheet-h').innerHTML = kopf;
      var sl = offen.querySelector('.sheet-list'), pos = sl.scrollTop;
      sl.innerHTML = liste;
      sl.scrollTop = pos;
      return;
    }
    $('#sheet-root').innerHTML = '<div class="sheet-bg" data-act="blatt-zu"></div>' +
      '<div class="sheet" data-art="liste" role="dialog" aria-modal="true" aria-label="' + esc(o.titel) + '"><div class="sheet-grip"></div>' +
      '<div class="sheet-h">' + kopf + '</div><div class="sheet-list">' + liste + '</div></div>';
    document.body.style.overflow = 'hidden';
  }
  function schliesseBlatt() {
    blatt = null;
    adrOffen = false;
    $('#sheet-root').innerHTML = '';
    document.body.style.overflow = '';
  }

  // ───────────────────────── Aktionen ─────────────────────────
  function sprachBlatt() {
    oeffneBlatt({
      titel: t('spricht'), mehrfach: true, gewaehlt: S.sprachen,
      optionen: SPRACHEN.map(function (s) { return { v: s, t: sprachName(s) }; }),
      fertig: function (w) { S.sprachen = w; einstellungenSpeichern(); nachFilter(); }
    });
  }

  function nachFilter() {
    if (route().name === 'ergebnisse') filtern(); else zeichnen(true);
  }

  function standortHolen(ok, fehler) {
    if (!navigator.geolocation) { toast(t('st_nicht')); if (fehler) fehler(); return; }
    toast(t('st_suche'));
    navigator.geolocation.getCurrentPosition(function (pos) {
      S.ort = { name: 'Mein Standort', lat: pos.coords.latitude, lng: pos.coords.longitude, art: 'gps' };
      S.bezirk = '';
      einstellungenSpeichern();
      ok();
    }, function () {
      if (fehler) fehler(); else toast(t('st_fehler'));
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  }

  // Adresse suchen (OpenStreetMap / Nominatim – kein Schlüssel nötig, nur auf Knopfdruck)
  var adrTreffer = [], adrFertig = null, adrOffen = false;
  function adressBlatt(fertig) {
    blatt = null;
    adrFertig = fertig;
    adrTreffer = [];
    adrOffen = true;
    $('#sheet-root').innerHTML = '<div class="sheet-bg" data-act="blatt-zu"></div>' +
      '<div class="sheet" data-art="adresse" role="dialog" aria-modal="true" aria-label="' + esc(t('ein_adresse')) + '"><div class="sheet-grip"></div>' +
      '<div class="sheet-h"><b>' + esc(t('ein_adresse')) + '</b><button type="button" data-act="blatt-zu">' + esc(t('schliessen')) + '</button></div>' +
      '<form id="aform" class="adr-form" role="search"><input id="ainput" type="search" enterkeyhint="search" autocomplete="street-address" placeholder="' + esc(t('adr_ph')) + '" aria-label="' + esc(t('ein_adresse')) + '">' +
      '<button type="submit">' + esc(t('adr_suchen')) + '</button></form>' +
      '<div class="sheet-list" id="adr-liste"></div></div>';
    document.body.style.overflow = 'hidden';
    setTimeout(function () { var i = document.getElementById('ainput'); if (i) i.focus(); }, 280);
  }
  function adresseSuchen(text) {
    var liste = document.getElementById('adr-liste');
    if (!liste || !text) return;
    liste.innerHTML = '<div class="adr-info">' + esc(t('suche_laeuft')) + '</div>';
    var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=at&accept-language=' +
      encodeURIComponent(LANG === 'de' ? 'de' : LANG + ',de') + '&q=' + encodeURIComponent(text);
    fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (d) {
        adrTreffer = (d || []).map(function (x) {
          var a = x.address || {};
          var strasse = [a.road || a.pedestrian || a.square || '', a.house_number || ''].join(' ').trim();
          var ort = [a.postcode || '', a.city || a.town || a.village || a.municipality || ''].join(' ').trim();
          var kurz = [strasse || x.name || '', ort].filter(Boolean).join(', ') || String(x.display_name || '').split(',').slice(0, 3).join(',');
          return { name: kurz, lat: parseFloat(x.lat), lng: parseFloat(x.lon) };
        }).filter(function (x) { return !isNaN(x.lat) && !isNaN(x.lng); });
        var el = document.getElementById('adr-liste');
        if (!el) return;
        el.innerHTML = adrTreffer.length ? adrTreffer.map(function (x, i) {
          return '<button type="button" class="opt" data-act="adr-wahl" data-v="' + i + '"><span style="display:flex;align-items:center;gap:10px">' + IC.pin(16) + esc(x.name) + '</span></button>';
        }).join('') : '<div class="adr-info">' + esc(t('adr_keine')) + '</div>';
      })
      .catch(function () {
        var el = document.getElementById('adr-liste');
        if (el) el.innerHTML = '<div class="adr-info">' + esc(t('karte_fehler').split('.')[0]) + '</div>';
      });
  }

  function nachOrtwechsel() {
    if (route().name === 'ergebnisse') suchen(false); else zeichnen(true);
  }

  function ortBlatt() {
    var opt = [{ v: '__standort', t: t('ein_gps') }, { v: '__adresse', t: t('ein_adresse') + (ortArt() === 'adresse' ? ' · ' + S.ort.name : '') }].concat(ORTE.map(function (o) { return { v: o[0], t: o[0] }; }));
    oeffneBlatt({
      titel: t('ort_waehlen'), mehrfach: false, gewaehlt: [ortArt() === 'gps' ? '__standort' : ortArt() === 'adresse' ? '__adresse' : S.ort.name], optionen: opt,
      fertig: function (w) {
        var v = w[0];
        if (v === '__standort') { standortHolen(nachOrtwechsel); return; }
        if (v === '__adresse') { adressBlatt(nachOrtwechsel); return; }
        var o = ORTE.filter(function (x) { return x[0] === v; })[0];
        if (!o) return;
        S.ort = { name: o[0], lat: o[1], lng: o[2] };
        S.bezirk = '';
        einstellungenSpeichern();
        nachOrtwechsel();
      }
    });
  }

  function appSpracheWaehlen(code, ersterStart) {
    S.lang = TEXTE[code] ? code : 'de';
    setzeSprache(S.lang);
    if (ersterStart && S.lang !== 'de' && !S.sprachen.length && APP_ZU_SPRACHE[S.lang]) {
      S.sprachen = [APP_ZU_SPRACHE[S.lang]];
    }
    einstellungenSpeichern();
    S.lastKey = '';
    if (route().name === 'ergebnisse') suchen(true); else zeichnen(false);
  }

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act]');
    if (!el) {
      var a = ev.target.closest('a.off');
      if (a) ev.preventDefault();
      return;
    }
    var act = el.getAttribute('data-act');
    var v = el.getAttribute('data-v');

    switch (act) {
      case 'ui-lang': appSpracheWaehlen(v, true); break;
      case 'ein-lang':
        EIN.lang = v;
        setzeSprache(v);
        zeichnen(true);
        break;
      case 'ein-weiter':
        if (EIN.schritt === 1) {
          if (!EIN.lang) break;
          S.lang = EIN.lang;
          einstellungenSpeichern();
          EIN.schritt = 2;
        } else if (EIN.schritt === 2) {
          EIN.schritt = 3;
        } else {
          S.eingerichtet = true;
          einstellungenSpeichern();
          S.lastKey = '';
          if (location.hash && location.hash !== '#/') location.hash = '#/';
        }
        zeichnen(false);
        break;
      case 'ein-zurueck':
        if (EIN.schritt > 1) EIN.schritt--;
        zeichnen(false);
        break;
      case 'ein-gps':
        standortHolen(function () { zeichnen(true); });
        break;
      case 'ein-adresse':
        adressBlatt(function () { zeichnen(true); });
        break;
      case 'ein-spricht': {
        var ix = S.sprachen.indexOf(v);
        if (ix === -1) S.sprachen.push(v); else S.sprachen.splice(ix, 1);
        einstellungenSpeichern();
        el.classList.toggle('on', ix === -1);
        el.setAttribute('aria-pressed', String(ix === -1));
        break;
      }
      case 'adr-wahl': {
        var tr = adrTreffer[parseInt(v, 10)];
        if (!tr) break;
        S.ort = { name: tr.name, lat: tr.lat, lng: tr.lng, art: 'adresse' };
        S.bezirk = '';
        einstellungenSpeichern();
        var nach = adrFertig;
        schliesseBlatt();
        if (nach) nach();
        break;
      }
      case 'einrichtung':
        S.eingerichtet = false;
        EIN.schritt = 1;
        EIN.lang = S.lang;
        einstellungenSpeichern();
        zeichnen(false);
        break;
      case 'upd-check': updatePruefen(true); break;
      case 'upd-start':
        if (NATIV && S.update) {
          S.updStatus = 'laden'; S.updP = 0; updateAnzeigen();
          try { NATIV.updateLaden(S.update.url); } catch (e) { window.sieUpdateStatus('fehler', 0); }
        }
        break;
      case 'app-sprache':
        oeffneBlatt({
          titel: t('app_sprache'), mehrfach: false, gewaehlt: [LANG],
          optionen: APP_SPRACHEN.map(function (c) { return { v: c, t: TEXTE[c].name, dir: TEXTE[c].dir || 'ltr' }; }),
          fertig: function (w) { appSpracheWaehlen(w[0], false); }
        });
        break;
      case 'lang': {
        var i = S.sprachen.indexOf(v);
        if (i === -1) S.sprachen.push(v); else S.sprachen.splice(i, 1);
        einstellungenSpeichern();
        zeichnen(true);
        break;
      }
      case 'lang-mehr': sprachBlatt(); break;
      case 'kat': {
        var katWahl = v;
        oeffneBlatt({
          titel: fachLabel(katWahl, ''), mehrfach: false, gewaehlt: [],
          optionen: KAT[katWahl].fach.map(function (f) { return { v: f.id, t: f.id ? fachLabel(katWahl, f.id) : t('alle_x', { x: fachLabel(katWahl, '') }) }; }),
          fertig: function (w) {
            S.kat = katWahl; S.fach = w[0] || ''; S.q = '';
            if (route().name === 'ergebnisse') suchen(false); else location.hash = '#/ergebnisse';
          }
        });
        break;
      }
      case 'eigen-loeschen': {
        var did = el.getAttribute('data-id');
        if (el.getAttribute('data-sicher') !== '1') {
          el.setAttribute('data-sicher', '1');
          el.textContent = t('loeschen_sicher');
          clearTimeout(loeschTimer);
          loeschTimer = setTimeout(function () { el.removeAttribute('data-sicher'); el.textContent = t('loeschen'); }, 4000);
          break;
        }
        meine = meine.filter(function (o) { return String(o.id) !== String(did); });
        delete cache['own:' + did];
        speichere('sie_meine', meine);
        toast(t('geloescht'));
        location.replace('#/meine');
        break;
      }
      case 'ort': ortBlatt(); break;
      case 'zurueck-start': location.hash = '#/'; break;
      case 'zurueck':
        if (navCount > 0 && history.length > 1) history.back(); else location.hash = '#/';
        break;
      case 'fach': {
        if (S.kat) {
          oeffneBlatt({
            titel: fachLabel(S.kat, ''), mehrfach: false, gewaehlt: [S.fach],
            optionen: KAT[S.kat].fach.map(function (f) { return { v: f.id, t: f.id ? fachLabel(S.kat, f.id) : t('alle_x', { x: fachLabel(S.kat, '') }) }; }),
            fertig: function (w) { S.fach = w[0] || ''; suchen(false); }
          });
        } else {
          oeffneBlatt({
            titel: t('bereich'), mehrfach: false, gewaehlt: [],
            optionen: KAT_ORDER.map(function (k) { return { v: k, t: fachLabel(k, '') }; }),
            fertig: function (w) { S.kat = w[0]; S.fach = ''; S.q = ''; suchen(false); }
          });
        }
        break;
      }
      case 'f-lang': sprachBlatt(); break;
      case 'f-kassen':
        oeffneBlatt({
          titel: t('f_kassen'), mehrfach: true, gewaehlt: S.kassen,
          optionen: KASSEN.map(function (k) { return { v: k, t: kasseName(k) }; }),
          fertig: function (w) { S.kassen = w; filtern(); }
        });
        break;
      case 'f-offen': S.offen = !S.offen; filtern(); break;
      case 'f-bezirk':
        if (istWien()) {
          oeffneBlatt({
            titel: t('f_bezirk'), mehrfach: false, gewaehlt: [S.bezirk],
            optionen: [{ v: '', t: t('ganz_wien') }].concat(BEZIRKE.map(function (b) { return { v: b[0], t: b[0] + ' · ' + b[1] }; })),
            fertig: function (w) { S.bezirk = w[0] || ''; filtern(); }
          });
        } else {
          oeffneBlatt({
            titel: t('umkreis'), mehrfach: false, gewaehlt: [String(S.radius)],
            optionen: UMKREISE.map(function (u) { return { v: String(u), t: u + ' km' }; }),
            fertig: function (w) { S.radius = parseInt(w[0], 10) || 25; suchen(false); }
          });
        }
        break;
      case 'f-sort':
        oeffneBlatt({
          titel: t('sortieren'), mehrfach: false, gewaehlt: [S.sort],
          optionen: SORTEN.map(function (s) { return { v: s, t: t('s_' + s) }; }),
          fertig: function (w) {
            S.sort = w[0] || 'naehe';
            if (S.sort === 'naehe' && !ortArt()) {
              standortHolen(function () { suchen(false); }, function () { toast(t('st_center')); filtern(); });
            } else filtern();
          }
        });
        break;
      case 'opt': {
        if (!blatt) break;
        if (blatt.opts.mehrfach) {
          var j = blatt.wahl.indexOf(v);
          if (j === -1) blatt.wahl.push(v); else blatt.wahl.splice(j, 1);
          blattZeichnen();
        } else {
          var fertig = blatt.opts.fertig;
          schliesseBlatt();
          fertig([v]);
        }
        break;
      }
      case 'blatt-ok': {
        if (!blatt) break;
        var f2 = blatt.opts.fertig, w2 = blatt.wahl.slice();
        schliesseBlatt();
        f2(w2);
        break;
      }
      case 'blatt-reset':
        if (blatt) { blatt.wahl = []; blattZeichnen(); }
        break;
      case 'blatt-zu': schliesseBlatt(); break;
      case 'fav': {
        var k = el.getAttribute('data-k');
        if (favs[k]) { delete favs[k]; toast(t('toast_nicht')); }
        else if (cache[k]) {
          var kopie = {};
          for (var p in cache[k]) if (p !== 'dist') kopie[p] = cache[k][p];
          favs[k] = kopie; toast(t('toast_gemerkt'));
        }
        speichere('sie_fav', favs);
        var an = !!favs[k];
        el.innerHTML = IC.heart(an);
        el.setAttribute('aria-pressed', String(an));
        el.setAttribute('aria-label', an ? t('nicht_merken') : t('merken'));
        break;
      }
      case 'schalter': {
        var key = el.getAttribute('data-k');
        S[key] = !S[key];
        einstellungenSpeichern();
        S.lastKey = '';
        zeichnen(true);
        break;
      }
      case 'v-lang': case 'v-kasse': {
        var arr = act === 'v-lang' ? formSprachen : formKassen;
        var x = arr.indexOf(v);
        if (x === -1) arr.push(v); else arr.splice(x, 1);
        el.classList.toggle('on', x === -1);
        el.setAttribute('aria-pressed', String(x === -1));
        break;
      }
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && (blatt || adrOffen)) schliesseBlatt();
  });

  document.addEventListener('change', function (ev) {
    if (ev.target && ev.target.id === 'vkat') {
      var f = document.getElementById('vfach');
      if (f) f.innerHTML = fachOptionen(ev.target.value, '');
    }
  });

  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    var fid = form.getAttribute('id');
    if (fid === 'aform') {
      ev.preventDefault();
      var ai = document.getElementById('ainput');
      if (ai) { ai.blur(); adresseSuchen(ai.value.trim()); }
      return;
    }
    if (fid === 'sform') {
      ev.preventDefault();
      var inp = document.getElementById('sinput');
      var text = (inp.value || '').trim();
      inp.blur();
      if (!text) { S.kat = null; S.fach = ''; S.q = ''; }
      else {
        var r = freitext(text);
        r.sprachen.forEach(function (s) { if (S.sprachen.indexOf(s) === -1) S.sprachen.push(s); });
        if (r.treffer) { S.kat = r.treffer.kat; S.fach = r.treffer.fach; S.q = ''; }
        else { S.kat = null; S.fach = ''; S.q = r.rest || text; }
        if (!r.treffer && !r.rest) { S.kat = 'aerztin'; S.fach = ''; S.q = ''; }
      }
      einstellungenSpeichern();
      if (location.hash === '#/ergebnisse') suchen(false); else location.hash = '#/ergebnisse';
      return;
    }
    if (fid === 'eform') {
      ev.preventDefault();
      var ed = new FormData(form);
      var eName = String(ed.get('name') || '').trim();
      if (!eName) { toast(t('name_fehlt')); return; }
      var fw = String(ed.get('fach') || '').split('|');
      var eid = ed.get('eid') ? String(ed.get('eid')) : 'o' + Date.now().toString(36);
      var neu = {
        id: eid, name: eName, kat: KAT[fw[0]] ? fw[0] : '', fach: KAT[fw[0]] ? (fw[1] || '') : '',
        telefon: String(ed.get('telefon') || '').trim(), strasse: String(ed.get('strasse') || '').trim(),
        plz: String(ed.get('plz') || '').trim(), ort: String(ed.get('ort') || '').trim(),
        sprachen: formSprachen.slice(), notiz: String(ed.get('notiz') || '').trim()
      };
      var idx = -1;
      meine.forEach(function (o, i) { if (String(o.id) === eid) idx = i; });
      if (idx === -1) meine.push(neu); else meine[idx] = neu;
      speichere('sie_meine', meine);
      delete cache['own:' + eid];
      toast(t('gespeichert'));
      location.replace('#/profil/own/' + encodeURIComponent(eid));
      return;
    }
    if (fid === 'vform') {
      ev.preventDefault();
      var d = new FormData(form);
      var name = String(d.get('name') || '').trim();
      if (!name) { toast(t('name_fehlt')); return; }
      if (!HAS_SB) { toast(t('db_fehlt')); return; }
      var team = d.get('team');
      var gid = d.get('gid') ? String(d.get('gid')) : '';
      var g = gid ? cache['g:' + gid] : null;
      var plz = String(d.get('plz') || '').replace(/\D/g, '').slice(0, 4);
      var daten = {
        name: name, kategorie: String(d.get('kategorie') || 'aerztin'), fachrichtung: String(d.get('fachrichtung') || ''),
        strasse: String(d.get('strasse') || '').trim(), plz: plz, ort: String(d.get('ort') || '').trim(),
        telefon: String(d.get('telefon') || '').trim(), sprachen: formSprachen.slice(), kassen: formKassen.slice(),
        nur_frauen_team: team === 'ja' ? true : team === 'nein' ? false : null,
        google_place_id: gid || null,
        lat: g ? g.lat : (d.get('olat') ? parseFloat(d.get('olat')) : null),
        lng: g ? g.lng : (d.get('olng') ? parseFloat(d.get('olng')) : null),
        geprueft: false, quelle: 'vorschlag'
      };
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      sbEinfuegen('anbieterinnen', daten).then(function () {
        toast(t('danke_v'));
        formSprachen = []; formKassen = [];
        location.hash = '#/ich';
      }).catch(function (e) { btn.disabled = false; toast(t('senden_fehler') + ': ' + e.message.slice(0, 120)); });
      return;
    }
    if (fid === 'mform') {
      ev.preventDefault();
      if (!HAS_SB) { toast(t('db_fehlt')); return; }
      var r2 = route();
      var e2 = cache[r2.a + ':' + r2.b] || favs[r2.a + ':' + r2.b];
      var fd = new FormData(form);
      var gi = String(fd.get('grund') || '6');
      var b2 = form.querySelector('button[type="submit"]');
      b2.disabled = true;
      sbEinfuegen('meldungen', {
        eintrag_quelle: r2.a, eintrag_id: r2.b, eintrag_name: e2 ? e2.name : null,
        grund: DE['g' + gi] || gi, text: String(fd.get('text') || '').trim() || null
      }).then(function () {
        toast(t('danke_m'));
        if (navCount > 0) history.back(); else location.hash = '#/';
      }).catch(function (e) { b2.disabled = false; toast(t('senden_fehler') + ': ' + e.message.slice(0, 120)); });
    }
  });

  // ───────────────────────── Start ─────────────────────────
  if (S.lang && gespeichert.eingerichtet === undefined) { S.eingerichtet = true; einstellungenSpeichern(); }
  setzeSprache(S.lang || 'de');
  if (!S.lang) {
    // Vorschlag aus der Handy-Sprache, die Auswahl trifft aber die Nutzerin
    var hl = String(navigator.language || 'de').toLowerCase().slice(0, 2);
    var vor = hl;
    if (TEXTE[vor]) { LANG = vor; setzeSprache(vor); }
  }
  if (route().name === 'ergebnisse') { location.replace('#/'); }
  zeichnen(false);
  updatePruefen(false);
  ladeOsm().then(function () { if (route().name === 'start') zeichnen(true); });
})();
