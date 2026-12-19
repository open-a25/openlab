/* OpenLab – Material hochladen und lesen: Kamera, Bilder, PDF, Word, PowerPoint, Excel, Text, mehrere Dateien.
   Alles wird auf dem Gerät gelesen. Ladebalken mit Prozent, verständliche Meldungen. */
'use strict';
{
  const LL = window.LL, {esc, neueId, datum, groesse, mehrzahl, $} = LL.u;
  const OCR_WAHL = [['deu', 'Deutsch'], ['deu+eng', 'Deutsch und Englisch'], ['deu+fra', 'Deutsch und Französisch'], ['deu+spa', 'Deutsch und Spanisch'], ['deu+ita', 'Deutsch und Italienisch'], ['deu+lat', 'Deutsch und Latein'], ['deu+tur', 'Deutsch und Türkisch'], ['eng', 'Nur Englisch']];
  const bereiche = () => LL.schule() ? (LL.d.profil.faecher || []) : (LL.d.profil.module || []);
  const ARTSYMBOL = {PDF: 'datei', Word: 'datei', PowerPoint: 'datei', Excel: 'datei', Bild: 'kamera'};
  const NOMEN = {Seite: ['Seite', 'Seiten'], Folie: ['Folie', 'Folien'], Blatt: ['Blatt', 'Blätter'], Bild: ['Bild', 'Bilder']};
  const anzahl = seiten => { const n = NOMEN[seiten[0] && seiten[0].art] || ['Teil', 'Teile']; return mehrzahl(seiten.length, n[0], n[1]); };
  LL.materialLabel = s => s.art === 'Blatt' && s.name ? `Blatt „${s.name}“` : `${s.art === 'Text' ? 'Teil' : s.art} ${s.nr}`;

  /* Warteschlange über Seitenwechsel hinweg */
  const schlange = []; let laeuft = false;
  const zeigeSchlange = () => {
    const box = $('#schlange'); if (!box) return;
    box.innerHTML = schlange.map((x, i) => `<div class="lade ${x.status}">
      <div class="lade-kopf"><b translate="no">${esc(x.datei.name || 'Foto')}</b><span class="leise klein">${groesse(x.datei.size)}</span>
      ${x.status === 'laeuft' ? `<button class="kn-text" data-stopp="${i}">Abbrechen</button>` : x.status === 'wartet' ? `<button class="kn-text" data-raus="${i}">Entfernen</button>` : ''}</div>
      ${x.status === 'laeuft' || x.status === 'wartet' ? `<div class="fortschritt" role="progressbar" aria-valuemin="0" aria-valuemax="100" ${x.p != null ? `aria-valuenow="${Math.round(x.p * 100)}"` : ''} aria-label="${esc(x.text)}"><span class="${x.p == null ? 'unbestimmt' : ''}" style="width:${x.p == null ? 30 : Math.round(x.p * 100)}%"></span></div>
      <p class="klein">${esc(x.text)}${x.p != null && x.status === 'laeuft' ? ` – ${Math.round(x.p * 100)} %` : ''}</p>` : ''}
      ${x.status === 'fertig' ? `<p class="klein gut">${LL.icon('haken')} Gelesen: ${anzahl(x.erg.seiten)}. <a href="#/material/${x.id}">Ansehen</a></p>` : ''}
      ${x.status === 'fehler' ? `<p class="klein schlecht">${esc(x.text)}</p>` : ''}
    </div>`).join('');
  };
  const weiter = async () => {
    if (laeuft) return; const x = schlange.find(y => y.status === 'wartet'); if (!x) { setTimeout(() => LL.ocrEnde(), 60000); return; }
    laeuft = true; x.status = 'laeuft'; x.text = 'Wird geöffnet'; x.p = 0; zeigeSchlange();
    let letzte = 0;
    try {
      const erg = await LL.lesen(x.datei, {sprachen: x.sprachen, signal: x.signal, melde: (t, p) => { x.text = t; x.p = p; const j = Date.now(); if (j - letzte > 120 || p === 1) { letzte = j; zeigeSchlange(); } }});
      x.erg = erg; x.id = neueId();
      LL.d.material.push({id: x.id, name: erg.name, art: erg.art, groesse: erg.groesse, bereich: x.bereich || '', erstellt: Date.now(), hinweise: erg.hinweise, seiten: erg.seiten.map(s => ({nr: s.nr, art: s.art, name: s.name, text: s.text, ueber: s.ueber, ocr: s.ocr || false, leer: s.leer}))});
      LL.merke('material'); x.status = 'fertig';
    } catch (e) { x.status = 'fehler'; x.text = LL.lesenFehler(e); }
    laeuft = false; zeigeSchlange(); if ($('#material-liste')) zeigeListe(); weiter();
  };
  const dazu = (dateien) => {
    if (!dateien.length) return; const sprachen = ($('#ocr-sprache') ? $('#ocr-sprache').value : 'deu+eng').split('+'); const bereich = $('#mat-bereich') ? $('#mat-bereich').value : '';
    dateien.forEach(d => schlange.push({datei: d, status: 'wartet', text: 'Wartet', p: 0, sprachen, bereich, signal: {}}));
    zeigeSchlange(); weiter();
  };
  const zeigeListe = () => {
    const box = $('#material-liste'); if (!box) return; const m = [...LL.d.material].reverse();
    /* nach Fach gruppiert, ohne Fach zuletzt; darin das Neueste oben */
    const zeile = x => `<a class="set-zeile" href="#/material/${x.id}">${LL.icon(ARTSYMBOL[x.art] || 'datei')}<span><b translate="no">${esc(x.name)}</b><small class="leise">${esc(x.art)} · ${anzahl(x.seiten)} · ${datum(x.erstellt)}</small></span>${LL.icon('weiter')}</a>`;
    const fae = [...new Set(m.map(x => x.bereich || ''))].sort((a, b) => !a ? 1 : !b ? -1 : a.localeCompare(b, LL.loc()));
    box.innerHTML = m.length ? (fae.length > 1 || fae[0] ? fae.map(f => `<h3 class="mat-gruppe">${f ? `<span translate="no">${esc(f)}</span>` : LL.t('Ohne Fach', 'Ohne Modul')}</h3>${m.filter(x => (x.bereich || '') === f).map(zeile).join('')}`).join('') : m.map(zeile).join('')) : `<p class="leise">${LL.t('Noch kein Material. Lade oben etwas hoch.', 'Noch kein Material.')}</p>`;
  };

  LL.seite('material', {
    titel: 'Material', hilfe: 'material',
    zeige: el => {
      const b = bereiche(); const ocrWahl = LL.d.profil.ocr || 'deu+eng';
      el.innerHTML = `
        <section class="karte">
          <h2>${LL.t('Material hinzufügen', 'Material hinzufügen')}</h2>
          <p class="leise">${LL.t('Fotos, PDF, Word, PowerPoint, Excel oder Text. Du kannst mehrere auf einmal wählen.', 'PDF, DOCX, PPTX, XLSX, ODF, TXT/CSV und Bilder. Mehrfachauswahl möglich.')}</p>
          <div class="kn-reihe gross-kn">
            <button class="kn haupt gross" data-kamera>${LL.icon('kamera')} Foto machen</button>
            <button class="kn gross" data-dateien>${LL.icon('datei')} Dateien wählen</button>
          </div>
          <div class="ablage" data-ablage tabindex="-1">Oder Dateien hierher ziehen</div>
          <details class="optionen"><summary>Einstellungen zum Lesen</summary>
            <label class="feld"><span>Sprache im Text (für Fotos und Scans)</span><select id="ocr-sprache">${OCR_WAHL.map(([v, t]) => `<option value="${v}" ${v === ocrWahl ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
            ${b.length ? `<label class="feld"><span>${LL.t('Fach', 'Modul')}</span><select id="mat-bereich"><option value="">Ohne</option>${b.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>` : ''}
          </details>
          <p class="hinweis-klein">${LL.icon('schloss')} ${LL.t('Alles wird auf deinem Gerät gelesen. Nichts wird hochgeladen.', 'Verarbeitung lokal im Browser. Nichts wird hochgeladen.')}</p>
          <div id="schlange" aria-live="polite"></div>
        </section>
        ${LL.werkstatt ? LL.werkstatt.materialKnopf() : ''}
        <section class="karte"><h2>Dein Material</h2><div id="material-liste"></div></section>`;
      el.querySelector('[data-kamera]').onclick = async () => dazu(await LL.waehleDatei('image/*', false, true));
      el.querySelector('[data-dateien]').onclick = async () => dazu(await LL.waehleDatei(LL.ARTEN, true));
      $('#ocr-sprache').onchange = e => { LL.d.profil.ocr = e.target.value; LL.merke('profil'); };
      const ab = el.querySelector('[data-ablage]');
      ['dragenter', 'dragover'].forEach(n => ab.addEventListener(n, e => { e.preventDefault(); ab.classList.add('ueber'); }));
      ['dragleave', 'drop'].forEach(n => ab.addEventListener(n, () => ab.classList.remove('ueber')));
      ab.addEventListener('drop', e => { e.preventDefault(); dazu([...e.dataTransfer.files]); });
      el.addEventListener('click', e => {
        const s = e.target.closest('[data-stopp]'); if (s) { schlange[+s.dataset.stopp].signal.abbruch = true; s.disabled = true; s.textContent = 'Wird abgebrochen …'; }
        const r = e.target.closest('[data-raus]'); if (r) { schlange.splice(+r.dataset.raus, 1); zeigeSchlange(); }
      });
      zeigeSchlange(); zeigeListe();
    }
  });

  LL.seite('material/', {
    titel: 'Material', bereich: 'material', zurueck: 'material',
    zeige: (el, [id]) => {
      const m = LL.d.material.find(x => x.id === id); if (!m) { el.innerHTML = '<p>Dieses Material gibt es nicht mehr.</p>'; return; }
      const b = bereiche(); LL.eigenerTitel(m.name);
      const zeichne = (filter = '') => {
        const f = filter.trim().toLowerCase();
        const seiten = m.seiten.filter(s => !f || s.text.toLowerCase().includes(f));
        el.querySelector('#seiten').innerHTML = seiten.map(s => `<article class="seite-text ${s.leer ? 'leer' : ''}"><h3>${esc(LL.materialLabel(s))}${s.ocr ? ' <span class="marke-klein">Texterkennung</span>' : ''}</h3>${s.leer ? '<p class="leise">Kein lesbarer Text.</p>' : `<pre>${esc(s.text)}</pre>`}</article>`).join('') || '<p class="leise">Nichts gefunden.</p>';
      };
      el.innerHTML = `<section class="karte">
        <p class="leise">${esc(m.art)} · ${groesse(m.groesse)} · ${anzahl(m.seiten)} · gelesen am ${datum(m.erstellt)}</p>
        ${m.hinweise && m.hinweise.length ? `<ul class="hinweise">${m.hinweise.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
        ${b.length ? `<label class="feld"><span>${LL.t('Fach', 'Modul')}</span><select data-bereich><option value="">Ohne</option>${b.map(x => `<option ${x === m.bereich ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>` : ''}
        <div class="kn-reihe"><a class="kn haupt" href="#/neu/material/${m.id}">${LL.icon('vokabeln')} Vokabeln daraus machen</a>${m.seiten.reduce((n, x) => n + (x.text || '').length, 0) >= 600 ? `<a class="kn" href="#/kapitel/${m.id}">${LL.icon('liste')} Kapitel und Definitionen</a>` : ''}<a class="kn" href="#/lerncode-neu">${LL.icon('einfuegen')} Lerncode</a><button class="kn gefahr" data-loeschen>${LL.icon('muell')} Löschen</button></div>
      </section>
      <label class="feld suche"><span class="nur-sr">Im Text suchen</span><input type="search" placeholder="Im Text suchen" data-suche></label>
      <div id="seiten"></div>`;
      zeichne();
      el.querySelector('[data-suche]').oninput = e => zeichne(e.target.value);
      const bs = el.querySelector('[data-bereich]'); if (bs) bs.onchange = () => { m.bereich = bs.value; LL.merke('material'); };
      el.querySelector('[data-loeschen]').onclick = async () => { if (await LL.bestaetigen('Material löschen?', `„${m.name}“ wird von diesem Gerät gelöscht.`, 'Löschen', 'gefahr')) { LL.d.material = LL.d.material.filter(x => x.id !== m.id); LL.merke('material'); LL.gehe('material'); } };
    }
  });
}
