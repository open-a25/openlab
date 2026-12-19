/* OpenLab – Erklärsystem: Jede Funktion erklärt sich beim ersten Öffnen in höchstens drei Schritten,
   mit kleiner Animation. Überspringbar, später über das Fragezeichen oben wieder da.
   Dazu kurze Lerntipps an passender Stelle (nur gut belegte Aussagen). */
'use strict';
{
  const LL = window.LL, {esc} = LL.u;

  /* ---------- Kleine animierte Bilder ---------- */
  const S = {
    geraet: '<svg viewBox="0 0 120 90"><rect x="40" y="8" width="40" height="74" rx="7" class="f-flaeche s-linie"/><rect x="46" y="18" width="28" height="46" rx="3" class="f-hell"/><g class="a-wippen"><rect x="51" y="36" width="18" height="14" rx="3" class="f-haupt"/><path d="M54 36v-4a6 6 0 0 1 12 0v4" class="s-haupt" fill="none" stroke-width="3"/></g><circle cx="60" cy="73" r="3" class="f-linie"/></svg>',
    eingeben: '<svg viewBox="0 0 120 90"><rect x="40" y="8" width="40" height="74" rx="7" class="f-flaeche s-linie"/><rect x="46" y="16" width="28" height="8" rx="2" class="f-hell a-zeile1"/><rect x="46" y="28" width="22" height="8" rx="2" class="f-hell a-zeile2"/><rect x="46" y="40" width="26" height="8" rx="2" class="f-hell a-zeile3"/><g class="a-reinfliegen"><rect x="6" y="30" width="22" height="28" rx="3" class="f-akzent"/><path d="M11 38h12M11 44h12M11 50h8" class="s-dunkel" stroke-width="2"/></g><g class="a-blitzen"><rect x="90" y="34" width="24" height="18" rx="4" class="f-haupt"/><circle cx="102" cy="43" r="5" class="f-hell"/></g></svg>',
    abstand: '<svg viewBox="0 0 120 90"><path d="M8 70h104" class="s-linie" stroke-width="2"/><g class="f-linie"><circle cx="14" cy="70" r="3"/><circle cx="26" cy="70" r="3"/><circle cx="44" cy="70" r="3"/><circle cx="72" cy="70" r="3"/><circle cx="110" cy="70" r="3"/></g><g class="a-huepfen"><rect x="6" y="40" width="16" height="22" rx="3" class="f-haupt"/></g><text x="14" y="86" class="t-klein">1</text><text x="26" y="86" class="t-klein">2</text><text x="44" y="86" class="t-klein">4</text><text x="72" y="86" class="t-klein">8</text><text x="104" y="86" class="t-klein">16</text></svg>',
    karte: '<svg viewBox="0 0 120 90"><g class="a-drehen"><rect x="30" y="18" width="60" height="44" rx="6" class="f-akzent"/><path d="M44 40h32" class="s-dunkel" stroke-width="4" stroke-linecap="round"/></g><g class="a-tippen"><circle cx="86" cy="66" r="9" class="f-haupt" opacity=".25"/><circle cx="86" cy="66" r="4" class="f-haupt"/></g></svg>',
    tippen: '<svg viewBox="0 0 120 90"><rect x="18" y="14" width="84" height="16" rx="6" class="f-hell s-linie"/><rect x="18" y="36" width="84" height="16" rx="6" class="f-gut a-richtig"/><rect x="18" y="58" width="84" height="16" rx="6" class="f-hell s-linie"/><g class="a-tippen"><circle cx="90" cy="44" r="9" class="f-haupt" opacity=".25"/><circle cx="90" cy="44" r="4" class="f-haupt"/></g></svg>',
    schreiben: '<svg viewBox="0 0 120 90"><rect x="14" y="30" width="92" height="26" rx="6" class="f-hell s-linie"/><path d="M22 43h50" class="s-haupt a-tippen-linie" stroke-width="4" stroke-linecap="round"/><rect x="70" y="62" width="36" height="16" rx="6" class="f-haupt"/><path d="M82 70l4 4 8-8" class="s-hell" stroke-width="2.5" fill="none"/></svg>',
    stift: '<svg viewBox="0 0 120 90"><path d="M12 64h96M12 44h96" class="s-linie" stroke-width="1"/><path d="M16 60c6-14 10-16 14-4s8 6 12-6 8-10 12 2 8 12 14 2 10-8 16 0" class="s-haupt a-schreiben" fill="none" stroke-width="3" stroke-linecap="round"/><g class="a-stift"><path d="M0 0l14-14 5 5-14 14-7 2z" class="f-akzent s-dunkel" stroke-width="1"/></g></svg>',
    paare: '<svg viewBox="0 0 120 90"><g class="a-links"><rect x="10" y="28" width="38" height="30" rx="5" class="f-akzent"/><path d="M20 43h18" class="s-dunkel" stroke-width="3" stroke-linecap="round"/></g><g class="a-rechts"><rect x="72" y="28" width="38" height="30" rx="5" class="f-haupt"/><path d="M82 43h18" class="s-hell" stroke-width="3" stroke-linecap="round"/></g><path d="M50 43h20" class="s-gut a-blinken" stroke-width="3" stroke-dasharray="3 3"/></svg>',
    blitz: '<svg viewBox="0 0 120 90"><circle cx="60" cy="45" r="30" class="f-hell s-linie" stroke-width="2"/><circle cx="60" cy="45" r="30" class="s-haupt a-uhr" fill="none" stroke-width="6" stroke-dasharray="188.5" transform="rotate(-90 60 45)"/><path d="M63 27l-12 20h9l-2 16 12-20h-9z" class="f-akzent"/></svg>',
    heft: '<svg viewBox="0 0 120 90"><rect x="36" y="20" width="48" height="60" rx="5" class="f-flaeche s-linie" stroke-width="2"/><path d="M46 36h28M46 46h28M46 56h18" class="s-linie" stroke-width="2"/><g class="a-reinfallen"><rect x="50" y="2" width="20" height="14" rx="3" class="f-schlecht"/></g></svg>',
    datei: '<svg viewBox="0 0 120 90"><path d="M42 10h26l12 12v50a4 4 0 0 1-4 4H42a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" class="f-flaeche s-linie" stroke-width="2"/><path d="M68 10v12h12" class="s-linie" fill="none" stroke-width="2"/><path d="M46 34h26M46 42h26M46 50h18" class="s-linie" stroke-width="2"/><rect x="22" y="80" width="76" height="6" rx="3" class="f-hell"/><rect x="22" y="80" width="76" height="6" rx="3" class="f-haupt a-balken"/></svg>',
    hoeren: '<svg viewBox="0 0 120 90"><path d="M40 36h10l14-12v42L50 54H40z" class="f-haupt"/><path d="M72 34a14 14 0 0 1 0 22" class="s-haupt a-welle1" fill="none" stroke-width="4" stroke-linecap="round"/><path d="M80 26a26 26 0 0 1 0 38" class="s-haupt a-welle2" fill="none" stroke-width="4" stroke-linecap="round"/></svg>',
    ziel: '<svg viewBox="0 0 120 90"><circle cx="60" cy="45" r="32" class="f-hell"/><circle cx="60" cy="45" r="22" class="f-flaeche"/><circle cx="60" cy="45" r="12" class="f-akzent"/><path d="M48 46l9 9 18-20" class="s-gut a-haken" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lampe: '<svg viewBox="0 0 120 90"><circle cx="60" cy="38" r="30" fill="#ffd84d" class="a-wippen" opacity=".5"/><path d="M60 12c-13 0-22 9-22 21 0 8 4 13 8 17 2 2 3 5 3 8h22c0-3 1-6 3-8 4-4 8-9 8-17 0-12-9-21-22-21z" fill="#fff2a8" class="s-linie" stroke-width="2.5"/><path d="M51 60V46l3-4 2.5 4 2.5-4 2.5 4 2.5-4 3 4v14" fill="none" stroke="#ff9d00" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="50" y="62" width="20" height="7" rx="2" class="f-dunkel"/><rect x="52" y="72" width="16" height="5" rx="2" class="f-dunkel"/><path d="M24 20l8 6M96 20l-8 6M16 40h10M104 40H94" stroke="#ffb800" stroke-width="4" stroke-linecap="round"/></svg>',
    claude: '<svg viewBox="0 0 120 90"><rect x="10" y="18" width="44" height="58" rx="8" class="f-flaeche s-linie" stroke-width="2"/><rect x="17" y="28" width="30" height="6" rx="2" class="f-haupt"/><rect x="17" y="40" width="30" height="4" rx="2" class="f-hell"/><path d="M60 47h16m-6-6l6 6-6 6" class="s-haupt" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="96" cy="47" r="20" class="f-akzent a-wippen"/><text x="96" y="52" text-anchor="middle" class="t-klein">Claude</text></svg>',
    ohneKi: '<svg viewBox="0 0 120 90"><rect x="16" y="30" width="40" height="30" rx="15" class="f-gut"/><circle cx="41" cy="45" r="11" class="f-flaeche a-wippen"/><text x="70" y="50" class="t-gross">ohne KI</text></svg>'
  };
  LL.szene = n => `<div class="szene" aria-hidden="true">${S[n] || S.ziel}</div>`;

  /* ---------- Erklärungen ---------- */
  const H = {
    start: () => ({titel: 'Deine Startseite', schritte: [
      ['ziel', LL.t('Hier siehst du, was heute dran ist. Ein Tipp darauf, und du übst los.', 'Hier steht, was heute fällig ist, mit geschätzter Zeit.')],
      ['abstand', LL.t('Was du gut kannst, kommt seltener. Was schwer ist, kommt öfter.', 'Wiederholung in wachsenden Abständen: Sicheres kommt seltener, Schweres öfter.')],
      ['geraet', LL.t('Alles bleibt auf deinem Gerät. Du brauchst kein Konto.', 'Alle Daten bleiben auf dem Gerät. Kein Konto, kein Tracking.')]]}),
    vokabeln: () => ({titel: 'VocabLab', schritte: [
      ['karte', 'Hier lernst du Sprachen: Vokabeln, Sätze und Aussprache. Fachbegriffe aus Biologie oder Geschichte gehören ins ExamLab.', 'VocabLab ist für Sprachen'],
      ['eingeben', 'Tippe auf „Neues Set“. Wörter kannst du tippen, einfügen, aus einer Datei laden oder fotografieren.', 'Ein Set anlegen'],
      ['heft', 'Tippe auf ein Set und dann auf „Jetzt üben“. Was du falsch hattest, kommt ins Fehlerheft.', 'Üben']]}),
    set: () => ({titel: 'Ein Set üben', schritte: [
      ['tippen', LL.t('„Jetzt üben“ mischt verschiedene Übungen für dich.', '„Jetzt üben“ mischt fällige und neue Karten.')],
      ['karte', LL.t('Du kannst dir auch eine Übung aussuchen, zum Beispiel Karteikarten oder Schreiben.', 'Oder gezielt eine Übungsart wählen.')],
      ['teilen', 'Teile ein Set als Datei oder Link. Dabei gehen nur die Wörter mit, nichts Persönliches.']]}),
    neu: () => ({titel: 'Wörter eingeben', schritte: [
      ['eingeben', LL.t('Wähle, wie die Wörter in die App kommen: tippen, einfügen, Datei oder Foto.', 'Eingabe per Tastatur, Zwischenablage, Datei oder Foto.')],
      ['schreiben', LL.t('Die App zeigt dir, was sie erkannt hat. Prüfe alles und verbessere Fehler.', 'Erkanntes vor dem Speichern prüfen. Unsichere Zeilen sind markiert.')],
      ['geraet', LL.t('Fotos und Dateien liest die App auf deinem Gerät. Nichts wird hochgeladen.', 'Texterkennung läuft lokal. Nichts verlässt das Gerät.')]]}),
    material: () => ({titel: 'Material', schritte: [
      ['datei', LL.t('Lade Fotos, PDFs, Word, PowerPoint oder Excel. Die App liest den Text heraus.', 'PDF, Word, PowerPoint, Excel, Text und Fotos werden lokal gelesen.')],
      ['geraet', 'Alles wird auf deinem Gerät gelesen. Ohne KI verlässt nichts das Gerät.'],
      ['eingeben', LL.t('Aus einer Vokabelliste kannst du direkt ein Set machen.', 'Aus Material lassen sich Vokabel-Sets erstellen und Prüfungen zuordnen.')]]}),
    karten: () => ({titel: 'Karteikarten', schritte: [
      ['karte', 'Überlege zuerst die Antwort. Dann tippe auf die Karte, um sie umzudrehen.'],
      ['tippen', LL.t('Sag dann ehrlich, ob du es wusstest. So kommt Schweres öfter dran.', 'Danach selbst bewerten. Das steuert die Wiederholung.')]]}),
    auswahl: () => ({titel: 'Auswahl', schritte: [['tippen', 'Tippe auf die richtige Antwort. Mit der Tastatur gehen auch die Tasten 1 bis 4.']]}),
    schreiben: () => ({titel: 'Schreiben', schritte: [
      ['schreiben', 'Schreib die Antwort und drück auf „Prüfen“.'],
      ['gluehbirne', LL.t('Du weißt es nicht genau? Hol dir einen Tipp. Es gibt mehrere, bevor die Lösung kommt.', 'Tipps kommen in Stufen, bevor die Lösung angezeigt wird.')]]}),
    zuordnen: () => ({titel: 'Zuordnen', schritte: [['paare', 'Tippe links ein Wort an und rechts die passende Bedeutung.']]}),
    hoeren: () => ({titel: 'Hören', schritte: [['hoeren', LL.t('Hör dir das Wort an und wähle die Bedeutung. Du kannst es so oft hören, wie du willst.', 'Wort anhören, Bedeutung wählen. Die Stimme kommt von deinem Gerät.')]]}),
    probetest: () => ({titel: 'Probetest', schritte: [
      ['test', LL.t('Ein Test mit gemischten Aufgaben. Das Ergebnis siehst du am Ende.', 'Gemischte Aufgaben ohne Rückmeldung zwischendurch. Auswertung am Ende.')],
      ['ziel', 'Es gibt keine Note, nur wie viele du richtig hattest und was du nochmal üben kannst.']]}),
    hand: () => ({titel: 'Mit der Hand schreiben', schritte: [
      ['stift', LL.t('Schreib das Wort mit Stift, Finger oder Maus auf die Fläche.', 'Mit Stift, Finger oder Maus schreiben.')],
      ['auge', 'Deck dann die Lösung auf, vergleiche und sag selbst, wie es lief. Die App liest deine Schrift nicht.'],
      ['geraet', LL.t('Mit dem Apple Pencil stört dein Handballen nicht: Sobald ein Stift erkannt ist, zeichnet der Finger nicht mehr.', 'Sobald ein Stift erkannt wird, werden Fingerberührungen ignoriert (Handballen).')]]}),
    paare: () => ({titel: 'Paare finden', schritte: [['paare', LL.t('Tippe zwei Karten an, die zusammengehören. Richtige Paare verschwinden.', 'Zusammengehörige Karten antippen. Fehlversuche zählen fürs Fehlerheft.')]]}),
    blitz: () => ({titel: 'Blitzrunde', schritte: [['blitz', LL.t('Wie viele schaffst du in 60 Sekunden? Du kannst auch ohne Zeit spielen.', '60 Sekunden, so viele wie möglich. Auch ohne Zeitdruck spielbar.')]]}),
    fehlerheft: () => ({titel: 'Fehlerheft', schritte: [
      ['heft', LL.t('Hier sammelt die App alles, was du falsch hattest.', 'Gesammelte Fehler aus allen Übungen.')],
      ['ziel', LL.t('Hast du ein Wort zweimal hintereinander richtig, ist es raus aus dem Heft.', 'Zwei richtige Antworten in Folge entfernen einen Eintrag.')]]}),
    mehr: () => ({titel: 'Mehr', schritte: [
      ['ziel', 'Hier findest du Werkzeuge, die KI-Wege, die Anleitungen und deine Einstellungen.', 'Alles an einem Ort'],
      ['datei', LL.t('Speichere ab und zu eine Sicherung (Daten und Sicherung). So kannst du alles auf ein anderes Gerät mitnehmen.', 'Sicherung als Datei: für Gerätewechsel und als Schutz vor Datenverlust.'), 'Sicherung']]})
  };
  S.test = S.ziel; S.teilen = S.paare; S.gluehbirne = S.ziel; S.auge = S.karte;

  /* ---------- ExamLab ---------- */
  Object.assign(S, {
    pruefung: '<svg viewBox="0 0 120 90"><rect x="30" y="14" width="60" height="62" rx="7" class="f-flaeche s-linie" stroke-width="2"/><rect x="30" y="14" width="60" height="15" rx="7" class="f-haupt"/><rect x="30" y="24" width="60" height="5" class="f-haupt"/><path d="M45 52l9 9 19-21" class="s-gut a-haken" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    blatt: '<svg viewBox="0 0 120 90"><rect x="28" y="6" width="64" height="78" rx="4" class="f-flaeche s-linie" stroke-width="2"/><path d="M38 28c5-9 9-9 12 0s7 4 11-4 7-5 11 2" class="s-haupt a-schreiben" fill="none" stroke-width="3" stroke-linecap="round"/><path d="M38 46c4-6 8-6 11 0s6 3 9-3 6-3 9 1" class="s-haupt a-schreiben" fill="none" stroke-width="3" stroke-linecap="round"/><g class="a-blinken"><circle cx="82" cy="66" r="9" class="f-gut"/><path d="M78 66l3 3 5-6" class="s-hell" fill="none" stroke-width="2.5"/></g></svg>',
    reihe: '<svg viewBox="0 0 120 90"><rect x="24" y="12" width="72" height="16" rx="5" class="f-hell s-linie"/><g class="a-links"><rect x="24" y="37" width="72" height="16" rx="5" class="f-akzent"/></g><rect x="24" y="62" width="72" height="16" rx="5" class="f-haupt"/><text x="12" y="25" class="t-klein">1</text><text x="12" y="50" class="t-klein">2</text><text x="12" y="75" class="t-klein">3</text></svg>',
    sortieren: '<svg viewBox="0 0 120 90"><rect x="10" y="46" width="46" height="36" rx="6" class="f-hell s-linie" stroke-width="2"/><rect x="64" y="46" width="46" height="36" rx="6" class="f-hell s-linie" stroke-width="2"/><rect x="74" y="62" width="26" height="12" rx="5" class="f-haupt"/><g class="a-reinfallen"><rect x="20" y="6" width="26" height="12" rx="5" class="f-akzent"/></g></svg>',
    luecke: '<svg viewBox="0 0 120 90"><g><rect x="16" y="16" width="88" height="10" rx="5" class="f-hell"/><rect x="16" y="16" width="70" height="10" rx="5" class="f-gut a-balken"/></g><g><rect x="16" y="40" width="88" height="10" rx="5" class="f-hell"/><rect x="16" y="40" width="40" height="10" rx="5" class="f-akzent a-balken"/></g><g><rect x="16" y="64" width="88" height="10" rx="5" class="f-hell"/><rect x="16" y="64" width="14" height="10" rx="5" class="f-schlecht a-balken"/></g></svg>',
    lupe: '<svg viewBox="0 0 120 90"><path d="M14 30h70M14 46h52M14 62h60" class="s-linie" stroke-width="5" stroke-linecap="round"/><g class="a-links"><circle cx="70" cy="44" r="15" class="s-haupt" fill="none" stroke-width="4"/><path d="M81 55l12 12" class="s-haupt" stroke-width="5" stroke-linecap="round"/></g></svg>'
  });
  Object.assign(H, {
    pruefungen: () => ({titel: 'ExamLab', schritte: [
      ['pruefung', LL.t('Hier lernst du alle Fächer außer Sprachen: Biologie, Geschichte, Mathe und mehr. Für jede Arbeit legst du eine eigene Seite an.', 'Hier lernst du für deine Prüfungen. Für jede Prüfung legst du eine eigene Seite an.'), 'ExamLab ist für Fächer'],
      ['eingeben', 'Dazu kommen Themen, Fachbegriffe als Karteikarten und Aufgaben. Das alles geht ohne KI.', 'Themen und Aufgaben'],
      ['luecke', 'Die Lückenkarte zeigt dir, was schon sitzt und was noch nicht.', 'Sehen, was fehlt']]}),
    pruefungNeu: () => ({titel: LL.t('Neue Arbeit', 'Neue Prüfung'), schritte: [
      ['pruefung', 'Gib einen Namen ein. Das Datum ist freiwillig.'],
      ['datei', LL.t('Wähle dein Material aus, wenn du schon welches hochgeladen hast.', 'Hochgeladenes Material zuordnen. Aus Überschriften lassen sich Themen vorschlagen.')],
      ['tippen', 'Leg die Themen fest. Du kannst sie später jederzeit ändern.']]}),
    pruefung: () => ({titel: LL.t('Deine Arbeit', 'Prüfung'), schritte: [
      ['tippen', LL.t('Schätz zuerst ein, wie gut du jedes Thema kannst. Dann übst du.', 'Wissensstand einschätzen, dann üben. Die Einschätzung bleibt getrennt von den Übungsdaten.')],
      ['luecke', LL.t('Die Lückenkarte zeigt für jedes Thema, was sitzt. Sie zählt nur, was du wirklich geübt hast.', 'Lückenkarte: grün sitzt, gelb im Lernen, Rest noch nicht geübt. Nur echte Übungsdaten.')],
      ['abstand', LL.t('Wann du lernst, entscheidest du. Die App macht höchstens einen Vorschlag.', 'Die Lernzeit teilst du selbst ein. Die App macht höchstens einen Vorschlag.')]]}),
    thema: () => ({titel: 'Ein Thema', schritte: [
      ['eingeben', LL.t('Leg hier Aufgaben an: Karteikarten, Fragen und Spiele.', 'Aufgaben anlegen: Karten, offene Fragen, Multiple Choice, Reihenfolge, Sortieren, Fehler finden.')],
      ['blatt', LL.t('Trag Stichpunkte ein. Damit vergleichst du beim Leeren Blatt.', 'Stichpunkte sind die Grundlage für „Leeres Blatt“.')],
      ['ziel', LL.t('Mit der Checkliste behältst du den Überblick, was du schon gemacht hast.', 'Checkliste für Lesen, Übungsblätter und Ähnliches.')]]}),
    aufgabe: () => ({titel: 'Aufgabe anlegen', schritte: [
      ['eingeben', LL.t('Füll die Felder aus. Die App sagt dir, wenn noch etwas fehlt.', 'Felder ausfüllen. Unvollständige Aufgaben werden beim Üben übersprungen.')],
      ['datei', LL.t('Wenn du willst, kannst du angeben, wo es im Material steht.', 'Optional: Fundstelle im Material (Datei und Seite). Sie erscheint beim Üben.')]]}),
    handkarte: () => ({titel: 'Karteikarten', schritte: [
      ['stift', LL.t('Jede Seite kann Text, eine Zeichnung oder ein Foto haben. Tippe auf „Mit der Hand“, um zu zeichnen.', 'Vorder- und Rückseite: Text, Zeichnung oder Foto.')],
      ['geraet', LL.t('Mit dem Apple Pencil stört dein Handballen nicht.', 'Bei Stifteingabe werden Fingerberührungen ignoriert.')],
      ['karte', 'Beim Üben drehst du die Karte um und sagst selbst, ob du es wusstest.']]}),
    pueben: () => ({titel: 'Üben', schritte: [
      ['tippen', LL.t('Du bekommst gemischte Aufgaben. Was fällig oder neu ist, kommt zuerst.', 'Gemischte Runde, fällige und neue Aufgaben zuerst.')],
      ['heft', LL.t('Was du falsch hast, kommt bald nochmal und landet im Fehlerheft.', 'Fehler kommen in der Runde erneut und landen im Fehlerheft.')]]}),
    probe: () => ({titel: LL.t('Probearbeit', 'Probeprüfung'), schritte: [
      ['pruefung', LL.t('Wie eine echte Arbeit: gemischte Aufgaben, wenn du willst mit Zeit.', 'Gemischte Aufgaben, optional mit Zeitlimit.')],
      ['ziel', LL.t('Ob es richtig war, siehst du erst am Ende. Es gibt keine Note.', 'Auswertung am Ende, ohne Note und ohne Vorhersage.')]]}),
    blatt: () => ({titel: 'Leeres Blatt', schritte: [
      ['blatt', LL.t('Schreib alles auf, was du zu einem Thema noch weißt. Ohne nachzuschauen.', 'Alles zum Thema aus dem Gedächtnis notieren, ohne Unterlagen.')],
      ['tippen', LL.t('Dann vergleichst du mit deinen Stichpunkten und hakst ab, was du hattest.', 'Danach mit den Stichpunkten abgleichen und abhaken.')],
      ['luecke', LL.t('So siehst du, was noch fehlt. Das Ergebnis steht in der Lückenkarte.', 'Das Ergebnis erscheint in der Lückenkarte.')]]}),
    reihenfolge: () => ({titel: 'Reihenfolge', schritte: [['reihe', LL.t('Tippe die Schritte in der richtigen Reihenfolge an. Falsch gesetzt? Einfach nochmal antippen.', 'Schritte der Reihe nach antippen. Antippen in der Liste entfernt einen Schritt.')]]}),
    sortieren: () => ({titel: 'Sortieren', schritte: [['sortieren', LL.t('Zieh jeden Begriff in die passende Gruppe. Oder tippe erst den Begriff und dann die Gruppe an.', 'Begriffe in Gruppen ziehen oder antippen.')]]}),
    fehlerfinden: () => ({titel: 'Fehler finden', schritte: [['lupe', LL.t('Stimmt die Aussage? Wenn nicht, schreib auf, wie es richtig heißt.', 'Aussage prüfen. Bei Fehler: berichtigen und vergleichen.')]]})
  });

  /* Von selbst erscheinen Erklärungen nur beim ersten Öffnen von VocabLab und ExamLab und bei einer neuen Übungsart. Alles andere steht hinter dem Fragezeichen. */
  const AUTO = new Set(['vokabeln', 'pruefungen', 'karten', 'auswahl', 'schreiben', 'zuordnen', 'hoeren', 'probetest', 'hand', 'paare', 'blitz', 'reihenfolge', 'sortieren', 'fehlerfinden', 'blatt', 'probe']);
  LL.hilfe = {
    gibt: id => !!H[id],
    zeige: id => {
      const def = H[id] && H[id](); if (!def) return;
      const p = LL.d.profil; if (p) { p.gesehen = p.gesehen || {}; p.gesehen[id] = 1; LL.merke('profil'); }
      LL.schritte(def.titel, def.schritte, undefined, true);
    },
    beimErstenMal: id => { const p = LL.d.profil; if (!AUTO.has(id)) return; if (!p || !H[id] || (p.gesehen && p.gesehen[id]) || document.querySelector('.dialog-hg')) return; LL.hilfe.zeige(id); },
    /* Weitere Teile der App bringen eigene Bilder, Erklärungen und Tipps mit */
    dazu: (szenen = {}, hilfen = {}, tipps = {}) => { Object.assign(S, szenen); Object.assign(H, hilfen); Object.assign(T, tipps); },
    zuruecksetzen: () => { if (LL.d.profil) { LL.d.profil.gesehen = {}; LL.d.profil.tipps = {}; LL.merke('profil'); } }
  };

  /* Schritt-für-Schritt-Fenster: auch für die Einführung nach dem ersten Start */
  LL.schritte = (titel, schritte, fertigText = 'Los geht’s', seitenhilfe) => new Promise(fertig => {
    let i = 0; const vorher = document.activeElement;
    const d = document.createElement('div'); d.className = 'dialog-hg'; if (seitenhilfe) d.dataset.seite = '1';
    const zeichne = () => {
      const [bild, text, ue] = schritte[i];
      d.innerHTML = `<div class="dialog erklaer" role="dialog" aria-modal="true" aria-labelledby="erk-t">
        <div class="erklaer-kopf"><h2 id="erk-t">${esc(titel)}</h2><button class="kn-text" data-weg>Überspringen</button></div>
        ${LL.szene(bild)}${ue ? `<h3 class="erklaer-ue">${esc(ue)}</h3>` : ''}<p class="erklaer-text">${esc(text)}</p>
        <div class="erklaer-fuss"><div class="punkte" aria-label="Schritt ${i + 1} von ${schritte.length}">${schritte.map((_, k) => `<span class="${k === i ? 'an' : ''}"></span>`).join('')}</div>
        ${i ? '<button class="kn" data-zurueck>Zurück</button>' : ''}<button class="kn haupt" data-weiter>${i < schritte.length - 1 ? 'Weiter' : esc(fertigText)}</button></div></div>`;
      d.querySelector('[data-weiter]').focus();
    };
    const zu = () => { d.remove(); document.removeEventListener('keydown', taste); if (vorher && vorher.focus) vorher.focus(); fertig(); };
    d._zu = zu;
    const taste = e => { if (e.key === 'Escape') zu(); else if (e.key === 'ArrowRight') { if (i < schritte.length - 1) { i++; zeichne(); } } else if (e.key === 'ArrowLeft' && i) { i--; zeichne(); } };
    d.addEventListener('click', e => {
      if (e.target.closest('[data-weg]') || e.target === d) return zu();
      if (e.target.closest('[data-zurueck]')) { i--; zeichne(); }
      if (e.target.closest('[data-weiter]')) { if (i < schritte.length - 1) { i++; zeichne(); } else zu(); }
    });
    document.addEventListener('keydown', taste); document.body.appendChild(d); zeichne();
  });

  /* ---------- Lerntipps ---------- */
  const T = {
    abstand: () => LL.t('Lieber öfter kurz als einmal lang: Wer mit Abständen wiederholt, behält Wörter meist länger als beim Pauken am Stück.', 'Verteiltes Wiederholen führt in vielen Studien zu besserem Behalten als massiertes Lernen am Stück.'),
    testen: () => LL.t('Dich selbst abfragen hilft mehr als nur nochmal durchlesen. Fehler sind dabei kein Problem, wenn du danach die Lösung anschaust.', 'Selbsttesten (Abrufübung) wirkt in vielen Studien stärker als wiederholtes Lesen, besonders mit Rückmeldung zur Lösung.'),
    hand: () => LL.t('Wichtig ist, dass du das Wort selbst aus dem Kopf holst. Mit der Hand schreibst du langsamer und achtest dabei auf jeden Buchstaben.', 'Entscheidend ist der Abruf aus dem Gedächtnis. Handschrift verlangsamt und lenkt den Blick auf die genaue Schreibung.')
  };
  /* Zeigt einen Tipp als kleine Karte, bis man ihn wegklickt */
  LL.tipp = id => {
    const p = LL.d.profil; if (!T[id] || (p && p.tipps && p.tipps[id])) return '';
    return `<aside class="tipp" data-tipp="${id}">${LL.icon('gluehbirne')}<p><b class="tipp-kopf">${LL.t('Lerntipp', 'Hinweis')}</b> ${esc(T[id]())}</p><button class="kn-icon klein" data-tipp-weg="${id}" aria-label="Tipp ausblenden">${LL.icon('zu')}</button></aside>`;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tipp-weg]'); if (!b) return; const p = LL.d.profil;
    if (p) { p.tipps = p.tipps || {}; p.tipps[b.dataset.tippWeg] = 1; LL.merke('profil'); } b.closest('.tipp').remove();
  });
}
