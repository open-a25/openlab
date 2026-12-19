/* OpenLab – Start der App: Daten laden, Darstellung, Seitenwechsel, Offline-Unterstützung. */
'use strict';
(async () => {
  const LL = window.LL;
  await LL.laden();
  /* Ein geteilter Link vor dem ersten Einrichten: nach dem Einrichten dorthin */
  if (!LL.d.profil && location.hash.startsWith('#/teilen/')) { try { sessionStorage.setItem('openlab-ziel', location.hash.slice(2)); } catch (e) { /* egal */ } }
  LL.darstellung();
  window.addEventListener('hashchange', () => LL.wechsel());
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => LL.darstellung());
  LL.zeigen();

  /* ---------- Updates kommen von selbst ----------
     Eine neue Fassung wird im Hintergrund geladen und in einem ruhigen Moment übernommen:
     auf einer Übersichtsseite oder wenn die App im Hintergrund ist, nie mitten in einer Übung, beim Bearbeiten oder in einem Dialog.
     Web-App: Service Worker. Android-App: lädt geänderte Dateien selbst nach (ohne neue APK). Claude-Fassung: Claude zeigt immer die neueste. */
  const RUHIG = new Set(['start', 'vokabeln', 'pruefungen', 'material', 'mehr', 'einstellungen', 'daten', 'ueber', 'lizenzen', 'anleitungen', 'anleitung', 'fehlerheft', 'installieren', 'sicherung', 'ki', 'lerncode']);
  let anwenden = null, neueFassung = '';
  const versuche = () => {
    if (!anwenden) return;
    const a = LL.aktuell(); if (!a || !RUHIG.has(a.name)) return;
    if (document.visibilityState === 'visible') {
      if (document.querySelector('dialog[open], .dialog-hg')) return;
      const f = document.activeElement; if (f && f.matches && f.matches('input, textarea, select, [contenteditable="true"]')) return;
    }
    const tun = anwenden; anwenden = null;
    Promise.resolve(LL.jetztSpeichern && LL.jetztSpeichern()).catch(() => {}).then(() => { try { sessionStorage.setItem('openlab-neu', neueFassung || '1'); } catch (e) { /* egal */ } tun(); });
  };
  LL.updateVormerken = (tun, fassung) => { anwenden = tun; neueFassung = fassung || ''; versuche(); };
  (LL.nachSeite = LL.nachSeite || []).push(() => setTimeout(versuche, 80));
  document.addEventListener('visibilitychange', versuche);
  setInterval(versuche, 60 * 1000);
  try { if (sessionStorage.getItem('openlab-neu')) { sessionStorage.removeItem('openlab-neu'); setTimeout(() => LL.meldung(`OpenLab ist jetzt auf dem neuesten Stand (${LL.VERSION}).`, 'gut'), 600); } } catch (e) { /* egal */ }

  /* Android-App: die App lädt neue Dateien selbst (Brücke OpenLabAndroid). Nur wenn sich der Android-Teil ändert, braucht es eine neue APK. */
  if (LL.apk) {
    const br = window.OpenLabAndroid || {}; const selbst = typeof br.updateSuchen === 'function';
    const apkLaden = () => { location.href = 'https://github.com/open-a25/openlab/releases/latest/download/OpenLab.apk'; LL.meldung('Die neue APK wird im Browser geladen. Öffne sie danach und tippe auf Installieren. Deine Daten bleiben erhalten.', '', {dauer: 9000}); };
    let stand = 'aktuell', warte = null, apkGemeldet = false;
    LL.androidUpdate = (art, fassung) => {
      if (art === 'sucht') return;
      stand = art;
      if (art === 'bereit') LL.updateVormerken(() => br.updateAnwenden(), fassung);
      if (art === 'apk' && !apkGemeldet && !warte) { apkGemeldet = true; LL.meldung('Für die neue Fassung braucht OpenLab ein kurzes App-Update. Android fragt dich dabei einmal.', '', {text: 'Laden', tun: apkLaden, dauer: 12000}); }
      if (warte) { const w = warte; warte = null; w(art === 'bereit' || art === 'apk' ? 'neu' : art); }
    };
    LL.update = {
      apk: true,
      bereit: () => stand === 'bereit' || stand === 'apk',
      suchen: () => selbst ? new Promise(ok => { warte = ok; br.updateSuchen(); setTimeout(() => { if (warte === ok) { warte = null; ok('offline'); } }, 180000); }) : Promise.resolve('kein'),
      installieren: () => stand === 'bereit' ? br.updateAnwenden() : apkLaden()
    };
  }
  /* Web-App: Service Worker speichert die App-Dateien für offline und holt neue Fassungen */
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !LL.apk && !LL.claude) {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      const fertigInstalliert = w => new Promise(ok => { if (!w || w.state === 'installed' || w.state === 'redundant' || w.state === 'activated') { ok(); return; } w.addEventListener('statechange', () => { if (w.state !== 'installing') ok(); }); });
      const vormerken = () => { if (reg.waiting && navigator.serviceWorker.controller) LL.updateVormerken(() => reg.waiting && reg.waiting.postMessage('jetzt')); };
      LL.update = {
        bereit: () => !!reg.waiting && !!navigator.serviceWorker.controller,
        suchen: async () => { if (!navigator.onLine) return 'offline'; try { await reg.update(); } catch (e) { return 'offline'; } await fertigInstalliert(reg.installing); vormerken(); return reg.waiting ? 'neu' : 'aktuell'; },
        installieren: () => { if (reg.waiting) reg.waiting.postMessage('jetzt'); else location.reload(); }
      };
      const beobachte = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed') vormerken(); });
      beobachte(reg.installing); reg.addEventListener('updatefound', () => beobachte(reg.installing));
      let neu = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (neu) return; neu = true; location.reload(); });
      vormerken();
      /* Nachsehen: beim Start, wenn die App wieder nach vorn kommt (höchstens alle 15 Minuten) und alle 30 Minuten */
      let zuletzt = Date.now();
      const nachsehen = () => { if (navigator.onLine && Date.now() - zuletzt > 15 * 60 * 1000) { zuletzt = Date.now(); reg.update().catch(() => {}); } };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') nachsehen(); });
      setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) { zuletzt = Date.now(); reg.update().catch(() => {}); } }, 30 * 60 * 1000);
    } catch (e) { console.warn('Offline-Modus nicht verfügbar', e); }
  }
})();
