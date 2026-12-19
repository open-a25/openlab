/* OpenLab – Anleitungen mit Bildern: Lerncode, Klausurgenerator, Mit KI oder ohne.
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
    handy: (an, oben = '') => `<g transform="translate(110 4)"><rect width="100" height="112" rx="12" class="f-flaeche s-linie" stroke-width="2"/><rect x="10" y="12" width="80" height="10" rx="3" class="f-haupt"/><rect x="10" y="30" width="80" height="24" rx="5" class="f-hell"/><rect x="10" y="60" width="80" height="20" rx="5" class="f-hell"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${9 + i * 17}" y="92" width="14" height="12" rx="3" class="${i === an ? 'f-akzent' : 'f-hell'}"/>`).join('')}<text x="50" y="46" text-anchor="middle" class="t-klein">${oben}</text></g>`,
    schluessel: (x, y) => `<g transform="translate(${x} ${y})"><circle cx="12" cy="12" r="10" class="f-akzent s-dunkel" stroke-width="2"/><circle cx="12" cy="12" r="3.5" class="f-flaeche"/><path d="M22 12h26M40 12v8M46 12v6" class="s-dunkel" stroke-width="4" stroke-linecap="round"/></g>`
  };
  const bild = (inhalt, h = 120) => `<svg class="anl-bild" viewBox="0 0 320 ${h}" role="img">${inhalt}</svg>`;

  const ANL = {
    vocabStart: {gruppe: 'start', titel: 'Mein erstes Vokabelset', kurz: 'In drei Schritten zu deinen ersten Vokabeln.', schritte: [
      {b: bild(B.handy(1, 'Neues Set')), t: 'Set anlegen', x: () => 'Tippe unten auf <b>VocabLab</b> und dann auf <b>Neues Set</b>. Gib einen Namen ein, zum Beispiel „Englisch Unit 3“, und wähle die zwei Sprachen.'},
      {b: bild(`${B.zettel(40, 30, 'Liste')}${B.pfeil(100, 50, 'Foto')}${B.handy(1, 'Wörter')}`.replace('translate(110 4)', 'translate(190 4)')), t: 'Wörter eingeben', x: () => 'Tippe die Wörter ein, füge eine Liste ein oder mach ein <b>Foto</b> von der Vokabelliste im Buch. Die App zeigt dir, was sie erkannt hat. Prüf alles und tippe auf <b>Speichern</b>.'},
      {b: '', t: 'Üben', x: () => 'Öffne dein Set und tippe auf <b>Jetzt üben</b>. Die App mischt Karteikarten, Auswahl und Schreiben. Was du falsch hast, kommt ins <b>Fehlerheft</b> und bald wieder dran.'}
    ], probier: () => ({text: 'Leg jetzt dein erstes Set an.', link: '#/neu', knopf: 'Neues Set anlegen'})},

    examStart: {gruppe: 'start', titel: () => LL.t('Meine erste Arbeit', 'Meine erste Prüfung'), kurz: () => LL.t('So bereitest du dich im ExamLab auf eine Arbeit vor.', 'So bereitest du dich im ExamLab auf eine Prüfung vor.'), schritte: [
      {b: bild(B.handy(2, LL.t('Neue Arbeit', 'Neue Prüfung'))), t: () => LL.t('Arbeit anlegen', 'Prüfung anlegen'), x: () => LL.t('Tippe unten auf <b>ExamLab</b> und dann auf <b>Neue Arbeit</b>. Gib einen Namen ein und, wenn du willst, das Datum.', 'Tippe unten auf <b>ExamLab</b> und dann auf <b>Neue Prüfung</b>. Gib einen Namen ein und, wenn du willst, das Datum.')},
      {b: '', t: 'Themen und Aufgaben', x: () => 'Leg die Themen an, die drankommen. In jedem Thema machst du Karteikarten für Fachbegriffe und Aufgaben, zum Beispiel Auswahl oder Reihenfolge. Dein Material (Fotos, PDF) kannst du dazunehmen.'},
      {b: '', t: 'Üben und Lücken sehen', x: () => LL.t('Tippe auf <b>Üben</b>. Die <b>Lückenkarte</b> zeigt, welche Themen schon sitzen. Kurz vor dem Termin hilft eine <b>Probearbeit</b>.', 'Tippe auf <b>Üben</b>. Die <b>Lückenkarte</b> zeigt, welche Themen schon sitzen. Kurz vor dem Termin hilft eine <b>Probeprüfung</b>.')}
    ], probier: () => ({text: LL.t('Leg jetzt deine erste Arbeit an.', 'Leg jetzt deine erste Prüfung an.'), link: '#/pruefung-neu', knopf: LL.t('Neue Arbeit anlegen', 'Neue Prüfung anlegen')})},

    jedenTag: {gruppe: 'start', titel: 'Jeden Tag üben', kurz: 'Kurz und regelmäßig lernen – so bleibt am meisten hängen.', schritte: [
      {b: bild(B.handy(0, 'Heute dran')), t: 'Heute dran', x: () => 'Auf der <b>Startseite</b> steht, was du heute wiederholen solltest. Tippe auf <b>Jetzt üben</b>. Meist dauert das nur ein paar Minuten.'},
      {b: '', t: 'Die Lernlampe', x: () => 'Schaffst du zehn Aufgaben an einem Tag, leuchtet deine Lampe. Mit jedem Tag in Folge wird sie heller. Ein Tag Pause ist erlaubt.'},
      {b: '', t: 'Das Fehlerheft', x: () => 'Alles, was du falsch hattest, sammelt die App im <b>Fehlerheft</b>. Hast du es zweimal hintereinander richtig, ist es wieder draußen.'}
    ], probier: () => ({text: 'Schau nach, was heute dran ist.', link: '#/start', knopf: 'Zur Startseite'})},

    kiPlus: {gruppe: 'start', titel: 'Mit Claude oder Gemini', kurz: 'OpenLab geht ohne KI. Mit Claude oder Gemini machst du aus deinem Material schneller und besser Lernstoff.', schritte: [
      {b: bild(`${B.app()}${B.pfeil(78, 40, 'Material')}${B.ki(160, 'Claude / Gemini')}`), t: 'Warum mit KI?', x: () => `Du kannst OpenLab auch zusammen mit <b>Claude</b> oder <b>Gemini</b> benutzen. Dann liest die KI dein Material – Fotos, PDFs, Folien, Mitschriften – und macht daraus Lernstoff in <b>höherer Qualität</b>: genauere Erklärungen, bessere Aufgaben und eine gründliche Materialanalyse. Das spart dir viel Zeit.`},
      {b: bild(`${B.app()}${B.pfeil(78, 40, 'öffnen')}${B.ki(160, 'Claude-Konto')}`), t: 'Mit Claude: alles in der App', x: () => `In deinem Claude-Konto läuft OpenLab mit allen KI-Funktionen:<ul class="anl-liste"><li><b>Materialanalyse</b> wie bei einer Lehrkraft: Lernziele, nötiges Vorwissen, typische Denkfehler und was im Material fehlt.</li><li><b>Geprüfte Aufgaben</b> zu jedem Lernziel, mit Tipps und Erklärungen – auch neue Aufgaben, die über dein Material hinausgehen.</li><li><b>Erklärvideos</b> zu jedem Thema, mit natürlicher Claude-Stimme.</li><li><b>Bewertung</b> jeder freien Antwort Punkt für Punkt, mit Musterlösung und ohne Note – auch bei Handschrift.</li></ul>${LL.CLAUDE_LINK && !LL.claude ? `<a class="kn haupt" href="${LL.CLAUDE_LINK}" target="_blank" rel="noopener">${LL.icon('link')} In Claude öffnen</a>` : ''}`},
      {b: bild(`${B.app()}${B.pfeil(78, 40, 'Lerncode', true)}${B.ki(160, 'Google-Konto')}`), t: 'Mit Gemini: die OpenLab-Werkstatt', x: () => `In deinem Google-Konto macht die OpenLab-Werkstatt in Gemini aus Text oder Fotos Karteikarten, ein Quiz und eine Erklärung. Mit <b>Lerncode kopieren</b> und <b>Mehr → Lerncode → Lerncode einfügen</b> kommt alles in diese App. Die Werkstatt öffnet sich im Browser auf gemini.google.com.${LL.GEMINI_LINK && !LL.claude ? `<a class="kn" href="${LL.GEMINI_LINK}" target="_blank" rel="noopener">${LL.icon('link')} In Gemini öffnen</a>` : ''}<p class="anl-plus">${LL.icon('haken')} OpenLab kostet nichts. Die KI läuft über dein eigenes Konto. Gib der KI keine Namen und keine privaten Daten.</p>`}
    ], probier: () => ({text: 'Auf der KI-Seite findest du alle Wege: in Claude, in Gemini, mit dem Lerncode oder ganz ohne KI.', link: '#/ki', knopf: 'Zur KI-Seite'})},

    mitohne: {titel: 'Mit KI oder ohne?', kurz: 'OpenLab geht komplett ohne KI. Hier siehst du die Wege, was die KI dir abnimmt – und wer dabei Geld bekommt.', schritte: [
      {b: bild(`${B.app()}<g transform="translate(96 30)"><rect width="190" height="60" rx="12" class="f-flaeche s-linie" stroke-width="2"/><text x="95" y="27" text-anchor="middle" class="t-klein">Karten selbst schreiben</text><text x="95" y="46" text-anchor="middle" class="t-klein">0 € · alles bleibt hier</text></g>`), t: 'Weg 1: Ohne KI', x: () => `Du legst Vokabeln, Karten und Aufgaben selbst an – tippen, einfügen, aus einer Datei oder mit einem Foto. <b>Alles in OpenLab geht ohne KI</b>: üben, wiederholen, Fehlerheft, Spiele, Probearbeit. Es kostet nichts, und nichts verlässt dein Gerät.<p class="anl-plus">${LL.icon('haken')} Vorteil: Wer selbst formuliert, lernt schon dabei.</p>`},
      {b: bild(`${B.app()}${B.pfeil(78, 40, 'Prompt')}${B.pfeil(78, 74, 'Antwort', true)}${B.ki(160, 'deine KI-App')}`), t: 'Weg 2: Mit KI über den Lerncode', x: () => `OpenLab schreibt einen genauen Auftrag (Prompt). Du kopierst ihn in <b>deine eigene KI-App</b> – ChatGPT, Gemini, Claude oder eine andere – und fügst die Antwort wieder in OpenLab ein. Daraus werden Karten und Aufgaben.<p class="anl-plus">${LL.icon('haken')} Kostet in OpenLab nichts. Die KI-App hat ihre eigenen Regeln: meist eine Gratis-Stufe mit Grenzen oder ein Abo – direkt beim Anbieter, nicht bei OpenLab.</p>`},
      {b: bild(`${B.app()}${B.pfeil(78, 40, 'öffnen')}${B.ki(160, 'Claude-Konto')}`), t: 'Weg 3: OpenLab in Claude öffnen', x: () => `Du hast ein Claude-Konto? Dann öffne OpenLab direkt in Claude. Dort laufen alle KI-Knöpfe über <b>dein Claude-Konto</b> – ohne Schlüssel und ohne Kopieren. Das zählt zu deinem Claude-Plan, auch zum kostenlosen (dann mit wenigen Anfragen).<p class="anl-plus">${LL.icon('haken')} Kein Schlüssel, keine Kosten bei OpenLab. Die Claude-Version hat eigene Daten, getrennt von dieser App.</p>${LL.CLAUDE_LINK && !LL.claude ? `<a class="kn haupt" href="${LL.CLAUDE_LINK}" target="_blank" rel="noopener">${LL.icon('link')} In Claude öffnen</a>` : ''}`},
      {b: bild(`${B.app()}${B.pfeil(78, 40, 'Lerncode', true)}${B.ki(160, 'Google-Konto')}`), t: 'Weg 4: OpenLab-Werkstatt in Gemini', x: () => `Du hast ein Google-Konto? Die <b>OpenLab-Werkstatt</b> läuft in Gemini: Text einfügen oder Fotos dazunehmen, Gemini macht daraus Karteikarten, ein Quiz und eine Erklärung. Du kannst direkt dort üben und nachfragen. Mit <b>Lerncode kopieren</b> und <b>Mehr → Lerncode → Lerncode einfügen</b> kommt alles in diese App.<p class="anl-plus">${LL.icon('haken')} Keine Kosten bei OpenLab. Die KI läuft über dein Google-Konto. Die Werkstatt öffnet sich nur im Browser auf gemini.google.com, nicht in der Gemini-App.</p>${LL.GEMINI_LINK && !LL.claude ? `<a class="kn haupt" href="${LL.GEMINI_LINK}" target="_blank" rel="noopener">${LL.icon('link')} In Gemini öffnen</a>` : ''}`},
      {b: '', t: 'Was die KI dir abnimmt', x: () => `<ul class="anl-liste"><li><b>Zeit sparen:</b> aus langen Skripten, Folien oder Fotos werden in Minuten Karten, Fragen und Vokabeln.</li><li><b>${LL.t('Übungsarbeiten', 'Übungsklausuren')}</b> im Stil der echten – und ein zweiter Durchgang, der sie prüft.</li><li><b>Fragen an dein Material:</b> die Antwort kommt nur aus deinen Dateien.</li><li><b>Rückmeldung</b> zu offenen Antworten – ohne Note.</li><li><b>KI-Helfer:</b> Knopf unten rechts in VocabLab, ExamLab und Material. Material rein, fragen, Karten übernehmen. In Claude direkt, sonst per Kopieren.</li></ul><p class="warn-box klein">${LL.icon('gluehbirne')} <span><b>Grenzen:</b> KI kann sich irren – prüf Wichtiges im Material. Was du schickst, geht an den Anbieter: keine Namen, nichts Privates.</span></p>`},
      {b: bild(`<g transform="translate(20 22)"><rect width="120" height="76" rx="12" class="f-flaeche s-linie" stroke-width="2"/><text x="60" y="34" text-anchor="middle" class="t-klein">OpenLab</text><text x="60" y="56" text-anchor="middle" class="t-gross">0 €</text></g><g transform="translate(180 22)"><rect width="120" height="76" rx="12" class="f-akzent"/><text x="60" y="34" text-anchor="middle" class="t-klein f-dunkel">deine KI-App</text><text x="60" y="56" text-anchor="middle" class="t-klein f-dunkel">dein eigener Plan</text></g>`), t: 'Wer bekommt das Geld?', x: () => `<div class="anl-geld"><p><b>OpenLab ist und bleibt kostenlos.</b> Kein Abo, keine Käufe in der App, keine Werbung. OpenLab verdient nichts an der KI.</p><p>Öffnest du OpenLab in Claude, zählt es zu deinem Claude-Plan bei Anthropic, auch zum kostenlosen (dann mit wenigen Anfragen). Mit dem Lerncode nutzt du deine eigene KI-App mit ihren eigenen Regeln.</p><p>Einen API-Schlüssel brauchst du nicht.</p></div>`},
      {b: '', t: 'Die Wege im Vergleich', x: () => `<div class="anl-tabelle-rahmen"><table class="anl-tabelle"><thead><tr><th></th><th>Ohne KI</th><th>Lerncode</th><th>In Claude</th></tr></thead><tbody>
        <tr><th>Kosten</th><td>0 €</td><td>0 € in OpenLab; KI-App: gratis mit Grenzen oder Abo</td><td>0 € in OpenLab; zählt zu deinem Claude-Plan</td></tr>
        <tr><th>Aufwand</th><td>selbst schreiben</td><td>kopieren und einfügen</td><td>ein Tipp</td></tr>
        <tr><th>Was geht</th><td>alles Üben und Wiederholen</td><td>${LL.t('Karten, Aufgaben, Übungsarbeiten aus deinen Dateien', 'Karten, Aufgaben, Übungsklausuren aus deinen Dateien')}</td><td>dasselbe, dazu Fragen ans Material, Fotos lesen und Rückmeldung</td></tr>
        <tr><th>Deine Daten</th><td>bleiben auf dem Gerät</td><td>gehen in deine KI-App</td><td>Anfragen gehen an Claude, Lerndaten bleiben im Browser</td></tr></tbody></table></div>`}
    ], probier: () => ({text: 'Auf der KI-Seite siehst du alle Wege noch einmal: in Claude, in Gemini, mit dem Lerncode oder ganz ohne KI.', link: '#/ki', knopf: 'Zur KI-Seite'}),
    ehrlich: 'Der Lerncode wurde mit drei Claude-Modellen sowie mit ChatGPT und Gemini (bezahlte Versionen) getestet.'},

    lerncode: {titel: 'Lerncode: Lernstoff mit jeder KI', kurz: 'Aus deinen Dateien Karten und Aufgaben machen – mit ChatGPT, Claude, Gemini oder einer anderen KI-App.', schritte: [
      {b: bild(`${B.app()}${B.pfeil(78, 50, 'Prompt')}${B.ki(150, 'deine KI')}${B.zettel(250, 30, 'Datei')}`), t: 'Auftrag anlegen', x: () => `Unter <b>Mehr → Lerncode → Neuer Auftrag</b> wählst du, was entstehen soll, und welche Dateien dazugehören. Die App schreibt daraus einen <b>Prompt</b> – einen genauen Auftrag für die KI.`},
      {b: bild(`${B.ki(10, 'deine KI')}${B.pfeil(100, 50, 'Lerncode')}${B.zettel(190, 30, 'Code')}<text x="270" y="64" class="t-gross">✓</text>`), t: 'In der KI-App', x: () => `Tipp auf <b>Prompt kopieren</b>. Die App kopiert ihn und bietet dir an, <b>ChatGPT, Gemini oder Claude</b> zu öffnen – oder du nimmst eine andere KI-App. Füg den Prompt dort ein. Hänge die Dateien an (oder nimm die Variante „Text aus der App“). Die KI antwortet mit einem Block, der mit <code>LERNCODE 1</code> anfängt und mit <code>ENDE</code> aufhört.`},
      {b: bild(`${B.zettel(16, 30, 'Code')}${B.pfeil(80, 50, 'einfügen')}${B.app('Vorschau')}`.replace('<g><rect x="6"', '<g transform="translate(170 0)"><rect x="6"'), 120), t: 'Einfügen und prüfen', x: () => `Kopier die ganze Antwort und tipp auf <b>Antwort einfügen</b>. Du siehst alles in einer Vorschau, kannst Einträge ändern oder abwählen und speicherst dann. ${LL.t('Die KI kann sich irren – vergleich mit deinem Heft oder Buch.', 'KI-Inhalte mit dem Material abgleichen.')}`},
      {b: '', t: 'Wenn die Antwort abbricht', x: () => `Lange Antworten hören manchmal mitten drin auf. Die App rettet alles Vollständige und gibt dir einen <b>Weiter-Prompt</b>. Den schickst du im selben Chat ab. Bei vielen Dateien geht die App Datei für Datei vor („4 von 12 fertig“) und entfernt am Ende doppelte Einträge.`}
    ], probier: () => ({text: 'Ein fertiger Beispiel-Lerncode ist schon eingebaut. Du kannst ihn ansehen, ändern und speichern – ganz ohne KI.', link: '#/lerncode-einfuegen/beispiel', knopf: 'Beispiel ausprobieren'}),
    ehrlich: 'Getestet mit drei Claude-Modellen sowie im Dezember 2026 mit ChatGPT und Gemini (jeweils in der bezahlten Version, kurzer Biologie-Text, kopiert mit dem Kopieren-Knopf der KI): alle Antworten waren vollständig lesbar. Kostenlose Versionen, DeepSeek und andere KIs wurden noch nicht getestet. Kleinere KIs halten das Format manchmal weniger genau ein – dann zeigt die Vorschau, was nicht verstanden wurde.'},

    klausur: {titel: () => LL.t('Übungsarbeit erstellen', 'Klausurgenerator'), kurz: () => LL.t('Eine neue Übungsarbeit im Stil deiner echten Arbeit – zum Üben, keine Vorhersage.', 'Neue Übungsklausuren im Stil deiner Altklausuren – zum Üben, keine Vorhersage.'), schritte: [
      {b: bild(`${B.zettel(16, 26, 'Alt')}${B.zettel(66, 34, 'Alt')}${B.pfeil(130, 50, 'Profil')}<g transform="translate(220 22)"><rect width="84" height="70" rx="8" class="f-flaeche s-linie" stroke-width="2"/><text x="42" y="24" text-anchor="middle" class="t-klein">90 Min.</text><text x="42" y="42" text-anchor="middle" class="t-klein">60 Punkte</text><text x="42" y="60" text-anchor="middle" class="t-klein">Rechnen 50 %</text></g>`), t: () => LL.t('1. So sieht die Arbeit aus', '1. Klausurprofil'), x: () => LL.t('Trag ein, wie lange die Arbeit dauert, wie viele Punkte es gibt und welche Aufgaben vorkommen.', 'Das Profil kommt aus Altklausuren (per Lerncode analysiert) oder du stellst es selbst ein: Zeit, Punkte, Aufgabentypen, Operatoren, Verhältnis Wissen zu Anwendung. Alles bleibt sichtbar und änderbar.')},
      {b: bild(`<g transform="translate(20 16)">${['Thema A', 'Thema B', 'Thema C'].map((t, i) => `<text x="0" y="${20 + i * 30}" class="t-klein links">${t}</text><rect x="80" y="${10 + i * 30}" width="${[150, 90, 30][i]}" height="12" rx="6" class="${i === 2 ? 'f-hell' : 'f-haupt'}"/>`).join('')}</g>`), t: '2. Themenplan', x: () => 'Bestimm für jedes Thema, wie wichtig es ist – oder ob es gar nicht drankommt. Nach dem Erstellen siehst du, welches Thema fehlt.'},
      {b: bild(`${B.app()}${B.pfeil(78, 50, 'Prompt')}${B.ki(150)}${B.pfeil(78, 80, 'Code', true)}<text x="255" y="58" class="t-gross">✓✓</text>`), t: '3. Erstellen und prüfen lassen', x: () => 'Die KI schreibt neue Aufgaben mit Musterlösung, Punkteschema, typischen Fehlern und Fundstelle. Dann prüft eine KI alles ein zweites Mal: Rechnungen, Punkte, Eindeutigkeit. Unsichere Aufgaben werden markiert.'},
      {b: '', t: '4. Schreiben und auswerten', x: () => `Schreib unter Zeit in der App (tippen, mit der Hand oder auf Papier) oder druck sie als PDF – die Lösungen getrennt. Danach hakst du im Punkteschema ab, was du hast. Es gibt <b>keine Note</b>. Was nicht ganz stimmte, kommt ins Fehlerheft.`}
    ], probier: () => { const p = LL.d.pruefungen.find(x => x.beispiel) || LL.d.pruefungen[0]; return p ? {text: `Öffne den Generator für „${p.titel}“ und stell das Profil ein.`, link: '#/klausur/' + p.id, knopf: 'Generator öffnen'} : {text: `Leg zuerst eine ${LL.t('Arbeit', 'Prüfung')} an.`, link: '#/pruefungen', knopf: LL.t('Zu den Arbeiten', 'Zu den Prüfungen')}; },
    ehrlich: 'Getestet mit zwei Claude-Modellen: Beide Übungsklausuren hatten genau die gewünschten Punkte, stimmige Punkteschemata und Fundstellen. Im Prüfdurchgang wurde ein absichtlich eingebauter Rechenfehler gefunden. Trotzdem gilt: Lösungen selbst nachrechnen.', hinweis: 'Übungsklausur, keine Vorhersage. Altklausuren nur verwenden, wenn du sie nutzen darfst.'},

  };
  const wert = x => typeof x === 'function' ? x() : x;

  LL.seite('anleitungen', {
    titel: 'Anleitungen', bereich: 'mehr', zurueck: 'mehr',
    zeige: el => {
      const kachel = ([id, a]) => `<a class="karte anl-kachel" href="#/anleitung/${id}"><h2>${esc(wert(a.titel))}</h2><p class="leise">${esc(wert(a.kurz))}</p></a>`;
      el.innerHTML = `<h2 class="abschnitt">Erste Schritte</h2>${Object.entries(ANL).filter(([, a]) => a.gruppe === 'start').map(kachel).join('')}
        <h2 class="abschnitt">Mehr können</h2>${Object.entries(ANL).filter(([, a]) => a.gruppe !== 'start').map(kachel).join('')}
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
        ${a.ehrlich ? `<details class="karte"><summary><b>Ehrlich gesagt: was getestet ist</b></summary><p class="klein">${esc(a.ehrlich)}</p></details>` : ''}`;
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
    ki: () => ({titel: 'KI', schritte: [
      ['ohneKi', 'Das ist freiwillig. Ohne KI geht alles genauso, mit dem Lerncode sogar mit jeder KI-App.'],
      ['ziel', 'Mit „In Claude öffnen“ läuft OpenLab in deinem Claude-Konto. Mit „In Gemini öffnen“ machst du in Gemini Karten und Quiz und holst sie mit dem Lerncode hierher.']]}),
    kiFragen: () => ({titel: 'Frag dein Material', schritte: [
      ['datei', 'Die KI antwortet nur aus deinem Material. Steht etwas nicht darin, sagt sie das.'],
      ['vorschau', 'KI kann sich irren. Vergleich wichtige Antworten mit dem Material.']]})
  });
}
