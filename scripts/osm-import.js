#!/usr/bin/env node
/*
 * Holt alle Praxen in Österreich aus OpenStreetMap (Overpass) und schreibt nur jene,
 * die laut Name von einer Frau geführt werden, nach <ziel>.
 *
 *   node scripts/osm-import.js <ziel.json>            → aus dem Internet laden
 *   node scripts/osm-import.js <ziel.json> <roh.json> → aus einer gespeicherten Overpass-Antwort (zum Testen)
 *
 * Kartendaten © OpenStreetMap-Mitwirkende, Lizenz ODbL.
 * Bei Netzwerkfehlern wird eine leere Liste geschrieben – der Build bricht nicht ab.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { WEIBLICH, MAENNLICH } = require('./namen.js');

const ZIEL = process.argv[2];
const ROH = process.argv[3];
if (require.main === module && !ZIEL) { console.error('Aufruf: node scripts/osm-import.js <ziel.json> [roh.json]'); process.exit(1); }

const SERVER = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];

const ABFRAGE = `[out:json][timeout:300];
area["ISO3166-1"="AT"][admin_level=2]->.at;
(
  nwr["healthcare"~"^(doctor|dentist|physiotherapist|psychotherapist|psychologist|midwife|speech_therapist|occupational_therapist|dietitian)$"](area.at);
  nwr["amenity"~"^(doctors|dentist)$"](area.at);
);
out center tags;`;

// ───────── Hilfen ─────────
function normalize(s) {
  return String(s || '').toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i').replace(/ß/g, 'ss').replace(/đ/g, 'd').replace(/ł/g, 'l').replace(/ø/g, 'o');
}

// ───────── Fachrichtung ─────────
const SPEZ = {
  general: ['aerztin', 'allgemein'], family_medicine: ['aerztin', 'allgemein'],
  gynaecology: ['aerztin', 'frauen'], obstetrics: ['aerztin', 'frauen'],
  paediatrics: ['aerztin', 'kinder'], ophthalmology: ['aerztin', 'augen'], dermatology: ['aerztin', 'haut'],
  dermatovenereology: ['aerztin', 'haut'], otolaryngology: ['aerztin', 'hno'], internal: ['aerztin', 'innere'],
  cardiology: ['aerztin', 'kardio'], gastroenterology: ['aerztin', 'gastro'], endocrinology: ['aerztin', 'endo'],
  pulmonology: ['aerztin', 'lunge'], nephrology: ['aerztin', 'nephro'], rheumatology: ['aerztin', 'rheuma'],
  neurology: ['aerztin', 'neuro'], psychiatry: ['aerztin', 'psych'], child_psychiatry: ['aerztin', 'kjpsych'],
  orthopaedics: ['aerztin', 'ortho'], trauma: ['aerztin', 'unfall'], traumatology: ['aerztin', 'unfall'],
  surgery: ['aerztin', 'chirurgie'], general_surgery: ['aerztin', 'chirurgie'], plastic_surgery: ['aerztin', 'plastisch'],
  urology: ['aerztin', 'uro'], oncology: ['aerztin', 'onko'], haematology: ['aerztin', 'onko'],
  radiology: ['aerztin', 'radio'], nuclear: ['aerztin', 'radio'], biology: ['aerztin', 'labor'], clinical_pathology: ['aerztin', 'labor'],
  pathology: ['aerztin', 'labor'], anaesthetics: ['aerztin', 'schmerz'], physiatry: ['aerztin', 'physmed'],
  orthodontics: ['zahn', 'kfo'], oral_surgery: ['zahn', 'kieferchir'], maxillofacial_surgery: ['zahn', 'kieferchir'],
  dental_oral_maxillo_facial_surgery: ['zahn', 'kieferchir'], paediatric_dentistry: ['zahn', 'kinderzahn'], dentistry: ['zahn', ''],
  psychotherapist: ['therapie', 'psycho'], behavior: ['therapie', 'psycho'], physiotherapy: ['therapie', 'physio']
};
const NAMEN_FACH = [
  [/kinderzahn/, 'zahn', 'kinderzahn'], [/kieferorthop/, 'zahn', 'kfo'], [/kieferchir/, 'zahn', 'kieferchir'],
  [/zahn/, 'zahn', ''], [/jugendpsych|kinderpsych/, 'aerztin', 'kjpsych'], [/frauenarzt|frauenarztin|gyn|frauenheil/, 'aerztin', 'frauen'],
  [/kinderarzt|kinderarztin|kinderheil|padiat/, 'aerztin', 'kinder'], [/augen/, 'aerztin', 'augen'], [/haut|dermat/, 'aerztin', 'haut'],
  [/\bhno\b|hals-nasen/, 'aerztin', 'hno'], [/internist|innere/, 'aerztin', 'innere'], [/kardio|herz/, 'aerztin', 'kardio'],
  [/lunge|pneumo/, 'aerztin', 'lunge'], [/neurolog/, 'aerztin', 'neuro'], [/psychiat/, 'aerztin', 'psych'],
  [/orthopad/, 'aerztin', 'ortho'], [/unfallchir/, 'aerztin', 'unfall'], [/chirurg/, 'aerztin', 'chirurgie'],
  [/urolog/, 'aerztin', 'uro'], [/radiolog|rontgen/, 'aerztin', 'radio'], [/labor/, 'aerztin', 'labor'],
  [/allgemeinmed|hausarzt|hausarztin/, 'aerztin', 'allgemein'],
  [/psychotherap/, 'therapie', 'psycho'], [/psycholog/, 'therapie', 'klinpsych'], [/physio/, 'therapie', 'physio'],
  [/hebamm/, 'therapie', 'hebamme'], [/logopad/, 'therapie', 'logo'], [/ergother/, 'therapie', 'ergo'], [/diatolog|ernahrung/, 'therapie', 'diaet']
];
const ART = {
  dentist: ['zahn', ''], physiotherapist: ['therapie', 'physio'], psychotherapist: ['therapie', 'psycho'],
  psychologist: ['therapie', 'klinpsych'], midwife: ['therapie', 'hebamme'], speech_therapist: ['therapie', 'logo'],
  occupational_therapist: ['therapie', 'ergo'], dietitian: ['therapie', 'diaet']
};

function fachrichtung(tags, nameNorm) {
  const art = tags.healthcare || (tags.amenity === 'dentist' ? 'dentist' : 'doctor');
  if (ART[art]) {
    const basis = ART[art];
    if (basis[0] === 'zahn') {
      for (const [re, k, f] of NAMEN_FACH) if (k === 'zahn' && re.test(nameNorm)) return [k, f];
      for (const s of String(tags['healthcare:speciality'] || '').split(';')) { const m = SPEZ[s.trim()]; if (m && m[0] === 'zahn') return m; }
    }
    return basis;
  }
  for (const s of String(tags['healthcare:speciality'] || '').split(';')) {
    const m = SPEZ[s.trim()];
    if (m) return m;
  }
  for (const [re, k, f] of NAMEN_FACH) if (re.test(nameNorm)) return [k, f];
  return ['aerztin', ''];
}

// ───────── Frau laut Name? ─────────
const WEIBLICHE_ZEICHEN = /(\bdr\.?\s?in\b|\bdr\.\s?in\b|\bdr\.in\b|\bmag\.a\b|\bdi\.?\s?in\b|\bfrau\b|arztin\b|zahnarztin\b|therapeutin\b|logopadin\b|psychologin\b|chirurgin\b|internistin\b|orthopadin\b|psychiaterin\b|urologin\b|gynakologin\b|dermatologin\b|radiologin\b|kardiologin\b|neurologin\b|ergotherapeutin\b|diatologin\b|hebamme\b)/;
const MAENNLICHE_ZEICHEN = /(\bherr\b|\barzt\b|facharzt\b|zahnarzt\b|frauenarzt\b|kinderarzt\b|hausarzt\b|augenarzt\b|hautarzt\b|\btherapeut\b|psychologe\b|chirurg\b|internist\b|orthopade\b|psychiater\b|urologe\b|gynakologe\b|dermatologe\b|radiologe\b|kardiologe\b|neurologe\b)/;
const TITEL = /\b(univ|prof|priv|doz|dr|med|dent|ddr|mag|mmag|dipl|ing|di|msc|bsc|ma|ba|mba|phd|mph|fa|fur|und|praxis|ordination|gruppenpraxis|zentrum|ambulatorium|in|a)\b\.?/g;

function geschlecht(name, tags) {
  const n = normalize(name);
  const frauZeichen = WEIBLICHE_ZEICHEN.test(n);
  const mannZeichen = MAENNLICHE_ZEICHEN.test(n);
  const woerter = n.replace(/[^a-z\s-]/g, ' ').replace(TITEL, ' ').split(/[\s-]+/).filter(function (w) { return w.length > 1; });
  let frau = 0, mann = 0;
  for (const w of woerter) { if (WEIBLICH.has(w)) frau++; else if (MAENNLICH.has(w)) mann++; }
  if (frauZeichen || frau > 0) return mann > 0 || mannZeichen ? 'gemischt' : 'frau';
  if (mannZeichen || mann > 0) return 'mann';
  // Hebammen: in Österreich praktisch nur Frauen
  if (tags.healthcare === 'midwife') return 'frau';
  return 'unbekannt';
}

// ───────── Öffnungszeiten (einfache Fälle von opening_hours) ─────────
const TAG = { mo: 'mo', tu: 'di', we: 'mi', th: 'do', fr: 'fr', sa: 'sa', su: 'so' };
const FOLGE = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];
function oeffnungszeiten(text) {
  if (!text || /24\/7|week|\d{4}|easter|sunrise|sunset|"/i.test(text)) return null;
  const tage = {};
  for (const teil of String(text).split(';')) {
    const t = teil.trim();
    if (!t || /^ph\b/i.test(t)) continue;
    const m = /^([A-Za-z]{2}(?:\s*[-,]\s*[A-Za-z]{2})*)\s+(.+)$/.exec(t);
    if (!m) return null;
    const welche = [];
    for (const stueck of m[1].split(',')) {
      const r = stueck.trim().toLowerCase().split('-').map(function (x) { return x.trim(); });
      const a = FOLGE.indexOf(r[0]), b = FOLGE.indexOf(r[1] || r[0]);
      if (a < 0 || b < 0) return null;
      for (let i = a; ; i = (i + 1) % 7) { welche.push(FOLGE[i]); if (i === b) break; }
    }
    const zeiten = m[2].trim();
    let wert;
    if (/^(off|closed|geschlossen)$/i.test(zeiten)) wert = '';
    else {
      const slots = zeiten.split(',').map(function (z) { return z.trim(); });
      if (!slots.every(function (z) { return /^\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/.test(z); })) return null;
      wert = slots.map(function (z) { return z.replace(/\s/g, ''); }).join(', ');
    }
    for (const d of welche) tage[TAG[d]] = wert;
  }
  return Object.keys(tage).length ? tage : null;
}

// ───────── Umwandeln ─────────
function umwandeln(daten) {
  const aus = [];
  const zaehler = { gesamt: 0, frau: 0, gemischt: 0, mann: 0, unbekannt: 0, ohneName: 0 };
  const gesehen = new Set();
  for (const el of daten.elements || []) {
    const tags = el.tags || {};
    zaehler.gesamt++;
    const name = (tags.name || tags['name:de'] || '').trim();
    if (!name) { zaehler.ohneName++; continue; }
    const lat = el.lat != null ? el.lat : el.center && el.center.lat;
    const lon = el.lon != null ? el.lon : el.center && el.center.lon;
    if (lat == null || lon == null) continue;
    const g = geschlecht(name, tags);
    zaehler[g]++;
    if (g !== 'frau' && g !== 'gemischt') continue;
    const schl = normalize(name) + '|' + lat.toFixed(4) + '|' + lon.toFixed(4);
    if (gesehen.has(schl)) continue;
    gesehen.add(schl);
    const [kat, fach] = fachrichtung(tags, normalize(name));
    const strasse = [tags['addr:street'] || tags['addr:place'] || '', tags['addr:housenumber'] || ''].join(' ').trim();
    const eintrag = {
      i: el.type[0] + el.id, n: name, k: kat, f: fach,
      s: strasse, z: tags['addr:postcode'] || '', o: tags['addr:city'] || '',
      a: Math.round(lat * 1e5) / 1e5, b: Math.round(lon * 1e5) / 1e5
    };
    const tel = tags.phone || tags['contact:phone'];
    if (tel) eintrag.t = String(tel).split(';')[0].trim();
    const web = tags.website || tags['contact:website'];
    if (web && /^https?:\/\//i.test(web)) eintrag.w = String(web).split(';')[0].trim();
    const h = oeffnungszeiten(tags.opening_hours);
    if (h) eintrag.h = h;
    if (g === 'gemischt') eintrag.m = 1;
    aus.push(eintrag);
  }
  return { aus, zaehler };
}

async function laden() {
  if (ROH) return JSON.parse(fs.readFileSync(ROH, 'utf8'));
  let letzterFehler = null;
  for (const url of SERVER) {
    for (let versuch = 1; versuch <= 2; versuch++) {
      try {
        const antwort = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'SIE-App-Build (github.com/foragario4-collab/SIE-App)' },
          body: 'data=' + encodeURIComponent(ABFRAGE),
          signal: AbortSignal.timeout(360000)
        });
        if (!antwort.ok) throw new Error(url + ' → HTTP ' + antwort.status);
        const d = await antwort.json();
        if (!Array.isArray(d.elements) || d.elements.length < 100) throw new Error(url + ' → zu wenige Daten');
        return d;
      } catch (e) {
        letzterFehler = e;
        console.log('Versuch fehlgeschlagen: ' + e.message);
        await new Promise(function (r) { setTimeout(r, 15000); });
      }
    }
  }
  throw letzterFehler || new Error('unbekannt');
}

async function hauptprogramm() {
  let ergebnis = { aus: [], zaehler: {} };
  try {
    const daten = await laden();
    ergebnis = umwandeln(daten);
    const z = ergebnis.zaehler;
    console.log('::notice::OpenStreetMap: ' + z.gesamt + ' Praxen geladen, ' + ergebnis.aus.length + ' laut Name mit Frau (' + z.frau + ' Frau, ' + z.gemischt + ' gemischt; ' + z.mann + ' Mann, ' + z.unbekannt + ' unbekannt, ' + z.ohneName + ' ohne Namen ausgeblendet)');
  } catch (e) {
    console.log('::warning::OpenStreetMap-Daten konnten nicht geladen werden: ' + e.message + ' – die App wird ohne diese Daten gebaut.');
  }
  fs.mkdirSync(path.dirname(ZIEL), { recursive: true });
  fs.writeFileSync(ZIEL, JSON.stringify({ stand: new Date().toISOString().slice(0, 10), quelle: '© OpenStreetMap-Mitwirkende (ODbL)', praxen: ergebnis.aus }));
}

if (require.main === module) hauptprogramm();

module.exports = { geschlecht, fachrichtung, oeffnungszeiten, normalize, umwandeln };
