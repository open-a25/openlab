/* OpenLab – ExamLab üben: gemischte Runde, Probeprüfung mit Zeit (ohne Note), Spiele (Reihenfolge, Sortieren,
   Fehler finden) und „Leeres Blatt“. Jede Antwort zählt für Wiederholung und Fehlerheft.
   Offene Antworten und Handschrift bewertet man selbst anhand der Stichpunkte: Die App liest keine Handschrift. */
'use strict';
{
  const LL = window.LL, {esc, misch, mehrzahl, $, $$} = LL.u;
  const ex = LL.ex;

  /* ---------- Aufgaben für eine Runde ---------- */
  const pool = q => {
    if (q === 'heute') return ex.alle().filter(x => LL.wh.faellig(x.key));
    if (q === 'fehler') return ex.alle().filter(x => LL.d.fehlerheft[x.key]);
    const [pid, tid] = q.split('~'); const p = ex.von(pid); if (!p) return [];
    if (tid === 'alt') return ex.eintraege(p).filter(x => x.a.alt); /* nur Aufgaben aus Altklausuren */
    return ex.eintraege(p, tid);
  };
  const zurueckZu = q => q === 'heute' ? 'start' : q === 'fehler' ? 'fehlerheft' : q.endsWith('~alt') ? `klausur/${q.split('~')[0]}` : q.includes('~') ? `thema/${q.replace('~', '/')}` : `pruefung/${q}`;
  const SPIELE = {reihenfolge: 'Reihenfolge', sortieren: 'Sortieren', fehler: 'Fehler finden'};
  const auswahl = (alle, n) => {
    const dran = misch(alle.filter(x => LL.wh.faellig(x.key))); const neu = misch(alle.filter(x => LL.wh.neu(x.key))).slice(0, LL.schule() ? 6 : 10);
    let r = [...dran, ...neu].slice(0, n);
    if (r.length < Math.min(n, alle.length)) { const rest = alle.filter(x => !r.includes(x)).sort((a, b) => ((LL.wh.stand(a.key) || {}).zuletzt || 0) - ((LL.wh.stand(b.key) || {}).zuletzt || 0)); r = r.concat(rest.slice(0, n - r.length)); }
    return misch(r);
  };
  const themaName = x => { const t = ex.thema(x.p, x.a.thema); return t ? t.titel : ''; };
  /* Kurzfassung der Lösung für die Liste am Ende */
  const loesung = a => {
    if (a.typ === 'karte') return a.hinten.text || (a.hinten.bild ? '(Bild auf der Rückseite)' : '');
    if (a.typ === 'offen') return (a.stichpunkte || []).join(' · ') || '(keine Stichpunkte)';
    if (a.typ === 'mc') return a.optionen.filter(o => o.richtig).map(o => o.t).join(' · ');
    if (a.typ === 'reihenfolge') return a.schritte.join(' → ');
    if (a.typ === 'sortieren') return a.gruppen.map(g => `${g.name}: ${g.begriffe.join(', ')}`).join(' | ');
    if (a.typ === 'fehler') return a.stimmt ? 'Die Aussage stimmt.' : a.korrektur;
    return '';
  };

  ex.loesung = loesung;

  LL.seite('pueben/', {
    vollbild: true, titel: a => a[1] === 'probe' ? LL.t('Probearbeit', 'Probeprüfung') : a[1] === 'karte' ? 'Karteikarten' : SPIELE[a[1]] || 'Üben', zurueck: a => zurueckZu(a[0]),
    hilfe: a => ({probe: 'probe', karte: 'karten', reihenfolge: 'reihenfolge', sortieren: 'sortieren', fehler: 'fehlerfinden'}[a[1]] || 'pueben'),
    zeige: (el, [q, art = 'mix']) => {
      let alle = pool(q); if (SPIELE[art] || art === 'karte') alle = alle.filter(x => x.a.typ === art);
      if (!alle.length) { el.innerHTML = `<div class="karte mitte"><p>${q === 'heute' ? 'Für heute ist nichts mehr fällig.' : q === 'fehler' ? 'Im Fehlerheft sind keine Prüfungsaufgaben.' : 'Hier gibt es noch keine passenden Aufgaben.'}</p><a class="kn haupt" href="#/${zurueckZu(q)}">Zurück</a></div>`; return; }
      if (art === 'probe') return probeStart(el, alle, q);
      return runde(el, auswahl(alle, SPIELE[art] ? 8 : LL.schule() ? 10 : 15), {art, q});
    }
  });

  /* ---------- Probeprüfung: Themen, Zeit, Anzahl wählen ---------- */
  const probeStart = (el, alle, q) => {
    const themen = [...new Map(alle.map(x => [x.a.thema, themaName(x)])).entries()];
    const st = {themen: new Set(themen.map(t => t[0])), zeit: 0, n: Math.min(alle.length, 20)};
    const zeichne = () => {
      const wahl = alle.filter(x => st.themen.has(x.a.thema)); const n = Math.min(st.n, wahl.length);
      el.innerHTML = `<section class="karte start-karte">${LL.szene('pruefung')}<h2>${LL.t('Probearbeit', 'Probeprüfung')}</h2>
        <p class="leise">${LL.t('Gemischte Aufgaben wie in einer Arbeit. Ob es richtig war, siehst du erst am Ende. Es gibt keine Note.', 'Gemischte Aufgaben, Auswertung erst am Ende. Keine Note, keine Vorhersage.')}</p>
        ${themen.length > 1 ? `<p class="feld-titel">Themen</p><div class="chips">${themen.map(([id, t]) => `<button class="chip" translate="no" data-th="${id}" aria-pressed="${st.themen.has(id)}">${esc(t)}</button>`).join('')}</div>` : ''}
        <p class="feld-titel">Zeit</p><div class="chips">${[0, 10, 20, 30, 45, 60, 90].map(z => `<button class="chip" data-zeit="${z}" aria-pressed="${st.zeit === z}">${z ? z + ' Min.' : 'Ohne Zeit'}</button>`).join('')}</div>
        <p class="feld-titel">Aufgaben</p><div class="chips">${[...new Set([10, 20, wahl.length].filter(x => x <= wahl.length))].map(z => `<button class="chip" data-n="${z}" aria-pressed="${n === z}">${z === wahl.length ? `Alle (${z})` : z}</button>`).join('')}</div>
        <button class="kn haupt gross breit" data-los ${n ? '' : 'disabled'}>${mehrzahl(n, 'Aufgabe', 'Aufgaben')} starten</button></section>`;
    };
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !el.contains(b) || el.querySelector('.ueb-fortschritt')) return;
      if (b.dataset.th) { st.themen.has(b.dataset.th) ? st.themen.delete(b.dataset.th) : st.themen.add(b.dataset.th); zeichne(); }
      if (b.dataset.zeit) { st.zeit = +b.dataset.zeit; zeichne(); }
      if (b.dataset.n) { st.n = +b.dataset.n; zeichne(); }
      if (b.hasAttribute('data-los')) { const wahl = misch(alle.filter(x => st.themen.has(x.a.thema))).slice(0, st.n); weg = runde(el, wahl, {art: 'probe', q, test: true, zeit: st.zeit * 60}).weg; }
    });
    let weg = null; zeichne();
    return {weg: () => weg && weg()};
  };

  /* ---------- Eine Runde ---------- */
  const runde = (el, start, opt) => {
    const liste = start.map(x => ({x})); const erg = []; const wieder = new Map(); let i = 0; let uhr = null; let aufraeumen = []; let vorbei = false;
    const bisZeit = opt.zeit ? Date.now() + opt.zeit * 1000 : 0;
    const ergebnis = (x, e, antwort) => {
      LL.wh.werte(x.key, e, {pid: x.p.id, aid: x.a.id, antwort}); erg.push({x, e, antwort});
      if (e === 'falsch' && !opt.test && (wieder.get(x.key) || 0) < 1) { wieder.set(x.key, 1); liste.splice(Math.min(liste.length, i + 3), 0, {x, nochmal: true}); }
    };
    const raeumen = () => { aufraeumen.forEach(f => { try { f(); } catch (e) { /* egal */ } }); aufraeumen = []; };
    const weiter = () => { raeumen(); i++; if (i >= liste.length) ende(); else zeige(); };
    const uhrText = () => { const s = Math.max(0, Math.round((bisZeit - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    const zeige = () => {
      const t = liste[i]; const x = t.x; const q = ex.quelleText(x.a.quelle);
      el.innerHTML = `<div class="ueb-fortschritt" role="progressbar" aria-valuemin="0" aria-valuemax="${liste.length}" aria-valuenow="${i}" aria-label="Aufgabe ${i + 1} von ${liste.length}"><span style="width:${i / liste.length * 100}%"></span></div>
        <div class="pz-kopf"><p class="leise klein">${i + 1} von ${liste.length}${t.nochmal ? ' · nochmal' : ''}</p>${bisZeit ? `<p class="pz-uhr" aria-label="Restzeit">${LL.icon('uhr')} <b>${uhrText()}</b></p>` : ''}${opt.test ? '<button class="kn-text" data-abgeben>Abgeben</button>' : ''}</div>
        <p class="quelle leise klein">${esc(themaName(x))}${q ? ` · aus ${q}` : ''}</p><div class="aufgabe"></div>`;
      const box = $('.aufgabe', el);
      R[x.a.typ](box, x, {test: !!opt.test, ergebnis: (e, antwort) => ergebnis(x, e, antwort), weiter, aufraeumen: f => aufraeumen.push(f)});
      if (!opt.test) tippsEinbauen(box, x.a);
      vorlesenEinbauen(box);
      const ab = $('[data-abgeben]', el); if (ab) ab.onclick = async () => { if (await LL.bestaetigen('Jetzt abgeben?', `${mehrzahl(liste.length - i, 'Aufgabe ist', 'Aufgaben sind')} noch offen. Sie zählen nicht als falsch.`, 'Abgeben')) { raeumen(); ende('abgegeben'); } };
    };
    if (bisZeit) uhr = setInterval(() => { const u = $('.pz-uhr b', el); if (u) u.textContent = uhrText(); if (Date.now() >= bisZeit && !vorbei) { raeumen(); ende('zeit'); } }, 1000);
    const ende = grund => {
      vorbei = true; clearInterval(uhr);
      const n = erg.length; const r = erg.filter(x => x.e === 'richtig').length; const f = erg.filter(x => x.e === 'fast').length; const offen = grund ? liste.length - i : 0;
      const falsche = [...new Map(erg.filter(x => x.e !== 'richtig').map(x => [x.x.key, x])).values()];
      const jeThema = [...new Map(erg.map(y => [y.x.a.thema, themaName(y.x)])).entries()].map(([tid, name]) => { const z = erg.filter(y => y.x.a.thema === tid); return {name, n: z.length, r: z.filter(y => y.e === 'richtig').length}; });
      const gut = n && r / n >= .8 && !opt.test; const fhn = ex.heute().fehler.length;
      el.innerHTML = `<section class="karte ende mitte ${gut && LL.schule() ? 'feiern' : ''}">
        ${gut && LL.schule() ? '<div class="konfetti" aria-hidden="true">' + Array.from({length: 18}, (_, k) => `<i style="--k:${k}"></i>`).join('') + '</div>' : ''}
        <h2>${opt.test ? (grund === 'zeit' ? 'Die Zeit ist um' : LL.t('Deine Probearbeit', 'Auswertung')) : LL.t(gut ? 'Super gemacht!' : 'Runde geschafft!', 'Runde beendet')}</h2>
        <p class="gross-zahl">${r} von ${n} richtig</p>
        <p class="leise">${f ? `${f} fast richtig · ` : ''}${n - r - f} ${LL.t('noch nicht', 'falsch')}${offen ? ` · ${offen} nicht bearbeitet` : ''}</p>
        ${opt.test ? `<p class="leise klein">${LL.t('Das ist eine Übung. Es gibt keine Note.', 'Übungsergebnis, keine Note und keine Vorhersage.')}</p>` : ''}
        ${jeThema.length > 1 ? `<div class="links"><h3>Je Thema</h3><ul class="wortliste">${jeThema.map(t => `<li><b translate="no">${esc(t.name)}</b><span>${t.r} von ${t.n}</span></li>`).join('')}</ul></div>` : ''}
        ${falsche.length ? `<div class="links"><h3>${LL.t('Das übst du nochmal', 'Zu wiederholen')}</h3><ul class="wortliste fehler">${falsche.map(y => `<li><span class="punkt ${y.e === 'fast' ? 'lernen' : 'falsch'}"></span><span><b translate="no">${esc(ex.kurz(y.x.a))}</b><small class="leise"> · ${esc(loesung(y.x.a))}</small></span></li>`).join('')}</ul></div>` : ''}
        <div class="kn-spalte">
          ${opt.q === 'heute' && !opt.test && LL.heute().faellig.length ? `<a class="kn haupt gross" href="#/ueben/heute/mix">${LL.icon('weiter')} Weiter: ${LL.t('Vokabeln üben', 'Karten wiederholen')} (${LL.heute().faellig.length})</a>` : ''}
          ${fhn ? `<a class="kn haupt gross" href="#/pueben/fehler/mix">${LL.icon('heft')} Fehlerheft üben (${fhn})</a>` : ''}
          <button class="kn ${fhn ? '' : 'haupt'} gross" data-nochmal>${opt.test ? 'Neue Probe' : LL.t('Noch eine Runde', 'Neue Runde')}</button>
          <a class="kn" href="#/${zurueckZu(opt.q)}">Fertig</a>
        </div></section>${LL.tipp('testen')}`;
      $('[data-nochmal]', el).onclick = () => LL.zeigen();
    };
    zeige();
    return {weg: () => { clearInterval(uhr); raeumen(); }};
  };

  /* ---------- Gemeinsame Bausteine ---------- */
  const rueck = (box, e, text, weiter, html = '') => {
    const r = document.createElement('div'); r.className = 'rueck ' + e; r.setAttribute('role', 'status');
    r.innerHTML = `<p><b>${{richtig: LL.t('Richtig!', 'Richtig'), fast: 'Fast!', falsch: LL.t('Noch nicht ganz.', 'Falsch')}[e]}</b> ${esc(text || '')}</p>${html}<button class="kn haupt gross" data-weiter>Weiter</button>`;
    box.appendChild(r); const b = r.querySelector('[data-weiter]'); b.focus(); b.onclick = weiter;
  };
  const tasten = (box, f) => { const h = e => { if (!box.isConnected) { document.removeEventListener('keydown', h); return; } if (e.target.matches && e.target.matches('input,textarea') && e.key !== 'Enter') return; f(e); }; document.addEventListener('keydown', h); };
  const selbst = (box, text, fertig) => {
    const d = document.createElement('div'); d.className = 'bewerten'; d.innerHTML = `<p class="leise mitte">${text}</p><div class="kn-reihe drei"><button class="kn schlecht-kn" data-e="falsch">Noch nicht</button><button class="kn mittel-kn" data-e="fast">Teilweise</button><button class="kn gut-kn" data-e="richtig">Gewusst</button></div>`;
    box.appendChild(d); d.querySelector('[data-e="richtig"]').focus(); let zu = false;
    d.onclick = e => { const b = e.target.closest('[data-e]'); if (b && !zu) { zu = true; fertig(b.dataset.e); } };
    tasten(box, e => { if (!zu && ['1', '2', '3'].includes(e.key)) { zu = true; fertig(['falsch', 'fast', 'richtig'][+e.key - 1]); } });
  };
  const seite = (s, name) => `${s.bild ? `<img class="kk-bild" src="${s.bild}" alt="${s.art === 'foto' ? 'Foto' : 'Zeichnung'} auf der ${name}">` : ''}${s.text ? `<span class="kk-text ${s.text.length > 90 ? 'lang' : ''}">${LL.reich(s.text)}</span>` : ''}`;

  /* Tipps in Stufen: jeder Klick zeigt einen weiteren Tipp (nicht in der Probeprüfung) */
  const tippsEinbauen = (box, a) => {
    const t = (a.tipps || []).filter(Boolean); if (!t.length) return;
    const ort = box.querySelector('.frage, .kk'); if (!ort) return;
    const d = document.createElement('div'); d.className = 'tipps'; let n = 0;
    const zeichne = () => { d.innerHTML = `${t.slice(0, n).map((x, i) => `<p class="tipp-stufe"><b>Tipp ${i + 1}:</b> ${LL.reich(x)}</p>`).join('')}${n < t.length ? `<button class="kn klein" data-tipp>${LL.icon('gluehbirne')} ${n ? 'Noch ein Tipp' : 'Tipp'} (${n + 1} von ${t.length})</button>` : ''}`; };
    d.addEventListener('click', e => { if (e.target.closest('[data-tipp]')) { n++; zeichne(); } });
    zeichne(); ort.after(d);
  };
  /* Vorlesen der Frage (Gerätestimme), wenn eingeschaltet oder in der Schulversion */
  const vorlesenEinbauen = box => { const f = box.querySelector('.frage-text'); if (!f || !LL.kannHoeren(LL.sprache) || box.querySelector('[data-vorlesen]')) return; const d = document.createElement('div'); d.className = 'mitte'; d.innerHTML = LL.vorlesKnopf(f.textContent); f.parentElement.after(d); };
  /* Claude bewertet freie Antworten (getippt oder mit der Hand) – nur in der Claude-Fassung */
  const kiBewertung = (v, a, an, sp) => { const ort = v.querySelector('[data-ki-ort]'); if (ort) LL.ki.bewertenKnopf(ort, Object.assign({}, a, {kriterien: sp || []}), () => an, {haken: (i, u) => { const c = v.querySelector(`[data-sp="${i}"]`); if (c && !c.disabled) c.checked = u === 'erfuellt'; }}); };

  const R = {
    /* Karteikarte: umdrehen, selbst bewerten */
    karte: (box, x, c) => {
      const a = x.a;
      box.innerHTML = `<button class="kk ex-kk" data-drehen aria-label="Karte umdrehen"><span class="kk-innen"><span class="kk-vorne"><small class="leise">Vorderseite</small>${seite(a.vorne, 'Vorderseite')}<small class="leise">Tippen zum Umdrehen</small></span><span class="kk-hinten"><small class="leise">Rückseite</small>${seite(a.hinten, 'Rückseite')}</span></span></button>`;
      let gedreht = false;
      const drehen = () => { if (gedreht) return; gedreht = true; $('.kk', box).classList.add('gedreht'); selbst(box, LL.t('Wusstest du es?', 'Selbsteinschätzung'), e => { c.ergebnis(e); c.weiter(); }); };
      $('[data-drehen]', box).onclick = drehen;
      tasten(box, e => { if ((e.key === ' ' || e.key === 'Enter') && !gedreht) { e.preventDefault(); drehen(); } });
    },

    /* Offene Frage: tippen, mit der Hand oder auf Papier; dann mit Stichpunkten vergleichen */
    offen: (box, x, c) => {
      const a = x.a; let art = LL.d.profil.antwortArt || 'tippen'; let flaeche = null; let text = '';
      const flaecheWeg = () => { if (flaeche) { flaeche.weg(); flaeche = null; } };
      c.aufraeumen(flaecheWeg);
      const zeichne = () => {
        flaecheWeg();
        box.innerHTML = `<div class="frage"><p class="frage-text lang">${LL.reich(a.frage)}</p></div>
          <div class="chips mitte" role="radiogroup" aria-label="So antworte ich">${[['tippen', 'Tippen'], ['hand', 'Mit der Hand'], ['papier', 'Auf Papier']].map(([k, t]) => `<button class="chip" role="radio" data-art="${k}" aria-checked="${art === k}" aria-pressed="${art === k}">${t}</button>`).join('')}</div>
          <div data-antwort>${art === 'tippen' ? `<label class="nur-sr" for="ant">Deine Antwort</label><textarea id="ant" rows="6" placeholder="${LL.t('Deine Antwort', 'Antwort')}">${esc(text)}</textarea>` : art === 'papier' ? `<div class="papier-hinweis">${LL.icon('datei')}<p>Schreib deine Antwort auf ein Blatt. Dann vergleiche.</p></div>` : '<div data-sf></div>'}</div>
          <button class="kn haupt gross breit" data-vergleich>${LL.icon('auge')} ${LL.t('Mit der Lösung vergleichen', 'Mit Musterlösung vergleichen')}</button>`;
        if (art === 'hand') flaeche = LL.schreibflaeche($('[data-sf]', box), {hoehe: Math.min(360, Math.max(240, innerHeight * .4))});
        const t = $('#ant', box); if (t) setTimeout(() => t.focus(), 50);
      };
      box.addEventListener('click', e => {
        const b = e.target.closest('[data-art]'); if (b && !box.querySelector('.vergleich')) { const t = $('#ant', box); if (t) text = t.value; art = b.dataset.art; LL.d.profil.antwortArt = art; LL.merke('profil'); zeichne(); return; }
        if (e.target.closest('[data-vergleich]')) {
          const t = $('#ant', box); if (t) { text = t.value.trim(); t.readOnly = true; }
          const handBild = art === 'hand' && flaeche && !flaeche.leer() ? flaeche.bild(1200) : null; const an = {text, bild: handBild};
          $$('[data-art]', box).forEach(x => { x.disabled = true; }); e.target.closest('[data-vergleich]').remove();
          const sp = a.stichpunkte || []; const v = document.createElement('div'); v.className = 'vergleich karte';
          if (!sp.length) { v.innerHTML = `${a.loesung ? `<h3>Musterlösung</h3><div class="fliess">${LL.reich(a.loesung)}</div>` : '<p class="leise">Zu dieser Frage gibt es keine Stichpunkte.</p>'}${art !== 'papier' ? '<div data-ki-ort></div>' : ''}`; box.appendChild(v); kiBewertung(v, a, an, sp); selbst(box, 'Wie lief es?', e2 => { c.ergebnis(e2, text); c.weiter(); }); return; }
          v.innerHTML = `<h3>${LL.t('Was steht in deiner Antwort?', 'Abgedeckte Stichpunkte')}</h3><p class="leise klein">${art === 'tippen' ? 'Hake ab, was du geschrieben hast. Sei ehrlich zu dir.' : 'Hake ab, was du aufgeschrieben hast. Sei ehrlich zu dir.'}</p>
            <div class="haken-liste">${sp.map((s, k) => `<label class="haken-zeile"><input type="checkbox" data-sp="${k}"><span>${esc(s)}</span></label>`).join('')}</div>
            ${a.loesung ? `<details class="musterloesung"><summary>Musterlösung ansehen</summary><div class="fliess">${LL.reich(a.loesung)}</div></details>` : ''}${art !== 'papier' ? '<div data-ki-ort></div>' : ''}<button class="kn haupt gross breit" data-auswerten>Auswerten</button>`;
          box.appendChild(v); kiBewertung(v, a, an, sp); v.scrollIntoView({block: 'nearest', behavior: 'smooth'});
          v.querySelector('[data-auswerten]').onclick = () => {
            const k = $$('[data-sp]', v).filter(i => i.checked).length; const n = sp.length; const e2 = k === n ? 'richtig' : k >= n / 2 ? 'fast' : 'falsch';
            $$('[data-sp]', v).forEach(i => { i.disabled = true; }); v.querySelector('[data-auswerten]').remove();
            c.ergebnis(e2, text ? text.slice(0, 100) : `${k} von ${n} Stichpunkten`);
            rueck(box, e2, `${k} von ${n} Stichpunkten.`, c.weiter);
          };
        }
      });
      zeichne();
    },

    /* Multiple Choice: eine oder mehrere richtige Antworten */
    mc: (box, x, c) => {
      const a = x.a; const opts = misch(a.optionen.map(o => ({...o}))); const mehrere = opts.filter(o => o.richtig).length > 1; const wahl = new Set(); let fertig = false;
      box.innerHTML = `<div class="frage"><p class="frage-text lang">${LL.reich(a.frage)}</p></div>${mehrere ? `<p class="leise klein mitte">${LL.t('Hier sind mehrere Antworten richtig.', 'Mehrere Antworten richtig.')}</p>` : ''}
        <div class="optionen-liste">${opts.map((o, k) => `<button class="option" data-o="${k}" ${mehrere ? 'aria-pressed="false"' : ''}><span class="taste">${k + 1}</span>${LL.reich(o.t)}</button>`).join('')}</div>
        ${mehrere ? '<button class="kn haupt gross breit" data-pruefen>Prüfen</button>' : ''}`;
      const auswerten = () => {
        if (fertig) return; fertig = true;
        const falschGew = opts.filter((o, k) => wahl.has(k) && !o.richtig).length; const vergessen = opts.filter((o, k) => !wahl.has(k) && o.richtig).length;
        const e = !falschGew && !vergessen ? 'richtig' : !falschGew && vergessen === 1 && mehrere ? 'fast' : 'falsch';
        $$('.option', box).forEach((b, k) => { b.disabled = true; if (c.test) { if (wahl.has(k)) b.classList.add('gewaehlt'); return; } if (opts[k].richtig) b.classList.add('richtig'); else if (wahl.has(k)) b.classList.add('falsch'); });
        const pb = $('[data-pruefen]', box); if (pb) pb.remove();
        c.ergebnis(e, e === 'richtig' ? '' : opts.filter((o, k) => wahl.has(k)).map(o => o.t).join(', ') || '(nichts gewählt)');
        if (c.test) { setTimeout(c.weiter, 300); return; }
        rueck(box, e, e === 'richtig' ? (a.erklaerung || '') : `Richtig: ${opts.filter(o => o.richtig).map(o => o.t).join(', ')}.${a.erklaerung ? ' ' + a.erklaerung : ''}`, c.weiter);
      };
      const tippe = k => { if (fertig) return; if (!mehrere) { wahl.add(k); auswerten(); return; } wahl.has(k) ? wahl.delete(k) : wahl.add(k); $(`[data-o="${k}"]`, box).setAttribute('aria-pressed', wahl.has(k)); };
      box.querySelector('.optionen-liste').onclick = e => { const b = e.target.closest('[data-o]'); if (b) tippe(+b.dataset.o); };
      const pb = $('[data-pruefen]', box); if (pb) pb.onclick = () => { if (!wahl.size) { LL.meldung('Wähle mindestens eine Antwort.'); return; } auswerten(); };
      tasten(box, e => { const n = +e.key; if (n >= 1 && n <= opts.length) tippe(n - 1); else if (e.key === 'Enter' && mehrere && wahl.size) auswerten(); });
    },

    /* Reihenfolge: Schritte nacheinander antippen */
    reihenfolge: (box, x, c) => {
      const a = x.a; const n = a.schritte.length; let topf = misch([...Array(n).keys()]); let tries = 0; while (topf.every((k, j) => k === j) && tries++ < 5) topf = misch(topf);
      const ordnung = []; let fertig = false;
      const zeichne = () => {
        box.innerHTML = `<div class="frage"><p class="frage-text mittel">${esc(a.frage || LL.t('Bring die Schritte in die richtige Reihenfolge.', 'In die richtige Reihenfolge bringen.'))}</p></div>
          <p class="leise klein mitte">${LL.t('Tippe die Schritte der Reihe nach an. Antippen in deiner Liste nimmt einen Schritt wieder heraus.', 'Schritte der Reihe nach antippen. Antippen in der Liste entfernt einen Schritt.')}</p>
          <ol class="reihe-liste">${ordnung.map((k, pos) => `<li><button class="reihe-kn gesetzt" data-raus="${pos}" aria-label="Schritt ${pos + 1}: ${esc(a.schritte[k])}. Antippen zum Entfernen."><span class="nr">${pos + 1}</span><span>${esc(a.schritte[k])}</span></button></li>`).join('')}${topf.map((_, j) => `<li class="platz" aria-hidden="true"><span class="nr">${ordnung.length + j + 1}</span></li>`).join('')}</ol>
          ${topf.length ? `<div class="reihe-topf">${topf.map(k => `<button class="reihe-kn" data-rein="${k}">${esc(a.schritte[k])}</button>`).join('')}</div>` : ''}
          <button class="kn haupt gross breit" data-pruefen ${topf.length ? 'disabled' : ''}>Prüfen</button>`;
      };
      box.addEventListener('click', e => {
        if (fertig) return; const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.rein) { const k = +b.dataset.rein; topf = topf.filter(y => y !== k); ordnung.push(k); zeichne(); const nb = $('[data-rein]', box) || $('[data-pruefen]', box); if (nb) nb.focus(); }
        else if (b.dataset.raus) { const [k] = ordnung.splice(+b.dataset.raus, 1); topf.push(k); zeichne(); }
        else if (b.hasAttribute('data-pruefen')) {
          fertig = true; const ok = ordnung.filter((k, pos) => k === pos).length; const e2 = ok === n ? 'richtig' : n >= 4 && ok >= n - 2 ? 'fast' : 'falsch';
          b.remove(); $$('.reihe-kn', box).forEach(y => { y.disabled = true; });
          if (!c.test) $$('.reihe-liste li', box).forEach((li, pos) => li.classList.add(ordnung[pos] === pos ? 'richtig' : 'falsch'));
          c.ergebnis(e2, ordnung.map(k => a.schritte[k]).join(' → '));
          if (c.test) { setTimeout(c.weiter, 250); return; }
          rueck(box, e2, `${ok} von ${n} an der richtigen Stelle.`, c.weiter, e2 === 'richtig' ? '' : `<ol class="loesung-liste">${a.schritte.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`);
        }
      });
      zeichne();
    },

    /* Sortieren: Begriffe in Gruppen ziehen oder antippen */
    sortieren: (box, x, c) => {
      const a = x.a; const begriffe = misch(a.gruppen.flatMap((g, gi) => g.begriffe.map(b => ({b, gi})))).slice(0, 14);
      const platz = begriffe.map(() => null); let sel = null; let fertig = false; let gezogen = false;
      const chip = i => `<button class="sort-chip ${sel === i ? 'gewaehlt' : ''}" data-chip="${i}" aria-pressed="${sel === i}">${esc(begriffe[i].b)}</button>`;
      const zeichne = () => {
        const offen = begriffe.map((_, i) => i).filter(i => platz[i] == null);
        box.innerHTML = `<div class="frage"><p class="frage-text mittel">${esc(a.frage || 'Ordne die Begriffe den Gruppen zu.')}</p></div>
          <p class="leise klein mitte">${LL.t('Zieh jeden Begriff in die passende Gruppe. Oder: Begriff antippen, dann die Gruppe.', 'Begriffe in Gruppen ziehen oder: Begriff, dann Gruppe antippen.')}</p>
          <div class="sort-topf" data-ziel="topf">${offen.map(chip).join('') || '<span class="leise klein">Alle Begriffe liegen in Gruppen.</span>'}</div>
          <div class="sort-gruppen">${a.gruppen.map((g, gi) => `<div class="sort-gruppe" data-ziel="${gi}"><button class="sort-gruppe-kopf" data-hier="${gi}">${esc(g.name)}</button><div class="sort-inhalt">${begriffe.map((_, i) => i).filter(i => platz[i] === gi).map(chip).join('')}</div></div>`).join('')}</div>
          <button class="kn haupt gross breit" data-pruefen ${offen.length ? 'disabled' : ''}>Prüfen</button>`;
      };
      const lege = (i, ziel) => { platz[i] = ziel === 'topf' ? null : +ziel; sel = null; zeichne(); };
      box.addEventListener('click', e => {
        if (fertig) return; if (gezogen) { gezogen = false; return; }
        const ch = e.target.closest('[data-chip]'); if (ch) { const i = +ch.dataset.chip; sel = sel === i ? null : i; zeichne(); const f = $(`[data-chip="${i}"]`, box); if (f) f.focus(); return; }
        const z = e.target.closest('[data-ziel],[data-hier]'); if (z && sel != null) { lege(sel, z.dataset.hier ?? z.dataset.ziel); return; }
        if (e.target.closest('[data-hier]') && sel == null) { LL.meldung('Tippe zuerst einen Begriff an.'); return; }
        const pb = e.target.closest('[data-pruefen]');
        if (pb) {
          fertig = true; const ok = begriffe.filter((b, i) => platz[i] === b.gi).length; const n = begriffe.length; const e2 = ok === n ? 'richtig' : ok / n >= .75 ? 'fast' : 'falsch';
          pb.remove(); $$('.sort-chip,.sort-gruppe-kopf', box).forEach(y => { y.disabled = true; });
          if (!c.test) $$('[data-chip]', box).forEach(y => { const i = +y.dataset.chip; const r = platz[i] === begriffe[i].gi; y.classList.add(r ? 'richtig' : 'falsch'); if (!r) y.insertAdjacentHTML('beforeend', `<small> → ${esc(a.gruppen[begriffe[i].gi].name)}</small>`); });
          c.ergebnis(e2, `${ok} von ${n} richtig zugeordnet`);
          if (c.test) { setTimeout(c.weiter, 250); return; }
          rueck(box, e2, `${ok} von ${n} richtig zugeordnet.`, c.weiter);
        }
      });
      /* Ziehen mit Finger, Stift oder Maus */
      let zug = null;
      box.addEventListener('pointerdown', e => { const ch = e.target.closest('[data-chip]'); if (!ch || fertig || e.button > 0) return; zug = {i: +ch.dataset.chip, x: e.clientX, y: e.clientY, el: ch, geist: null, id: e.pointerId}; });
      const bewege = e => {
        if (!zug || e.pointerId !== zug.id) return;
        if (!zug.geist) { if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 8) return; zug.geist = zug.el.cloneNode(true); zug.geist.classList.add('geist'); document.body.appendChild(zug.geist); zug.el.classList.add('wird-gezogen'); try { zug.el.setPointerCapture(e.pointerId); } catch (x2) { /* egal */ } }
        e.preventDefault(); zug.geist.style.transform = `translate(${e.clientX - 40}px, ${e.clientY - 22}px)`;
        $$('.sort-gruppe,.sort-topf', box).forEach(g => g.classList.remove('ueber')); const z = document.elementFromPoint(e.clientX, e.clientY); const ziel = z && z.closest('[data-ziel]'); if (ziel && box.contains(ziel)) ziel.classList.add('ueber');
      };
      const los = e => {
        if (!zug || e.pointerId !== zug.id) return; const z = zug; zug = null; if (!z.geist) return;
        z.geist.remove(); gezogen = true; setTimeout(() => { gezogen = false; }, 50);
        const t = document.elementFromPoint(e.clientX, e.clientY); const ziel = t && t.closest('[data-ziel]');
        if (ziel && box.contains(ziel)) lege(z.i, ziel.dataset.ziel); else { z.el.classList.remove('wird-gezogen'); $$('.ueber', box).forEach(g => g.classList.remove('ueber')); }
      };
      document.addEventListener('pointermove', bewege, {passive: false}); document.addEventListener('pointerup', los); document.addEventListener('pointercancel', los);
      c.aufraeumen(() => { document.removeEventListener('pointermove', bewege); document.removeEventListener('pointerup', los); document.removeEventListener('pointercancel', los); $$('body > .geist').forEach(g => g.remove()); });
      zeichne();
    },

    /* Fehler finden: stimmt die Aussage? Wenn nicht: berichtigen */
    fehler: (box, x, c) => {
      const a = x.a; let fertig = false;
      box.innerHTML = `<div class="frage"><small class="leise">${LL.t('Stimmt das?', 'Aussage prüfen')}</small><p class="frage-text lang">${esc(a.aussage)}</p></div>
        <div class="kn-reihe zwei"><button class="kn gut-kn gross" data-st="1">${LL.icon('haken')} Stimmt</button><button class="kn schlecht-kn gross" data-st="0">${LL.icon('lupe')} Enthält einen Fehler</button></div>
        <div data-korr hidden><label class="feld"><span>${LL.t('Wie ist es richtig? (freiwillig)', 'Berichtigung (freiwillig)')}</span><textarea rows="3"></textarea></label><button class="kn haupt gross breit" data-aufloesen>Auflösen</button></div>`;
      const werte = (sagtStimmt, eigene) => {
        if (fertig) return; fertig = true; $$('[data-st]', box).forEach(b => { b.disabled = true; }); const ab = $('[data-aufloesen]', box); if (ab) ab.remove();
        const e = sagtStimmt === !!a.stimmt ? 'richtig' : 'falsch'; c.ergebnis(e, sagtStimmt ? 'stimmt' : (eigene || 'enthält einen Fehler'));
        if (c.test) { setTimeout(c.weiter, 250); return; }
        const t = a.stimmt ? (e === 'richtig' ? 'Die Aussage stimmt.' : 'Die Aussage stimmt doch.') : `Sie enthält einen Fehler. Richtig heißt es: ${a.korrektur}`;
        rueck(box, e, t + (a.erklaerung ? ' ' + a.erklaerung : ''), c.weiter, eigene ? `<p class="klein">Deine Fassung: „${esc(eigene)}“ ${LL.t('Vergleiche selbst.', '(selbst vergleichen)')}</p>` : '');
      };
      box.addEventListener('click', e => {
        const b = e.target.closest('[data-st]'); if (b && !fertig) { if (b.dataset.st === '1' || c.test) { werte(b.dataset.st === '1'); return; } $$('[data-st]', box).forEach(y => { y.disabled = true; y.setAttribute('aria-pressed', y === b); }); const k = $('[data-korr]', box); k.hidden = false; k.querySelector('textarea').focus(); }
        if (e.target.closest('[data-aufloesen]')) werte(false, $('[data-korr] textarea', box).value.trim());
      });
    }
  };

  /* ---------- Leeres Blatt: alles aufschreiben, was man noch weiß, dann vergleichen ---------- */
  const stichpunkteVon = (p, th) => {
    if (th.stichpunkte && th.stichpunkte.length) return {liste: th.stichpunkte, aus: 'thema'};
    const l = []; p.aufgaben.filter(a => a.thema === th.id).forEach(a => {
      if (a.typ === 'offen') l.push(...(a.stichpunkte || []));
      if (a.typ === 'karte' && a.vorne.text && a.hinten.text) l.push(`${a.vorne.text}: ${a.hinten.text}`);
      if (a.typ === 'fehler') l.push(a.stimmt ? a.aussage : a.korrektur);
      if (a.typ === 'reihenfolge') l.push(a.schritte.join(' → '));
    });
    return {liste: [...new Set(l.filter(Boolean))].slice(0, 25), aus: 'aufgaben'};
  };
  LL.seite('blatt/', {
    vollbild: true, titel: 'Leeres Blatt', zurueck: a => a[1] ? `thema/${a[0]}/${a[1]}` : `pruefung/${a[0]}`, hilfe: 'blatt',
    zeige: (el, [pid, tid]) => {
      const p = ex.von(pid); if (!p) { LL.gehe('pruefungen', true); return; }
      const th = tid && ex.thema(p, tid);
      if (!th) {
        el.innerHTML = `<section class="karte start-karte">${LL.szene('blatt')}<h2>${LL.t('Welches Thema?', 'Thema wählen')}</h2><div class="wege">${p.themen.map(t => `<a class="weg" href="#/blatt/${p.id}/${t.id}">${LL.icon('blatt')}<b translate="no">${esc(t.titel)}</b>${t.blatt ? `<span>Zuletzt ${t.blatt.gewusst} von ${t.blatt.gesamt}</span>` : ''}</a>`).join('')}</div></section>`;
        return;
      }
      const st = {zeit: 0, art: LL.d.profil.blattArt || 'hand'}; let flaeche = null; let uhr = null; let bild = null; let text = '';
      const raeumen = () => { clearInterval(uhr); if (flaeche) { flaeche.weg(); flaeche = null; } };
      const startseite = () => {
        el.innerHTML = `<section class="karte start-karte">${LL.szene('blatt')}<h2 translate="no">${esc(th.titel)}</h2>
          <p>${LL.t('Schreib alles auf, was du zu diesem Thema noch weißt. Ohne nachzuschauen. Danach vergleichst du.', 'Alles notieren, was man zum Thema weiß, ohne Unterlagen. Danach mit den Stichpunkten vergleichen.')}</p>
          <p class="feld-titel">So schreibe ich</p><div class="chips">${[['hand', 'Mit der Hand'], ['tippen', 'Tippen'], ['papier', 'Auf Papier']].map(([k, t]) => `<button class="chip" data-art="${k}" aria-pressed="${st.art === k}">${t}</button>`).join('')}</div>
          <p class="feld-titel">Zeit</p><div class="chips">${[0, 5, 10, 15].map(z => `<button class="chip" data-zeit="${z}" aria-pressed="${st.zeit === z}">${z ? z + ' Min.' : 'Ohne Zeit'}</button>`).join('')}</div>
          <button class="kn haupt gross breit" data-los>Los</button></section>${LL.tipp('testen')}`;
      };
      const schreiben = () => {
        const ende = st.zeit ? Date.now() + st.zeit * 6e4 : 0; const rest = () => { const s = Math.max(0, Math.round((ende - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
        el.innerHTML = `<div class="pz-kopf"><h2 class="blatt-titel" translate="no">${esc(th.titel)}</h2>${ende ? `<p class="pz-uhr">${LL.icon('uhr')} <b>${rest()}</b></p>` : ''}</div>
          ${st.art === 'hand' ? '<div data-sf></div>' : st.art === 'tippen' ? `<label class="nur-sr" for="blatt-text">Was du weißt</label><textarea id="blatt-text" class="blatt-text" rows="14" placeholder="Alles, was dir einfällt …">${esc(text)}</textarea>` : `<div class="papier-hinweis">${LL.icon('datei')}<p>Nimm ein leeres Blatt und schreib alles auf, was du zum Thema weißt. ${LL.t('Auch kleine Zeichnungen oder eine Mindmap sind gut.', 'Skizzen und Mindmaps sind erlaubt.')}</p></div>`}
          <button class="kn haupt gross breit" data-fertig>${LL.icon('haken')} Fertig, jetzt vergleichen</button>`;
        if (st.art === 'hand') flaeche = LL.schreibflaeche($('[data-sf]', el), {grund: 'leer', hoehe: Math.max(320, Math.round(innerHeight * .58))});
        const t = $('#blatt-text', el); if (t) t.focus();
        if (ende) { let gemeldet = false; uhr = setInterval(() => { const u = $('.pz-uhr b', el); if (u) u.textContent = rest(); if (Date.now() >= ende && !gemeldet) { gemeldet = true; clearInterval(uhr); LL.meldung('Die Zeit ist um. Schreib ruhig noch zu Ende.'); } }, 1000); }
      };
      const vergleichen = () => {
        clearInterval(uhr); if (flaeche) { bild = flaeche.leer() ? null : flaeche.bild(1200); flaeche.weg(); flaeche = null; } const t = $('#blatt-text', el); if (t) text = t.value.trim();
        const sp = stichpunkteVon(p, th);
        el.innerHTML = `<section class="karte"><h2>Dein Blatt</h2>${bild ? `<img class="blatt-bild" src="${bild}" alt="Dein Blatt">` : text ? `<p class="blatt-eigen">${esc(text)}</p>` : st.art === 'papier' ? '<p class="leise">Leg dein Papier daneben.</p>' : '<p class="leise">Das Blatt ist leer geblieben. Das ist auch ein Ergebnis.</p>'}</section>
          <section class="karte">
            ${sp.liste.length ? `<h2>${LL.t('Was hattest du?', 'Abgleich')}</h2><p class="leise klein">${sp.aus === 'aufgaben' ? 'Zu diesem Thema gibt es noch keine Stichpunkte. Hier sind die Inhalte aus deinen Aufgaben. ' : ''}Hake ab, was auf deinem Blatt steht – auch wenn du es anders formuliert hast.</p>
              <div class="haken-liste">${sp.liste.map((s, k) => `<label class="haken-zeile"><input type="checkbox" data-sp="${k}"><span>${esc(s)}</span></label>`).join('')}</div>
              ${bild || text ? '<div data-ki-ort></div>' : ''}
              ${bild ? '<label class="schalter-reihe"><input type="checkbox" data-behalten checked> <span>Blatt beim Thema aufheben</span></label>' : ''}
              <button class="kn haupt gross breit" data-speichern>Ergebnis speichern</button>`
            : `<h2>Noch nichts zum Vergleichen</h2><p class="leise">${LL.t('Für dieses Thema gibt es noch keine Stichpunkte. Schreib jetzt auf, was dazugehört, zum Beispiel aus deinem Heft. Beim nächsten Mal kannst du vergleichen.', 'Keine Stichpunkte vorhanden. Kernpunkte jetzt eintragen, z. B. aus dem Skript.')}</p>
              <label class="nur-sr" for="neue-sp">Stichpunkte</label><textarea id="neue-sp" rows="6" placeholder="Ein Stichpunkt pro Zeile"></textarea><button class="kn haupt" data-sp-neu>Stichpunkte speichern und vergleichen</button>`}
          </section>
          ${!sp.liste.length && (bild || text) && LL.claude ? '<section class="karte" data-ki-ort></section>' : ''}
          ${th.quellen && th.quellen.length ? `<details class="optionen karte"><summary>Im Material nachlesen</summary>${th.quellen.map(q => { const m = LL.d.material.find(x => x.id === q.m); const s = m && m.seiten.find(y => y.nr === q.s); return s ? `<div class="seite-text"><h3>${ex.quelleText(q)}</h3><pre>${esc(s.text)}</pre></div>` : ''; }).join('')}</details>` : ''}`;
        const ort = $('[data-ki-ort]', el);
        if (ort) LL.ki.bewertenKnopf(ort, {frage: `Leeres Blatt: Schreib ohne Unterlagen alles auf, was du zum Thema „${th.titel}“ weißt.`, kriterien: sp.liste}, () => ({text, bild}), {titel: 'Claude prüft dein Blatt', haken: (i, u) => { const c = $(`[data-sp="${i}"]`, el); if (c) c.checked = u === 'erfuellt'; }});
      };
      el.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.art) { st.art = b.dataset.art; LL.d.profil.blattArt = st.art; LL.merke('profil'); startseite(); }
        if (b.dataset.zeit) { st.zeit = +b.dataset.zeit; startseite(); }
        if (b.hasAttribute('data-los')) schreiben();
        if (b.hasAttribute('data-fertig')) vergleichen();
        if (b.hasAttribute('data-sp-neu')) { const l = $('#neue-sp', el).value.split('\n').map(x => x.replace(/^\s*[-•*–]\s*/, '').trim()).filter(Boolean); if (!l.length) { LL.meldung('Schreib mindestens einen Stichpunkt.'); return; } th.stichpunkte = l; LL.merke('pruefungen'); vergleichen(); }
        if (b.hasAttribute('data-speichern')) {
          const n = $$('[data-sp]', el).length; const k = $$('[data-sp]', el).filter(i => i.checked).length; const fehlt = $$('[data-sp]', el).filter(i => !i.checked).map(i => i.nextElementSibling.textContent);
          const behalten = $('[data-behalten]', el); th.blatt = {datum: Date.now(), gewusst: k, gesamt: n}; if (bild && behalten && behalten.checked) th.blatt.bild = bild;
          LL.merke('pruefungen'); LL.wh.zaehle(n && k / n >= .8);
          el.innerHTML = `<section class="karte ende mitte"><h2>${k === n ? LL.t('Alles drauf!', 'Vollständig') : LL.t('Gut gemacht!', 'Gespeichert')}</h2><p class="gross-zahl">${k} von ${n}</p><p class="leise">Stichpunkten auf deinem Blatt</p>
            ${fehlt.length ? `<div class="links"><h3>${LL.t('Das fehlte noch', 'Fehlende Punkte')}</h3><ul class="stich-liste">${fehlt.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
            <div class="kn-spalte"><a class="kn haupt gross" href="#/thema/${p.id}/${th.id}">Zum Thema</a><button class="kn" data-nochmal>Nochmal</button></div></section>`;
          $('[data-nochmal]', el).onclick = () => { bild = null; text = ''; startseite(); };
        }
      });
      startseite();
      return {weg: raeumen};
    }
  });
}
