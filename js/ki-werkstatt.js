/* OpenLab – KI-Werkstatt (nur in der Claude-Fassung): Claude formt aus dem Material fertigen Lernstoff.
   Drei Durchgänge mit dem stärksten Modell: 1. auswerten (Themen, Erklärungen in drei Stufen, Begriffe, Checkliste),
   2. Aufgaben erstellen, 3. jede Aufgabe gegen das Material prüfen (berichtigen oder streichen).
   Dazu: Vokabeln aus Material, Lernvideo-Drehbücher (mit Claude oder ohne KI aus den Stichpunkten).
   Außerhalb von Claude zeigen die Knöpfe ehrlich, was die Claude-Fassung kann, und führen dorthin. */
'use strict';
{
  const LL = window.LL, {esc, neueId, mehrzahl, $$} = LL.u;
  const W = LL.werkstatt = {};
  const kurz = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const lang = (s, n) => String(s ?? '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
  const liste = (l, n, len) => (Array.isArray(l) ? l : []).map(x => kurz(x, len)).filter(Boolean).slice(0, n);
  const glatt = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

  /* ---------- Werbung für die Claude-Fassung (Web-App und APK) ---------- */
  const VORTEILE = [
    ['material', 'Material wird zu Lernstoff', 'Claude analysiert deine Fotos, PDFs und Folien wie eine Lehrkraft und macht daraus Lernziele, Erklärungen und Aufgaben.'],
    ['film', 'Lernvideos', 'Zu jedem Thema ein Erklärvideo mit natürlicher Claude-Stimme, Beispielen und Mitmach-Szenen.'],
    ['haken', 'Neue, geprüfte Aufgaben', 'Aufgaben zu jedem Lernziel, auch neue Fälle über dein Material hinaus. Jede wird noch einmal geprüft.'],
    ['gluehbirne', 'KI-Helfer und Bewertung', 'Fragen zum Stoff stellen. Jede freie Antwort bewertet Claude Punkt für Punkt, mit Musterlösung.']
  ];
  W.vorteileHtml = () => `<ul class="ki-vorteile">${VORTEILE.map(([i, t, b]) => `<li>${LL.icon(i)}<span><b>${t}</b><small>${b}</small></span></li>`).join('')}</ul>`;
  W.zuClaude = (was = '') => LL.dialog({titel: was || 'Mehr mit der Claude-Fassung', html: `<p>OpenLab gibt es auch als Claude-Fassung. Sie läuft in deinem eigenen Claude-Konto und kann zusätzlich:</p>${W.vorteileHtml()}
      <p class="leise klein">Ohne Schlüssel, ohne Kosten bei OpenLab. Was Claude erstellt, holst du über „Daten sichern“ zurück in die App (Dazunehmen) – dann geht es auch offline. Bitte keine Namen oder privaten Daten an die KI geben.</p>`,
    knoepfe: [{text: 'Später', wert: null}, ...(LL.CLAUDE_LINK ? [{text: 'In Claude öffnen', art: 'haupt', wert: 'claude'}] : [])]})
    .then(w => { if (w === 'claude') window.open(LL.CLAUDE_LINK, '_blank', 'noopener'); });
  /* Karte für Startseite und Material: nur außerhalb von Claude, einmal wegklickbar */
  W.hinweisKarte = ort => {
    if (LL.claude || !LL.CLAUDE_LINK) return '';
    const weg = (LL.d.profil.claudeHinweisWeg || {})[ort]; if (weg) return '';
    return `<section class="karte claude-karte" data-claude-karte="${ort}"><div class="claude-karte-kopf"><span class="claude-ic">${LL.icon('gluehbirne')}</span><div><b>${ort === 'material' ? 'Lass Claude aus deinem Material Lernstoff machen' : 'Mehr mit KI: OpenLab in Claude'}</b><small>Themen, Aufgaben und Lernvideos aus deinem Material – in deinem eigenen Claude-Konto.</small></div></div>
      <div class="kn-reihe"><button class="kn haupt" data-claude-mehr>Was geht da?</button><a class="kn" href="${esc(LL.CLAUDE_LINK)}" target="_blank" rel="noopener">In Claude öffnen</a><button class="kn-icon klein" data-claude-weg aria-label="Hinweis ausblenden">${LL.icon('zu')}</button></div></section>`;
  };
  document.addEventListener('click', e => {
    const k = e.target.closest('[data-claude-karte]'); if (!k) return;
    if (e.target.closest('[data-claude-mehr]')) W.zuClaude();
    if (e.target.closest('[data-claude-weg]')) { const p = LL.d.profil; p.claudeHinweisWeg = Object.assign({}, p.claudeHinweisWeg, {[k.dataset.claudeKarte]: Date.now()}); LL.merke('profil'); k.remove(); }
  });

  /* ---------- Material mit Seitenmarken [M1 S3] ---------- */
  const MAX = 110000;
  const material = ids => {
    const marken = {}; let text = '', gekuerzt = false, mi = 0;
    ids.map(id => LL.d.material.find(m => m.id === id)).filter(Boolean).forEach(m => {
      mi++; m.seiten.forEach(s => {
        if (s.leer || !s.text || !s.text.trim()) return; const k = `M${mi} S${s.nr}`; const st = `[${k}] (${m.name}, ${LL.materialLabel(s)})\n${s.text.trim()}\n\n`;
        if (text.length + st.length > MAX) { gekuerzt = true; return; } marken[k] = {m: m.id, s: s.nr}; text += st;
      });
    });
    return {text: text.trim(), marken, gekuerzt};
  };
  const quelle = (q, marken) => { const m = String(q || '').match(/M\d+\s*S\d+/i); if (!m) return null; return marken[m[0].toUpperCase().replace(/\s+/, ' ')] || null; };
  const zielgruppe = () => LL.schule() ? `ZIELGRUPPE: Schule${LL.d.profil.klasse ? ', Klasse ' + LL.d.profil.klasse : ''}. Kurze Sätze, du-Ansprache, Alltagsbeispiele, Fachbegriffe erklären.` : 'ZIELGRUPPE: Studium. Präzise Fachsprache, Definitionen, Formeln wo nötig, du-Ansprache.';
  const REGELN = `REGELN:
- Nutze nur, was im Material steht. Erfinde keine Fakten, Zahlen, Namen oder Beispiele, die dem Material widersprechen. Was fehlt, lässt du weg.
- Fachbegriffe in der Sprache des Materials, Erklärungen auf Deutsch (außer das Material ist ein Fremdsprachentext: dann Beispiele in der Fremdsprache).
- Übernimm keine Namen von Personen aus Mitschriften und keine privaten Daten.
- Fundstellen gibst du als Marke an, genau wie im Material: zum Beispiel "M1 S3".
- Antworte nur mit dem verlangten JSON, ohne Text davor oder danach.`;

  /* ---------- Durchgang 1: Auswerten ---------- */
  const promptAuswerten = (mt, p) => `Du bist eine erfahrene Lehrkraft und Fachdidaktikerin. Analysiere das Lernmaterial für die ${LL.ex.wort()} „${p.titel}“${p.bereich ? ` (${p.bereich})` : ''} so gründlich wie bei einer Sachanalyse für den eigenen Unterricht und gliedere es in 2 bis 8 sinnvolle Themen in sachlogischer Lernreihenfolge.
${zielgruppe()}
${REGELN}
- Didaktische Reduktion: Kern zuerst, Fachbegriffe erst einführen, dann benutzen. Erklärungen mit Beispiel und, wo es hilft, Gegenbeispiel.

"analyse" (einmal für das ganze Material):
- "fach": Fach oder Fachgebiet; "niveau": Stufe oder Niveau, das das Material zeigt; "art": Art des Materials (z. B. Skript, Arbeitsblatt, Tafelbild, Folien)
- "lesbarkeit": "gut" oder ein Satz, welche Stellen unleserlich oder abgeschnitten wirken (Texterkennung)
- "lernziele": 4 bis 10 operationalisierte Lernziele, die man mit diesem Material erreichen kann [{"text": "Ich kann … (mit Operator: nennen, beschreiben, erklären, anwenden, vergleichen, berechnen, beurteilen …)", "afb": 1|2|3, "thema": Nummer des Themas}]
  AFB 1 = Wiedergeben, AFB 2 = Anwenden/Erklären, AFB 3 = Beurteilen/Begründen/Übertragen. Mindestens ein Ziel in AFB 2 und, wenn das Material es hergibt, eines in AFB 3.
- "vorwissen": 1 bis 4 Dinge, die das Material voraussetzt
- "fehlvorstellungen": 2 bis 5 typische Fehlvorstellungen von Lernenden zu diesem Stoff (fachdidaktisch bekannt), je ein Satz „Viele denken …, dabei …“
- "luecken": 0 bis 4 Dinge, die für eine ${LL.ex.wort()} zu diesem Stoff vermutlich wichtig sind, im Material aber fehlen oder unklar sind. NUR benennen, nicht erklären.

Je Thema:
- "titel": kurz und klar (höchstens 8 Wörter)
- "kern": 3 bis 8 Kernaussagen, je ein vollständiger Satz, gern „Begriff: Erklärung“
- "kurz": das Wichtigste in 2 Sätzen
- "einfach": einfache Erklärung in 4 bis 7 Sätzen, mit einem Alltagsbeispiel oder Vergleich
- "ausfuehrlich": vollständige Erklärung in Markdown (Absätze, Listen, **fett** für Fachbegriffe), 150 bis 400 Wörter
- "begriffe": wichtige Fachbegriffe [{"wort": "...", "bedeutung": "..."}]
- "fehler": 1 bis 3 typische Fehler oder Missverständnisse
- "schritte": 3 bis 5 Schritte für eine animierte Erklärung [{"t": "Überschrift", "x": "1 bis 2 Sätze", "bild": eines von "idee","pfeil","kreis","stufen","waage","kette","person","gruppe","buch","haus","frage","zeit","welt","text"}]
- "checkliste": 2 bis 5 Sätze „Ich kann …“
- "quellen": Marken der Seiten, auf denen das Thema steht

Format: {"analyse":{"fach":"","niveau":"","art":"","lesbarkeit":"gut","lernziele":[{"text":"","afb":1,"thema":0}],"vorwissen":[],"fehlvorstellungen":[],"luecken":[]},"themen":[{"titel":"","kern":[],"kurz":"","einfach":"","ausfuehrlich":"","begriffe":[],"fehler":[],"schritte":[],"checkliste":[],"quellen":[]}]}

MATERIAL-ANFANG
${mt.text}
MATERIAL-ENDE`;

  /* ---------- Durchgang 2: Aufgaben ---------- */
  const themenKurz = th => th.map((t, i) => `${i}: ${t.titel}\n  ${t.kern.join('\n  ')}${t.fehler.length ? '\n  Typische Fehler: ' + t.fehler.join(' | ') : ''}`).join('\n');
  /* teil: 'a' = geschlossene Typen, 'b' = offen und fehler (zwei Teile laufen gleichzeitig, das spart Zeit) */
  const TEIL = {a: {typen: ['mc', 'reihenfolge', 'sortieren', 'karte'], text: 'Dieser Teil enthält NUR die Typen mc, reihenfolge, sortieren und karte. Die Typen offen und fehler erstellt jemand anderes.'},
    b: {typen: ['offen', 'fehler'], text: 'Dieser Teil enthält NUR die Typen offen und fehler (etwa zwei Drittel offen). Die übrigen Typen erstellt jemand anderes.'}};
  const promptAufgaben = (mt, th, n, an, neu = true, teil) => `Du bist eine erfahrene Lehrkraft und erstellst Übungsaufgaben zur Vorbereitung auf eine ${LL.ex.wort()}. Erstelle genau ${n} abwechslungsreiche, kognitiv aktivierende Aufgaben zu den Themen und Lernzielen unten – so gut, wie sie eine sehr gute Fachlehrkraft für eine echte ${LL.ex.wort()} stellen würde.${teil ? '\n' + TEIL[teil].text : ''}
${zielgruppe()}
${REGELN}${neu ? `
- Ausnahme für NEUE Aufgaben (siehe unten): Dort darfst du neue Beispiele, Fälle, Kontexte und Zahlen erfinden. Sie müssen fachlich korrekt und realistisch sein und dürfen dem Material nicht widersprechen.` : ''}

QUALITÄT:
- Jede Aufgabe verlangt eine echte Denkleistung. Keine Fragen, die man durch bloßes Wiederfinden eines Satzes im Material beantwortet, außer bei AFB 1.
- Aufgabenstamm präzise und eindeutig, mit genau einem Operator. Alles Nötige steht in der Aufgabe (bei Fällen: kurze, lebendige Situation in 1 bis 3 Sätzen).
- Keine Aufgabe doppelt, keine zwei Aufgaben fragen dasselbe auf dieselbe Weise.
- Steigernd: einfache Einstiegsaufgaben zuerst, anspruchsvolle am Ende.
${neu ? `
NEUE AUFGABEN (Transfer):
- Etwa ein Drittel der Aufgaben (mindestens ${teil ? 1 : 2}) sind NEU: Sie kommen so nicht im Material vor und übertragen das Gelernte auf Unbekanntes – ein neues Beispiel oder Gegenbeispiel, ein Alltags- oder Berufskontext, ein Fall, neue Zahlen oder Daten, ein Fehler in der Lösung einer anderen Person finden, eine Vorhersage („Was passiert, wenn …?“), ein Vergleich mit einem neuen Fall.
- Das Fachwissen, das man zum Lösen braucht, steht im Material. Neu ist die Situation, nicht der Stoff.
- Markiere sie mit "neu": true. "quelle" ist dann die Stelle des nötigen Wissens.
- Die übrigen Aufgaben bleiben eng am Material.
` : ''}
Verteilung: JEDES Lernziel mit mindestens einer Aufgabe; alle Themen abdecken; Anforderungsbereiche gemischt: etwa 40 % Wiedergeben (afb 1), 40 % Anwenden (afb 2), 20 % Beurteilen/Begründen (afb 3).
Operatoren passend zum AFB: afb 1 nenne, beschreibe, gib wieder · afb 2 erkläre, wende an, vergleiche, ordne zu, berechne · afb 3 beurteile, begründe, bewerte, nimm Stellung, entwickle.
Greife die typischen Fehlvorstellungen gezielt auf (als Ablenker, als falsche Aussage zum Prüfen oder als Begründungsaufgabe).
Typen (gemischt, jeder mindestens einmal wenn sinnvoll${teil ? ', nur die erlaubten' : ''}):
- "mc": {"frage","optionen":[{"t","richtig":true|false,"warum"}]} – 4 Optionen, 1 oder 2 richtig; falsche Optionen aus echten Fehlvorstellungen, ähnlich lang und gleich plausibel, nie „Alle genannten“; bei jeder FALSCHEN Option "warum": ein Satz, warum sie nicht stimmt
- "reihenfolge": {"frage","schritte":[...]} – 3 bis 6 Schritte in RICHTIGER Reihenfolge
- "sortieren": {"frage","gruppen":[{"name","begriffe":[...]}]} – 2 bis 3 Gruppen, je 2 bis 4 Begriffe
- "fehler": {"aussage","stimmt":true|false,"korrektur"} – Aussage prüfen; bei falsch die richtige Aussage
- "offen": {"frage","stichpunkte":[...],"loesung"} – mit Operator; "stichpunkte" = Erwartungshorizont mit 2 bis 5 einzeln prüfbaren Kriterien; "loesung" = kurze Musterlösung in ganzen Sätzen (2 bis 6 Sätze)
- "karte": {"vorne","hinten"} – Begriff oder Frage vorne, knappe Antwort hinten
Jede Aufgabe zusätzlich: "thema" (Nummer aus der Liste), "ziel" (Nummer des Lernziels), "afb" (1, 2 oder 3),${neu ? ' "neu" (true bei neuen Transferaufgaben, sonst false),' : ''} "erklaerung" (1 bis 3 Sätze, warum die Lösung stimmt), "tipps" (1 bis 2 gestufte Tipps: erst ein Denkanstoß, dann deutlicher, nie die Lösung), "quelle" (Marke).

Format: {"aufgaben":[{"typ":"mc","thema":0,"ziel":0,"afb":1,"neu":false,"frage":"","optionen":[{"t":"","richtig":false,"warum":""}],"erklaerung":"","tipps":[""],"quelle":"M1 S2"}]}

THEMEN
${themenKurz(th)}
${an && an.lernziele.length ? `
LERNZIELE
${an.lernziele.map((z, i) => `${i}: ${z.text} (afb ${z.afb}, Thema ${z.thema})`).join('\n')}
` : ''}${an && an.fehlvorstellungen.length ? `
TYPISCHE FEHLVORSTELLUNGEN
${an.fehlvorstellungen.join('\n')}
` : ''}
MATERIAL-ANFANG
${mt.text}
MATERIAL-ENDE`;

  /* ---------- Durchgang 3: Prüfen ---------- */
  const aufgabeText = (a, i) => `#${i} ${JSON.stringify(a)}`;
  const promptPruefen = (mt, auf, ab = 0) => `Du bist eine sorgfältige Fachlektorin und Fachdidaktikerin. Prüfe jede Aufgabe unten streng mit diesem Raster:
1. Fachlich richtig: Stimmt die angegebene Lösung, stimmen Erklärung, Tipps und "warum"-Sätze?
2. Belegt: Steht es im Material (Fundstelle passt)? Bei Aufgaben mit "neu": true: Steht das nötige Fachwissen im Material, und ist die neue Situation fachlich korrekt, realistisch und eindeutig lösbar? Neue Kontexte allein sind kein Grund zum Streichen.
3. Eindeutig: bei Multiple Choice genau die markierten Optionen richtig; bei Reihenfolge nur diese Reihenfolge; bei Sortieren jeder Begriff eindeutig in seiner Gruppe; bei offenen Aufgaben prüfbare Kriterien.
4. Operator passt zum Anforderungsbereich (afb).
5. Sprache passt zur Zielgruppe (${LL.schule() ? 'Schule' : 'Studium'}); Ablenker plausibel, nicht offensichtlich falsch; Tipps verraten die Lösung nicht.
Urteil je Aufgabe: "ok", "berichtigt" (dann die vollständige berichtigte Aufgabe im selben Format mit allen Feldern unter "aufgabe") oder "streichen" (nicht belegt, mehrdeutig oder falsch und nicht zu retten). "grund": höchstens 12 Wörter.
${REGELN}

Format: {"pruefung":[{"nr":0,"urteil":"ok","grund":""}]}

AUFGABEN
${auf.map((a, i) => aufgabeText(a, i + ab)).join('\n')}

MATERIAL-ANFANG
${mt.text}
MATERIAL-ENDE`;

  /* ---------- Antworten in OpenLab-Daten umwandeln (alles prüfen) ---------- */
  const FORMEN = ['idee', 'pfeil', 'kreis', 'stufen', 'waage', 'kette', 'person', 'gruppe', 'buch', 'haus', 'frage', 'zeit', 'welt', 'text'];
  const themaAus = (x, marken) => {
    if (!x || typeof x !== 'object' || !kurz(x.titel, 120)) return null;
    return {titel: kurz(x.titel, 120), kern: liste(x.kern, 10, 300), kurz: lang(x.kurz, 500), einfach: lang(x.einfach, 1500), ausfuehrlich: lang(x.ausfuehrlich, 6000),
      begriffe: (Array.isArray(x.begriffe) ? x.begriffe : []).map(b => b && kurz(b.wort, 80) && kurz(b.bedeutung, 300) ? {wort: kurz(b.wort, 80), bedeutung: kurz(b.bedeutung, 300)} : null).filter(Boolean).slice(0, 15),
      fehler: liste(x.fehler, 4, 240), checkliste: liste(x.checkliste, 6, 160),
      schritte: (Array.isArray(x.schritte) ? x.schritte : []).map(s => s && kurz(s.t, 90) ? {t: kurz(s.t, 90), x: lang(s.x, 300), bild: FORMEN.includes(s.bild) ? s.bild : ''} : null).filter(Boolean).slice(0, 6),
      quellen: liste(x.quellen, 12, 20).map(q => quelle(q, marken)).filter(Boolean)};
  };
  const analyseAus = (x, nThemen) => {
    if (!x || typeof x !== 'object') return null;
    const lernziele = (Array.isArray(x.lernziele) ? x.lernziele : []).map(z => z && kurz(z.text, 220) ? {text: kurz(z.text, 220), afb: [1, 2, 3].includes(Number(z.afb)) ? Number(z.afb) : 1, thema: Number.isInteger(Number(z.thema)) && Number(z.thema) >= 0 && Number(z.thema) < nThemen ? Number(z.thema) : 0} : null).filter(Boolean).slice(0, 12);
    const les = kurz(x.lesbarkeit, 240);
    return {fach: kurz(x.fach, 80), niveau: kurz(x.niveau, 80), art: kurz(x.art, 80), lesbarkeit: /^gut\.?$/i.test(les) ? '' : les, lernziele,
      vorwissen: liste(x.vorwissen, 5, 200), fehlvorstellungen: liste(x.fehlvorstellungen, 6, 280), luecken: liste(x.luecken, 5, 220)};
  };
  const aufgabeAus = (x, themen, marken) => {
    if (!x || typeof x !== 'object') return null;
    const t = themen[Number.isInteger(x.thema) ? x.thema : 0] || themen[0]; if (!t) return null;
    const a = {id: neueId(), thema: t.id, typ: x.typ, ki: true, afb: [1, 2, 3].includes(x.afb) ? x.afb : undefined, erklaerung: lang(x.erklaerung, 600)};
    const q = quelle(x.quelle, marken); if (q) a.quelle = q;
    const tipps = liste(x.tipps, 2, 300); if (tipps.length) a.tipps = tipps;
    if (Number.isInteger(x.ziel) && x.ziel >= 0) a.zielNr = x.ziel;
    if (x.neu === true) a.neu = true;
    if (x.typ === 'mc') Object.assign(a, {frage: lang(x.frage, 600), optionen: (Array.isArray(x.optionen) ? x.optionen : []).map(o => o && kurz(o.t, 300) ? Object.assign({t: kurz(o.t, 300), richtig: o.richtig === true}, o.richtig !== true && kurz(o.warum, 300) ? {warum: kurz(o.warum, 300)} : {}) : null).filter(Boolean).slice(0, 6)});
    else if (x.typ === 'reihenfolge') Object.assign(a, {frage: lang(x.frage, 600), schritte: liste(x.schritte, 8, 300)});
    else if (x.typ === 'sortieren') Object.assign(a, {frage: lang(x.frage, 600), gruppen: (Array.isArray(x.gruppen) ? x.gruppen : []).map(g => g && kurz(g.name, 80) ? {name: kurz(g.name, 80), begriffe: liste(g.begriffe, 6, 120)} : null).filter(Boolean).slice(0, 4)});
    else if (x.typ === 'fehler') Object.assign(a, {aussage: lang(x.aussage, 600), stimmt: x.stimmt === true, korrektur: lang(x.korrektur, 600)});
    else if (x.typ === 'offen') Object.assign(a, {frage: lang(x.frage, 800), stichpunkte: liste(x.stichpunkte, 6, 300)}, lang(x.loesung, 1500) ? {loesung: lang(x.loesung, 1500)} : {});
    else if (x.typ === 'karte') Object.assign(a, {vorne: {text: lang(x.vorne, 400)}, hinten: {text: lang(x.hinten, 800)}});
    else return null;
    if (a.typ === 'mc' && a.optionen.filter(o => o.richtig).length === a.optionen.length) return null;
    return LL.ex.brauchbar(a) ? a : null;
  };

  /* ---------- Werkstatt für eine Arbeit ---------- */
  W.pruefung = async p => {
    if (!LL.claude) { W.zuClaude('KI-Werkstatt'); return; }
    const mats = LL.d.material.filter(m => m.seiten.some(s => s.text && s.text.trim()));
    if (!mats.length) { const w = await LL.dialog({titel: 'Erst Material hochladen', text: 'Claude braucht dein Material: Fotos, PDFs, Folien oder Mitschriften. Lade es unter „Material“ hoch und komm dann zurück.', knoepfe: [{text: 'Später', wert: null}, {text: 'Zum Material', art: 'haupt', wert: 1}]}); if (w) LL.gehe('material'); return; }
    const vor = new Set(p.material.length ? p.material : mats.map(m => m.id));
    const wahl = await LL.dialog({titel: 'KI-Werkstatt', html: `<p class="leise">Claude liest dein Material und formt daraus Lernstoff für „${esc(p.titel)}“. Bestehende Inhalte bleiben, Neues kommt dazu.</p>
      <h3 class="klein-titel">Material</h3><div class="haken-liste lang">${mats.slice().reverse().map(m => `<label class="haken-zeile"><input type="checkbox" data-wm="${m.id}" ${vor.has(m.id) ? 'checked' : ''}><span>${esc(m.name)} <small class="leise">${mehrzahl(m.seiten.filter(s => s.text).length, 'Seite', 'Seiten')}</small></span></label>`).join('')}</div>
      <h3 class="klein-titel">Was soll entstehen?</h3>
      <label class="haken-zeile"><input type="checkbox" data-ww="themen" checked><span>Themen mit Erklärungen, Begriffen und Checkliste</span></label>
      <label class="haken-zeile"><input type="checkbox" data-ww="aufgaben" checked><span>Aufgaben, von Claude gegen das Material geprüft</span></label>
      <label class="haken-zeile"><input type="checkbox" data-ww="neu" checked><span>Auch neue Aufgaben, die über das Material hinausgehen (neue Beispiele, Fälle, Alltag)</span></label>
      <label class="feld"><span>Anzahl Aufgaben</span><select data-wn><option>12</option><option selected>20</option><option>30</option></select></label>
      <p class="leise klein">Drei Durchgänge mit dem stärksten Modell. Das dauert ein paar Minuten und zählt zu deinem Claude-Kontingent.</p>`,
    knoepfe: [{text: 'Abbrechen', wert: null}, {text: 'Los geht’s', art: 'haupt', wert: d => ({ids: $$('[data-wm]', d).filter(c => c.checked).map(c => c.dataset.wm), themen: d.querySelector('[data-ww="themen"]').checked, aufgaben: d.querySelector('[data-ww="aufgaben"]').checked, neu: d.querySelector('[data-ww="neu"]').checked, n: +d.querySelector('[data-wn]').value})}]});
    if (!wahl) return; if (!wahl.ids.length) { LL.meldung('Wähle mindestens eine Datei aus.'); return; } if (!wahl.themen && !wahl.aufgaben) return;
    const mt = material(wahl.ids); if (!mt.text) { LL.meldung('In diesen Dateien steht kein lesbarer Text.'); return; }
    if (mt.gekuerzt) LL.meldung('Das Material ist sehr lang. Claude bekommt nur den ersten Teil – wähl für den Rest später die übrigen Dateien.', 'warn');
    let themenRoh = null, analyse = null;
    const erg = await LL.ki.jsonSchritte('Claude formt dein Material', [
      {titel: 'Material analysieren', gewicht: 4, erwartet: 9000 + Math.min(6000, mt.text.length / 6), prompt: promptAuswerten(mt, p), fertig: v => { themenRoh = (v && Array.isArray(v.themen) ? v.themen : []).map(x => themaAus(x, mt.marken)).filter(Boolean); analyse = analyseAus(v && v.analyse, themenRoh.length); return mehrzahl(themenRoh.length, 'Thema', 'Themen') + (analyse && analyse.lernziele.length ? ' · ' + mehrzahl(analyse.lernziele.length, 'Lernziel', 'Lernziele') : ''); }},
      {titel: 'Aufgaben erstellen', parallel: true, gewicht: 3, erwartet: () => wahl.n * 520 / 2,
        prompt: () => { if (!wahl.aufgaben || !themenRoh.length) return null; const na = Math.ceil(wahl.n * .55); return [promptAufgaben(mt, themenRoh, na, analyse, wahl.neu, 'a'), promptAufgaben(mt, themenRoh, wahl.n - na, analyse, wahl.neu, 'b')]; },
        verbinde: t => ({aufgaben: t.flatMap((x, j) => (Array.isArray(x && x.aufgaben) ? x.aufgaben : []).filter(a => a && TEIL[j ? 'b' : 'a'].typen.includes(a.typ)))}),
        fertig: v => mehrzahl(Array.isArray(v && v.aufgaben) ? v.aufgaben.length : 0, 'Aufgabe', 'Aufgaben')},
      {titel: 'Aufgaben prüfen', parallel: true, gewicht: 2, erwartet: e => (e[1] && e[1].aufgaben ? e[1].aufgaben.length : 10) * 160 / 2,
        prompt: e => { const l = e[1] && Array.isArray(e[1].aufgaben) ? e[1].aufgaben : []; if (!l.length) return null; const h = Math.ceil(l.length / 2); return l.length < 6 ? promptPruefen(mt, l) : [promptPruefen(mt, l.slice(0, h)), promptPruefen(mt, l.slice(h), h)]; },
        verbinde: t => ({pruefung: t.flatMap(x => Array.isArray(x && x.pruefung) ? x.pruefung : [])}),
        fertig: v => { const l = Array.isArray(v && v.pruefung) ? v.pruefung : []; return `${l.filter(x => x.urteil === 'ok').length} ok, ${l.filter(x => x.urteil === 'berichtigt').length} berichtigt, ${l.filter(x => x.urteil === 'streichen').length} gestrichen`; }}
    ]);
    if (!erg) return;
    if (!themenRoh || !themenRoh.length) { LL.dialog({titel: 'Keine Themen gefunden', text: 'Claude konnte in diesem Material keine Themen erkennen. Prüf, ob der Text lesbar ist (Material öffnen), und versuch es noch einmal.'}); return; }
    /* Themen zusammenführen: gleicher Titel = ergänzen, sonst neu */
    const neuThemen = themenRoh.map(x => { const alt = p.themen.find(t => glatt(t.titel) === glatt(x.titel)); return {alt, x, id: alt ? alt.id : neueId()}; });
    const zielThemen = neuThemen.map(n => ({id: n.id}));
    /* Aufgaben: Rohliste, Prüfurteile anwenden */
    const roh = erg[1] && Array.isArray(erg[1].aufgaben) ? erg[1].aufgaben : [];
    const urteile = erg[2] && Array.isArray(erg[2].pruefung) ? erg[2].pruefung : [];
    const zaehl = {ok: 0, berichtigt: 0, gestrichen: 0, ungeprueft: 0, unbrauchbar: 0};
    const aufgaben = roh.map((x, i) => {
      const u = urteile.find(y => y && y.nr === i);
      if (u && u.urteil === 'streichen') { zaehl.gestrichen++; return null; }
      const quelleX = u && u.urteil === 'berichtigt' && u.aufgabe && typeof u.aufgabe === 'object' ? Object.assign({}, x, u.aufgabe) : x;
      const a = aufgabeAus(quelleX, zielThemen, mt.marken); if (!a) { zaehl.unbrauchbar++; return null; }
      if (!u) zaehl.ungeprueft++; else if (u.urteil === 'berichtigt') { zaehl.berichtigt++; a.berichtigt = true; } else zaehl.ok++;
      a.geprueft = !!u; return a;
    }).filter(Boolean);
    const zl = analyse ? analyse.lernziele : []; const geuebt = new Set(aufgaben.map(a => a.zielNr).filter(n => Number.isInteger(n) && n < zl.length)); const ohne = zl.filter((z, i) => !geuebt.has(i));
    const TN = LL.ex.TYPEN; const proTyp = Object.keys(TN).map(k => [TN[k].name, aufgaben.filter(a => a.typ === k).length]).filter(x => x[1]);
    const anHtml = analyse ? `<h3 class="klein-titel">Materialanalyse</h3><p class="klein">${[analyse.fach, analyse.niveau, analyse.art].filter(Boolean).map(x => `<span translate="no">${esc(x)}</span>`).join(' · ')}</p>
      ${zl.length ? `<p class="klein">${mehrzahl(zl.length, 'Lernziel', 'Lernziele')}${aufgaben.length ? ` · <b>${zl.length - ohne.length} von ${zl.length}</b> mit Aufgaben geübt` : ''}</p>` : ''}
      ${analyse.lesbarkeit ? `<p class="klein schlecht">Schwer lesbar: <span translate="no">${esc(analyse.lesbarkeit)}</span></p>` : ''}
      ${analyse.luecken.length ? `<p class="klein"><b>Fehlt im Material:</b></p><ul class="vorschau-liste klein">${analyse.luecken.map(x => `<li translate="no">${esc(x)}</li>`).join('')}</ul>` : ''}` : '';
    const ok = await LL.dialog({titel: 'Das hat Claude gemacht', html: `${anHtml}<h3 class="klein-titel">${mehrzahl(neuThemen.length, 'Thema', 'Themen')}</h3><ul class="vorschau-liste">${neuThemen.map(n => `<li><b translate="no">${esc(n.x.titel)}</b> <small class="leise">${n.alt ? 'ergänzt' : 'neu'} · ${mehrzahl(n.x.kern.length, 'Kernaussage', 'Kernaussagen')}${n.x.schritte.length ? ' · Erklärsequenz' : ''}</small></li>`).join('')}</ul>
      ${roh.length ? `<h3 class="klein-titel">${mehrzahl(aufgaben.length, 'Aufgabe', 'Aufgaben')}</h3><p class="leise klein">${proTyp.map(([n, k]) => `${k} × ${esc(n)}`).join(' · ')}${aufgaben.some(a => a.neu) ? ` · davon ${aufgaben.filter(a => a.neu).length} neue Transferaufgaben` : ''}</p>
      <div class="ki-pruef"><span class="gut">${zaehl.ok} geprüft und richtig</span><span class="mittel">${zaehl.berichtigt} berichtigt</span><span class="schlecht">${zaehl.gestrichen + zaehl.unbrauchbar} gestrichen</span>${zaehl.ungeprueft ? `<span>${zaehl.ungeprueft} ungeprüft</span>` : ''}</div>` : ''}
      <p class="leise klein">Claude kann Fehler machen. Vergleich im Zweifel mit deinem Material – die Fundstelle steht bei jeder Aufgabe.</p>
      <p class="leise klein">Tipp: Über Mehr → Daten sichern nimmst du alles mit in die OpenLab-App.</p>`,
    knoepfe: [{text: 'Verwerfen', wert: false}, {text: 'Übernehmen', art: 'haupt', wert: true}]});
    if (!ok) return;
    neuThemen.forEach(({alt, x, id}) => {
      const t = alt || {id, titel: x.titel, stichpunkte: [], checkliste: [], quellen: []};
      if (!t.stichpunkte.length) t.stichpunkte = x.kern.slice();
      t.erklaerung = {kurz: x.kurz, einfach: x.einfach, ausfuehrlich: x.ausfuehrlich}; t.begriffe = x.begriffe; t.fehler = x.fehler; if (x.schritte.length >= 2) t.schritte = x.schritte;
      const da = new Set((t.checkliste || []).map(c => glatt(c.text || c.t || c))); x.checkliste.forEach(c => { if (!da.has(glatt(c))) t.checkliste.push({id: neueId(), text: c, erledigt: false}); });
      const qs = new Set((t.quellen || []).map(q => q.m + ':' + q.s)); x.quellen.forEach(q => { if (!qs.has(q.m + ':' + q.s)) { qs.add(q.m + ':' + q.s); t.quellen.push(q); } });
      if (!alt) p.themen.push(t);
    });
    if (analyse) {
      zl.forEach(z => { const n = neuThemen[z.thema]; if (!n) return; const t = p.themen.find(x => x.id === n.id); if (!t) return; if (!(t.checkliste || []).some(c => glatt(c.text || c.t || c) === glatt(z.text))) (t.checkliste = t.checkliste || []).push({id: neueId(), text: z.text, erledigt: false}); });
      p.analyse = Object.assign({}, analyse, {lernziele: zl.map((z, i) => ({text: z.text, afb: z.afb, thema: (neuThemen[z.thema] || {}).id, geuebt: geuebt.has(i)})), datum: Date.now()});
    }
    aufgaben.forEach(a => { delete a.zielNr; });
    p.themen = p.themen.filter(t => t.titel.trim() || p.aufgaben.some(a => a.thema === t.id) || t.erklaerung);
    wahl.ids.forEach(id => { if (!p.material.includes(id)) p.material.push(id); });
    p.aufgaben.push(...aufgaben); LL.merke('pruefungen');
    LL.meldung(`${mehrzahl(neuThemen.length, 'Thema', 'Themen')} und ${mehrzahl(aufgaben.length, 'Aufgabe', 'Aufgaben')} übernommen.`, 'gut');
    LL.gehe('pruefung/' + p.id, true);
  };

  /* ---------- Vokabeln aus Material ---------- */
  W.vokabeln = async () => {
    if (!LL.claude) { W.zuClaude('Vokabeln aus Material'); return; }
    const mats = LL.d.material.filter(m => m.seiten.some(s => s.text && s.text.trim())); if (!mats.length) { LL.meldung('Lade zuerst Material hoch.'); return; }
    const ids = await LL.dialog({titel: 'Vokabeln aus Material', html: `<p class="leise">Claude sucht die wichtigen Wörter mit Bedeutung und Beispielsatz heraus und legt ein Set an.</p><div class="haken-liste lang">${mats.slice().reverse().map((m, i) => `<label class="haken-zeile"><input type="checkbox" data-vm="${m.id}" ${i === 0 ? 'checked' : ''}><span>${esc(m.name)}</span></label>`).join('')}</div>`,
      knoepfe: [{text: 'Abbrechen', wert: null}, {text: 'Los geht’s', art: 'haupt', wert: d => $$('[data-vm]', d).filter(c => c.checked).map(c => c.dataset.vm)}]});
    if (!ids || !ids.length) return;
    const mt = material(ids); if (!mt.text) { LL.meldung('In diesen Dateien steht kein lesbarer Text.'); return; }
    const codes = Object.keys(LL.SPRACHEN).filter(k => k !== 'xx').join(', ');
    const erg = await LL.ki.jsonSchritte('Claude sucht Vokabeln', [{titel: 'Vokabeln heraussuchen', erwartet: 5000, prompt: `Du bist Fremdsprachenlehrkraft. Suche aus dem Material die wichtigen Vokabeln und Wendungen heraus (höchstens 60), so wie sie in einem Vokabelheft stehen würden.
${zielgruppe()}
${REGELN}
- "a": das Wort in der Fremdsprache, mit Artikel bei Nomen (z. B. „la maison“, „the house“), Verben im Infinitiv
- "b": die deutsche Bedeutung, knapp; wenn nötig mit kurzem Hinweis in Klammern (z. B. „(falscher Freund)“, „(unregelmäßig)“, „(+ Dativ)“)
- Reihenfolge: die wichtigsten und häufigsten Wörter zuerst; keine Eigennamen, keine Wörter, die gleich wie im Deutschen sind
- "satz": ein kurzer Beispielsatz in der Fremdsprache, möglichst aus dem Material
- "sprache": Sprachcode der Fremdsprache, einer von: ${codes}
- "titel": kurzer Titel für das Set
Wenn das Material keine Fremdsprache enthält: Fachbegriffe mit Erklärung, dann "sprache": "de".

Format: {"titel":"","sprache":"fr","vokabeln":[{"a":"","b":"","satz":""}]}

MATERIAL-ANFANG
${mt.text}
MATERIAL-ENDE`, fertig: v => mehrzahl(Array.isArray(v && v.vokabeln) ? v.vokabeln.length : 0, 'Vokabel', 'Vokabeln')}]);
    if (!erg || !erg[0]) return;
    const v = erg[0]; const sp = LL.SPRACHEN[v.sprache] ? v.sprache : 'xx';
    const gesehen = new Set(); const karten = (Array.isArray(v.vokabeln) ? v.vokabeln : []).map(x => x && kurz(x.a, 200) && kurz(x.b, 400) ? {id: neueId(), a: kurz(x.a, 200), b: kurz(x.b, 400), satz: kurz(x.satz, 300)} : null).filter(k => k && !gesehen.has(glatt(k.a)) && gesehen.add(glatt(k.a)));
    if (karten.length < 2) { LL.dialog({titel: 'Keine Vokabeln gefunden', text: 'Claude hat in diesem Material keine Vokabeln gefunden.'}); return; }
    const set = {id: neueId(), titel: kurz(v.titel, 80) || 'Vokabeln aus Material', sprache: sp, sprache2: 'de', karten, erstellt: Date.now()};
    const ok = await LL.dialog({titel: 'Set anlegen?', html: `<p><b translate="no">${esc(set.titel)}</b><br><span class="leise">${esc(LL.setSprachen(set))} · ${mehrzahl(karten.length, 'Karte', 'Karten')}</span></p><ul class="vorschau-liste">${karten.slice(0, 8).map(k => `<li translate="no"><b translate="no">${esc(k.a)}</b> – ${esc(k.b)}</li>`).join('')}${karten.length > 8 ? '<li class="leise">…</li>' : ''}</ul>`, knoepfe: [{text: 'Verwerfen', wert: false}, {text: 'Set anlegen', art: 'haupt', wert: true}]});
    if (!ok) return; LL.d.sets.push(set); LL.merke('sets'); LL.meldung('Set angelegt.', 'gut'); LL.gehe('set/' + set.id);
  };

  /* ---------- Material-Seite: Einstieg ---------- */
  W.materialKnopf = () => `<section class="karte werkstatt-karte"><div class="claude-karte-kopf"><span class="claude-ic">${LL.icon('gluehbirne')}</span><div><b>Mit Claude Lernstoff daraus machen</b><small>${LL.claude ? 'Themen, Erklärungen, geprüfte Aufgaben oder Vokabeln aus deinem Material.' : 'In der Claude-Fassung macht Claude aus deinem Material Themen, Aufgaben und Lernvideos.'}</small></div></div>
    <div class="kn-reihe"><button class="kn haupt" data-werk="arbeit">${LL.icon('pruefung')} ${LL.t('Für eine Arbeit', 'Für eine Prüfung')}</button><button class="kn" data-werk="vokabeln">${LL.icon('karte')} Vokabeln</button></div></section>`;
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-werk]'); if (!b) return;
    if (!LL.claude) { W.zuClaude('KI-Werkstatt'); return; }
    if (b.dataset.werk === 'vokabeln') { W.vokabeln(); return; }
    const l = LL.ex.liste().filter(p => !p.beispiel);
    const w = await LL.dialog({titel: LL.t('Für welche Arbeit?', 'Für welche Prüfung?'), html: `<div class="lw-menue">${l.map(p => `<button class="kn breit" data-wert="${p.id}" translate="no">${esc(p.titel)}</button>`).join('')}<button class="kn breit haupt" data-wert="neu">${LL.icon('plus')} ${LL.t('Neue Arbeit', 'Neue Prüfung')}</button></div>`, knoepfe: [{text: 'Abbrechen', wert: null}]});
    if (!w) return;
    let p = LL.ex.von(w);
    if (w === 'neu') {
      const titel = await LL.dialog({titel: LL.t('Neue Arbeit', 'Neue Prüfung'), html: `<label class="feld"><span>Name</span><input data-nt maxlength="80" placeholder="${LL.t('z. B. Bio-Arbeit: Die Zelle', 'z. B. Statistik I – Klausur')}"></label>`, knoepfe: [{text: 'Abbrechen', wert: null}, {text: 'Weiter', art: 'haupt', wert: d => d.querySelector('[data-nt]').value.trim() || 'Neue ' + LL.ex.wort()}]});
      if (!titel) return;
      p = {id: neueId(), titel, bereich: '', datum: '', material: [], themen: [], aufgaben: [], erstellt: Date.now()}; LL.ex.liste().push(p); LL.merke('pruefungen');
    }
    if (p) W.pruefung(p);
  });

  /* ---------- Lernvideos ---------- */
  /* Ohne KI: Drehbuch aus Titel, Erklärung, Stichpunkten, Schritten und einer Aufgabe des Themas */
  W.videoAuto = (p, t) => {
    const kern = (t.stichpunkte || []).filter(x => String(x).trim()); const erk = t.erklaerung || {};
    if (kern.length < 2 && !erk.kurz && !erk.einfach) return null;
    const sz = [{typ: 'hook', titel: `${t.titel}`, text: 'Worum geht es hier eigentlich?', sprecher: `Heute geht es um ${t.titel}. In ein paar Minuten weißt du, worauf es ankommt.`}];
    if (erk.kurz) sz.push({typ: 'erklaerung', titel: 'Kurz gesagt', text: erk.kurz, sprecher: erk.kurz, bild: 'idee'});
    for (let i = 0; i < kern.length && i < 9; i += 3) { const g = kern.slice(i, i + 3); sz.push({typ: 'liste', titel: i ? 'Und weiter' : 'Das Wichtigste', punkte: g, sprecher: g.map(x => String(x).trim().replace(/[.!?…]?$/, '.')).join(' ')}); }
    if ((t.schritte || []).length >= 2) sz.push({typ: 'schritte', titel: 'Schritt für Schritt', punkte: t.schritte.map(s => s.t), sprecher: t.schritte.map(s => `${s.t}. ${s.x || ''}`).join(' ')});
    let bg = (t.begriffe || []).filter(x => x && x.wort && x.bedeutung);
    if (bg.length < 2) { const aus = kern.map(x => String(x).match(/^([^:]{2,40}):\s*(.{3,})$/)).filter(Boolean).map(m => ({wort: m[1].trim(), bedeutung: m[2].trim()})); if (aus.length >= 2) bg = aus; } /* „Begriff: Erklärung“ aus den Stichpunkten */
    if (bg.length >= 2) sz.push({typ: 'aufdecken', titel: 'Fachbegriffe aufdecken', karten: bg.slice(0, 4).map(x => ({vorne: x.wort, hinten: x.bedeutung})), sprecher: 'Jetzt bist du dran! Hier sind ein paar Fachbegriffe. Tipp auf jede Karte und schau, was dahinter steckt.'});
    else if (bg.length) sz.push({typ: 'liste', titel: 'Fachbegriff', punkte: bg.map(x => `${x.wort}: ${x.bedeutung}`), sprecher: bg.map(x => `${x.wort} heißt: ${x.bedeutung}`).join(' ')});
    const merk = erk.kurz ? String(erk.kurz).split(/(?<=[.!?])\s/)[0] : kern[0]; sz.push({typ: 'merke', titel: t.titel, text: merk, sprecher: 'Merk dir: ' + merk});
    /* Lücke: ein Fachbegriff aus dem Merksatz fehlt, die anderen sind die falschen Antworten */
    const wortRx = w => new RegExp('(^|[^\\p{L}])(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\p{L}])', 'iu');
    const lw = !/^[^:]{2,40}:/.test(merk) && bg.find(x => x.wort.length > 2 && wortRx(x.wort).test(merk)); /* nicht, wenn der Merksatz nur eine Karte wiederholt */
    if (lw && bg.length >= 3) { const opt = [lw.wort, ...bg.filter(x => x !== lw).slice(0, 2).map(x => x.wort)].sort(() => Math.random() - .5); sz.push({typ: 'luecke', satz: merk.replace(wortRx(lw.wort), '$1___'), optionen: opt, richtig: opt.indexOf(lw.wort), sprecher: 'Welches Wort fehlt in diesem Satz?'}); }
    /* Ordnen: Schritte des Themas oder eine Reihenfolge-Aufgabe */
    const ord = (t.schritte || []).length >= 3 ? t.schritte.map(s => s.t) : ((p.aufgaben.find(x => x.thema === t.id && x.typ === 'reihenfolge' && (x.schritte || []).length >= 3) || {}).schritte || []);
    if (ord.length >= 3) sz.push({typ: 'ordnen', titel: 'Bring es in die richtige Reihenfolge', punkte: ord.slice(0, 5), sprecher: 'Jetzt bist du dran! Tipp die Schritte in der richtigen Reihenfolge an.'});
    const a = p.aufgaben.find(x => x.thema === t.id && x.typ === 'mc' && LL.ex.brauchbar(x) && x.optionen.filter(o => o.richtig).length === 1 && x.optionen.length <= 4) || p.aufgaben.find(x => x.thema === t.id && x.typ === 'fehler' && LL.ex.brauchbar(x));
    if (a && a.typ === 'mc') sz.push({typ: 'quiz', sprecher: 'Kurzer Check. ' + a.frage, quiz: {frage: a.frage, optionen: a.optionen.map(o => o.t), richtig: a.optionen.findIndex(o => o.richtig), erklaerung: a.erklaerung || ''}});
    else if (a) sz.push({typ: 'quiz', sprecher: 'Kurzer Check. Stimmt das? ' + a.aussage, quiz: {frage: 'Stimmt das? ' + a.aussage, optionen: ['Stimmt', 'Stimmt nicht'], richtig: a.stimmt ? 0 : 1, erklaerung: a.stimmt ? (a.erklaerung || 'Die Aussage stimmt.') : 'Die richtige Aussage: ' + a.korrektur}});
    sz.push({typ: 'ende', titel: 'Das nimmst du mit', punkte: kern.slice(0, 3), sprecher: 'Das waren die wichtigsten Punkte. Jetzt üb das Thema einmal, dann sitzt es.'});
    return LA.videoPruefen({titel: t.titel, szenen: sz, ki: false});
  };
  /* Mit Claude: Drehbuch aus Material und Thema */
  const ICONS = 'sonne, wasser, blatt, zelle, dna, atom, kolben, mikroskop, magnet, blitz, feuer, wolke, berg, welt, ort, buch, stift, rechner, diagramm, waage, uhr, kalender, herz, gehirn, auge, person, gruppe, haus, fabrik, geld, auto, flagge, krone, saeule, schule, musik, sprache, pfeil, ziel, idee, frage, haken, stern, puzzle, schluessel, schloss, rakete, zahnrad, keim, tier, baum, lupe, warnung';
  const promptVideo = (p, t, mt) => `Du schreibst das Drehbuch für ein kurzes, lockeres Lernvideo (2 bis 3 Minuten) zum Thema „${t.titel}“ für die ${LL.ex.wort()} „${p.titel}“. Stil: wie gute YouTube-Erklärvideos für Lernende – schnell, klar, freundlich, mit Alltagsbezug und einem Augenzwinkern, nie albern.
${zielgruppe()}
${REGELN}

Eine freundliche Glühbirne spricht den Text mit einer natürlichen Stimme. Die Lernenden schauen nicht nur zu: In Mitmach-Szenen tippen sie selbst, das Video wartet so lange.

ROTER FADEN (wichtig):
- Der "hook" stellt eine echte Frage oder ein Rätsel aus dem Alltag. Die Szene vor "ende" löst genau diese Frage auf („Und jetzt weißt du, warum …“).
- Erkläre das WARUM, nicht nur das WAS: Ursache, Mechanismus, Zusammenhang.
- Genau eine treffende Analogie aus dem Alltag der Zielgruppe, die das Prinzip greifbar macht (und kurz, wo sie hinkt).
- Ein vollständig durchgespieltes Beispiel Schritt für Schritt (bei Rechnungen mit allen Zwischenschritten).
- Eine Transferszene: das Gelernte auf ein NEUES Beispiel anwenden, das nicht im Material steht (fachlich korrekt, realistisch).

SPRECHERTEXT FÜRS HÖREN:
- Schreib, wie eine gute Lehrkraft spricht: natürliche, abwechslungsreiche Sätze, Überleitungen („Und jetzt kommt der Trick.“, „Moment mal.“), rhetorische Fragen.
- Vor einer Auflösung eine kurze Denkpause anstoßen („Überleg kurz: …“), dann erst die Antwort.
- Keine Aufzählungen vorlesen, keine Satzzeichen-Spielereien, keine Klammern, keine Abkürzungen, keine Emojis, Zahlen und Formeln so, wie man sie spricht.

DIDAKTIK (wichtig):
- Ein klares Lernziel; sachlogische Reihenfolge vom Einfachen zum Komplexen; je Szene genau EIN Gedanke (Segmentierung).
- Fachbegriffe erst einführen und erklären, dann benutzen.
- Genau eine Szene greift die häufigste Fehlvorstellung auf: Titel wie „Vorsicht, Denkfalle“, Sprecher „Viele denken …, aber …“.
- Bildschirmtext ERGÄNZT den Sprecher (Stichworte, Formel, Gegenüberstellung, Schritte) und liest ihn nicht vor.
- Quiz und Lückensatz prüfen Verstehen, nicht Auswendiglernen; falsche Antworten aus typischen Fehlvorstellungen.

Aufbau mit 10 bis 13 Szenen:
1. "hook": eine Alltagsfrage oder Situation, die neugierig macht
2. "titel": worum es geht, in einem Satz
3. danach erklären, je Szene genau EIN Gedanke. Typen: "erklaerung", "liste" (2 bis 4 "punkte", gern „Begriff: Erklärung“), "vergleich" ("links" und "rechts" je {"titel","punkte"}), "schritte" (3 bis 5 "punkte" in Reihenfolge), "formel" ("formel" als Klartext, z. B. „v = s / t“), "beispiel" (Alltagsbeispiel, durchgespieltes Beispiel oder Transfer in "text")
4. zwischen den Erklärungen mindestens ZWEI Mitmach-Szenen verschiedener Art:
   - "aufdecken": "karten": 2 bis 4 × {"vorne": Begriff oder Frage, "hinten": kurze Erklärung oder Antwort}
   - "ordnen": "punkte": 3 bis 5 Schritte in der RICHTIGEN Reihenfolge (die App mischt sie)
   - "luecke": "satz" mit genau einer Lücke ___, "optionen": 3 Wörter, "richtig": Index, "erklaerung": ein Satz
5. "merke": der eine Satz, der hängen bleiben soll
6. "quiz": {"frage","optionen":[3 Antworten],"richtig": Index 0 bis 2,"erklaerung"} – eindeutig, aus dem Material
7. "ende": 3 Kernpunkte in "punkte"
Jede Szene: "typ", "titel" (kurz, höchstens 7 Wörter), "text" (Bildschirmtext, höchstens 20 Wörter), "sprecher" (gesprochener Text, du-Ansprache, 15 bis 45 Wörter; wie im Gespräch, siehe SPRECHERTEXT FÜRS HÖREN; in Mitmach-Szenen sagt er, was zu tun ist), "icon" (das passendste Symbol aus: ${ICONS}).

Format: {"titel":"","szenen":[{"typ":"hook","titel":"","text":"","sprecher":"","icon":"frage"}]}

THEMA
${t.titel}
${(t.stichpunkte || []).join('\n')}
${t.erklaerung && t.erklaerung.ausfuehrlich ? '\nERKLÄRUNG\n' + t.erklaerung.ausfuehrlich : ''}${(t.fehler || []).length ? '\nTYPISCHE FEHLER\n' + t.fehler.join('\n') : ''}

MATERIAL-ANFANG
${mt.text || '(kein Material, nutze nur das Thema oben)'}
MATERIAL-ENDE`;
  /* Zweiter Durchgang: Drehbuch gegen Material und Didaktik prüfen, berichtigt zurück */
  const promptVideoPruefen = (v, mt) => `Du bist Fachlektorin und Mediendidaktikerin. Prüfe das Drehbuch eines Lernvideos unten und gib es berichtigt zurück.
Raster:
1. Fachlich richtig und durch das Material belegt? Falsches berichtigen, Unbelegtes streichen oder ersetzen.
2. Je Szene genau ein Gedanke, logische Reihenfolge, Fachbegriffe vor der Benutzung erklärt. Roter Faden: Die Frage aus dem "hook" wird vor "ende" aufgelöst; es gibt eine Analogie, ein durchgespieltes Beispiel und eine Transferszene (neues Beispiel, fachlich korrekt – kein Grund zum Streichen, nur weil es nicht im Material steht).
3. Der Sprechertext klingt gesprochen und natürlich (kein vorgelesener Stichpunkt, keine Abkürzungen, Zahlen und Formeln sprechbar). "sprecher" höchstens 45 Wörter, "text" höchstens 20 Wörter, Bildschirmtext ergänzt den Sprecher statt ihn zu wiederholen.
4. Quiz und Lücke eindeutig: genau eine richtige Antwort, "richtig" zeigt auf sie, Ablenker plausibel.
5. "ordnen": "punkte" in der RICHTIGEN Reihenfolge.
6. Ton passt zur Zielgruppe, keine Abkürzungen, keine Emojis.
${zielgruppe()}
Behalte Aufbau, Typen und Felder bei. Gib das vollständige Drehbuch im selben JSON-Format zurück, zusätzlich "aenderungen": Zahl der geänderten Szenen.

DREHBUCH
${JSON.stringify(v)}

MATERIAL-ANFANG
${mt.text || '(kein Material)'}
MATERIAL-ENDE`;
  W.video = async (p, t, mitKi) => {
    let v;
    if (mitKi) {
      if (!LL.claude) { W.zuClaude('Lernvideos mit Claude'); return null; }
      const ids = [...new Set((t.quellen || []).map(q => q.m))]; const mt = material(ids.length ? ids : p.material);
      if (mt.text.length > 40000) { /* nur die Seiten des Themas, wenn bekannt */ const seiten = new Set((t.quellen || []).map(q => q.m + ':' + q.s)); if (seiten.size) mt.text = mt.text.split(/\n(?=\[M\d+ S\d+\])/).filter(b => { const m = b.match(/\[(M\d+ S\d+)\]/); const q = m && mt.marken[m[1]]; return q && seiten.has(q.m + ':' + q.s); }).join('\n').slice(0, 40000) || mt.text.slice(0, 40000); else mt.text = mt.text.slice(0, 40000); }
      const erg = await LL.ki.jsonSchritte('Claude schreibt dein Lernvideo', [{titel: 'Drehbuch schreiben', erwartet: 7000, prompt: promptVideo(p, t, mt), fertig: x => mehrzahl(Array.isArray(x && x.szenen) ? x.szenen.length : 0, 'Szene', 'Szenen')},
        {titel: 'Drehbuch prüfen', erwartet: 7500, prompt: e => e[0] && Array.isArray(e[0].szenen) && e[0].szenen.length ? promptVideoPruefen(e[0], mt) : null, fertig: x => { const n = Number(x && x.aenderungen); return Array.isArray(x && x.szenen) ? (n > 0 ? mehrzahl(n, 'Szene berichtigt', 'Szenen berichtigt') : 'alles stimmt') : 'nicht geprüft'; }}]);
      if (!erg || !erg[0]) return null;
      /* Geprüfte Fassung nehmen, wenn sie brauchbar ist; sonst die erste */
      v = (erg[1] && LA.videoPruefen(Object.assign({titel: erg[0].titel}, erg[1], {ki: true}))) || LA.videoPruefen(Object.assign({}, erg[0], {ki: true}));
      if (!v) { LL.dialog({titel: 'Drehbuch unbrauchbar', text: 'Claudes Drehbuch war unvollständig. Versuch es noch einmal.'}); return null; }
    } else {
      v = W.videoAuto(p, t);
      if (!v) { LL.dialog({titel: 'Zu wenig Inhalt', text: 'Für ein Video braucht das Thema mindestens zwei Stichpunkte oder eine Erklärung. Ergänze sie unter „Themen und Aufgaben“ – oder lass Claude das Material auswerten.'}); return null; }
    }
    p.videos = Object.assign({}, p.videos, {[t.id]: v}); LL.merke('pruefungen');
    return v;
  };
}
