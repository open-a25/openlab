/* OpenLab – Anleitungen mit Bildern: Lerncode, Klausurgenerator, KI über API.
   Jede Anleitung hat einfache Schritte, Bilder (SVG, keine echten Logos) und ein Beispiel zum Ausprobieren.
   Dazu die Erklärhilfen (höchstens drei Schritte) für die neuen Seiten. */
'use strict';
{
  const LL = window.LL, {esc} = LL.u;

  /* ---------- Bilder ---------- */
  const B = {
    app: (t = 'OpenLab') => `<g><rect x="6" y="14" width="56" height="92" rx="9" class="f-flaeche s-linie" stroke-width="2"/><rect x="14" y="26" width="40" height="8" rx="2" class="f-haupt"/><rect x="14" y="40" width="40" height="5" rx="2" class="f-hell"/><rect x="14" y="50" width="30" height="5" rx="2" class="f-hell"/><text x="34" y="96" text-anchor="middle" class="t-klein">${t}</text></g>`,
    ki: (x, t = 'KI') => `<g transform="translate(${x} 0)"><rect x="6" y="24" width="64" height="64" rx="16" class="f-akzent"/><circle cx="28" cy="50" r="5" class="f-dunkel"/><circle cx="48" cy="50" r="5" class="f-dunkel"/><path d="M26 66q12 9 24 0" class="s-dunkel" stroke-width="4" fill="none" stroke-linecap="round"/><text x="38" y="104" text-anchor="middle" class="t-klein">${t}</text></g>`,
    pfeil: (x, y, t = '', zur = false) => `<g transform="translate(${x} ${y})"><path d="${zur ? 'M70 6H8m10-8l-10 8 10 8' : 'M0 6h62m-10-8l10 8-10 8'}" class="s-haupt" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="35" y="-6" text-anchor="middle" class="t-klein">${t}</text></g>`,
    zettel: (x, y, t) => `<g transform="translate(${x} ${y})"><rect width="44" height="54" rx="5" class="f-flaeche s-linie" stroke-width="2"/><path d="M8 14h28M8 22h28M8 30h20" class="s-linie" stroke-width="2.5"/><text x="22" y="48" text-anchor="middle" class="t-klein">${t}</text></g>`,
    schluessel: (x, y) => `<g transform="translate(${x} ${y})"><circle cx="12" cy="12" r="10" class="f-akzent s-dunkel" stroke-width="2"/><circle cx="12" cy="12" r="3.5" class="f-flaeche"/><path d="M22 12h26M40 12v8M46 12v6" class="s-dunkel" stroke-width="4" stroke-linecap="round"/></g>`
  };
  const bild = (inhalt, h = 120) => `<svg class="anl-bild" viewBox="0 0 320 ${h}" role="img">${inhalt}</svg>`;

  const ANL = {
    lerncode: {titel: 'Lerncode: Lernstoff mit jeder KI', kurz: 'Aus deinen Dateien Karten und Aufgaben machen – mit ChatGPT, Claude, Gemini oder einer anderen KI-App.', schritte: [
      {b: bild(`${B.app()}${B.pfeil(78, 50, 'Prompt')}${B.ki(150, 'deine KI')}${B.zettel(250, 30, 'Datei')}`), t: 'Auftrag anlegen', x: () => `Unter <b>Mehr → Lerncode → Neuer Auftrag</b> wählst du, was entstehen soll, und welche Dateien dazugehören. Die App schreibt daraus einen <b>Prompt</b> – einen genauen Auftrag für die KI.`},
      {b: bild(`${B.ki(10, 'deine KI')}${B.pfeil(100, 50, 'Lerncode')}${B.zettel(190, 30, 'Code')}<text x="270" y="64" class="t-gross">✓</text>`), t: 'In der KI-App', x: () => `Kopier den Prompt, öffne deine KI-App und füg ihn ein. Hänge die Dateien an (oder nimm die Variante „Text aus der App“). Die KI antwortet mit einem Block, der mit <code>LERNCODE 1</code> anfängt und mit <code>ENDE</code> aufhört.`},
      {b: bild(`${B.zettel(16, 30, 'Code')}${B.pfeil(80, 50, 'einfügen')}${B.app('Vorschau')}`.replace('<g><rect x="6"', '<g transform="translate(170 0)"><rect x="6"'), 120), t: 'Einfügen und prüfen', x: () => `Kopier die ganze Antwort und tipp auf <b>Antwort einfügen</b>. Du siehst alles in einer Vorschau, kannst Einträge ändern oder abwählen und speicherst dann. ${LL.t('Die KI kann sich irren – vergleich mit deinem Heft oder Buch.', 'KI-Inhalte mit dem Material abgleichen.')}`},
      {b: '', t: 'Wenn die Antwort abbricht', x: () => `Lange Antworten hören manchmal mitten drin auf. Die App rettet alles Vollständige und gibt dir einen <b>Weiter-Prompt</b>. Den schickst du im selben Chat ab. Bei vielen Dateien geht die App Datei für Datei vor („4 von 12 fertig“) und entfernt am Ende doppelte Einträge.`}
    ], probier: () => ({text: 'Ein fertiger Beispiel-Lerncode ist schon eingebaut. Du kannst ihn ansehen, ändern und speichern – ganz ohne KI.', link: '#/lerncode-einfuegen/beispiel', knopf: 'Beispiel ausprobieren'}),
    ehrlich: 'Getestet mit drei Claude-Modellen (verschiedene Größen) über den Prompt: alle Antworten waren vollständig lesbar. Mit ChatGPT, Gemini, DeepSeek und anderen wurde es noch nicht getestet. Kleinere KIs halten das Format manchmal weniger genau ein – dann zeigt die Vorschau, was nicht verstanden wurde.'},

    klausur: {titel: () => LL.t('Übungsarbeit erstellen', 'Klausurgenerator'), kurz: () => LL.t('Eine neue Übungsarbeit im Stil deiner echten Arbeit – zum Üben, keine Vorhersage.', 'Neue Übungsklausuren im Stil deiner Altklausuren – zum Üben, keine Vorhersage.'), schritte: [
      {b: bild(`${B.zettel(16, 26, 'Alt')}${B.zettel(66, 34, 'Alt')}${B.pfeil(130, 50, 'Profil')}<g transform="translate(220 22)"><rect width="84" height="70" rx="8" class="f-flaeche s-linie" stroke-width="2"/><text x="42" y="24" text-anchor="middle" class="t-klein">90 Min.</text><text x="42" y="42" text-anchor="middle" class="t-klein">60 Punkte</text><text x="42" y="60" text-anchor="middle" class="t-klein">Rechnen 50 %</text></g>`), t: () => LL.t('1. So sieht die Arbeit aus', '1. Klausurprofil'), x: () => LL.t('Trag ein, wie lange die Arbeit dauert, wie viele Punkte es gibt und welche Aufgaben vorkommen.', 'Das Profil kommt aus Altklausuren (per Lerncode analysiert) oder du stellst es selbst ein: Zeit, Punkte, Aufgabentypen, Operatoren, Verhältnis Wissen zu Anwendung. Alles bleibt sichtbar und änderbar.')},
      {b: bild(`<g transform="translate(20 16)">${['Thema A', 'Thema B', 'Thema C'].map((t, i) => `<text x="0" y="${20 + i * 30}" class="t-klein links">${t}</text><rect x="80" y="${10 + i * 30}" width="${[150, 90, 30][i]}" height="12" rx="6" class="${i === 2 ? 'f-hell' : 'f-haupt'}"/>`).join('')}</g>`), t: '2. Themenplan', x: () => 'Bestimm für jedes Thema, wie wichtig es ist – oder ob es gar nicht drankommt. Nach dem Erstellen siehst du, welches Thema fehlt.'},
      {b: bild(`${B.app()}${B.pfeil(78, 50, 'Prompt')}${B.ki(150)}${B.pfeil(78, 80, 'Code', true)}<text x="255" y="58" class="t-gross">✓✓</text>`), t: '3. Erstellen und prüfen lassen', x: () => 'Die KI schreibt neue Aufgaben mit Musterlösung, Punkteschema, typischen Fehlern und Fundstelle. Dann prüft eine KI alles ein zweites Mal: Rechnungen, Punkte, Eindeutigkeit. Unsichere Aufgaben werden markiert.'},
      {b: '', t: '4. Schreiben und auswerten', x: () => `Schreib unter Zeit in der App (tippen, mit der Hand oder auf Papier) oder druck sie als PDF – die Lösungen getrennt. Danach hakst du im Punkteschema ab, was du hast. Es gibt <b>keine Note</b>. Was nicht ganz stimmte, kommt ins Fehlerheft.`}
    ], probier: () => { const p = LL.d.pruefungen.find(x => x.beispiel) || LL.d.pruefungen[0]; return p ? {text: `Öffne den Generator für „${p.titel}“ und stell das Profil ein.`, link: '#/klausur/' + p.id, knopf: 'Generator öffnen'} : {text: `Leg zuerst eine ${LL.t('Arbeit', 'Prüfung')} an.`, link: '#/pruefungen', knopf: LL.t('Zu den Arbeiten', 'Zu den Prüfungen')}; },
    ehrlich: 'Getestet mit zwei Claude-Modellen: Beide Übungsklausuren hatten genau die gewünschten Punkte, stimmige Punkteschemata und Fundstellen. Im Prüfdurchgang wurde ein absichtlich eingebauter Rechenfehler gefunden. Trotzdem gilt: Lösungen selbst nachrechnen.', hinweis: 'Übungsklausur, keine Vorhersage. Altklausuren nur verwenden, wenn du sie nutzen darfst.'},

    api: {titel: 'Was ist eine API?', kurz: 'Eine API ist eine Tür, durch die eine App direkt mit einer KI sprechen kann – ohne Chat-Fenster.', schritte: [
      {b: bild(`${B.app()}${B.pfeil(78, 40, 'Frage')}${B.pfeil(78, 74, 'Antwort', true)}${B.ki(160, 'KI-Anbieter')}`), t: 'Die Idee', x: () => 'Normalerweise tippst du in einer KI-App. Mit der API schickt OpenLab die Anfrage selbst an die KI und bekommt die Antwort zurück. Das spart Kopieren und Einfügen.'},
      {b: bild(`${B.schluessel(30, 50)}<text x="100" y="58" class="t-klein links">sk-…  wie ein Passwort</text><text x="100" y="80" class="t-klein links">nur auf deinem Gerät</text>`), t: 'Der Schlüssel', x: () => 'Dafür brauchst du einen <b>API-Schlüssel</b>: eine lange Zeichenkette vom Anbieter. Er ist wie ein Passwort und an ein Konto mit Zahlungsart gebunden. Jede Anfrage kostet ein bisschen Geld.'},
      {b: '', t: 'So bekommst du einen Schlüssel', x: () => `<ol class="anl-liste">${Object.values(LL.ki ? LL.ki.ANBIETER : {}).map(a => `<li><b>${esc(a.firma)} (${esc(a.name)}):</b> Konto anlegen, Zahlungsart oder Guthaben hinterlegen, dann unter „API keys“ einen Schlüssel erstellen. <a href="${a.schluesselSeite}" target="_blank" rel="noopener">Zur Schlüssel-Seite</a>${LL.schule() && !a.schule ? ' <i>(in der Schulversion gesperrt)</i>' : ''}</li>`).join('')}</ol><p class="leise klein">Die Seiten der Anbieter ändern sich öfter. Wenn etwas anders aussieht, such dort nach „API keys“.</p>`},
      {b: '', t: 'Sicher bleiben', x: () => `<ul class="anl-liste"><li>Gib den Schlüssel <b>niemandem</b>, schick ihn nicht per Chat und stell ihn nicht ins Internet.</li><li>Setz beim Anbieter ein <b>Ausgabenlimit</b> und in OpenLab ein eigenes Limit.</li><li>Schick <b>keine Namen und keine privaten Daten</b> an die KI.</li><li>Brauchst du ihn nicht mehr: in OpenLab löschen <b>und</b> beim Anbieter löschen.</li></ul>${LL.schule() ? `<p class="warn-box klein"><b>Für Schülerinnen und Schüler:</b> Die Anbieter erlauben die API erst ab 18 oder nur mit Zustimmung der Eltern. Richtet den Schlüssel deshalb zusammen mit einem Elternteil ein. Lernen ohne KI ist genauso gut – mit dem Lerncode geht alles auch ohne Schlüssel.</p>` : ''}`}
    ], probier: () => ({text: 'In den Einstellungen wählst du Anbieter und Modell, fügst den Schlüssel ein und testest die Verbindung. Die Kosten siehst du vor jeder größeren Anfrage.', link: '#/ki', knopf: 'KI einrichten'}),
    ehrlich: 'Getestet: Die Verbindung zu allen vier Anbietern wurde mit einem absichtlich falschen Schlüssel geprüft – die Fehlermeldung kommt richtig. Mit einem echten Schlüssel wurde noch keine Anfrage geschickt. Preise: Stand 18.12.2026.'}
  };
  const wert = x => typeof x === 'function' ? x() : x;

  LL.seite('anleitungen', {
    titel: 'Anleitungen', bereich: 'mehr', zurueck: 'mehr',
    zeige: el => {
      el.innerHTML = `${Object.entries(ANL).map(([id, a]) => `<a class="karte anl-kachel" href="#/anleitung/${id}"><h2>${esc(wert(a.titel))}</h2><p class="leise">${esc(wert(a.kurz))}</p></a>`).join('')}
        <p class="leise klein mitte">Jede Seite erklärt sich außerdem über das ${LL.icon('frage')} oben rechts.</p>`;
    }
  });
  LL.seite('anleitung/', {
    titel: a => ANL[a[0]] ? wert(ANL[a[0]].titel) : 'Anleitung', bereich: 'mehr', zurueck: 'anleitungen',
    zeige: (el, [id]) => {
      const a = ANL[id]; if (!a) { LL.gehe('anleitungen', true); return; } const pr = a.probier();
      el.innerHTML = `<p class="anl-kurz">${esc(wert(a.kurz))}</p>
        ${a.schritte.map((s, i) => `<section class="karte anl-schritt"><div class="anl-nr">${i + 1}</div><div><h2>${esc(wert(s.t))}</h2>${s.b}<div class="fliess">${s.x()}</div></div></section>`).join('')}
        ${a.hinweis ? `<p class="hinweis-klein">${LL.icon('gluehbirne')} ${esc(a.hinweis)}</p>` : ''}
        <section class="karte"><h2>Ausprobieren</h2><p>${esc(pr.text)}</p><a class="kn haupt gross" href="${pr.link}">${esc(pr.knopf)}</a></section>
        <details class="karte"><summary><b>Ehrlich gesagt: was getestet ist</b></summary><p class="klein">${esc(a.ehrlich)}</p></details>`;
    }
  });

  /* ---------- Erklärhilfen für die neuen Seiten ---------- */
  LL.hilfe.dazu({}, {
    klausur: () => ({titel: LL.t('Übungsarbeit', 'Klausurgenerator'), schritte: [
      ['ziel', LL.t('Stell ein, wie die echte Arbeit aussieht: Zeit, Punkte, Aufgaben.', 'Profil festlegen: aus Altklausuren oder selbst.')],
      ['liste', 'Wähl im Themenplan, was drankommt und wie wichtig es ist.'],
      ['kopieren', 'Lass eine KI die Übungsarbeit schreiben und ein zweites Mal prüfen. Es ist eine Übung, keine Vorhersage.']]}),
    klSchreiben: () => ({titel: 'Unter Zeit schreiben', schritte: [
      ['blitz', 'Oben läuft die Zeit. Ist sie um, wird automatisch abgegeben.'],
      ['stift', 'Antworte getippt, mit der Hand oder auf Papier. Alles wird laufend gespeichert.']]}),
    klAuswerten: () => ({titel: 'Selbst auswerten', schritte: [
      ['vorschau', 'Vergleich deine Antwort mit der Musterlösung und hak im Punkteschema ab, was du hast.'],
      ['heft', 'Es gibt keine Note. Was nicht ganz stimmte, landet im Fehlerheft.']]}),
    ki: () => ({titel: 'KI über API', schritte: [
      ['ohneKi', 'Das ist freiwillig. Ohne KI geht alles genauso – mit dem Lerncode sogar mit jeder KI-App.'],
      ['ziel', 'Schlüssel einfügen, Verbindung testen, Limit setzen. Der Schlüssel bleibt auf diesem Gerät.']]}),
    kiFragen: () => ({titel: 'Frag dein Material', schritte: [
      ['datei', 'Die KI antwortet nur aus deinem Material. Steht etwas nicht darin, sagt sie das.'],
      ['vorschau', 'KI kann sich irren. Vergleich wichtige Antworten mit dem Material.']]})
  });
}
