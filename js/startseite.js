/* OpenLab – Startseite: „Heute dran“ mit geschätzter Zeit, sichtbarer Fortschritt der Woche (echte Zahlen),
   schneller Zugang zu den Sets. Dazu die Lernlampe: Tage in Folge mit einer Lektion (10 Aufgaben).
   Ohne Druck: Ein Tag Pause ist erlaubt, erst zwei Tage hintereinander ohne Lektion machen die Lampe aus. */
'use strict';
{
  const LL = window.LL, {esc, mehrzahl} = LL.u;

  /* Alle Karten aller Sets mit Schlüssel */
  LL.alleKarten = () => LL.d.sets.flatMap(s => s.karten.map(k => ({set: s, karte: k, key: `v:${s.id}:${k.id}`})));
  LL.heute = () => {
    const alle = LL.alleKarten();
    const faellig = alle.filter(x => LL.wh.faellig(x.key));
    const neu = alle.filter(x => LL.wh.neu(x.key));
    const fehler = Object.keys(LL.d.fehlerheft).filter(k => alle.some(x => x.key === k));
    return {faellig, neu, fehler};
  };

  /* ---------- Lernlampe: leuchtet heller, je mehr Tage in Folge die Lektion gemacht wurde ---------- */
  const LEKTION = 10;
  const tagVor = i => { const j = new Date(); return LL.u.tagIso(new Date(j.getFullYear(), j.getMonth(), j.getDate() - i, 12)); };
  const STUFEN = [[30, 'Dauerlicht'], [14, 'Sonnenhell'], [7, 'Strahlen'], [3, 'Leuchten'], [1, 'Glimmen'], [0, 'Aus']];
  LL.lampe = () => {
    const v = LL.d.verlauf || {}; const n = t => (v[t] || {}).n || 0; const geschafft = t => n(t) >= LEKTION;
    const heute = n(tagVor(0)); const heuteFertig = heute >= LEKTION;
    let tage = 0, verpasst = 0;
    for (let i = heuteFertig ? 0 : 1; i < 800; i++) { if (geschafft(tagVor(i))) { tage++; verpasst = 0; } else if (++verpasst >= 2) break; }
    const gestern = geschafft(tagVor(1));
    const stufe = STUFEN.length - 1 - STUFEN.findIndex(([ab]) => tage >= ab);
    const p = LL.d.profil || {}; if (tage > (p.lampeRekord || 0) && LL.d.profil) { p.lampeRekord = tage; LL.merke('profil'); }
    return {tage, heute: Math.min(heute, LEKTION), heuteFertig, stufe, name: STUFEN[STUFEN.length - 1 - stufe][1], rekord: Math.max(p.lampeRekord || 0, tage), wackelt: tage > 0 && !heuteFertig && !gestern, LEKTION};
  };
  const STRAHLEN = [[60, 6, 60, 0], [97, 18, 88, 26], [114, 52, 102, 54], [23, 18, 32, 26], [6, 52, 18, 54], [83, 6, 78, 14], [37, 6, 42, 14]];
  LL.lampeBild = (l, gross) => `<svg class="lampe s${l.stufe}${gross ? ' gross' : ''}" viewBox="0 0 120 120" aria-hidden="true">
      <circle class="lampe-schein" cx="60" cy="52" r="${26 + l.stufe * 5}"/>
      <g class="lampe-strahlen">${STRAHLEN.slice(0, [0, 0, 3, 5, 7, 7][l.stufe]).map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1 + 8}L${x2} ${y2 + 8}"/>`).join('')}</g>
      <path class="lampe-glas" d="M60 22c-17 0-29 12-29 28 0 11 6 18 11 23 3 3 4 6 4 10h28c0-4 1-7 4-10 5-5 11-12 11-23 0-16-12-28-29-28z"/>
      <path class="lampe-draht" d="M50 84V64l4-6 3 6 3-6 3 6 3-6 4 6v20"/>
      <rect class="lampe-sockel" x="46" y="86" width="28" height="9" rx="3"/><rect class="lampe-sockel" x="49" y="98" width="22" height="7" rx="3"/>
    </svg>`;
  const lampeText = l => !l.tage ? (l.heute ? 'Mach die Lektion fertig, dann geht deine Lampe an.' : 'Mach heute eine Lektion, dann geht deine Lampe an.')
    : l.heuteFertig ? `Heute geschafft. Die Lampe leuchtet seit ${l.tage === 1 ? 'heute' : l.tage + ' Tagen'}.` : l.wackelt ? 'Gestern war Pause. Mach heute eine Lektion, dann bleibt sie an.' : 'Mach heute deine Lektion, dann leuchtet sie weiter.';
  LL.lampeKarte = () => { const l = LL.lampe(); return `<button class="lampe-karte${l.wackelt ? ' wackelt' : ''}" data-lampe>
      ${LL.lampeBild(l)}<span class="lampe-info"><b>${l.tage ? mehrzahl(l.tage, 'Tag', 'Tage') + ' in Folge' : 'Lernlampe'}</b><small>${esc(lampeText(l))}</small>
      <span class="lampe-balken" role="img" aria-label="Heute ${l.heute} von ${l.LEKTION} Aufgaben"><span style="width:${l.heute / l.LEKTION * 100}%"></span></span><small class="leise">Heute ${l.heute} von ${l.LEKTION} Aufgaben${l.heuteFertig ? ' ✓' : ''}</small></span></button>`; };
  LL.lampeErklaeren = () => { const l = LL.lampe(); LL.dialog({titel: 'Deine Lernlampe', html: `<div class="lampe-dialog">${LL.lampeBild(l, true)}<p><b>${l.tage ? mehrzahl(l.tage, 'Tag', 'Tage') + ' in Folge' : 'Noch aus'}</b> · <span>Stufe: ${esc(l.name)}</span>${l.rekord > l.tage ? ` · <span>Bestwert: ${mehrzahl(l.rekord, 'Tag', 'Tage')}</span>` : ''}</p></div>
      <ul class="anl-liste"><li><b>Eine Lektion</b> sind ${l.LEKTION} Aufgaben an einem Tag – Vokabeln, Karten oder Aufgaben aus deinen ${LL.t('Arbeiten', 'Prüfungen')}.</li>
      <li>Jeden Tag mit Lektion leuchtet die Lampe heller: Glimmen, Leuchten ab 3 Tagen, Strahlen ab 7, Sonnenhell ab 14, Dauerlicht ab 30.</li>
      <li><b>Ein Tag Pause ist erlaubt.</b> Erst wenn du zwei Tage hintereinander keine Lektion machst, geht sie aus.</li>
      <li>Die Lampe ist nur für dich. Niemand sonst sieht sie.</li></ul>`}); };
  LL.on('geuebt', n => { if (n !== LEKTION) return; const l = LL.lampe(); LL.meldung(l.tage === 1 ? 'Lektion geschafft! Deine Lernlampe ist an.' : (l.stufe >= 3 ? `Lektion geschafft! ${l.tage} Tage in Folge – deine Lampe strahlt.` : `Lektion geschafft! ${l.tage} Tage in Folge – deine Lampe leuchtet.`), 'gut', {dauer: 5000}); });
  document.addEventListener('click', e => { if (e.target.closest('[data-lampe]')) LL.lampeErklaeren(); });

  LL.fortschrittBalken = set => {
    const n = set.karten.length || 1; let s = 0, l = 0;
    set.karten.forEach(k => { const st = LL.wh.status(`v:${set.id}:${k.id}`); if (st === 'sitzt') s++; else if (st === 'lernen') l++; });
    return {sitzt: s, lernen: l, neu: set.karten.length - s - l, html: `<div class="balken3" role="img" aria-label="${s} sitzen, ${l} im Lernen, ${set.karten.length - s - l} neu"><span class="b-sitzt" style="width:${s / n * 100}%"></span><span class="b-lernen" style="width:${l / n * 100}%"></span></div>`};
  };

  LL.seite('start', {
    titel: 'Start', hilfe: 'start', hilfeLeise: true,
    zeige: el => {
      const p = LL.d.profil; const h = LL.heute(); const woche = LL.wh.woche(); const max = Math.max(5, ...woche.map(w => w.n));
      const summeWoche = woche.reduce((s, w) => s + w.n, 0);
      const eigenes = LL.d.sets.length > 0 || LL.ex.liste().length > 0;
      const wer = LL.schule() ? (p.klasse ? `Klasse ${esc(p.klasse)}` : 'Schule') : (p.studiengang ? `<span translate="no">${esc(p.studiengang)}</span>` : 'Studium');
      const eh = LL.ex.heute(); const vd = h.faellig.length, ed = eh.faellig.length; const dran = vd + ed; const fehlerN = h.fehler.length + eh.fehler.length;
      const neuSet = LL.d.sets.find(s => s.karten.some(k => LL.wh.neu(`v:${s.id}:${k.id}`)));
      const geuebt = Object.keys(LL.d.lernstand).length > 0;
      const neuEx = LL.ex.liste().filter(x => !x.datum || LL.ex.tage(x) >= 0).sort((a, b) => (a.datum || '9999').localeCompare(b.datum || '9999')).find(x => LL.ex.eintraege(x).some(y => LL.wh.neu(y.key)));
      const zahl = !ed ? mehrzahl(vd, LL.t('Wort', 'Karte'), LL.t('Wörter', 'Karten')) : mehrzahl(dran, 'Aufgabe', 'Aufgaben');

      /* 1. Genau ein Hauptschritt */
      const wahl = `<section class="karte start-wahl"><h2>Was willst du lernen?</h2>
          <div class="wahl-gross">
            <a class="wahl" href="#/neu">${LL.icon('vokabeln')}<b>Eine Sprache</b><span>VocabLab: Vokabeln und Sätze</span></a>
            <a class="wahl" href="#/pruefung-neu">${LL.icon('pruefung')}<b>${LL.t('Ein Fach oder eine Arbeit', 'Ein Fach oder eine Prüfung')}</b><span>ExamLab: Themen, Begriffe und Aufgaben</span></a>
          </div>
          <p class="mitte"><button class="kn-text" data-beispiele>${LL.icon('auge')} Erst mit einem Beispiel ausprobieren</button></p></section>`;
      const heute = `<section class="karte heute ${dran ? '' : 'geschafft'}">
          <h2>${LL.t('Heute dran', 'Heute fällig')}</h2>
          ${dran ? `<p class="gross-zahl">${zahl}</p><p class="leise">${LL.icon('uhr')} ${LL.wh.zeit(1, vd * 10 + ed * 30)}${vd && ed ? ` · ${LL.t('erst Vokabeln, dann Aufgaben für deine Arbeiten', 'erst Karten, dann Prüfungsaufgaben')}` : ''}</p>
            <a class="kn haupt gross breit" href="#/${vd ? 'ueben' : 'pueben'}/heute/mix">${LL.t('Jetzt üben', 'Wiederholen')}</a>`
          : `<p>${geuebt ? LL.t('Für heute ist nichts mehr fällig. Super!', 'Keine fälligen Aufgaben.') : 'Noch nichts geübt. Fang mit etwas Neuem an.'}</p>
            ${neuSet ? `<a class="kn haupt gross breit" href="#/ueben/${neuSet.id}/mix">${LL.t('Neue Wörter lernen', 'Neue Karten lernen')}</a><p class="leise klein">aus „<span translate="no">${esc(neuSet.titel)}</span>“</p>` : ''}
            ${neuEx ? `<a class="kn ${neuSet ? '' : 'haupt'} gross breit" href="#/pueben/${neuEx.id}/mix">${LL.t('Für eine Arbeit üben', 'Für eine Prüfung üben')}</a><p class="leise klein">aus „<span translate="no">${esc(neuEx.titel)}</span>“</p>` : ''}`}
          ${fehlerN ? `<a class="zeile-link" href="#/fehlerheft">${LL.icon('heft')}<span>Fehlerheft: ${mehrzahl(fehlerN, 'Eintrag', 'Einträge')}</span>${LL.icon('weiter')}</a>` : ''}
        </section>`;

      /* 2. Höchstens ein Hinweis: Sicherung vor App vor KI */
      let hinweis = '';
      if (eigenes && LL.sicherungFaellig && LL.sicherungFaellig()) hinweis = `<a class="sich-link offen" href="#/sicherung">${LL.icon('schloss')}<span><b>Zeit für eine Sicherung</b><small>${esc(LL.sicherungStatus())} · dauert 10 Sekunden</small></span>${LL.icon('weiter')}</a>`;
      else if (eigenes && !LL.apk && !LL.claude && LL.istInstalliert && !LL.istInstalliert() && !p.appHinweisWeg) hinweis = `<div class="hinweis-zeile"><a class="sich-link" href="#/installieren">${LL.icon('start')}<span><b>OpenLab als App</b><small>${({apple: 'Safari: Teilen → Zum Home-Bildschirm', android: 'Chrome: Menü ⋮ → App installieren, oder als APK'})[LL.geraet()] || 'Am PC oder Mac als eigenes Fenster'}</small></span>${LL.icon('weiter')}</a><button class="kn-icon klein" data-app-weg aria-label="Hinweis ausblenden">${LL.icon('zu')}</button></div>`;
      else if (eigenes && LL.werkstatt) hinweis = LL.werkstatt.hinweisKarte('start');

      /* 3. Weiterlernen: nächste Arbeiten, dann zuletzt geübte Sets */
      const kommend = LL.ex.liste().filter(x => x.datum && LL.ex.tage(x) >= 0).sort((a, b) => a.datum.localeCompare(b.datum)).slice(0, 2);
      const sets = LL.d.sets.slice().sort((a, b) => LL.setZuletzt(b) - LL.setZuletzt(a)).slice(0, 3 - kommend.length);
      const weiter = [...kommend.map(x => { const r = LL.ex.stand(x); return `<a class="set-zeile" href="#/pruefung/${x.id}"><span><b translate="no">${esc(x.titel)}</b><small class="leise">ExamLab · ${LL.ex.datumText(x)} · ${LL.ex.tageText(x)}</small></span>${LL.ex.balken(r)}</a>`; }),
        ...sets.map(s => { const f = LL.fortschrittBalken(s); return `<a class="set-zeile" href="#/set/${s.id}"><span><b translate="no">${esc(s.titel)}</b><small class="leise">VocabLab · ${mehrzahl(s.karten.length, 'Karte', 'Karten')} · ${f.sitzt} sitzen</small></span>${f.html}</a>`; })];

      el.innerHTML = `
        <p class="wer leise">${wer}</p>
        ${eigenes ? LL.lampeKarte() + heute : wahl}
        ${hinweis}
        ${weiter.length ? `<section class="karte"><h2>Weiterlernen</h2>${weiter.join('')}</section>` : ''}
        ${eigenes ? `<section class="karte">
          <h2>${LL.t('Deine Woche', 'Letzte 7 Tage')}</h2>
          <div class="woche" role="img" aria-label="Geübte Aufgaben in den letzten 7 Tagen: ${woche.map(w => `${w.tag} ${w.n}`).join(', ')}">
            ${woche.map(w => `<div class="tag ${w.heute ? 'heute' : ''}"><div class="saeule"><span style="height:${w.n / max * 100}%"></span></div><small>${w.n || ''}</small><small>${w.tag}</small></div>`).join('')}
          </div>
          <p class="leise klein">${summeWoche ? LL.t(`Diese Woche hast du ${summeWoche} Aufgaben geübt.`, `${summeWoche} Aufgaben in 7 Tagen.`) : LL.t('Hier siehst du bald, wie viel du geübt hast.', 'Noch keine Übungsdaten.')}</p>
        </section>` : ''}`;
      const weg = el.querySelector('[data-app-weg]');
      if (weg) weg.onclick = () => { p.appHinweisWeg = true; LL.merke('profil'); weg.parentElement.remove(); };
      const bsp = el.querySelector('[data-beispiele]');
      if (bsp) bsp.onclick = () => { if (!LL.d.sets.some(s => s.beispiel)) LL.d.sets.push(LL.beispielSet(p.modus)); LL.merke('sets'); if (!LL.ex.liste().some(x => x.beispiel)) LL.ex.beispiel(); LL.meldung(LL.t('Zwei Beispiele sind da: ein Vokabelset und eine Arbeit. Du kannst sie jederzeit löschen.', 'Zwei Beispiele sind da: ein Vokabelset und eine Prüfung. Du kannst sie jederzeit löschen.'), 'gut', {dauer: 5000}); LL.zeigen(); };
    }
  });
}
