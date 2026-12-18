/* OpenLab – Start der App: Daten laden, Darstellung, Seitenwechsel, Offline-Unterstützung. */
'use strict';
(async () => {
  const LL = window.LL;
  await LL.laden();
  /* Ein geteilter Link vor dem ersten Einrichten: nach dem Einrichten dorthin */
  if (!LL.d.profil && location.hash.startsWith('#/teilen/')) { try { sessionStorage.setItem('openlab-ziel', location.hash.slice(2)); } catch (e) { /* egal */ } }
  LL.darstellung();
  window.addEventListener('hashchange', () => LL.zeigen());
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => LL.darstellung());
  LL.zeigen();

  /* Offline: Service Worker speichert die App-Dateien. Neue Fassung: Hinweis zum Neuladen. */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      const melde = w => { w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) LL.meldung('Eine neue Fassung von OpenLab ist da.', '', {text: 'Neu laden', tun: () => { w.postMessage('jetzt'); } }); }); };
      if (reg.installing) melde(reg.installing);
      reg.addEventListener('updatefound', () => melde(reg.installing));
      let neu = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (neu) return; neu = true; location.reload(); });
    } catch (e) { console.warn('Offline-Modus nicht verfügbar', e); }
  }
})();
