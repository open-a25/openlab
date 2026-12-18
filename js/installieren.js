/* OpenLab – als App installieren: iPhone und iPad (Safari → Teilen → Zum Home-Bildschirm),
   Android (Chrome oder APK-Datei), PC und Mac (Chrome, Edge, Safari). Das passende Gerät wird vorausgewählt. */
'use strict';
{
  const LL = window.LL;
  const geraet = () => {
    const u = navigator.userAgent;
    if (/Android/.test(u)) return 'android';
    if (/iPad|iPhone|iPod/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'apple';
    return 'pc';
  };
  LL.geraet = geraet;
  LL.istInstalliert = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  /* kleine Zeichnungen der Symbole, die man suchen muss */
  const teilenSym = '<svg class="inst-sym" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 10H5v11h14V10h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  const plusSym = '<svg class="inst-sym" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const punkteSym = '<svg class="inst-sym" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>';
  const schritt = (nr, text) => `<li class="ki-schritt"><span class="ki-nr" aria-hidden="true">${nr}</span><div class="ki-schritt-inhalt"><p>${text}</p></div></li>`;

  LL.seite('installieren', {
    titel: 'App installieren', bereich: 'mehr', zurueck: 'mehr',
    zeige: el => {
      let wahl = geraet();
      const zeichne = () => {
        const fertig = LL.istInstalliert() || LL.apk; const angebot = LL.installAngebot && LL.installAngebot();
        el.innerHTML = `
          <section class="ki-kopf inst-kopf">
            <span class="ki-kopf-ic">${LL.logo()}</span>
            <div><h2>${fertig ? 'Läuft als App' : 'OpenLab als App'}</h2><p>${fertig ? (LL.apk ? 'Du nutzt die Android-App. Neue Fassungen findest du unter Mehr → App-Version.' : 'Du nutzt OpenLab schon vom Home-Bildschirm aus.') : 'Eigenes Symbol, ganzer Bildschirm, keine Adressleiste – und es geht auch ohne Internet.'}</p></div>
          </section>
          <div class="chips mitte" role="radiogroup">${[['apple', 'iPhone und iPad'], ['android', 'Android'], ['pc', 'PC und Mac']].map(([k, t]) => `<button class="chip" role="radio" data-geraet="${k}" aria-checked="${wahl === k}" aria-pressed="${wahl === k}">${t}</button>`).join('')}</div>
          ${wahl === 'apple' ? `
          <section class="karte">
            <h2>Auf den Home-Bildschirm</h2>
            <ol class="ki-schritte">
              ${schritt(1, 'Öffne OpenLab in <b>Safari</b>. (Ab iOS 16.4 geht es auch in Chrome und Edge über „Teilen“.)')}
              ${schritt(2, `Tippe auf <b>Teilen</b> ${teilenSym} – am iPhone unten in der Mitte, am iPad oben rechts.`)}
              ${schritt(3, `Scroll im Menü nach unten und tippe auf <b>Zum Home-Bildschirm</b> ${plusSym}.`)}
              ${schritt(4, 'Tippe oben rechts auf <b>Hinzufügen</b>. Fertig!')}
            </ol>
            <p class="inst-ergebnis">${LL.icon('stern')} OpenLab liegt jetzt auf deinem Home-Bildschirm und öffnet sich wie eine App aus dem App Store: ohne Adressleiste, im ganzen Bildschirm und auch offline.</p>
          </section>
          <aside class="tipp">${LL.icon('schloss')}<p><b>Wichtig:</b> Die App auf dem Home-Bildschirm hat ihren eigenen Speicher, getrennt von Safari. Hast du schon in Safari gelernt? Dann speichere vorher eine <a href="#/sicherung">Sicherung</a> und lade sie in der App.</p></aside>` : ''}
          ${wahl === 'android' ? `
          <section class="karte">
            <h2>Weg 1: über Chrome (empfohlen)</h2>
            ${angebot ? `<button class="kn haupt gross breit" data-installieren>${LL.icon('laden')} Jetzt installieren</button>` : ''}
            <ol class="ki-schritte">
              ${schritt(1, 'Öffne OpenLab in <b>Chrome</b>.')}
              ${schritt(2, `Tippe oben rechts auf das Menü ${punkteSym}.`)}
              ${schritt(3, 'Tippe auf <b>App installieren</b> oder <b>Zum Startbildschirm hinzufügen</b> → <b>Installieren</b>.')}
            </ol>
            <p class="inst-ergebnis">${LL.icon('stern')} Chrome baut daraus eine echte Android-App. Sie steht in der App-Liste und aktualisiert sich von selbst.</p>
          </section>
          <section class="karte">
            <h2>Weg 2: APK-Datei</h2>
            <p>Die APK enthält die ganze App und läuft ohne Internet, auch ohne Google Play.</p>
            <a class="kn breit" href="https://github.com/open-a25/openlab/releases/latest/download/OpenLab.apk" target="_blank" rel="noopener">${LL.icon('laden')} APK herunterladen</a>
            <ol class="ki-mini">
              <li>Datei <b>OpenLab.apk</b> öffnen.</li>
              <li>Android fragt, ob Chrome Apps installieren darf: <b>Einstellungen</b> → <b>Zulassen</b>.</li>
              <li><b>Installieren</b> tippen. Play Protect warnt vielleicht, weil die App nicht aus dem Play Store kommt – „Trotzdem installieren“.</li>
            </ol>
            <p class="leise klein">Die APK-App hat ihren eigenen Speicher. Daten nimmst du mit einer <a href="#/sicherung">Sicherung</a> mit. Neue Fassungen gibt es als neue APK an derselben Stelle.</p>
          </section>` : ''}
          ${wahl === 'pc' ? `
          <section class="karte">
            <h2>Chrome oder Edge</h2>
            ${angebot ? `<button class="kn haupt gross breit" data-installieren>${LL.icon('laden')} Jetzt installieren</button>` : ''}
            <ol class="ki-schritte">
              ${schritt(1, `Klick in der Adressleiste rechts auf das Symbol <b>Installieren</b> ${plusSym}.`)}
              ${schritt(2, 'Oder: Menü → <b>Streamen, speichern und teilen</b> → <b>OpenLab installieren</b> (Edge: <b>Apps</b> → <b>Diese Website als App installieren</b>).')}
            </ol>
          </section>
          <section class="karte">
            <h2>Safari am Mac</h2>
            <ol class="ki-schritte">
              ${schritt(1, 'Ab macOS Sonoma: Menü <b>Ablage</b> → <b>Zum Dock hinzufügen</b>.')}
              ${schritt(2, 'OpenLab liegt danach im Dock und öffnet sich in einem eigenen Fenster.')}
            </ol>
          </section>` : ''}`;
      };
      el.addEventListener('click', async ev => {
        const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.geraet) { wahl = b.dataset.geraet; zeichne(); }
        if (b.hasAttribute('data-installieren')) {
          const a = LL.installAngebot && LL.installAngebot(); if (!a) return;
          a.prompt(); const r = await a.userChoice; LL.installFrei();
          if (r.outcome === 'accepted') LL.meldung('OpenLab wird installiert.', 'gut'); zeichne();
        }
      });
      zeichne();
    }
  });
}
