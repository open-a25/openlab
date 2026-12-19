/* OpenLab – Werkzeuge auf der Seite „Mehr“ und die Erklärungen (höchstens drei Schritte) für die neueren Teile:
   Lerncode, Klausurgenerator, KI über die Claude-Version, Zusatzfunktionen. */
'use strict';
{
  const LL = window.LL;
  /* Nur Werkzeuge, die es wirklich gibt: Jede Seite wird geprüft, bevor sie in der Liste steht. */
  LL.WERKZEUGE = [
    {ziel: 'lerncode', name: 'Lerncode (eigene KI)', icon: 'einfuegen'},
    {ziel: 'ki', get name() { return LL.claude ? 'KI über dein Claude-Konto' : 'KI: in Claude öffnen'; }, icon: 'gluehbirne'},
    {ziel: 'fokus', name: 'Fokus-Timer', icon: 'uhr'},
    {ziel: 'duell', name: 'Lernduell', icon: 'spiel', nur: () => LL.schule() || LL.d.profil.spiele !== false},
    {ziel: 'anki', name: 'Anki: Karten laden und mitnehmen', icon: 'laden'},
    {ziel: 'anleitungen', name: 'Anleitungen', icon: 'frage'}
  ];

  /* Knöpfe auf der Seite einer Prüfung (nur was es gibt) */
  LL.PRUEFUNG_EXTRAS.push(
    p => `<a class="kn" href="#/lerncode-neu/${p.id}">${LL.icon('einfuegen')} ${LL.t('Mit KI füllen (Lerncode)', 'Lerncode: Inhalte mit KI')}</a>`
  );
  const S = {
    lerncode: '<svg viewBox="0 0 120 90"><rect x="8" y="20" width="30" height="40" rx="4" class="f-flaeche s-linie" stroke-width="2"/><path d="M14 30h18M14 37h18M14 44h12" class="s-linie" stroke-width="2"/><g class="a-reinfliegen"><path d="M42 40h16" class="s-haupt" stroke-width="3" stroke-linecap="round"/><path d="M54 35l5 5-5 5" class="s-haupt" fill="none" stroke-width="3"/></g><rect x="62" y="22" width="50" height="34" rx="10" class="f-haupt"/><path d="M72 62l-4 10 12-10" class="f-haupt"/><text x="87" y="44" text-anchor="middle" class="t-klein" fill="#fff">KI</text></svg>',
    kopieren: '<svg viewBox="0 0 120 90"><rect x="30" y="14" width="44" height="54" rx="5" class="f-flaeche s-linie" stroke-width="2"/><g class="a-wippen"><rect x="46" y="24" width="44" height="54" rx="5" class="f-akzent"/><path d="M54 38h28M54 46h28M54 54h18" class="s-dunkel" stroke-width="3" stroke-linecap="round"/></g></svg>',
    vorschau: '<svg viewBox="0 0 120 90"><rect x="18" y="12" width="84" height="66" rx="6" class="f-flaeche s-linie" stroke-width="2"/><rect x="26" y="22" width="10" height="10" rx="2" class="f-gut"/><path d="M42 27h48" class="s-linie" stroke-width="3"/><rect x="26" y="40" width="10" height="10" rx="2" class="f-gut"/><path d="M42 45h40" class="s-linie" stroke-width="3"/><rect x="26" y="58" width="10" height="10" rx="2" class="f-hell s-linie a-wippen"/><path d="M42 63h44" class="s-linie" stroke-width="3" opacity=".5"/></svg>',
    stapel: '<svg viewBox="0 0 120 90"><rect x="22" y="18" width="56" height="40" rx="5" class="f-hell s-linie"/><rect x="30" y="26" width="56" height="40" rx="5" class="f-flaeche s-linie"/><rect x="38" y="34" width="56" height="40" rx="5" class="f-akzent a-wippen"/><text x="66" y="58" text-anchor="middle" class="t-klein">4 / 12</text></svg>'
  };
  const H = {
    lerncode: () => ({titel: 'Lerncode', schritte: [
      ['kopieren', LL.t('Die App schreibt einen Auftrag für die KI, den Prompt. Du kopierst ihn.', 'Die App baut einen Prompt passend zu Ziel, Fach und Material.')],
      ['lerncode', LL.t('Gib den Prompt mit deinen Dateien in eine KI deiner Wahl. Sie antwortet mit einem Lerncode.', 'Prompt und Dateien in eine beliebige KI geben. Antwort: ein Lerncode.')],
      ['vorschau', LL.t('Füge die Antwort hier ein. Du siehst alles vorher an, änderst oder löschst und speicherst dann.', 'Antwort einfügen, in der Vorschau prüfen, speichern.')]]}),
    lerncodeNeu: () => ({titel: 'Neuer Auftrag', schritte: [
      ['ziel', LL.t('Wähle, was entstehen soll: Lernstoff für eine Arbeit oder Vokabeln.', 'Ziel wählen: Lernstoff, Vokabeln, Übungsklausur oder Altklausur.')],
      ['stapel', LL.t('Viele Dateien? Dann gehst du sie eine nach der anderen durch.', 'Bei vielen Dateien: ein Durchgang je Datei. Die App führt alles zusammen.')]]}),
    auftrag: () => ({titel: 'Auftrag', schritte: [
      ['kopieren', 'Prompt kopieren, ChatGPT, Gemini oder Claude öffnen und die genannte Datei anhängen.'],
      ['lerncode', LL.t('Die Antwort hier einfügen. Bricht sie ab, rettet die App alles Fertige und gibt dir einen Weiter-Prompt.', 'Antwort einfügen. Bei Abbruch: Vollständiges bleibt, Weiter-Prompt kopieren.')],
      ['stapel', 'Wenn alle Teile fertig sind: zusammenführen, Doppeltes fällt weg.']]}),
    lcVorschau: () => ({titel: 'Vorschau', schritte: [
      ['vorschau', LL.t('Häkchen weg heißt: wird nicht gespeichert. Mit dem Stift änderst du einen Eintrag.', 'Abwählen = nicht speichern. Stift = bearbeiten.')],
      ['gluehbirne', LL.t('Die KI kann sich irren. Vergleich wichtige Inhalte mit deinem Material.', 'KI-Inhalte mit dem Material abgleichen.')]]})
  };
  LL.hilfe.dazu(S, H);
}
