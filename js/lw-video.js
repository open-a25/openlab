/* OpenLab – Lernvideos: kurze, animierte Erklärvideos zu einem Thema, direkt in der App.
   Ein Drehbuch hat 6 bis 12 Szenen. Erklär-Szenen: hook, titel, erklaerung, liste, vergleich, schritte, formel, beispiel, merke, ende.
   Mitmach-Szenen (das Video wartet, bis man etwas antippt): aufdecken (Karten umdrehen), ordnen (Reihenfolge antippen), luecke (Wort einsetzen), quiz.
   Die Glühbirne spricht mit der besten Vorlese-Stimme des Geräts (wählbar), Satz für Satz; Mund, Augen und Arme bewegen sich dazu.
   Natürlicher klingt die „natürliche Stimme“ (js/stimme-neu.js, auf Wunsch geladen, rechnet auf dem Gerät), in Claude die Claude-Stimme.
   Zu jedem Inhalt sucht der Player ein passendes Symbol. Ohne Stimme läuft das Video mit Untertiteln im Lesetempo. Kein Netz nötig. */
'use strict';
{
  const LA = window.LA; const {esc, arr, inline, icon} = LA.u;
  const TYPEN = ['hook', 'titel', 'erklaerung', 'liste', 'vergleich', 'schritte', 'formel', 'beispiel', 'merke', 'aufdecken', 'ordnen', 'luecke', 'quiz', 'ende'];
  const MITMACHEN = new Set(['aufdecken', 'ordnen', 'luecke', 'quiz']);

  /* ---------- Symbole (24er-Raster, Linien) ---------- */
  const IC = {
    sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    wasser: '<path d="M12 3c3.5 4.4 6 7.7 6 10.6A6 6 0 0 1 6 13.6C6 10.7 8.5 7.4 12 3z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.3"/>',
    blatt: '<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15z"/><path d="M5 19l8-8"/>',
    zelle: '<rect x="3" y="4" width="18" height="16" rx="5"/><circle cx="14" cy="11" r="3"/><path d="M7 8.5h.01M8 15.5h.01M17.5 16.5h.01"/>',
    dna: '<path d="M7 3c0 5 10 7 10 12 0 2-1 4-5 6M17 3c0 5-10 7-10 12 0 2 1 4 5 6"/><path d="M8.5 7h7M8.5 17h7M10 12h4"/>',
    atom: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    kolben: '<path d="M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7.5 15h9"/>',
    mikroskop: '<path d="M5 21h14M8 17h8M14 17a5 5 0 0 0 4-8"/><path d="M8 3l5 2.5-3.5 7L4.5 10z"/>',
    magnet: '<path d="M6 3v9a6 6 0 0 0 12 0V3h-4v9a2 2 0 0 1-4 0V3z"/><path d="M6 7h4M14 7h4"/>',
    blitz: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    feuer: '<path d="M12 22a7 7 0 0 0 7-7c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8a7 7 0 0 0 7 7z"/>',
    wolke: '<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>',
    berg: '<path d="M2 20l7-12 4 6 3-4 6 10z"/><path d="M7.5 10.5l1.5 1.5 1.5-1.5"/>',
    welt: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    ort: '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    buch: '<path d="M12 6C10 4.5 7 4 3 4.5v14c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5v-14C17 4 14 4.5 12 6zM12 6v14"/>',
    stift: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    rechner: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8 6.5h8M8 11h.01M12 11h.01M16 11h.01M8 14.5h.01M12 14.5h.01M16 14.5h.01M8 18h.01M12 18h4"/>',
    diagramm: '<path d="M4 20V4M4 20h16"/><path d="M7 16l4-5 3 3 5-7"/>',
    waage: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',
    uhr: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    kalender: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    herz: '<path d="M12 20s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8 2.2C20 15.4 12 20 12 20z"/>',
    gehirn: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3 3 3 0 0 0 3-3V7a3 3 0 0 0-3-3zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3 3 3 0 0 1-3-3"/>',
    auge: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5"/>',
    gruppe: '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="8.5" r="2.5"/><path d="M2 20c.7-3.6 2.8-5.4 6-5.4s5.3 1.8 6 5.4M14.5 14.4c3.4-.4 6 1.4 7 5"/>',
    haus: '<path d="M3 11l9-7 9 7M5.5 9.5V20h13V9.5M10 20v-5h4v5"/>',
    fabrik: '<path d="M3 21V10l5 3V10l5 3V10l5 3V5h3v16z"/><path d="M7 17h2M12 17h2"/>',
    geld: '<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.3 0 3 6 1.7 6 4.8 0 1.4-1.3 2.4-3 2.4-1.4 0-2.6-.6-3.2-1.7M12 5.5v13"/>',
    auto: '<path d="M5 16v-4l2-5h10l2 5v4M3 16h18v2H3zM5 12h14"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="16.5" cy="18.5" r="1.5"/>',
    flagge: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    krone: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
    saeule: '<path d="M3 9h18L12 4zM5 20h14M5 9v11M9.5 9v11M14.5 9v11M19 9v11"/>',
    schule: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>',
    musik: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    sprache: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    pfeil: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    ziel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    idee: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.9.7 1.5 1.7 1.5 2.8V17h4v-.3c0-1.1.6-2.1 1.5-2.8A6 6 0 0 0 12 3z"/>',
    frage: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.7.4-1.1 1-1.1 1.8v.3M12 17h.01"/>',
    haken: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.5 9"/>',
    stern: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.8l-5.4 2.8 1.1-6-4.5-4.2 6.1-.8z"/>',
    puzzle: '<path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4h-4a2 2 0 1 0-4 0H4v-4a2 2 0 1 0 0-4z"/>',
    schluessel: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
    schloss: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    rakete: '<path d="M12 2c4 3 5.5 7 5 12l-2.5 3h-5L7 14c-.5-5 1-9 5-12z"/><circle cx="12" cy="9" r="1.8"/><path d="M9.5 17L8 21l4-2 4 2-1.5-4"/>',
    zahnrad: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    keim: '<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-4 3-6 7-6 0 4-3 6-7 6zM7 21h10"/>',
    tier: '<circle cx="7" cy="9" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="9" r="2"/><path d="M12 12c-3 0-6 3.5-6 6 0 1.5 1.2 2.5 3 2 1-.3 2-.6 3-.6s2 .3 3 .6c1.8.5 3-.5 3-2 0-2.5-3-6-6-6z"/>',
    baum: '<path d="M7.5 16a4 4 0 0 1-1.8-7.6A5.5 5.5 0 0 1 12 3a5.5 5.5 0 0 1 6.3 5.4A4 4 0 0 1 16.5 16z"/><path d="M12 21v-9M12 14.5l-2.5-2M12 13l2.5-2.5M9 21h6"/>',
    lupe: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
    warnung: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
    pokal: '<path d="M7 4h10v4a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M9 17h6v4H9z"/>',
    hand: '<path d="M9 11V5a1.5 1.5 0 0 1 3 0v5M12 10V4a1.5 1.5 0 0 1 3 0v6M15 10V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L4 13.5a1.6 1.6 0 0 1 2.5-2L9 14"/>'
  };
  const ICNAMEN = Object.keys(IC);
  /* alte Bildnamen aus früheren Drehbüchern */
  const ALT = {kreis: 'ziel', pfeil: 'pfeil', waage: 'waage', stufen: 'diagramm', kette: 'puzzle', person: 'person', gruppe: 'gruppe', buch: 'buch', haus: 'haus', frage: 'frage', idee: 'idee', zeit: 'uhr', welt: 'welt', text: 'stift', blitz: 'blitz', herz: 'herz', ziel: 'ziel', lupe: 'lupe', zahn: 'zahnrad'};
  /* Stichwort → Symbol (Deutsch, dazu häufige englische und französische Wörter); das erste passende gewinnt */
  const WOERTER = [
    [/fotosynth|photosynth|chlorophyll|chloroplast|blatt|bl[äa]tter|pflanz|plant|leaf|feuille/i, 'blatt'],
    [/zell|cell|membran|organell|vakuole|mitochond|zytoplasma|cytoplasm/i, 'zelle'],
    [/\bdna\b|\bgen(e|en|om)?\b|erbgut|chromosom|vererb/i, 'dna'],
    [/mikroskop|microscop|vergr[öo]ßer|objektiv|okular/i, 'mikroskop'],
    [/atom|molek[üu]l|teilchen|elektron|proton|neutron|\bion(en)?\b|particle/i, 'atom'],
    [/chemi|reaktion|s[äa]ure|\bbase\b|l[öo]sung|stoff|element|acid|réaction/i, 'kolben'],
    [/magnet/i, 'magnet'],
    [/energie|energy|énergie|strom|spannung|elektri|\bvolt|\bwatt|batterie|kraftwerk/i, 'blitz'],
    [/w[äa]rme|feuer|temperatur|hei[ßs]|verbrenn|brenn|fire|chaleur/i, 'feuer'],
    [/sonne|licht|strahl|\bsun|soleil|lumi[eè]re|light/i, 'sonne'],
    [/wasser|regen|meer|fluss|\bsee\b|tropf|fl[üu]ssig|water|\beau\b|pluie|ozean/i, 'wasser'],
    [/wolke|wetter|klima|\bluft|wind|atmosph|cloud|weather|nuage|climat/i, 'wolke'],
    [/vulkan|gebirge|\bberg|gestein|boden|mountain|montagne/i, 'berg'],
    [/weltall|planet|universum|rakete|raumfahrt|space|espace/i, 'rakete'],
    [/welt|global|kontinent|europa|afrika|asien|amerika|world|monde/i, 'welt'],
    [/stadt|\bort\b|region|landkarte|karte|lage|city|ville/i, 'ort'],
    [/herz|blut|kreislauf|gef[üu]hl|liebe|heart|c[oœ]ur/i, 'herz'],
    [/gehirn|denk|nerv|ged[äa]chtnis|psych|brain|cerveau|lernen/i, 'gehirn'],
    [/\bauge|sehen|beobacht|\beye|regard/i, 'auge'],
    [/k[öo]nig|kaiser|herrsch|adel|f[üu]rst|king|\broi\b/i, 'krone'],
    [/antike|r[öo]m|griech|tempel|mittelalter|geschicht|histor|epoche|krieg|revolution/i, 'saeule'],
    [/politik|wahl|demokrat|partei|regierung|parlament|staat|gesetz|recht|gericht|politi/i, 'waage'],
    [/geld|preis|kosten|markt|handel|euro|kauf|steuer|wirtschaft|money|argent|prix/i, 'geld'],
    [/industrie|fabrik|produktion|arbeit|beruf|factory|usine/i, 'fabrik'],
    [/verkehr|auto|fahr|transport|bewegung|geschwindigkeit|car\b|voiture/i, 'auto'],
    [/tier|lebewes|s[äa]uget|vogel|fisch|insekt|evolution|animal/i, 'tier'],
    [/baum|wald|holz|[öo]kosystem|natur|umwelt|tree|for[eê]t|arbre/i, 'baum'],
    [/keim|samen|wachs|entwickl|seed|graine/i, 'keim'],
    [/gesellschaft|gruppe|volk|bev[öo]lkerung|familie|team|menschen|people|soci/i, 'gruppe'],
    [/mensch|person|k[öo]rper|individu|human|personne/i, 'person'],
    [/haus|wohn|geb[äa]ude|house|maison/i, 'haus'],
    [/schule|unterricht|klasse|school|[ée]cole/i, 'schule'],
    [/musik|klang|lied|rhythm|music|musique/i, 'musik'],
    [/sprache|wort|w[öo]rter|vokabel|grammatik|verb|nomen|adjektiv|satz|sprech|kommunik|language|langue|word|mot\b/i, 'sprache'],
    [/buch|text|lesen|roman|gedicht|literatur|autor|book|livre|lire/i, 'buch'],
    [/schreib|aufsatz|notiz|write|[ée]crire/i, 'stift'],
    [/diagramm|statistik|daten|graph|funktion|kurve|anstieg|prozent|chart|data/i, 'diagramm'],
    [/rechn|addi|subtrah|multipl|divi|summe|produkt|gleichung|\bterm|formel|zahl|bruch|math|calcul|number|nombre/i, 'rechner'],
    [/zeit|jahr|dauer|minute|stunde|schnell|time|temps/i, 'uhr'],
    [/datum|monat|kalender|\btag\b|date/i, 'kalender'],
    [/maschine|technik|mechan|prozess|ablauf|system|motor/i, 'zahnrad'],
    [/schutz|sicher|gefahr|warn|vorsicht|danger/i, 'warnung'],
    [/ursache|grund|schl[üu]ssel|erkl[äa]rung|cause|key/i, 'schluessel'],
    [/teil|zusammen|bestand|baustein|part/i, 'puzzle'],
    [/ziel|zweck|goal|but\b/i, 'ziel'],
    [/idee|l[öo]sung|tipp|idea|id[ée]e/i, 'idee'],
    [/untersuch|suche|forsch|experiment|test|search|recherche/i, 'lupe'],
    [/merk|wichtig|kern|important/i, 'stern']
  ];
  const symbolFuer = t => { const s = String(t || ''); for (const [r, n] of WOERTER) if (r.test(s)) return n; return ''; };
  const sym = (n, k = '') => IC[n] ? `<svg class="v-sym ${k}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>` : '';
  LA.videoSymbol = (titel, n = 0) => sym(symbolFuer(titel) || ['idee', 'stern', 'ziel', 'buch'][n % 4], 'gross');

  /* ---------- Die Glühbirne ---------- */
  const birne = () => `<svg class="vm" viewBox="0 0 160 160" aria-hidden="true">
    <defs><radialGradient id="vm-schein-v"><stop offset="0" stop-color="#fff7b8" stop-opacity=".95"/><stop offset=".55" stop-color="#ffe066" stop-opacity=".35"/><stop offset="1" stop-color="#ffe066" stop-opacity="0"/></radialGradient></defs>
    <circle class="vm-schein" cx="80" cy="67" r="62" fill="url(#vm-schein-v)"/>
    <path class="vm-str" d="M80 7v10M33 25l7 7M127 25l-7 7M15 67h10M135 67h10"/>
    <g class="vm-arm vm-arm-l"><path d="M48 88c-11 4-17 10-20 19"/><circle cx="27" cy="110" r="5.5"/></g>
    <g class="vm-arm vm-arm-r"><path d="M112 88c11 4 17 10 20 19"/><circle cx="133" cy="110" r="5.5"/></g>
    <g class="vm-k">
      <path class="vm-glas" d="M80 28c-21.5 0-37 15.5-37 35.5 0 14 7.5 22 14 29.5 4 5 5 10 5 15h36c0-5 1-10 5-15 6.5-7.5 14-15.5 14-29.5 0-20-15.5-35.5-37-35.5z"/>
      <path class="vm-glanz" d="M58.5 51.5c4-6.5 9-9.5 15-10.5"/>
      <g class="vm-au"><circle cx="67" cy="63" r="5.8"/><circle cx="93" cy="63" r="5.8"/></g>
      <path class="vm-mu" d="M68 76.5q12 12 24 0"/>
      <g class="vm-mo"><path d="M67.5 75q12.5-1.5 25 0q-2 13-12.5 13t-12.5-13z"/><path class="vm-zunge" d="M73 83.5q7-3 14 0q-2 4.5-7 4.5t-7-4.5z"/></g>
      <rect class="vm-fuss" x="63" y="113.5" width="34" height="9.5" rx="4.75"/><rect class="vm-fuss" x="68" y="126.5" width="24" height="9.5" rx="4.75"/>
    </g>
  </svg>`;

  const kurz = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + ' …' : s; };
  const liste = (l, n, len) => arr(l).map(x => kurz(x, len)).filter(Boolean).slice(0, n);
  const STANDARD = {aufdecken: 'Jetzt bist du dran! Tipp auf die Karten und deck sie auf.', ordnen: 'Jetzt bist du dran! Tipp die Schritte in der richtigen Reihenfolge an.', luecke: 'Welches Wort fehlt hier?'};

  /* Ein Drehbuch von außen (KI oder Automatik) prüfen und zurechtstutzen: nur bekannte Felder, kurze Texte */
  LA.videoPruefen = roh => {
    if (!roh || typeof roh !== 'object') return null;
    const sz = arr(roh.szenen).map(x => {
      if (!x || typeof x !== 'object') return null;
      const typ = TYPEN.includes(x.typ) ? x.typ : 'erklaerung';
      const s = {typ, titel: kurz(x.titel, 90), text: kurz(x.text, 240), sprecher: kurz(x.sprecher || STANDARD[typ] || x.text || x.titel, 420), icon: ICNAMEN.includes(x.icon) ? x.icon : (ALT[x.bild] || ''), punkte: liste(x.punkte, 5, 120)};
      if (typ === 'vergleich') { const seite = y => ({titel: kurz(y && y.titel, 40), punkte: liste(y && y.punkte, 4, 90)}); s.links = seite(x.links); s.rechts = seite(x.rechts); if (!s.links.titel || !s.rechts.titel) s.typ = 'liste'; }
      if (typ === 'formel') { s.formel = kurz(x.formel, 120); if (!s.formel) s.typ = 'erklaerung'; }
      if (typ === 'quiz') { const q = x.quiz || {}; const o = liste(q.optionen, 4, 90); const r = Number.isInteger(q.richtig) ? q.richtig : -1; if (q.frage && o.length >= 2 && r >= 0 && r < o.length) s.quiz = {frage: kurz(q.frage, 160), optionen: o, richtig: r, erklaerung: kurz(q.erklaerung, 240)}; else return null; }
      if (typ === 'aufdecken') { s.karten = arr(x.karten).map(k => ({vorne: kurz(k && k.vorne, 40), hinten: kurz(k && k.hinten, 140)})).filter(k => k.vorne && k.hinten).slice(0, 4); if (s.karten.length < 2) return null; }
      if (typ === 'ordnen' && s.punkte.length < 3) { if (s.punkte.length >= 2) s.typ = 'schritte'; else return null; }
      if (typ === 'luecke') { const o = liste(x.optionen, 4, 40); const r = Number.isInteger(x.richtig) ? x.richtig : -1; const satz = kurz(x.satz, 180).replace(/_{2,}|…{1,}|\.{3,}/, '___'); if (!/___/.test(satz) || o.length < 2 || r < 0 || r >= o.length) return null; Object.assign(s, {satz, optionen: o, richtig: r, erklaerung: kurz(x.erklaerung, 200)}); }
      if (!s.titel && !s.text && !s.punkte.length && !s.formel && !s.quiz && !s.karten && !s.satz) return null;
      return s;
    }).filter(Boolean).slice(0, 12);
    if (sz.length < 3) return null;
    return {titel: kurz(roh.titel, 90) || sz[0].titel || 'Lernvideo', sprache: /^[a-z]{2}$/.test(roh.sprache || '') ? roh.sprache : 'de', szenen: sz, ki: !!roh.ki, erstellt: roh.erstellt || Date.now()};
  };
  /* Ungefähre Dauer in Sekunden (für die Anzeige) */
  LA.videoDauer = v => Math.round(arr(v && v.szenen).reduce((s, x) => s + Math.max(4, String(x.sprecher || '').split(/\s+/).length / 2.5 + 1.2) + (MITMACHEN.has(x.typ) ? 6 : 0), 0));

  const sauber = t => String(t || '').replace(/\*\*|__|`|#+\s/g, '').replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '').replace(/\s+/g, ' ').trim();
  const saetze = t => sauber(t).match(/[^.!?…]+[.!?…]*["“”»]?\s*/g)?.map(x => x.trim()).filter(Boolean) || [];
  const stimmeVon = l => { if (window.LL && LL.stimme) return LL.stimme(l); try { return (speechSynthesis.getVoices() || []).find(v => v.lang && v.lang.toLowerCase().startsWith(l)) || null; } catch (e) { return null; } };
  const misch = (l, nicht) => { let r = l.slice(); for (let k = 0; k < 8; k++) { r = l.slice().sort(() => Math.random() - .5); if (r.some((x, n) => x !== nicht[n])) break; } if (r.every((x, n) => x === nicht[n]) && r.length > 1) r.push(r.shift()); return r; };

  /* ---------- Szenen zeichnen ---------- */
  /* Symbole einer Liste: jedes nur einmal, sonst die Nummer */
  const badges = l => { const da = new Set(); return l.map((t, n) => { const s = symbolFuer(t); if (s && !da.has(s)) { da.add(s); return `<span class="v-bdg">${sym(s)}</span>`; } return `<span class="v-bdg"><b>${n + 1}</b></span>`; }); };
  const punkteHtml = l => { const bd = badges(l); return l.map((p, n) => { const m = p.match(/^([^:]{2,40}):\s*(.+)$/); return `<li class="tk" data-sag="${esc(p)}">${bd[n]}<span>${m ? `<b>${inline(m[1])}</b> ${inline(m[2])}` : inline(p)}</span></li>`; }).join(''); };
  const deko = (pool, i) => `<div class="v-deko" aria-hidden="true">${[0, 1, 2].map(k => sym(pool[(i + k * 2) % pool.length], 'd' + k)).join('')}</div>`;
  const szeneHtml = (s, i, pool) => {
    const ic = s.icon || symbolFuer(`${s.titel} ${s.text} ${s.punkte.join(' ')}`);
    const T = s.titel ? `<h2 class="v-t tk">${inline(s.titel)}</h2>` : '';
    const X = s.text ? `<p class="v-x tk">${inline(s.text)}</p>` : '';
    const P = s.punkte.length ? `<ul class="v-p">${punkteHtml(s.punkte)}</ul>` : '';
    const D = deko(pool, i);
    switch (s.typ) {
      case 'hook': return `${D}<div class="v-hook"><div class="v-hook-ic tk">${sym(ic || 'frage', 'gross')}<span class="v-fz">?</span></div>${T}${X}</div>`;
      case 'titel': return `${D}<div class="v-titel"><div class="v-ring tk">${sym(ic || 'idee', 'gross')}</div>${T.replace('v-t tk', 'v-t tk gross')}${X}</div>`;
      case 'vergleich': { const sl = symbolFuer(s.links.titel + ' ' + s.links.punkte.join(' ')) || 'pfeil'; let sr = symbolFuer(s.rechts.titel + ' ' + s.rechts.punkte.join(' ')) || 'ziel'; if (sr === sl) sr = sl === 'ziel' ? 'pfeil' : 'ziel'; const kopf = (y, n) => `<h3>${sym(n)}<span>${inline(y.titel)}</span></h3>`; return `${D}${T}<div class="v-vgl"><div class="tk">${kopf(s.links, sl)}<ul>${s.links.punkte.map(p => `<li>${inline(p)}</li>`).join('')}</ul></div><span class="v-vs tk">vs.</span><div class="tk">${kopf(s.rechts, sr)}<ul>${s.rechts.punkte.map(p => `<li>${inline(p)}</li>`).join('')}</ul></div></div>`; }
      case 'schritte': return `${D}${T}<ol class="v-schr">${s.punkte.map((p, n) => `<li class="tk" data-sag="${esc(p)}"><em>${n + 1}</em>${symbolFuer(p) ? `<span class="v-bdg klein">${sym(symbolFuer(p))}</span>` : ''}<span>${inline(p)}</span></li>`).join('')}</ol>${X}`;
      case 'formel': return `${D}${T}<div class="v-formel tk">${sym('rechner')}<span translate="no">${/→|⇌|->/.test(s.formel) && /[A-Z][a-z]?\d/.test(s.formel) ? esc(s.formel).replace(/([A-Za-z)\]])(\d+)/g, '$1<sub>$2</sub>') : esc(s.formel)}</span></div>${X}${P}`;
      case 'beispiel': return `${D}<div class="v-bsp"><div class="v-ring tk">${sym(ic || 'person', 'gross')}</div><div>${T}<div class="v-blase tk">${inline(s.text || s.punkte.join(' '))}</div></div></div>`;
      case 'merke': return `${D}<div class="v-merke tk"><span class="v-mk">${sym('stern')} Merke!</span>${s.titel ? `<h2>${inline(s.titel)}</h2>` : ''}${s.text ? `<p>${inline(s.text)}</p>` : ''}</div>`;
      case 'aufdecken': return `${D}${T || '<h2 class="v-t tk">Deck die Karten auf</h2>'}<div class="v-karten n${s.karten.length}">${s.karten.map((k, n) => `<button class="v-flip tk" data-flip="${n}" aria-pressed="false"><span class="v-fi"><span class="v-vorne">${sym(symbolFuer(k.vorne + ' ' + k.hinten) || ['frage', 'idee', 'stern', 'lupe'][n % 4])}<b>${inline(k.vorne)}</b><small>Antippen</small></span><span class="v-hinten"><b>${inline(k.vorne)}</b>${inline(k.hinten)}</span></span></button>`).join('')}</div><p class="v-tipp tk">${sym('hand')} Tipp auf jede Karte.</p>`;
      case 'ordnen': { const reihe = misch(s.punkte.map((p, n) => n), s.punkte.map((p, n) => n)); return `${D}${T || '<h2 class="v-t tk">In welcher Reihenfolge?</h2>'}<p class="v-tipp tk">${sym('hand')} Tipp zuerst auf den ersten Schritt.</p><div class="v-ord">${reihe.map(n => `<button class="v-ordk tk" data-ord="${n}"><em></em><span>${inline(s.punkte[n])}</span></button>`).join('')}</div><p class="v-qr" aria-live="polite"></p>`; }
      case 'luecke': return `${D}<div class="v-quiz"><span class="v-mk tk">${sym('stift')} Lücke füllen</span><h2 class="tk v-satz">${s.satz.split('___').map(x => inline(x)).join('<span class="v-lk">?</span>')}</h2><div class="v-opt reihe">${s.optionen.map((o, n) => `<button class="tk" data-lo="${n}">${inline(o)}</button>`).join('')}</div><p class="v-qr" aria-live="polite"></p></div>`;
      case 'quiz': return `${D}<div class="v-quiz"><span class="v-mk tk">${sym('frage')} Kurzes Quiz</span><h2 class="tk">${inline(s.quiz.frage)}</h2><div class="v-opt">${s.quiz.optionen.map((o, n) => `<button class="tk" data-o="${n}"><i>${'ABCD'[n]}</i>${inline(o)}</button>`).join('')}</div><p class="v-qr" aria-live="polite"></p></div>`;
      case 'ende': return `${D}<div class="v-ende"><div class="v-pokal tk">${sym('pokal', 'gross')}</div>${T || '<h2 class="v-t tk">Das nimmst du mit</h2>'}${s.punkte.length ? `<ul class="v-p v-ende-p">${s.punkte.map(p => `<li class="tk" data-sag="${esc(p)}"><span class="v-bdg gut">${sym('haken')}</span><span>${inline(p)}</span></li>`).join('')}</ul>` : ''}${X}<div class="v-ende-k tk"><button class="k" data-v="nochmal">${icon('nochmal')} Nochmal ansehen</button><button class="k pri" data-v="ueben">Jetzt üben</button></div></div>`;
      case 'liste': return `${D}${T}${P}${X}`;
      default: return `${D}<div class="v-erkl"><div class="v-ring tk">${sym(ic || ['idee', 'lupe', 'ziel', 'stern'][i % 4], 'gross')}</div><div>${T}${X}${P}</div></div>`;
    }
  };

  /* ---------- Stimme wählen ---------- */
  const TIPPS = {
    apple: 'iPhone und iPad: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch. Lade eine Stimme mit „Premium“ oder „Erweitert“ (zum Beispiel Anna). Danach OpenLab neu öffnen.',
    mac: 'Mac: Systemeinstellungen → Bedienungshilfen → Gesprochene Inhalte → Systemstimme → Stimmen verwalten → Deutsch. Lade zum Beispiel „Anna (Premium)“. Danach OpenLab neu öffnen.',
    android: 'Android: Einstellungen → Sprachausgabe (Text-in-Sprache) → Google-Sprachausgabe → Sprachdaten installieren → Deutsch. Dort kannst du eine andere Stimme laden.',
    pc: 'Windows: Einstellungen → Zeit und Sprache → Sprache → Deutsch → Optionen → Sprachausgabe hinzufügen. Danach OpenLab neu öffnen.'
  };
  const geraet = () => { const g = window.LL && LL.geraet ? LL.geraet() : 'pc'; return g === 'pc' && /Macintosh/.test(navigator.userAgent) ? 'mac' : g; };
  const stimmName = (x, n) => x._android ? `Android-Stimme ${n + 1}${x.q >= 400 ? ' · sehr gut' : x.q >= 300 ? ' · gut' : ''}` : String(x.name || x.lang).replace(/\s*\((Deutsch|German|Deutschland|Germany|[^)]*Deutsch[^)]*)\)\s*$/i, '');
  LA.stimmeDialog = async (l = 'de', nachher) => {
    const LL = window.LL; const alle = (LL.stimmenFuer ? LL.stimmenFuer(l) : []).filter((x, n) => n < 2 || !LL.stimmePunkte || LL.stimmePunkte(x, []) > -50).slice(0, 12); /* Spaß- und Roboterstimmen weglassen */ const akt = LL.stimme ? LL.stimme(l) : null;
    const wahl = LL.d.profil && LL.d.profil.stimmen && LL.d.profil.stimmen[l];
    const KT = LL.claudeStimme ? LL.claudeStimme() : null, kiAn = !!KT && LL.claudeStimmeAn();
    const NS = LL.neuStimme && LL.neuStimme.unterstuetzt() && LL.neuStimme.sprache(l) ? LL.neuStimme : null;
    const nAn = !!NS && NS.an(), geraetAn = !kiAn && !nAn;
    const nZ = !NS ? '' : NS.da() ? `<div class="st-zeile"><button class="kn ${nAn ? 'haupt' : ''}" data-wert="neu">Natürliche Stimme<small data-neu-name>${esc(NS.name(NS.wahl()))} · rechnet auf deinem Gerät, auch offline</small></button><button class="kn st-probe" data-probe="neu" aria-label="Probe hören">${LL.icon('hoeren')}</button></div>
        <div class="st-nummern" role="group" aria-label="Natürliche Stimme auswählen">${NS.STIMMEN.map((x, n) => `<button class="${NS.wahl() === x ? 'an' : ''}" data-neu="${x}" aria-label="${esc(NS.name(x))}">${n + 1}</button>`).join('')}</div>
        <p class="leise klein">1 bis 5 klingen weiblich, 6 bis 10 männlich. Antippen spielt eine Probe.</p>${alle.length ? '<p class="leise klein">Oder die Stimme deines Geräts:</p>' : ''}`
      : `<div class="st-neu"><b>Natürliche Stimme laden</b><p class="leise klein">Klingt viel menschlicher als die Gerätestimme. Einmal laden (etwa 115 MB, am besten im WLAN), danach geht sie auch ohne Internet. Dein Text bleibt auf dem Gerät.</p>
        <button class="kn haupt" data-laden>${NS.laedt() ? 'Wird geladen …' : 'Natürliche Stimme laden'}</button>
        <div class="ki-fortschritt" hidden><div class="ki-prozent">0 %</div><div class="ki-balken" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Natürliche Stimme wird geladen"><span style="width:0%"></span></div></div></div>${alle.length ? '<p class="leise klein">Bis dahin die Stimme deines Geräts:</p>' : ''}`;
    const zeile = (x, n) => `<div class="st-zeile"><button class="kn ${x === akt && wahl && geraetAn ? 'haupt' : ''}" data-wert="${n}">${esc(stimmName(x, n))}${x.localService === false ? '<small>Online-Stimme: Der Text geht an den Anbieter.</small>' : ''}</button><button class="kn st-probe" data-probe="${n}" aria-label="Probe hören">${LL.icon('hoeren')}</button></div>`;
    const kiZ = KT ? `<div class="st-zeile"><button class="kn ${kiAn ? 'haupt' : ''}" data-wert="claude">Claude-Stimme<small>Klingt natürlich. Läuft über dein Claude-Konto.</small></button><button class="kn st-probe" data-probe="claude" aria-label="Probe hören">${LL.icon('hoeren')}</button></div>${alle.length ? '<p class="leise klein">Oder die Stimme deines Geräts:</p>' : ''}` : '';
    const p = LL.dialog({titel: 'Stimme wählen', html: `<p class="leise klein">${KT ? 'In Claude liest eine natürliche Claude-Stimme deine Lernvideos vor. Du kannst auch die Stimme deines Geräts nehmen.' : NS ? 'Die natürliche Stimme klingt fast wie ein Mensch und läuft ganz auf deinem Gerät. Oder du nimmst die Stimme deines Geräts.' : 'Die Stimme kommt von deinem Gerät. OpenLab nimmt automatisch die natürlichste, die es findet.'}</p>
      <div class="st-liste">${kiZ}${nZ}${alle.length ? `<div class="st-zeile"><button class="kn ${!wahl && geraetAn ? 'haupt' : ''}" data-wert="auto">Automatisch${akt ? ` (${esc(stimmName(akt, alle.indexOf(akt)))})` : ''}</button></div>${alle.map(zeile).join('')}` : '<p>Auf diesem Gerät gibt es keine passende Vorlese-Stimme.</p>'}</div>
      ${NS && NS.da() ? `<p class="leise klein"><button class="link" data-neu-weg>Natürliche Stimme vom Gerät löschen</button> (gibt etwa 115 MB frei)</p>` : `<p class="leise klein"><b>${KT || NS ? 'Gerätestimme klingt blechern?' : 'Klingt blechern?'}</b> ${esc(TIPPS[geraet()] || TIPPS.pc)}</p>`}`, knoepfe: [{text: 'Fertig', wert: null}]});
    const hg = [...document.querySelectorAll('.dialog-hg')].pop();
    const probe = l === 'de' ? 'Hallo! So klinge ich. Los geht es mit deinem Lernvideo.' : l === 'fr' ? 'Bonjour ! Voilà ma voix.' : 'Hi! This is how I sound.';
    const neuProbe = s => { try { speechSynthesis.cancel(); } catch (x2) { /* egal */ } NS.wecken(); NS.sag(probe, {lang: l, stimme: s}).catch(() => LL.meldung('Die natürliche Stimme konnte nicht starten.')); };
    if (hg && NS) hg.addEventListener('click', e => {
      const c = e.target.closest('[data-neu]'), ld = e.target.closest('[data-laden]'), weg = e.target.closest('[data-neu-weg]');
      if (c) { e.stopPropagation(); hg.querySelectorAll('[data-neu]').forEach(x => x.classList.toggle('an', x === c)); NS.setzen(true, c.dataset.neu);
        hg.querySelectorAll('[data-wert]').forEach(x => x.classList.toggle('haupt', x.dataset.wert === 'neu')); const nm = hg.querySelector('[data-neu-name]'); if (nm) nm.textContent = NS.name(c.dataset.neu) + ' · rechnet auf deinem Gerät, auch offline'; neuProbe(c.dataset.neu); return; }
      if (weg) { e.stopPropagation(); NS.entfernen().then(() => { LL.meldung('Die natürliche Stimme ist gelöscht.'); const z = hg.querySelector('[data-i]'); if (z) z.click(); }); return; }
      if (!ld) return; e.stopPropagation(); if (ld.disabled) return;
      ld.disabled = true; ld.textContent = 'Wird geladen …'; const f = hg.querySelector('.st-neu .ki-fortschritt'); if (f) f.hidden = false;
      NS.laden(a => { if (!f || !f.isConnected) return; const pr = Math.round(a * 100); f.querySelector('.ki-prozent').textContent = pr + ' %'; f.querySelector('.ki-balken span').style.width = pr + '%'; f.querySelector('.ki-balken').setAttribute('aria-valuenow', pr); })
        .then(() => { NS.setzen(true); LL.meldung('Die natürliche Stimme ist bereit.'); if (ld.isConnected) { const z = hg.querySelector('[data-i]'); if (z) z.click(); setTimeout(() => LA.stimmeDialog(l, nachher), 250); } })
        .catch(x => { console.warn(x); LL.meldung('Laden hat nicht geklappt. Prüf die Internetverbindung und versuch es noch einmal.'); if (ld.isConnected) { ld.disabled = false; ld.textContent = 'Nochmal versuchen'; if (f) f.hidden = true; } });
    }, true);
    if (hg) hg.addEventListener('click', e => { const b = e.target.closest('[data-probe]'); if (!b) return; e.stopPropagation();
      if (NS) NS.halt();
      if (b.dataset.probe === 'neu') { neuProbe(NS.wahl()); return; }
      if (b.dataset.probe === 'claude') { try { speechSynthesis.cancel(); } catch (x2) { /* egal */ } KT.speak(probe, {language: l}).catch(() => LL.meldung('Die Claude-Stimme ist gerade nicht verfügbar.')); return; }
      try { if (KT && KT.active()) KT.stop().catch(() => {}); } catch (x2) { /* egal */ }
      const x = alle[+b.dataset.probe]; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(probe); u.voice = x; u.lang = x.lang; speechSynthesis.speak(u); } catch (x2) { /* egal */ } }, true);
    const w = await p;
    try { if (KT && KT.active()) KT.stop().catch(() => {}); } catch (x2) { /* egal */ }
    if (NS) NS.halt();
    if (w === 'claude') LL.claudeStimmeSetzen(true);
    else if (w === 'neu') NS.setzen(true);
    else if (w === 'auto') { LL.stimmeWaehlen(l, null); if (KT) LL.claudeStimmeSetzen(false); if (NS) NS.setzen(false); }
    else if (w != null && alle[+w]) { LL.stimmeWaehlen(l, alle[+w]); if (KT) LL.claudeStimmeSetzen(false); if (NS) NS.setzen(false); }
    if (nachher) nachher();
  };

  /* ---------- Player ---------- */
  LA.video = (ctx, v, {titel = '', zurueck, ueben} = {}) => {
    const S = v.szenen; let i = 0, laeuft = false, tempo = 1, ut = true, zug = 0, uhr = null, wach = null, fertig = false, mundUhr = null, gesteUhr = null;
    const L = v.sprache || 'de';
    let stimme = stimmeVon(L);
    /* Claude-Stimme (nur in der Claude-Version): eine Szene wird als eine Lesung übergeben, Satz für Satz als Zeilen */
    let kiPause = false, kiZeile = null, kiGebunden = null;
    const kiT = () => { const T = !kiPause && window.LL && LL.claudeStimmeAn && LL.claudeStimmeAn() ? LL.claudeStimme() : null;
      if (T && kiGebunden !== T) { kiGebunden = T; const a1 = T.onState(({state}) => { if (state === 'speaking') mundStart(); else mundStopp(); }); const a2 = T.onLine(e => { if (kiZeile) kiZeile(e); }); ctx.spaeter(() => { a1(); a2(); }); }
      return T; };
    const kiOpt = () => ({rate: tempo, language: L});
    /* Natürliche Stimme (ohne KI, rechnet auf dem Gerät): Sätze einer Szene werden vorausgerechnet */
    let nPause = false;
    const nT = () => !nPause && window.LL && LL.neuStimme && LL.neuStimme.an() && LL.neuStimme.sprache(L) && !kiT() ? LL.neuStimme : null;
    const nOpt = () => ({lang: L, tempo});
    const pool = [...new Set(S.map(s => s.icon || symbolFuer(`${s.titel} ${s.text} ${s.punkte.join(' ')}`)).filter(Boolean).concat(['stern', 'idee', 'ziel']))];
    const m = ctx.schirm(`<div class="vid" tabindex="-1">
        <div class="v-buehne" aria-live="off"><div class="v-szene"></div>${birne()}<button class="v-skip" data-skip>Weiter ${icon('weiter')}</button><div class="v-ut" aria-hidden="true"></div><div class="v-warte" hidden><span class="v-warte-p"></span> Stimme wird vorbereitet …</div></div>
        <div class="v-segs">${S.map((x, n) => `<button data-s="${n}" class="${MITMACHEN.has(x.typ) ? 'mit' : ''}" aria-label="Szene ${n + 1}"><i></i></button>`).join('')}</div>
        <div class="v-leiste">
          <button class="rund" data-a="zur" aria-label="Szene zurück">${icon('zurueck')}</button>
          <button class="v-play" data-a="play" aria-label="Abspielen"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="v-ic-play" d="M8 5v14l11-7z"/><path class="v-ic-pause" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></button>
          <button class="rund" data-a="vor" aria-label="Szene weiter">${icon('weiter')}</button>
          <span class="v-luft"></span>
          <button class="chip" data-a="stimme" aria-label="Stimme wählen">${icon('ohr')}<span> Stimme</span></button>
          <button class="chip" data-a="tempo" aria-label="Tempo">1×</button>
          <button class="chip an" data-a="ut" aria-pressed="true" aria-label="Untertitel"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 12h4M13 12h4M7 15.5h7"/></svg><span> Untertitel</span></button>
          <button class="rund" data-a="voll" aria-label="Vollbild"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
        </div>
        <div class="v-angebot" hidden></div>
        <p class="leise klein v-hinweis"${stimme || kiT() || nT() ? ' hidden' : ''}>Dein Gerät hat keine passende Vorlese-Stimme. Das Video läuft mit Untertiteln im Lesetempo. Unter „Stimme“ kannst du eine natürliche Stimme laden.</p>
      </div>`, {titel: titel || v.titel, zurueck: () => { stopp(); (zurueck || (() => {}))(); }, breit: true});
    const root = m.querySelector('.vid'), buehne = m.querySelector('.v-buehne'), szene = m.querySelector('.v-szene'), utEl = m.querySelector('.v-ut'), mod = m.querySelector('.vm');
    const segs = [...m.querySelectorAll('.v-segs button')];
    const stimmeHolen = () => { if (!stimme) stimme = stimmeVon(L); const h = m.querySelector('.v-hinweis'); if (h && !kiPause && !nPause) h.hidden = !!stimme || !!kiT() || !!nT(); return stimme; };
    /* nur abbrechen, wenn wirklich etwas spricht: Safari verschluckt sonst den nächsten Satz */
    const ruhe = () => { try { const T = window.LL && LL.claudeStimme ? LL.claudeStimme() : null; if (T && T.active()) T.stop().catch(() => {}); } catch (e) { /* egal */ }
      try { if (window.LL && LL.neuStimme) LL.neuStimme.halt(); } catch (e) { /* egal */ }
      try { if (window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); } catch (e) { /* egal */ } };
    const warteAuf = () => { clearTimeout(uhr); clearTimeout(wach); uhr = wach = null; };
    const mundStart = () => { mod.classList.add('spricht'); clearInterval(mundUhr); mundUhr = setInterval(() => mod.classList.toggle('auf', Math.random() > .38), 115); };
    const mundStopp = () => { clearInterval(mundUhr); mundUhr = null; mod.classList.remove('spricht', 'auf'); };
    const geste = (k, ms = 1100) => { mod.classList.remove('zeigt', 'winkt', 'froh', 'hmm'); void mod.getBoundingClientRect(); mod.classList.add(k); clearTimeout(gesteUhr); gesteUhr = setTimeout(() => mod.classList.remove(k), ms); };
    function stopp() { zug++; kiZeile = null; warteAuf(); ruhe(); mundStopp(); warteZeigen(false); }
    /* Natürliche Stimme: das ganze Video gleich vorrechnen, ab der aktuellen Szene; beim Schließen Rest verwerfen */
    const alleSaetze = () => S.flatMap(x => saetze(x.sprecher));
    const vorrechnen = () => { const NS = nT(); if (!NS) return; alleSaetze().forEach(x => NS.vorbereiten(x, nOpt())); for (const n of [i + 1, i]) if (S[n]) saetze(S[n].sprecher).slice().reverse().forEach(x => NS.vorbereiten(x, nOpt(), true)); };
    const warteEl = m.querySelector('.v-warte');
    let warteUhr = null;
    const warteZeigen = an => { clearTimeout(warteUhr); if (!warteEl) return; if (!an) { warteEl.hidden = true; return; }
      const zeig = () => { const NS = nT(); if (!NS) return; const a = alleSaetze(), f = a.filter(x => NS.bereit(x, nOpt())).length; warteEl.querySelector('.v-warte-p').textContent = a.length ? Math.round(f / a.length * 100) + ' %' : ''; warteEl.hidden = false; warteUhr = setTimeout(zeig, 700); };
      warteUhr = setTimeout(zeig, 350); };
    /* Die Person hat das Vorlesen in Claude angehalten (Stopp, Esc, Fenster verlassen): Video pausieren statt weiterreden */
    const kiGestoppt = e => {
      const c = e && e.code, g = e && e.reason;
      if (c === 'stopped' && (g === 'replaced' || g === 'stopped')) return true;
      if (c === 'stopped' || c === 'no_gesture' || c === 'busy') { laeuft = false; zeigeKnopf(); stopp(); return true; }
      return false;
    };
    /* Claude-Stimme geht gerade nicht: für dieses Video mit der Gerätestimme weiter */
    const kiFehler = e => {
      const c = e && e.code; if (c === 'not_granted' || c === 'unavailable') LL.claudeStimmeFehlt(); kiPause = true;
      const h = m.querySelector('.v-hinweis'); if (h) { h.textContent = c === 'rate_limited' ? 'Die Claude-Stimme macht gerade eine Pause. Das Video spricht mit der Gerätestimme weiter.' : 'Die Claude-Stimme ist gerade nicht verfügbar. Das Video spricht mit der Gerätestimme weiter.'; h.hidden = false; }
    };
    /* Natürliche Stimme startet nicht: für dieses Video mit der Gerätestimme weiter */
    const nFehler = e => {
      console.warn('Natürliche Stimme', e); nPause = true;
      const h = m.querySelector('.v-hinweis'); if (h) { h.textContent = 'Die natürliche Stimme konnte gerade nicht starten. Das Video spricht mit der Gerätestimme weiter.'; h.hidden = false; }
    };
    ctx.spaeter(() => { stopp(); clearTimeout(gesteUhr); try { if (window.LL && LL.neuStimme) LL.neuStimme.verwerfen(); } catch (e) { /* egal */ } });
    const neueStimmen = () => stimmeHolen();
    try { if (window.speechSynthesis && speechSynthesis.addEventListener) { speechSynthesis.addEventListener('voiceschanged', neueStimmen); ctx.spaeter(() => speechSynthesis.removeEventListener('voiceschanged', neueStimmen)); } } catch (e) { /* egal */ }
    const zeigeKnopf = () => { root.classList.toggle('spielt', laeuft); m.querySelector('[data-a="play"]').setAttribute('aria-label', laeuft ? 'Pause' : 'Abspielen'); };
    const segStand = f => segs.forEach((b, n) => { b.classList.toggle('fertig', n < i); b.classList.toggle('jetzt', n === i); b.querySelector('i').style.setProperty('--w', n === i ? Math.round(f * 100) + '%' : n < i ? '100%' : '0%'); });
    const elemente = () => [...szene.querySelectorAll('.tk')];

    /* Einen Satz sprechen oder (ohne Stimme) lesen lassen; ruft weiter() danach */
    const sag = (t, weiter, ohneUt) => {
      t = sauber(t); const z = zug; const zeigUt = ut && !ohneUt; utEl.textContent = zeigUt ? t : ''; utEl.classList.toggle('an', zeigUt && !!t);
      const lesezeit = Math.max(1400, t.split(/\s+/).length / 2.6 * 1000 + 500) / tempo;
      const t0 = Date.now(); const danach = () => { if (z !== zug) return; const rest = lesezeit * .55 - (Date.now() - t0); if (rest > 80) { clearTimeout(uhr); uhr = setTimeout(danach, rest); return; } warteAuf(); mundStopp(); weiter(); };
      const T = t ? kiT() : null;
      if (T) {
        wach = setTimeout(danach, lesezeit * 3 + 35000); /* Claude kann bis zu 30 s auf das Antippen des Ton-Knopfs warten */
        T.speak(t, kiOpt()).then(() => { if (z === zug) danach(); }).catch(e => { if (z !== zug) return; warteAuf(); mundStopp(); if (kiGestoppt(e)) return; kiFehler(e); sag(t, weiter, ohneUt); });
        return;
      }
      const NS = t ? nT() : null;
      if (NS) {
        /* keine Abbruch-Uhr: lieber kurz warten (mit Anzeige) als Sätze überspringen oder schlechter klingen */
        if (!NS.bereit(t, nOpt())) warteZeigen(true);
        NS.sag(t, Object.assign(nOpt(), {beginn: () => { warteZeigen(false); if (z === zug) mundStart(); }}))
          .then(ganz => { if (z === zug && ganz) danach(); })
          .catch(e => { if (z !== zug) return; warteAuf(); mundStopp(); warteZeigen(false); if (e && e.code === 'verworfen') return; nFehler(e); sag(t, weiter, ohneUt); });
        return;
      }
      if (t && stimmeHolen() && window.speechSynthesis) {
        try {
          const u = new SpeechSynthesisUtterance(t); u.voice = stimme; u.lang = stimme.lang; u.rate = Math.min(2, tempo); u.pitch = 1;
          u.onstart = () => { if (z === zug) mundStart(); };
          u.onboundary = () => { if (z === zug) mod.classList.add('auf'); };
          u.onend = danach; u.onerror = danach;
          wach = setTimeout(danach, lesezeit * 2.2 + 2500); /* falls das Gerät „fertig“ nicht meldet */
          speechSynthesis.speak(u); mundStart(); return;
        } catch (e) { /* weiter ohne Stimme */ }
      }
      if (t) mundStart(); uhr = setTimeout(danach, t ? lesezeit : 300);
    };
    /* Szene abspielen: Sätze nacheinander, Elemente gleichmäßig dazu einblenden */
    const spiele = () => {
      const s = S[i], z = ++zug; warteAuf(); ruhe();
      const st = saetze(s.sprecher); const els = elemente().filter(e => !e.closest('.v-ende-k')); const N = els.length, M = Math.max(1, st.length);
      let gezeigt = 0;
      const zeigeBis = k => { els.forEach((e, n) => { if (n <= Math.floor((k + 1) * N / M) - 1 || (k === 0 && n === 0)) e.classList.add('an'); }); const jetzt = els.filter(e => e.classList.contains('an')).length; if (jetzt > gezeigt && k > 0) geste('zeigt', 900); gezeigt = jetzt; };
      if (s.typ === 'hook' || i === 0) geste('winkt', 1600);
      let k = 0;
      const naechster = () => {
        if (z !== zug) return;
        segStand(k / M);
        if (k >= st.length) { elemente().forEach(e => e.classList.add('an')); segStand(1); szeneEnde(); return; }
        zeigeBis(k); const t = st[k++]; sag(t, () => { if (z === zug) uhr = setTimeout(naechster, 140 / tempo); });
      };
      const T = st.length ? kiT() : null;
      if (T) {
        let kAkt = 0; zeigeBis(0); segStand(0);
        kiZeile = ({id}) => { const mm = /^v(\d+)-(\d+)$/.exec(id || ''); if (!mm || +mm[1] !== z || z !== zug) return; kAkt = +mm[2]; zeigeBis(kAkt); segStand(kAkt / M); if (ut) { utEl.textContent = st[kAkt]; utEl.classList.add('an'); } };
        T.speak(st.map((x, n) => ({text: x, id: `v${z}-${n}`})), kiOpt())
          .then(() => { if (z !== zug) return; kiZeile = null; mundStopp(); k = st.length; naechster(); })
          .catch(e => { if (z !== zug) return; kiZeile = null; mundStopp(); if (kiGestoppt(e)) return; kiFehler(e); k = kAkt; naechster(); });
        return;
      }
      const NS = st.length ? nT() : null;
      if (NS) vorrechnen();
      naechster();
    };
    const weiterNach = (t, ok) => {
      root.classList.remove('wartet'); zug++; warteAuf(); ruhe();
      if (ok !== undefined) geste(ok ? 'froh' : 'hmm', 1600);
      sag(t, () => { if (laeuft) uhr = setTimeout(() => geh(i + 1, true), 900 / tempo); }, true);
    };
    const szeneEnde = () => {
      const s = S[i]; utEl.classList.remove('an');
      if (MITMACHEN.has(s.typ)) { root.classList.add('wartet'); return; } /* wartet aufs Antippen */
      if (s.typ === 'ende') { laeuft = false; fertig = true; zeigeKnopf(); geste('froh', 2000); return; }
      const z = zug; uhr = setTimeout(() => { if (z === zug && laeuft) geh(i + 1, true); }, 650 / tempo);
    };
    const geh = (n, auto) => {
      stopp(); i = Math.max(0, Math.min(S.length - 1, n)); fertig = false; root.classList.remove('wartet');
      buehne.className = `v-buehne g${i % 4 + 1} t-${S[i].typ}${['hook', 'titel', 'ende'].includes(S[i].typ) ? ' gross' : ''}`; szene.innerHTML = szeneHtml(S[i], i, pool); szene.classList.remove('rein'); void szene.offsetWidth; szene.classList.add('rein');
      utEl.textContent = ''; utEl.classList.remove('an'); segStand(0); bindeSzene(); passend();
      if (laeuft) spiele(); else { elemente().forEach(e => e.classList.add('an')); if (MITMACHEN.has(S[i].typ)) root.classList.add('wartet'); if (!auto) segStand(0); }
    };
    /* Schrift so verkleinern, dass alles in die Bühne passt */
    const passend = () => { let f = 1; szene.style.setProperty('--fz', f); while (szene.scrollHeight > szene.clientHeight + 2 && f > .5) { f -= .05; szene.style.setProperty('--fz', f.toFixed(2)); } };
    const ro = window.ResizeObserver ? new ResizeObserver(() => passend()) : null; if (ro) { ro.observe(buehne); ctx.spaeter(() => ro.disconnect()); }
    /* Mitmachen: antippen statt nur zusehen */
    const bindeSzene = () => {
      const s = S[i];
      const zeige = t => { const q = szene.querySelector('.v-qr'); if (q) { q.textContent = t; q.classList.toggle('an', !!t); } };
      szene.querySelectorAll('[data-o]').forEach(b => b.onclick = e => {
        e.stopPropagation(); if (szene.querySelector('[data-o].gut, [data-o].schlecht')) return;
        const n = +b.dataset.o, ok = n === s.quiz.richtig;
        szene.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (+x.dataset.o === s.quiz.richtig) x.classList.add('gut'); }); if (!ok) b.classList.add('schlecht');
        const t = (ok ? 'Richtig! ' : 'Nicht ganz. ') + (s.quiz.erklaerung || ''); zeige(t); weiterNach(t, ok);
      });
      szene.querySelectorAll('[data-lo]').forEach(b => b.onclick = e => {
        e.stopPropagation(); if (szene.querySelector('[data-lo].gut')) return;
        const n = +b.dataset.lo, ok = n === s.richtig; const lk = szene.querySelector('.v-lk');
        szene.querySelectorAll('[data-lo]').forEach(x => { x.disabled = true; if (+x.dataset.lo === s.richtig) x.classList.add('gut'); }); if (!ok) b.classList.add('schlecht');
        if (lk) { lk.textContent = s.optionen[s.richtig]; lk.classList.add('voll'); }
        const satz = s.satz.replace('___', s.optionen[s.richtig]);
        const t = (ok ? 'Genau! ' : 'Fast. ') + satz + (s.erklaerung ? ' ' + s.erklaerung : ''); zeige(t); weiterNach(t, ok);
      });
      szene.querySelectorAll('[data-flip]').forEach(b => b.onclick = e => {
        e.stopPropagation(); if (b.classList.contains('offen')) return;
        b.classList.add('offen'); b.setAttribute('aria-pressed', 'true'); const k = s.karten[+b.dataset.flip];
        const alle = [...szene.querySelectorAll('[data-flip]')].every(x => x.classList.contains('offen'));
        if (alle) weiterNach(`${k.vorne}: ${k.hinten}. Super, alle aufgedeckt!`, true);
        else { root.classList.remove('wartet'); zug++; warteAuf(); ruhe(); geste('zeigt', 800); sag(`${k.vorne}: ${k.hinten}`, () => root.classList.add('wartet'), true); }
      });
      let soweit = 0;
      szene.querySelectorAll('[data-ord]').forEach(b => b.onclick = e => {
        e.stopPropagation(); if (b.classList.contains('gut')) return;
        if (+b.dataset.ord !== soweit) { b.classList.remove('schlecht'); void b.offsetWidth; b.classList.add('schlecht'); geste('hmm', 900); zeige('Nicht ganz – welcher Schritt kommt davor?'); return; }
        b.classList.remove('schlecht'); b.classList.add('gut'); b.querySelector('em').textContent = ++soweit; zeige('');
        if (soweit === s.punkte.length) { szene.querySelectorAll('[data-ord]').forEach(x => x.style.order = x.dataset.ord); weiterNach('Richtig sortiert! ' + s.punkte.join('. '), true); }
        else { root.classList.remove('wartet'); zug++; warteAuf(); ruhe(); geste('zeigt', 700); sag(s.punkte[+b.dataset.ord], () => root.classList.add('wartet'), true); }
      });
      /* Punkte antippen: nochmal hören */
      szene.querySelectorAll('[data-sag]').forEach(li => li.onclick = e => { e.stopPropagation(); if (laeuft) { laeuft = false; zeigeKnopf(); } stopp(); li.classList.add('an', 'hoert'); setTimeout(() => li.classList.remove('hoert'), 1200); geste('zeigt', 900); sag(li.dataset.sag, () => {}); });
      szene.querySelectorAll('[data-v]').forEach(b => b.onclick = e => { e.stopPropagation(); if (b.dataset.v === 'nochmal') { laeuft = true; zeigeKnopf(); geh(0); } else { stopp(); if (ueben) ueben(); } });
    };
    const play = () => {
      if (laeuft) { laeuft = false; stopp(); zeigeKnopf(); return; }
      laeuft = true; zeigeKnopf();
      if (nT()) LL.neuStimme.wecken(); /* Ton freischalten, solange der Finger auf dem Knopf ist (iPhone) */
      if (fertig) geh(0);
      else if (root.classList.contains('wartet')) spiele(); /* Mitmach-Szene: Aufgabe nochmal vorlesen */
      else { buehne.querySelectorAll('.tk').forEach(e => e.classList.remove('an')); spiele(); }
    };
    m.querySelector('.v-leiste').onclick = e => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'play') play();
      if (a === 'zur') geh(i - 1); if (a === 'vor') geh(i + 1);
      if (a === 'stimme') { if (laeuft) { laeuft = false; stopp(); zeigeKnopf(); } LA.stimmeDialog(L, () => { stimme = null; nPause = false; stimmeHolen(); angebotZeigen(); vorrechnen(); }); }
      if (a === 'tempo') { try { if (window.LL && LL.neuStimme) LL.neuStimme.verwerfen(); } catch (e) { /* egal */ } tempo = tempo === 1 ? 1.25 : tempo === 1.25 ? 1.5 : 1; b.textContent = String(tempo).replace('.', ',') + '×'; if (laeuft) spiele(); else vorrechnen(); }
      if (a === 'ut') { ut = !ut; b.classList.toggle('an', ut); b.setAttribute('aria-pressed', ut); if (!ut) utEl.classList.remove('an'); }
      if (a === 'voll') { const d = document; const el = buehne.closest('.vid'); try { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (el.requestFullscreen || el.webkitRequestFullscreen).call(el); } catch (x) { root.classList.toggle('gross'); } }
    };
    segs.forEach(b => b.onclick = () => geh(+b.dataset.s));
    m.querySelector('[data-skip]').onclick = e => { e.stopPropagation(); geh(i + 1, true); };
    buehne.onclick = e => { if (!e.target.closest('button,[data-sag]')) play(); };
    root.onkeydown = e => { if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return; if (e.key === ' ' || e.key === 'k') { e.preventDefault(); play(); } if (e.key === 'ArrowRight') geh(i + 1); if (e.key === 'ArrowLeft') geh(i - 1); };
    /* Unter dem Video: auf die bessere Stimme aufmerksam machen, statt sie im Dialog zu verstecken */
    const angebot = m.querySelector('.v-angebot');
    const angebotZeigen = () => {
      if (!angebot || !angebot.isConnected || angebot.dataset.laedt) return;
      const NS = window.LL && LL.neuStimme && LL.neuStimme.unterstuetzt() && LL.neuStimme.sprache(L) ? LL.neuStimme : null;
      const pr = (LL.d && LL.d.profil && LL.d.profil.stimmen) || {};
      if (kiT() || kiPause) { angebot.hidden = true; return; }
      if (LL.claudeStimmeFehltHier && LL.claudeStimmeFehltHier()) {
        angebot.innerHTML = '<p class="lz v-angebot-t"><b>Hier gibt es keine Claude-Stimme.</b> Claude bietet seine eigene Stimme in dieser Ansicht nicht an. Darum spricht das Video mit der Stimme deines Geräts. Mit Claude im Browser am Computer liest Claude die Videos mit natürlicher Stimme vor.</p>';
        angebot.hidden = false; return;
      }
      if (!NS || NS.da() || pr.neuFrage === 'nein') { angebot.hidden = true; return; }
      angebot.innerHTML = `<div class="lz"><b>Klingt die Stimme nach Computer?</b><p class="v-angebot-t">Lade einmal die natürliche Stimme. Sie klingt fast wie ein Mensch und läuft ohne KI auf deinem Gerät, danach auch offline. Etwa 115 MB, am besten im WLAN.</p>
        <div class="reihe"><button class="k pri" data-neu-laden>Natürliche Stimme laden</button><button class="k" data-neu-nein>Nein danke</button></div>
        <div class="ki-fortschritt" hidden><div class="ki-prozent">0 %</div><div class="ki-balken" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Natürliche Stimme wird geladen"><span style="width:0%"></span></div></div></div>`;
      angebot.hidden = false;
    };
    if (angebot) angebot.onclick = e => {
      const NS = LL.neuStimme;
      if (e.target.closest('[data-neu-nein]')) { LL.d.profil.stimmen = Object.assign({}, LL.d.profil.stimmen, {neuFrage: 'nein'}); LL.merke('profil'); angebot.hidden = true; return; }
      const ld = e.target.closest('[data-neu-laden]'); if (!ld || ld.disabled) return;
      NS.wecken(); /* Ton freischalten, solange der Finger auf dem Knopf ist (iPhone) */
      ld.disabled = true; ld.textContent = 'Wird geladen …'; angebot.dataset.laedt = '1'; const nein = angebot.querySelector('[data-neu-nein]'); if (nein) nein.hidden = true;
      const f = angebot.querySelector('.ki-fortschritt'); if (f) f.hidden = false;
      NS.laden(x => { if (!f || !f.isConnected) return; const pc = Math.round(x * 100); f.querySelector('.ki-prozent').textContent = pc + ' %'; f.querySelector('.ki-balken span').style.width = pc + '%'; f.querySelector('.ki-balken').setAttribute('aria-valuenow', pc); })
        .then(() => { NS.setzen(true); nPause = false; delete angebot.dataset.laedt; angebot.hidden = true; stimmeHolen(); vorrechnen(); LL.meldung(laeuft ? 'Die natürliche Stimme ist bereit. Die Szene beginnt mit ihr noch einmal.' : 'Die natürliche Stimme ist bereit. Tipp auf Abspielen.');
          if (laeuft && !root.classList.contains('wartet')) { stopp(); buehne.querySelectorAll('.tk').forEach(x => x.classList.remove('an')); spiele(); } })
        .catch(x => { console.warn(x); delete angebot.dataset.laedt; LL.meldung('Laden hat nicht geklappt. Prüf die Internetverbindung und versuch es noch einmal.'); if (ld.isConnected) { ld.disabled = false; ld.textContent = 'Nochmal versuchen'; if (f) f.hidden = true; if (nein) nein.hidden = false; } });
    };
    angebotZeigen(); LL.on('stimmen', angebotZeigen); vorrechnen();
    geh(0); root.focus({preventScroll: true});
    return {stopp};
  };

  /* ---------- Übersicht: Lernvideos je Thema ----------
     o: {holen(kid) → Drehbuch|null, machen(kid, mitKi) → Promise<Drehbuch|null>, kannKi() → bool} */
  LA.videoListe = (ctx, {kapitel, zurueck, ueben, o}) => {
    const zeig = () => {
      const kk = arr(kapitel); const ki = o.kannKi();
      ctx.schirm(`<h2>Lernvideos</h2><p class="leise">Kurze Erklärvideos zu deinen Themen: Die Glühbirne erklärt, du tippst mit. ${ki ? 'Claude schreibt das Drehbuch aus deinem Material.' : 'Ohne KI baut die App das Video aus deinen Stichpunkten.'}</p>
        <div class="vliste-v">${kk.map((k, n) => { const v = o.holen(k.id); const mit = v ? v.szenen.filter(x => MITMACHEN.has(x.typ)).length : 0; return `<div class="v-karte"><div class="v-vorschau g${n % 4 + 1}" aria-hidden="true">${LA.videoSymbol(k.titel, n)}</div><div class="v-info"><b><span translate="no">${esc(k.titel)}</span></b><small>${v ? `${v.szenen.length} Szenen · etwa ${Math.max(1, Math.round(LA.videoDauer(v) / 60))} Min.${mit ? ` · <span>${mit}× mitmachen</span>` : ''}${v.ki ? ' · von Claude' : ''}` : 'Noch kein Video'}</small>
          <div class="reihe">${v ? `<button class="k pri" data-play="${esc(k.id)}">${icon('film')} Ansehen</button>` : ''}${ki ? `<button class="k ${v ? '' : 'pri'}" data-ki="${esc(k.id)}">${v && v.ki ? 'Neu mit Claude' : 'Mit Claude erstellen'}</button>` : ''}${!v || !ki ? `<button class="k ${v || ki ? '' : 'pri'}" data-auto="${esc(k.id)}">${v ? 'Neu ohne KI' : 'Ohne KI erstellen'}</button>` : ''}</div></div></div>`; }).join('')}</div>`, {titel: 'Lernvideos', zurueck});
      const k = id => kk.find(x => String(x.id) === id);
      ctx.qa('[data-play]').forEach(b => b.onclick = () => LA.video(ctx, o.holen(b.dataset.play), {titel: k(b.dataset.play).titel, zurueck: zeig, ueben: () => ueben(k(b.dataset.play), zeig)}));
      const mach = async (id, mitKi, b) => { b.disabled = true; const t = b.textContent; b.textContent = mitKi ? 'Claude schreibt …' : 'Wird gebaut …'; try { const v = await o.machen(id, mitKi); if (v) LA.video(ctx, v, {titel: k(id).titel, zurueck: zeig, ueben: () => ueben(k(id), zeig)}); else { b.disabled = false; b.textContent = t; } } catch (e) { b.disabled = false; b.textContent = t; ctx.meldung(e.message || 'Das hat nicht geklappt.'); } };
      ctx.qa('[data-ki]').forEach(b => b.onclick = () => mach(b.dataset.ki, true, b));
      ctx.qa('[data-auto]').forEach(b => b.onclick = () => mach(b.dataset.auto, false, b));
    };
    zeig();
  };
}
