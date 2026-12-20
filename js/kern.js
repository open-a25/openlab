/* OpenLab – Kern: Hilfsfunktionen, Symbole, Meldungen, Dialoge, Seitenwechsel.
   Alle anderen Dateien hängen ihre Teile an das gemeinsame Objekt LL. */
'use strict';
/* In der Android-App kann die WebView nicht vorlesen. Dann übernimmt die Sprachausgabe von Android (über die Brücke der App),
   mit denselben Befehlen wie im Browser (speechSynthesis), damit Videos und Aussprache überall gleich funktionieren. */
(() => {
  const A = window.OpenLabAndroid; if (!A || typeof A.sprich !== 'function') return;
  const hoerer = {voiceschanged: new Set()}, offen = new Map(); let stimmen = [], n = 0;
  const lies = () => { try { const t = A.stimmen(); if (t) stimmen = JSON.parse(t).map(x => typeof x === 'string' ? {lang: x} : x).map(x => ({name: x.name || 'Android ' + x.lang, lang: x.lang, q: x.q || 0, localService: true, default: false, voiceURI: x.name || x.lang, _android: x.name || ''})); } catch (e) { /* noch nicht bereit */ } return stimmen; };
  class Satz {
    constructor(text) { Object.assign(this, {text: text || '', lang: '', voice: null, rate: 1, pitch: 1, volume: 1, onstart: null, onend: null, onerror: null}); this._h = {}; }
    addEventListener(t, f) { (this._h[t] = this._h[t] || []).push(f); }
    removeEventListener(t, f) { this._h[t] = (this._h[t] || []).filter(x => x !== f); }
    _feuer(t, ev) { try { if (this['on' + t]) this['on' + t](ev); } catch (e) { console.warn(e); } (this._h[t] || []).forEach(f => { try { f(ev); } catch (e) { console.warn(e); } }); }
  }
  const ss = {
    get speaking() { return offen.size > 0; }, get pending() { return false; }, paused: false, onvoiceschanged: null,
    getVoices: () => stimmen.length ? stimmen : lies(),
    speak(u) {
      const id = 'u' + (++n), lang = (u.voice && u.voice.lang) || u.lang || ''; offen.set(id, u);
      let ok = false; try { ok = A.sprich(id, String(u.text), lang, (u.voice && u.voice._android) || '', +u.rate || 1, +u.pitch || 1); } catch (e) { ok = false; }
      if (!ok) { offen.delete(id); setTimeout(() => u._feuer('error', {type: 'error', error: 'synthesis-failed', utterance: u}), 0); }
    },
    cancel() { offen.clear(); try { A.ttsStopp(); } catch (e) { /* egal */ } },
    pause() {}, resume() {},
    addEventListener(t, f) { (hoerer[t] = hoerer[t] || new Set()).add(f); },
    removeEventListener(t, f) { if (hoerer[t]) hoerer[t].delete(f); }
  };
  window.__olTts = (art, id) => { const u = offen.get(id); if (!u) return; if (art !== 'start') offen.delete(id); u._feuer(art, {type: art, utterance: u, error: art === 'error' ? 'synthesis-failed' : undefined}); };
  window.__olStimmen = () => { lies(); if (ss.onvoiceschanged) ss.onvoiceschanged(); hoerer.voiceschanged.forEach(f => { try { f(); } catch (e) { console.warn(e); } }); };
  try { Object.defineProperty(window, 'speechSynthesis', {value: ss, configurable: true}); } catch (e) { window.speechSynthesis = ss; }
  try { Object.defineProperty(window, 'SpeechSynthesisUtterance', {value: Satz, configurable: true, writable: true}); } catch (e) { window.SpeechSynthesisUtterance = Satz; }
  lies();
})();
window.LL = (() => {
  const LL = {};

  /* ---------- Kleine Helfer ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const misch = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const tagIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const tagesende = (d = new Date()) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x.getTime(); };
  const datum = t => new Date(t).toLocaleDateString(LL.loc(), {day: 'numeric', month: 'short', year: 'numeric'});
  const groesse = b => b > 1e6 ? (b / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
  const mehrzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
  const warte = ms => new Promise(r => setTimeout(r, ms));
  /* Vergleichsform: gleiche Anführungszeichen, keine doppelten Leerzeichen, klein */
  const glatt = s => String(s ?? '').normalize('NFC').replace(/[’‘`´]/g, "'").replace(/[«»„“”"]/g, '').replace(/\s+/g, ' ').replace(/\s*'\s*/g, "'").replace(/[\s.!?…;:,]+$/, '').trim().toLowerCase();
  const ohneAkz = s => String(s).normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ß/g, 'ss').replace(/ı/g, 'i');
  const abstand = (a, b) => { const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9; let v = Array.from({length: n + 1}, (_, i) => i); for (let i = 1; i <= m; i++) { const w = [i]; for (let j = 1; j <= n; j++) w[j] = Math.min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = w; } return v[n]; };
  LL.u = {esc, $, $$, neueId, misch, tagIso, tagesende, datum, groesse, mehrzahl, warte, glatt, ohneAkz, abstand};

  /* ---------- Schule oder Studium ---------- */
  LL.schule = () => !LL.d || !LL.d.profil || LL.d.profil.modus !== 'studium';
  /* Text in zwei Fassungen: einfach für die Schule, knapp fürs Studium */
  LL.t = (schule, studium) => LL.schule() ? schule : (studium ?? schule);
  /* Seitentitel aus eigenen Inhalten (Set, Arbeit, Thema, Material) werden nie übersetzt */
  LL.eigenerTitel = t => { const h = document.querySelector('.kopf h1'); if (!h) return; h.setAttribute('translate', 'no'); h.textContent = t; };
  /* Prompts sind auf Deutsch geschrieben. Nutzt jemand OpenLab auf Englisch oder Französisch, soll die KI in dieser Sprache antworten. */
  LL.sprachRegel = () => !LL.sprache || LL.sprache === 'de' ? '' : `\n\nSPRACHE DER ANTWORT: Die Person nutzt OpenLab auf ${LL.sprache === 'en' ? 'Englisch' : 'Französisch'}. Schreib alles, was die Person liest (Titel, Erklärungen, Fragen, Antworten, Hinweise, Rückmeldungen), auf ${LL.sprache === 'en' ? 'Englisch (britisch)' : 'Französisch (du-Form, tutoiement)'}. Ausnahmen: Verlangt der Auftrag ausdrücklich eine Sprache (zum Beispiel Vokabeln in der Lernsprache), gilt diese. Blocknamen, Schlüsselwörter und Formatzeichen (zum Beispiel LERNCODE 1, [karte], ENDE, JSON-Schlüssel) bleiben genau so, wie sie im Auftrag stehen.`;
  /* Die zwei Bereiche, überall gleich erklärt: VocabLab für Sprachen, ExamLab für alle anderen Fächer */
  LL.bereichInfo = {
    vokabeln: () => ({name: 'VocabLab', kurz: 'Sprachen lernen', satz: 'Für Sprachen: Vokabeln, Sätze und Aussprache.'}),
    pruefungen: () => ({name: 'ExamLab', kurz: LL.t('Fächer und Arbeiten', 'Fächer und Prüfungen'), satz: LL.t('Für alle anderen Fächer: Themen, Fachbegriffe und Aufgaben bis zur Arbeit.', 'Für alle anderen Fächer: Themen, Fachbegriffe und Aufgaben bis zur Prüfung.')})
  };

  /* ---------- Sprachen ---------- */
  /* Jede Sprache kann Seite A (was man lernt) oder Seite B (was man schon kann) sein.
     stimme: Sprachcodes für die Vorlese-Stimmen des Geräts; ocr: mitgelieferte Texterkennung (null = keine);
     zeichen: Sonderzeichen-Knöpfe beim Schreiben; rtl: Schrift läuft von rechts nach links. */
  const S = (name, stimme, ocr, zeichen = '', rtl = false) => ({name, stimme, ocr, zeichen, rtl});
  LL.SPRACHEN = {
    de: S('Deutsch', ['de-DE', 'de'], 'deu', 'ä ö ü ß'),
    en: S('Englisch', ['en-GB', 'en-US', 'en'], 'eng'),
    fr: S('Französisch', ['fr-FR', 'fr'], 'fra', 'é è ê à â ç ë î ï ô ù û œ'),
    es: S('Spanisch', ['es-ES', 'es'], 'spa', 'á é í ó ú ñ ü ¿ ¡'),
    it: S('Italienisch', ['it-IT', 'it'], 'ita', 'à è é ì ò ù'),
    la: S('Latein', [], 'lat', 'ā ē ī ō ū'),
    tr: S('Türkisch', ['tr-TR', 'tr'], 'tur', 'ç ğ ı İ ö ş ü'),
    ru: S('Russisch', ['ru-RU', 'ru'], 'rus'),
    uk: S('Ukrainisch', ['uk-UA', 'uk'], 'ukr'),
    pl: S('Polnisch', ['pl-PL', 'pl'], 'pol', 'ą ć ę ł ń ó ś ź ż'),
    nl: S('Niederländisch', ['nl-NL', 'nl-BE', 'nl'], 'nld', 'é ë ï ĳ'),
    pt: S('Portugiesisch', ['pt-PT', 'pt-BR', 'pt'], 'por', 'á â ã à ç é ê í ó ô õ ú'),
    el: S('Griechisch', ['el-GR', 'el'], 'ell'),
    grc: S('Altgriechisch', [], 'ell'),
    ar: S('Arabisch', ['ar-SA', 'ar-EG', 'ar'], 'ara', '', true),
    fa: S('Persisch (Farsi, Dari)', ['fa-IR', 'fa'], null, '', true),
    ku: S('Kurdisch (Kurmancî)', ['ku'], 'tur', 'ç ê î ş û'),
    sq: S('Albanisch', ['sq-AL', 'sq'], 'eng', 'ç ë'),
    hr: S('Kroatisch, Bosnisch, Serbisch', ['hr-HR', 'hr', 'bs', 'sr-Latn', 'sr'], 'eng', 'č ć đ š ž'),
    bg: S('Bulgarisch', ['bg-BG', 'bg'], 'rus'),
    ro: S('Rumänisch', ['ro-RO', 'ro'], 'eng', 'ă â î ș ț'),
    cs: S('Tschechisch', ['cs-CZ', 'cs'], 'eng', 'á č ď é ě í ň ó ř š ť ú ů ý ž'),
    hu: S('Ungarisch', ['hu-HU', 'hu'], 'eng', 'á é í ó ö ő ú ü ű'),
    sv: S('Schwedisch', ['sv-SE', 'sv'], 'eng', 'å ä ö'),
    da: S('Dänisch', ['da-DK', 'da'], 'eng', 'æ ø å'),
    no: S('Norwegisch', ['nb-NO', 'no', 'nb'], 'eng', 'æ ø å'),
    fi: S('Finnisch', ['fi-FI', 'fi'], 'eng', 'ä ö'),
    he: S('Hebräisch', ['he-IL', 'he'], null, '', true),
    hi: S('Hindi', ['hi-IN', 'hi'], null),
    ur: S('Urdu', ['ur-PK', 'ur'], null, '', true),
    vi: S('Vietnamesisch', ['vi-VN', 'vi'], null),
    zh: S('Chinesisch', ['zh-CN', 'zh-TW', 'zh'], null),
    ja: S('Japanisch', ['ja-JP', 'ja'], null),
    ko: S('Koreanisch', ['ko-KR', 'ko'], null),
    xx: S('Andere Sprache', [], 'eng')
  };
  LL.sprachName = k => (LL.SPRACHEN[k] || LL.SPRACHEN.xx).name;
  /* Sprachen eines Sets: sprache = Seite A (was man lernt), sprache2 = Seite B (Standard Deutsch).
     Gleiche Sprache auf beiden Seiten heißt: Fachbegriffe mit Erklärung. */
  LL.sprA = s => (s && s.sprache) || 'xx';
  LL.sprB = s => (s && s.sprache2) || 'de';
  LL.istFach = s => LL.sprA(s) === LL.sprB(s);
  LL.sprVon = (s, seite) => seite === 'b' ? LL.sprB(s) : LL.sprA(s);
  LL.nameVon = (s, seite) => { const k = LL.sprVon(s, seite); const eigen = seite === 'b' ? s.nameB : s.nameA; return k === 'xx' && eigen ? eigen : LL.sprachName(k); };
  LL.setSprachen = s => LL.istFach(s) ? `Fachbegriffe${LL.sprA(s) !== 'de' ? ' (' + LL.nameVon(s, 'a') + ')' : ''}` : `${LL.nameVon(s, 'a')} – ${LL.nameVon(s, 'b')}`;
  LL.dir = k => (LL.SPRACHEN[k] || {}).rtl ? 'rtl' : 'auto';
  /* lang- und dir-Angabe für ein Element, damit Schrift, Silbentrennung und Leserichtung stimmen */
  LL.la = k => { const c = k === 'xx' ? '' : k === 'no' ? 'nb' : k; return `${c ? `lang="${c}"` : ''} dir="${LL.dir(k)}"`; };

  /* ---------- Vorlesen mit den Stimmen des Geräts (offline, wenn das Gerät sie hat) ---------- */
  /* Gute Stimmen zuerst: Geräte bringen oft Spaß- und Roboterstimmen mit (Eddy, Grandpa, Zarvox …), die sonst zuerst in der Liste stehen.
     Online-Stimmen (Text geht zu Google oder Microsoft) nimmt OpenLab nur, wenn man sie selbst auswählt. */
  const SCHLECHT = /\b(eddy|flo|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|hysterical|deranged|pipe organ|novelty|espeak|compact)\b/i;
  const GUT = /premium|enhanced|erweitert|améliorée|mejorada|neural|natural|wavenet|studio|siri/i;
  const BEKANNT = /\b(anna|petra|markus|yannick|helena|martin|katja|conrad|hedda|stefan|amala|daniel|serena|kate|oliver|samantha|ava|zoe|evan|tom|allison|thomas|amelie|audrey|aurelie|marie|monica|paulina|jorge|alice|luca|federica|yelda|cem|milena|yuri|xander|ellen|claire)\b/i;
  const sprachCode = v => String(v.lang || '').toLowerCase().replace('_', '-');
  LL.stimmePunkte = (v, codes = []) => {
    const n = String(v.name || '') + ' ' + String(v.voiceURI || ''); let p = 0;
    if (SCHLECHT.test(n)) p -= 100;
    if (GUT.test(n)) p += 40;
    if (BEKANNT.test(n)) p += 15;
    if (v.q) p += Math.min(30, v.q / 15); /* Android: Qualität 100–500 */
    if (codes[0] && sprachCode(v) === codes[0].toLowerCase()) p += 6;
    if (v.default) p += 3;
    if (v.localService === false) p -= 60;
    return p;
  };
  LL.stimmenFuer = k => {
    if (!('speechSynthesis' in window)) return [];
    const w = (LL.SPRACHEN[k] || {}).stimme || []; if (!w.length) return [];
    const kurz = w[w.length - 1].toLowerCase();
    return (speechSynthesis.getVoices() || []).filter(v => v.lang && sprachCode(v).startsWith(kurz)).sort((a, b) => LL.stimmePunkte(b, w) - LL.stimmePunkte(a, w));
  };
  const stimmeFuer = k => {
    const alle = LL.stimmenFuer(k); if (!alle.length) return null;
    const wahl = LL.d && LL.d.profil && LL.d.profil.stimmen && LL.d.profil.stimmen[k];
    if (wahl) { const s = alle.find(v => (v.voiceURI || v.name) === wahl); if (s) return s; }
    return alle.find(v => v.localService !== false) || null;
  };
  LL.stimmeWaehlen = (k, v) => { if (!LL.d.profil) return; LL.d.profil.stimmen = Object.assign({}, LL.d.profil.stimmen, {[k]: v ? (v.voiceURI || v.name) : undefined}); LL.merke('profil'); };
  LL.kannHoeren = k => !!stimmeFuer(k);
  LL.stimme = k => stimmeFuer(k);
  LL.sprich = (text, k, langsam) => {
    const s = stimmeFuer(k); if (!s) return false;
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text).replace(/\(.*?\)/g, ''));
    u.voice = s; u.lang = s.lang; u.rate = langsam ? .6 : .95; speechSynthesis.speak(u); return true;
  };
  if ('speechSynthesis' in window) { speechSynthesis.getVoices(); speechSynthesis.addEventListener?.('voiceschanged', () => LL.emit('stimmen')); }
  /* Claude-Stimme: In der Claude-Version liest Claude die Lernvideos mit einer natürlichen Stimme vor (Fähigkeit „tts“).
     Ohne Claude oder wenn die Person das Vorlesen dort ausschaltet, bleibt es bei der Gerätestimme. */
  let claudeTts = null, claudeTtsAus = false, claudeTtsGeprueft = false;
  setTimeout(() => { if (LL.claude) LL.claudeNutzen('tts').then(t => { claudeTts = t || null; claudeTtsGeprueft = true; LL.emit('stimmen'); }); }, 0);
  /* Claude bietet in dieser Ansicht keine eigene Stimme an (zum Beispiel in manchen Apps): dann ehrlich darauf hinweisen */
  LL.claudeStimmeFehltHier = () => !!LL.claude && claudeTtsGeprueft && !claudeTts;
  LL.claudeStimme = () => claudeTts && !claudeTtsAus ? claudeTts : null;
  /* In der Claude-Version spricht immer die Claude-Stimme, wo Claude sie anbietet. Wer im Dialog die Gerätestimme wählt,
     behält sie nur bis zum nächsten Öffnen – so bleibt niemand aus Versehen dauerhaft bei der Computerstimme hängen. */
  let claudeSitzungAus = false;
  LL.claudeStimmeAn = () => !!LL.claudeStimme() && !claudeSitzungAus;
  LL.claudeStimmeSetzen = an => { claudeSitzungAus = !an;
    if (LL.d.profil && LL.d.profil.stimmen && LL.d.profil.stimmen.claude) { LL.d.profil.stimmen = Object.assign({}, LL.d.profil.stimmen, {claude: undefined}); LL.merke('profil'); } };
  LL.claudeStimmeFehlt = () => { claudeTtsAus = true; };

  /* ---------- Ereignisse zwischen den Teilen ---------- */
  const hoerer = {};
  LL.on = (n, f) => { (hoerer[n] = hoerer[n] || []).push(f); };
  LL.emit = (n, x) => (hoerer[n] || []).forEach(f => { try { f(x); } catch (e) { console.error(e); } });

  /* ---------- Symbole (eigene, schlichte Linien-Symbole) ---------- */
  const P = {
    start: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    vokabeln: '<rect x="3" y="5" width="13" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/><path d="M7 10h5M7 14h3"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
    material: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 18v-6M9 15l3-3 3 3"/>',
    mehr: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    zurueck: '<path d="M15 18l-6-6 6-6"/>',
    weiter: '<path d="M9 18l6-6-6-6"/>',
    frage: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5"/><circle cx="12" cy="17.5" r=".6" fill="currentColor"/>',
    zu: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    kamera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    datei: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
    tippen: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    handy: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    kopieren: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    einfuegen: '<rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/>',
    karte: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 12h8"/>',
    auswahl: '<circle cx="6" cy="7" r="2"/><circle cx="6" cy="17" r="2"/><path d="M11 7h9M11 17h9"/>',
    stift: '<path d="M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16z"/><path d="M14 7l3 3"/>',
    marker: '<path d="M9 15l-4 4h6l2-2M9 15l7-11 4 3-7 11z"/>',
    radierer: '<path d="M7 20h13M5 15l9-9a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3l-8 8H8z"/>',
    rueckgaengig: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    wiederholen: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
    muell: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    zuordnen: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6l10 12M7 18L17 6"/>',
    hoeren: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    test: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
    paare: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    blitz: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    hand: '<path d="M3 17c3-1 4-6 7-6s1 6 4 6 3-5 7-5"/><path d="M3 21h18"/>',
    heft: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>',
    teilen: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    bearbeiten: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    haken: '<path d="M20 6L9 17l-5-5"/>',
    uhr: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    schloss: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    gluehbirne: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
    laden: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    hochladen: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
    link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    auge: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    stern: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    schule: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
    studium: '<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13"/><path d="M9 7h6"/>',
    spiel: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3M15 12h.01M18 13h.01"/>',
    mond: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    linien: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    karos: '<path d="M4 4h16v16H4zM4 10h16M4 15h16M10 4v16M15 4v16"/>',
    leer: '<rect x="4" y="4" width="16" height="16" rx="2"/>',
    ziel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    pruefung: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M9 12.5l2 2 4-4"/>',
    reihenfolge: '<path d="M10 6h10M10 12h10M10 18h10M4.5 4v4M3.5 16h3l-3 4h3"/>',
    sortieren: '<rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="M12 2v7M9 6l3 3 3-3"/>',
    blatt: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h4"/>',
    luecke: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5" stroke-dasharray="2 2.2"/>',
    lupe: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8M8.3 8.3l4.4 4.4M12.7 8.3l-4.4 4.4"/>',
    liste: '<path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17M11 6h9M11 12h9M11 18h9"/>',
    kalender: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    bild: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'
  };
  LL.icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.leer}</svg>`;

  /* ---------- Kurze Meldung unten ---------- */
  LL.meldung = (text, art = '', knopf) => {
    let box = $('#meldungen'); if (!box) { box = document.createElement('div'); box.id = 'meldungen'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    const m = document.createElement('div'); m.className = 'meldung ' + art; m.innerHTML = `<span>${esc(text)}</span>`;
    if (knopf && knopf.text) { const b = document.createElement('button'); b.className = 'kn klein'; b.textContent = knopf.text; b.onclick = () => { knopf.tun(); m.remove(); }; m.appendChild(b); }
    box.appendChild(m); setTimeout(() => { m.classList.add('weg'); setTimeout(() => m.remove(), 400); }, knopf ? (knopf.dauer || 9000) : 3200);
  };

  /* ---------- Dialog: gibt den Wert des gedrückten Knopfs zurück ---------- */
  LL.dialog = ({titel, text = '', html = '', knoepfe = [{text: 'OK', wert: true, art: 'haupt'}], schliessbar = true}) => new Promise(fertig => {
    const vorher = document.activeElement;
    const d = document.createElement('div'); d.className = 'dialog-hg';
    d.innerHTML = `<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">${esc(titel)}</h2>${text ? `<p>${esc(text)}</p>` : ''}${html}<div class="dialog-kn">${knoepfe.map((k, i) => `<button class="kn ${k.art || ''}" data-i="${i}">${esc(k.text)}</button>`).join('')}</div></div>`;
    const zu = w => { d.remove(); document.removeEventListener('keydown', taste); if (vorher && vorher.focus) vorher.focus(); fertig(w); };
    const taste = e => { if (e.key === 'Escape' && schliessbar) zu(null); };
    d.addEventListener('click', e => { const w = e.target.closest('[data-wert]'); if (w) { zu(w.dataset.wert); return; } const b = e.target.closest('[data-i]'); if (b) { const k = knoepfe[+b.dataset.i]; zu(typeof k.wert === 'function' ? k.wert(d) : k.wert); } else if (e.target === d && schliessbar) zu(null); });
    document.addEventListener('keydown', taste); document.body.appendChild(d);
    const f = $('input,textarea,select', d) || $('.kn.haupt', d) || $('.kn', d); if (f) f.focus();
  });
  LL.bestaetigen = (titel, text, ja = 'Ja', art = 'haupt') => LL.dialog({titel, text, knoepfe: [{text: 'Abbrechen', wert: false}, {text: ja, wert: true, art}]});

  /* ---------- Datei auf dem Gerät speichern (Download aus der App heraus) ---------- */
  /* In der Android-App (APK) übernimmt Android das Speichern und Drucken */
  LL.apk = /OpenLabApp\//.test(navigator.userAgent) && !!window.OpenLabAndroid;
  let apkWarten = null;
  LL.androidGespeichert = (ok, gewaehlt) => { if (apkWarten) { apkWarten(ok); apkWarten = null; } if (gewaehlt && !ok) LL.meldung('Speichern hat nicht geklappt.', 'warn'); };
  if (LL.apk) window.print = () => window.OpenLabAndroid.drucken();
  const zuBase64 = async inhalt => { const blob = inhalt instanceof Blob ? inhalt : new Blob([inhalt]); const url = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); }); return String(url).split(',')[1] || ''; };
  /* Claude-Version: OpenLab läuft als Claude-Seite (Artifact). Dort gibt es window.claude.use, die KI läuft über das Claude-Konto der Person.
     Gesperrt sind dort Downloads ohne Erlaubnis, Bestätigungsfenster, Service Worker und Anfragen an fremde Server. */
  Object.defineProperty(LL, 'claude', {get: () => !!(window.claude && typeof window.claude.use === 'function')});
  LL.CLAUDE_LINK = 'https://claude.ai/artifact/FzmEwgTJ9WVje3YxFf3mZP';
  /* OpenLab-Werkstatt als Gemini-Canvas-App: Karten, Quiz und Erklärungen mit Gemini im eigenen Google-Konto, Rückweg über den Lerncode */
  LL.GEMINI_LINK = 'https://share.gemini.google/81DO5bQNVxfu';
  LL.claudeNutzen = n => LL.claude ? Promise.resolve().then(() => window.claude.use(n)).catch(() => null) : Promise.resolve(null);
  LL.frage = t => LL.claude ? true : confirm(t);
  const claudeSpeichern = async (name, inhalt, typ) => {
    const d = await LL.claudeNutzen('downloads');
    if (d) { try { await d.save({filename: name, data: inhalt instanceof Blob ? inhalt : new Blob([inhalt], {type: typ})}); return true; } catch (e) { if (e && e.code === 'declined') return false; } }
    if (typeof inhalt === 'string' && inhalt.length < 3e6) { try { await navigator.clipboard.writeText(inhalt); LL.meldung('Dateien speichern geht in Claude nicht. Der Inhalt ist kopiert: Füg ihn in eine Notiz oder Textdatei ein.', '', {dauer: 8000}); return false; } catch (e) { /* weiter unten */ } }
    LL.meldung('In der Claude-Version kann OpenLab keine Dateien speichern. Öffne OpenLab dafür im Browser.', 'warn'); return false;
  };
  LL.speichereDatei = (name, inhalt, typ = 'application/json') => {
    if (LL.claude) return claudeSpeichern(name, inhalt, typ);
    if (LL.apk) return zuBase64(inhalt).then(b => new Promise(ok => { apkWarten = ok; window.OpenLabAndroid.speichern(name, typ, b); }));
    const url = URL.createObjectURL(new Blob([inhalt], {type: typ})); const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  LL.waehleDatei = (accept, mehrere, kamera) => new Promise(fertig => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = !!mehrere; if (kamera) i.setAttribute('capture', 'environment');
    i.style.display = 'none'; i.onchange = () => { fertig([...i.files]); i.remove(); }; document.body.appendChild(i); i.click();
  });

  /* ---------- Seiten und Seitenwechsel ---------- */
  const seiten = {};
  LL.seite = (name, def) => { seiten[name] = def; };
  LL.VERSION = '2.12.2';
  LL.PRUEFUNG_EXTRAS = []; /* weitere Knöpfe für die Prüfungsseite, von den Modulen gefüllt */
  LL.gibtSeite = n => !!(seiten[n] || seiten[n + '/']);
  LL.gehe = (pfad, ersetzen) => { const h = '#/' + pfad.replace(/^#?\/?/, ''); if (ersetzen) history.replaceState(null, '', h); else if (location.hash !== h) { location.hash = h; return; } LL.zeigen(); };
  let aktuell = null;
  LL.aktuell = () => aktuell;
  const NAV = [['start', 'Start', 'start'], ['vokabeln', 'VocabLab', 'vokabeln'], ['pruefungen', 'ExamLab', 'pruefung'], ['material', 'Material', 'material'], ['mehr', 'Mehr', 'mehr']];
  LL.zeigen = () => {
    if (aktuell && aktuell.weg) { try { aktuell.weg(); } catch (e) { console.error(e); } }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    document.querySelectorAll('.dialog-hg[data-seite]').forEach(x => x._zu && x._zu());
    const teile = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    let name = teile[0] || 'start'; if (!LL.d.profil || !LL.d.profil.modus) name = 'willkommen';
    const args = teile.slice(1); const def = (args.length && seiten[name + '/']) || seiten[name] || seiten.start;
    const app = $('#app'); document.body.classList.toggle('schule', LL.schule()); document.body.classList.toggle('studium', !LL.schule());
    const voll = def.vollbild; const titel = typeof def.titel === 'function' ? def.titel(args) : def.titel; const unter = typeof def.untertitel === 'function' ? def.untertitel(args) : def.untertitel;
    /* Das Menü bleibt stehen (schneller, und die Markierung kann gleiten); nur der Inhalt wird neu gezeichnet */
    const bereich = def.bereich || name;
    let nav = voll ? null : app.querySelector(':scope > .leiste');
    if (!voll && !nav) {
      app.innerHTML = `<nav class="leiste" aria-label="Hauptmenü"><div class="marke">${LL.logo()}<span>OpenLab</span></div>${NAV.map(([n, t, i]) => `<a href="#/${n}" data-nav="${n}">${LL.icon(i)}<span>${typeof t === 'function' ? t() : t}</span></a>`).join('')}</nav>`;
      nav = app.firstElementChild;
    }
    if (nav) { const i = NAV.findIndex(([n]) => n === bereich); nav.style.setProperty('--an', Math.max(0, i)); nav.classList.toggle('ohne-an', i < 0); }
    if (nav) nav.querySelectorAll('[data-nav]').forEach(x => { const an = x.dataset.nav === bereich; x.classList.toggle('an', an); if (an) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    const alt = app.querySelector(':scope > .rahmen'); if (voll) app.querySelectorAll(':scope > .leiste').forEach(x => x.remove());
    const r = document.createElement('div'); r.className = `rahmen rein ${voll ? 'voll' : ''}`; setTimeout(() => r.classList.remove('rein'), 300);
    r.innerHTML = `${def.ohneKopf ? '' : `<header class="kopf">${def.zurueck ? `<button class="kn-icon" data-zurueck aria-label="Zurück">${LL.icon(voll ? 'zu' : 'zurueck')}</button>` : `<span class="kopf-marke">${LL.logo()}</span>`}<div class="kopf-titel"><h1>${esc(titel || '')}</h1>${unter ? `<small>${esc(unter)}</small>` : ''}</div>${def.hilfe ? `<button class="kn-icon" data-hilfe aria-label="Erklärung zu dieser Seite">${LL.icon('frage')}</button>` : '<span class="kn-platz"></span>'}</header>`}
        <main id="inhalt" class="inhalt" tabindex="-1"></main>`;
    if (alt) alt.replaceWith(r); else app.appendChild(r);
    const main = $('#inhalt'); aktuell = {name, args, def};
    const zb = $('[data-zurueck]'); if (zb) zb.onclick = () => { const z = typeof def.zurueck === 'function' ? def.zurueck(args) : def.zurueck; if (def.vorZurueck && def.vorZurueck() === false) return; LL.gehe(z); };
    const hb = $('[data-hilfe]'); if (hb) hb.onclick = () => LL.hilfe.zeige(typeof def.hilfe === 'function' ? def.hilfe(args) : def.hilfe);
    try { const r = def.zeige(main, args); aktuell.weg = r && r.weg; } catch (e) { console.error(e); main.innerHTML = `<div class="karte"><p>Hier ist etwas schiefgegangen. Geh zurück zur Startseite.</p><a class="kn haupt" href="#/start">Zur Startseite</a></div>`; }
    if (def.hilfe && !def.hilfeLeise) { const hid = typeof def.hilfe === 'function' ? def.hilfe(args) : def.hilfe; const hier = aktuell; setTimeout(() => { if (aktuell === hier) LL.hilfe.beimErstenMal(hid); }, 250); }
    main.scrollTop = 0; window.scrollTo(0, 0);
    (LL.nachSeite || []).forEach(f => { try { f(aktuell, r); } catch (e) { console.error(e); } });
  };
  /* Seitenwechsel ohne View Transition: die macht vorher ein Bild der ganzen Seite und ruckelt auf Handys. Das sanfte Hereingleiten kommt aus dem CSS (.rein). */
  LL.wechsel = () => LL.zeigen();
  LL.logo = () => `<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><defs><radialGradient id="logo-schein-v"><stop offset="0" stop-color="#fff7b8" stop-opacity=".95"/><stop offset=".55" stop-color="#ffe066" stop-opacity=".35"/><stop offset="1" stop-color="#ffe066" stop-opacity="0"/></radialGradient></defs><rect width="32" height="32" rx="9" fill="var(--haupt)"/><circle class="logo-schein" cx="16" cy="13.500" r="12" fill="url(#logo-schein-v)"/><path class="logo-strahlen" d="M16 1.800v2M6.600 5.400l1.400 1.400M25.400 5.400L24 6.800M3.400 13.500h2M26.600 13.500h2" stroke="#ffd12e" stroke-width="1.700" stroke-linecap="round"/><g class="logo-birne"><path d="M16 5.600c-4.300 0-7.400 3.100-7.400 7.100 0 2.800 1.500 4.400 2.800 5.900.8 1 1 2 1 3h7.200c0-1 .2-2 1-3 1.300-1.500 2.800-3.100 2.800-5.900 0-4-3.100-7.100-7.400-7.100z" fill="#ffd12e"/><path d="M11.700 10.300c.8-1.300 1.800-1.900 3-2.100" stroke="#fff" stroke-width="1.100" stroke-linecap="round" opacity=".85"/><circle class="logo-auge" cx="13.400" cy="12.600" r="1.150" fill="#141b33"/><circle class="logo-auge" cx="18.600" cy="12.600" r="1.150" fill="#141b33"/><path d="M13.600 15.300q2.400 2.400 4.800 0" stroke="#141b33" stroke-width="1" fill="none" stroke-linecap="round"/></g><rect x="12.600" y="22.700" width="6.800" height="1.900" rx=".95" fill="#c9d2ea"/><rect x="13.600" y="25.300" width="4.800" height="1.900" rx=".95" fill="#c9d2ea"/></svg>`;

  return LL;
})();
