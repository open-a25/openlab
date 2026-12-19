/* OpenLab – VocabLab-Übungen: Karteikarten, Auswahl, Schreiben (mit Tipps in Stufen), Zuordnen, Hören,
   Probetest und gemischtes Üben. Schwierige Wörter kommen in derselben Runde noch einmal dran.
   Jede Antwort zählt sofort für die Wiederholung und das Fehlerheft. */
'use strict';
{
  const LL = window.LL, {esc, misch, glatt, ohneAkz, abstand, mehrzahl, $} = LL.u;

  /* ---------- Antwort prüfen ---------- */
  const formen = s => { const roh = String(s || ''); const out = new Set(); [roh, ...roh.split(/\s*[;,/]\s*|\s+oder\s+|\s+or\s+/)].filter(x => x.trim()).forEach(t => { out.add(glatt(t)); out.add(glatt(t.replace(/\([^)]*\)/g, ' '))); out.add(glatt(t.replace(/[()]/g, ''))); }); out.delete(''); return [...out]; };
  const ARTIKEL = /^(der|die|das|den|dem|ein|eine|einen|the|a|an|to|le|la|les|un|une|des|el|los|las|il|lo|gli|uno|una|i)\s+|^(l|d)'/;
  const oA = x => x.replace(ARTIKEL, '').trim();
  LL.pruefe = (eingabe, loesung, deutschIstZiel) => {
    const E = glatt(eingabe); if (!E) return {erg: 'falsch'};
    const F = formen(loesung); if (F.includes(E)) return {erg: 'richtig'};
    if (F.some(f => oA(f) === oA(E))) return deutschIstZiel ? {erg: 'richtig', hinweis: `Ganz genau: ${loesung}`} : {erg: 'fast', hinweis: `Achte auf den Artikel: ${loesung}`};
    if (F.some(f => ohneAkz(f) === ohneAkz(E) || ohneAkz(oA(f)) === ohneAkz(oA(E)))) return {erg: 'fast', hinweis: `Achte auf die Akzente und Sonderzeichen: ${loesung}`};
    if (F.some(f => f.length >= 4 && abstand(E, f) <= (f.length >= 9 ? 2 : 1))) return {erg: 'fast', hinweis: `Kleiner Schreibfehler. Richtig: ${loesung}`};
    return {erg: 'falsch'};
  };
  /* Tipps in Stufen: Länge, erster Buchstabe, halbes Wort */
  const tipp = (l, stufe) => { const w = String(l).split(/\s*[;,/]\s*/)[0].trim(); const maske = n => { let k = 0; return w.split(/\s+/).map(t => [...t].map(c => !/\p{L}/u.test(c) ? c : k++ < n ? c : '_').join('')).join('   '); }; return stufe === 1 ? maske(0) : stufe === 2 ? maske(1) : maske(Math.ceil(w.replace(/[^\p{L}]/gu, '').length / 2)); };

  /* ---------- Karten für eine Runde ---------- */
  const eintrag = (set, karte) => ({set, karte, key: `v:${set.id}:${karte.id}`});
  const brauchbar = x => x.karte.a && x.karte.b;
  const pool = quelle => {
    if (quelle === 'heute') return LL.alleKarten().filter(x => LL.wh.faellig(x.key)).filter(brauchbar);
    if (quelle === 'fehler') return LL.alleKarten().filter(x => LL.d.fehlerheft[x.key]).filter(brauchbar);
    const s = LL.setVon(quelle); return s ? s.karten.map(k => eintrag(s, k)).filter(brauchbar) : [];
  };
  const auswahlRunde = (alle, art, n) => {
    if (art === 'probetest') return misch(alle).slice(0, Math.min(n, 20));
    const dran = misch(alle.filter(x => LL.wh.faellig(x.key))); const neu = alle.filter(x => LL.wh.neu(x.key)).slice(0, LL.schule() ? 8 : 12);
    let r = [...dran, ...neu].slice(0, n);
    if (r.length < Math.min(n, alle.length)) { const rest = alle.filter(x => !r.includes(x)).sort((a, b) => ((LL.wh.stand(a.key) || {}).zuletzt || 0) - ((LL.wh.stand(b.key) || {}).zuletzt || 0)); r = r.concat(rest.slice(0, n - r.length)); }
    return misch(r);
  };
  /* Falsche Antworten zur Auswahl: aus dem Set, sonst aus anderen Sets derselben Sprache */
  const ablenker = (x, seite, n = 3) => {
    const richtig = glatt(x.karte[seite]); const gesehen = new Set([richtig]); const aus = [];
    const kand = [...misch(x.set.karten), ...misch(LL.d.sets.filter(s => s !== x.set && LL.sprA(s) === LL.sprA(x.set) && LL.sprB(s) === LL.sprB(x.set)).flatMap(s => s.karten))];
    for (const k of kand) { const g = glatt(k[seite]); if (!g || gesehen.has(g)) continue; gesehen.add(g); aus.push(k[seite]); if (aus.length >= n) break; }
    return aus;
  };

  /* ---------- Eine Übungsrunde ---------- */
  const TITEL = {mix: 'Üben', karten: 'Karteikarten', auswahl: 'Auswahl', schreiben: 'Schreiben', zuordnen: 'Zuordnen', hoeren: 'Hören', probetest: 'Probetest'};
  LL.seite('ueben/', {
    vollbild: true, titel: a => TITEL[a[1]] || 'Üben', zurueck: a => a[0] === 'heute' ? 'start' : a[0] === 'fehler' ? 'fehlerheft' : 'set/' + a[0],
    hilfe: a => ({mix: 'auswahl', karten: 'karten', probetest: 'probetest'}[a[1]] || a[1]),
    zeige: (el, [quelle, art = 'mix']) => {
      const alle = pool(quelle);
      if (!alle.length) { el.innerHTML = `<div class="karte mitte"><p>${quelle === 'heute' ? 'Für heute ist nichts mehr fällig.' : quelle === 'fehler' ? 'Das Fehlerheft ist leer.' : 'Hier gibt es keine vollständigen Wörter zum Üben.'}</p><a class="kn haupt" href="#/start">Zur Startseite</a></div>`; return; }
      const set0 = alle[0].set; const deSet = alle.every(x => LL.istFach(x.set)); const einePaarung = new Set(alle.map(x => LL.sprA(x.set) + '|' + LL.sprB(x.set))).size === 1;
      const [na, nb] = LL.seitenNamen(set0); const gemischteSets = new Set(alle.map(x => x.set.id)).size > 1;
      const st = {richtung: (LL.d.profil.richtung || {})[art] || (art === 'schreiben' ? 'ba' : 'mix'), n: LL.schule() ? 12 : 20};
      const start = () => {
        const hoeren = alle.some(x => LL.kannHoeren(x.set.sprache));
        if (art === 'hoeren' && !hoeren) { el.innerHTML = `<div class="karte"><p>Dein Gerät hat keine Vorlese-Stimme für diese Sprache.</p><a class="kn" href="#/set/${set0.id}">Zurück</a></div>`; return; }
        const runde = auswahlRunde(alle, art, art === 'probetest' ? 15 : st.n);
        aufgaben(el, runde, art, st.richtung, quelle);
      };
      /* Kurzer Start mit Richtung. Gemischtes Üben startet sofort. */
      if (['mix', 'zuordnen', 'hoeren'].includes(art)) { start(); return; }
      const wahl = deSet ? [['ab', `${na} → ${nb}`], ['ba', `${nb} → ${na}`], ['mix', 'Gemischt']] : [['ab', `${einePaarung ? na : 'Lernsprache'} → ${einePaarung ? nb : 'Übersetzung'}`], ['ba', `${einePaarung ? nb : 'Übersetzung'} → ${einePaarung ? na : 'Lernsprache'}`], ['mix', 'Gemischt']];
      const erlaubt = art === 'schreiben' && deSet ? wahl.filter(w => w[0] === 'ba') : wahl;
      if (!erlaubt.some(w => w[0] === st.richtung)) st.richtung = erlaubt[0][0];
      el.innerHTML = `<section class="karte start-karte">
        ${LL.szene({karten: 'karte', auswahl: 'tippen', schreiben: 'schreiben', probetest: 'ziel'}[art] || 'ziel')}
        <h2>${TITEL[art]}</h2>
        <p class="leise">${art === 'probetest' ? `${mehrzahl(Math.min(15, alle.length), 'Aufgabe', 'Aufgaben')}, gemischt. Ergebnis am Ende, keine Note.` : `${mehrzahl(Math.min(st.n, alle.length), LL.t('Wort', 'Karte'), LL.t('Wörter', 'Karten'))}, ${LL.t('fällige und neue zuerst', 'fällige und neue zuerst')}.`}</p>
        ${art !== 'probetest' && erlaubt.length > 1 ? `<div class="chips mitte" role="radiogroup" aria-label="Richtung">${erlaubt.map(([k, t]) => `<button class="chip" role="radio" data-r="${k}" aria-checked="${k === st.richtung}" aria-pressed="${k === st.richtung}">${esc(t)}</button>`).join('')}</div>` : ''}
        ${art === 'schreiben' && deSet ? '<p class="leise klein">Bei Fachbegriffen schreibst du den Begriff zur Erklärung.</p>' : ''}
        <button class="kn haupt gross breit" data-los>Los</button></section>${LL.tipp(art === 'schreiben' ? 'testen' : 'abstand')}`;
      el.addEventListener('click', e => { const r = e.target.closest('[data-r]'); if (r) { st.richtung = r.dataset.r; LL.d.profil.richtung = {...(LL.d.profil.richtung || {}), [art]: st.richtung}; LL.merke('profil'); el.querySelectorAll('[data-r]').forEach(b => { b.setAttribute('aria-pressed', b === r); b.setAttribute('aria-checked', b === r); }); } if (e.target.closest('[data-los]')) start(); });
      el.querySelector('[data-los]').focus();
    }
  });

  /* Aufgabenliste aus den Karten bauen und abarbeiten */
  const aufgaben = (el, runde, art, richtung, quelle) => {
    const ri = () => richtung === 'mix' ? (Math.random() < .5 ? 'ab' : 'ba') : richtung;
    let liste = [];
    if (art === 'zuordnen') { for (let i = 0; i < runde.length; i += 5) liste.push({typ: 'zuordnen', gruppe: runde.slice(i, i + 5)}); if (liste.length > 1 && liste[liste.length - 1].gruppe.length < 3) { const l = liste.pop(); liste[liste.length - 1].gruppe.push(...l.gruppe); } }
    else liste = runde.map(x => {
      const de = LL.istFach(x.set); const hoerbar = LL.kannHoeren(x.set.sprache);
      if (art === 'karten') return {typ: 'karte', x, r: ri()};
      if (art === 'auswahl') return {typ: 'auswahl', x, r: ri()};
      if (art === 'schreiben') return {typ: 'schreiben', x, r: de ? 'ba' : ri()};
      if (art === 'hoeren') return {typ: 'hoeren', x, r: 'ab'};
      if (art === 'probetest') { const t = misch(['auswahl', 'auswahl', 'schreiben', 'schreiben', ...(hoerbar ? ['hoeren'] : [])])[0]; return {typ: t, x, r: t === 'hoeren' ? 'ab' : t === 'schreiben' && de ? 'ba' : ri(), test: true}; }
      /* gemischt: je nach Lernstand leichter oder schwerer */
      const s = LL.wh.stand(x.key); const stufe = s ? s.stufe : -1;
      if (stufe < 0) return {typ: 'auswahl', x, r: 'ab'};
      if (stufe < 2) return {typ: 'auswahl', x, r: de ? 'ab' : 'ba'};
      return {typ: 'schreiben', x, r: 'ba'};
    });
    const erg = []; const wieder = new Map(); let i = 0; const gesamt = () => liste.length;
    const ergebnis = (x, e, antwort) => {
      LL.wh.werte(x.key, e, {setId: x.set.id, kartenId: x.karte.id, antwort});
      erg.push({x, e, antwort});
      /* Schweres kommt in dieser Runde nochmal: als Karte zum Ansehen und als neue Frage */
      if (e === 'falsch' && art !== 'probetest' && (wieder.get(x.key) || 0) < 2) { wieder.set(x.key, (wieder.get(x.key) || 0) + 1); const pos = Math.min(liste.length, i + 3); liste.splice(pos, 0, {typ: art === 'karten' ? 'karte' : 'auswahl', x, r: art === 'karten' ? 'ab' : (LL.istFach(x.set) ? 'ab' : 'ba'), nochmal: true}); }
    };
    const weiter = () => { i++; if (i >= gesamt()) ende(); else zeige(); };
    const zeige = () => {
      const a = liste[i]; const p = i / gesamt();
      el.innerHTML = `<div class="ueb-fortschritt" role="progressbar" aria-valuemin="0" aria-valuemax="${gesamt()}" aria-valuenow="${i}" aria-label="Aufgabe ${i + 1} von ${gesamt()}"><span style="width:${p * 100}%"></span></div><p class="leise klein mitte">${i + 1} von ${gesamt()}${a.nochmal ? ' · nochmal' : ''}</p><div class="aufgabe"></div>`;
      const box = el.querySelector('.aufgabe');
      ({karte, auswahl, schreiben, hoeren: hoerenA, zuordnen}[a.typ])(box, a, ergebnis, weiter);
    };
    const ende = () => {
      const zaehl = e => erg.filter(r => r.e === e).length; const r = zaehl('richtig'), f = zaehl('fast'), fa = zaehl('falsch'); const n = erg.length;
      const falsche = [...new Map(erg.filter(x => x.e !== 'richtig').map(x => [x.x.key, x])).values()];
      const zurueck = quelle === 'heute' ? '#/start' : quelle === 'fehler' ? '#/fehlerheft' : `#/set/${quelle}`;
      const gut = n && r / n >= .8; const fhn = LL.heute().fehler.length;
      el.innerHTML = `<section class="karte ende mitte ${gut && LL.schule() ? 'feiern' : ''}">
        ${gut && LL.schule() ? '<div class="konfetti" aria-hidden="true">' + Array.from({length: 18}, (_, k) => `<i style="--k:${k}"></i>`).join('') + '</div>' : ''}
        <h2>${art === 'probetest' ? 'Dein Probetest' : LL.t(gut ? 'Super gemacht!' : 'Runde geschafft!', 'Runde beendet')}</h2>
        <p class="gross-zahl">${r} von ${n} richtig</p>
        <p class="leise">${f ? `${f} fast richtig · ` : ''}${fa} ${LL.t('noch nicht', 'falsch')}</p>
        ${falsche.length ? `<div class="links"><h3>${LL.t('Das übst du nochmal', 'Zu wiederholen')}</h3><ul class="wortliste">${falsche.map(q => `<li><span class="punkt ${q.e === 'fast' ? 'lernen' : 'falsch'}"></span><b translate="no">${esc(q.x.karte.a)}</b><span>${esc(q.x.karte.b)}${q.antwort ? `<small class="leise"> · deine Antwort: ${esc(q.antwort)}</small>` : ''}</span></li>`).join('')}</ul></div>` : ''}
        <div class="kn-spalte">
          ${quelle === 'heute' && LL.ex.heute().faellig.length ? `<a class="kn haupt gross" href="#/pueben/heute/mix">${LL.icon('weiter')} Weiter: ${LL.t('Für Arbeiten üben', 'Prüfungsaufgaben')} (${LL.ex.heute().faellig.length})</a>` : ''}
          ${fhn ? `<a class="kn haupt gross" href="#/ueben/fehler/mix">${LL.icon('heft')} Fehlerheft üben (${fhn})</a>` : ''}
          <button class="kn ${fhn ? '' : 'haupt'} gross" data-nochmal>${LL.t('Noch eine Runde', 'Neue Runde')}</button>
          <a class="kn" href="${zurueck}">Fertig</a>
        </div></section>${LL.tipp('abstand')}`;
      el.querySelector('[data-nochmal]').onclick = () => LL.zeigen();
    };
    zeige();
  };

  /* ---------- Gemeinsame Bausteine ---------- */
  const frageSeite = (a) => a.r === 'ab' ? 'a' : 'b';
  const antwortSeite = (a) => a.r === 'ab' ? 'b' : 'a';
  const hoerKnopf = (x, seite) => seite === 'a' && LL.kannHoeren(x.set.sprache) ? `<button class="kn-icon" data-sprich aria-label="Vorlesen">${LL.icon('hoeren')}</button>` : '';
  const frageHtml = (a, extra = '') => { const s = frageSeite(a); const [na, nb] = LL.seitenNamen(a.x.set); return `<div class="frage"><small class="leise">${esc(s === 'a' ? na : nb)}</small><p class="frage-text ${a.x.karte[s].length > 60 ? 'lang' : ''}" ${LL.la(LL.sprVon(a.x.set, s))}>${esc(a.x.karte[s])}</p>${hoerKnopf(a.x, s)}${extra}</div>`; };
  const sprichAn = (box, x) => { const b = box.querySelector('[data-sprich]'); if (b) b.onclick = () => LL.sprich(x.karte.a, x.set.sprache); };
  const rueckmeldung = (box, e, text, weiter) => {
    const r = document.createElement('div'); r.className = 'rueck ' + e; r.setAttribute('role', 'status');
    r.innerHTML = `<p><b>${{richtig: LL.t('Richtig!', 'Richtig'), fast: 'Fast!', falsch: LL.t('Noch nicht ganz.', 'Falsch')}[e]}</b> ${esc(text || '')}</p><button class="kn haupt gross" data-weiter>Weiter</button>`;
    box.appendChild(r); const b = r.querySelector('[data-weiter]'); b.focus(); b.onclick = weiter;
  };
  const tasten = (box, f) => { const h = e => { if (!box.isConnected) { document.removeEventListener('keydown', h); return; } if (e.target.matches('input,textarea') && e.key !== 'Enter') return; f(e); }; document.addEventListener('keydown', h); };

  /* Karteikarte: umdrehen, selbst bewerten */
  const karte = (box, a, ergebnis, weiter) => {
    const x = a.x; const fs = frageSeite(a), as = antwortSeite(a); const [na, nb] = LL.seitenNamen(x.set);
    box.innerHTML = `<button class="kk" data-drehen aria-label="Karte umdrehen"><span class="kk-innen"><span class="kk-vorne"><small class="leise">${esc(fs === 'a' ? na : nb)}</small><span class="kk-text" ${LL.la(LL.sprVon(x.set, fs))}>${esc(x.karte[fs])}</span><small class="leise">Tippen zum Umdrehen</small></span>
      <span class="kk-hinten"><small class="leise">${esc(as === 'a' ? na : nb)}</small><span class="kk-text">${esc(x.karte[as])}</span>${x.karte.satz ? `<small class="kk-satz">${esc(x.karte.satz)}</small>` : ''}</span></span></button>
      <div class="bewerten" hidden><p class="leise mitte">${LL.t('Wusstest du es?', 'Selbsteinschätzung')}</p><div class="kn-reihe drei"><button class="kn schlecht-kn" data-e="falsch">Noch nicht</button><button class="kn mittel-kn" data-e="fast">Fast</button><button class="kn gut-kn" data-e="richtig">Gewusst</button></div></div>
      ${hoerKnopf(x, 'a') ? `<div class="mitte">${hoerKnopf(x, 'a')}</div>` : ''}`;
    sprichAn(box, x); let fertig = false;
    const drehen = () => { box.querySelector('.kk').classList.add('gedreht'); box.querySelector('.bewerten').hidden = false; if (fs === 'b' && LL.kannHoeren(x.set.sprache)) LL.sprich(x.karte.a, x.set.sprache); box.querySelector('[data-e="richtig"]').focus(); };
    const werte = e => { if (fertig) return; fertig = true; ergebnis(x, e); weiter(); };
    box.querySelector('[data-drehen]').onclick = drehen;
    box.querySelector('.bewerten').onclick = e => { const b = e.target.closest('[data-e]'); if (b) werte(b.dataset.e); };
    tasten(box, e => { if (e.key === ' ' || e.key === 'Enter') { if (box.querySelector('.bewerten').hidden) { e.preventDefault(); drehen(); } } else if (!box.querySelector('.bewerten').hidden && ['1', '2', '3'].includes(e.key)) werte(['falsch', 'fast', 'richtig'][+e.key - 1]); });
  };

  /* Auswahl aus bis zu vier Antworten */
  const auswahl = (box, a, ergebnis, weiter) => {
    const x = a.x; const as = antwortSeite(a); const opts = misch([x.karte[as], ...ablenker(x, as)]);
    if (opts.length < 2) return karte(box, a, ergebnis, weiter);
    box.innerHTML = frageHtml(a) + `<div class="optionen-liste">${opts.map((o, k) => `<button class="option" data-o="${k}" ${LL.la(LL.sprVon(x.set, as))}><span class="taste">${k + 1}</span>${esc(o)}</button>`).join('')}</div>`;
    sprichAn(box, x); if (frageSeite(a) === 'a' && LL.kannHoeren(x.set.sprache) && !a.test) setTimeout(() => LL.sprich(x.karte.a, x.set.sprache), 200);
    let fertig = false;
    const waehle = k => {
      if (fertig) return; fertig = true; const ok = glatt(opts[k]) === glatt(x.karte[as]);
      box.querySelectorAll('.option').forEach((b, j) => { b.disabled = true; if (!a.test) { if (glatt(opts[j]) === glatt(x.karte[as])) b.classList.add('richtig'); else if (j === k) b.classList.add('falsch'); } else if (j === k) b.classList.add('gewaehlt'); });
      ergebnis(x, ok ? 'richtig' : 'falsch', ok ? '' : opts[k]);
      if (a.test) setTimeout(weiter, 350); else rueckmeldung(box, ok ? 'richtig' : 'falsch', ok ? '' : `Richtig ist: ${x.karte[as]}`, weiter);
    };
    box.querySelector('.optionen-liste').onclick = e => { const b = e.target.closest('[data-o]'); if (b) waehle(+b.dataset.o); };
    tasten(box, e => { const n = +e.key; if (n >= 1 && n <= opts.length) waehle(n - 1); });
  };

  /* Schreiben mit Tipps in Stufen */
  const schreiben = (box, a, ergebnis, weiter) => {
    const x = a.x; const as = antwortSeite(a); const loesung = x.karte[as]; const zs = LL.sprVon(x.set, as);
    const zeichen = (LL.SPRACHEN[zs] || {}).zeichen || ''; let tipps = 0; let fertig = false;
    box.innerHTML = frageHtml(a) + `<form class="schreib-form" autocomplete="off">
      <label class="nur-sr" for="antwort">Deine Antwort</label><input id="antwort" class="antwort" ${LL.la(zs)} autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${LL.t('Deine Antwort', 'Antwort')}">
      ${zeichen ? `<div class="sonderzeichen" aria-label="Sonderzeichen">${zeichen.split(' ').map(c => `<button type="button" class="sz" data-z="${c}">${c}</button>`).join('')}</div>` : ''}
      <p class="tipp-zeile" aria-live="polite"></p>
      <div class="kn-reihe">${a.test ? '' : `<button type="button" class="kn" data-tipp>${LL.icon('gluehbirne')} Tipp</button>`}<button class="kn haupt gross" type="submit">Prüfen</button></div></form>`;
    const inp = box.querySelector('#antwort'); setTimeout(() => inp.focus(), 50); sprichAn(box, x);
    box.querySelector('.sonderzeichen')?.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; const s = inp.selectionStart ?? inp.value.length; inp.value = inp.value.slice(0, s) + b.dataset.z + inp.value.slice(inp.selectionEnd ?? s); inp.focus(); inp.setSelectionRange(s + b.dataset.z.length, s + b.dataset.z.length); });
    const tb = box.querySelector('[data-tipp]');
    if (tb) tb.onclick = () => {
      tipps++; const z = box.querySelector('.tipp-zeile');
      if (tipps <= 3) { z.innerHTML = `<span class="leise">Tipp ${tipps}:</span> <code>${esc(tipp(loesung, tipps))}</code>`; if (tipps === 3) tb.innerHTML = `${LL.icon('auge')} Lösung zeigen`; }
      else { fertig = true; inp.disabled = true; ergebnis(x, 'falsch', inp.value.trim() || '(Lösung angesehen)'); rueckmeldung(box, 'falsch', `Die Lösung: ${loesung}`, weiter); box.querySelector('.schreib-form .kn-reihe').remove(); }
      inp.focus();
    };
    box.querySelector('form').onsubmit = e => {
      e.preventDefault(); if (fertig) return; const v = inp.value; if (!v.trim() && !a.test) { inp.focus(); return; }
      fertig = true; inp.disabled = true; let p = LL.pruefe(v, loesung, as === 'b' && !LL.istFach(x.set));
      if (p.erg === 'richtig' && tipps >= 2) p = {erg: 'fast', hinweis: 'Richtig, mit Tipps. Das Wort kommt bald noch einmal.'};
      ergebnis(x, p.erg, p.erg === 'richtig' ? '' : v.trim());
      box.querySelector('.schreib-form .kn-reihe').remove();
      if (a.test) { setTimeout(weiter, 150); return; }
      rueckmeldung(box, p.erg, p.hinweis || (p.erg === 'falsch' ? `Richtig ist: ${loesung}` : ''), weiter);
      if (as === 'a' && LL.kannHoeren(x.set.sprache)) LL.sprich(x.karte.a, x.set.sprache);
    };
  };

  /* Hören: Wort hören, Bedeutung wählen */
  const hoerenA = (box, a, ergebnis, weiter) => {
    const x = a.x; const opts = misch([x.karte.b, ...ablenker(x, 'b')]); let fertig = false;
    box.innerHTML = `<div class="frage"><small class="leise">Hör gut zu</small><div class="kn-reihe mitte"><button class="kn haupt gross" data-h>${LL.icon('hoeren')} Anhören</button><button class="kn" data-langsam>Langsam</button></div></div>
      <div class="optionen-liste">${opts.map((o, k) => `<button class="option" data-o="${k}"><span class="taste">${k + 1}</span>${esc(o)}</button>`).join('')}</div>`;
    const sp = l => LL.sprich(x.karte.a, x.set.sprache, l); setTimeout(() => sp(), 250);
    box.querySelector('[data-h]').onclick = () => sp(); box.querySelector('[data-langsam]').onclick = () => sp(true);
    const waehle = k => { if (fertig) return; fertig = true; const ok = glatt(opts[k]) === glatt(x.karte.b); box.querySelectorAll('.option').forEach((b, j) => { b.disabled = true; if (!a.test) { if (glatt(opts[j]) === glatt(x.karte.b)) b.classList.add('richtig'); else if (j === k) b.classList.add('falsch'); } else if (j === k) b.classList.add('gewaehlt'); }); ergebnis(x, ok ? 'richtig' : 'falsch', ok ? '' : opts[k]); if (a.test) setTimeout(weiter, 350); else rueckmeldung(box, ok ? 'richtig' : 'falsch', `${x.karte.a} = ${x.karte.b}`, weiter); };
    box.querySelector('.optionen-liste').onclick = e => { const b = e.target.closest('[data-o]'); if (b) waehle(+b.dataset.o); };
    tasten(box, e => { const n = +e.key; if (n >= 1 && n <= opts.length) waehle(n - 1); });
  };

  /* Zuordnen: links Wort, rechts Bedeutung */
  const zuordnen = (box, a, ergebnis, weiter) => {
    const g = a.gruppe; const links = misch(g.map((x, i) => ({i, t: x.karte.a}))), rechts = misch(g.map((x, i) => ({i, t: x.karte.b})));
    const fehler = new Set(); let wahl = null, fertig = 0;
    box.innerHTML = `<p class="leise mitte">${LL.t('Tippe links ein Wort an und dann rechts die Bedeutung.', 'Paare zuordnen.')}</p><div class="zuordnen"><div class="z-spalte">${links.map(l => `<button class="z-karte" data-l="${l.i}" ${LL.la(LL.sprA(g[l.i].set))}>${esc(l.t)}</button>`).join('')}</div><div class="z-spalte">${rechts.map(r => `<button class="z-karte" data-r="${r.i}" ${LL.la(LL.sprB(g[r.i].set))}>${esc(r.t)}</button>`).join('')}</div></div>`;
    box.onclick = e => {
      const b = e.target.closest('.z-karte'); if (!b || b.disabled) return;
      if (b.dataset.l != null) { box.querySelectorAll('[data-l]').forEach(x => x.classList.remove('gewaehlt')); b.classList.add('gewaehlt'); wahl = +b.dataset.l; if (LL.kannHoeren(g[wahl].set.sprache)) LL.sprich(g[wahl].karte.a, g[wahl].set.sprache); return; }
      if (wahl == null) { LL.meldung('Tippe zuerst links ein Wort an.'); return; }
      const r = +b.dataset.r; const l = box.querySelector(`[data-l="${wahl}"]`);
      if (r === wahl || glatt(g[r].karte.b) === glatt(g[wahl].karte.b)) { l.disabled = b.disabled = true; l.classList.add('richtig'); b.classList.add('richtig'); l.classList.remove('gewaehlt'); ergebnis(g[wahl], fehler.has(wahl) ? 'fast' : 'richtig'); wahl = null; fertig++; if (fertig === g.length) setTimeout(weiter, 500); }
      else { if (!fehler.has(wahl)) { fehler.add(wahl); ergebnis(g[wahl], 'falsch', g[r].karte.b); } b.classList.add('wackeln'); l.classList.add('wackeln'); setTimeout(() => { b.classList.remove('wackeln'); l.classList.remove('wackeln'); }, 450); }
    };
  };

  /* ---------- Fehlerheft: Vokabeln und Prüfungsaufgaben ---------- */
  LL.seite('fehlerheft', {
    titel: 'Fehlerheft', zurueck: () => !LL.heute().fehler.length && LL.ex.heute().fehler.length ? 'pruefungen' : 'vokabeln', hilfe: 'fehlerheft',
    zeige: el => {
      const zeichne = () => {
        const e = LL.alleKarten().filter(x => LL.d.fehlerheft[x.key]); const p = LL.ex.heute().fehler;
        const info = f => `${f.mal}× falsch${f.antwort ? ` · zuletzt: „${esc(f.antwort)}“` : ''}${f.folge ? ` · ${f.folge}× richtig in Folge` : ''}`;
        el.innerHTML = e.length || p.length ? `<section class="karte"><p>${LL.t(`${mehrzahl(e.length + p.length, 'Aufgabe wartet', 'Aufgaben warten')} darauf, dass du sie nochmal übst.`, `${mehrzahl(e.length + p.length, 'Eintrag', 'Einträge')}.`)}</p>
            <div class="kn-spalte">${e.length ? `<a class="kn haupt gross" href="#/ueben/fehler/mix">${LL.icon('heft')} ${p.length ? `Vokabeln üben (${e.length})` : 'Fehler üben'}</a>` : ''}${p.length ? `<a class="kn ${e.length ? '' : 'haupt'} gross" href="#/pueben/fehler/mix">${LL.icon('pruefung')} ${e.length ? `${LL.t('Arbeiten', 'Prüfungen')} üben (${p.length})` : 'Fehler üben'}</a>` : ''}</div></section>
          ${e.length ? `<section class="karte">${p.length ? '<h2>Vokabeln</h2>' : ''}<ul class="wortliste fehler">${e.map(x => `<li><span class="punkt falsch"></span><span><b translate="no">${esc(x.karte.a)}</b> – ${esc(x.karte.b)}<small class="leise"> · ${esc(x.set.titel)} · ${info(LL.d.fehlerheft[x.key])}</small></span><button class="kn-text" data-raus="${esc(x.key)}">Kann ich</button></li>`).join('')}</ul></section>` : ''}
          ${p.length ? `<section class="karte">${e.length ? `<h2>${LL.t('Arbeiten', 'Prüfungen')}</h2>` : ''}<ul class="wortliste fehler">${p.map(x => `<li><span class="punkt falsch"></span><span><b translate="no">${esc(LL.ex.kurz(x.a))}</b><small class="leise"> · ${esc(x.p.titel)} · ${info(LL.d.fehlerheft[x.key])}</small></span><button class="kn-text" data-raus="${esc(x.key)}">Kann ich</button></li>`).join('')}</ul></section>` : ''}
          <p class="leise klein">${LL.t('Eine Aufgabe verschwindet von selbst, wenn du sie zweimal hintereinander richtig hast.', 'Zwei richtige Antworten in Folge entfernen einen Eintrag.')}</p>` : `<section class="karte mitte">${LL.szene('ziel')}<p>${LL.t('Dein Fehlerheft ist leer. Toll!', 'Keine offenen Fehler.')}</p><a class="kn" href="#/start">Zur Startseite</a></section>`;
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-raus]'); if (b) { delete LL.d.fehlerheft[b.dataset.raus]; LL.merke('fehlerheft'); zeichne(); } });
      zeichne();
    }
  });
}
