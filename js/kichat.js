/* OpenLab – KI-Helfer: ein Chat in VocabLab, ExamLab und Material.
   Kennt die aktuelle Seite (Set, Arbeit, Thema, Material) und kann Material lesen, zusammenfassen und daraus Karten machen.
   In der Claude-Version geht die Frage direkt an Claude (über das Konto der Person).
   Sonst: Frage kopieren, in der eigenen KI-App stellen, Antwort einfügen.
   Der Verlauf liegt nur im Arbeitsspeicher und ist nach dem Schließen der App weg. */
'use strict';
{
  const LL = window.LL, {esc, neueId, mehrzahl, glatt, $} = LL.u;
  const ORTE = ['vokabeln', 'set/', 'bearbeiten/', 'neu', 'pruefungen', 'pruefung/', 'thema/', 'pruefung-neu', 'material', 'material/'];
  const MAX_MATERIAL = 40000;
  const gespraeche = new Map(); /* nur im Speicher */
  let blatt = null, geaendert = false;

  /* ---------- Was ist auf der Seite? ---------- */
  const kontext = (name, args) => {
    const ort = name + (args.length ? '/' : ''); const k = {id: ort + args.join('/'), ort, titel: '', text: '', ziel: null, matIds: [], neuArt: 'set'};
    if (ort === 'set/' || ort === 'bearbeiten/') {
      const s = LL.d.sets.find(x => x.id === args[0]); if (!s) return k;
      k.titel = `Set „${s.titel}“`; k.ziel = {art: 'set', s};
      k.text = `Vokabelset „${s.titel}“ (${LL.nameVon(s, 'a')} → ${LL.nameVon(s, 'b')}) mit ${s.karten.length} Einträgen:\n` + s.karten.slice(0, 300).map(x => `${x.a} | ${x.b}`).join('\n');
      k.links = LL.nameVon(s, 'a'); k.rechts = LL.nameVon(s, 'b');
    } else if (ort === 'pruefung/' || ort === 'pruefung-bearbeiten/' || ort === 'thema/') {
      const p = LL.ex && LL.ex.von(args[0]); if (!p) return k;
      const th = ort === 'thema/' ? LL.ex.thema(p, args[1]) : null;
      k.titel = th ? `Thema „${th.titel}“` : `${LL.t('Arbeit', 'Prüfung')} „${p.titel}“`; k.ziel = {art: 'pruefung', p, th}; k.neuArt = 'pruefung'; k.matIds = (p.material || []).slice();
      const aufg = p.aufgaben.filter(a => !th || a.thema === th.id).slice(0, 120).map(a => '- ' + (a.typ === 'karte' ? (a.vorne && a.vorne.text) : a.frage || a.aussage || '').slice(0, 160)).filter(x => x.length > 2);
      k.text = `${LL.t('Klassenarbeit', 'Prüfung')} „${p.titel}“${p.bereich ? ` (${p.bereich})` : ''}${p.datum ? `, Termin ${p.datum}` : ''}.\nThemen: ${p.themen.map(t => t.titel + ((t.stichpunkte || []).length ? ` (${t.stichpunkte.join(', ')})` : '')).join('; ')}` + (th ? `\nGerade geöffnet: Thema „${th.titel}“.` : '') + (aufg.length ? `\nVorhandene Aufgaben:\n${aufg.join('\n')}` : '');
    } else if (ort === 'material/') {
      const m = LL.d.material.find(x => x.id === args[0]); if (!m) return k;
      k.titel = `Material „${m.name}“`; k.matIds = [m.id]; k.text = `Die Person schaut sich das Material „${m.name}“ an.`;
    } else if (ort === 'neu' || ort === 'vokabeln') { k.titel = 'VocabLab'; k.text = 'Die Person ist im VocabLab und will Vokabeln oder Begriffe lernen.'; }
    else if (ort === 'pruefungen' || ort === 'pruefung-neu') { k.titel = 'ExamLab'; k.neuArt = 'pruefung'; k.text = `Die Person bereitet sich auf ${LL.t('eine Klassenarbeit oder einen Test', 'eine Prüfung')} vor.`; }
    else if (ort === 'material') { k.titel = 'Material'; k.text = 'Die Person ist bei ihrem Material (Skripte, Arbeitsblätter, Fotos).'; }
    /* Offene Liste zum Bearbeiten (neues Set oder Set bearbeiten): Karten kommen als Zeilen hinein */
    if (LL.editorDazu && document.contains(LL.editorDazu.el)) { k.ziel = {art: 'editor'}; if (!k.titel || k.titel === 'VocabLab') k.titel = 'Neue Liste'; }
    return k;
  };

  const vorschlaege = k => k.ziel && (k.ziel.art === 'set' || k.ziel.art === 'editor') ? ['Mach mir 10 neue Wörter, die dazu passen', 'Erklär mir die schwierigsten Wörter', 'Bilde Beispielsätze mit diesen Wörtern']
    : k.ziel && k.ziel.art === 'pruefung' ? ['Mach Karteikarten zu den Themen', 'Erklär mir das Thema einfach', 'Stell mir eine Übungsfrage']
    : k.matIds.length ? ['Fass das Material kurz zusammen', 'Mach Karteikarten aus dem Material', 'Was sind die wichtigsten Begriffe?']
    : k.neuArt === 'pruefung' ? ['Hilf mir, einen Lernplan zu machen', 'Mach Karteikarten zu einem Thema'] : ['Mach mir ein Vokabelset zu einem Thema', 'Wie lerne ich Vokabeln am besten?'];

  /* ---------- Material als Text ---------- */
  const materialText = ids => {
    let t = ids.length ? LL.lc.pakete(ids, 1e9).map(p => p.text).join('\n\n') : '';
    const gekuerzt = t.length > MAX_MATERIAL; if (gekuerzt) t = t.slice(0, MAX_MATERIAL) + '\n[… gekürzt]';
    return {text: t, gekuerzt};
  };

  /* ---------- Neues Material direkt im Chat ---------- */
  const textMaterial = async () => {
    const t = await LL.dialog({titel: 'Text einfügen', html: `<label class="feld"><span>Name (freiwillig)</span><input id="kc-mname" placeholder="z. B. Bio – Die Zelle"></label><label class="feld"><span>Text</span><textarea id="kc-mtext" rows="8" placeholder="Text aus Skript, Arbeitsblatt oder Webseite hier einfügen"></textarea></label>`,
      knoepfe: [{text: 'Abbrechen', wert: false}, {text: 'Übernehmen', art: 'haupt', wert: d => ({n: $('#kc-mname', d).value.trim(), t: $('#kc-mtext', d).value.trim()})}]});
    if (!t || !t.t) return null;
    const m = {id: neueId(), name: t.n || `Text vom ${new Date().toLocaleDateString(LL.loc())}`, art: 'Text', groesse: t.t.length, bereich: '', erstellt: Date.now(), hinweise: [], seiten: [{nr: 1, art: 'Text', text: t.t}]};
    LL.d.material.push(m); LL.merke('material'); return [m.id];
  };
  const dateiMaterial = async (foto, melde) => {
    const dateien = await LL.waehleDatei(foto ? 'image/*' : LL.ARTEN, !foto, foto); if (!dateien || !dateien.length) return null;
    const ids = []; const sprachen = (LL.d.profil.ocr || 'deu+eng').split('+');
    for (const d of dateien) {
      melde(d.name || 'Foto', 'Wird gelesen', 0);
      try {
        const erg = await LL.lesen(d, {sprachen, signal: {}, melde: (t, p) => melde(d.name || 'Foto', t, p)});
        const id = neueId(); LL.d.material.push({id, name: erg.name, art: erg.art, groesse: erg.groesse, bereich: '', erstellt: Date.now(), hinweise: erg.hinweise, seiten: erg.seiten.map(s => ({nr: s.nr, art: s.art, name: s.name, text: s.text, ueber: s.ueber, ocr: s.ocr || false, leer: s.leer}))});
        LL.merke('material'); ids.push(id);
      } catch (e) { LL.dialog({titel: 'Das ging nicht', text: `${d.name || 'Foto'}: ${LL.lesenFehler(e)}`}); }
    }
    melde(null); setTimeout(() => LL.ocrEnde && LL.ocrEnde(), 60000);
    return ids;
  };

  /* ---------- Prompt ---------- */
  const prompt = (g, frage) => {
    const pr = LL.d.profil || {}; const mt = materialText(g.matIds);
    return `Du bist der KI-Helfer in der Lern-App OpenLab. ${LL.schule() ? `Die Person geht zur Schule${pr.klasse ? ` (Klasse ${pr.klasse})` : ''}. Schreib einfach, freundlich und kurz.` : 'Die Person studiert. Schreib klar und knapp.'}
Antworte in der Sprache, in der die Person schreibt. Hilf beim Lernen: erklären, abfragen, zusammenfassen, Karten vorschlagen. Schreib keine fertigen Hausaufgaben, Referate oder Hausarbeiten zum Abgeben und gib keine Noten. Wenn du etwas nicht sicher weißt, sag es.
SO HILFST DU WIE EINE GUTE LEHRKRAFT:
- Erklären: in kleinen Schritten, vom Einfachen zum Schweren, Fachbegriffe erst erklären, dann benutzen; ein konkretes Beispiel, am liebsten aus dem Material; am Ende eine kurze Frage, mit der die Person prüfen kann, ob sie es verstanden hat.
- Abfragen: immer nur EINE Frage, dann auf die Antwort warten; danach kurz sagen, was stimmt und was fehlt, und die nächste Frage stellen. Schwierigkeit langsam steigern, Fehler später noch einmal aufgreifen.
- Zusammenfassen: das Wichtigste zuerst, gegliedert, mit Fachbegriffen; typische Denkfehler kurz nennen.
- Mit Material: nur, was im Material steht, mit Stelle in eckigen Klammern; wenn das Material etwas nicht hergibt, sag das deutlich.

WO DIE PERSON GERADE IST:
${g.k.text || 'In der App OpenLab.'}
${mt.text ? `\nMATERIAL DER PERSON (stütze dich darauf, nenne bei Bedarf die Stelle in eckigen Klammern):\n${mt.text}\n` : ''}
KARTEN: Wenn du Vokabeln oder Karteikarten vorschlägst, schreib sie zusätzlich in genau so einen Block, eine Karte pro Zeile, höchstens 40:
\`\`\`karten ${g.k.links ? '' : 'de-de'}
Vorderseite | Rückseite
\`\`\`
${g.k.links ? `Links steht ${g.k.links}, rechts ${g.k.rechts}.` : 'Vorne ein Begriff oder eine Frage, hinten die kurze Antwort. Hinter „karten“ stehen die Sprachen von vorne und hinten als Kürzel: de-de für Fachbegriffe mit Erklärung, en-de für Englisch–Deutsch, fr-de für Französisch–Deutsch usw.'} Keine Kopfzeile, keine Nummern.
${g.nachrichten.length ? `\nBISHERIGER CHAT:\n${g.nachrichten.slice(-10).map(n => (n.wer === 'ich' ? 'Person: ' : 'KI: ') + n.text.slice(0, 3000)).join('\n')}\n` : ''}
NEUE NACHRICHT DER PERSON:
${frage}`;
  };

  /* ---------- Karten aus der Antwort ---------- */
  const BLOCK = /```karten[^\n]*\n([\s\S]*?)(?:```|$)/i;
  const kartenAus = text => { const m = String(text).match(BLOCK); if (!m) return [];
    return m[1].split('\n').map(z => { const i = z.indexOf('|'); if (i < 0) return null; return [z.slice(0, i).replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim(), z.slice(i + 1).trim()]; })
      .filter(p => p && p[0] && p[1] && !/^vorderseite$/i.test(p[0])).slice(0, 100); };
  const ohneBlock = text => String(text).replace(BLOCK, '').replace(/```[a-z]*\s*\n?LERNCODE\s*\d[\s\S]*?(?:\nENDE\b[^\n]*\n?```|```|$)/, '').replace(/LERNCODE\s*\d[\s\S]*?(?:\nENDE\b[^\n]*|$)/, '').replace(/\n{3,}/g, '\n\n').trim();
  const sprachenAus = text => { const m = String(text).match(/```karten[ \t]+([a-z]{2,3})-([a-z]{2,3})/i); return m && LL.SPRACHEN[m[1].toLowerCase()] && LL.SPRACHEN[m[2].toLowerCase()] ? [m[1].toLowerCase(), m[2].toLowerCase()] : null; };
  const istLerncode = text => /LERNCODE\s*\d/.test(text) && LL.lc && LL.lc.lesen(text).eintraege.length > 0;
  const zeigeText = text => LL.reich(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

  const uebernehmen = async (g, karten, wohin, spr) => {
    if (wohin === 'editor') { const n = LL.editorDazu && document.contains(LL.editorDazu.el) ? LL.editorDazu.dazu(karten) : 0; LL.meldung(n ? `${mehrzahl(n, 'Zeile', 'Zeilen')} eingefügt. Prüf sie und tipp dann auf Speichern.` : 'Diese Wörter stehen schon in der Liste.', n ? 'gut' : ''); return; }
    let n = 0; const mat = g.matIds.map(id => LL.d.material.find(m => m.id === id)).filter(Boolean)[0];
    const neuTitel = mat ? mat.name.replace(/\.[a-z0-9]{2,5}$/i, '') : `Aus dem KI-Chat (${new Date().toLocaleDateString(LL.loc())})`;
    if (wohin === 'set' || wohin === 'neuesSet') {
      let s = wohin === 'set' ? g.k.ziel.s : null;
      if (!s) { s = {id: neueId(), titel: neuTitel, sprache: spr ? spr[0] : 'de', sprache2: spr ? spr[1] : 'de', erstellt: Date.now(), karten: []}; LL.d.sets.push(s); }
      const da = new Set(s.karten.map(x => glatt(x.a))); karten.forEach(([a, b]) => { if (da.has(glatt(a))) return; da.add(glatt(a)); s.karten.push({id: neueId(), a: a.slice(0, 500), b: b.slice(0, 500), satz: ''}); n++; });
      LL.merke('sets'); geaendert = true;
      if (wohin === 'neuesSet') { zu(); LL.gehe('set/' + s.id); LL.meldung(`${mehrzahl(n, 'Karte', 'Karten')} als neues Set gespeichert. Titel und Sprache kannst du unter „Bearbeiten“ ändern.`, 'gut', {text: 'Jetzt üben', tun: () => LL.gehe(`ueben/${s.id}/mix`), dauer: 8000}); return; }
      if (n) { const sid = s.id; LL.meldung(`${mehrzahl(n, 'Karte', 'Karten')} übernommen.`, 'gut', {text: 'Jetzt üben', tun: () => { zu(); LL.gehe(`ueben/${sid}/mix`); }, dauer: 8000}); return; }
    } else {
      let p = wohin === 'pruefung' ? g.k.ziel.p : null; let th = wohin === 'pruefung' ? g.k.ziel.th : null;
      if (!p) { p = {id: neueId(), titel: neuTitel, bereich: '', datum: '', material: g.matIds.slice(), themen: [], aufgaben: [], erstellt: Date.now()}; LL.d.pruefungen = LL.d.pruefungen || []; LL.d.pruefungen.push(p); }
      if (!th) th = p.themen.find(t => t.titel === 'Aus dem KI-Chat') || (p.themen.length === 1 ? p.themen[0] : null);
      if (!th) { th = {id: neueId(), titel: 'Aus dem KI-Chat', einschaetzung: '', stichpunkte: [], checkliste: [], quellen: []}; p.themen.push(th); }
      const da = new Set(p.aufgaben.filter(a => a.typ === 'karte' && a.vorne).map(a => glatt(a.vorne.text)));
      karten.forEach(([a, b]) => { if (da.has(glatt(a))) return; da.add(glatt(a)); p.aufgaben.push({id: neueId(), typ: 'karte', thema: th.id, vorne: {text: a.slice(0, 1000)}, hinten: {text: b.slice(0, 2000)}, quelle: {t: 'KI-Chat'}}); n++; });
      LL.merke('pruefungen'); geaendert = true;
      const pid = p.id;
      if (wohin === 'neuePruefung') { zu(); LL.gehe('pruefung/' + pid); LL.meldung(`${mehrzahl(n, 'Karte', 'Karten')} in einer neuen ${LL.t('Arbeit', 'Prüfung')} gespeichert.`, 'gut', {text: 'Jetzt üben', tun: () => LL.gehe(`pueben/${pid}/karte`), dauer: 8000}); return; }
      if (n) { LL.meldung(`${mehrzahl(n, 'Karte', 'Karten')} übernommen.`, 'gut', {text: 'Jetzt üben', tun: () => { zu(); LL.gehe(`pueben/${pid}/karte`); }, dauer: 8000}); return; }
    }
    LL.meldung('Diese Karten gibt es schon.');
  };

  /* ---------- Chat-Fenster ---------- */
  const zu = () => {
    if (!blatt) return; const b = blatt; blatt = null; b.classList.add('weg'); setTimeout(() => b.remove(), 200);
    document.removeEventListener('keydown', taste);
    if (geaendert) { geaendert = false; LL.zeigen(); }
  };
  const taste = e => { if (e.key === 'Escape' && blatt && !document.querySelector('.dialog-hg')) zu(); };

  const oeffnen = () => {
    const a = LL.aktuell(); if (!a) return; const k = kontext(a.name, a.args);
    let g = gespraeche.get(k.id); if (!g) { g = {k, nachrichten: [], matIds: k.matIds.slice()}; gespraeche.set(k.id, g); } else g.k = k;
    const mitKi = LL.ki && LL.ki.bereit();
    blatt = document.createElement('div'); blatt.className = 'kc-hg';
    blatt.innerHTML = `<section class="kc-blatt" role="dialog" aria-modal="true" aria-label="KI-Helfer">
      <header class="kc-kopf"><span class="kc-ic">${LL.icon('gluehbirne')}</span><div><b>KI-Helfer</b><small class="leise">${esc(k.titel || 'OpenLab')}</small></div><button class="kn-icon" data-zu aria-label="Schließen">${LL.icon('zu')}</button></header>
      <div class="kc-mat" data-mat></div>
      <div class="kc-liste" data-liste aria-live="polite"></div>
      <form class="kc-eingabe" data-form><label class="nur-sr" for="kc-text">Deine Nachricht</label><textarea id="kc-text" rows="1" placeholder="${mitKi ? 'Frag etwas …' : 'Deine Frage …'}"></textarea>
        ${mitKi ? `<button class="kn haupt kc-senden" aria-label="Senden">${LL.icon('weiter')}</button>` : `<button class="kn haupt kc-senden" data-kopie aria-label="Für deine KI-App kopieren">${LL.icon('einfuegen')}</button>`}</form>
      ${mitKi ? '' : '<div class="kc-ohne"><button class="kn klein" data-antwort>Antwort aus der KI-App einfügen</button></div>'}
    </section>`;
    document.body.appendChild(blatt); document.addEventListener('keydown', taste);
    const liste = $('[data-liste]', blatt), feld = $('#kc-text', blatt);

    const matZeichnen = () => {
      const m = g.matIds.map(id => LL.d.material.find(x => x.id === id)).filter(Boolean);
      $('[data-mat]', blatt).innerHTML = `${m.map(x => `<span class="kc-chip">${LL.icon('datei')}<span>${esc(x.name)}</span><button type="button" data-mat-weg="${x.id}" aria-label="${esc(x.name)} entfernen">${LL.icon('zu')}</button></span>`).join('')}
        <button type="button" class="kc-chip plus" data-mat-plus>${LL.icon('plus')}<span>${m.length ? 'Material' : 'Material dazunehmen'}</span></button>${g.lade ? `<div class="kc-lade"><b translate="no">${esc(g.lade.name)}</b> <span class="leise">${esc(g.lade.text)}${g.lade.p ? ` – ${Math.round(g.lade.p * 100)} %` : ''}</span><div class="lade-balken"><span></span></div></div>` : ''}`;
    };
    const zeichnen = () => {
      const kopf = !mitKi ? `<div class="kc-info">${LL.icon('gluehbirne')}<p><b>So geht's:</b> Schreib deine Frage und tipp auf ${LL.icon('einfuegen')}. Die Frage wird mit allem Nötigen kopiert. Füg sie in deine KI-App ein (ChatGPT, Gemini, Claude …) und die Antwort hier wieder ein.${LL.CLAUDE_LINK && !LL.claude ? ` Ohne Kopieren: <a href="${LL.CLAUDE_LINK}" target="_blank" rel="noopener">In Claude öffnen</a> (mit deinem Claude-Konto).` : ''}</p></div>`
        : !g.nachrichten.length ? `<div class="kc-info">${LL.icon('gluehbirne')}<p>${k.ziel ? `Ich kenne ${esc(k.titel)}${g.matIds.length ? ' und dein Material' : ''}.` : g.matIds.length ? 'Ich kenne dein Material.' : 'Hallo!'} Frag mich etwas oder lass dir Karten machen. ${LL.claude ? 'Das läuft über dein Claude-Konto, OpenLab kostet nichts.' : `Kosten zahlst du direkt bei ${esc(LL.ki.name())}, nicht bei OpenLab.`} Keine Namen, nichts Privates.</p></div>` : '';
      liste.innerHTML = kopf + g.nachrichten.map((n, i) => {
        if (n.wer === 'ich') return `<div class="kc-msg ich">${esc(n.text).replace(/\n/g, '<br>')}</div>`;
        const kt = kartenAus(n.text); const ziel = k.ziel;
        const knoepfe = kt.length ? (ziel && ziel.art === 'editor' ? [['editor', 'In die Liste einfügen']] : ziel && ziel.art === 'set' ? [['set', 'Zum Set hinzufügen']] : ziel && ziel.art === 'pruefung' ? [['pruefung', ziel.th ? 'Zum Thema hinzufügen' : `Zur ${LL.t('Arbeit', 'Prüfung')} hinzufügen`]]
          : k.neuArt === 'pruefung' ? [['neuePruefung', `Neue ${LL.t('Arbeit', 'Prüfung')}`], ['neuesSet', 'Neues Set']] : [['neuesSet', 'Als neues Set'], ['neuePruefung', `Als neue ${LL.t('Arbeit', 'Prüfung')}`]]) : [];
        return `<div class="kc-msg ki">${zeigeText(ohneBlock(n.text)) || '<span class="leise">Hier sind die Karten:</span>'}
          ${istLerncode(n.text) ? `<div class="kc-karten"><b>Lerncode erkannt</b><p class="leise klein">Die App kann daraus Karten und Aufgaben machen – mit Vorschau.</p><div class="kn-reihe"><button type="button" class="kn haupt klein" data-lerncode="${i}">${LL.icon('haken')} Lerncode übernehmen</button></div></div>` : ''}
          ${kt.length ? `<div class="kc-karten"><b>${mehrzahl(kt.length, 'Karte', 'Karten')}</b><ul>${kt.slice(0, 40).map(([a, b]) => `<li><span>${esc(a)}</span><span class="leise">${esc(b)}</span></li>`).join('')}</ul>${kt.length > 40 ? `<p class="leise klein">… und ${kt.length - 40} weitere</p>` : ''}
            <div class="kn-reihe">${knoepfe.map(([w, t], j) => `<button type="button" class="kn ${j ? '' : 'haupt'} klein" data-nimm="${i}" data-wohin="${w}">${LL.icon(j ? 'plus' : 'haken')} ${t}</button>`).join('')}</div></div>` : ''}</div>`;
      }).join('') + (g.denkt ? '<div class="kc-msg ki kc-denkt" aria-label="Die KI schreibt"><i></i><i></i><i></i></div>' : '')
        + (!g.nachrichten.length && !g.denkt && !g.matIds.length && !k.ziel ? `<div class="kc-start"><ol><li><b>Material rein:</b> Foto, Datei oder Text</li><li><b>Sag, was du willst:</b> Karten, Zusammenfassung, Erklärung</li><li><b>Übernehmen und üben</b></li></ol><button type="button" class="kn haupt gross breit" data-mat-plus>${LL.icon('plus')} Material dazunehmen</button></div>` : '')
        + (!g.nachrichten.length && !g.denkt && (g.matIds.length || k.ziel) ? `<div class="kc-vorschlaege">${vorschlaege({...k, matIds: g.matIds}).map(v => `<button type="button" class="chip" data-vorschlag="${esc(v)}">${esc(v)}</button>`).join('')}</div>` : '');
      const alle = liste.querySelectorAll('.kc-msg.ki'); const letzte = alle[alle.length - 1];
      liste.scrollTop = g.zumAnfang && letzte ? letzte.offsetTop - 12 : liste.scrollHeight; g.zumAnfang = false;
    };
    matZeichnen(); zeichnen();
    requestAnimationFrame(() => { if (matchMedia('(min-width: 900px)').matches) feld.focus(); });

    const senden = async text => {
      text = text.trim(); if (!text || g.denkt) return;
      const pr = prompt(g, text);
      if (!mitKi) { await LL.kiWeiter(pr, 'Frage'); g.offeneFrage = text; if (pr.length > 60000) LL.meldung('Die Frage ist mit dem Material sehr lang. Kostenlose KI-Apps schneiden sie vielleicht ab.', 'warn'); return; }
      g.nachrichten.push({wer: 'ich', text}); g.denkt = true; feld.value = ''; groesse(); zeichnen();
      const antwort = await LL.ki.senden(pr, {zweck: 'KI-Helfer', ausgabe: 3000, leise: true});
      g.denkt = false;
      if (antwort) { g.nachrichten.push({wer: 'ki', text: antwort}); g.zumAnfang = true; } else { g.nachrichten.pop(); feld.value = text; groesse(); }
      if (blatt) zeichnen();
    };
    const groesse = () => { feld.style.height = 'auto'; feld.style.height = Math.min(140, feld.scrollHeight) + 'px'; };
    feld.addEventListener('input', groesse);
    feld.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover: hover)').matches) { e.preventDefault(); senden(feld.value); } });
    $('[data-form]', blatt).addEventListener('submit', e => { e.preventDefault(); senden(feld.value); });

    blatt.addEventListener('click', async e => {
      if (e.target === blatt || e.target.closest('[data-zu]')) { zu(); return; }
      const v = e.target.closest('[data-vorschlag]'); if (v) { if (mitKi) senden(v.dataset.vorschlag); else { feld.value = v.dataset.vorschlag; groesse(); feld.focus(); } return; }
      const w = e.target.closest('[data-mat-weg]'); if (w) { g.matIds = g.matIds.filter(id => id !== w.dataset.matWeg); matZeichnen(); return; }
      if (e.target.closest('[data-mat-plus]')) {
        if (g.lade) return;
        const weg = await LL.dialog({titel: 'Material dazunehmen', html: `<p class="leise">Die App liest es auf deinem Gerät und legt es unter „Material“ ab.</p>
          <div class="kc-wege"><button type="button" class="kn gross" data-wert="foto">${LL.icon('kamera')} Foto machen</button><button type="button" class="kn gross" data-wert="datei">${LL.icon('datei')} Datei wählen</button><button type="button" class="kn gross" data-wert="text">${LL.icon('einfuegen')} Text einfügen</button>${LL.d.material.length ? `<button type="button" class="kn gross" data-wert="vorhanden">${LL.icon('liste')} Aus meinem Material</button>` : ''}</div>`, knoepfe: [{text: 'Abbrechen', wert: false}]});
        let neu = null;
        if (weg === 'text') neu = await textMaterial();
        else if (weg === 'foto' || weg === 'datei') neu = await dateiMaterial(weg === 'foto', (name, text, p) => { g.lade = name ? {name, text, p} : null; if (blatt) matZeichnen(); });
        else if (weg === 'vorhanden') {
          const wahl = await LL.dialog({titel: 'Aus meinem Material', html: `<div class="kc-matwahl">${LL.d.material.slice().reverse().map(m => `<label class="check-zeile"><input type="checkbox" value="${m.id}" ${g.matIds.includes(m.id) ? 'checked' : ''}><span>${esc(m.name)}</span></label>`).join('')}</div>`,
            knoepfe: [{text: 'Abbrechen', wert: false}, {text: 'Übernehmen', art: 'haupt', wert: d => [...d.querySelectorAll('.kc-matwahl input:checked')].map(x => x.value)}]});
          if (Array.isArray(wahl)) { g.matIds = wahl; neu = []; }
        }
        if (neu) { neu.forEach(id => { if (!g.matIds.includes(id)) g.matIds.push(id); }); if (!blatt) return; matZeichnen(); zeichnen();
          const mt = materialText(g.matIds); if (g.matIds.length && !mt.text) LL.meldung('Aus diesem Material konnte die App keinen Text lesen.', 'warn'); else if (mt.gekuerzt) LL.meldung('Das Material ist sehr lang. Nur der Anfang geht mit.', 'warn'); else if (neu.length) LL.meldung('Material ist dabei. Was soll die KI damit machen?', 'gut'); }
        return;
      }
      const lc = e.target.closest('[data-lerncode]'); if (lc) { const n = g.nachrichten[+lc.dataset.lerncode]; if (n) { LL.lcVorlage = n.text; zu(); LL.gehe('lerncode-einfuegen'); } return; }
      const nimm = e.target.closest('[data-nimm]'); if (nimm) { const n = g.nachrichten[+nimm.dataset.nimm]; if (n) await uebernehmen(g, kartenAus(n.text), nimm.dataset.wohin, sprachenAus(n.text)); return; }
      if (e.target.closest('[data-kopie]')) { e.preventDefault(); senden(feld.value); return; }
      if (e.target.closest('[data-antwort]')) {
        const t = await LL.dialog({titel: 'Antwort einfügen', html: `${g.offeneFrage || feld.value.trim() ? `<p class="leise klein">Zur Frage: „${esc((g.offeneFrage || feld.value.trim()).slice(0, 120))}“</p>` : ''}<label class="nur-sr" for="kc-antwort">Antwort der KI</label><textarea id="kc-antwort" rows="8" placeholder="Hier die ganze Antwort aus deiner KI-App einfügen"></textarea>`,
          knoepfe: [{text: 'Abbrechen', wert: false}, {text: 'Einfügen', art: 'haupt', wert: () => document.getElementById('kc-antwort').value}]});
        if (typeof t === 'string' && t.trim()) { g.nachrichten.push({wer: 'ich', text: g.offeneFrage || feld.value.trim() || '(Frage in der KI-App)'}, {wer: 'ki', text: t.trim()}); g.zumAnfang = true; g.offeneFrage = ''; feld.value = ''; groesse(); zeichnen(); }
      }
    });
  };
  LL.kiChat = {oeffnen};

  /* ---------- Knopf auf den passenden Seiten ---------- */
  LL.nachSeite = LL.nachSeite || [];
  LL.nachSeite.push((a, rahmen) => {
    if (blatt) { geaendert = false; zu(); }
    if (!a || a.def.vollbild || (LL.d.profil && LL.d.profil.kiChat === false)) return;
    if (!ORTE.includes(a.name + (a.args.length ? '/' : ''))) return;
    const b = document.createElement('button'); b.className = 'kc-knopf'; b.type = 'button'; b.setAttribute('aria-label', 'KI-Helfer öffnen');
    b.innerHTML = `${LL.icon('gluehbirne')}<span>KI-Helfer</span>`; b.onclick = oeffnen; rahmen.appendChild(b);
  });
}
