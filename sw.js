/* OpenLab – Offline-Unterstützung. Speichert die App-Dateien auf dem Gerät.
   Texterkennung, Sprachdaten, Formel-Schriften und das Anki-Leseprogramm werden beim ersten Gebrauch gespeichert und gehen danach auch offline.
   Bei jeder neuen Fassung VERSION erhöhen. */
const VERSION = 'openlab-2-12-2';
const EXTRA = 'openlab-extra';
const STIMME = 'openlab-stimme'; /* natürliche Stimme: bleibt bei Updates erhalten */
const DATEIEN = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/aurora.css', 'css/lernwelt.css',
  'js/kern.js', 'js/sprache-en.js', 'js/sprache-fr.js', 'js/sprache.js', 'js/speicher.js', 'js/hilfe.js', 'js/wiederholung.js', 'js/zeichnen.js', 'js/darstellung.js', 'js/lesen.js', 'js/vocab-paare.js',
  'js/start.js', 'js/startseite.js', 'js/material.js', 'js/vocab.js', 'js/vocab-ueben.js', 'js/vocab-hand.js', 'js/spiele.js', 'js/exam.js',
  'js/exam-aufgaben.js', 'js/exam-ueben.js', 'js/lw-kern.js', 'js/lw-bild.js', 'js/lw-vocab.js', 'js/lw-exam.js', 'js/lw-video.js', 'js/stimme-neu.js', 'js/stimme-worker.js', 'js/lernwelt.js', 'js/lerncode.js', 'js/lerncode-seiten.js', 'js/klausur.js', 'js/ki.js', 'js/ki-werkstatt.js', 'js/sicherung.js', 'js/installieren.js', 'js/kichat.js', 'js/einstellungen.js', 'js/werkzeuge.js',
  'js/anleitungen.js', 'js/extras.js', 'js/anki.js', 'js/aurora.js', 'js/app.js',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'vendor/pdfjs/pdf.min.js', 'vendor/pdfjs/pdf.worker.min.js', 'vendor/jszip/jszip.min.js',
  'vendor/katex/katex.min.js', 'vendor/katex/katex.min.css',
  'vendor/katex/fonts/KaTeX_AMS-Regular.woff2', 'vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2', 'vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2', 'vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2', 'vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2', 'vendor/katex/fonts/KaTeX_Main-Bold.woff2', 'vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2', 'vendor/katex/fonts/KaTeX_Main-Italic.woff2', 'vendor/katex/fonts/KaTeX_Main-Regular.woff2', 'vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2', 'vendor/katex/fonts/KaTeX_Math-Italic.woff2', 'vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2', 'vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2', 'vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2', 'vendor/katex/fonts/KaTeX_Script-Regular.woff2', 'vendor/katex/fonts/KaTeX_Size1-Regular.woff2', 'vendor/katex/fonts/KaTeX_Size2-Regular.woff2', 'vendor/katex/fonts/KaTeX_Size3-Regular.woff2', 'vendor/katex/fonts/KaTeX_Size4-Regular.woff2', 'vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSION && n !== EXTRA && !n.startsWith(STIMME)).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'jetzt') self.skipWaiting(); });
/* „Abgeschottet“ ausliefern (COOP/COEP): erst dann darf die natürliche Stimme mit mehreren Rechenkernen arbeiten.
   GitHub Pages kann diese Kopfzeilen nicht senden, darum setzt sie der Service Worker. OpenLab lädt ohnehin nur eigene Dateien (CSP). */
const abgeschottet = a => {
  if (!a || a.type === 'opaque' || a.status === 0) return a;
  const h = new Headers(a.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  return new Response(a.body, {status: a.status, statusText: a.statusText, headers: h});
};
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(caches.match('index.html').then(t => t || fetch(r)).then(abgeschottet)); return; }
  e.respondWith(caches.match(r, {ignoreSearch: true}).then(t => t || fetch(r).then(a => {
    if (a.ok && u.pathname.includes('/vendor/') && !/\/vendor\/(stimme|ort)\//.test(u.pathname)) { const k = a.clone(); caches.open(EXTRA).then(c => c.put(r, k)); }
    return a;
  })).then(abgeschottet));
});
