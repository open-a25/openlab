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

  /* Offline: Service Worker speichert die App-Dateien. Neue Fassung: Hinweis zum Neuladen. */
  /* Android-App: neue Fassung auf GitHub nachsehen und als APK laden */
  if (LL.apk) {
    const zahl = v => String(v || '0').replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
    const neuer = (a, b) => { const x = zahl(a), y = zahl(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
    let gefunden = false;
    LL.update = {
      apk: true,
      bereit: () => gefunden,
      suchen: async () => { if (!navigator.onLine) return 'offline'; try { const r = await fetch('https://api.github.com/repos/open-a25/openlab/releases/latest', {cache: 'no-store'}); if (!r.ok) return 'offline'; const j = await r.json(); gefunden = neuer(j.tag_name, LL.VERSION); return gefunden ? 'neu' : 'aktuell'; } catch (e) { return 'offline'; } },
      installieren: () => { location.href = 'https://github.com/open-a25/openlab/releases/latest/download/OpenLab.apk'; LL.meldung('Die neue APK wird im Browser geladen. Öffne sie danach zum Installieren. Deine Daten bleiben erhalten.', '', {dauer: 9000}); }
    };
    setTimeout(async () => { if (await LL.update.suchen() === 'neu') LL.meldung('Eine neue Fassung von OpenLab ist da.', '', {text: 'Laden', tun: () => LL.update.installieren()}); }, 4000);
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !LL.apk && !LL.claude) {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      /* Update-Knopf: neue Fassung suchen und mit einem Tipp installieren */
      const fertigInstalliert = w => new Promise(ok => { if (!w || w.state === 'installed' || w.state === 'redundant' || w.state === 'activated') { ok(); return; } w.addEventListener('statechange', () => { if (w.state !== 'installing') ok(); }); });
      LL.update = {
        bereit: () => !!reg.waiting && !!navigator.serviceWorker.controller,
        suchen: async () => { if (!navigator.onLine) return 'offline'; try { await reg.update(); } catch (e) { return 'offline'; } await fertigInstalliert(reg.installing); return reg.waiting ? 'neu' : 'aktuell'; },
        installieren: () => { if (reg.waiting) reg.waiting.postMessage('jetzt'); else location.reload(); }
      };
      const melde = w => { w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) LL.meldung('Eine neue Fassung von OpenLab ist da.', '', {text: 'Jetzt aktualisieren', tun: () => { w.postMessage('jetzt'); } }); }); };
      if (reg.installing) melde(reg.installing);
      reg.addEventListener('updatefound', () => melde(reg.installing));
      let neu = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (neu) return; neu = true; location.reload(); });
      if (reg.waiting && navigator.serviceWorker.controller) LL.meldung('Eine neue Fassung von OpenLab ist da.', '', {text: 'Jetzt aktualisieren', tun: () => LL.update.installieren()});
      setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) reg.update().catch(() => {}); }, 30 * 60 * 1000);
    } catch (e) { console.warn('Offline-Modus nicht verfügbar', e); }
  }
})();
