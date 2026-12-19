/* OpenLab – Erster Start: „Wofür lernst du?“, Klasse und Fächer oder Studiengang und Module,
   danach die kurze Einführung (überspringbar, später in den Einstellungen wieder aufrufbar). */
'use strict';
{
  const LL = window.LL, {esc, neueId, $} = LL.u;
  LL.FAECHER = ['Deutsch', 'Englisch', 'Französisch', 'Spanisch', 'Latein', 'Italienisch', 'Türkisch', 'Russisch', 'Niederländisch', 'Polnisch', 'Griechisch', 'Chinesisch', 'Arabisch', 'Herkunftssprache', 'Mathematik', 'Biologie', 'Chemie', 'Physik', 'Naturwissenschaften', 'Geschichte', 'Erdkunde', 'Politik', 'Gesellschaftslehre', 'Wirtschaft', 'Religion', 'Philosophie', 'Informatik', 'Technik', 'Kunst', 'Musik'];
  LL.KLASSEN = ['5', '6', '7', '8', '9', '10', '11', '12', '13'];

  /* Sprachen übt man im VocabLab, alle anderen Fächer im ExamLab */
  LL.SPRACHFAECHER = ['Englisch', 'Französisch', 'Spanisch', 'Latein', 'Italienisch', 'Türkisch', 'Russisch', 'Niederländisch', 'Polnisch', 'Griechisch', 'Chinesisch', 'Arabisch', 'Herkunftssprache'];
  LL.faecherWahl = gewaehlt => {
    const sort = a => a.slice().sort((x, y) => LL.tr(x).localeCompare(LL.tr(y), LL.loc()));
    const chip = f => `<button class="chip" data-fach="${esc(f)}" aria-pressed="${gewaehlt.includes(f)}">${esc(f)}</button>`;
    /* Wer OpenLab auf Englisch oder Französisch nutzt, lernt Deutsch als Fremdsprache */
    const spr = LL.sprache && LL.sprache !== 'de' ? [...LL.SPRACHFAECHER, 'Deutsch'] : LL.SPRACHFAECHER;
    const andere = [...LL.FAECHER.filter(f => !spr.includes(f)), ...gewaehlt.filter(f => !LL.FAECHER.includes(f))];
    return `<p class="feld-titel">Sprachen <small class="leise">· VocabLab</small></p><div class="chips" role="group" aria-label="Sprachen">${sort(spr).map(chip).join('')}</div>
      <p class="feld-titel">Andere Fächer <small class="leise">· ExamLab</small></p><div class="chips" role="group" aria-label="Andere Fächer">${sort(andere).map(chip).join('')}</div>`;
  };

  /* Beispielset: als Beispiel gekennzeichnet und löschbar, passend zur Sprache der App */
  /* i18n-aus: Lerninhalte, keine Oberfläche */
  const BSP = {
    de: {schule: ['Beispiel: Englisch – Freizeit', 'en', 'de', 'Englisch', [['to play football', 'Fußball spielen', 'We play football after school.'], ['to meet friends', 'Freunde treffen', 'I meet my friends at the weekend.'], ['the weekend', 'das Wochenende', ''], ['to go swimming', 'schwimmen gehen', ''], ['the cinema', 'das Kino', 'Let’s go to the cinema tonight.'], ['to listen to music', 'Musik hören', ''], ['the club', 'der Verein', ''], ['to read', 'lesen', ''], ['the guitar', 'die Gitarre', 'My sister plays the guitar.'], ['to ride a bike', 'Fahrrad fahren', ''], ['boring', 'langweilig', ''], ['exciting', 'spannend', 'The film was really exciting.']]],
      studium: ['Beispiel: Englisch – Wissenschaftssprache', 'en', 'de', 'Englisch', [['to analyse', 'analysieren', 'We analyse the data in chapter 3.'], ['evidence', 'Belege, Nachweis', 'There is little evidence for this claim.'], ['hypothesis', 'Hypothese', ''], ['to conclude', 'schlussfolgern', ''], ['significant', 'bedeutsam; signifikant', 'The difference was statistically significant.'], ['approach', 'Ansatz', ''], ['to assess', 'bewerten, beurteilen', ''], ['findings', 'Ergebnisse (einer Studie)', ''], ['to argue', 'argumentieren', ''], ['reliable', 'zuverlässig', '']]]},
    en: {schule: ['Example: French – Free time', 'fr', 'en', 'Französisch', [['jouer au foot', 'to play football', 'On joue au foot après l’école.'], ['retrouver des amis', 'to meet friends', 'Je retrouve mes amis le week-end.'], ['le week-end', 'the weekend', ''], ['aller à la piscine', 'to go swimming', ''], ['le cinéma', 'the cinema', 'On va au cinéma ce soir ?'], ['écouter de la musique', 'to listen to music', ''], ['le club', 'the club', ''], ['lire', 'to read', ''], ['la guitare', 'the guitar', 'Ma sœur joue de la guitare.'], ['faire du vélo', 'to ride a bike', ''], ['ennuyeux', 'boring', ''], ['passionnant', 'exciting', 'Le film était vraiment passionnant.']]],
      studium: ['Example: German – Academic words', 'de', 'en', 'Deutsch', [['analysieren', 'to analyse', 'Wir analysieren die Daten in Kapitel 3.'], ['der Beleg', 'evidence, proof', ''], ['die Hypothese', 'hypothesis', ''], ['schlussfolgern', 'to conclude', ''], ['bedeutsam', 'significant', ''], ['der Ansatz', 'approach', 'Dieser Ansatz ist neu.'], ['bewerten', 'to assess', ''], ['die Ergebnisse', 'findings, results', ''], ['argumentieren', 'to argue', ''], ['zuverlässig', 'reliable', '']]]},
    fr: {schule: ['Exemple : anglais – loisirs', 'en', 'fr', 'Englisch', [['to play football', 'jouer au foot', 'We play football after school.'], ['to meet friends', 'retrouver des amis', 'I meet my friends at the weekend.'], ['the weekend', 'le week-end', ''], ['to go swimming', 'aller à la piscine', ''], ['the cinema', 'le cinéma', 'Let’s go to the cinema tonight.'], ['to listen to music', 'écouter de la musique', ''], ['the club', 'le club', ''], ['to read', 'lire', ''], ['the guitar', 'la guitare', 'My sister plays the guitar.'], ['to ride a bike', 'faire du vélo', ''], ['boring', 'ennuyeux', ''], ['exciting', 'passionnant', 'The film was really exciting.']]],
      studium: ['Exemple : anglais universitaire', 'en', 'fr', 'Englisch', [['to analyse', 'analyser', 'We analyse the data in chapter 3.'], ['evidence', 'preuves, éléments', 'There is little evidence for this claim.'], ['hypothesis', 'hypothèse', ''], ['to conclude', 'conclure', ''], ['significant', 'significatif', ''], ['approach', 'approche', ''], ['to assess', 'évaluer', ''], ['findings', 'résultats (d’une étude)', ''], ['to argue', 'soutenir, argumenter', ''], ['reliable', 'fiable', '']]]}
  };
  /* i18n-an */
  LL.beispielSet = modus => { const [titel, sprache, sprache2, bereich, karten] = (BSP[LL.sprache] || BSP.de)[modus === 'studium' ? 'studium' : 'schule'];
    return {id: neueId(), titel, sprache, sprache2, bereich, beispiel: true, erstellt: Date.now(), karten: karten.map(([a, b, satz]) => ({id: neueId(), a, b, satz}))}; };

  /* Kurze Einführung: sechs Karten, ohne Fachwörter */
  LL.einfuehrung = () => LL.schritte('Willkommen bei OpenLab', [
    ['ziel', LL.t('Karteikarten, Quiz und Lernspiele für alles, was du lernen musst. Kostenlos und ohne Konto.', 'Karteikarten, Quiz und Übungen für dein Studium. Kostenlos und ohne Konto.'), 'Was ist OpenLab?'],
    ['karte', 'Für Sprachen: Vokabeln und Sätze für Englisch, Französisch und jede andere Sprache.', 'VocabLab: Sprachen'],
    ['pruefung', LL.t('Für alle anderen Fächer: Du sammelst Themen und Aufgaben und übst bis zur Arbeit.', 'Für alle anderen Fächer: Du sammelst Themen und Aufgaben und übst bis zur Prüfung.'), 'ExamLab: Fächer'],
    ['lampe', 'Auf der Startseite steht, was heute dran ist. Zehn Aufgaben am Tag lassen deine Lampe leuchten.', 'Jeden Tag ein bisschen'],
    ['claude', LL.claude ? 'Hier hilft dir Claude: Es analysiert dein Material wie eine Lehrkraft, macht neue Aufgaben und Erklärvideos mit natürlicher Stimme und bewertet jede freie Antwort mit Musterlösung.' : 'Mit Claude oder Gemini kann OpenLab noch mehr: gründliche Materialanalyse, neue Aufgaben, Erklärvideos und Bewertung deiner Antworten mit Musterlösung. Wie es geht: Mehr → Anleitungen.', 'Noch mehr mit KI'],
    ['geraet', LL.claude ? 'Deine Lerndaten bleiben in diesem Browser. Die KI läuft über dein Claude-Konto. Gib ihr keine Namen und keine privaten Daten.' : 'Alles bleibt auf deinem Gerät. Die KI ist freiwillig – OpenLab geht auch ganz ohne.', 'Deine Sachen gehören dir']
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
          <h2>Welche Fächer willst du lernen?</h2><p class="leise">Tippe alle an, die du brauchst. Sprachen übst du im VocabLab, alle anderen Fächer im ExamLab.</p>
          ${LL.faecherWahl(st.faecher)}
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
          LL.merke('profil'); await LL.jetztSpeichern();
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
