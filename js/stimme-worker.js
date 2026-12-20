/* OpenLab – rechnet die natürliche Stimme (Supertonic 3) im Hintergrund, ganz auf dem Gerät.
   Ablauf je Satz: Dauer schätzen → Text einlesen → Klang in wenigen Schritten aus Rauschen formen → in Ton umwandeln.
   Alle Dateien kommen aus dem Gerätespeicher (Cache „openlab-stimme“), den js/stimme-neu.js beim Laden füllt. */
'use strict';
const STIMMEN = ['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5'];
let langsam = .5, S = null, cfg = null, idx = null, stile = null, C = null, BASIS = '', SCHRITTE = 6;

const hole = async p => { const r = await C.match(new URL(p, BASIS).href); if (!r) throw new Error('Datei fehlt: ' + p); return r; };

async function start(d) {
  BASIS = d.basis; SCHRITTE = d.schritte || 6; C = await caches.open(d.cache);
  /* Rechenkern über seine echte Adresse laden: offline liefert ihn der Service Worker aus dem Gerätespeicher, in der App liegt er bei.
     So können die Hilfs-Threads ihn selbst nachladen. */
  importScripts(new URL('vendor/ort/ort.wasm.min.js', BASIS).href); // legt das globale „ort“ an
  ort.env.wasm.numThreads = d.threads || 1;
  ort.env.wasm.wasmPaths = new URL('vendor/ort/', BASIS).href;
  cfg = await (await hole('vendor/stimme/onnx/tts.json')).json();
  idx = await (await hole('vendor/stimme/onnx/unicode_indexer.json')).json();
  const roh = new Float32Array(await (await hole('vendor/stimme/stimmen.bin')).arrayBuffer()), g = 50 * 256 + 8 * 16;
  stile = {}; STIMMEN.forEach((s, n) => { stile[s] = {ttl: roh.slice(n * g, n * g + 12800), dp: roh.slice(n * g + 12800, (n + 1) * g)}; });
  S = {};
  for (const m of ['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder']) {
    S[m] = await ort.InferenceSession.create(new Uint8Array(await (await hole(`vendor/stimme/onnx/${m}.onnx`)).arrayBuffer()), {executionProviders: ['wasm'], graphOptimizationLevel: 'all'});
  }
}

/* Text wie im Original vorbereiten: Unicode zerlegen, Zeichen vereinheitlichen, Satzzeichen am Ende, Sprachmarke drumherum */
const ERSATZ = {'–': '-', '—': '-', '‑': '-', '„': '"', '“': '"', '”': '"', '«': '"', '»': '"', '‚': "'", '‘': "'", '’': "'", '…': '...', '_': ' '};
const vorbereiten = (t, lang) => {
  t = String(t).normalize('NFKD').replace(/[–—‑„“”«»‚‘’…_]/g, z => ERSATZ[z]).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+/g, ' ').trim();
  if (!/[.!?;:,'")\]}]$/.test(t)) t += '.';
  return `<${lang}>${t}</${lang}>`;
};
/* Zufall mit festem Startwert: derselbe Satz klingt jedes Mal gleich */
const rauschen = (n, saat) => {
  let a = saat >>> 0 || 1; const r = () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return ((a >>> 0) + .5) / 4294967296; };
  const z = new Float32Array(n); for (let i = 0; i < n; i += 2) { const u = r(), v = r(), m = Math.sqrt(-2 * Math.log(u)); z[i] = m * Math.cos(2 * Math.PI * v); if (i + 1 < n) z[i + 1] = m * Math.sin(2 * Math.PI * v); } return z;
};
const streu = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h; };

async function sprich({text, lang, stimme, tempo}) {
  const st = stile[stimme] || stile.F1, sr = cfg.ae.sample_rate;
  const chunk = cfg.ae.base_chunk_size * cfg.ttl.chunk_compress_factor, ldim = cfg.ttl.latent_dim * cfg.ttl.chunk_compress_factor;
  const start = performance.now(), t = vorbereiten(text, lang || 'de');
  const ids = BigInt64Array.from([...t].map(z => { const c = z.codePointAt(0); const i = c < idx.length ? idx[c] : -1; return BigInt(i >= 0 ? i : 0); }));
  const L = ids.length, T = (typ, data, dims) => new ort.Tensor(typ, data, dims);
  const tIds = T('int64', ids, [1, L]), tm = T('float32', new Float32Array(L).fill(1), [1, 1, L]);
  const sDp = T('float32', st.dp, [1, 8, 16]), sTtl = T('float32', st.ttl, [1, 50, 256]);
  const dauer = (await S.duration_predictor.run({text_ids: tIds, style_dp: sDp, text_mask: tm})).duration.data[0] / (1.05 * (tempo || 1));
  const emb = (await S.text_encoder.run({text_ids: tIds, style_ttl: sTtl, text_mask: tm})).text_emb;
  const n = Math.max(1, Math.ceil(dauer * sr / chunk)), lm = T('float32', new Float32Array(n).fill(1), [1, 1, n]);
  let x = T('float32', rauschen(ldim * n, streu(t + stimme)), [1, ldim, n]);
  const gesamt = T('float32', new Float32Array([SCHRITTE]), [1]);
  for (let k = 0; k < SCHRITTE; k++) {
    x = (await S.vector_estimator.run({noisy_latent: x, text_emb: emb, style_ttl: sTtl, latent_mask: lm, text_mask: tm, current_step: T('float32', new Float32Array([k]), [1]), total_step: gesamt})).denoised_latent;
  }
  const w = (await S.vocoder.run({latent: x})).wav_tts.data;
  const len = Math.min(w.length, Math.floor(dauer * sr)), out = w.slice(0, len);
  /* gleich laut über alle Sätze, ohne Übersteuern; kurze Blende gegen Knackser */
  let q = 0, spitze = 0; for (let i = 0; i < len; i++) { q += out[i] * out[i]; spitze = Math.max(spitze, Math.abs(out[i])); }
  const f = Math.min(.12 / Math.max(1e-4, Math.sqrt(q / Math.max(1, len))), .95 / Math.max(1e-4, spitze));
  const blende = Math.min(len >> 1, Math.round(sr * .006));
  for (let i = 0; i < len; i++) { let g = f; if (i < blende) g *= i / blende; else if (i >= len - blende) g *= (len - 1 - i) / blende; out[i] *= g; }
  /* Kommt das Gerät nicht hinterher (Rechnen dauert fast so lange wie Sprechen), mit weniger Schritten weiterrechnen – klingt kaum anders */
  langsam = .7 * langsam + .3 * ((performance.now() - start) / 1000 / Math.max(.5, len / sr));
  if (langsam > .85 && SCHRITTE > 4) SCHRITTE = 4;
  return {pcm: out, sr};
}

self.onmessage = async e => {
  const d = e.data;
  if (d.typ === 'start') { try { await start(d); postMessage({typ: 'bereit'}); } catch (x) { postMessage({typ: 'fehler', text: String((x && x.message) || x)}); } return; }
  if (d.typ === 'sag') {
    try { const {pcm, sr} = await sprich(d); postMessage({typ: 'ton', id: d.id, pcm, sr}, [pcm.buffer]); }
    catch (x) { postMessage({typ: 'fehler', id: d.id, text: String((x && x.message) || x)}); }
  }
};
