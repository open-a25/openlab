/* OpenLab – Daten sichern: erklärt, mit iCloud Drive und Google Drive über das Gerät.
   Handy und iPad: Teilen-Menü (In Dateien sichern → iCloud Drive, oder die Drive-App).
   Mac und PC mit Chrome oder Edge: einen Speicherort einmal wählen (z. B. den iCloud-Drive- oder Google-Drive-Ordner),
   danach mit einem Tipp überschreiben oder von dort laden.
   OpenLab meldet sich dabei nirgends an. Die Datei geht über das Gerät dorthin; der API-Schlüssel ist nie enthalten. */
'use strict';
{
  const LL = window.LL, {esc, mehrzahl} = LL.u;
  const NAME = 'openlab-sicherung.json';
  const ORT = 'sicherungsort';

  const datei = async () => new File([await LL.sicherungText()], NAME, {type: 'application/json'});
  const kannTeilen = () => { try { return !!navigator.canShare && navigator.canShare({files: [new File(['{}'], 'x.json', {type: 'application/json'})]}); } catch (e) { return false; } };
  const kannOrt = () => 'showSaveFilePicker' in window;
  const tage = t => Math.floor((Date.now() - t) / 864e5);
  LL.sicherungAlter = () => { const t = LL.d.profil && LL.d.profil.letzteSicherung; return t ? tage(t) : null; };
  LL.sicherungStatus = () => { const d = LL.sicherungAlter(); return d == null ? 'Noch nie gesichert' : d === 0 ? 'Zuletzt gesichert: heute' : d === 1 ? 'Zuletzt gesichert: gestern' : `Zuletzt gesichert: vor ${d} Tagen`; };
  /* lohnt eine Erinnerung? Nur wenn es eigene Inhalte gibt */
  LL.sicherungFaellig = () => { const eigen = LL.d.sets.some(s => !s.beispiel) || LL.d.pruefungen.some(p => !p.beispiel) || LL.d.material.length > 0; const d = LL.sicherungAlter(); return eigen && (d == null || d >= 7); };

  const recht = async (h, art) => { const o = {mode: art}; if ((await h.queryPermission(o)) === 'granted') return true; return (await h.requestPermission(o)) === 'granted'; };
  const schreibeIn = async h => { const w = await h.createWritable(); await w.write(await datei()); await w.close(); };

  /* Sicherung aus einer Datei einspielen: Vorschau und Rückfrage */
  LL.sicherungAusDatei = async f => {
    try {
      const {daten, datum} = LL.sicherungPruefen(await f.text());
      const ok = await LL.bestaetigen('Sicherung laden?', `Sicherung vom ${datum ? new Date(datum).toLocaleString(LL.loc(), {dateStyle: 'medium', timeStyle: 'short'}) : 'unbekannten Datum'}: ${mehrzahl(daten.sets.length, 'Set', 'Sets')}, ${mehrzahl(daten.pruefungen.length, 'Prüfung', 'Prüfungen')}, ${mehrzahl(daten.material.length, 'Material', 'Materialien')}. Alles, was jetzt auf diesem Gerät ist, wird dabei ersetzt.`, 'Laden und ersetzen', 'gefahr');
      if (!ok) return false;
      await LL.sicherungEinspielen(daten); LL.darstellung(); LL.meldung('Sicherung geladen.', 'gut'); LL.gehe('start'); return true;
    } catch (x) { LL.dialog({titel: 'Das ging nicht', text: x.message}); return false; }
  };

  LL.seite('sicherung', {
    titel: 'Daten sichern', bereich: 'mehr', zurueck: 'einstellungen', hilfe: 'sicherung', hilfeLeise: true,
    zeige: async el => {
      let ort = kannOrt() ? await LL.kvLesen(ORT) : null;
      const zeichne = () => {
        const d = LL.sicherungAlter(); const gut = d != null && d < 7;
        el.innerHTML = `
          <section class="sich-kopf ${gut ? 'gut' : 'offen'}">
            <span class="sich-ic">${LL.icon(gut ? 'haken' : 'schloss')}</span>
            <div><h2>${esc(LL.sicherungStatus())}</h2><p>${gut ? 'Gut so. Sichere am besten einmal pro Woche.' : 'Deine Daten liegen nur in diesem Browser. Eine Sicherung schützt sie.'}</p></div>
          </section>
          <section class="karte">
            <h2>Warum sichern?</h2>
            <p>OpenLab hat kein Konto und keinen Server. Alles liegt nur auf diesem Gerät. Wenn du die Browserdaten löschst, das Gerät wechselst oder es verlierst, ist alles weg – außer du hast eine Sicherung. Mit ihr holst du alles zurück, auch auf einem neuen Gerät.</p>
          </section>
          <section class="karte">
            <h2>Sichern</h2>
            ${kannTeilen() ? `<button class="kn haupt gross breit sich-kn" data-teilen>${LL.icon('teilen')}<span><b>In iCloud oder Google Drive sichern</b><small>Öffnet das Teilen-Menü deines Geräts</small></span></button>
              <ol class="ki-mini">
                <li><b>iCloud:</b> „In Dateien sichern“ → iCloud Drive → Sichern.</li>
                <li><b>Google Drive:</b> die Drive-App antippen → Hochladen.</li>
                <li>Gibt es die Datei dort schon, wähle <b>Ersetzen</b>. Dann hast du immer nur eine, die neueste.</li>
              </ol>` : ''}
            ${kannOrt() ? (ort ? `<button class="kn haupt gross breit sich-kn" data-aktualisieren>${LL.icon('wiederholen')}<span><b>Sicherung aktualisieren</b><small>Überschreibt „${esc(ort.name)}“ an deinem Speicherort</small></span></button>
                <div class="kn-reihe"><button class="kn" data-ort-laden>${LL.icon('hochladen')} Von dort laden</button><button class="kn" data-ort>${LL.icon('datei')} Anderen Ort wählen</button></div>`
              : `<button class="kn ${kannTeilen() ? '' : 'haupt gross'} breit sich-kn" data-ort>${LL.icon('datei')}<span><b>Speicherort wählen</b><small>Zum Beispiel den Ordner iCloud Drive oder Google Drive</small></span></button>
                <p class="leise klein">Einmal wählen, danach reicht ein Tipp zum Überschreiben. Den Ordner „iCloud Drive“ gibt es am Mac im Finder. Für Google Drive brauchst du am PC oder Mac das Programm „Google Drive für Desktop“.</p>`) : ''}
            ${LL.apk ? `<button class="kn haupt gross breit sich-kn" data-laden-herunter>${LL.icon('laden')}<span><b>Sicherung speichern</b><small>In Google Drive, auf dem Gerät oder woanders</small></span></button>
              <p class="leise klein">Android fragt, wo die Datei hin soll. Tippe oben links auf ☰ und wähle zum Beispiel <b>Drive</b>. Alte Sicherungen kannst du dort später löschen.</p>`
            : !kannTeilen() && !kannOrt() ? `<button class="kn haupt gross breit" data-laden-herunter>${LL.icon('laden')} Sicherung herunterladen</button>
              <p class="leise klein">Die Datei landet bei deinen Downloads. Leg sie danach in iCloud Drive oder Google Drive.</p>` : `<button class="kn-text" data-laden-herunter>Stattdessen als Datei herunterladen</button>`}
          </section>
          <section class="karte">
            <h2>Zurückholen</h2>
            <p>Auf einem neuen Gerät oder nach dem Löschen: Sicherung wählen, fertig. Auf dem Handy und dem iPad kannst du die Datei direkt aus iCloud Drive oder Google Drive wählen.</p>
            <button class="kn breit" data-einspielen>${LL.icon('hochladen')} Sicherung laden</button>
          </section>
          <p class="leise klein mitte">${LL.icon('schloss')} OpenLab meldet sich nicht bei iCloud oder Google an. Die Datei geht über dein Gerät dorthin. Dein KI-Schlüssel ist nie in der Sicherung.</p>`;
      };
      el.addEventListener('click', async ev => {
        const b = ev.target.closest('button'); if (!b) return;
        try {
          if (b.hasAttribute('data-teilen')) {
            try { await navigator.share({files: [await datei()], title: 'OpenLab-Sicherung'}); LL.sicherungGemacht(); LL.meldung('Sicherung weitergegeben.', 'gut'); zeichne(); }
            catch (x) { if (x.name !== 'AbortError') throw x; }
          }
          if (b.hasAttribute('data-ort')) {
            let h; try { h = await window.showSaveFilePicker({suggestedName: NAME, types: [{description: 'OpenLab-Sicherung', accept: {'application/json': ['.json']}}]}); } catch (x) { if (x.name === 'AbortError') return; throw x; }
            await schreibeIn(h); await LL.kvSchreiben(ORT, h); ort = h; LL.sicherungGemacht(); LL.meldung('Gesichert. Nächstes Mal reicht „Sicherung aktualisieren“.', 'gut'); zeichne();
          }
          if (b.hasAttribute('data-aktualisieren') && ort) {
            if (!await recht(ort, 'readwrite')) { LL.meldung('Ohne Erlaubnis kann OpenLab die Datei nicht überschreiben.', 'warn'); return; }
            await schreibeIn(ort); LL.sicherungGemacht(); LL.meldung('Sicherung aktualisiert.', 'gut'); zeichne();
          }
          if (b.hasAttribute('data-ort-laden') && ort) {
            if (!await recht(ort, 'read')) return;
            await LL.sicherungAusDatei(await ort.getFile());
          }
          if (b.hasAttribute('data-laden-herunter')) { const r = await LL.sicherungSpeichern(); if (r === false) return; LL.meldung(LL.apk ? 'Sicherung gespeichert.' : 'Sicherung gespeichert. Sie liegt bei deinen Downloads.', 'gut'); zeichne(); }
          if (b.hasAttribute('data-einspielen')) { const [f] = await LL.waehleDatei('.json,application/json'); if (f) await LL.sicherungAusDatei(f); }
        } catch (x) {
          console.warn(x);
          LL.dialog({titel: 'Das ging nicht', text: x.name === 'NotFoundError' ? 'Die Datei gibt es dort nicht mehr. Wähl den Speicherort neu.' : 'Die Sicherung hat nicht geklappt. Versuch „Stattdessen als Datei herunterladen“.'});
          if (x.name === 'NotFoundError') { await LL.kvSchreiben(ORT, undefined); ort = null; zeichne(); }
        }
      });
      zeichne();
    }
  });

  LL.hilfe.dazu({}, {sicherung: () => ({titel: 'Daten sichern', schritte: [['datei', 'Deine Daten liegen nur auf diesem Gerät. Eine Sicherung ist eine Datei mit allem drin.'], ['teilen', 'Leg sie in iCloud Drive oder Google Drive. Am besten einmal pro Woche.'], ['hochladen', 'Auf einem neuen Gerät: „Sicherung laden“ und die Datei wählen.']]})});
}
