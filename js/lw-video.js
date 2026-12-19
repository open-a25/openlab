/* OpenLab – Lernvideos: kurze, animierte Erklärvideos zu einem Thema, direkt in der App.
   Ein Drehbuch besteht aus 6 bis 12 Szenen (hook, titel, erklaerung, liste, vergleich, schritte, formel, beispiel, merke, quiz, ende).
   Gesprochen wird mit der Vorlese-Stimme des Geräts, Satz für Satz; die Bildelemente erscheinen passend dazu.
   Ohne Stimme läuft das Video mit Untertiteln im Lesetempo. Kein Videodatei-Export, kein Netz nötig. */
'use strict';
{
  const LA = window.LA; const {esc, arr, inline, icon, still} = LA.u;
  const TYPEN = ['hook', 'titel', 'erklaerung', 'liste', 'vergleich', 'schritte', 'formel', 'beispiel', 'merke', 'quiz', 'ende'];
  const FORMEN = {kreis: '<circle cx="60" cy="60" r="44"/>', pfeil: '<path d="M14 60h74M66 30l32 30-32 30"/>', waage: '<path d="M60 18v84M30 102h60M60 30L20 42M60 30l40 12M8 70a14 10 0 0 0 26 0L20 42zM86 70a14 10 0 0 0 26 0L100 42z"/>', stufen: '<path d="M14 104h24V80h24V56h24V32h22"/>', kette: '<rect x="10" y="44" width="46" height="32" rx="16"/><rect x="64" y="44" width="46" height="32" rx="16"/><path d="M44 60h32"/>', person: '<circle cx="60" cy="36" r="20"/><path d="M22 106c4-28 18-38 38-38s34 10 38 38"/>', gruppe: '<circle cx="36" cy="44" r="15"/><circle cx="84" cy="44" r="15"/><path d="M8 100c3-22 12-30 28-30s25 8 28 30M62 78c5-6 12-8 22-8 16 0 25 8 28 30"/>', buch: '<path d="M60 32C48 24 30 22 12 25v68c18-3 36-1 48 7 12-8 30-10 48-7V25c-18-3-36-1-48 7zM60 32v68"/>', haus: '<path d="M14 60L60 22l46 38M26 52v50h68V52M50 102V74h20v28"/>', frage: '<path d="M42 44a18 18 0 1 1 27 16c-6 4-9 8-9 16M60 94v1"/>', idee: '<path d="M44 92h32M50 104h20M60 14a32 32 0 0 0-18 58c4 3 5 6 5 10h26c0-4 1-7 5-10A32 32 0 0 0 60 14z"/>', zeit: '<circle cx="60" cy="60" r="44"/><path d="M60 34v28l18 12"/>', welt: '<circle cx="60" cy="60" r="44"/><path d="M16 60h88M60 16c16 14 16 74 0 88M60 16c-16 14-16 74 0 88"/>', text: '<path d="M18 30h84M18 50h84M18 70h60M18 90h72"/>', blitz: '<path d="M66 10L26 66h30l-8 44 42-58H58z"/>', herz: '<path d="M60 100S14 72 14 42a22 22 0 0 1 46-10 22 22 0 0 1 46 10c0 30-46 58-46 58z"/>', ziel: '<circle cx="60" cy="60" r="44"/><circle cx="60" cy="60" r="26"/><circle cx="60" cy="60" r="8"/>', lupe: '<circle cx="50" cy="50" r="30"/><path d="M72 72l30 30"/>', zahn: '<circle cx="60" cy="60" r="16"/><path d="M60 14v16M60 90v16M14 60h16M90 60h16M27 27l11 11M82 82l11 11M27 93l11-11M82 38l11-11"/>'};
  const FORMNAMEN = Object.keys(FORMEN);
  const kurz = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + ' …' : s; };
  const liste = (l, n, len) => arr(l).map(x => kurz(x, len)).filter(Boolean).slice(0, n);

  /* Ein Drehbuch von außen (KI oder Automatik) prüfen und zurechtstutzen: nur bekannte Felder, kurze Texte */
  LA.videoPruefen = roh => {
    if (!roh || typeof roh !== 'object') return null;
    const sz = arr(roh.szenen).map(x => {
      if (!x || typeof x !== 'object') return null;
      const typ = TYPEN.includes(x.typ) ? x.typ : 'erklaerung';
      const s = {typ, titel: kurz(x.titel, 90), text: kurz(x.text, 240), sprecher: kurz(x.sprecher || x.text || x.titel, 420), bild: FORMNAMEN.includes(x.bild) ? x.bild : '', punkte: liste(x.punkte, 5, 120)};
      if (typ === 'vergleich') { const seite = y => ({titel: kurz(y && y.titel, 40), punkte: liste(y && y.punkte, 4, 90)}); s.links = seite(x.links); s.rechts = seite(x.rechts); if (!s.links.titel || !s.rechts.titel) s.typ = 'liste'; }
      if (typ === 'formel') { s.formel = kurz(x.formel, 120); if (!s.formel) s.typ = 'erklaerung'; }
      if (typ === 'quiz') { const q = x.quiz || {}; const o = liste(q.optionen, 4, 90); const r = Number.isInteger(q.richtig) ? q.richtig : -1; if (q.frage && o.length >= 2 && r >= 0 && r < o.length) s.quiz = {frage: kurz(q.frage, 160), optionen: o, richtig: r, erklaerung: kurz(q.erklaerung, 240)}; else return null; }
      if (!s.titel && !s.text && !s.punkte.length && !s.formel && !s.quiz) return null;
      return s;
    }).filter(Boolean).slice(0, 12);
    if (sz.length < 3) return null;
    return {titel: kurz(roh.titel, 90) || sz[0].titel || 'Lernvideo', sprache: /^[a-z]{2}$/.test(roh.sprache || '') ? roh.sprache : 'de', szenen: sz, ki: !!roh.ki, erstellt: roh.erstellt || Date.now()};
  };
  /* Ungefähre Dauer in Sekunden (für die Anzeige) */
  LA.videoDauer = v => Math.round(arr(v && v.szenen).reduce((s, x) => s + Math.max(4, String(x.sprecher || '').split(/\s+/).length / 2.5 + 1.2), 0));

  const saetze = t => String(t || '').replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*["“”»]?\s*/g)?.map(x => x.trim()).filter(Boolean) || [];
  const stimmeVon = l => { if (window.LL && LL.stimme) return LL.stimme(l); try { return (speechSynthesis.getVoices() || []).find(v => v.lang && v.lang.toLowerCase().startsWith(l)) || null; } catch (e) { return null; } };

  /* ---------- Szenen zeichnen ---------- */
  const bildSvg = (k, i) => `<svg class="v-bild" viewBox="0 0 120 120" aria-hidden="true">${FORMEN[k] || FORMEN[['idee', 'pfeil', 'ziel', 'stufen', 'lupe', 'blitz'][i % 6]]}</svg>`;
  const szeneHtml = (s, i) => {
    const T = s.titel ? `<h2 class="v-t tk">${inline(s.titel)}</h2>` : '';
    const X = s.text ? `<p class="v-x tk">${inline(s.text)}</p>` : '';
    const P = s.punkte.length ? `<ul class="v-p">${s.punkte.map(p => { const m = p.match(/^([^:]{2,40}):\s*(.+)$/); return `<li class="tk">${m ? `<b>${inline(m[1])}</b> ${inline(m[2])}` : inline(p)}</li>`; }).join('')}</ul>` : '';
    switch (s.typ) {
      case 'hook': return `<div class="v-hook"><div class="v-fz tk" aria-hidden="true">?</div>${T}${X}</div>`;
      case 'titel': return `<div class="v-titel">${bildSvg(s.bild, i)}${T.replace('tk', 'tk gross')}${X}</div>`;
      case 'vergleich': return `${T}<div class="v-vgl"><div class="tk"><h3>${inline(s.links.titel)}</h3><ul>${s.links.punkte.map(p => `<li>${inline(p)}</li>`).join('')}</ul></div><span class="v-vs tk">vs.</span><div class="tk"><h3>${inline(s.rechts.titel)}</h3><ul>${s.rechts.punkte.map(p => `<li>${inline(p)}</li>`).join('')}</ul></div></div>`;
      case 'schritte': return `${T}<ol class="v-schr">${s.punkte.map((p, n) => `<li class="tk"><em>${n + 1}</em><span>${inline(p)}</span></li>`).join('')}</ol>${X}`;
      case 'formel': return `${T}<div class="v-formel tk" translate="no">${esc(s.formel)}</div>${X}${P}`;
      case 'beispiel': return `<div class="v-bsp">${bildSvg(s.bild || 'person', i)}<div>${T}<div class="v-blase tk">${inline(s.text || s.punkte.join(' '))}</div></div></div>`;
      case 'merke': return `<div class="v-merke tk"><span class="v-mk">Merke!</span>${s.titel ? `<h2>${inline(s.titel)}</h2>` : ''}${s.text ? `<p>${inline(s.text)}</p>` : ''}</div>`;
      case 'quiz': return `<div class="v-quiz"><span class="v-mk tk">Kurzes Quiz</span><h2 class="tk">${inline(s.quiz.frage)}</h2><div class="v-opt">${s.quiz.optionen.map((o, n) => `<button class="tk" data-o="${n}">${inline(o)}</button>`).join('')}</div><p class="v-qr" aria-live="polite"></p></div>`;
      case 'ende': return `<div class="v-ende">${T || '<h2 class="v-t tk">Das nimmst du mit</h2>'}${P}${X}<div class="v-ende-k tk"><button class="k" data-v="nochmal">Nochmal ansehen</button><button class="k pri" data-v="ueben">Jetzt üben</button></div></div>`;
      case 'liste': return `${T}${P}${X}`;
      default: return `<div class="v-erkl">${bildSvg(s.bild, i)}<div>${T}${X}${P}</div></div>`;
    }
  };

  /* ---------- Player ---------- */
  LA.video = (ctx, v, {titel = '', zurueck, ueben} = {}) => {
    const S = v.szenen; let i = 0, laeuft = false, tempo = 1, ut = true, zug = 0, uhr = null, wach = null, fertig = false;
    let stimme = stimmeVon(v.sprache || 'de');
    const stimmeHolen = () => { if (!stimme) stimme = stimmeVon(v.sprache || 'de'); const h = m && m.querySelector('.v-hinweis'); if (h) h.hidden = !!stimme; return stimme; };
    /* nur abbrechen, wenn wirklich etwas spricht: Safari verschluckt sonst den nächsten Satz */
    const ruhe = () => { try { if (window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); } catch (e) { /* egal */ } };
    const m = ctx.schirm(`<div class="vid" tabindex="-1">
        <div class="v-buehne" aria-live="off"><div class="v-szene"></div>${LA.birne('v-mod')}<div class="v-ut" aria-hidden="true"></div></div>
        <div class="v-segs">${S.map((x, n) => `<button data-s="${n}" aria-label="Szene ${n + 1}"><i></i></button>`).join('')}</div>
        <div class="v-leiste">
          <button class="rund" data-a="zur" aria-label="Szene zurück">${icon('zurueck')}</button>
          <button class="v-play" data-a="play" aria-label="Abspielen"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="v-ic-play" d="M8 5v14l11-7z"/><path class="v-ic-pause" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></button>
          <button class="rund" data-a="vor" aria-label="Szene weiter">${icon('weiter')}</button>
          <span class="v-luft"></span>
          <button class="chip" data-a="tempo" aria-label="Tempo">1×</button>
          <button class="chip an" data-a="ut" aria-pressed="true">Untertitel</button>
          <button class="rund" data-a="voll" aria-label="Vollbild"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
        </div>
        <p class="leise klein v-hinweis"${stimme ? ' hidden' : ''}>Dein Gerät hat keine deutsche Vorlese-Stimme. Das Video läuft mit Untertiteln im Lesetempo.</p>
      </div>`, {titel: titel || v.titel, zurueck: () => { stopp(); (zurueck || (() => {}))(); }, breit: true});
    const root = m.querySelector('.vid'), buehne = m.querySelector('.v-buehne'), szene = m.querySelector('.v-szene'), utEl = m.querySelector('.v-ut'), mod = m.querySelector('.v-mod');
    const segs = [...m.querySelectorAll('.v-segs button')];
    ctx.spaeter(() => stopp());
    const warteAuf = () => { clearTimeout(uhr); clearTimeout(wach); uhr = wach = null; };
    function stopp() { zug++; warteAuf(); ruhe(); mod.classList.remove('spricht'); }
    const neueStimmen = () => stimmeHolen();
    try { if (window.speechSynthesis && speechSynthesis.addEventListener) { speechSynthesis.addEventListener('voiceschanged', neueStimmen); ctx.spaeter(() => speechSynthesis.removeEventListener('voiceschanged', neueStimmen)); } } catch (e) { /* egal */ }
    const zeigeKnopf = () => { root.classList.toggle('spielt', laeuft); m.querySelector('[data-a="play"]').setAttribute('aria-label', laeuft ? 'Pause' : 'Abspielen'); };
    const segStand = (anteil = 0) => segs.forEach((b, n) => { b.classList.toggle('fertig', n < i); b.classList.toggle('jetzt', n === i); b.querySelector('i').style.setProperty('--w', n < i ? '100%' : n === i ? Math.round(anteil * 100) + '%' : '0%'); });
    const elemente = () => [...szene.querySelectorAll('.tk')];
    /* Einen Satz sprechen oder (ohne Stimme) lesen lassen; ruft weiter() danach */
    const sag = (t, weiter, ohneUt) => {
      const z = zug; const zeigUt = ut && !ohneUt; utEl.textContent = zeigUt ? t : ''; utEl.classList.toggle('an', zeigUt && !!t);
      const lesezeit = Math.max(1400, t.split(/\s+/).length / 2.6 * 1000 + 500) / tempo;
      const t0 = Date.now(); const danach = () => { if (z !== zug) return; const rest = lesezeit * .6 - (Date.now() - t0); if (rest > 80) { clearTimeout(uhr); uhr = setTimeout(danach, rest); return; } warteAuf(); mod.classList.remove('spricht'); weiter(); };
      if (stimmeHolen() && window.speechSynthesis) {
        try {
          const u = new SpeechSynthesisUtterance(t); u.voice = stimme; u.lang = stimme.lang; u.rate = Math.min(2, .98 * tempo); u.pitch = 1.05;
          u.onstart = () => { if (z === zug) mod.classList.add('spricht'); }; u.onend = danach; u.onerror = danach;
          wach = setTimeout(danach, lesezeit * 2.2 + 2500); /* falls das Gerät „fertig“ nicht meldet */
          speechSynthesis.speak(u); return;
        } catch (e) { /* weiter ohne Stimme */ }
      }
      mod.classList.add('spricht'); uhr = setTimeout(danach, lesezeit);
    };
    /* Szene abspielen: Sätze nacheinander, Elemente gleichmäßig dazu einblenden */
    const spiele = () => {
      const s = S[i], z = ++zug; warteAuf(); ruhe();
      const st = saetze(s.sprecher); const els = elemente(); const N = els.length, M = Math.max(1, st.length);
      const zeigeBis = k => els.forEach((e, n) => { if (n <= Math.floor((k + 1) * N / M) - 1 || (k === 0 && n === 0)) e.classList.add('an'); });
      let k = 0;
      const naechster = () => {
        if (z !== zug) return;
        segStand(k / M);
        if (k >= st.length) { els.forEach(e => e.classList.add('an')); segStand(1); szeneEnde(); return; }
        zeigeBis(k); const t = st[k++]; sag(t, naechster);
      };
      naechster();
    };
    const szeneEnde = () => {
      const s = S[i]; utEl.classList.remove('an');
      if (s.typ === 'quiz') { root.classList.add('wartet'); return; } /* wartet auf eine Antwort */
      if (s.typ === 'ende') { laeuft = false; fertig = true; zeigeKnopf(); return; }
      const z = zug; uhr = setTimeout(() => { if (z === zug && laeuft) geh(i + 1, true); }, 650 / tempo);
    };
    const geh = (n, auto) => {
      stopp(); i = Math.max(0, Math.min(S.length - 1, n)); fertig = false; root.classList.remove('wartet');
      buehne.className = `v-buehne g${i % 4 + 1} t-${S[i].typ}`; szene.innerHTML = szeneHtml(S[i], i); szene.classList.remove('rein'); void szene.offsetWidth; szene.classList.add('rein');
      utEl.textContent = ''; utEl.classList.remove('an'); segStand(0); bindeSzene(); passend();
      if (laeuft) spiele(); else { elemente().forEach(e => e.classList.add('an')); if (!auto) segStand(0); }
    };
    /* Schrift so verkleinern, dass alles in die Bühne passt */
    const passend = () => { let f = 1; szene.style.setProperty('--fz', f); while (szene.scrollHeight > szene.clientHeight + 2 && f > .55) { f -= .05; szene.style.setProperty('--fz', f.toFixed(2)); } };
    const ro = window.ResizeObserver ? new ResizeObserver(() => passend()) : null; if (ro) { ro.observe(buehne); ctx.spaeter(() => ro.disconnect()); }
    const bindeSzene = () => {
      const s = S[i];
      szene.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
        if (szene.querySelector('[data-o].gut, [data-o].schlecht')) return;
        const n = +b.dataset.o, ok = n === s.quiz.richtig; stopp();
        szene.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (+x.dataset.o === s.quiz.richtig) x.classList.add('gut'); }); if (!ok) b.classList.add('schlecht');
        const r = szene.querySelector('.v-qr'); r.textContent = (ok ? 'Richtig! ' : 'Nicht ganz. ') + (s.quiz.erklaerung || ''); r.classList.add('an');
        if (ok) { mod.classList.add('froh'); setTimeout(() => mod.classList.remove('froh'), 1600); }
        root.classList.remove('wartet');
        sag((ok ? 'Richtig! ' : 'Nicht ganz. ') + (s.quiz.erklaerung || ''), () => { if (laeuft) uhr = setTimeout(() => geh(i + 1, true), 900 / tempo); }, true);
      });
      szene.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (b.dataset.v === 'nochmal') { laeuft = true; zeigeKnopf(); geh(0); } else { stopp(); if (ueben) ueben(); } });
    };
    const play = () => {
      if (laeuft) { laeuft = false; stopp(); zeigeKnopf(); return; }
      laeuft = true; zeigeKnopf(); if (fertig) geh(0); else { buehne.querySelectorAll('.tk').forEach(e => e.classList.remove('an')); spiele(); }
    };
    m.querySelector('.v-leiste').onclick = e => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'play') play();
      if (a === 'zur') geh(i - 1); if (a === 'vor') geh(i + 1);
      if (a === 'tempo') { tempo = tempo === 1 ? 1.25 : tempo === 1.25 ? 1.5 : 1; b.textContent = String(tempo).replace('.', ',') + '×'; if (laeuft) spiele(); }
      if (a === 'ut') { ut = !ut; b.classList.toggle('an', ut); b.setAttribute('aria-pressed', ut); if (!ut) utEl.classList.remove('an'); }
      if (a === 'voll') { const d = document; const el = buehne.closest('.vid'); try { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (el.requestFullscreen || el.webkitRequestFullscreen).call(el); } catch (x) { root.classList.toggle('gross'); } }
    };
    segs.forEach(b => b.onclick = () => geh(+b.dataset.s));
    buehne.onclick = e => { if (!e.target.closest('button')) play(); };
    root.onkeydown = e => { if (e.key === ' ' || e.key === 'k') { e.preventDefault(); play(); } if (e.key === 'ArrowRight') geh(i + 1); if (e.key === 'ArrowLeft') geh(i - 1); };
    geh(0); root.focus({preventScroll: true});
    return {stopp};
  };

  /* ---------- Übersicht: Lernvideos je Thema ----------
     o: {holen(kid) → Drehbuch|null, machen(kid, mitKi) → Promise<Drehbuch|null>, kannKi() → bool, loeschen(kid)} */
  LA.videoListe = (ctx, {kapitel, zurueck, ueben, o}) => {
    const zeig = () => {
      const kk = arr(kapitel); const ki = o.kannKi();
      ctx.schirm(`<h2>Lernvideos</h2><p class="leise">Kurze Erklärvideos zu deinen Themen, mit Sprecherstimme und Mini-Quiz. ${ki ? 'Claude schreibt das Drehbuch aus deinem Material.' : 'Ohne KI baut die App das Video aus deinen Stichpunkten.'}</p>
        <div class="vliste-v">${kk.map((k, n) => { const v = o.holen(k.id); return `<div class="v-karte"><div class="v-vorschau g${n % 4 + 1}" aria-hidden="true">${bildSvg('', n)}</div><div class="v-info"><b><span translate="no">${esc(k.titel)}</span></b><small>${v ? `${v.szenen.length} Szenen · etwa ${Math.max(1, Math.round(LA.videoDauer(v) / 60))} Min.${v.ki ? ' · von Claude' : ''}` : 'Noch kein Video'}</small>
          <div class="reihe">${v ? `<button class="k pri" data-play="${esc(k.id)}">${icon('film')} Ansehen</button>` : ''}${ki ? `<button class="k ${v ? '' : 'pri'}" data-ki="${esc(k.id)}">${v && v.ki ? 'Neu mit Claude' : 'Mit Claude erstellen'}</button>` : ''}${!v || !ki ? `<button class="k ${v || ki ? '' : 'pri'}" data-auto="${esc(k.id)}">${v ? 'Neu ohne KI' : 'Ohne KI erstellen'}</button>` : ''}</div></div></div>`; }).join('')}</div>`, {titel: 'Lernvideos', zurueck});
      const k = id => kk.find(x => String(x.id) === id);
      ctx.qa('[data-play]').forEach(b => b.onclick = () => LA.video(ctx, o.holen(b.dataset.play), {titel: k(b.dataset.play).titel, zurueck: zeig, ueben: () => ueben(k(b.dataset.play), zeig)}));
      const mach = async (id, mitKi, b) => { b.disabled = true; const t = b.textContent; b.textContent = mitKi ? 'Claude schreibt …' : 'Wird gebaut …'; try { const v = await o.machen(id, mitKi); if (v) LA.video(ctx, v, {titel: k(id).titel, zurueck: zeig, ueben: () => ueben(k(id), zeig)}); else { b.disabled = false; b.textContent = t; } } catch (e) { b.disabled = false; b.textContent = t; ctx.meldung(e.message || 'Das hat nicht geklappt.'); } };
      ctx.qa('[data-ki]').forEach(b => b.onclick = () => mach(b.dataset.ki, true, b));
      ctx.qa('[data-auto]').forEach(b => b.onclick = () => mach(b.dataset.auto, false, b));
    };
    zeig();
  };
}
