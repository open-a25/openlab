/* OpenLab – Natürliche Stimme ohne KI (Supertonic 3 von Supertone Inc.).
   Auf Wunsch einmal laden (gut 110 MB), danach rechnet das Gerät die Stimme selbst, auch offline. Kein Text verlässt das Gerät.
   Das Modell liegt auf der OpenLab-Seite (vendor/stimme, Lizenz OpenRAIL-M), der Rechenkern ist onnxruntime-web (vendor/ort, MIT).
   Gerechnet wird in einem Worker (js/stimme-worker.js), damit Videos und Bedienung flüssig bleiben. In der Claude-Version gibt es die Claude-Stimme. */
'use strict';
{
  const LL = window.LL;
  const SEITE = 'https://open-a25.github.io/openlab/';
  const CACHE = 'openlab-stimme';
  const SCHRITTE = 6;
  /* [Pfad, Bytes] – große Dateien liegen in Teilen (.1, .2) auf der Seite und werden beim Laden zusammengesetzt */
  const MODELL = [
    ['vendor/stimme/onnx/tts.json', 8253], ['vendor/stimme/onnx/unicode_indexer.json', 277676],
    ['vendor/stimme/onnx/duration_predictor.onnx', 1281963], ['vendor/stimme/onnx/text_encoder.onnx', 9805085],
    ['vendor/stimme/onnx/vector_estimator.onnx', 65360765, 2], ['vendor/stimme/onnx/vocoder.onnx', 25642382],
    ['vendor/stimme/stimmen.bin', 517120]
  ];
  const ORT = ['vendor/ort/ort.wasm.min.js', 'vendor/ort/ort-wasm-simd-threaded.mjs', 'vendor/ort/ort-wasm-simd-threaded.wasm'];
  const STIMMEN = ['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5'];
  const SPRACHEN = new Set('de en fr es it nl pl pt sv da fi cs sk sl hr hu ro bg el et lt lv tr ru uk ar hi id vi ja ko'.split(' '));
  const eigen = p => new URL(p, location.href).href;
  const N = LL.neuStimme = {STIMMEN};
  let da = null, laedt = null;

  N.unterstuetzt = () => !LL.claude && 'caches' in window && typeof Worker === 'function' && typeof WebAssembly === 'object' && !!(window.AudioContext || window.webkitAudioContext);
  N.sprache = l => SPRACHEN.has(String(l || '').slice(0, 2));
  N.da = () => da === true;
  N.laedt = () => laedt;
  const profil = () => (LL.d && LL.d.profil && LL.d.profil.stimmen) || {};
  N.wahl = () => STIMMEN.includes(profil().neuStimme) ? profil().neuStimme : 'F1';
  N.an = () => N.da() && N.unterstuetzt() && profil().neu !== 'aus';
  N.setzen = (an, stimme) => {
    if (!LL.d || !LL.d.profil) return;
    const s = Object.assign({}, LL.d.profil.stimmen, {neu: an ? undefined : 'aus'}); if (stimme) s.neuStimme = stimme;
    LL.d.profil.stimmen = s; LL.merke('profil');
  };
  N.name = s => { const n = STIMMEN.indexOf(s); return `Stimme ${n + 1}`; };

  /* Ist alles im Speicher? */
  N.pruefen = async () => {
    if (!N.unterstuetzt()) { da = false; return false; }
    try { const c = await caches.open(CACHE); const ok = await Promise.all([...MODELL.map(x => x[0]), ...ORT].map(p => c.match(eigen(p)).then(r => !!r))); da = ok.every(Boolean); }
    catch (e) { da = false; }
    return da;
  };
  setTimeout(() => N.pruefen().then(x => { if (x) LL.emit('stimmen'); }), 0);

  /* Laden: erst von hier (Web-App), sonst von der OpenLab-Seite (App). fort(anteil 0..1) */
  const quelle = async () => { try { const r = await fetch(eigen(MODELL[0][0]), {cache: 'no-store'}); if (r.ok) return eigen('.'); } catch (e) { /* weiter */ } return SEITE; };
  const holeMitFortschritt = async (url, jeBytes) => {
    const r = await fetch(url, {cache: 'no-store'}); if (!r.ok) throw new Error(`${r.status} ${url}`);
    if (!r.body || !r.body.getReader) { const b = await r.arrayBuffer(); jeBytes(b.byteLength); return new Uint8Array(b); }
    const rd = r.body.getReader(), teile = []; let n = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; teile.push(value); n += value.length; jeBytes(value.length); }
    const a = new Uint8Array(n); let o = 0; for (const t of teile) { a.set(t, o); o += t.length; } return a;
  };
  N.laden = fort => laedt || (laedt = (async () => {
    const basis = await quelle(); const c = await caches.open(CACHE);
    const ortGroesse = 14927386, gesamt = MODELL.reduce((a, x) => a + x[1], 0) + ortGroesse; let geladen = 0;
    const melde = b => { geladen += b; if (fort) fort(Math.min(.99, geladen / gesamt)); };
    for (const p of ORT) { /* Rechenkern liegt in der App selbst, in der Web-App auf derselben Seite */
      const a = await holeMitFortschritt(eigen(p), melde).catch(() => holeMitFortschritt(basis + p, melde));
      await c.put(eigen(p), new Response(a, {headers: {'Content-Type': p.endsWith('.wasm') ? 'application/wasm' : 'text/javascript'}}));
    }
    for (const [p, groesse, teile] of MODELL) {
      if (await c.match(eigen(p))) { melde(groesse); continue; }
      const stuecke = []; for (let k = 1; k <= (teile || 1); k++) stuecke.push(await holeMitFortschritt(basis + p + (teile ? '.' + k : ''), melde));
      const a = stuecke.length === 1 ? stuecke[0] : (() => { const z = new Uint8Array(stuecke.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of stuecke) { z.set(x, o); o += x.length; } return z; })();
      if (a.length !== groesse) throw new Error('Datei unvollständig: ' + p);
      await c.put(eigen(p), new Response(a));
    }
    if (fort) fort(1);
    da = true; LL.emit('stimmen'); return true;
  })().finally(() => { laedt = null; }));
  N.entfernen = async () => { N.halt(); if (w) { w.terminate(); w = null; wStart = null; } await caches.delete(CACHE); da = false; fertig.clear(); LL.emit('stimmen'); };

  /* ---------- Rechnen (Worker) ---------- */
  let w = null, wStart = null, nr = 0, job = null; const warte = [], fertig = new Map();
  const kuerzen = t => String(t || '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
  const opt = o => ({stimme: (o && o.stimme) || N.wahl(), lang: String((o && o.lang) || 'de').slice(0, 2), tempo: +((o && o.tempo) || 1)});
  const worker = () => wStart || (wStart = new Promise((ok, nein) => {
    w = new Worker('js/stimme-worker.js');
    w.onmessage = e => {
      const d = e.data;
      if (d.typ === 'bereit') { ok(); return; }
      if (d.id == null) { nein(new Error(d.text || 'Stimme startet nicht')); return; }
      const j = job; job = null; if (j && j.id === d.id) { if (d.typ === 'ton') j.ok({pcm: d.pcm, sr: d.sr}); else j.nein(new Error(d.text)); }
      pumpe();
    };
    w.onerror = e => { e.preventDefault && e.preventDefault(); const f = new Error((e && e.message) || 'Stimme abgestürzt'); nein(f); if (job) { job.nein(f); job = null; } warte.splice(0).forEach(j => j.nein(f)); w = null; wStart = null; };
    w.postMessage({typ: 'start', cache: CACHE, basis: eigen('.'), threads: self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1, schritte: SCHRITTE});
  }));
  const pumpe = () => {
    if (job || !warte.length) return; const j = job = warte.shift();
    worker().then(() => w.postMessage({typ: 'sag', id: j.id, text: j.text, lang: j.o.lang, stimme: j.o.stimme, tempo: j.o.tempo}))
      .catch(f => { job = null; j.nein(f); warte.splice(0).forEach(x => x.nein(f)); });
  };
  /* Satz vorrechnen (für flüssige Videos). vorn: vor die Warteschlange */
  N.vorbereiten = (text, o, vorn) => {
    text = kuerzen(text); o = opt(o); const k = [o.stimme, o.lang, o.tempo, text].join('|');
    let p = fertig.get(k);
    if (p) { if (vorn) { const n = warte.findIndex(j => j.k === k); if (n > 0) warte.unshift(...warte.splice(n, 1)); } return p; }
    p = new Promise((ok, nein) => { const j = {id: ++nr, k, text, o, ok, nein}; if (vorn) warte.unshift(j); else warte.push(j); });
    p.catch(() => fertig.delete(k)); fertig.set(k, p);
    if (fertig.size > 90) fertig.delete(fertig.keys().next().value);
    pumpe(); return p;
  };
  /* Noch nicht begonnene Sätze verwerfen (Szene gewechselt, Pause) */
  N.verwerfen = () => warte.splice(0).forEach(j => { fertig.delete(j.k); j.nein(Object.assign(new Error('verworfen'), {code: 'verworfen'})); });

  /* ---------- Abspielen ---------- */
  let ac = null, spielend = null, spielNr = 0;
  /* Beim Antippen aufrufen: iPhone und iPad spielen Ton erst nach einer Berührung (und sonst nicht bei stummgeschaltetem Gerät) */
  N.wecken = () => {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* egal */ }
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
    if (ac && ac.state !== 'running') ac.resume().catch(() => {});
  };
  N.halt = () => { spielNr++; const s = spielend; spielend = null; if (s) { try { s.q.onended = null; s.q.stop(); } catch (e) { /* egal */ } s.ok(false); } };
  N.spricht = () => !!spielend;
  /* Satz sprechen. o: {lang, stimme, tempo, beginn()}. Ergebnis: true = fertig gesprochen, false = angehalten */
  N.sag = (text, o = {}) => {
    N.halt(); const meins = ++spielNr;
    return N.vorbereiten(text, o, true).then(d => new Promise((ok, nein) => {
      if (meins !== spielNr) { ok(false); return; }
      N.wecken(); if (!ac) { nein(new Error('Kein Ton möglich')); return; }
      const b = ac.createBuffer(1, d.pcm.length, d.sr); b.getChannelData(0).set(d.pcm);
      const q = ac.createBufferSource(); q.buffer = b; q.connect(ac.destination);
      spielend = {q, ok}; q.onended = () => { if (spielend && spielend.q === q) spielend = null; ok(true); };
      q.start(); if (o.beginn) o.beginn();
    }));
  };
}
