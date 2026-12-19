/* OpenLab – Gemeinsame Wiederholung in wachsenden Abständen und Fehlerheft.
   Gilt für VocabLab und ExamLab. Jede Karte hat einen Schlüssel, z. B. "v:SET:KARTE" oder "e:PRÜFUNG:AUFGABE".
   Stufen: 0 = neu oder gerade falsch, danach wächst der Abstand. Ab Stufe 3 „sitzt“ eine Karte. */
'use strict';
{
  const LL = window.LL, {tagIso, tagesende} = LL.u;
  const TAG = 864e5;
  const ABSTAND = [0, 1, 3, 7, 14, 30, 60, 120]; /* Tage bis zur nächsten Wiederholung je Stufe */
  const SITZT = 3;

  const stand = k => LL.d.lernstand[k];
  const istFaellig = (s, jetzt = Date.now()) => !s || s.faellig <= tagesende(new Date(jetzt));

  LL.wh = {
    SITZT,
    stand,
    /* Status einer Karte: 'neu', 'lernen' oder 'sitzt' */
    status: k => { const s = stand(k); return !s ? 'neu' : s.stufe >= SITZT ? 'sitzt' : 'lernen'; },
    faellig: k => { const s = stand(k); return !!s && istFaellig(s); },
    neu: k => !stand(k),

    /* Ergebnis eintragen: 'richtig', 'fast' oder 'falsch' */
    werte: (k, ergebnis, info = {}) => {
      const jetzt = Date.now(); const alt = stand(k); const s = alt ? {...alt} : {stufe: 0, faellig: jetzt, r: 0, f: 0};
      const warFaellig = !alt || istFaellig(alt, jetzt);
      if (ergebnis === 'richtig') {
        s.r++;
        /* Nur wenn sie dran war, steigt die Stufe. Vorauslernen am selben Tag treibt sie nicht hoch. */
        if (warFaellig) { s.stufe = Math.min(s.stufe + 1, ABSTAND.length - 1); s.faellig = jetzt + ABSTAND[s.stufe] * TAG - 2 * 36e5; }
      } else if (ergebnis === 'fast') {
        s.faellig = Math.min(s.faellig, jetzt + TAG - 2 * 36e5);
      } else {
        s.f++; s.stufe = 0; s.faellig = jetzt;
      }
      s.zuletzt = jetzt; LL.d.lernstand[k] = s;
      /* Fehlerheft */
      const fh = LL.d.fehlerheft;
      if (ergebnis === 'falsch') { const e = fh[k] || {k, seit: jetzt, mal: 0, folge: 0, ...info}; e.mal++; e.folge = 0; e.zuletzt = jetzt; if (info.antwort) e.antwort = String(info.antwort).slice(0, 120); fh[k] = e; }
      else if (fh[k] && ergebnis === 'richtig') { fh[k].folge++; if (fh[k].folge >= 2) { delete fh[k]; LL.emit('fehler-raus', k); } }
      /* Verlauf für den sichtbaren Fortschritt */
      const t = tagIso(); const v = LL.d.verlauf[t] = LL.d.verlauf[t] || {n: 0, r: 0}; v.n++; if (ergebnis === 'richtig') v.r++;
      LL.merke('lernstand', 'fehlerheft', 'verlauf'); LL.emit('geuebt', v.n);
    },

    /* Wie viele Übungen pro Tag in den letzten 7 Tagen (echte Zahlen) */
    woche: () => { const a = []; for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * TAG); const v = LL.d.verlauf[tagIso(d)] || {n: 0, r: 0}; a.push({tag: d.toLocaleDateString(LL.loc(), {weekday: 'short'}).replace('.', ''), n: v.n, r: v.r, heute: i === 0}); } return a; },

    /* Übung ohne eigene Karte (z. B. Leeres Blatt) im Wochenverlauf mitzählen */
    zaehle: richtig => { const t = tagIso(); const v = LL.d.verlauf[t] = LL.d.verlauf[t] || {n: 0, r: 0}; v.n++; if (richtig) v.r++; LL.merke('verlauf'); LL.emit('geuebt', v.n); },

    /* Schlüssel löschen, z. B. wenn ein Set gelöscht wird */
    vergiss: praefix => { let n = 0; for (const k of Object.keys(LL.d.lernstand)) if (k.startsWith(praefix)) { delete LL.d.lernstand[k]; n++; } for (const k of Object.keys(LL.d.fehlerheft)) if (k.startsWith(praefix)) delete LL.d.fehlerheft[k]; LL.merke('lernstand', 'fehlerheft'); return n; },

    /* Geschätzte Zeit: ca. 10 Sekunden je Vokabel; immer als „etwa“ anzeigen */
    zeit: (n, sek = 10) => { const m = Math.max(1, Math.round(n * sek / 60)); return `etwa ${m} ${m === 1 ? 'Minute' : 'Minuten'}`; }
  };
}
