/* OpenLab – Zusatzfunktionen:
   Fokus-Timer mit Pausen, Lernduell auf einem Gerät, Begriffe erklären (zwei Personen, verbotene Wörter),
   mündliche Prüfung üben, „Morgen ist die Arbeit“, Kapitel und Definitionen aus langen Skripten.
   Keine Ranglisten, keine Konten, nichts verlässt das Gerät. Namen im Duell werden nicht gespeichert. */
'use strict';
{
  const LL = window.LL, {esc, misch, glatt, mehrzahl, neueId, $, $$} = LL.u;

  /* Kleiner Ton (ohne Datei) und Vibration, wenn erlaubt */
  const ton = () => { try { const c = new (window.AudioContext || window.webkitAudioContext)(); [0, .25].forEach(t => { const o = c.createOscillator(); const g = c.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(.0001, c.currentTime + t); g.gain.exponentialRampToValueAtTime(.2, c.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + t + .2); o.connect(g).connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + .22); }); setTimeout(() => c.close(), 800); } catch (e) { /* kein Ton */ } try { navigator.vibrate && navigator.vibrate([150, 80, 150]); } catch (e) { /* egal */ } };
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  /* ---------- Fokus-Timer ---------- */
  const FOKUS = [[25, 5, 'Klassisch'], [15, 3, 'Kurz'], [45, 10, 'Lang']];
  LL.seite('fokus', {
    titel: 'Fokus-Timer', bereich: 'mehr', zurueck: 'mehr', hilfe: 'fokus',
    zeige: el => {
      const st = LL.d.profil.fokus || (LL.d.profil.fokus = {lern: LL.schule() ? 15 : 25, pause: LL.schule() ? 3 : 5});
      let lauf = null; let uhr = null; let wl = null;
      const wach = async an => { try { if (an && 'wakeLock' in navigator) wl = await navigator.wakeLock.request('screen'); else if (!an && wl) { wl.release(); wl = null; } } catch (e) { /* nicht möglich */ } };
      const zeichne = () => {
        if (!lauf) {
          el.innerHTML = `<section class="karte start-karte">${LL.szene('blitz')}<h2>Konzentriert lernen</h2>
            <p class="leise">${LL.t('Eine Weile nur lernen, dann eine kurze Pause. Handy weg, Nachrichten aus.', 'Feste Lernblöcke mit kurzen Pausen.')}</p>
            <div class="chips" role="radiogroup">${FOKUS.map(([l, p, n]) => `<button class="chip" data-wahl="${l}/${p}" aria-pressed="${st.lern === l && st.pause === p}">${n}: ${l} + ${p} Min.</button>`).join('')}</div>
            <div class="feld-reihe"><label class="feld"><span>Lernen (Min.)</span><input type="number" min="5" max="90" data-lern value="${st.lern}"></label><label class="feld"><span>Pause (Min.)</span><input type="number" min="1" max="30" data-pause value="${st.pause}"></label></div>
            <button class="kn haupt gross" data-los>${LL.icon('uhr')} Starten</button>
            <p class="leise klein">Ein Ton zeigt das Ende an, wenn die App offen ist. Bildschirm bleibt an, wenn das Gerät es erlaubt.</p></section>`;
          return;
        }
        const rest = lauf.ende - Date.now(); const ges = (lauf.phase === 'lern' ? st.lern : st.pause) * 60000;
        el.innerHTML = `<section class="karte mitte fokus ${lauf.phase}"><p class="leise">${lauf.phase === 'lern' ? `Lernblock ${lauf.runde}` : 'Pause – steh auf, trink etwas, schau aus dem Fenster'}</p>
          <div class="fokus-ring" style="--p:${Math.max(0, Math.min(1, 1 - rest / ges))}"><b data-zeit>${mmss(rest)}</b></div>
          <div class="kn-reihe mitte">${lauf.pausiert ? '<button class="kn haupt" data-weiter>Weiter</button>' : '<button class="kn" data-halt>Anhalten</button>'}<button class="kn" data-ueberspringen>${lauf.phase === 'lern' ? 'Zur Pause' : 'Pause beenden'}</button><button class="kn gefahr" data-stop>Beenden</button></div>
          <p class="leise klein">${mehrzahl(lauf.fertig, 'Lernblock', 'Lernblöcke')} geschafft</p></section>`;
      };
      const phase = (ph, n) => { lauf = Object.assign(lauf || {runde: 0, fertig: 0}, {phase: ph, ende: Date.now() + n * 60000, pausiert: null}); if (ph === 'lern') lauf.runde++; zeichne(); };
      const tick = () => {
        if (!lauf || lauf.pausiert) return; const rest = lauf.ende - Date.now(); const z = $('[data-zeit]', el); if (z) z.textContent = mmss(rest);
        const r = $('.fokus-ring', el); if (r) r.style.setProperty('--p', Math.max(0, Math.min(1, 1 - rest / ((lauf.phase === 'lern' ? st.lern : st.pause) * 60000))));
        if (rest <= 0) { ton(); if (lauf.phase === 'lern') { lauf.fertig++; phase('pause', st.pause); LL.meldung('Pause! Gut gemacht.', 'gut'); } else { phase('lern', st.lern); LL.meldung('Weiter geht’s.'); } }
      };
      el.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.wahl) { const [l, p] = b.dataset.wahl.split('/').map(Number); st.lern = l; st.pause = p; LL.merke('profil'); zeichne(); }
        if (b.hasAttribute('data-los')) { st.lern = Math.max(5, Math.min(90, +$('[data-lern]', el).value || 25)); st.pause = Math.max(1, Math.min(30, +$('[data-pause]', el).value || 5)); LL.merke('profil'); phase('lern', st.lern); uhr = setInterval(tick, 500); wach(true); }
        if (b.hasAttribute('data-halt')) { lauf.pausiert = lauf.ende - Date.now(); zeichne(); }
        if (b.hasAttribute('data-weiter')) { lauf.ende = Date.now() + lauf.pausiert; lauf.pausiert = null; zeichne(); }
        if (b.hasAttribute('data-ueberspringen')) { if (lauf.phase === 'lern') { lauf.fertig++; phase('pause', st.pause); } else phase('lern', st.lern); }
        if (b.hasAttribute('data-stop')) { clearInterval(uhr); lauf = null; wach(false); zeichne(); }
      });
      zeichne();
      return {weg: () => { clearInterval(uhr); wach(false); }};
    }
  });

  /* ---------- Material für Duell und Spiele wählen ---------- */
  const quellen = (min = 4) => [
    ...LL.d.sets.map(s => ({id: s.id, name: s.titel, art: 'Vokabeln'})),
    ...(LL.d.pruefungen || []).map(p => ({id: 'p~' + p.id, name: p.titel, art: LL.t('Arbeit', 'Prüfung')}))
  ].map(q => Object.assign(q, LL.spielQuelle(q.id) || {karten: []})).filter(q => q.karten.length >= min);
  const quellAuswahl = (liste, aktuell) => liste.length ? `<label class="feld"><span>Womit?</span><select data-quelle>${liste.map(q => `<option value="${esc(q.id)}" ${q.id === aktuell ? 'selected' : ''}>${esc(q.name)} (${q.art}, ${q.karten.length})</option>`).join('')}</select></label>` : '';
  const mcFrage = (x, alle) => { const andere = misch(alle.filter(y => glatt(y.karte.b) !== glatt(x.karte.b))).slice(0, 3).map(y => y.karte.b); return {frage: x.karte.a, opts: misch([x.karte.b, ...andere]), richtig: x.karte.b}; };

  /* ---------- Lernduell auf einem Gerät ---------- */
  LL.seite('duell', {
    titel: 'Lernduell', bereich: 'mehr', zurueck: 'mehr', vollbild: true, hilfe: 'duell',
    vorZurueck: () => !document.querySelector('[data-duell-laeuft]') || LL.frage('Duell beenden?'),
    zeige: el => {
      const liste = quellen(4); let q = liste[0]; let sp = null;
      const start = () => {
        if (!liste.length) { el.innerHTML = `<section class="karte"><p>Für ein Duell braucht es ein Vokabelset oder eine ${LL.t('Arbeit', 'Prüfung')} mit mindestens 4 kurzen Karten.</p><a class="kn" href="#/mehr">Zurück</a></section>`; return; }
        el.innerHTML = `<section class="karte start-karte">${LL.szene('paare')}<h2>Lernduell</h2><p class="leise">Zwei Personen, ein Gerät. Ihr seid abwechselnd dran und beantwortet gleich viele Fragen.</p>
          ${quellAuswahl(liste, q.id)}
          <div class="feld-reihe"><label class="feld"><span>Person 1</span><input data-n1 maxlength="20" placeholder="Person 1" autocomplete="off"></label><label class="feld"><span>Person 2</span><input data-n2 maxlength="20" placeholder="Person 2" autocomplete="off"></label></div>
          <div class="chips" role="radiogroup">${[3, 5, 8].map(n => `<button class="chip" data-runden="${n}" aria-pressed="${n === 5}">${n} Fragen pro Person</button>`).join('')}</div>
          <button class="kn haupt gross" data-start>Los geht’s</button><p class="leise klein">Die Namen werden nicht gespeichert.</p></section>`;
      };
      const zug = () => {
        if (sp.i >= sp.runden * 2) return ende();
        const wer = sp.i % 2; const f = sp.fragen[sp.i];
        el.innerHTML = `<div data-duell-laeuft class="duell-stand"><span class="${wer ? '' : 'an'}">${esc(sp.namen[0])}: ${sp.punkte[0]}</span><span class="${wer ? 'an' : ''}">${esc(sp.namen[1])}: ${sp.punkte[1]}</span></div>
          <section class="karte mitte"><p class="leise">${esc(sp.namen[wer])} ist dran · Frage ${Math.floor(sp.i / 2) + 1} von ${sp.runden}</p><button class="kn haupt gross" data-zeigen>Bereit – Frage zeigen</button></section>`;
        $('[data-zeigen]', el).onclick = () => {
          el.querySelector('section').outerHTML = `<div class="frage"><p class="frage-text">${LL.reich(f.frage)}</p></div><div class="optionen-liste">${f.opts.map((o, k) => `<button class="option" data-o="${k}"><span class="taste">${k + 1}</span>${LL.reich(o)}</button>`).join('')}</div>`;
          $('.optionen-liste', el).onclick = e => {
            const b = e.target.closest('[data-o]'); if (!b || b.disabled) return; const ok = glatt(f.opts[+b.dataset.o]) === glatt(f.richtig);
            $$('.option', el).forEach((x, j) => { x.disabled = true; if (glatt(f.opts[j]) === glatt(f.richtig)) x.classList.add('richtig'); else if (x === b) x.classList.add('falsch'); });
            if (ok) sp.punkte[wer]++; sp.i++; setTimeout(zug, ok ? 700 : 1600);
          };
        };
      };
      const ende = () => {
        const [a, b] = sp.punkte; const sieg = a === b ? 'Unentschieden!' : `${esc(sp.namen[a > b ? 0 : 1])} gewinnt!`;
        el.innerHTML = `<section class="karte ende mitte"><h2>${sieg}</h2><p class="gross-zahl">${a} : ${b}</p><p class="leise">${esc(sp.namen[0])} gegen ${esc(sp.namen[1])}</p>
          <div class="kn-spalte"><button class="kn haupt gross" data-revanche>Revanche</button><a class="kn" href="#/mehr">Fertig</a></div></section>`;
        $('[data-revanche]', el).onclick = () => los(sp.namen, sp.runden);
      };
      const los = (namen, runden) => {
        const pool = misch(q.karten.slice()); const fragen = [];
        for (let i = 0; i < runden * 2; i++) fragen.push(mcFrage(pool[i % pool.length], q.karten));
        sp = {namen, runden, fragen, i: 0, punkte: [0, 0]}; zug();
      };
      el.addEventListener('change', e => { if (e.target.matches('[data-quelle]')) q = liste.find(x => x.id === e.target.value); });
      el.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.runden) $$('[data-runden]', el).forEach(x => x.setAttribute('aria-pressed', x === b));
        if (b.hasAttribute('data-start')) los([$('[data-n1]', el).value.trim() || 'Person 1', $('[data-n2]', el).value.trim() || 'Person 2'], +($('[data-runden][aria-pressed="true"]', el) || {dataset: {runden: 5}}).dataset.runden);
      });
      start();
    }
  });

  /* ---------- Begriffe erklären: einer erklärt, ohne die verbotenen Wörter zu sagen ---------- */
  const FUELL = new Set('der die das ein eine einer eines einem einen und oder aber mit von für auf aus bei nach über unter durch wird werden ist sind war hat haben kann können auch nicht sich dass wenn weil wie was wer the and with from that this which into are'.split(' '));
  const verboten = (begriff, erklaerung) => {
    const b = glatt(begriff);
    return [...new Set((erklaerung.match(/[\p{L}][\p{L}-]{4,}/gu) || []).filter(w => !FUELL.has(w.toLowerCase()) && !b.includes(glatt(w))))].sort((x, y) => y.length - x.length).slice(0, 3);
  };
  const begriffeVon = q => q.karten.filter(x => x.karte.a.length <= 40 && x.karte.b.length >= 3).map(x => ({begriff: x.karte.a, verboten: verboten(x.karte.a, x.karte.b), loesung: x.karte.b}));
  LL.seite('begriffe', {
    titel: 'Begriffe erklären', bereich: 'mehr', zurueck: 'mehr', vollbild: true, hilfe: 'begriffe',
    vorZurueck: () => !document.querySelector('[data-runde-laeuft]') || LL.frage('Spiel beenden?'),
    zeige: (el, args) => {
      const liste = quellen(6).filter(q => begriffeVon(q).length >= 6); let q = liste.find(x => x.id === args[0]) || liste[0]; let uhr = null; let sp = null;
      const start = () => {
        if (!liste.length) { el.innerHTML = `<section class="karte"><p>Dafür braucht es mindestens 6 kurze Begriffe mit Erklärung, z. B. Karteikarten einer ${LL.t('Arbeit', 'Prüfung')} oder ein Vokabelset.</p><a class="kn" href="#/mehr">Zurück</a></section>`; return; }
        el.innerHTML = `<section class="karte start-karte">${LL.szene('hoeren')}<h2>Begriffe erklären</h2>
          <p class="leise">Zu zweit: Eine Person sieht den Begriff und erklärt ihn – ohne den Begriff selbst und ohne die verbotenen Wörter. Die andere rät. Dann wird getauscht.</p>
          ${quellAuswahl(liste, q.id)}<button class="kn haupt gross" data-start>60 Sekunden starten</button></section>`;
      };
      const runde = () => {
        const karten = misch(begriffeVon(q)); let i = 0; const ende = Date.now() + 60000; sp.runde++;
        const karte = () => { const k = karten[i % karten.length];
          el.innerHTML = `<div data-runde-laeuft class="duell-stand"><span>Runde ${sp.runde}</span><b data-zeit>1:00</b><span>${sp.erraten} erraten</span></div>
            <section class="karte mitte begriff-karte"><p class="leise klein">Erkläre:</p><h2 class="begriff">${esc(k.begriff)}</h2>
            ${k.verboten.length ? `<p class="leise klein">Nicht sagen:</p><ul class="verboten">${k.verboten.map(v => `<li>${esc(v)}</li>`).join('')}</ul>` : ''}
            <details class="klein"><summary>Lösung zum Nachlesen</summary><p>${esc(k.loesung)}</p></details></section>
            <div class="kn-reihe drei"><button class="kn" data-skip>Überspringen</button><button class="kn gut-kn gross" data-ok>Erraten!</button></div>`;
          $('[data-ok]', el).onclick = () => { sp.erraten++; i++; karte(); }; $('[data-skip]', el).onclick = () => { i++; karte(); };
        };
        karte(); clearInterval(uhr);
        uhr = setInterval(() => { const r = ende - Date.now(); const z = $('[data-zeit]', el); if (z) z.textContent = mmss(r); if (r <= 0) { clearInterval(uhr); ton(); el.innerHTML = `<section class="karte ende mitte"><h2>Zeit um!</h2><p class="gross-zahl">${sp.erraten} erraten</p><p class="leise">Jetzt tauscht ihr: Die andere Person erklärt.</p><div class="kn-spalte"><button class="kn haupt gross" data-weiter>Nächste Runde</button><a class="kn" href="#/mehr">Fertig</a></div></section>`; $('[data-weiter]', el).onclick = () => { sp.erraten = 0; runde(); }; } }, 300);
      };
      el.addEventListener('change', e => { if (e.target.matches('[data-quelle]')) q = liste.find(x => x.id === e.target.value); });
      el.addEventListener('click', e => { if (e.target.closest('[data-start]')) { sp = {runde: 0, erraten: 0}; runde(); } });
      start();
      return {weg: () => clearInterval(uhr)};
    }
  });

  /* ---------- Mündliche Prüfung üben ---------- */
  LL.seite('muendlich/', {
    titel: 'Mündlich üben', bereich: 'pruefungen', zurueck: a => 'pruefung/' + a[0], vollbild: true, hilfe: 'muendlich',
    zeige: (el, [pid]) => {
      const p = LL.ex.von(pid); if (!p) { LL.gehe('pruefungen', true); return; }
      const fragen = misch(LL.ex.eintraege(p).filter(x => ['offen', 'karte'].includes(x.a.typ) && (x.a.typ === 'offen' ? x.a.frage : x.a.vorne && x.a.vorne.text)));
      let i = 0; let rec = null; let teile = []; let audio = null; let denk = null;
      if (!fragen.length) { el.innerHTML = `<section class="karte"><p>Dafür braucht es offene Fragen oder Karteikarten mit Text.</p><a class="kn" href="#/pruefung/${p.id}">Zurück</a></section>`; return; }
      const kannAufnehmen = !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      const frage = () => {
        if (i >= Math.min(fragen.length, 8)) { el.innerHTML = `<section class="karte ende mitte"><h2>Geschafft!</h2><p>${mehrzahl(i, 'Frage', 'Fragen')} laut beantwortet.</p><div class="kn-spalte"><button class="kn haupt gross" data-neu>Nochmal</button><a class="kn" href="#/pruefung/${p.id}">Fertig</a></div></section>`; $('[data-neu]', el).onclick = () => LL.zeigen(); return; }
        const x = fragen[i]; const text = x.a.typ === 'offen' ? x.a.frage : x.a.vorne.text;
        if (audio) { URL.revokeObjectURL(audio); audio = null; }
        el.innerHTML = `<p class="leise klein mitte">Frage ${i + 1} von ${Math.min(fragen.length, 8)}</p><div class="frage"><p class="frage-text lang">${LL.reich(text)}</p></div>
          <div class="kn-reihe mitte">${LL.vorlesKnopf(text)}<button class="kn" data-denk>${LL.icon('uhr')} 30 Sek. nachdenken</button>${kannAufnehmen ? `<button class="kn" data-auf>${LL.icon('hoeren')} Antwort aufnehmen</button>` : ''}</div>
          <p class="leise mitte">Antworte laut, so als säße dir jemand gegenüber.${kannAufnehmen ? ' Die Aufnahme bleibt nur so lange, bis du weitergehst.' : ''}</p>
          <div data-play></div><button class="kn haupt gross breit" data-fertig>Ich habe geantwortet</button>`;
      };
      const vergleich = () => {
        const x = fragen[i]; const punkte = x.a.typ === 'offen' ? (x.a.stichpunkte || []) : [x.a.hinten.text].filter(Boolean);
        const box = document.createElement('section'); box.className = 'karte vergleich';
        box.innerHTML = `<h3>Was gehört in die Antwort?</h3>${punkte.length ? `<div class="haken-liste">${punkte.map((s, k) => `<label class="haken-zeile"><input type="checkbox" data-sp="${k}"><span>${esc(s)}</span></label>`).join('')}</div>` : ''}
          ${x.a.loesung ? `<details class="musterloesung"><summary>Musterlösung</summary><div class="fliess">${LL.reich(x.a.loesung)}</div></details>` : ''}
          <div class="kn-reihe drei"><button class="kn schlecht-kn" data-e="falsch">Noch nicht</button><button class="kn mittel-kn" data-e="fast">Teilweise</button><button class="kn gut-kn" data-e="richtig">Gut erklärt</button></div>`;
        $('[data-fertig]', el).replaceWith(box);
        box.onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; LL.wh.werte(x.key, b.dataset.e, {pid: p.id, aid: x.a.id}); i++; frage(); };
      };
      el.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-fertig')) { if (rec && rec.state === 'recording') rec.stop(); clearInterval(denk); vergleich(); }
        if (b.hasAttribute('data-denk')) { let n = 30; b.disabled = true; clearInterval(denk); denk = setInterval(() => { n--; b.textContent = n > 0 ? `${n} Sek.` : 'Jetzt antworten!'; if (n <= 0) { clearInterval(denk); ton(); } }, 1000); }
        if (b.hasAttribute('data-auf')) {
          if (rec && rec.state === 'recording') { rec.stop(); return; }
          try { const strom = await navigator.mediaDevices.getUserMedia({audio: true}); teile = []; rec = new MediaRecorder(strom);
            rec.ondataavailable = d => teile.push(d.data); rec.onstop = () => { strom.getTracks().forEach(t => t.stop()); audio = URL.createObjectURL(new Blob(teile, {type: rec.mimeType})); const z = $('[data-play]', el); if (z) z.innerHTML = `<audio controls src="${audio}"></audio>`; const k = $('[data-auf]', el); if (k) k.textContent = 'Neu aufnehmen'; };
            rec.start(); b.textContent = 'Aufnahme stoppen'; }
          catch (x) { LL.meldung('Kein Zugriff aufs Mikrofon. Antworte einfach laut ohne Aufnahme.', 'warn'); }
        }
      });
      frage();
      return {weg: () => { clearInterval(denk); if (rec && rec.state === 'recording') rec.stop(); if (audio) URL.revokeObjectURL(audio); }};
    }
  });

  /* ---------- Morgen ist die Arbeit: kurzes Programm ---------- */
  LL.seite('morgen/', {
    titel: () => LL.t('Morgen ist die Arbeit', 'Kurz vor der Prüfung'), bereich: 'pruefungen', zurueck: a => 'pruefung/' + a[0], hilfe: 'morgen',
    zeige: (el, [pid]) => {
      const p = LL.ex.von(pid); if (!p) { LL.gehe('pruefungen', true); return; }
      const heute = new Date().toISOString().slice(0, 10); if (!p.morgen || p.morgen.datum !== heute) p.morgen = {datum: heute, erledigt: []};
      const stand = th => LL.ex.stand(p, th.id); const schwach = p.themen.map(th => ({th, s: stand(th)})).filter(x => x.s.n).sort((a, b) => a.s.sitzt / a.s.n - b.s.sitzt / b.s.n)[0];
      const fehler = LL.ex.eintraege(p).filter(x => LL.d.fehlerheft[x.key]).length;
      const SCHRITTE = [
        {id: 'fehler', t: 'Fehler wiederholen', x: fehler ? `${mehrzahl(fehler, 'Aufgabe', 'Aufgaben')} aus dem Fehlerheft – etwa 10 Minuten.` : 'Keine offenen Fehler. Stattdessen eine kurze Runde mit dem, was dran ist.', link: `#/pueben/${p.id}/mix`},
        {id: 'blatt', t: 'Leeres Blatt', x: schwach ? `Schreib auf, was du zu „${esc(schwach.th.titel)}“ weißt. Das Thema sitzt am wenigsten.` : 'Schreib aus dem Kopf auf, was du zu einem Thema weißt.', link: schwach ? `#/blatt/${p.id}/${schwach.th.id}` : `#/blatt/${p.id}`},
        {id: 'probe', t: LL.t('Kurze Probearbeit', 'Kurze Probeprüfung'), x: 'Ein paar gemischte Aufgaben ohne Hilfe, wie in der echten Situation.', link: `#/pueben/${p.id}/probe`},
        {id: 'packen', t: 'Sachen packen', x: LL.t('Stifte, Lineal, Taschenrechner, was erlaubt ist – heute schon einpacken.', 'Ausweis, erlaubte Hilfsmittel, Raum und Uhrzeit prüfen.')},
        {id: 'schlafen', t: 'Gut schlafen', x: 'Schlaf hilft dem Gedächtnis, Gelerntes zu festigen. Lieber früh ins Bett als bis spät in die Nacht lernen.'}
      ];
      const zeichne = () => {
        const n = SCHRITTE.filter(s => p.morgen.erledigt.includes(s.id)).length;
        el.innerHTML = `<section class="karte"><h2 translate="no">${esc(p.titel)}</h2><p class="leise">${LL.t('Ein kurzes Programm für heute. Kein Neues mehr lernen – wiederholen, was schon da ist.', 'Kompaktes Programm: wiederholen statt neu lernen.')}</p>${LL.ex.balken({n: SCHRITTE.length, sitzt: n, lernen: 0, neu: SCHRITTE.length - n})}</section>
          ${SCHRITTE.map((s, i) => { const ok = p.morgen.erledigt.includes(s.id); return `<section class="karte morgen-schritt ${ok ? 'erledigt' : ''}"><div class="anl-nr">${ok ? '✓' : i + 1}</div><div><h3>${s.t}</h3><p class="klein">${s.x}</p>
            <div class="kn-reihe">${s.link ? `<a class="kn ${ok ? '' : 'haupt'}" href="${s.link}">Los</a>` : ''}<button class="kn" data-hak="${s.id}">${ok ? 'Doch nicht' : 'Erledigt'}</button></div></div></section>`; }).join('')}
          ${n === SCHRITTE.length ? `<aside class="tipp">${LL.icon('stern')}<p><b>Alles erledigt.</b> Du bist vorbereitet. Viel Erfolg!</p></aside>` : ''}`;
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-hak]'); if (!b) return; const l = p.morgen.erledigt; const k = l.indexOf(b.dataset.hak); if (k < 0) l.push(b.dataset.hak); else l.splice(k, 1); LL.merke('pruefungen'); zeichne(); });
      zeichne();
    }
  });

  /* ---------- Kapitel und Definitionen aus langen Skripten ---------- */
  /* Überschriften: nummeriert („2.3 Varianz“, „Kapitel 4“) oder kurze Zeile ohne Satzzeichen am Ende, gefolgt von Text */
  const UEBERSCHRIFT = /^\s*(?:(kapitel|chapter|teil|abschnitt|lektion|vorlesung)\s+\d+[.:]?\s*.*|\d{1,2}(?:\.\d{1,2}){0,2}\.?\s+[\p{Lu}][^.!?]{2,70})$/iu;
  LL.kapitelFinden = m => {
    const out = [];
    m.seiten.forEach((s, si) => { let off = 0; (s.text || '').split('\n').forEach(z => {
      const pos = si * 1e7 + off; off += z.length + 1;
      const t = z.trim(); if (t.length < 4 || t.length > 80 || !UEBERSCHRIFT.test(t) || /\d{4,}|[=+<>]/.test(t)) return;
      const tiefe = (t.match(/^\d+(\.\d+)*/) || [''])[0].split('.').filter(Boolean).length || 1;
      if (tiefe > 2) return; if (out.length && glatt(out[out.length - 1].titel) === glatt(t)) return;
      out.push({titel: t.replace(/\s+/g, ' '), seite: s, tiefe, pos});
    }); });
    /* Seitenbereiche */
    out.forEach((k, i) => { const von = m.seiten.indexOf(k.seite); const bis = i + 1 < out.length ? Math.max(von, m.seiten.indexOf(out[i + 1].seite) - (out[i + 1].seite === k.seite ? 0 : 1)) : m.seiten.length - 1; k.von = von; k.bis = Math.max(von, bis); });
    return out.filter(k => k.tiefe === 1).length >= 2 ? out.filter(k => k.tiefe === 1) : out;
  };
  const DEF = [/^(.{3,60}?)\s+(?:ist|sind|bezeichnet|nennt man|heißt|heißen)\s+(.{12,240}?[.])/u, /^(?:Definition|Def\.)\s*:?\s*(.{3,60}?)[:–-]\s*(.{12,240})/iu, /^(.{3,60}?)\s*:\s+(.{20,240})$/u, /(?:Unter|Als)\s+(.{3,60}?)\s+(?:versteht|bezeichnet)\s+man\s+(.{12,240}?[.])/u];
  LL.definitionenFinden = m => {
    const out = []; const gesehen = new Set();
    m.seiten.forEach((s, si) => (s.text || '').split(/\n|(?<=[.!?])\s+(?=[A-ZÄÖÜ])/).forEach(z => {
      const t = z.trim(); if (t.length < 20) return; const pos = si * 1e7 + Math.max(0, (s.text || '').indexOf(t));
      for (const r of DEF) { const x = t.match(r); if (!x) continue; const begriff = x[1].replace(/^(der|die|das|ein|eine)\s+/i, '').trim(); const erkl = x[2].trim();
        if (begriff.split(/\s+/).length > 6 || /^(es|er|sie|das|dies|man|wir|ich)$/i.test(begriff) || gesehen.has(glatt(begriff))) break;
        gesehen.add(glatt(begriff)); out.push({begriff, erkl, seite: s, pos}); break; }
    }));
    return out.slice(0, 60);
  };
  LL.seite('kapitel/', {
    titel: 'Kapitel und Definitionen', bereich: 'material', zurueck: a => 'material/' + a[0], hilfe: 'kapitel',
    zeige: (el, [mid]) => {
      const m = LL.d.material.find(x => x.id === mid); if (!m) { LL.gehe('material', true); return; }
      const kap = LL.kapitelFinden(m); const defs = LL.definitionenFinden(m); const aus = new Set(); const defAn = new Set(defs.map((_, i) => i));
      const pr = LL.d.pruefungen || [];
      el.innerHTML = `<p class="leise klein">Die App sucht nach Überschriften und Sätzen wie „X ist …“. Das sind <b>Vorschläge</b> – prüf sie und wähl ab, was nicht passt.</p>
        <section class="karte"><h2>Kapitel (${kap.length})</h2>${kap.length ? `<ul class="lc-liste">${kap.map((k, i) => `<li class="lc-zeile"><label class="lc-haken"><input type="checkbox" data-kap="${i}" checked></label><span class="lc-text"><b translate="no">${esc(k.titel)}</b><small class="leise">${esc(LL.materialLabel(m.seiten[k.von]))}${k.bis > k.von ? ' bis ' + esc(LL.materialLabel(m.seiten[k.bis])) : ''}</small></span></li>`).join('')}</ul>` : '<p class="leise">Keine Überschriften erkannt. Bei Folien ohne Nummern klappt das oft nicht – nutz dann den Lerncode.</p>'}</section>
        <section class="karte"><h2>Definitionen (${defs.length})</h2>${defs.length ? `<ul class="lc-liste">${defs.map((d, i) => `<li class="lc-zeile"><label class="lc-haken"><input type="checkbox" data-def="${i}" checked></label><span class="lc-text"><b translate="no">${esc(d.begriff)}</b><small>${esc(d.erkl)}</small><small class="leise">${esc(LL.materialLabel(d.seite))}</small></span></li>`).join('')}</ul>` : '<p class="leise">Keine Definitionen erkannt.</p>'}</section>
        ${kap.length || defs.length ? `<section class="karte"><h2>Übernehmen in</h2><label class="feld"><span>${LL.t('Arbeit', 'Prüfung')}</span><select data-ziel>${pr.map(p => `<option translate="no" value="${p.id}">${esc(p.titel)}</option>`).join('')}<option value="">Neu: ${esc(m.name.replace(/\.[a-z0-9]+$/i, ''))}</option></select></label>
          <p class="leise klein">Kapitel werden Themen (mit Fundstelle), Definitionen werden Karteikarten.</p><button class="kn haupt gross" data-uebernehmen>Übernehmen</button></section>` : ''}`;
      el.addEventListener('change', e => { const t = e.target; if (t.dataset.kap) (t.checked ? aus.delete(+t.dataset.kap) : aus.add(+t.dataset.kap)); if (t.dataset.def) (t.checked ? defAn.add(+t.dataset.def) : defAn.delete(+t.dataset.def)); });
      el.addEventListener('click', e => {
        if (!e.target.closest('[data-uebernehmen]')) return;
        const zid = $('[data-ziel]', el).value; let p = pr.find(x => x.id === zid);
        if (!p) { p = {id: neueId(), titel: m.name.replace(/\.[a-z0-9]+$/i, ''), bereich: m.bereich || '', datum: '', material: [], themen: [], aufgaben: [], erstellt: Date.now()}; LL.d.pruefungen = pr; pr.push(p); }
        if (!p.material.includes(m.id)) p.material.push(m.id);
        const kapWahl = kap.filter((_, i) => !aus.has(i)); let nT = 0, nK = 0;
        kapWahl.forEach(k => { if (p.themen.some(t => glatt(t.titel) === glatt(k.titel))) return; p.themen.push({id: neueId(), titel: k.titel, einschaetzung: '', stichpunkte: [], checkliste: [], quellen: [{m: m.id, s: k.von}]}); nT++; });
        if (!p.themen.length) p.themen.push({id: neueId(), titel: 'Allgemein', einschaetzung: '', stichpunkte: [], checkliste: [], quellen: []});
        defs.forEach((d, i) => { if (!defAn.has(i)) return; const si = m.seiten.indexOf(d.seite);
          const th = kapWahl.filter(k => k.pos <= d.pos).pop(); const t = (th && p.themen.find(x => glatt(x.titel) === glatt(th.titel))) || p.themen[0];
          if (p.aufgaben.some(a => a.typ === 'karte' && a.vorne && glatt(a.vorne.text) === glatt(d.begriff))) return;
          p.aufgaben.push({id: neueId(), typ: 'karte', thema: t.id, vorne: {text: d.begriff}, hinten: {text: d.erkl}, quelle: {m: m.id, s: si}}); nK++; });
        LL.merke('pruefungen'); LL.meldung(`${mehrzahl(nT, 'Thema', 'Themen')} und ${mehrzahl(nK, 'Karte', 'Karten')} übernommen.`, 'gut'); LL.gehe('pruefung/' + p.id);
      });
    }
  });

  /* ---------- Knöpfe auf der Prüfungsseite (nur wenn passend) ---------- */
  if (LL.PRUEFUNG_EXTRAS) LL.PRUEFUNG_EXTRAS.push(
    p => LL.ex.eintraege(p).some(x => ['offen', 'karte'].includes(x.a.typ)) ? `<a class="kn" href="#/muendlich/${p.id}">${LL.icon('hoeren')} Mündlich üben</a>` : '',
    p => { const t = LL.ex.tage(p); return t != null && t >= 0 && t <= 2 ? `<a class="kn haupt" href="#/morgen/${p.id}">${LL.icon('kalender')} ${t === 1 ? LL.t('Morgen ist die Arbeit', 'Morgen ist die Prüfung') : t === 0 ? 'Heute: kurzes Programm' : 'Kurzes Programm'}</a>` : ''; },
    p => { if (!(LL.schule() || LL.d.profil.spiele !== false)) return ''; const q = LL.spielQuelle('p~' + p.id); const n = q ? q.karten.length : 0; return n >= 4 ? `<a class="kn" href="#/spiel/p~${p.id}/paare">${LL.icon('paare')} Paare</a><a class="kn" href="#/spiel/p~${p.id}/blitz">${LL.icon('blitz')} Blitzrunde</a>${begriffeVon(q).length >= 6 ? `<a class="kn" href="#/begriffe/p~${p.id}">${LL.icon('spiel')} Begriffe erklären</a>` : ''}` : ''; }
  );
  LL.WERKZEUGE.splice(4, 0, {ziel: 'begriffe', name: 'Begriffe erklären', icon: 'spiel', nur: () => (LL.schule() || LL.d.profil.spiele !== false) && quellen(6).some(q => begriffeVon(q).length >= 6)});

  /* ---------- Erklärhilfen ---------- */
  LL.hilfe.dazu({}, {
    fokus: () => ({titel: 'Fokus-Timer', schritte: [['blitz', 'Eine feste Zeit nur lernen, dann eine kurze Pause.'], ['ziel', 'Am Ende jeder Phase kommt ein Ton. Du kannst anhalten oder springen.']]}),
    duell: () => ({titel: 'Lernduell', schritte: [['paare', 'Zwei Personen, ein Gerät: abwechselnd Fragen beantworten.'], ['ziel', 'Wer mehr richtig hat, gewinnt. Gespeichert wird nichts.']]}),
    begriffe: () => ({titel: 'Begriffe erklären', schritte: [['hoeren', 'Eine Person erklärt den Begriff, ohne ihn und die verbotenen Wörter zu sagen.'], ['ziel', 'Die andere rät. Nach 60 Sekunden wird getauscht.']]}),
    muendlich: () => ({titel: 'Mündlich üben', schritte: [['hoeren', 'Lies die Frage und antworte laut. Wenn du willst, nimmst du dich auf.'], ['vorschau', 'Dann vergleichst du mit den Stichpunkten und schätzt dich ein.']]}),
    morgen: () => ({titel: LL.t('Morgen ist die Arbeit', 'Kurz vor der Prüfung'), schritte: [['liste', 'Fünf kurze Schritte: Fehler, Leeres Blatt, Probe, packen, schlafen.'], ['ziel', 'Nichts Neues mehr – nur festigen, was du schon kannst.']]}),
    kapitel: () => ({titel: 'Kapitel und Definitionen', schritte: [['datei', 'Die App sucht Überschriften und Definitionen im Text.'], ['vorschau', 'Prüf die Vorschläge und übernimm sie als Themen und Karten.']]})
  });
}
