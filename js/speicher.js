/* OpenLab – Speichern auf dem Gerät (IndexedDB), Sicherung als Datei, alles löschen.
   Nichts davon verlässt das Gerät. */
'use strict';
{
  const LL = window.LL;
  const SCHLUESSEL = ['profil', 'sets', 'lernstand', 'fehlerheft', 'material', 'verlauf', 'bestwerte', 'pruefungen', 'auftraege', 'welt'];
  const LEER = () => ({profil: null, sets: [], lernstand: {}, fehlerheft: {}, material: [], verlauf: {}, bestwerte: {}, pruefungen: [], auftraege: [], welt: {}});
  LL.d = LEER();
  let db = null, nurImSpeicher = false;
  const offen = () => new Promise((ok, nein) => {
    const r = indexedDB.open('openlab', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); r.onblocked = () => nein(new Error('blockiert'));
  });
  const tx = (art, f) => new Promise((ok, nein) => { const t = db.transaction('kv', art); const s = t.objectStore('kv'); const r = f(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => nein(t.error); t.onabort = () => nein(t.error); });

  LL.laden = async () => {
    try {
      db = await offen();
      const werte = await Promise.all(SCHLUESSEL.map(k => new Promise((ok, nein) => { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); })));
      SCHLUESSEL.forEach((k, i) => { if (werte[i] !== undefined) LL.d[k] = werte[i]; });
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) {
      console.warn(e); nurImSpeicher = true;
      setTimeout(() => LL.meldung('Dieser Browser erlaubt kein dauerhaftes Speichern (vielleicht ein privates Fenster). Deine Arbeit geht beim Schließen verloren.', 'warn'), 800);
    }
  };

  /* Änderungen sammeln und kurz danach schreiben */
  const offenG = new Set(); let uhr = null;
  const schreiben = async () => {
    uhr = null; if (nurImSpeicher || !db || !offenG.size) return; const k = [...offenG]; offenG.clear();
    try { await tx('readwrite', s => { k.forEach(x => s.put(LL.d[x], x)); }); }
    catch (e) { console.error(e); LL.meldung(/quota/i.test(e && e.name || '') ? 'Der Speicher auf diesem Gerät ist voll. Lösche altes Material oder speichere eine Sicherung.' : 'Speichern hat gerade nicht geklappt.', 'warn'); }
  };
  LL.merke = (...k) => { k.forEach(x => offenG.add(x)); if (!uhr) uhr = setTimeout(schreiben, 250); };
  LL.jetztSpeichern = () => { if (uhr) clearTimeout(uhr); return schreiben(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') LL.jetztSpeichern(); });
  window.addEventListener('pagehide', () => LL.jetztSpeichern());

  /* ---------- Sicherung ---------- */
  LL.sicherungText = async () => {
    await LL.jetztSpeichern();
    const daten = {}; SCHLUESSEL.forEach(k => { daten[k] = LL.d[k]; });
    return JSON.stringify({app: 'OpenLab', art: 'sicherung', version: 1, datum: new Date().toISOString(), daten});
  };
  LL.sicherungSpeichern = async () => { const r = await LL.speichereDatei(`openlab-sicherung-${LL.u.tagIso()}.json`, await LL.sicherungText()); if (r !== false) LL.sicherungGemacht(); return r; };
  LL.sicherungGemacht = () => { if (LL.d.profil) { LL.d.profil.letzteSicherung = Date.now(); LL.merke('profil'); } };
  /* einzelne Werte außerhalb der Lerndaten (z. B. der gewählte Speicherort der Sicherung) */
  LL.kvLesen = k => db ? new Promise(ok => { try { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined); } catch (e) { ok(undefined); } }) : Promise.resolve(undefined);
  LL.kvSchreiben = (k, v) => db ? tx('readwrite', s => v === undefined ? s.delete(k) : s.put(v, k)).catch(() => {}) : Promise.resolve();
  LL.sicherungPruefen = text => {
    let j; try { j = JSON.parse(text); } catch (e) { throw new Error('Das ist keine OpenLab-Sicherung. Die Datei lässt sich nicht lesen.'); }
    if (!j || j.app !== 'OpenLab' || j.art !== 'sicherung' || !j.daten || typeof j.daten !== 'object') throw new Error('Das ist keine OpenLab-Sicherung.');
    if (j.version > 1) throw new Error('Diese Sicherung stammt aus einer neueren Fassung von OpenLab. Aktualisiere zuerst die App.');
    const d = j.daten, aus = LEER();
    if (d.profil && typeof d.profil === 'object') aus.profil = d.profil;
    if (Array.isArray(d.sets)) aus.sets = d.sets.filter(s => s && Array.isArray(s.karten));
    ['lernstand', 'fehlerheft', 'verlauf', 'bestwerte', 'welt'].forEach(k => { if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) aus[k] = d[k]; });
    if (Array.isArray(d.material)) aus.material = d.material.filter(m => m && Array.isArray(m.seiten));
    if (Array.isArray(d.pruefungen)) aus.pruefungen = d.pruefungen.filter(p => p && Array.isArray(p.themen) && Array.isArray(p.aufgaben));
    if (Array.isArray(d.auftraege)) aus.auftraege = d.auftraege.filter(x => x && Array.isArray(x.teile));
    return {daten: aus, datum: j.datum};
  };
  /* Sicherung zu den Daten auf diesem Gerät dazunehmen: Neues kommt dazu, Gleiches (gleiche Kennung) wird durch die neuere Fassung ersetzt.
     Beispiele und das Profil bleiben, Lernstand wird nur ergänzt. */
  LL.sicherungDazu = async daten => {
    const z = {neu: 0, ersetzt: 0};
    ['sets', 'pruefungen', 'material', 'auftraege'].forEach(k => {
      const hier = LL.d[k] || (LL.d[k] = []);
      (daten[k] || []).forEach(x => {
        if (!x || !x.id || x.beispiel) return;
        const i = hier.findIndex(y => y && y.id === x.id);
        if (i >= 0) { hier[i] = x; z.ersetzt++; } else { hier.push(x); z.neu++; }
      });
    });
    ['lernstand', 'fehlerheft', 'verlauf', 'bestwerte', 'welt'].forEach(k => { if (daten[k] && typeof daten[k] === 'object') LL.d[k] = Object.assign({}, daten[k], LL.d[k] || {}); });
    LL.merke(...SCHLUESSEL); await LL.jetztSpeichern(); return z;
  };
  LL.sicherungEinspielen = async daten => { SCHLUESSEL.forEach(k => { LL.d[k] = daten[k]; }); LL.merke(...SCHLUESSEL); await LL.jetztSpeichern(); };

  LL.allesLoeschen = async () => {
    LL.d = LEER(); if (uhr) clearTimeout(uhr); offenG.clear();
    try { if (db) await tx('readwrite', s => s.clear()); } catch (e) { console.error(e); }
    try { localStorage.clear(); sessionStorage.clear(); } catch (e) { /* egal */ }
  };
}
