/* OpenLab – ExamLab: Aufgaben selbst anlegen, ohne KI.
   Karteikarte (Vorder- und Rückseite mit Text, Zeichnung oder Foto), offene Frage mit Stichpunkten,
   Multiple Choice, Reihenfolge, Sortieren, Fehler finden. Dazu die Fundstelle im Material. */
'use strict';
{
  const LL = window.LL, {esc, neueId, $, $$} = LL.u;

  /* Fotos verkleinern, damit der Speicher auf dem Gerät reicht */
  LL.bildVerkleinern = (datei, max = 1100) => new Promise((ok, nein) => {
    const url = URL.createObjectURL(datei); const img = new Image();
    img.onload = () => { const f = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', .82)); };
    img.onerror = () => { URL.revokeObjectURL(url); nein(new Error('Das Bild lässt sich in diesem Browser nicht öffnen.')); };
    img.src = url;
  });

  const zeilen = t => String(t || '').split('\n').map(x => x.replace(/^\s*(?:[-•*–]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  const leer = typ => ({karte: {vorne: {text: ''}, hinten: {text: ''}}, offen: {frage: '', stichpunkte: []}, mc: {frage: '', optionen: [{t: '', richtig: true}, {t: '', richtig: false}, {t: '', richtig: false}], erklaerung: ''}, reihenfolge: {frage: '', schritte: []}, sortieren: {frage: '', gruppen: [{name: '', begriffe: []}, {name: '', begriffe: []}]}, fehler: {aussage: '', stimmt: false, korrektur: '', erklaerung: ''}}[typ]);

  const editor = (el, p, a, neu) => {
    const T = LL.ex.TYPEN[a.typ]; let zf = null; /* offene Zeichenfläche: {seite, flaeche} */
    const mats = [...p.material, ...LL.d.material.map(m => m.id).filter(id => !p.material.includes(id))].map(id => LL.d.material.find(m => m.id === id)).filter(Boolean);
    a.quelle = a.quelle || null;

    const seiteHtml = (s, titel) => { const x = a[s]; return `<section class="karte" data-seite="${s}"><h2>${titel}</h2>
      <label class="nur-sr" for="t-${s}">${titel}: Text</label><textarea id="t-${s}" data-text rows="3" placeholder="${s === 'vorne' ? LL.t('Frage oder Begriff', 'Begriff, Frage oder Aufgabe') : LL.t('Antwort oder Erklärung', 'Antwort, Definition, Lösung')}">${esc(x.text || '')}</textarea>
      ${x.bild ? `<figure class="bild-vorschau"><img src="${x.bild}" alt="${x.art === 'foto' ? 'Foto' : 'Zeichnung'} auf der ${titel}"><button class="kn klein" data-bild-weg="${s}">${LL.icon('muell')} Bild entfernen</button></figure>` : ''}
      ${zf && zf.seite === s ? `<div data-zf></div><div class="kn-reihe"><button class="kn" data-zf-ab>Abbrechen</button><button class="kn haupt" data-zf-ok>Zeichnung übernehmen</button></div>`
        : `<div class="kn-reihe"><button class="kn" data-zeichnen="${s}">${LL.icon('stift')} ${x.bild && x.art !== 'foto' ? 'Neu zeichnen' : 'Mit der Hand'}</button><button class="kn" data-foto="${s}">${LL.icon('kamera')} Foto</button></div>`}
    </section>`; };

    const felder = () => {
      if (a.typ === 'karte') return seiteHtml('vorne', 'Vorderseite') + seiteHtml('hinten', 'Rückseite');
      if (a.typ === 'offen') return `<section class="karte"><label class="feld"><span>Frage</span><textarea data-frage rows="3" placeholder="${LL.t('z. B. Erkläre, warum …', 'z. B. Begründen Sie …')}">${esc(a.frage)}</textarea></label>
        <label class="feld"><span>Musterlösung in Stichpunkten</span><textarea data-stich rows="5" placeholder="Ein Stichpunkt pro Zeile">${esc((a.stichpunkte || []).join('\n'))}</textarea></label>
        <p class="leise klein">Beim Üben vergleichst du deine Antwort mit diesen Stichpunkten.</p></section>`;
      if (a.typ === 'mc') return `<section class="karte"><label class="feld"><span>Frage</span><textarea data-frage rows="2">${esc(a.frage)}</textarea></label>
        <p class="feld-titel">Antworten <small class="leise">(Haken = richtig)</small></p>
        <div class="mc-ed">${a.optionen.map((o, i) => `<div class="mc-zeile"><input type="checkbox" data-o-ok="${i}" ${o.richtig ? 'checked' : ''} aria-label="Antwort ${i + 1} ist richtig"><input data-o="${i}" value="${esc(o.t)}" placeholder="Antwort ${i + 1}" aria-label="Antwort ${i + 1}"><button class="kn-icon klein" data-o-weg="${i}" aria-label="Antwort ${i + 1} entfernen">${LL.icon('muell')}</button></div>`).join('')}</div>
        ${a.optionen.length < 6 ? `<button class="kn klein" data-o-neu>${LL.icon('plus')} Antwort</button>` : ''}
        <p class="leise klein">${LL.t('Tipp: Die falschen Antworten sollten auch gut klingen. Sonst ist es zu leicht.', 'Falsche Antworten sollten plausibel sein.')}</p>
        <label class="feld"><span>Erklärung (freiwillig)</span><textarea data-erkl rows="2">${esc(a.erklaerung || '')}</textarea></label></section>`;
      if (a.typ === 'reihenfolge') return `<section class="karte"><label class="feld"><span>Aufgabe</span><input data-frage value="${esc(a.frage)}" placeholder="z. B. Ordne die Schritte …"></label>
        <label class="feld"><span>Schritte in der richtigen Reihenfolge</span><textarea data-schritte rows="6" placeholder="Ein Schritt pro Zeile, der erste oben">${esc((a.schritte || []).join('\n'))}</textarea></label>
        <p class="leise klein">Mindestens 3 Schritte. Beim Üben werden sie gemischt.</p></section>`;
      if (a.typ === 'sortieren') return `<section class="karte"><label class="feld"><span>Aufgabe</span><input data-frage value="${esc(a.frage)}" placeholder="z. B. Ordne die Begriffe zu"></label>
        ${a.gruppen.map((g, i) => `<fieldset class="gruppe-ed"><legend>Gruppe ${i + 1}</legend><input data-g-name="${i}" value="${esc(g.name)}" placeholder="Name der Gruppe" aria-label="Name von Gruppe ${i + 1}">
          <textarea data-g-begriffe="${i}" rows="3" placeholder="Begriffe, einer pro Zeile" aria-label="Begriffe von Gruppe ${i + 1}">${esc(g.begriffe.join('\n'))}</textarea>${a.gruppen.length > 2 ? `<button class="kn klein" data-g-weg="${i}">${LL.icon('muell')} Gruppe entfernen</button>` : ''}</fieldset>`).join('')}
        ${a.gruppen.length < 4 ? `<button class="kn klein" data-g-neu>${LL.icon('plus')} Gruppe</button>` : ''}</section>`;
      if (a.typ === 'fehler') return `<section class="karte"><label class="feld"><span>Aussage</span><textarea data-aussage rows="3" placeholder="Eine Aussage, die stimmt oder einen Fehler enthält">${esc(a.aussage)}</textarea></label>
        <div class="chips" role="radiogroup" aria-label="Stimmt die Aussage?"><button class="chip" data-stimmt="1" role="radio" aria-checked="${!!a.stimmt}" aria-pressed="${!!a.stimmt}">Die Aussage stimmt</button><button class="chip" data-stimmt="0" role="radio" aria-checked="${!a.stimmt}" aria-pressed="${!a.stimmt}">Sie enthält einen Fehler</button></div>
        ${a.stimmt ? '' : `<label class="feld"><span>So ist es richtig</span><textarea data-korrektur rows="2">${esc(a.korrektur || '')}</textarea></label>`}
        <label class="feld"><span>Erklärung (freiwillig)</span><textarea data-erkl rows="2">${esc(a.erklaerung || '')}</textarea></label></section>`;
      return '';
    };
    const quelleHtml = () => { const m = a.quelle && mats.find(x => x.id === a.quelle.m); return mats.length ? `<section class="karte"><h2>Fundstelle <small class="leise">(freiwillig)</small></h2><div class="feld-reihe">
      <label class="feld"><span>Datei</span><select data-q-m><option value="">Ohne</option>${mats.map(x => `<option translate="no" value="${x.id}" ${m === x ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      ${m ? `<label class="feld"><span>Stelle</span><select data-q-s><option value="">Ganze Datei</option>${m.seiten.map(s => `<option value="${s.nr}" ${a.quelle.s === s.nr ? 'selected' : ''}>${esc(LL.materialLabel(s))}</option>`).join('')}</select></label>` : ''}</div></section>` : ''; };

    const zeichne = () => {
      if (zf && zf.flaeche) zf.flaeche.weg();
      el.innerHTML = `<p class="leise">${LL.icon(T.icon)} ${T.name} · ${esc(T.info())}</p>
        <section class="karte"><label class="feld"><span>Thema</span><select data-thema>${p.themen.map(t => `<option translate="no" value="${t.id}" ${t.id === a.thema ? 'selected' : ''}>${esc(t.titel)}</option>`).join('')}</select></label></section>
        ${felder()}${quelleHtml()}
        <div class="unten-fest">${neu ? '' : `<button class="kn gefahr" data-loeschen>${LL.icon('muell')}<span class="nur-sr">Aufgabe löschen</span></button>`}<button class="kn" data-abbruch>Abbrechen</button><button class="kn haupt gross" data-speichern>Speichern</button></div>`;
      if (zf) { const box = $('[data-zf]', el); zf.flaeche = LL.schreibflaeche(box, {grund: 'leer', hoehe: 240}); box.scrollIntoView({block: 'center'}); }
    };
    /* Eingaben ins Objekt übernehmen */
    const lesen = () => {
      const v = s => { const x = $(s, el); return x ? x.value : undefined; };
      a.thema = v('[data-thema]') || a.thema;
      if (a.typ === 'karte') ['vorne', 'hinten'].forEach(s => { a[s].text = $(`[data-seite="${s}"] [data-text]`, el).value.trim(); });
      if (v('[data-frage]') !== undefined) a.frage = v('[data-frage]').trim();
      if (a.typ === 'offen') a.stichpunkte = zeilen(v('[data-stich]'));
      if (a.typ === 'mc') a.optionen = a.optionen.map((o, i) => { const t = v(`[data-o="${i}"]`).trim(), richtig = $(`[data-o-ok="${i}"]`, el).checked; /* Claudes Erklärung „warum falsch“ bleibt nur, solange die Antwort gleich und falsch bleibt */ return Object.assign({t, richtig}, o.warum && o.t === t && !richtig ? {warum: o.warum} : {}); });
      if (a.typ === 'reihenfolge') a.schritte = zeilen(v('[data-schritte]'));
      if (a.typ === 'sortieren') a.gruppen = a.gruppen.map((g, i) => ({name: v(`[data-g-name="${i}"]`).trim(), begriffe: zeilen(v(`[data-g-begriffe="${i}"]`))}));
      if (a.typ === 'fehler') { a.aussage = v('[data-aussage]').trim(); if (!a.stimmt) a.korrektur = v('[data-korrektur]').trim(); }
      if (v('[data-erkl]') !== undefined) a.erklaerung = v('[data-erkl]').trim();
      /* Fundstelle: wechselt die Datei, gilt die alte Seitenwahl nicht mehr */
      const qm = v('[data-q-m]'); if (qm !== undefined) { const qs = v('[data-q-s]'); a.quelle = qm ? {m: qm, s: a.quelle && a.quelle.m === qm && qs ? +qs : null} : (a.quelle && a.quelle.t && !a.quelle.m ? {t: a.quelle.t} : null); }
    };
    const pruefen = () => {
      if (a.typ === 'karte' && !LL.ex.brauchbar(a)) return 'Vorder- und Rückseite brauchen Text, eine Zeichnung oder ein Foto.';
      if (a.typ === 'offen' && !a.frage) return 'Schreib eine Frage auf.';
      if (a.typ === 'mc') { if (!a.frage) return 'Schreib eine Frage auf.'; const o = a.optionen.filter(x => x.t); if (o.length < 2) return 'Es braucht mindestens zwei Antworten.'; if (!o.some(x => x.richtig)) return 'Setz bei mindestens einer Antwort den Haken für „richtig“.'; if (o.every(x => x.richtig)) return 'Mindestens eine Antwort sollte falsch sein.'; }
      if (a.typ === 'reihenfolge' && a.schritte.length < 3) return 'Es braucht mindestens drei Schritte, jeder in einer eigenen Zeile.';
      if (a.typ === 'sortieren') { const g = a.gruppen.filter(x => x.name && x.begriffe.length); if (g.length < 2) return 'Es braucht mindestens zwei Gruppen mit Namen und Begriffen.'; const alle = g.flatMap(x => x.begriffe.map(b => b.toLowerCase())); if (new Set(alle).size < alle.length) return 'Ein Begriff steht in mehreren Gruppen. Jeder Begriff darf nur einmal vorkommen.'; }
      if (a.typ === 'fehler') { if (!a.aussage) return 'Schreib eine Aussage auf.'; if (!a.stimmt && !a.korrektur) return 'Schreib auf, wie es richtig heißt.'; }
      return '';
    };

    el.addEventListener('click', async e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.zeichnen) { lesen(); zf = {seite: t.dataset.zeichnen}; zeichne(); }
      if (t.hasAttribute('data-zf-ab')) { lesen(); zf.flaeche.weg(); zf = null; zeichne(); }
      if (t.hasAttribute('data-zf-ok')) { lesen(); if (zf.flaeche.leer()) { LL.meldung('Die Fläche ist noch leer.'); return; } a[zf.seite].bild = zf.flaeche.bild(1000); a[zf.seite].art = 'zeichnung'; zf.flaeche.weg(); zf = null; zeichne(); }
      if (t.dataset.foto) { lesen(); const s = t.dataset.foto; const [f] = await LL.waehleDatei('image/*'); if (!f) return; try { a[s].bild = await LL.bildVerkleinern(f); a[s].art = 'foto'; zeichne(); } catch (x) { LL.dialog({titel: 'Das ging nicht', text: x.message}); } }
      if (t.dataset.bildWeg) { lesen(); delete a[t.dataset.bildWeg].bild; delete a[t.dataset.bildWeg].art; zeichne(); }
      if (t.hasAttribute('data-o-neu')) { lesen(); a.optionen.push({t: '', richtig: false}); zeichne(); $(`[data-o="${a.optionen.length - 1}"]`, el).focus(); }
      if (t.dataset.oWeg) { lesen(); if (a.optionen.length <= 2) { LL.meldung('Es braucht mindestens zwei Antworten.'); return; } a.optionen.splice(+t.dataset.oWeg, 1); zeichne(); }
      if (t.hasAttribute('data-g-neu')) { lesen(); a.gruppen.push({name: '', begriffe: []}); zeichne(); }
      if (t.dataset.gWeg) { lesen(); a.gruppen.splice(+t.dataset.gWeg, 1); zeichne(); }
      if (t.dataset.stimmt) { lesen(); a.stimmt = t.dataset.stimmt === '1'; zeichne(); }
      if (t.hasAttribute('data-abbruch')) { if (zf) zf.flaeche.weg(); history.back(); }
      if (t.hasAttribute('data-loeschen') && await LL.bestaetigen('Aufgabe löschen?', 'Die Aufgabe und ihr Lernstand werden gelöscht.', 'Löschen', 'gefahr')) { LL.wh.vergiss(LL.ex.key(p, a)); p.aufgaben = p.aufgaben.filter(x => x.id !== a.id); LL.merke('pruefungen'); LL.gehe(`thema/${p.id}/${a.thema}`, true); }
      if (t.hasAttribute('data-speichern')) {
        lesen(); if (zf && !zf.flaeche.leer() && !await LL.bestaetigen('Zeichnung übernehmen?', 'Du hast noch eine Zeichnung offen.', 'Übernehmen')) return;
        if (zf && !zf.flaeche.leer()) { a[zf.seite].bild = zf.flaeche.bild(1000); a[zf.seite].art = 'zeichnung'; }
        const f = pruefen(); if (f) { LL.meldung(f, 'warn'); return; }
        if (a.typ === 'mc') a.optionen = a.optionen.filter(o => o.t); if (a.typ === 'sortieren') a.gruppen = a.gruppen.filter(g => g.name && g.begriffe.length);
        if (zf) { zf.flaeche.weg(); zf = null; }
        const alt = p.aufgaben.findIndex(x => x.id === a.id); if (alt >= 0) p.aufgaben[alt] = a; else p.aufgaben.push(a);
        LL.merke('pruefungen'); LL.meldung('Gespeichert.', 'gut');
        if (neu && await LL.dialog({titel: 'Gespeichert', text: `Noch eine Aufgabe der Art „${LL.ex.TYPEN[a.typ].name}“ zu diesem Thema anlegen?`, knoepfe: [{text: 'Fertig', wert: false}, {text: 'Noch eine', wert: true, art: 'haupt'}]})) { LL.gehe(`aufgabe-neu/${p.id}/${a.thema}/${a.typ}`, true); return; }
        LL.gehe(`thema/${p.id}/${a.thema}`, true);
      }
    });
    el.addEventListener('change', e => { if (e.target.matches('[data-q-m]')) { lesen(); zeichne(); } });
    zeichne();
    return {weg: () => { if (zf) zf.flaeche.weg(); }};
  };

  LL.seite('aufgabe-neu/', {
    vollbild: true, titel: a => 'Neu: ' + ((LL.ex.TYPEN[a[2]] || {}).name || 'Aufgabe'), zurueck: a => `thema/${a[0]}/${a[1]}`, hilfe: a => a[2] === 'karte' ? 'handkarte' : 'aufgabe',
    zeige: (el, [pid, tid, typ]) => { const p = LL.ex.von(pid); if (!p) { LL.gehe('pruefungen', true); return; }
      /* Aus dem Menü der Prüfung kommt nur die Prüfung: erst Thema, dann Art der Aufgabe wählen */
      if (!LL.ex.TYPEN[typ] || !p.themen.some(t => t.id === tid)) { (async () => {
        if (!p.themen.length) { LL.gehe('pruefung-inhalt/' + p.id, true); return; }
        const zurueck = () => LL.gehe('pruefung/' + p.id, true);
        const th = p.themen.length === 1 ? p.themen[0].id : await LL.dialog({titel: 'Zu welchem Thema?', html: `<div class="wege eng">${p.themen.map(t => `<button class="weg" data-wert="${t.id}">${LL.icon('liste')}<b>${LL.esc ? LL.esc(t.titel) : String(t.titel).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';')}</b></button>`).join('')}</div>`, knoepfe: [{text: 'Abbrechen', wert: null}]});
        if (!th) { zurueck(); return; }
        const w = await LL.dialog({titel: 'Neue Aufgabe', html: `<div class="wege eng">${Object.entries(LL.ex.TYPEN).map(([k, v]) => `<button class="weg" data-wert="${k}">${LL.icon(v.icon)}<b>${v.name}</b><span>${v.info()}</span></button>`).join('')}</div>`, knoepfe: [{text: 'Abbrechen', wert: null}]});
        if (w && LL.ex.TYPEN[w]) LL.gehe(`aufgabe-neu/${p.id}/${th}/${w}`, true); else zurueck();
      })(); return; } return editor(el, p, {id: neueId(), thema: tid, typ, ...JSON.parse(JSON.stringify(leer(typ)))}, true); }
  });
  LL.seite('aufgabe/', {
    vollbild: true, titel: 'Aufgabe bearbeiten', zurueck: a => { const p = LL.ex.von(a[0]); const x = p && p.aufgaben.find(y => y.id === a[1]); return x ? `thema/${a[0]}/${x.thema}` : 'pruefungen'; }, hilfe: 'aufgabe',
    zeige: (el, [pid, aid]) => { const p = LL.ex.von(pid); const a = p && p.aufgaben.find(x => x.id === aid); if (!a) { LL.gehe(p ? 'pruefung/' + pid : 'pruefungen', true); return; } return editor(el, p, JSON.parse(JSON.stringify(a)), false); }
  });
}
