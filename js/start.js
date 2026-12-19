/* OpenLab – Erster Start: „Wofür lernst du?“, Klasse und Fächer oder Studiengang und Module,
   danach die kurze Einführung (überspringbar, später in den Einstellungen wieder aufrufbar). */
'use strict';
{
  const LL = window.LL, {esc, neueId, $} = LL.u;
  LL.FAECHER = ['Deutsch', 'Englisch', 'Französisch', 'Spanisch', 'Latein', 'Italienisch', 'Türkisch', 'Russisch', 'Niederländisch', 'Polnisch', 'Griechisch', 'Chinesisch', 'Arabisch', 'Herkunftssprache', 'Mathematik', 'Biologie', 'Chemie', 'Physik', 'Naturwissenschaften', 'Geschichte', 'Erdkunde', 'Politik', 'Gesellschaftslehre', 'Wirtschaft', 'Religion', 'Philosophie', 'Informatik', 'Technik', 'Kunst', 'Musik'];
  LL.KLASSEN = ['5', '6', '7', '8', '9', '10', '11', '12', '13'];

  /* Beispielsets: als Beispiel gekennzeichnet und löschbar */
  LL.beispielSet = modus => modus === 'studium' ? {
    id: neueId(), titel: 'Beispiel: Fachbegriffe Statistik', sprache: 'de', bereich: 'Statistik', beispiel: true, erstellt: Date.now(),
    karten: [['Arithmetisches Mittel', 'Summe aller Werte geteilt durch ihre Anzahl'], ['Median', 'Der mittlere Wert einer der Größe nach geordneten Datenreihe'], ['Modus', 'Der am häufigsten vorkommende Wert'], ['Spannweite', 'Differenz zwischen größtem und kleinstem Wert'], ['Varianz', 'Mittlere quadrierte Abweichung der Werte vom Mittelwert'], ['Standardabweichung', 'Quadratwurzel der Varianz; Maß für die Streuung um den Mittelwert'], ['Stichprobe', 'Auswahl von Elementen aus einer Grundgesamtheit'], ['Grundgesamtheit', 'Menge aller Elemente, über die eine Aussage getroffen werden soll'], ['Korrelation', 'Maß für den Zusammenhang zweier Merkmale; sagt allein nichts über Ursache und Wirkung'], ['Nullhypothese', 'Annahme, dass kein Effekt oder Unterschied besteht; sie wird im Test geprüft']].map(([a, b]) => ({id: neueId(), a, b, satz: ''}))
  } : {
    id: neueId(), titel: 'Beispiel: Englisch – Freizeit', sprache: 'en', bereich: 'Englisch', beispiel: true, erstellt: Date.now(),
    karten: [['to play football', 'Fußball spielen', 'We play football after school.'], ['to meet friends', 'Freunde treffen', 'I meet my friends at the weekend.'], ['the weekend', 'das Wochenende', ''], ['to go swimming', 'schwimmen gehen', ''], ['the cinema', 'das Kino', 'Let’s go to the cinema tonight.'], ['to listen to music', 'Musik hören', ''], ['the club', 'der Verein', ''], ['to read', 'lesen', ''], ['the guitar', 'die Gitarre', 'My sister plays the guitar.'], ['to ride a bike', 'Fahrrad fahren', ''], ['boring', 'langweilig', ''], ['exciting', 'spannend', 'The film was really exciting.']].map(([a, b, satz]) => ({id: neueId(), a, b, satz}))
  };

  LL.einfuehrung = () => LL.schritte('Willkommen bei OpenLab', [
    LL.claude ? ['geraet', LL.t('Deine Lerndaten bleiben in diesem Browser. OpenLab selbst sieht nichts davon.', 'Lerndaten bleiben lokal in diesem Browser. Kein Tracking, keine Werbung.')] : ['geraet', LL.t('Alles, was du hier machst, bleibt auf deinem Gerät. Du brauchst kein Konto.', 'Alle Daten bleiben lokal auf dem Gerät. Kein Konto, kein Tracking, keine Werbung.')],
    ['eingeben', LL.t('Bring deine Vokabeln in die App: tippen, einfügen, aus einer Datei oder mit einem Foto.', 'Inhalte per Tastatur, Datei oder Foto einlesen: PDF, Word, PowerPoint, Excel.')],
    ['abstand', LL.t('Üben mit Abstand: Was du gut kannst, kommt seltener. Was schwer ist, kommt öfter.', 'Wiederholung in wachsenden Abständen, Fehlerheft und Probetest.')],
    ['lampe', LL.t('Mach jeden Tag eine Lektion (10 Aufgaben). Dann leuchtet deine Lernlampe heller. Ein Tag Pause ist erlaubt.', 'Lernlampe: jeden Tag eine Lektion (10 Aufgaben), dann leuchtet sie heller. Ein Tag Pause ist erlaubt.')],
    ['ohneKi', LL.t('Du brauchst keine KI. Alles Wichtige geht auch ohne. Nutzt du KI, zahlst du den KI-Anbieter – OpenLab bleibt kostenlos.', 'KI ist optional. Alle Kernfunktionen laufen ohne. KI-Kosten zahlst du direkt beim Anbieter, nie an OpenLab.')],
    LL.claude ? ['claude', LL.t('Du nutzt OpenLab in Claude: Die KI-Knöpfe laufen über dein Claude-Konto, ohne Schlüssel. Deine Lerndaten bleiben in diesem Browser.', 'Claude-Version: Alle KI-Funktionen laufen über dein Claude-Konto, ohne API-Schlüssel. Lerndaten bleiben lokal im Browser.')]
      : ['claude', LL.t('Du hast ein Claude-Konto? Öffne OpenLab in Claude. Dann laufen die KI-Knöpfe über dein Konto, ohne Schlüssel. Den Knopf findest du unter Mehr → KI. Ab 18.', 'Mit Claude-Konto: OpenLab in Claude öffnen, dann laufen alle KI-Funktionen über dein Konto, ohne API-Schlüssel. Link unter Mehr → KI.')]
  ]);

  LL.seite('willkommen', {
    vollbild: true, ohneKopf: true,
    zeige: (el) => {
      const st = {schritt: 1, modus: null, klasse: '', faecher: [], studiengang: '', module: []};
      const zeichne = () => {
        document.body.classList.toggle('studium', st.modus === 'studium'); document.body.classList.toggle('schule', st.modus !== 'studium');
        if (st.schritt === 1) el.innerHTML = `<section class="willkommen">
          <div class="willkommen-logo">${LL.logo()}<span>OpenLab</span></div>
          ${LL.sprachChips()}
          <h1>Wofür lernst du?</h1>
          <p class="leise">Du kannst das später in den Einstellungen ändern. Nichts geht dabei verloren.</p>
          <div class="wahl-gross">
            <button class="wahl" data-modus="schule">${LL.icon('schule')}<b>Schule</b><span>Klasse und Fächer</span></button>
            <button class="wahl" data-modus="studium">${LL.icon('studium')}<b>Studium</b><span>Studiengang und Module</span></button>
          </div></section>`;
        else if (st.modus === 'schule') el.innerHTML = `<section class="willkommen">
          <h1>In welcher Klasse bist du?</h1>
          <div class="chips" role="group" aria-label="Klasse">${LL.KLASSEN.map(k => `<button class="chip" data-klasse="${k}" aria-pressed="${st.klasse === k}">${k}</button>`).join('')}</div>
          <h2>Welche Fächer willst du lernen?</h2><p class="leise">Tippe alle an, die du brauchst.</p>
          <div class="chips" role="group" aria-label="Fächer">${[...new Set([...LL.FAECHER, ...st.faecher])].map(f => `<button class="chip" data-fach="${esc(f)}" aria-pressed="${st.faecher.includes(f)}">${esc(f)}</button>`).join('')}</div>
          <form class="zeile-eingabe" data-eigen><label class="nur-sr" for="eigen">Eigenes Fach</label><input id="eigen" placeholder="Anderes Fach" maxlength="40"><button class="kn">Dazu</button></form>
          <div class="unten-kn"><button class="kn" data-zurueck>Zurück</button><button class="kn haupt gross" data-fertig ${st.klasse ? '' : 'disabled'}>Fertig</button></div>
          ${st.klasse ? '' : '<p class="leise klein mitte">Wähle zuerst deine Klasse.</p>'}</section>`;
        else el.innerHTML = `<section class="willkommen">
          <h1>Was studierst du?</h1>
          <label class="feld"><span>Studiengang</span><input data-studiengang value="${esc(st.studiengang)}" placeholder="z. B. Psychologie B.Sc." maxlength="80"></label>
          <h2>Module</h2><p class="leise">Trage die Module ein, für die du lernst. Du kannst später weitere hinzufügen.</p>
          <form class="zeile-eingabe" data-modul><label class="nur-sr" for="modul">Modul</label><input id="modul" placeholder="z. B. Statistik I" maxlength="60"><button class="kn">Dazu</button></form>
          <div class="chips">${st.module.map((m, i) => `<span class="chip an">${esc(m)}<button class="chip-weg" data-weg="${i}" aria-label="${esc(m)} entfernen">×</button></span>`).join('') || '<span class="leise klein">Noch keine Module.</span>'}</div>
          <div class="unten-kn"><button class="kn" data-zurueck>Zurück</button><button class="kn haupt gross" data-fertig>Fertig</button></div></section>`;
      };
      el.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.modus) { st.modus = b.dataset.modus; st.schritt = 2; zeichne(); return; }
        if (b.dataset.klasse) { st.klasse = b.dataset.klasse; zeichne(); return; }
        if (b.dataset.fach) { const f = b.dataset.fach; st.faecher = st.faecher.includes(f) ? st.faecher.filter(x => x !== f) : [...st.faecher, f]; b.setAttribute('aria-pressed', st.faecher.includes(f)); return; }
        if (b.dataset.weg) { st.module.splice(+b.dataset.weg, 1); zeichne(); return; }
        if (b.hasAttribute('data-zurueck')) { const sg = $('[data-studiengang]', el); if (sg) st.studiengang = sg.value; st.schritt = 1; zeichne(); return; }
        if (b.hasAttribute('data-fertig')) {
          const sg = $('[data-studiengang]', el); if (sg) st.studiengang = sg.value.trim();
          const mi = $('#modul', el); if (mi && mi.value.trim() && !st.module.includes(mi.value.trim())) st.module.push(mi.value.trim());
          LL.d.profil = {modus: st.modus, klasse: st.klasse, faecher: st.faecher, studiengang: st.studiengang, module: st.module, gesehen: {}, tipps: {}, darstellung: 'auto', spiele: true, erstellt: Date.now()};
          if (!LL.d.sets.some(s => s.beispiel)) LL.d.sets.push(LL.beispielSet(st.modus));
          LL.merke('profil', 'sets'); await LL.jetztSpeichern();
          let ziel = 'start'; try { ziel = sessionStorage.getItem('openlab-ziel') || 'start'; sessionStorage.removeItem('openlab-ziel'); } catch (x) { /* egal */ }
          LL.gehe('start', true); await LL.einfuehrung(); if (ziel !== 'start') LL.gehe(ziel);
        }
      });
      el.addEventListener('submit', e => {
        e.preventDefault(); const f = e.target;
        if (f.hasAttribute('data-eigen')) { const v = $('#eigen', el).value.trim(); if (v && !st.faecher.includes(v)) st.faecher.push(v); zeichne(); $('#eigen', el).focus(); }
        if (f.hasAttribute('data-modul')) { const sg = $('[data-studiengang]', el); if (sg) st.studiengang = sg.value; const v = $('#modul', el).value.trim(); if (v && !st.module.includes(v)) st.module.push(v); zeichne(); $('#modul', el).focus(); }
      });
      zeichne();
    }
  });
}
