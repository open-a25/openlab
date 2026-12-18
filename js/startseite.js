/* OpenLab – Startseite: „Heute dran“ mit geschätzter Zeit, sichtbarer Fortschritt der Woche (echte Zahlen),
   schneller Zugang zu den Sets. Kein Druck, keine Serien, die abreißen können. */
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

  LL.fortschrittBalken = set => {
    const n = set.karten.length || 1; let s = 0, l = 0;
    set.karten.forEach(k => { const st = LL.wh.status(`v:${set.id}:${k.id}`); if (st === 'sitzt') s++; else if (st === 'lernen') l++; });
    return {sitzt: s, lernen: l, neu: set.karten.length - s - l, html: `<div class="balken3" role="img" aria-label="${s} sitzen, ${l} im Lernen, ${set.karten.length - s - l} neu"><span class="b-sitzt" style="width:${s / n * 100}%"></span><span class="b-lernen" style="width:${l / n * 100}%"></span></div>`};
  };

  LL.seite('start', {
    titel: 'Start', hilfe: 'start',
    zeige: el => {
      const p = LL.d.profil; const h = LL.heute(); const woche = LL.wh.woche(); const max = Math.max(5, ...woche.map(w => w.n));
      const summeWoche = woche.reduce((s, w) => s + w.n, 0);
      const wer = LL.schule() ? (p.klasse ? `Klasse ${esc(p.klasse)}` : 'Schule') + (p.faecher && p.faecher.length ? ' · ' + p.faecher.map(esc).join(', ') : '') : (esc(p.studiengang) || 'Studium') + (p.module && p.module.length ? ' · ' + p.module.map(esc).join(', ') : '');
      const eh = LL.ex.heute(); const vd = h.faellig.length, ed = eh.faellig.length; const dran = vd + ed; const fehlerN = h.fehler.length + eh.fehler.length;
      const neuSet = LL.d.sets.find(s => s.karten.some(k => LL.wh.neu(`v:${s.id}:${k.id}`)));
      const kommend = LL.ex.liste().filter(x => { const t = LL.ex.tage(x); return t == null || t >= 0; }).sort((a, b) => (a.datum || '9999').localeCompare(b.datum || '9999')).slice(0, 3);
      const zahl = !ed ? mehrzahl(vd, LL.t('Wort', 'Karte'), LL.t('Wörter', 'Karten')) : mehrzahl(dran, 'Aufgabe', 'Aufgaben');
      el.innerHTML = `
        <p class="wer leise">${wer}</p>
        <section class="karte heute ${dran ? '' : 'geschafft'}">
          <h2>${LL.t('Heute dran', 'Heute fällig')}</h2>
          ${dran ? `<p class="gross-zahl">${zahl}</p>${vd && ed ? `<p class="klein">${mehrzahl(vd, LL.t('Vokabel', 'Karte'), LL.t('Vokabeln', 'Karten'))} · ${ed} aus ${LL.t('Arbeiten', 'Prüfungen')}</p>` : ''}<p class="leise">${LL.icon('uhr')} ${LL.wh.zeit(1, vd * 10 + ed * 30)}</p>
            ${vd ? `<a class="kn haupt gross breit" href="#/ueben/heute/mix">${ed ? LL.t('Vokabeln üben', 'Karten wiederholen') : LL.t('Jetzt üben', 'Wiederholen')}</a>` : ''}
            ${ed ? `<a class="kn ${vd ? '' : 'haupt'} gross breit" href="#/pueben/heute/mix">${vd ? LL.t('Für Arbeiten üben', 'Prüfungsaufgaben') : LL.t('Jetzt üben', 'Wiederholen')}</a>` : ''}`
          : `<p>${LL.d.sets.length || LL.ex.liste().length ? LL.t('Für heute ist nichts mehr fällig. Super!', 'Keine fälligen Aufgaben.') : LL.t('Noch nichts zum Üben da. Leg Vokabeln oder eine Arbeit an.', 'Noch keine Karten oder Prüfungen vorhanden.')}</p>
            ${neuSet ? `<a class="kn haupt gross breit" href="#/ueben/${neuSet.id}/mix">${LL.t('Neue Wörter lernen', 'Neue Karten lernen')}</a><p class="leise klein">aus „${esc(neuSet.titel)}“</p>` : `<a class="kn haupt gross breit" href="#/neu">${LL.icon('plus')} ${LL.t('Neues Set anlegen', 'Neues Set')}</a>`}`}
          ${fehlerN ? `<a class="zeile-link" href="#/fehlerheft">${LL.icon('heft')}<span>Fehlerheft: ${mehrzahl(fehlerN, 'Eintrag', 'Einträge')}</span>${LL.icon('weiter')}</a>` : ''}
        </section>
        <section class="karte">
          <div class="karte-kopf"><h2>${LL.t('Deine Arbeiten', 'Prüfungen')}</h2><a class="kn-text" href="#/pruefungen">Alle</a></div>
          ${kommend.map(x => { const r = LL.ex.stand(x); return `<a class="set-zeile" href="#/pruefung/${x.id}"><span><b>${esc(x.titel)}</b><small class="leise">${x.datum ? `${LL.ex.datumText(x)} · ${LL.ex.tageText(x)}` : 'ohne Datum'}${r.n ? ` · ${r.sitzt} von ${r.n} sitzen` : ''}</small></span>${LL.ex.balken(r)}</a>`; }).join('') || `<p class="leise">${LL.t('Bald eine Arbeit? Leg sie hier an und bereite dich vor.', 'Keine anstehenden Prüfungen.')}</p>`}
          <div class="kn-reihe"><a class="kn" href="#/pruefung-neu">${LL.icon('plus')} ${LL.t('Neue Arbeit', 'Neue Prüfung')}</a></div>
        </section>
        ${!LL.apk && LL.istInstalliert && !LL.istInstalliert() && !p.appHinweisWeg ? `<div class="hinweis-zeile"><a class="sich-link" href="#/installieren">${LL.icon('start')}<span><b>OpenLab als App</b><small>${({apple: 'Safari: Teilen → Zum Home-Bildschirm', android: 'Chrome: Menü ⋮ → App installieren, oder als APK'})[LL.geraet()] || 'Am PC oder Mac als eigenes Fenster'}</small></span>${LL.icon('weiter')}</a><button class="kn-icon klein" data-app-weg aria-label="Hinweis ausblenden">${LL.icon('zu')}</button></div>` : ''}
        ${LL.sicherungFaellig && LL.sicherungFaellig() ? `<a class="sich-link offen" href="#/sicherung">${LL.icon('schloss')}<span><b>Zeit für eine Sicherung</b><small>${esc(LL.sicherungStatus())} · dauert 10 Sekunden</small></span>${LL.icon('weiter')}</a>` : ''}
        <section class="karte">
          <h2>${LL.t('Deine Woche', 'Letzte 7 Tage')}</h2>
          <div class="woche" role="img" aria-label="Geübte Aufgaben in den letzten 7 Tagen: ${woche.map(w => `${w.tag} ${w.n}`).join(', ')}">
            ${woche.map(w => `<div class="tag ${w.heute ? 'heute' : ''}"><div class="saeule"><span style="height:${w.n / max * 100}%"></span></div><small>${w.n || ''}</small><small>${w.tag}</small></div>`).join('')}
          </div>
          <p class="leise klein">${summeWoche ? LL.t(`Diese Woche hast du ${summeWoche} Aufgaben geübt.`, `${summeWoche} Aufgaben in 7 Tagen.`) : LL.t('Hier siehst du bald, wie viel du geübt hast.', 'Noch keine Übungsdaten.')}</p>
        </section>
        <section class="karte">
          <div class="karte-kopf"><h2>${LL.t('Deine Vokabeln', 'Sets')}</h2><a class="kn-text" href="#/vokabeln">Alle</a></div>
          ${LL.d.sets.slice(-3).reverse().map(s => { const f = LL.fortschrittBalken(s); return `<a class="set-zeile" href="#/set/${s.id}"><span><b>${esc(s.titel)}</b><small class="leise">${mehrzahl(s.karten.length, 'Karte', 'Karten')} · ${f.sitzt} sitzen</small></span>${f.html}</a>`; }).join('') || `<p class="leise">Noch keine Sets.</p>`}
          <div class="kn-reihe"><a class="kn" href="#/neu">${LL.icon('plus')} Neues Set</a><a class="kn" href="#/material">${LL.icon('material')} Material</a></div>
        </section>
`;
      const weg = el.querySelector('[data-app-weg]');
      if (weg) weg.onclick = () => { p.appHinweisWeg = true; LL.merke('profil'); weg.parentElement.remove(); };
    }
  });
}
