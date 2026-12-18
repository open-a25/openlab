/* OpenLab – Lernspiele mit dem eigenen Material: Paare finden und Blitzrunde.
   Ergebnisse zählen für Wiederholung und Fehlerheft. Keine Glücksspiel-Elemente, keine Strafen. */
'use strict';
{
  const LL = window.LL, {esc, misch, glatt} = LL.u;

  LL.seite('spiel/', {
    vollbild: true, titel: a => a[1] === 'blitz' ? 'Blitzrunde' : 'Paare finden', zurueck: a => a[0].startsWith('p~') ? 'pruefung/' + a[0].slice(2) : 'set/' + a[0], hilfe: a => a[1] === 'blitz' ? 'blitz' : 'paare',
    zeige: (el, [id, art]) => {
      const q = LL.spielQuelle(id); if (!q) { LL.gehe(id.startsWith('p~') ? 'pruefungen' : 'vokabeln'); return; }
      const {s, karten} = q;
      if (karten.length < (art === 'blitz' ? 4 : 3)) { el.innerHTML = `<div class="karte"><p>Für dieses Spiel braucht es mindestens ${art === 'blitz' ? 4 : 3} ${s.pruefung ? 'kurze Karteikarten mit Text' : 'vollständige Wörter'}.</p><a class="kn" href="#/${s.zurueck}">Zurück</a></div>`; return; }
      return art === 'blitz' ? blitz(el, s, karten) : paare(el, s, karten);
    }
  });

  /* Spielmaterial: ein Vokabelset oder die kurzen Text-Karteikarten einer Prüfung (id „p~PID“) */
  LL.spielQuelle = id => {
    if (id.startsWith('p~')) {
      const p = LL.ex && LL.ex.von(id.slice(2)); if (!p) return null;
      const kurz = t => t && t.length <= 90;
      const karten = p.aufgaben.filter(a => a.typ === 'karte' && a.vorne && a.hinten && !a.vorne.bild && !a.hinten.bild && kurz(a.vorne.text) && kurz(a.hinten.text))
        .map(a => ({karte: {id: a.id, a: a.vorne.text, b: a.hinten.text}, key: LL.ex.key(p, a), info: {pid: p.id, aid: a.id}}));
      const s = {id, sprache: 'de', sprache2: 'de', pruefung: true, zurueck: 'pruefung/' + p.id, karten: []};
      karten.forEach(x => { x.set = s; });
      return {s, karten};
    }
    const s = LL.setVon(id); if (!s) return null; s.zurueck = 'set/' + s.id;
    return {s, karten: s.karten.filter(k => k.a && k.b).map(k => ({set: s, karte: k, key: `v:${s.id}:${k.id}`, info: {setId: s.id, kartenId: k.id}}))};
  };

  /* ---------- Paare finden: alle Karten offen, zusammengehörige antippen ---------- */
  const paare = (el, s, karten) => {
    const runden = []; const auswahl = misch(karten.filter(x => LL.wh.faellig(x.key) || LL.wh.neu(x.key))).concat(misch(karten)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 18);
    for (let i = 0; i < auswahl.length; i += 6) runden.push(auswahl.slice(i, i + 6)); if (runden.length > 1 && runden[runden.length - 1].length < 3) runden[runden.length - 2].push(...runden.pop());
    let r = 0; const fehler = new Set(); const start = Date.now(); let versuche = 0;
    const zeige = () => {
      const g = runden[r]; const kacheln = misch(g.flatMap((x, i) => [{i, t: x.karte.a, s: 'a'}, {i, t: x.karte.b, s: 'b'}]));
      el.innerHTML = `<p class="leise klein mitte">Runde ${r + 1} von ${runden.length} · ${LL.t('Finde, was zusammengehört.', 'Zusammengehörige Karten antippen.')}</p>
        <div class="paare-feld">${kacheln.map((k, j) => `<button class="kachel ${k.s}" data-j="${j}" ${LL.la(LL.sprVon(s, k.s))}><span>${esc(k.t)}</span></button>`).join('')}</div>`;
      let wahl = null; let offen = g.length;
      el.querySelector('.paare-feld').onclick = e => {
        const b = e.target.closest('.kachel'); if (!b || b.disabled) return; const k = kacheln[+b.dataset.j];
        if (wahl == null) { wahl = +b.dataset.j; b.classList.add('gewaehlt'); if (k.s === 'a' && LL.kannHoeren(s.sprache)) LL.sprich(k.t, s.sprache); return; }
        const w = kacheln[wahl]; const bw = el.querySelector(`[data-j="${wahl}"]`);
        if (+b.dataset.j === wahl) { b.classList.remove('gewaehlt'); wahl = null; return; }
        versuche++;
        const passt = w.s !== k.s && (w.i === k.i || glatt(g[w.i].karte[w.s]) === glatt(g[k.i].karte[w.s]) && glatt(g[w.i].karte[k.s]) === glatt(g[k.i].karte[k.s]));
        if (passt) {
          [b, bw].forEach(x => { x.disabled = true; x.classList.remove('gewaehlt'); x.classList.add('weg'); });
          const x = g[w.i]; LL.wh.werte(x.key, fehler.has(x.key) ? 'fast' : 'richtig', x.info); offen--;
          if (!offen) setTimeout(() => { r++; if (r < runden.length) zeige(); else ende(); }, 450);
        } else {
          /* Die zuerst gewählte Karte zählt als Fehler (einmal pro Wort) */
          const x = g[w.i]; if (!fehler.has(x.key)) { fehler.add(x.key); LL.wh.werte(x.key, 'falsch', {...x.info, antwort: g[k.i].karte[k.s]}); }
          [b, bw].forEach(y => y.classList.add('wackeln')); setTimeout(() => [b, bw].forEach(y => y.classList.remove('wackeln', 'gewaehlt')), 450);
        }
        wahl = null;
      };
    };
    const ende = () => {
      const sek = Math.round((Date.now() - start) / 1000); const n = auswahl.length;
      el.innerHTML = `<section class="karte ende mitte ${LL.schule() && !fehler.size ? 'feiern' : ''}">${LL.schule() && !fehler.size ? '<div class="konfetti" aria-hidden="true">' + Array.from({length: 18}, (_, k) => `<i style="--k:${k}"></i>`).join('') + '</div>' : ''}
        <h2>${LL.t('Alle Paare gefunden!', 'Fertig')}</h2><p class="gross-zahl">${n} Paare</p><p class="leise">${fehler.size ? `${fehler.size} ${fehler.size === 1 ? 'Wort' : 'Wörter'} beim ersten Versuch daneben` : 'Kein einziger Fehlgriff'} · ${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, '0')} Minuten</p>
        <div class="kn-spalte"><button class="kn haupt gross" data-nochmal>Nochmal spielen</button><a class="kn" href="#/${s.zurueck}">Fertig</a></div></section>`;
      el.querySelector('[data-nochmal]').onclick = () => LL.zeigen(); void versuche;
    };
    zeige();
  };

  /* ---------- Blitzrunde: 60 Sekunden, auch ohne Zeitdruck ---------- */
  const blitz = (el, s, karten) => {
    let uhr = null; const best = LL.d.bestwerte['blitz:' + s.id] || 0;
    el.innerHTML = `<section class="karte start-karte">${LL.szene('blitz')}<h2>Blitzrunde</h2><p class="leise">${LL.t('Wie viele Wörter schaffst du in 60 Sekunden?', 'So viele wie möglich in 60 Sekunden.')}${best ? ` Dein bisher bestes Ergebnis: ${best}.` : ''}</p>
      <div class="kn-spalte"><button class="kn haupt gross" data-zeit="1">${LL.icon('blitz')} 60 Sekunden</button><button class="kn gross" data-zeit="0">Ohne Zeitdruck (20 Fragen)</button></div></section>`;
    el.addEventListener('click', e => { const b = e.target.closest('[data-zeit]'); if (b) los(b.dataset.zeit === '1'); });
    const los = mitZeit => {
      let punkte = 0, falsch = 0, gestellt = 0, ende = mitZeit ? Date.now() + 60000 : 0, letzte = null; const fehlerKeys = new Set();
      el.innerHTML = `<div class="blitz-kopf">${mitZeit ? '<div class="blitz-uhr" role="timer" aria-live="off"><span></span><b>60</b></div>' : '<b class="blitz-zahl"></b>'}<b class="blitz-punkte" aria-live="polite">0 richtig</b></div><div class="aufgabe"></div>`;
      const box = el.querySelector('.aufgabe');
      if (mitZeit) uhr = setInterval(() => { const rest = Math.max(0, ende - Date.now()); const u = el.querySelector('.blitz-uhr'); if (!u) { clearInterval(uhr); return; } u.querySelector('b').textContent = Math.ceil(rest / 1000); u.querySelector('span').style.width = (rest / 600) + '%'; if (!rest) { clearInterval(uhr); fertig(); } }, 200);
      const frage = () => {
        if (!mitZeit && gestellt >= 20) return fertig();
        if (!mitZeit) el.querySelector('.blitz-zahl').textContent = `${gestellt + 1} von 20`;
        let x; do { x = karten[Math.floor(Math.random() * karten.length)]; } while (karten.length > 1 && x === letzte); letzte = x; gestellt++;
        const andere = misch(karten.filter(y => glatt(y.karte.b) !== glatt(x.karte.b))).slice(0, 3).map(y => y.karte.b);
        const opts = misch([x.karte.b, ...andere]);
        box.innerHTML = `<div class="frage"><p class="frage-text" ${LL.la(LL.sprA(s))}>${esc(x.karte.a)}</p></div><div class="optionen-liste">${opts.map((o, k) => `<button class="option" data-o="${k}" ${LL.la(LL.sprB(s))}><span class="taste">${k + 1}</span>${esc(o)}</button>`).join('')}</div>`;
        let weg = false;
        const waehle = k => {
          if (weg) return; weg = true; const ok = glatt(opts[k]) === glatt(x.karte.b);
          box.querySelectorAll('.option').forEach((b, j) => { b.disabled = true; if (glatt(opts[j]) === glatt(x.karte.b)) b.classList.add('richtig'); else if (j === k) b.classList.add('falsch'); });
          if (ok) { punkte++; if (!fehlerKeys.has(x.key)) LL.wh.werte(x.key, 'richtig', x.info); }
          else { falsch++; if (!fehlerKeys.has(x.key)) { fehlerKeys.add(x.key); LL.wh.werte(x.key, 'falsch', {...x.info, antwort: opts[k]}); } }
          el.querySelector('.blitz-punkte').textContent = `${punkte} richtig`;
          setTimeout(() => { if (box.isConnected && (!mitZeit || Date.now() < ende)) frage(); }, ok ? 250 : 900);
        };
        box.querySelector('.optionen-liste').onclick = e => { const b = e.target.closest('[data-o]'); if (b) waehle(+b.dataset.o); };
        box.onkeydown = null;
      };
      const taste = e => { if (!box.isConnected) { document.removeEventListener('keydown', taste); return; } const n = +e.key; const b = box.querySelector(`[data-o="${n - 1}"]`); if (b && !b.disabled) b.click(); };
      document.addEventListener('keydown', taste);
      const fertig = () => {
        clearInterval(uhr); document.removeEventListener('keydown', taste);
        let neuBest = false; if (mitZeit && punkte > (LL.d.bestwerte['blitz:' + s.id] || 0)) { LL.d.bestwerte['blitz:' + s.id] = punkte; LL.merke('bestwerte'); neuBest = best > 0; }
        el.innerHTML = `<section class="karte ende mitte ${LL.schule() && neuBest ? 'feiern' : ''}">${LL.schule() && neuBest ? '<div class="konfetti" aria-hidden="true">' + Array.from({length: 18}, (_, k) => `<i style="--k:${k}"></i>`).join('') + '</div>' : ''}
          <h2>${mitZeit ? 'Zeit um!' : 'Fertig!'}</h2><p class="gross-zahl">${punkte} richtig</p><p class="leise">${falsch ? `${falsch} daneben` : 'Nichts daneben'}${neuBest ? ' · Dein neues bestes Ergebnis!' : ''}</p>
          <div class="kn-spalte"><button class="kn haupt gross" data-nochmal>Nochmal</button><a class="kn" href="#/${s.zurueck}">Fertig</a></div></section>`;
        el.querySelector('[data-nochmal]').onclick = () => LL.zeigen();
      };
      frage();
    };
    return {weg: () => clearInterval(uhr)};
  };
}
