/* OpenLab – KI nur über die Claude-Version (freiwillig).
   Die App geht komplett ohne KI. Wer KI will, öffnet OpenLab als Artifact im eigenen Claude-Konto:
   Dort fragen die KI-Knöpfe Claude über das Konto der Person (Fähigkeit „sample“). Kein Schlüssel, keine Kosten bei OpenLab.
   Außerhalb von Claude zeigen die KI-Knöpfe nur den Weg dorthin (oder den Lerncode zum Kopieren). */
'use strict';
{
  const LL = window.LL, {esc, $, $$, mehrzahl} = LL.u;
  const EINST = 'openlab-ki';
  const einst = () => { try { return Object.assign({zugestimmt: {}}, JSON.parse(localStorage.getItem(EINST) || '{}')); } catch (e) { return {zugestimmt: {}}; } };
  const sichern = e => { try { localStorage.setItem(EINST, JSON.stringify({zugestimmt: e.zugestimmt || {}})); } catch (x) { /* voll */ } };
  /* Frühere Versionen konnten einen eigenen API-Schlüssel speichern. Den gibt es nicht mehr: alte Schlüssel vom Gerät entfernen. */
  try { [localStorage, sessionStorage].forEach(sp => Object.keys(sp).filter(k => k.startsWith('openlab-ki-schluessel-')).forEach(k => sp.removeItem(k))); sichern(einst()); } catch (e) { /* egal */ }

  LL.ki = {};
  /* In der Claude-Version fragt OpenLab Claude über das Konto der Person (Fähigkeit „sample“), ohne Schlüssel */
  let claudeKi = null, claudeKiP = null;
  const claudeKiHolen = () => claudeKi ? Promise.resolve(claudeKi) : (claudeKiP = claudeKiP || LL.claudeNutzen('sample').then(s => { claudeKi = s; if (!s) claudeKiP = null; return s; }));
  setTimeout(() => { if (LL.claude) claudeKiHolen(); }, 0);
  LL.ki.claudeKonto = () => LL.claude && !!claudeKi;
  LL.ki.bereit = () => { if (LL.claude) { claudeKiHolen(); return !!claudeKi; } return false; };
  LL.ki.name = () => 'Claude';

  /* ---------- Senden über das Claude-Konto ---------- */
  let laeuft = null;
  const claudeZustimmung = async () => {
    const e = einst(); if (e.zugestimmt.konto) return true;
    const ok = await LL.dialog({titel: 'Text geht an Claude', html: `<div class="ki-fluss">${LL.icon('datei')}<span>→</span><b>Claude</b></div>
      <p>Der Text deiner Anfrage (Aufgabe, Material oder Foto) geht an Claude in <b>deinem eigenen Claude-Konto</b>. Das zählt zu deinem Claude-Kontingent. OpenLab bekommt nichts und kostet nichts.</p>
      <p><b>Schick keine Namen und keine privaten Daten</b> – auch nicht von anderen, z. B. aus Mitschriften.</p><p class="leise klein">Beim ersten Mal fragt Claude selbst noch, ob OpenLab Claude benutzen darf.</p>`, knoepfe: [{text: 'Abbrechen', wert: false}, {text: 'Verstanden, senden', art: 'haupt', wert: true}]});
    if (!ok) return false; e.zugestimmt.konto = Date.now(); sichern(e); return true;
  };
  /* Claude-Version: Fotos und Scans liest Claude selbst (statt der Texterkennung auf dem Gerät) */
  LL.ki.bildText = async blob => {
    const s = await claudeKiHolen();
    if (!s) throw new Error('Claude antwortet gerade nicht. Lade die Seite neu und prüf, ob du bei Claude angemeldet bist.');
    let lim = {}; try { lim = (await s.limits()) || {}; } catch (x) { /* unbekannt */ }
    if (!lim.images) throw new Error('Fotos kann Claude hier gerade nicht lesen. Tipp den Text ab oder nimm eine PDF- oder Word-Datei.');
    if (!await claudeZustimmung()) throw new Error('Abgebrochen.');
    try {
      const r = await s('Schreib den gesamten Text auf diesem Bild genau ab, Zeile für Zeile, in der Originalsprache. Tabellenspalten trennst du mit „ – “. Keine Erklärungen, keine Überschrift, nichts hinzufügen. Wenn kein Text zu sehen ist, antworte nur: KEIN TEXT', {images: [blob], modelTier: 'default', cache: false});
      const t = String((r && r.text) || '').trim(); return /^KEIN TEXT$/i.test(t) ? '' : t;
    } catch (x) { throw new Error(x && x.code === 'rate_limited' ? 'Dein Claude-Kontingent ist gerade ausgeschöpft. Versuch es später noch einmal.' : x && x.code === 'not_granted' ? 'Claude darf für OpenLab gerade nicht antworten. Versuch es noch einmal und erlaube es, wenn Claude fragt.' : 'Claude konnte das Foto nicht lesen. Versuch es noch einmal.'); }
  };
  const claudeSenden = async (prompt, leise, stufe) => {
    const s = await claudeKiHolen();
    if (!s) { LL.dialog({titel: 'Claude antwortet gerade nicht', text: 'Lade die Seite neu und prüf, ob du bei Claude angemeldet bist. Ohne KI geht alles andere genauso, zum Beispiel mit dem Lerncode.'}); return null; }
    if (!await claudeZustimmung()) return null;
    if (laeuft) { LL.meldung('Es läuft schon eine Anfrage.'); return null; }
    const ctrl = new AbortController(); laeuft = ctrl;
    const warte = leise ? new Promise(() => {}) : LL.dialog({titel: 'Claude arbeitet …', html: '<p class="leise">Über dein Claude-Konto</p><div class="lade-balken"><span></span></div><p class="leise klein">Das kann bei viel Material eine Minute dauern.</p>', knoepfe: [{text: 'Abbrechen', wert: 'abbruch'}]});
    warte.then(w => { if (w === 'abbruch') ctrl.abort(); });
    try {
      const r = await s(prompt, {signal: ctrl.signal, modelTier: stufe || 'default', cache: false});
      const text = r && typeof r.text === 'string' ? r.text : '';
      if (!text.trim()) throw new Error('Claude hat eine leere Antwort geschickt. Versuch es noch einmal.');
      if (r.truncated) LL.meldung('Die Antwort wurde wegen der Länge abgeschnitten.', 'warn');
      return text;
    } catch (x) {
      if (ctrl.signal.aborted || (x && (x.name === 'AbortError' || x.code === 'aborted'))) { LL.meldung('Abgebrochen.'); return null; }
      const c = x && x.code;
      LL.dialog({titel: 'Das hat nicht geklappt', text: c === 'not_granted' ? 'Claude darf für OpenLab gerade nicht antworten. Tipp den Knopf noch einmal an und erlaube es, wenn Claude fragt.' : c === 'rate_limited' ? 'Dein Claude-Kontingent ist gerade ausgeschöpft. Versuch es später noch einmal oder nimm weniger Material auf einmal.' : (x && x.message) || 'Unerwarteter Fehler.'});
      return null;
    } finally { laeuft = null; document.querySelectorAll('.dialog-hg').forEach(d => { if (d.querySelector('.lade-balken')) d.remove(); }); }
  };
  /* Außerhalb von Claude: kurz erklären, wo es KI gibt */
  LL.ki.wegZuClaude = () => LL.dialog({titel: 'KI gibt es in der Claude-Version', html: `<p>OpenLab geht komplett ohne KI. Wenn du KI willst, öffne OpenLab in deinem eigenen Claude-Konto. Dann laufen die KI-Knöpfe dort direkt.</p>
      <p class="leise klein">Deine Lerndaten bleiben hier. Die Claude-Version hat eigene Daten.</p>`,
    knoepfe: [{text: 'Lerncode statt KI', wert: 'lc'}, ...(LL.CLAUDE_LINK ? [{text: 'In Claude öffnen', art: 'haupt', wert: 'claude'}] : [{text: 'Schließen', wert: null}])]})
    .then(w => { if (w === 'claude') window.open(LL.CLAUDE_LINK, '_blank', 'noopener'); if (w === 'lc') LL.gehe('lerncode'); });
  /* Material auswerten und Aufgaben erstellen: stärkstes Modell. Chat und Rückmeldungen: Standard. */
  const STARK = new Set(['Lerncode', 'Klausur', 'Werkstatt']);
  LL.ki.senden = async (prompt, {leise = false, zweck = ''} = {}) => {
    if (LL.claude) return claudeSenden(prompt + LL.sprachRegel(), leise, STARK.has(zweck) ? 'complex' : 'default');
    LL.ki.wegZuClaude(); return null;
  };

  /* ---------- Strukturierte Anfragen (JSON) für die KI-Werkstatt ----------
     schritte: [{titel, prompt, stufe}] – nacheinander, ein Dialog mit Fortschritt, Abbrechen jederzeit.
     Jeder Schritt bekommt die Ergebnisse der vorherigen (fn statt prompt). Gibt die Ergebnisse oder null zurück. */
  LL.ki.jsonSchritte = async (titel, schritte) => {
    if (!LL.claude) { LL.ki.wegZuClaude(); return null; }
    const s = await claudeKiHolen();
    if (!s || typeof s.json !== 'function') { LL.dialog({titel: 'Claude antwortet gerade nicht', text: 'Lade die Seite neu und prüf, ob du bei Claude angemeldet bist.'}); return null; }
    if (!await claudeZustimmung()) return null;
    if (laeuft) { LL.meldung('Es läuft schon eine Anfrage.'); return null; }
    const ctrl = new AbortController(); laeuft = ctrl;
    const html = `<ol class="ki-gang">${schritte.map((x, i) => `<li data-gang="${i}"><i></i><span>${esc(x.titel)}</span><small></small></li>`).join('')}</ol>
      <div class="lade-balken"><span></span></div><p class="leise klein">Über dein Claude-Konto, mit dem stärksten Modell. Das dauert je Schritt etwa eine halbe bis zwei Minuten.</p>`;
    const warte = LL.dialog({titel, html, knoepfe: [{text: 'Abbrechen', wert: 'abbruch'}]}); warte.then(w => { if (w === 'abbruch') ctrl.abort(); });
    const dlg = () => [...document.querySelectorAll('.ki-gang')].pop();
    const markiere = (i, st, info) => { const li = dlg() && dlg().querySelector(`[data-gang="${i}"]`); if (!li) return; li.className = st; if (info != null) li.querySelector('small').textContent = info; };
    const erg = [];
    try {
      for (let i = 0; i < schritte.length; i++) {
        const x = schritte[i]; markiere(i, 'laeuft', 'Claude denkt nach …');
        const prompt = typeof x.prompt === 'function' ? x.prompt(erg) : x.prompt;
        if (prompt == null) { erg.push(null); markiere(i, 'fertig', 'übersprungen'); continue; }
        let n = 0;
        const v = await s.json(prompt + LL.sprachRegel(), {signal: ctrl.signal, modelTier: x.stufe || 'complex', cache: false, onText: ({text}) => { const k = Math.round(text.length / 100) * 100; if (k !== n) { n = k; markiere(i, 'laeuft', `schreibt … ${n.toLocaleString(LL.loc())} Zeichen`); } }});
        erg.push(v); markiere(i, 'fertig', x.fertig ? x.fertig(v) : 'fertig');
      }
      return erg;
    } catch (e) {
      if (ctrl.signal.aborted || (e && e.code === 'cancelled')) { LL.meldung('Abgebrochen.'); return null; }
      const c = e && e.code;
      LL.dialog({titel: 'Das hat nicht geklappt', text: c === 'not_granted' ? 'Claude darf für OpenLab gerade nicht antworten. Tipp den Knopf noch einmal an und erlaube es, wenn Claude fragt.'
        : c === 'rate_limited' ? 'Dein Claude-Kontingent ist gerade ausgeschöpft. Versuch es später noch einmal oder nimm weniger Material auf einmal.'
        : c === 'prompt_too_large' ? 'Das Material ist zu lang für einen Durchgang. Wähl weniger Dateien aus.'
        : c === 'invalid_json' ? 'Claudes Antwort war unvollständig. Versuch es noch einmal, am besten mit weniger Material.'
        : c === 'refused' ? 'Claude wollte dieses Material nicht bearbeiten.' : 'Unerwarteter Fehler. Versuch es noch einmal.'});
      return null;
    } finally { laeuft = null; document.querySelectorAll('.dialog-hg').forEach(d => { if (d.querySelector('.ki-gang')) { if (d._zu) d._zu(); else d.remove(); } }); }
  };

  /* ---------- Material als Text ---------- */
  const MAX_TEXT = 60000;
  const materialText = (matIds, seitenFilter) => {
    let t = LL.lc.pakete(matIds, 1e9).map(p => p.text).join('\n\n');
    if (seitenFilter) t = seitenFilter(t);
    return t.length > MAX_TEXT ? {text: t.slice(0, MAX_TEXT), gekuerzt: true} : {text: t, gekuerzt: false};
  };

  /* Lerncode-Auftrag direkt über die API (ein Teil) */
  LL.ki.lerncode = async (a, t) => {
    let teil = t;
    if (!t.text && a.matIds && a.matIds.length) {
      const ids = a.matIds.filter(id => { const m = LL.d.material.find(x => x.id === id); return m && (!t.dateien || !t.dateien.length || t.dateien.includes(m.name)); });
      const mt = materialText(ids.length ? ids : a.matIds); if (!mt.text) { LL.dialog({titel: 'Kein Text im Material', text: 'Aus diesen Dateien konnte die App keinen Text lesen (z. B. Fotos ohne Texterkennung). Nutz den Prompt und hänge die Dateien in der KI-App an.'}); return null; }
      if (mt.gekuerzt) LL.meldung('Das Material ist sehr lang. Nur der Anfang wird gesendet – teil es besser in mehrere Teile.', 'warn');
      teil = Object.assign({}, t, {text: mt.text});
    } else if (!t.text) { LL.dialog({titel: 'Material fehlt', text: 'Für die direkte KI-Anfrage braucht die App das Material als Text. Leg die Dateien zuerst unter „Material“ ab und wähl sie im Auftrag aus – oder nutz den Prompt in deiner KI-App.'}); return null; }
    let prompt = LL.lc.promptFuer(a, teil);
    if (t.status === 'weiter' && t.letzter) prompt += '\n\n' + LL.lc.fortsetzen(t.letzter, t.verworfen);
    prompt += '\n\nQUALITÄT (wichtig): Nutze nur, was im Material steht. Prüfe vor der Ausgabe jede Aufgabe gegen das Material: Ist die Lösung richtig und eindeutig belegt? Haben Multiple-Choice-Aufgaben plausible falsche Antworten aus typischen Fehlern? Lass jede Aufgabe weg, die du nicht sicher belegen kannst. Mische Wiedergeben, Anwenden und Beurteilen.';
    return LL.ki.senden(prompt, {zweck: 'Lerncode', ausgabe: a.art === 'klausur' ? 12000 : 8000});
  };

  /* Rückmeldung zu einer freien Antwort: keine Note */
  LL.ki.rueckmeldung = (a, antwort) => LL.ki.senden(`Du gibst einer lernenden Person eine kurze, freundliche Rückmeldung zu ihrer Antwort. ${LL.schule() ? 'Sie geht zur Schule. Schreib einfach.' : 'Sie studiert.'}
Regeln: Keine Note, keine Punktzahl. Geh die Stichpunkte einzeln durch und sag knapp, welche erfüllt, teilweise erfüllt oder noch offen sind (andere richtige Formulierungen zählen). Nenne zuerst, was gut ist, dann was fehlt oder fachlich falsch ist, und einen konkreten nächsten Schritt als Denkanstoß, ohne die Lösung zu verraten. Höchstens 7 Sätze. Stütze dich nur auf die Musterlösung und die Stichpunkte unten. Wenn die Antwort etwas behauptet, das dort nicht steht, sag, dass du es damit nicht prüfen kannst.

FRAGE: ${a.frage}
STICHPUNKTE: ${(a.stichpunkte || []).join(' | ') || '(keine)'}
MUSTERLÖSUNG: ${a.loesung || '(keine)'}
ANTWORT DER PERSON: ${antwort}`, {zweck: 'Rückmeldung', ausgabe: 600});

  /* Kriterienbezogene Bewertung einer offenen Antwort (nur Claude-Fassung, ohne Wartefenster).
     Gibt {kriterien:[{urteil:'erfuellt'|'teilweise'|'fehlt', beleg, hinweis}], staerke, schritt, fachsprache} oder null. */
  LL.ki.bewerten = async (a, antwort) => {
    if (!LL.claude) { LL.ki.wegZuClaude(); return null; }
    const s = await claudeKiHolen();
    if (!s || typeof s.json !== 'function') { LL.dialog({titel: 'Claude antwortet gerade nicht', text: 'Lade die Seite neu und prüf, ob du bei Claude angemeldet bist.'}); return null; }
    if (!await claudeZustimmung()) return null;
    const krit = (a.kriterien || []).filter(Boolean); const liste = krit.length ? krit : ['Die Antwort enthält die wichtigsten Punkte der Musterlösung.'];
    const prompt = `Du bist eine erfahrene, faire Lehrkraft und bewertest die Antwort einer lernenden Person kriterienbezogen. ${LL.schule() ? `Sie geht zur Schule${LL.d.profil.klasse ? ', Klasse ' + LL.d.profil.klasse : ''}. Schreib einfach, freundlich, du-Ansprache.` : 'Sie studiert. Schreib präzise und freundlich, du-Ansprache.'}
REGELN:
- Prüfe JEDES Kriterium des Erwartungshorizonts einzeln: "erfuellt" (inhaltlich richtig und vollständig genannt, Wortlaut egal), "teilweise" (angedeutet, unvollständig oder ungenau) oder "fehlt" (nicht genannt oder fachlich falsch).
- "beleg": die Stelle aus der Antwort (wörtlich, höchstens 12 Wörter) oder leer, wenn nichts dazu steht.
- "hinweis": höchstens ein Satz, was genau fehlt oder ungenau ist. Verrate nicht die ganze Lösung, sondern gib einen Denkanstoß.
- Sei nicht strenger als der Erwartungshorizont. Andere richtige Formulierungen zählen. Rechtschreibung zählt nicht, außer bei Fachbegriffen.
- Fachlich falsche Aussagen in der Antwort benennst du in "fachsprache" (sonst Hinweise zur Fachsprache, oder leer).
- "staerke": ein Satz, was gelungen ist (ehrlich, konkret). "schritt": ein konkreter nächster Schritt zum Üben.
- Keine Note, keine Punktzahl. Wenn die Antwort leer oder themenfremd ist: alle Kriterien "fehlt".
- Antworte nur mit JSON.

Format: {"kriterien":[{"nr":0,"urteil":"erfuellt","beleg":"","hinweis":""}],"staerke":"","schritt":"","fachsprache":""}

AUFGABE: ${a.frage || ''}
ERWARTUNGSHORIZONT:
${liste.map((k, i) => `${i}: ${k}`).join('\n')}
MUSTERLÖSUNG: ${a.loesung || '(keine)'}
ANTWORT DER PERSON:
${String(antwort).slice(0, 6000)}`;
    try {
      const v = await s.json(prompt + LL.sprachRegel(), {modelTier: 'default', cache: false});
      const kurz = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
      const k = liste.map((_, i) => { const x = (Array.isArray(v && v.kriterien) ? v.kriterien : []).find(y => y && Number(y.nr) === i) || (v && v.kriterien && v.kriterien[i]); const u = x && ['erfuellt', 'teilweise', 'fehlt'].includes(x.urteil) ? x.urteil : null; return u ? {urteil: u, beleg: kurz(x.beleg, 160), hinweis: kurz(x.hinweis, 300)} : null; });
      if (k.some(x => !x)) throw Object.assign(new Error('unvollständig'), {code: 'invalid_json'});
      return {kriterien: k, staerke: kurz(v.staerke, 300), schritt: kurz(v.schritt, 300), fachsprache: kurz(v.fachsprache, 300), ohneKriterien: !krit.length};
    } catch (e) {
      const c = e && e.code;
      LL.meldung(c === 'rate_limited' ? 'Dein Claude-Kontingent ist gerade ausgeschöpft.' : c === 'not_granted' ? 'Claude darf gerade nicht antworten. Erlaube es, wenn Claude fragt.' : 'Claude konnte die Antwort nicht bewerten. Versuch es noch einmal.', 'warn');
      return null;
    }
  };

  /* ---------- KI-Seite ---------- */
  const kannListe = () => `<section class="karte"><h2>Was die KI für dich macht</h2>
            <ul class="ki-kann">
              <li>${LL.icon('material')}<span><b>KI-Werkstatt</b>: Claude analysiert dein Material wie eine Lehrkraft (Lernziele, Denkfehler, Lücken) und macht daraus Themen mit Erklärungen und geprüfte Aufgaben.</span></li>
              <li>${LL.icon('film')}<span><b>Lernvideos</b>: kurze Erklärvideos zu jedem Thema, mit Sprecher und Mini-Quiz.</span></li>
              <li>${LL.icon('karte')}<span><b>Vokabeln aus Material</b>: wichtige Wörter mit Bedeutung und Beispielsatz als Set.</span></li>
              <li>${LL.icon('pruefung')}<span><b>${LL.t('Übungsarbeiten', 'Übungsklausuren')}</b> schreiben und ein zweites Mal prüfen lassen.</span></li>
              <li>${LL.icon('lupe')}<span><b>Fragen an dein Material</b>: Die Antwort kommt nur aus deinen Dateien.</span></li>
              <li>${LL.icon('stift')}<span><b>Bewertung</b> deiner offenen Antworten Punkt für Punkt nach dem Erwartungshorizont, mit nächstem Schritt, ohne Note.</span></li>
            </ul></section>`;
  const chatSchalter = () => `<section class="karte"><h2>${LL.icon('gluehbirne')} KI-Helfer im Chat</h2><p class="leise">In VocabLab, ExamLab und Material gibt es unten rechts den Knopf <b>KI-Helfer</b>: Material rein, fragen, Karten übernehmen.${LL.claude ? '' : ' Außerhalb von Claude geht er über Kopieren und Einfügen.'}</p>
            <label class="schalter"><input type="checkbox" data-kichat ${LL.d.profil.kiChat !== false ? 'checked' : ''}><span>Knopf „KI-Helfer“ zeigen</span></label></section>`;
  /* In der Claude-Version: kein Schlüssel, keine Kosten bei OpenLab */
  const claudeSeite = () => `
          <section class="ki-kopf">
            <span class="ki-kopf-ic">${LL.icon('gluehbirne')}</span>
            <div><h2>KI über dein Claude-Konto</h2><p>Du nutzt OpenLab in Claude. Die KI-Knöpfe fragen Claude direkt, ohne Schlüssel und ohne Kopieren. OpenLab kostet nichts, die Anfragen zählen zu deinem Claude-Kontingent.</p></div>
          </section>
          ${claudeKi ? `<p class="ki-ok">${LL.icon('haken')} Claude ist bereit. Du kannst loslegen.</p>` : `<p class="warn-box klein">${LL.icon('gluehbirne')} <span>Claude meldet sich noch nicht. Lade die Seite neu und prüf, ob du bei Claude angemeldet bist. Ohne KI geht alles andere genauso.</span></p>`}
          ${kannListe()}
          <section class="karte"><h2>Gut zu wissen</h2>
            <ul class="anl-liste">
              <li>Beim ersten KI-Knopf fragt Claude, ob OpenLab Claude benutzen darf.</li>
              <li>Im kostenlosen Claude-Plan gibt es nur wenige Anfragen. Nimm viel Material lieber in Teilen.</li>
              <li>Deine Lerndaten bleiben in diesem Browser. An Claude geht nur der Text einer KI-Anfrage. Keine Namen, nichts Privates.</li>
              <li>Die Claude-Version hat eigene Daten, getrennt von der OpenLab-Webseite und der App.</li>
            </ul></section>
          ${chatSchalter()}
          <a class="kn breit" href="#/anleitung/mitohne">${LL.icon('gluehbirne')} Mit KI oder ohne? So läuft das</a>`;
  /* Webseite und App: ohne Schlüssel, der Weg zur KI führt in die Claude-Version */
  const ohneClaudeSeite = () => `
          <section class="ki-kopf">
            <span class="ki-kopf-ic">${LL.icon('gluehbirne')}</span>
            <div><h2>KI ist freiwillig</h2><p>OpenLab geht komplett ohne KI. Wenn du willst, nimmt sie dir Arbeit ab. Dafür brauchst du keinen Schlüssel, und OpenLab kostet nichts.</p></div>
          </section>
          <div class="ki-wege">
            <a class="ki-weg" href="#/vokabeln">${LL.icon('hand')}<b>Ohne KI</b><span>Karten und Fragen legst du selbst an. Alle Lernspiele gehen genauso.</span><em>kostenlos</em></a>
            ${LL.CLAUDE_LINK ? `<a class="ki-weg an" href="${LL.CLAUDE_LINK}" target="_blank" rel="noopener">${LL.icon('link')}<b>In Claude öffnen</b><span>OpenLab läuft dann in deinem eigenen Claude-Konto. Die KI-Knöpfe fragen Claude direkt, ohne Kopieren.</span><em>zählt zu deinem Claude-Plan</em></a>` : ''}
            ${LL.GEMINI_LINK ? `<a class="ki-weg" href="${LL.GEMINI_LINK}" target="_blank" rel="noopener">${LL.icon('link')}<b>In Gemini öffnen</b><span>Die OpenLab-Werkstatt in deinem Google-Konto: aus Text oder Fotos werden Karten, Quiz und Erklärungen. Mit „Lerncode kopieren“ kommt alles hierher.</span><em>läuft über dein Google-Konto</em></a>` : ''}
            <a class="ki-weg" href="#/lerncode">${LL.icon('einfuegen')}<b>Lerncode</b><span>Prompt kopieren, in deine KI-App einfügen, Antwort zurück in OpenLab.</span><em>kostenlos mit deiner KI-App</em></a>
          </div>
          ${kannListe()}
          <p class="leise klein">Die Claude-Version hat eigene Daten. Was du hier angelegt hast, nimmst du mit einer Sicherungsdatei mit (Mehr → Sicherung).</p>
          ${chatSchalter()}
          <a class="kn breit" href="#/anleitung/mitohne">${LL.icon('gluehbirne')} Mit KI oder ohne? So läuft das</a>`;

  LL.seite('ki', {
    titel: () => LL.claude ? 'KI über Claude' : 'KI', bereich: 'mehr', zurueck: 'mehr', hilfe: 'ki', hilfeLeise: true,
    zeige: el => {
      if (LL.claude && !claudeKi) claudeKiHolen().then(() => { if (el.isConnected) zeichne(); });
      const zeichne = () => { el.innerHTML = LL.claude ? claudeSeite() : ohneClaudeSeite(); };
      el.addEventListener('change', ev => {
        if (ev.target.matches('[data-kichat]')) { LL.d.profil.kiChat = ev.target.checked; LL.merke('profil'); LL.meldung(ev.target.checked ? 'Der Knopf ist wieder da.' : 'Der Knopf ist ausgeblendet.'); }
      });
      zeichne();
    }
  });

  /* ---------- Fragen an das eigene Material, Zusammenfassungen ---------- */
  LL.seite('ki-fragen/', {
    titel: 'Frag dein Material', bereich: 'pruefungen', zurueck: a => a[1] ? `thema/${a[0]}/${a[1]}` : 'pruefung/' + a[0], hilfe: 'kiFragen',
    zeige: (el, [pid, tid]) => {
      const p = LL.ex.von(pid); if (!p) { LL.gehe('pruefungen', true); return; } const th = tid ? LL.ex.thema(p, tid) : null;
      const ids = (p.material || []).filter(id => LL.d.material.some(m => m.id === id));
      const antworten = [];
      const zeichne = () => {
        el.innerHTML = `<section class="karte"><p class="leise klein">Die KI antwortet nur aus deinem Material${th ? ` zum Thema „${esc(th.titel)}“` : ''}. Steht etwas nicht darin, sagt sie das. ${LL.icon('auge')} KI kann sich irren – prüf mit dem Material.</p>
          ${ids.length ? '' : `<p class="warn-box klein">Diese ${LL.t('Arbeit', 'Prüfung')} hat noch kein Material. Leg Dateien unter „Material“ ab und verbinde sie mit der ${LL.t('Arbeit', 'Prüfung')}.</p>`}
          <label class="feld"><span>Deine Frage</span><textarea rows="3" data-frage placeholder="${LL.t('Was ist der Unterschied zwischen …?', 'Erklär mir …')}"></textarea></label>
          <div class="kn-reihe"><button class="kn haupt" data-fragen ${ids.length ? '' : 'disabled'}>${LL.icon('blitz')} Fragen</button>${th ? `<button class="kn" data-zusammen ${ids.length ? '' : 'disabled'}>Zusammenfassung erstellen</button>` : ''}
          ${LL.schule() ? `<button class="kn" data-stufen ${ids.length ? '' : 'disabled'}>In drei Stufen erklären</button>` : ''}</div></section>
          ${antworten.slice().reverse().map(x => `<section class="karte"><p class="feld-titel">${esc(x.f)}</p><div class="fliess">${LL.reich(x.a)}</div>${x.speichern ? `<button class="kn klein" data-als-zf>Als Zusammenfassung des Themas speichern</button>` : ''}</section>`).join('')}`;
      };
      const quelle = () => { const mt = materialText(ids); if (mt.gekuerzt) LL.meldung('Das Material ist sehr lang. Nur der Anfang wird mitgeschickt.', 'warn'); return mt.text; };
      const regel = `Antworte nur mit Hilfe des MATERIALS unten. Wenn die Antwort nicht darin steht, schreib genau: „Das steht nicht in deinem Material.“ und sonst nichts dazu. Nenne am Ende die Fundstelle(n) in Klammern, z. B. (skript.pdf, Seite 3). ${LL.schule() ? 'Die Person geht zur Schule. Schreib einfach und kurz.' : 'Die Person studiert. Schreib fachlich genau und knapp.'} Keine Namen von Personen.`;
      el.addEventListener('click', async ev => {
        const b = ev.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-fragen')) { const f = $('[data-frage]', el).value.trim(); if (!f) { LL.meldung('Schreib zuerst eine Frage.'); return; } const t = quelle(); if (!t) { LL.meldung('Im Material ist kein lesbarer Text.', 'warn'); return; }
          const r = await LL.ki.senden(`${regel}\n${th ? `THEMA: ${th.titel}\n` : ''}FRAGE: ${f}\n\nMATERIAL-ANFANG\n${t}\nMATERIAL-ENDE`, {zweck: 'Frage', ausgabe: 1200}); if (r) { antworten.push({f, a: r}); zeichne(); } }
        if (b.hasAttribute('data-zusammen')) { const t = quelle(); if (!t) return;
          const r = await LL.ki.senden(`${regel}\nAUFGABE: Fasse das Thema „${th.titel}“ in 4 bis 8 Sätzen zusammen. Nur was im Material steht. Danach die wichtigsten Begriffe als kurze Liste mit Erklärung.\n\nMATERIAL-ANFANG\n${t}\nMATERIAL-ENDE`, {zweck: 'Zusammenfassung', ausgabe: 1500}); if (r) { antworten.push({f: 'Zusammenfassung: ' + th.titel, a: r, speichern: true}); zeichne(); } }
        if (b.hasAttribute('data-stufen')) { const f = $('[data-frage]', el).value.trim() || (th ? th.titel : ''); if (!f) { LL.meldung('Schreib, was erklärt werden soll.'); return; } const t = quelle(); if (!t) return;
          const r = await LL.ki.senden(`${regel}\nAUFGABE: Erkläre „${f}“ in drei Stufen. Stufe 1: ganz einfach, wie für ein jüngeres Kind, 2 Sätze. Stufe 2: normal für die Klassenstufe, 3 bis 4 Sätze. Stufe 3: genauer, mit Fachbegriffen aus dem Material. Schreib vor jede Stufe „Stufe 1:“, „Stufe 2:“, „Stufe 3:“.\n\nMATERIAL-ANFANG\n${t}\nMATERIAL-ENDE`, {zweck: 'Erklärung', ausgabe: 1200}); if (r) { antworten.push({f: 'Erklärung in drei Stufen: ' + f, a: r}); zeichne(); } }
        if (b.hasAttribute('data-als-zf')) { const x = antworten.filter(y => y.speichern).pop(); th.zusammenfassung = x.a + '\n\n(Mit KI erstellt – bitte mit dem Material prüfen.)'; LL.merke('pruefungen'); LL.meldung('Als Zusammenfassung gespeichert.', 'gut'); b.remove(); }
      });
      zeichne();
    }
  });
  /* Knopf auf der Prüfungsseite, nur wenn eine KI eingerichtet ist */
  if (LL.PRUEFUNG_EXTRAS) LL.PRUEFUNG_EXTRAS.push(p => LL.ki.bereit() ? `<a class="kn" href="#/ki-fragen/${p.id}">${LL.icon('blitz')} Frag dein Material</a>` : '');
}
