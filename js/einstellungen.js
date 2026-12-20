/* OpenLab – Einstellungen: Schule/Studium wechseln (ohne Datenverlust), Darstellung, Einführung,
   Sicherung speichern und laden, alles löschen, Lizenzen, ehrlicher Hinweis zu Daten. */
'use strict';
{
  const LL = window.LL, {esc, mehrzahl, groesse, $} = LL.u;

  LL.darstellung = () => { const d = (LL.d.profil && LL.d.profil.darstellung) || 'auto'; document.documentElement.dataset.thema = d; const f = getComputedStyle(document.body).getPropertyValue('--kopf-farbe').trim() || '#2457e6'; document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.content = f); };
  /* Wechselt das Gerät zwischen hell und dunkel, Statusleiste und Farben gleich mitziehen */
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => LL.darstellung());

  let installEreignis = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEreignis = e; });
  LL.installAngebot = () => installEreignis;
  LL.installFrei = () => { installEreignis = null; };

  const zeile = (href, icon, titel, klein, extra = '') => `<a class="sich-link" href="${href}" ${extra}>${LL.icon(icon)}<span><b>${titel}</b>${klein ? `<small>${klein}</small>` : ''}</span>${LL.icon('weiter')}</a>`;
  const SPR = {de: 'Deutsch', en: 'English', fr: 'Français'};
  const THEMA = {auto: 'Wie das Gerät', hell: 'Hell', dunkel: 'Dunkel'};

  /* Mehr: kurze Liste in festen Gruppen */
  LL.seite('mehr', {
    titel: 'Mehr', hilfe: 'mehr', hilfeLeise: true,
    zeige: el => {
      const p = LL.d.profil;
      const werkzeuge = (LL.WERKZEUGE || []).filter(w => LL.gibtSeite(w.ziel) && (!w.nur || w.nur())).map(w => ({...w, n: typeof w.name === 'function' ? w.name() : w.name}))
        .sort((a, b) => LL.tr(a.n).localeCompare(LL.tr(b.n), LL.loc()));
      const installiert = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
      el.innerHTML = `
        ${werkzeuge.length ? `<section class="mehr-gruppe"><h2 class="abschnitt">Lernen</h2><div class="uebungen werkzeuge">${werkzeuge.map(w => `<a class="uebung" href="#/${w.ziel}">${LL.icon(w.icon)}<span>${esc(w.n)}</span></a>`).join('')}</div></section>` : ''}
        <section class="mehr-gruppe"><h2 class="abschnitt">Mit KI</h2>
          ${zeile('#/ki', 'gluehbirne', 'KI: freiwillig', LL.claude ? 'Läuft über dein Claude-Konto' : 'Claude, Gemini oder jede andere KI-App')}
          ${LL.gibtSeite('lerncode') ? zeile('#/lerncode', 'einfuegen', 'Lerncode', 'Lernstoff mit deiner KI-App') : ''}
        </section>
        <section class="mehr-gruppe"><h2 class="abschnitt">Hilfe</h2>
          ${zeile('#/anleitungen', 'frage', 'Anleitungen', 'Erste Schritte, mit Bildern')}
          <button class="sich-link knopf-zeile" data-einfuehrung>${LL.icon('gluehbirne')}<span><b>Einführung ansehen</b><small>Fünf kurze Karten</small></span>${LL.icon('weiter')}</button>
        </section>
        <section class="mehr-gruppe"><h2 class="abschnitt">Einstellungen</h2>
          ${zeile('#/einstellungen', 'mehr', 'Profil, Sprache und Darstellung', `${LL.schule() ? (p.klasse ? 'Klasse ' + esc(p.klasse) : 'Schule') : 'Studium'} · <span translate="no">${SPR[LL.sprache]}</span> · ${THEMA[p.darstellung || 'auto']}`)}
          ${zeile('#/daten', 'schloss', 'Daten und Sicherung', esc(LL.sicherungStatus()), LL.sicherungFaellig() ? 'data-offen' : '')}
          ${LL.claude || LL.apk ? '' : zeile('#/installieren', 'start', installiert ? 'OpenLab ist als App installiert' : 'Als App installieren', 'iPhone, iPad, Android, PC und Mac')}
        </section>
        <section class="mehr-gruppe"><h2 class="abschnitt">Über OpenLab</h2>
          ${zeile('#/ueber', 'stern', 'Über OpenLab', `Version ${LL.VERSION} · Updates · Lizenzen`)}
        </section>`;
      const o = el.querySelector('[data-offen]'); if (o) o.classList.add('offen');
      el.querySelector('[data-einfuehrung]').onclick = () => LL.einfuehrung();
    }
  });

  /* Profil, Sprache, Darstellung, Erklärungen */
  LL.seite('einstellungen', {
    titel: 'Einstellungen', bereich: 'mehr', zurueck: 'mehr',
    zeige: el => {
      const p = LL.d.profil; const schule = LL.schule(); const fae = p.faecher || [];
      el.innerHTML = `
        <section class="karte">
          <h2>Wofür lernst du?</h2>
          <div class="schalter-reihe" role="radiogroup" aria-label="Schule oder Studium">
            <button class="chip" role="radio" data-modus="schule" aria-checked="${schule}" aria-pressed="${schule}">${LL.icon('schule')} Schule</button>
            <button class="chip" role="radio" data-modus="studium" aria-checked="${!schule}" aria-pressed="${!schule}">${LL.icon('studium')} Studium</button>
          </div>
          <p class="leise klein">Beim Wechsel bleiben alle Sets, Material und dein Lernstand erhalten.</p>
          ${schule ? `
            <label class="feld"><span>Klasse</span><select data-klasse><option value="">–</option>${LL.KLASSEN.map(k => `<option ${k === p.klasse ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
            <details class="optionen" ${fae.length ? '' : 'open'}><summary><span>Fächer</span>${fae.length ? ` <span class="leise" translate="no">· ${fae.map(f => esc(LL.tr(f))).join(', ')}</span>` : ''}</summary>${LL.faecherWahl(fae)}
            <form class="zeile-eingabe" data-eigen><label class="nur-sr" for="e-fach">Eigenes Fach</label><input id="e-fach" placeholder="Anderes Fach" maxlength="40"><button class="kn">Dazu</button></form></details>`
          : `
            <label class="feld"><span>Studiengang</span><input data-studiengang value="${esc(p.studiengang || '')}" maxlength="80" placeholder="z. B. Psychologie B.Sc."></label>
            <p class="feld-titel">Module</p><div class="chips">${(p.module || []).map((m, i) => `<span class="chip an"><span translate="no">${esc(m)}</span><button class="chip-weg" data-weg="${i}" aria-label="Modul entfernen">×</button></span>`).join('') || '<span class="leise klein">Noch keine Module.</span>'}</div>
            <form class="zeile-eingabe" data-modul><label class="nur-sr" for="e-modul">Modul</label><input id="e-modul" placeholder="Neues Modul" maxlength="60"><button class="kn">Dazu</button></form>
            <label class="schalter"><input type="checkbox" data-spiele ${p.spiele !== false ? 'checked' : ''}><span>Lernspiele anzeigen</span></label>`}
        </section>
        <section class="karte"><h2>Sprache der App</h2>${LL.sprachChips()}</section>
        <section class="karte">
          <h2>Darstellung</h2>
          <div class="schalter-reihe" role="radiogroup" aria-label="Hell oder dunkel">
            ${[['auto', 'start'], ['hell', 'sonne'], ['dunkel', 'mond']].map(([k, i]) => `<button class="chip" role="radio" data-thema="${k}" aria-checked="${(p.darstellung || 'auto') === k}" aria-pressed="${(p.darstellung || 'auto') === k}">${LL.icon(i)} ${THEMA[k]}</button>`).join('')}
          </div>
          <h3 style="margin:18px 0 8px">Design</h3>
          <div class="schalter-reihe" role="radiogroup" aria-label="Design">
            ${[['klassisch', 'karte', 'Klassisch'], ['aurora', 'stern', 'Aurora']].map(([k, i, t]) => `<button class="chip" role="radio" data-design="${k}" aria-checked="${LL.designName() === k}" aria-pressed="${LL.designName() === k}">${LL.icon(i)} ${t}</button>`).join('')}
          </div>
          <p class="leise klein">Aurora: Polarlicht, Glas und viel Bewegung. Beim Üben bleibt es ruhig.</p>
          <label class="schalter"><input type="checkbox" data-wenig-bewegung ${p.wenigBewegung ? 'checked' : ''}><span>Weniger Bewegung</span></label>
        </section>
        <section class="karte">
          <h2>Erklärungen</h2>
          <div class="kn-reihe"><button class="kn" data-einfuehrung>${LL.icon('gluehbirne')} Einführung ansehen</button><button class="kn" data-hilfe-neu>${LL.icon('frage')} Alle Erklärungen wieder zeigen</button></div>
        </section>`;
      steuern(el);
    }
  });

  /* Daten und Sicherung */
  LL.seite('daten', {
    titel: 'Daten und Sicherung', bereich: 'mehr', zurueck: 'mehr',
    zeige: el => {
      el.innerHTML = `
        <section class="karte">
          <h2>Deine Daten</h2>
          <p>${LL.t('Alles, was du hier machst, ist nur auf diesem Gerät gespeichert. Es gibt kein Konto, kein Tracking und keine Werbung.', 'Alle Daten liegen lokal in diesem Browser (IndexedDB). Kein Konto, kein Tracking, keine Werbung.')}</p>
          <p class="leise klein">${mehrzahl(LL.d.sets.length, 'Set', 'Sets')} · ${mehrzahl(LL.ex.liste().length, LL.t('Arbeit', 'Prüfung'), LL.t('Arbeiten', 'Prüfungen'))} · ${mehrzahl(LL.d.material.length, 'Material', 'Materialien')} · <span data-platz></span></p>
          <p class="leise klein">${LL.t('Wenn du die Browserdaten löschst, ist auch alles hier weg. Speichere darum ab und zu eine Sicherung.', 'Beim Löschen der Websitedaten geht alles verloren. Regelmäßig sichern.')}</p>
          <a class="sich-link ${LL.sicherungFaellig() ? 'offen' : ''}" href="#/sicherung">${LL.icon('schloss')}<span><b>Daten sichern oder laden</b><small>${esc(LL.sicherungStatus())} · iCloud, Google Drive oder Datei</small></span>${LL.icon('weiter')}</a>
        </section>
        ${LL.claude ? `<section class="karte"><h2>OpenLab außerhalb von Claude</h2><p class="leise">Als App für Handy und PC gibt es OpenLab auch im Browser. Die Daten dort sind getrennt von dieser Claude-Version.</p><a class="sich-link" href="https://open-a25.github.io/openlab/" target="_blank" rel="noopener">${LL.icon('link')}<span><b>OpenLab im Browser öffnen</b><small>open-a25.github.io/openlab</small></span>${LL.icon('weiter')}</a></section>` : ''}
        <section class="karte">
          <h2>Alles löschen</h2>
          <p class="leise klein">${LL.t('Löscht alle Sets, Arbeiten, Material, deinen Lernstand und die Einstellungen von diesem Gerät.', 'Löscht alle Sets, Prüfungen, Material, deinen Lernstand und die Einstellungen von diesem Gerät.')}</p>
          <button class="kn gefahr" data-alles-weg>${LL.icon('muell')} Alles löschen</button>
        </section>`;
      if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(s => { const x = $('[data-platz]', el); if (x) x.textContent = `belegt etwa ${groesse(s.usage || 0)}`; }).catch(() => {});
      steuern(el);
    }
  });

  /* Über OpenLab: Version, Updates, Quellcode, Lizenzen */
  LL.seite('ueber', {
    titel: 'Über OpenLab', bereich: 'mehr', zurueck: 'mehr',
    zeige: el => {
      el.innerHTML = `
        <section class="karte">
          <h2>OpenLab ${LL.VERSION}</h2>
          <p>Kostenlose Lern-App für Schule und Studium: VocabLab für Sprachen, ExamLab für alle anderen Fächer. Ohne Konto, ohne Werbung, ohne Tracking.</p>
          ${LL.claude ? '<p class="leise klein">In Claude öffnest du immer die neueste Fassung.</p>' : `<p class="leise klein">Updates kommen von selbst: OpenLab lädt sie im Hintergrund und übernimmt sie, wenn du gerade nicht übst. Deine Daten bleiben erhalten.</p>
          <div data-update-box>${LL.update && LL.update.bereit() ? `<p class="ki-ok">${LL.icon('stern')} Eine neue Fassung ist bereit.</p><button class="kn haupt" data-update-jetzt>${LL.icon('laden')} Jetzt aktualisieren</button>` : `<button class="kn" data-update-suchen>${LL.icon('wiederholen')} Jetzt nachsehen</button>`}</div>`}
        </section>
        <section class="karte">
          <h2>Offen und frei</h2>
          <p class="leise klein">OpenLab ist freie Software (GPL-3.0). Jede und jeder kann den Quellcode ansehen.</p>
          <div class="kn-reihe"><a class="kn" href="https://github.com/open-a25/openlab" target="_blank" rel="noopener">${LL.icon('link')} Quellcode</a><a class="kn" href="#/lizenzen">Lizenzen der Bibliotheken</a></div>
          <p class="leise klein">Hinweis: OpenLab verarbeitet deine Daten auf dem Gerät. Ob die Nutzung in deiner Schule oder Hochschule erlaubt ist und Datenschutzregeln erfüllt, kann die App nicht pauschal zusagen.</p>
        </section>`;
      steuern(el);
    }
  });

  /* Gemeinsame Knöpfe der Einstellungsseiten */
  const steuern = el => {
    const p = LL.d.profil; const neu = () => { LL.merke('profil'); LL.zeigen(); };
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.modus && b.dataset.modus !== p.modus) { p.modus = b.dataset.modus; if (!LL.d.sets.some(s => s.beispiel) && await LL.bestaetigen('Beispielset dazu?', 'Möchtest du ein Beispielset mit Vokabeln zum Ausprobieren?', 'Ja, gern')) { LL.d.sets.push(LL.beispielSet(p.modus)); LL.merke('sets'); } neu(); }
      if (b.dataset.fach) { const f = b.dataset.fach; p.faecher = (p.faecher || []).includes(f) ? p.faecher.filter(x => x !== f) : [...(p.faecher || []), f]; b.setAttribute('aria-pressed', p.faecher.includes(f)); LL.merke('profil'); }
      if (b.dataset.weg) { p.module.splice(+b.dataset.weg, 1); neu(); }
      if (b.dataset.design) { p.design = b.dataset.design; LL.merke('profil'); LL.darstellung(); neu(); }
      if (b.dataset.thema) { p.darstellung = b.dataset.thema; LL.merke('profil'); LL.darstellung(); neu(); }
      if (b.hasAttribute('data-einfuehrung')) LL.einfuehrung();
      if (b.hasAttribute('data-hilfe-neu')) { LL.hilfe.zuruecksetzen(); LL.meldung('Die Erklärungen erscheinen wieder beim ersten Öffnen.', 'gut'); }
      if (b.hasAttribute('data-update-suchen')) {
        const box = el.querySelector('[data-update-box]'); b.disabled = true; b.innerHTML = `${LL.icon('wiederholen')} Suche …`;
        const r = LL.update ? await LL.update.suchen() : 'kein';
        box.innerHTML = r === 'neu' ? `<p class="ki-ok">${LL.icon('stern')} Eine neue Fassung ist bereit.</p><button class="kn haupt" data-update-jetzt>${LL.icon('laden')} Jetzt aktualisieren</button>`
          : `<p>${LL.icon('haken')} ${r === 'aktuell' ? 'Du hast die neueste Fassung.' : r === 'offline' ? 'Gerade keine Verbindung. Versuch es später noch einmal.' : 'Updates kommen von selbst, sobald die App online geöffnet wird.'}</p><button class="kn" data-update-suchen>${LL.icon('wiederholen')} Nochmal nachsehen</button>`;
      }
      if (b.hasAttribute('data-update-jetzt')) { b.disabled = true; LL.update.installieren(); }
      if (b.hasAttribute('data-alles-weg')) {
        const ok = await LL.dialog({titel: 'Wirklich alles löschen?', text: 'Alle Sets, dein Lernstand, das Fehlerheft, dein Material und die Einstellungen werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen. Tipp: Speichere vorher eine Sicherung.', knoepfe: [{text: 'Abbrechen', wert: false}, {text: 'Sicherung speichern', wert: 'sichern'}, {text: 'Alles löschen', wert: true, art: 'gefahr'}]});
        if (ok === 'sichern') { await LL.sicherungSpeichern(); return; }
        if (ok === true) { await LL.allesLoeschen(); LL.darstellung(); location.hash = '#/'; LL.zeigen(); LL.meldung('Alles gelöscht.'); }
      }
    });
    el.addEventListener('change', e => {
      if (e.target.matches('[data-klasse]')) { p.klasse = e.target.value; LL.merke('profil'); }
      if (e.target.matches('[data-studiengang]')) { p.studiengang = e.target.value.trim(); LL.merke('profil'); }
      if (e.target.matches('[data-wenig-bewegung]')) { p.wenigBewegung = e.target.checked; LL.merke('profil'); LL.darstellung(); }
      if (e.target.matches('[data-spiele]')) { p.spiele = e.target.checked; LL.merke('profil'); }
    });
    el.addEventListener('submit', e => {
      e.preventDefault();
      if (e.target.matches('[data-eigen]')) { const v = $('#e-fach', el).value.trim(); if (v) { p.faecher = [...new Set([...(p.faecher || []), v])]; neu(); } }
      if (e.target.matches('[data-modul]')) { const v = $('#e-modul', el).value.trim(); if (v) { p.module = [...new Set([...(p.module || []), v])]; neu(); } }
    });
  };

  LL.seite('lizenzen', {
    titel: 'Lizenzen', bereich: 'mehr', zurueck: 'mehr',
    zeige: el => {
      const L = [
        ['PDF.js 3.11.174', 'Mozilla', 'Apache-2.0', 'vendor/pdfjs/LICENSE', 'Liest PDF-Dateien.'],
        ['JSZip 3.10.1', 'Stuart Knightley u. a.', 'MIT (oder GPLv3)', 'vendor/jszip/LICENSE.md', 'Öffnet Word-, PowerPoint-, Excel- und OpenDocument-Dateien.'],
        ['Tesseract.js 5.1.1', 'Jerome Wu u. a.', 'Apache-2.0', 'vendor/tesseract/LICENSE.md', 'Texterkennung auf dem Gerät.'],
        ['tesseract.js-core 5.1.1', 'Google, Tesseract-Projekt', 'Apache-2.0', 'vendor/tesseract/core/LICENSE', 'Rechenkern der Texterkennung.'],
        ['Tesseract-Sprachdaten (tessdata, 4.0.0_best_int)', 'Google, Tesseract-Projekt', 'Apache-2.0', '', 'Deutsch, Englisch, Französisch, Spanisch, Italienisch, Latein, Türkisch, Portugiesisch, Niederländisch, Polnisch, Russisch, Ukrainisch, Griechisch, Arabisch.'],
        ['KaTeX 0.19.1', 'Khan Academy u. a.', 'MIT', 'vendor/katex/LICENSE', 'Zeigt Formeln sauber an.'],
        ['sql.js 1.17.0', 'sql.js-Autoren (SQLite: gemeinfrei)', 'MIT', 'vendor/sqljs/LICENSE', 'Öffnet Anki-Pakete (.apkg).'],
        ['fzstd 0.1.1', 'Arjun Barrett', 'MIT', 'vendor/fzstd/LICENSE', 'Entpackt neuere Anki-Pakete.'],
        ['Supertonic 3 (int8)', 'Supertone, Inc. (int8-Fassung: soniqo)', 'OpenRAIL-M', 'vendor/stimme/LICENSE', 'Natürliche Stimme für Lernvideos. Wird nur auf Wunsch geladen und rechnet auf dem Gerät. Die Lizenz verbietet unter anderem, damit echte Personen nachzuahmen oder zu verschweigen, dass die Stimme maschinell erzeugt ist.'],
        ['onnxruntime-web', 'Microsoft', 'MIT', 'vendor/ort/LICENSE', 'Rechenkern für die natürliche Stimme.']
      ].filter(x => !LL.claude || !/^vendor\/(stimme|ort)\//.test(x[3])); /* in Claude spricht die Claude-Stimme */
      el.innerHTML = `<section class="karte"><p>OpenLab nutzt diese freien Bibliotheken. Sie sind in der App mitgeliefert oder liegen auf der OpenLab-Seite und werden nicht von fremden Servern geladen.</p>
        <ul class="lizenzen">${L.map(([n, w, l, d, z]) => `<li><b>${esc(n)}</b><br><span class="leise">${esc(w)} · ${esc(l)}</span><br><span class="klein">${esc(z)}</span>${d ? `<br><a href="${d}" target="_blank" rel="noopener">Lizenztext</a>` : ''}</li>`).join('')}</ul>
        <p class="leise klein">Schriften: OpenLab nutzt die Systemschrift des Geräts und liefert keine eigene Schrift mit. Symbole und Bilder sind für OpenLab selbst gezeichnet.</p></section>`;
    }
  });
}
