/* OpenLab – Vokabeln mit der Hand: Übersetzung sehen oder Wort hören, von Hand schreiben, Lösung aufdecken,
   vergleichen und selbst bewerten. Dazu Nachspuren und Schreiben aus dem Gedächtnis.
   Die App erkennt keine Handschrift. Man vergleicht selbst. */
'use strict';
{
  const LL = window.LL, {esc, misch, mehrzahl} = LL.u;
  const ARTEN = [
    ['sehen', 'Übersetzung sehen', 'auge', 'Du siehst die Bedeutung und schreibst das Wort.'],
    ['hoeren', 'Wort hören', 'hoeren', 'Du hörst das Wort und schreibst es auf.'],
    ['nachspuren', 'Nachspuren', 'stift', 'Das Wort steht hell da. Fahre es nach und schreib es dann selbst.'],
    ['gedaechtnis', 'Aus dem Gedächtnis', 'uhr', 'Du siehst das Wort kurz. Dann verschwindet es und du schreibst es auf.'],
    ['papier', 'Auf Papier', 'datei', 'Ohne Tablet: Schreib auf ein Blatt und vergleiche dann.']
  ];
  LL.seite('hand/', {
    vollbild: true, titel: 'Mit der Hand', zurueck: a => 'set/' + a[0], hilfe: 'hand',
    zeige: (el, [id]) => {
      const s = LL.setVon(id); if (!s) { LL.gehe('vokabeln'); return; }
      const karten = s.karten.filter(k => k.a && k.b).map(k => ({set: s, karte: k, key: `v:${s.id}:${k.id}`}));
      const hoerbar = LL.kannHoeren(s.sprache); const de = LL.istFach(s);
      let flaeche = null;
      el.innerHTML = `<section class="karte start-karte">${LL.szene('stift')}<h2>${LL.t('Wie willst du schreiben?', 'Modus wählen')}</h2>
        <div class="wege">${ARTEN.filter(a => a[0] !== 'hoeren' || hoerbar).map(([k, t, i, b]) => `<button class="weg" data-art="${k}">${LL.icon(i)}<b>${t}</b><span>${b}</span></button>`).join('')}</div>
        ${hoerbar ? '' : '<p class="leise klein">„Wort hören“ fehlt, weil dein Gerät für diese Sprache keine Vorlese-Stimme hat.</p>'}</section>${LL.tipp('hand')}`;
      el.addEventListener('click', e => { const b = e.target.closest('[data-art]'); if (b) runde(b.dataset.art); });

      const runde = art => {
        const dran = karten.filter(x => LL.wh.faellig(x.key) || LL.wh.neu(x.key)); const liste = misch(dran.length >= 4 ? dran : karten).slice(0, 8);
        let i = 0; const erg = [];
        const zeige = () => {
          if (flaeche) { flaeche.weg(); flaeche = null; }
          if (i >= liste.length) return ende();
          const x = liste[i]; const ziel = de ? x.karte.a : x.karte.a; const frage = x.karte.b;
          el.innerHTML = `<div class="ueb-fortschritt"><span style="width:${i / liste.length * 100}%"></span></div><p class="leise klein mitte">${i + 1} von ${liste.length}</p>
            <div class="frage hand-frage">${art === 'hoeren' ? `<div class="kn-reihe mitte"><button class="kn haupt" data-h>${LL.icon('hoeren')} Anhören</button><button class="kn" data-langsam>Langsam</button></div>`
              : art === 'gedaechtnis' ? `<p class="frage-text" data-merk ${LL.la(LL.sprA(s))}>${esc(ziel)}</p><p class="leise klein" data-merk-info>Merk dir das Wort …</p>`
              : `<small class="leise">${esc(LL.seitenNamen(s)[1])}</small><p class="frage-text ${frage.length > 60 ? 'lang' : ''}">${esc(frage)}</p>`}</div>
            ${art === 'papier' ? `<div class="papier-hinweis">${LL.icon('datei')}<p>Schreib das Wort auf dein Blatt. Dann deck die Lösung auf.</p></div>` : '<div data-flaeche></div>'}
            <div class="loesung" hidden><small class="leise">Lösung</small><p class="loesung-text" ${LL.la(LL.sprA(s))}>${esc(ziel)}</p>${x.karte.satz ? `<small class="leise">${esc(x.karte.satz)}</small>` : ''}</div>
            <div class="kn-reihe mitte" data-aufdecken-reihe><button class="kn haupt gross" data-aufdecken>${LL.icon('auge')} Lösung aufdecken</button></div>
            <div class="bewerten" hidden><p class="leise mitte">${LL.t('Vergleiche genau. Wie lief es?', 'Selbst bewerten')}</p><div class="kn-reihe drei"><button class="kn schlecht-kn" data-e="falsch">Noch nicht</button><button class="kn mittel-kn" data-e="fast">Fast</button><button class="kn gut-kn" data-e="richtig">Richtig</button></div></div>`;
          const fb = el.querySelector('[data-flaeche]');
          if (fb) flaeche = LL.schreibflaeche(fb, {hoehe: Math.min(320, Math.max(200, window.innerHeight * .32)), vorlage: art === 'nachspuren' ? ziel : ''});
          const sp = l => LL.sprich(x.karte.a, s.sprache, l);
          if (art === 'hoeren') { setTimeout(() => sp(), 250); el.querySelector('[data-h]').onclick = () => sp(); el.querySelector('[data-langsam]').onclick = () => sp(true); }
          if (art === 'gedaechtnis') { const zeit = Math.min(6000, 2500 + ziel.length * 120); setTimeout(() => { const m = el.querySelector('[data-merk]'); if (m) { m.textContent = '• • •'; m.classList.add('verdeckt'); el.querySelector('[data-merk-info]').textContent = 'Jetzt schreib es auf.'; } }, zeit); }
          if (art === 'nachspuren') el.querySelector('[data-aufdecken]').innerHTML = `${LL.icon('haken')} Fertig nachgespurt`;
          el.querySelector('[data-aufdecken]').onclick = () => {
            if (art === 'nachspuren' && flaeche && !el.querySelector('[data-zweit]')) {
              /* Zweiter Schritt: Vorlage weg, selbst schreiben */
              flaeche.leeren(); flaeche.vorlage(''); const b = el.querySelector('[data-aufdecken]'); b.dataset.zweit = 1; b.setAttribute('data-zweit', '1');
              b.innerHTML = `${LL.icon('auge')} Lösung aufdecken`; LL.meldung('Jetzt schreib das Wort ohne Vorlage.'); return;
            }
            el.querySelector('.loesung').hidden = false; el.querySelector('[data-aufdecken-reihe]').hidden = true; el.querySelector('.bewerten').hidden = false;
            if (hoerbar && !de) sp(); el.querySelector('[data-e="richtig"]').focus();
          };
          el.querySelector('.bewerten').onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; LL.wh.werte(x.key, b.dataset.e, {setId: s.id, kartenId: x.karte.id, antwort: '(von Hand)'}); erg.push(b.dataset.e); i++; zeige(); };
        };
        const ende = () => {
          const r = erg.filter(e => e === 'richtig').length;
          el.innerHTML = `<section class="karte ende mitte"><h2>${LL.t('Geschafft!', 'Runde beendet')}</h2><p class="gross-zahl">${r} von ${erg.length} richtig</p><p class="leise">Selbst bewertet. ${mehrzahl(erg.filter(e => e === 'falsch').length, 'Wort kommt', 'Wörter kommen')} ins Fehlerheft.</p>
            <div class="kn-spalte"><button class="kn haupt gross" data-nochmal>Noch eine Runde</button><a class="kn" href="#/set/${s.id}">Fertig</a></div></section>`;
          el.querySelector('[data-nochmal]').onclick = () => runde(art);
        };
        zeige();
      };
      return {weg: () => { if (flaeche) flaeche.weg(); }};
    }
  });
}
