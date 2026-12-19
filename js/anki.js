/* OpenLab – Anki-Karten laden und als Anki-Datei mitnehmen (Schule und Studium).
   Unterstützt: Textexport aus Anki („Notizen als Text“, .txt/.tsv) und Anki-Pakete (.apkg/.colpkg):
   ältere (collection.anki2/.anki21, SQLite) und neuere (collection.anki21b, zusätzlich zstd-gepackt).
   Übernommen werden die ersten beiden Felder jeder Notiz als Vorder- und Rückseite. Lückentexte ({{c1::…}}) werden zu Karten.
   Nicht übernommen: Bilder, Töne, Lernstand und Planung aus Anki. Alles passiert auf dem Gerät. */
'use strict';
{
  const LL = window.LL, {esc, neueId, mehrzahl, glatt, $} = LL.u;
  const V = 'vendor/';

  const ohneHtml = t => { const d = document.createElement('div'); d.innerHTML = String(t).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li)>/gi, '\n').replace(/<img[^>]*>/gi, ' [Bild] ').replace(/\[sound:[^\]]*\]/g, ''); return (d.textContent || '').replace(/ /g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim(); };
  /* Lückentext: aus „Hauptstadt ist {{c1::Paris}}“ wird Vorderseite mit […] und Rückseite mit der Lösung */
  const luecke = t => {
    const nr = [...new Set([...t.matchAll(/\{\{c(\d+)::/g)].map(m => m[1]))];
    return nr.map(n => ({a: t.replace(new RegExp(`\\{\\{c${n}::(.*?)(?:::(.*?))?\\}\\}`, 'g'), (_, w, h) => `[${h || '…'}]`).replace(/\{\{c\d+::(.*?)(?:::.*?)?\}\}/g, '$1'),
      b: [...t.matchAll(new RegExp(`\\{\\{c${n}::(.*?)(?:::.*?)?\\}\\}`, 'g'))].map(m => m[1]).join(', ')}));
  };
  const ausFeldern = felder => {
    const f = felder.map(ohneHtml).filter((x, i) => i < 2 || x);
    if (/\{\{c\d+::/.test(f[0] || '')) return luecke(f[0]).map(k => Object.assign(k, {zusatz: f[1] || ''}));
    return f[0] && f[1] ? [{a: f[0], b: f[1]}] : [];
  };

  /* ---------- Textexport ---------- */
  const ausText = text => {
    const zeilen = text.replace(/^﻿/, '').split(/\r?\n/); let sep = '\t', html = true; const k = [];
    zeilen.forEach(z => {
      const kopf = z.match(/^#(\w+):(.*)$/); if (kopf) { if (kopf[1] === 'separator') sep = ({tab: '\t', comma: ',', semicolon: ';', pipe: '|', space: ' ', colon: ':'})[kopf[2].trim().toLowerCase()] || kopf[2].trim(); if (kopf[1] === 'html') html = kopf[2].trim() === 'true'; return; }
      if (!z.trim()) return;
      const teile = []; let akt = '', q = false;
      for (let i = 0; i < z.length; i++) { const c = z[i]; if (c === '"' && (akt === '' || q)) { if (q && z[i + 1] === '"') { akt += '"'; i++; } else q = !q; } else if (c === sep && !q) { teile.push(akt); akt = ''; } else akt += c; }
      teile.push(akt);
      k.push(...ausFeldern(html ? teile : teile.map(esc)));
    });
    return k;
  };

  /* ---------- Paket (.apkg / .colpkg) ---------- */
  const ausPaket = async datei => {
    if (LL.claude) throw new Error('Anki-Pakete (.apkg) gehen in der Claude-Version nicht. Exportiere den Stapel in Anki als Text (Datei → Exportieren → Notizen als Text) – das geht hier.');
    await LL.skript(V + 'jszip/jszip.min.js');
    const zip = await window.JSZip.loadAsync(datei);
    let roh = null, neu = false;
    if (zip.file('collection.anki21b')) { neu = true; await LL.skript(V + 'fzstd/fzstd.js'); roh = window.fzstd.decompress(new Uint8Array(await zip.file('collection.anki21b').async('uint8array'))); }
    else if (zip.file('collection.anki21')) roh = await zip.file('collection.anki21').async('uint8array');
    else if (zip.file('collection.anki2')) roh = await zip.file('collection.anki2').async('uint8array');
    else throw new Error('In der Datei ist keine Anki-Sammlung.');
    await LL.skript(V + 'sqljs/sql-wasm-browser.js');
    const SQL = await window.initSqlJs({locateFile: f => V + 'sqljs/' + f});
    const db = new SQL.Database(roh);
    try {
      const r = db.exec('select flds from notes');
      const notizen = r.length ? r[0].values.map(v => String(v[0]).split('\x1f')) : [];
      /* Neuere Anki-Versionen legen eine Hinweis-Notiz in die alte Sammlung, wenn das neue Format genutzt wird */
      if (!neu && notizen.length === 1 && /update to the latest|neueste Version|aktuelle Version/i.test(notizen[0].join(' '))) throw new Error('ALT');
      let medien = 0; try { medien = Object.keys(JSON.parse(await (zip.file('media') ? zip.file('media').async('string') : '{}'))).length; } catch (e) { medien = zip.file(/^\d+$/).length; }
      return {karten: notizen.flatMap(ausFeldern), notizen: notizen.length, medien, neu};
    } finally { db.close(); }
  };

  LL.seite('anki', {
    titel: 'Anki', bereich: 'mehr', zurueck: 'mehr', hilfe: 'anki',
    zeige: el => {
      let erg = null;
      const start = () => {
        el.innerHTML = `<section class="karte start-karte">${LL.szene('karte')}<h2>Karten aus Anki übernehmen</h2>
          <p class="leise">Wähl ein Anki-Paket (.apkg) oder einen Textexport (.txt). Übernommen werden Vorder- und Rückseite, auch Lückentexte.</p>
          <button class="kn haupt gross" data-wahl>${LL.icon('laden')} Datei wählen</button>
          <p class="leise klein">Nicht übernommen werden Bilder, Töne und dein Lernstand aus Anki. Die Datei verlässt dein Gerät nicht.</p></section>
          <section class="karte"><h2>Von OpenLab nach Anki</h2><p class="leise">Jedes Vokabelset und jede ${LL.t('Arbeit', 'Prüfung')} hat unten den Knopf <b>Für Anki speichern</b>. Die Datei öffnest du in Anki mit Datei → Importieren.</p></section>`;
      };
      const vorschau = () => {
        const k = erg.karten; const pr = LL.d.pruefungen || [];
        el.innerHTML = `<section class="karte"><h2>${mehrzahl(k.length, 'Karte', 'Karten')} gefunden</h2>
          <p class="leise klein">${erg.notizen != null ? `${mehrzahl(erg.notizen, 'Notiz', 'Notizen')} in „${esc(erg.name)}“` : esc(erg.name)}${erg.medien ? ` · ${mehrzahl(erg.medien, 'Bild oder Ton', 'Bilder oder Töne')} nicht übernommen` : ''}</p>
          <ul class="lc-liste">${k.slice(0, 8).map(x => `<li class="lc-zeile"><span></span><span class="lc-text"><b translate="no">${esc(x.a.slice(0, 120))}</b><small>${esc(x.b.slice(0, 160))}</small></span></li>`).join('')}</ul>${k.length > 8 ? `<p class="leise klein">… und ${k.length - 8} weitere</p>` : ''}</section>
          <section class="karte"><h2>Wohin?</h2>
            <div class="chips" role="radiogroup"><button class="chip" data-ziel="set" aria-pressed="true">Als Vokabelset</button><button class="chip" data-ziel="pruefung" aria-pressed="false">In eine ${LL.t('Arbeit', 'Prüfung')}</button></div>
            <div data-ort></div><button class="kn haupt gross" data-los>Übernehmen</button></section>`;
        const ort = z => { $('[data-ort]', el).innerHTML = z === 'set' ? `<label class="feld"><span>Name des Sets</span><input data-name value="${esc(erg.name.replace(/\.[a-z0-9]+$/i, ''))}"></label>${LL.sprachWahl({sprache: 'en', sprache2: 'de'})}`
          : `<label class="feld"><span>${LL.t('Arbeit', 'Prüfung')}</span><select data-p>${pr.map(p => `<option translate="no" value="${p.id}">${esc(p.titel)}</option>`).join('')}<option value="">Neu: ${esc(erg.name.replace(/\.[a-z0-9]+$/i, ''))}</option></select></label>`; if (z === 'set') LL.sprachWahlBinden($('[data-ort]', el)); el._ziel = z; };
        ort('set');
        el.onclick = e => {
          const b = e.target.closest('button'); if (!b) return;
          if (b.dataset.ziel) { el.querySelectorAll('[data-ziel]').forEach(x => x.setAttribute('aria-pressed', x === b)); ort(b.dataset.ziel); }
          if (b.hasAttribute('data-los')) {
            if (el._ziel === 'set') {
              const s = {id: neueId(), titel: $('[data-name]', el).value.trim() || 'Anki-Karten', erstellt: Date.now(), karten: []}; LL.sprachWahlLesen($('[data-ort]', el), s);
              const gesehen = new Set(); erg.karten.forEach(k => { const key = glatt(k.a) + '|' + glatt(k.b); if (gesehen.has(key)) return; gesehen.add(key); s.karten.push({id: neueId(), a: k.a.slice(0, 500), b: k.b.slice(0, 500)}); });
              LL.d.sets.push(s); LL.merke('sets'); LL.meldung(`${mehrzahl(s.karten.length, 'Karte', 'Karten')} übernommen.`, 'gut'); LL.gehe('set/' + s.id);
            } else {
              const zid = $('[data-p]', el).value; let p = pr.find(x => x.id === zid);
              if (!p) { p = {id: neueId(), titel: erg.name.replace(/\.[a-z0-9]+$/i, ''), bereich: '', datum: '', material: [], themen: [{id: neueId(), titel: 'Aus Anki', einschaetzung: '', stichpunkte: [], checkliste: [], quellen: []}], aufgaben: [], erstellt: Date.now()}; LL.d.pruefungen = pr; pr.push(p); }
              let th = p.themen.find(t => t.titel === 'Aus Anki'); if (!th) { th = {id: neueId(), titel: 'Aus Anki', einschaetzung: '', stichpunkte: [], checkliste: [], quellen: []}; p.themen.push(th); }
              let n = 0; erg.karten.forEach(k => { if (p.aufgaben.some(a => a.typ === 'karte' && a.vorne && glatt(a.vorne.text) === glatt(k.a))) return; p.aufgaben.push({id: neueId(), typ: 'karte', thema: th.id, vorne: {text: k.a.slice(0, 1000)}, hinten: {text: k.b.slice(0, 2000)}, quelle: {t: erg.name}}); n++; });
              LL.merke('pruefungen'); LL.meldung(`${mehrzahl(n, 'Karte', 'Karten')} übernommen.`, 'gut'); LL.gehe('pruefung/' + p.id);
            }
          }
        };
      };
      el.addEventListener('click', async e => {
        if (!e.target.closest('[data-wahl]')) return;
        const [f] = await LL.waehleDatei('.apkg,.colpkg,.txt,.tsv,text/plain'); if (!f) return;
        if (f.size > 200e6) { LL.meldung('Die Datei ist zu groß (über 200 MB).', 'warn'); return; }
        el.innerHTML = `<section class="karte mitte"><p>Wird gelesen …</p><div class="lade-balken"><span></span></div></section>`;
        try {
          erg = /\.(apkg|colpkg)$/i.test(f.name) ? await ausPaket(f) : {karten: ausText(await f.text())}; erg.name = f.name;
          if (!erg.karten.length) { LL.dialog({titel: 'Keine Karten gefunden', text: 'In der Datei stehen keine Karten mit Vorder- und Rückseite.'}); start(); return; }
          vorschau();
        } catch (x) {
          LL.dialog({titel: 'Das ging nicht', text: x.message === 'ALT' ? 'Diese Datei enthält nur einen Hinweis von Anki. Exportiere in Anki noch einmal und setz den Haken bei „Ältere Anki-Versionen unterstützen“ – oder nimm „Notizen als Text“.' : x.message === 'LADEN' ? 'Das Leseprogramm ließ sich nicht laden. Öffne die App einmal mit Internet.' : `Die Datei ließ sich nicht lesen. Versuch in Anki den Export „Notizen als Text“. (${x.message})`});
          start();
        }
      });
      start();
    }
  });
  /* Export nach Anki: Textdatei mit Kopfzeilen, die Anki ab Version 2.1.55 versteht (Datei → Importieren). */
  const ankiFeld = t => esc(String(t || '').trim()).replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
  LL.ankiExport = (name, paare) => {
    const gut = paare.filter(p => String(p[0] || '').trim() && String(p[1] || '').trim());
    if (!gut.length) { LL.dialog({titel: 'Nichts zum Mitnehmen', text: 'Es gibt noch keine Karten mit Vorder- und Rückseite in Textform.'}); return; }
    const deck = String(name || 'OpenLab').replace(/[\t\r\n#]+/g, ' ').trim() || 'OpenLab';
    const text = `#separator:tab\n#html:true\n#deck:${deck}\n` + gut.map(p => ankiFeld(p[0]) + '\t' + ankiFeld(p[1])).join('\n') + '\n';
    LL.speichereDatei(deck.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '-') + '-anki.txt', text);
    LL.meldung(`${mehrzahl(gut.length, 'Karte', 'Karten')} als Anki-Datei gespeichert.`, 'gut');
  };
  LL.ankiFrage = async (name, paare, weg) => {
    const w = await LL.dialog({titel: 'Für Anki speichern', html: `<p class="leise">Du bekommst eine Textdatei mit ${mehrzahl(paare.filter(p => p[0] && p[1]).length, 'Karte', 'Karten')}. In Anki: <b>Datei → Importieren</b> und die Datei wählen. Anki legt dafür den Stapel „${esc(name)}“ an.</p>${weg ? `<p class="leise klein">${esc(weg)}</p>` : ''}<p class="leise klein">Dein Lernstand aus OpenLab kommt nicht mit.</p>`, knoepfe: [{text: 'Abbrechen', wert: false}, {text: 'Datei speichern', wert: 'ja', art: 'haupt'}]});
    if (w === 'ja') LL.ankiExport(name, paare);
  };
  LL.hilfe.dazu({}, {anki: () => ({titel: 'Anki', schritte: [['datei', 'In Anki: Datei → Exportieren. Ein .apkg-Paket oder „Notizen als Text“.'], ['vorschau', `Hier die Datei wählen, Vorschau ansehen und als Set oder in eine ${LL.t('Arbeit', 'Prüfung')} übernehmen.`], ['teilen', 'Andersherum: In jedem Set und jeder Arbeit gibt es „Für Anki speichern“.']]})});
}
