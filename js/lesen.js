/* OpenLab – Dateien und Fotos auf dem Gerät lesen.
   PDF (pdf.js), Word .docx, PowerPoint .pptx, Excel .xlsx, OpenDocument (.odt/.ods/.odp) über JSZip,
   Text und CSV direkt, Fotos und Scans mit Texterkennung (Tesseract) – alles lokal im Browser.
   Die Bibliotheken liegen im Ordner vendor/ und werden nur bei Bedarf geladen. Nichts wird hochgeladen.
   Ergebnis: {name, art, seiten: [{nr, art: 'Seite'|'Folie'|'Blatt'|'Bild'|'Text', text, zeilen, leer}], hinweise: []}
   "zeilen" sind Zeilen aus Zellen ({t, x, xe, c}) für das Erkennen von Vokabellisten. */
'use strict';
{
  const LL = window.LL;
  /* In der Claude-Version liegen die Bibliotheken nicht bei der Seite, sondern kommen von jsDelivr (dort erlaubt). Texterkennung macht dort Claude. */
  const CDN = {'jszip/jszip.min.js': 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', 'pdfjs/pdf.min.js': 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
    'pdfjs/pdf.worker.min.js': 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js', 'pdfjs/cmaps/': 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',
    'katex/katex.min.js': 'https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.js', 'katex/katex.min.css': 'https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css'};
  LL.lib = p => LL.claude && CDN[p] ? CDN[p] : 'vendor/' + p;
  const V = 'vendor/';
  const geladen = {};
  const skript = s0 => { const src = s0.startsWith(V) ? LL.lib(s0.slice(V.length)) : s0; return geladen[src] = geladen[src] || new Promise((ok, nein) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok;
    s.onerror = () => { delete geladen[src]; nein(new Error('LADEN')); }; document.head.appendChild(s);
  }); };
  LL.skript = skript;
  class Fehler extends Error {}
  const F = t => new Fehler(t);
  const abgebrochen = sig => { if (sig && sig.abbruch) throw F('Abgebrochen.'); };

  LL.ARTEN = 'image/*,.pdf,.docx,.pptx,.xlsx,.odt,.ods,.odp,.txt,.csv,.tsv,.md';
  const istBild = f => /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|heic|heif)$/i.test(f.name || '');

  /* ---------- Zeilen bauen: Wörter mit Lage auf der Seite zu Zeilen und Zellen ---------- */
  const anordnen = w => {
    const L = [];
    w.filter(a => a.t.trim()).sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2)).forEach(a => {
      const m = a.y + a.h / 2; const z = L.length && L[L.length - 1];
      if (z && Math.abs(m - z.m) < Math.max(a.h, z.h) * .5) { z.l.push(a); z.h = Math.max(z.h, a.h); z.m = z.l.reduce((s, q) => s + q.y + q.h / 2, 0) / z.l.length; }
      else L.push({m, h: a.h, l: [a]});
    });
    return L.map(z => {
      const c = []; let v = null;
      z.l.sort((a, b) => a.x - b.x).forEach(a => {
        const ab = v ? a.x - v.xe : 0;
        if (!v || ab > z.h * 1.15) c.push({t: a.t, x: a.x, xe: a.xe, c: a.c, w: [{t: a.t, x: a.x}]});
        else { const k = c[c.length - 1]; if (ab > z.h * .12) { k.t += ' ' + a.t; k.w.push({t: a.t, x: a.x}); } else { k.t += a.t; k.w[k.w.length - 1].t += a.t; } k.xe = a.xe; k.c = Math.min(k.c, a.c); }
        v = a;
      });
      return c;
    });
  };
  const zuText = zeilen => zeilen.map(z => z.map(c => c.t).join('\t')).join('\n');
  const textZeilen = t => String(t).replace(/^﻿/, '').split(/\r?\n/).filter(z => z.trim()).map(z => z.split('\t').map((s, x) => ({t: s, x})));
  LL.textZeilen = textZeilen;

  /* ---------- Texterkennung ---------- */
  let ocr = null; /* {sprachen, worker} */
  /* Texterkennung für beide Seiten eines Sets; Sprachen ohne mitgelieferte Erkennung fallen weg */
  LL.ocrSprachen = (k, k2 = 'de') => { const o = x => (LL.SPRACHEN[x] || {}).ocr; const l = [...new Set([o(k2), o(k)].filter(Boolean))]; return l.length ? l : ['eng']; };
  LL.ocrFehlt = (k, k2 = 'de') => [k, k2].filter(x => !(LL.SPRACHEN[x] || {}).ocr || x === 'grc' || (x === 'xx')).map(x => LL.sprachName(x));
  const ocrStart = async (sprachen, melde) => {
    const key = sprachen.join('+'); if (ocr && ocr.key === key) return ocr.w;
    if (ocr) { await ocr.w.terminate(); ocr = null; }
    melde && melde('Die Texterkennung wird gestartet', null);
    try { await skript(V + 'tesseract/tesseract.min.js'); } catch (e) { throw F('Die Texterkennung ließ sich nicht laden. Öffne die App einmal mit Internet, danach geht es auch offline.'); }
    let aus; const fehl = new Promise((_, j) => { aus = j; }); fehl.catch(() => {});
    const uhr = setTimeout(() => aus(F('Die Texterkennung startet in diesem Browser nicht. Versuche es mit einem anderen Browser oder tippe den Text ein.')), 120000);
    try {
      const w = await Promise.race([fehl, window.Tesseract.createWorker(sprachen, 1, {
        workerPath: V + 'tesseract/worker.min.js', corePath: V + 'tesseract/core', langPath: V + 'tesseract/sprachen',
        workerBlobURL: false, gzip: true, cacheMethod: 'none',
        errorHandler: e => { console.error(e); aus(F('Die Texterkennung ist abgebrochen. Vielleicht fehlt dem Gerät Speicher. Schließe andere Apps und versuche es noch einmal.')); },
        logger: m => { if (m.status === 'recognizing text' && ocr && ocr.melde) ocr.melde(m.progress); }
      })]);
      ocr = {key, w, melde: null}; return w;
    } finally { clearTimeout(uhr); }
  };
  LL.ocrEnde = async () => { if (ocr) { const w = ocr.w; ocr = null; await w.terminate(); } };
  /* Bild für die Erkennung vorbereiten: passende Größe, Graustufen, dunkle Fotos umkehren */
  const vorbereiten = (q, b, h) => {
    const f = Math.max(Math.min(1, 2600 / Math.max(b, 1)), Math.min(5, 2200 / b)); const g = Math.min(1, Math.sqrt(8e6 / (b * h * f * f))) * f;
    const B = Math.round(b * g), H = Math.round(h * g);
    const c = document.createElement('canvas'); c.width = B; c.height = H; const x = c.getContext('2d', {willReadFrequently: true});
    x.fillStyle = '#fff'; x.fillRect(0, 0, B, H); x.imageSmoothingQuality = 'high'; x.drawImage(q, 0, 0, B, H);
    const d = x.getImageData(0, 0, B, H), p = d.data; let s = 0;
    for (let i = 0; i < p.length; i += 4) { const v = .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2]; p[i] = p[i + 1] = p[i + 2] = v; s += v; }
    if (s / (p.length / 4) < 110) for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 - p[i];
    x.putImageData(d, 0, 0); return c;
  };
  /* Leicht schief fotografiert: Neigung aus den Grundlinien bestimmen und herausrechnen */
  const gerade = (w, linien) => { const m = linien.map(z => z.baseline).filter(b => b && b.x1 - b.x0 > 60).map(b => (b.y1 - b.y0) / (b.x1 - b.x0)).filter(v => Math.abs(v) < .3).sort((a, b) => a - b); const n = m.length >= 3 ? m[m.length >> 1] : 0; if (Math.abs(n) > .002) w.forEach(a => { a.y -= n * (a.x + a.xe) / 2; }); return w; };
  const claudeBild = async (q, b, h, melde) => {
    melde && melde('Claude liest das Bild', null);
    const g = Math.min(1, 2000 / Math.max(b, h, 1)); const c = document.createElement('canvas'); c.width = Math.round(b * g); c.height = Math.round(h * g);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(q, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85));
    let text; try { text = await LL.ki.bildText(blob); } catch (e) { throw F(e.message); }
    return {zeilen: text.split(/\n+/).map(z => z.trim()).filter(Boolean).map(z => [{t: z, x: 0, xe: 1000, c: 95, w: [{t: z, x: 0}]}]), unsicher: 0};
  };
  const bildLesen = async (q, b, h, sprachen, melde, psm = '3') => {
    if (LL.claude) return claudeBild(q, b, h, melde);
    const w = await ocrStart(sprachen, melde); ocr.melde = melde ? p => melde('Der Text wird erkannt', p) : null;
    await w.setParameters({tessedit_pageseg_mode: psm, preserve_interword_spaces: '1'});
    const r = await w.recognize(vorbereiten(q, b, h));
    const l = (r.data.words || []).filter(a => a.confidence > 22 && /[\p{L}\p{N}=–—-]/u.test(a.text)).map(a => ({t: a.text, x: a.bbox.x0, xe: a.bbox.x1, y: a.bbox.y0, h: a.bbox.y1 - a.bbox.y0, c: a.confidence}));
    const hm = l.map(a => a.h).sort((a, b) => a - b)[l.length >> 1] || 1;
    l.forEach(a => { if (/^[=–—\-.,]+$/.test(a.t)) { a.y = a.y + a.h / 2 - hm / 2; a.h = hm; a.c = 100; } });
    const zeilen = anordnen(gerade(l, r.data.lines || []));
    const unsicher = l.length ? l.filter(a => a.c < 60).length / l.length : 0;
    return {zeilen, unsicher};
  };
  const alsBild = async f => { try { return await createImageBitmap(f); } catch (e) { throw F(/heic|heif/i.test(f.name || f.type) ? 'HEIC-Fotos kann dieser Browser nicht öffnen. Stelle in der Kamera „Maximale Kompatibilität“ ein oder mache einen Screenshot vom Foto.' : 'Dieses Bild kann der Browser nicht öffnen. Speichere es als JPG oder PNG.'); } };

  /* ---------- ZIP-basierte Formate ---------- */
  const zip = async f => {
    try { await skript(V + 'jszip/jszip.min.js'); } catch (e) { throw F('Das Leseprogramm ließ sich nicht laden. Öffne die App einmal mit Internet.'); }
    try { return await window.JSZip.loadAsync(await f.arrayBuffer()); } catch (e) { throw F('Die Datei ließ sich nicht öffnen. Vielleicht ist sie beschädigt oder mit einem Passwort geschützt.'); }
  };
  const xml = async (z, pfad) => { const d = z.file(pfad); if (!d) return null; return new DOMParser().parseFromString(await d.async('string'), 'application/xml'); };
  const alle = (el, name) => [...el.getElementsByTagName('*')].filter(e => e.localName === name);
  const kinder = (el, name) => [...el.children].filter(e => e.localName === name);

  /* Word: Absätze, Tabellen und ungefähre Seitenzahlen (aus den Seitenumbrüchen, die Word gespeichert hat) */
  const docx = async (f, melde, hinweise) => {
    const z = await zip(f); const d = await xml(z, 'word/document.xml'); if (!d) throw F('Das ist keine gültige Word-Datei.');
    const body = alle(d, 'body')[0]; const seiten = [{nr: 1, art: 'Seite', zeilen: [], ueber: []}]; let umbruch = false;
    const absatz = p => {
      let t = ''; [...p.getElementsByTagName('*')].forEach(e => {
        if (e.localName === 't') t += e.textContent; else if (e.localName === 'tab') t += '\t';
        else if (e.localName === 'br' && e.getAttribute('w:type') === 'page') umbruch = true; else if (e.localName === 'br') t += ' ';
        else if (e.localName === 'lastRenderedPageBreak') umbruch = true;
      });
      return t;
    };
    const neueSeite = () => { if (umbruch) { umbruch = false; if (seiten[seiten.length - 1].zeilen.length) seiten.push({nr: seiten.length + 1, art: 'Seite', zeilen: [], ueber: []}); } };
    const stil = p => { const s = alle(p, 'pStyle')[0]; return s ? s.getAttribute('w:val') || '' : ''; };
    const kids = [...body.children]; let i = 0;
    for (const k of kids) {
      if (++i % 200 === 0) melde('Die Datei wird gelesen', i / kids.length);
      if (k.localName === 'p') { const t = absatz(k); neueSeite(); if (t.trim()) { const s = seiten[seiten.length - 1]; s.zeilen.push(t.split('\t').map((x, n) => ({t: x, x: n}))); if (/heading|berschrift|title|titel/i.test(stil(k))) s.ueber.push(t.trim()); } }
      else if (k.localName === 'tbl') {
        kinder(k, 'tr').forEach(tr => { const zellen = kinder(tr, 'tc').map(tc => kinder(tc, 'p').map(absatz).filter(s => s.trim())); neueSeite();
          const n = Math.max(0, ...zellen.map(c => c.length)); const s = seiten[seiten.length - 1];
          if (n > 2 && zellen.length > 1 && zellen.every(c => c.length === n)) for (let j = 0; j < n; j++) s.zeilen.push(zellen.map((c, x) => ({t: c[j], x})));
          else if (zellen.some(c => c.length)) s.zeilen.push(zellen.map((c, x) => ({t: c.join(' '), x}))); });
      }
    }
    if (z.file(/word\/media\//).length) hinweise.push('Bilder in der Word-Datei werden nicht gelesen.');
    if (seiten.length > 1) hinweise.push('Seitenzahlen bei Word sind ungefähr: Sie stammen aus den Umbrüchen, die Word beim letzten Speichern gemerkt hat.');
    return seiten;
  };

  /* PowerPoint: Folien in der richtigen Reihenfolge, mit Notizen */
  const pptx = async (f, melde, hinweise) => {
    const z = await zip(f); const pres = await xml(z, 'ppt/presentation.xml'); const rels = await xml(z, 'ppt/_rels/presentation.xml.rels');
    if (!pres || !rels) throw F('Das ist keine gültige PowerPoint-Datei.');
    const ziel = {}; alle(rels, 'Relationship').forEach(r => { ziel[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const pfade = alle(pres, 'sldId').map(s => ziel[s.getAttribute('r:id')]).filter(Boolean).map(t => 'ppt/' + t.replace(/^\/?ppt\//, '').replace(/^\.\//, ''));
    const seiten = []; let bilder = 0;
    for (let i = 0; i < pfade.length; i++) {
      melde(`Folie ${i + 1} von ${pfade.length} wird gelesen`, i / pfade.length);
      const d = await xml(z, pfade[i]); if (!d) continue;
      const zeilen = []; const ueber = [];
      alle(d, 'sp').forEach(sp => { const titel = alle(sp, 'ph').some(p => /title/i.test(p.getAttribute('type') || ''));
        alle(sp, 'p').filter(p => p.namespaceURI && /drawingml/.test(p.namespaceURI)).forEach(p => { const t = alle(p, 't').map(x => x.textContent).join(''); if (t.trim()) { zeilen.push([{t, x: 0}]); if (titel) ueber.push(t.trim()); } }); });
      alle(d, 'tbl').forEach(tb => alle(tb, 'tr').forEach(tr => { const c = alle(tr, 'tc').map((tc, x) => ({t: alle(tc, 't').map(q => q.textContent).join(' '), x})); if (c.some(q => q.t.trim())) zeilen.push(c); }));
      bilder += alle(d, 'pic').length;
      /* Notizen zur Folie */
      const rp = pfade[i].replace(/slides\/(slide\d+\.xml)$/, 'slides/_rels/$1.rels'); const r = await xml(z, rp); let notiz = '';
      if (r) { const n = alle(r, 'Relationship').find(x => /notesSlide/.test(x.getAttribute('Type') || '')); if (n) { const nd = await xml(z, 'ppt/' + n.getAttribute('Target').replace(/^\.\.\//, '')); if (nd) notiz = alle(nd, 'sp').filter(sp => !alle(sp, 'ph').some(p => /sldImg|sldNum/.test(p.getAttribute('type') || ''))).map(sp => alle(sp, 't').map(x => x.textContent).join(' ')).join(' ').trim(); } }
      seiten.push({nr: i + 1, art: 'Folie', zeilen, ueber, notiz});
    }
    if (bilder) hinweise.push(`Bilder und Diagramme auf den Folien werden nicht gelesen (${bilder} gefunden). Nur der Text ist da.`);
    return seiten;
  };

  /* Excel: jedes Tabellenblatt einzeln */
  const xlsx = async (f, melde, hinweise) => {
    const z = await zip(f); const wb = await xml(z, 'xl/workbook.xml'); const rels = await xml(z, 'xl/_rels/workbook.xml.rels');
    if (!wb || !rels) throw F('Das ist keine gültige Excel-Datei.');
    const ss = await xml(z, 'xl/sharedStrings.xml'); const texte = ss ? alle(ss, 'si').map(si => alle(si, 't').map(t => t.textContent).join('')) : [];
    const ziel = {}; alle(rels, 'Relationship').forEach(r => { ziel[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const spalte = r => { const m = /^([A-Z]+)/.exec(r || ''); if (!m) return 0; let n = 0; for (const ch of m[1]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
    const seiten = []; const blaetter = alle(wb, 'sheet');
    for (let i = 0; i < blaetter.length; i++) {
      melde(`Blatt ${i + 1} von ${blaetter.length} wird gelesen`, i / blaetter.length);
      const t = ziel[blaetter[i].getAttribute('r:id')]; if (!t) continue; const d = await xml(z, 'xl/' + t.replace(/^\/?xl\//, '')); if (!d) continue;
      const zeilen = alle(d, 'row').slice(0, 3000).map(row => alle(row, 'c').map(c => { const typ = c.getAttribute('t'); const v = alle(c, 'v')[0]; let w = '';
        if (typ === 's') w = texte[+(v && v.textContent)] || ''; else if (typ === 'inlineStr') w = alle(c, 't').map(x => x.textContent).join(''); else if (typ === 'b') w = v && v.textContent === '1' ? 'WAHR' : 'FALSCH'; else w = v ? v.textContent : '';
        return {t: w, x: spalte(c.getAttribute('r'))}; }).filter(c => String(c.t).trim())).filter(r => r.length);
      seiten.push({nr: i + 1, art: 'Blatt', name: blaetter[i].getAttribute('name'), zeilen, ueber: []});
    }
    hinweise.push('Bei Excel werden die gespeicherten Werte gelesen, keine Formeln und keine Diagramme.');
    return seiten;
  };

  /* OpenDocument: Text, Tabelle, Präsentation */
  const odf = async (f, ext, melde, hinweise) => {
    const z = await zip(f); const d = await xml(z, 'content.xml'); if (!d) throw F('Die Datei ließ sich nicht lesen.');
    const text = e => { let t = ''; e.childNodes.forEach(n => { if (n.nodeType === 3) t += n.nodeValue; else if (n.localName === 'tab') t += '\t'; else if (n.localName === 's') t += ' '.repeat(+(n.getAttribute('text:c') || 1)); else if (n.localName === 'line-break') t += ' '; else if (n.nodeType === 1) t += text(n); }); return t; };
    if (ext === 'ods') return alle(d, 'table').map((tb, i) => ({nr: i + 1, art: 'Blatt', name: tb.getAttribute('table:name'), ueber: [], zeilen: alle(tb, 'table-row').slice(0, 3000).map(r => { const c = []; let x = 0; kinder(r, 'table-cell').concat(kinder(r, 'covered-table-cell')).forEach(cell => { const n = Math.min(+(cell.getAttribute('table:number-columns-repeated') || 1), 30); const t = alle(cell, 'p').map(text).join(' '); for (let k = 0; k < n; k++) { if (t.trim()) c.push({t, x}); x++; } }); return c; }).filter(r => r.length)}));
    if (ext === 'odp') { hinweise.push('Bilder auf den Folien werden nicht gelesen.'); return alle(d, 'page').map((p, i) => ({nr: i + 1, art: 'Folie', ueber: [], zeilen: alle(p, 'p').map(text).filter(s => s.trim()).map(t => [{t, x: 0}])})); }
    const zeilen = []; const ueber = []; alle(d, 'text').slice(0, 1).forEach(b => [...b.getElementsByTagName('*')].filter(e => e.localName === 'p' || e.localName === 'h').forEach(e => { if (e.parentNode && (e.parentNode.localName === 'p' || e.parentNode.localName === 'h')) return; const t = text(e); if (t.trim()) { zeilen.push(t.split('\t').map((s, x) => ({t: s, x}))); if (e.localName === 'h') ueber.push(t.trim()); } }));
    hinweise.push('Bei dieser Datei gibt es keine Seitenzahlen. Der ganze Text steht auf „Seite 1“.');
    return [{nr: 1, art: 'Seite', zeilen, ueber}];
  };

  /* PDF: Text je Seite; Seiten ohne Text (Scans) per Texterkennung */
  const pdf = async (f, melde, hinweise, opt, sig) => {
    try { await skript(V + 'pdfjs/pdf.min.js'); } catch (e) { throw F('Das PDF-Leseprogramm ließ sich nicht laden. Öffne die App einmal mit Internet.'); }
    if (LL.claude) { try { await skript(V + 'pdfjs/pdf.worker.min.js'); } catch (e) { /* dann ohne */ } }
    const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = LL.lib('pdfjs/pdf.worker.min.js');
    let doc; try { doc = await lib.getDocument({data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false, cMapUrl: LL.lib('pdfjs/cmaps/'), cMapPacked: true, disableFontFace: true}).promise; }
    catch (e) { throw F(/password/i.test(e && e.name || '') ? 'Das PDF ist mit einem Passwort geschützt. Öffne es und speichere es ohne Passwort.' : 'Das PDF ließ sich nicht öffnen. Vielleicht ist es beschädigt.'); }
    const seiten = []; let ocrSeiten = 0; const max = opt.maxSeiten || 800; const n = Math.min(doc.numPages, max);
    if (doc.numPages > max) hinweise.push(`Das PDF hat ${doc.numPages} Seiten. Gelesen wurden die ersten ${max}.`);
    for (let i = 1; i <= n; i++) {
      abgebrochen(sig); melde(`Seite ${i} von ${n} wird gelesen`, (i - 1) / n);
      const s = await doc.getPage(i); const t = await s.getTextContent();
      const w = t.items.filter(a => a.str && a.str.trim()).flatMap(a => { const h = Math.abs(a.transform[3]) || a.height || 10, x = a.transform[4], je = a.width / (a.str.length || 1); const o = []; for (const m of a.str.matchAll(/\S+(?: \S+)*/g)) o.push({t: m[0], x: x + m.index * je, xe: x + (m.index + m[0].length) * je, y: -a.transform[5] - h, h, c: 100}); return o; });
      if (w.length) seiten.push({nr: i, art: 'Seite', zeilen: anordnen(w), ueber: []});
      else if (opt.ocr !== false && ocrSeiten < (opt.maxOcr || 40)) {
        ocrSeiten++; const v = s.getViewport({scale: 2.2}); const c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
        await s.render({canvasContext: c.getContext('2d'), viewport: v}).promise;
        const r = await bildLesen(c, c.width, c.height, opt.sprachen, (txt, p) => melde(`Seite ${i} von ${n}: Text wird erkannt`, (i - 1 + (p || 0)) / n), opt.psm);
        seiten.push({nr: i, art: 'Seite', zeilen: r.zeilen, ueber: [], ocr: true, unsicher: r.unsicher});
      } else seiten.push({nr: i, art: 'Seite', zeilen: [], ueber: [], leer: true});
      s.cleanup();
    }
    if (ocrSeiten) hinweise.push(`${ocrSeiten === 1 ? 'Eine Seite war ein Scan ohne Text. Sie wurde' : `${ocrSeiten} Seiten waren Scans ohne Text. Sie wurden`} mit Texterkennung gelesen. Prüfe den Text, Fehler sind möglich.`);
    await doc.destroy(); return seiten;
  };

  const textDatei = async (f, ext) => {
    const b = await f.arrayBuffer(); let t = new TextDecoder().decode(b); if (t.includes('�')) t = new TextDecoder('windows-1252').decode(b); t = t.replace(/^﻿/, '');
    const n = z => t.split(z).length - 1, h = t.split('\n').length * .5; const tr = n('\t') > h ? '\t' : n(';') > h ? ';' : ext === 'csv' ? ',' : '';
    if (!tr || tr === '\t') return [{nr: 1, art: 'Text', zeilen: textZeilen(t), ueber: []}];
    /* CSV mit Anführungszeichen */
    const R = [[]]; let feld = '', q = false;
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { feld += '"'; i++; } else q = false; } else feld += c; } else if (c === '"' && !feld) q = true; else if (c === tr) { R[R.length - 1].push(feld); feld = ''; } else if (c === '\n') { R[R.length - 1].push(feld.replace(/\r$/, '')); feld = ''; R.push([]); } else feld += c; }
    R[R.length - 1].push(feld);
    return [{nr: 1, art: 'Text', zeilen: R.map(z => z.map((s, x) => ({t: s, x}))).filter(z => z.some(c => c.t.trim())), ueber: []}];
  };

  const UNBEKANNT = {
    doc: 'Das alte Word-Format (.doc) kann die App nicht lesen. Öffne die Datei in Word und speichere sie als .docx oder PDF.',
    ppt: 'Das alte PowerPoint-Format (.ppt) kann die App nicht lesen. Speichere die Folien als .pptx oder PDF.',
    xls: 'Das alte Excel-Format (.xls) kann die App nicht lesen. Speichere die Tabelle als .xlsx oder CSV.',
    pages: 'Pages-Dateien kann die App nicht lesen. Exportiere sie in Pages als Word oder PDF.',
    key: 'Keynote-Dateien kann die App nicht lesen. Exportiere sie in Keynote als PowerPoint oder PDF.',
    numbers: 'Numbers-Dateien kann die App nicht lesen. Exportiere sie in Numbers als Excel oder CSV.',
    rtf: 'RTF kann die App nicht lesen. Speichere den Text als .docx, PDF oder .txt.',
    zip: 'ZIP-Archive kann die App nicht öffnen. Entpacke sie zuerst und wähle die Dateien einzeln.'
  };

  /* ---------- Eine Datei lesen ---------- */
  LL.lesen = async (f, opt = {}) => {
    const melde = opt.melde || (() => {}); const sig = opt.signal || {}; const hinweise = [];
    const ext = (f.name || '').split('.').pop().toLowerCase(); const sprachen = opt.sprachen || ['deu', 'eng'];
    if (f.size > 80e6) throw F('Die Datei ist zu groß. Bis 80 MB kann die App lesen.');
    if (!f.size) throw F('Die Datei ist leer.');
    melde('Die Datei wird geöffnet', 0);
    let seiten, art;
    if (istBild(f)) {
      art = 'Bild'; const b = await alsBild(f); const r = await bildLesen(b, b.width, b.height, sprachen, melde, opt.psm);
      if (b.close) b.close();
      seiten = [{nr: 1, art: 'Bild', zeilen: r.zeilen, ueber: [], ocr: true, unsicher: r.unsicher}];
      hinweise.push(LL.claude ? 'Claude hat den Text gelesen. Prüfe ihn, Fehler sind möglich.' : 'Der Text wurde mit Texterkennung gelesen. Prüfe ihn, Fehler sind möglich.');
      if (r.unsicher > .3) hinweise.push('Viele Stellen waren schwer zu lesen. Ein schärferes, gerades Foto bei gutem Licht hilft.');
    }
    else if (ext === 'pdf' || f.type === 'application/pdf') { art = 'PDF'; seiten = await pdf(f, melde, hinweise, {...opt, sprachen}, sig); }
    else if (ext === 'docx') { art = 'Word'; seiten = await docx(f, melde, hinweise); }
    else if (ext === 'pptx') { art = 'PowerPoint'; seiten = await pptx(f, melde, hinweise); }
    else if (ext === 'xlsx' || ext === 'xlsm') { art = 'Excel'; seiten = await xlsx(f, melde, hinweise); }
    else if (['odt', 'ods', 'odp'].includes(ext)) { art = {odt: 'Text', ods: 'Tabelle', odp: 'Präsentation'}[ext]; seiten = await odf(f, ext, melde, hinweise); }
    else if (['txt', 'csv', 'tsv', 'md'].includes(ext) || /^text\//.test(f.type)) { art = ext === 'csv' || ext === 'tsv' ? 'Tabelle' : 'Text'; seiten = await textDatei(f, ext); }
    else throw F(UNBEKANNT[ext] || 'Diese Art von Datei kann die App nicht lesen. Es gehen Fotos, PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), OpenDocument und Text.');
    seiten.forEach(s => { s.text = zuText(s.zeilen); if (s.notiz) s.text += (s.text ? '\n' : '') + 'Notizen: ' + s.notiz; s.leer = !s.text.trim(); });
    if (seiten.every(s => s.leer)) throw F(art === 'Bild' ? 'Auf dem Foto wurde kein Text erkannt. Achte auf gutes Licht und halte die Kamera gerade über das Blatt.' : 'In der Datei wurde kein Text gefunden.');
    const leer = seiten.filter(s => s.leer).length; if (leer && art !== 'Bild') hinweise.push(`${LL.u.mehrzahl(leer, 'Seite enthält', 'Seiten enthalten')} keinen lesbaren Text.`);
    melde('Fertig', 1);
    return {name: f.name || 'Foto', art, groesse: f.size, seiten, hinweise};
  };
  /* Verständliche Meldung zu einem Fehler */
  LL.lesenFehler = e => e instanceof Fehler ? e.message : (console.error(e), 'Die Datei ließ sich nicht lesen. Vielleicht ist sie beschädigt oder mit einem Passwort geschützt.');
}
