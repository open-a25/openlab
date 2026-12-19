/* OpenLab – Klausurgenerator (Schule: Übungs-Klassenarbeit).
   Schritt 1 Klausurprofil (aus Altklausuren oder selbst eingestellt), Schritt 2 Themenplan mit Gewichtung,
   Schritt 3 neue Übungsklausur über Lerncode oder Claude, mit zweitem Prüfdurchgang.
   Schreiben unter Zeit (tippen, mit der Hand, auf Papier mit Foto) oder als PDF drucken, Lösungen getrennt.
   Danach selbst mit dem Punkteschema auswerten – keine Note. Fehler wandern ins Fehlerheft.
   Altklausuren: nach Themen ordnen, unter Zeit üben, häufige Themen zeigen (keine Vorhersage). */
'use strict';
{
  const LL = window.LL, {esc, neueId, mehrzahl, glatt, datum, $, $$} = LL.u;
  const ex = () => LL.ex;
  const KL = () => LL.t('Klassenarbeit', 'Klausur');
  const STUFEN = [['grundlagen', 'Grundlagen'], ['klausur', () => LL.t('Wie die Arbeit', 'Klausurniveau')], ['schwer', () => LL.t('Schwerer als die Arbeit', 'Schwerer als die Klausur')]];
  const stufeName = k => { const s = STUFEN.find(x => x[0] === k); return s ? (typeof s[1] === 'function' ? s[1]() : s[1]) : ''; };
  const GEWICHT = [[0, 'nicht'], [1, 'normal'], [2, 'wichtig'], [3, 'sehr wichtig']];
  const profilVon = p => p.klausurProfil || (p.klausurProfil = {zeit: LL.schule() ? 45 : 90, punkte: LL.schule() ? 30 : 60, typen: [], operatoren: [], schwierigkeit: '', wissen: LL.schule() ? 50 : 40, aufbau: '', quelle: 'selbst'});
  const gewicht = th => th.gewicht == null ? 1 : th.gewicht;
  const summe = kl => kl.aufgaben.reduce((s, a) => s + (+a.punkte || 0), 0);
  const HINWEIS = () => `<p class="hinweis-klein">${LL.icon('gluehbirne')} ${LL.t('Das ist eine Übungsarbeit, keine Vorhersage. Alte Arbeiten nur verwenden, wenn du sie nutzen darfst.', 'Das ist eine Übungsklausur, keine Vorhersage. Altklausuren nur verwenden, wenn du sie nutzen darfst.')}</p>`;

  /* ---------- Prompts ---------- */
  const fuer = o => o.schule ? `eine Schülerin oder einen Schüler${o.klasse ? ` der Klasse ${o.klasse}` : ''}${o.fach ? `, Fach ${o.fach}` : ''}. Schreib klar und passend zur Klassenstufe` : `Studierende${o.fach ? `, Modul „${o.fach}“` : ''}`;
  const material = o => o.text ? `MATERIAL: steht unten zwischen MATERIAL-ANFANG und MATERIAL-ENDE (Text aus ${o.dateien.join(', ')}; Bilder und Diagramme fehlen).`
    : o.dateien.length ? `MATERIAL: die angehängte${o.dateien.length > 1 ? 'n' : ''} Datei${o.dateien.length > 1 ? 'en' : ''}: ${o.dateien.join(', ')}.` : 'MATERIAL: die Dateien, die an diese Nachricht angehängt sind (Skript, Folien, Mitschrift).';
  const ende = o => o.text ? `\n\nMATERIAL-ANFANG\n${o.text}\nMATERIAL-ENDE` : '';
  const formatRegel = 'Antworte nur mit dem Lerncode in einem Codeblock, ohne Text davor oder danach. Blöcke beginnen mit [name], jede Angabe in einer eigenen Zeile als „schlüssel: wert“, mehrere Werte als mehrere Zeilen mit demselben Schlüssel. Die letzte Zeile ist ENDE. Wird es zu lang, hör nach einer vollständigen Aufgabe auf und schreib „ENDE TEIL“.';
  const AUFGABE_FORMAT = `[aufgabe]
nr: 1
thema: genau ein Thema aus dem Themenplan
typ: rechnen | offen | mc | fall | begruenden | vergleichen | fehler
punkte: 6
text: vollständiger Aufgabentext mit allen nötigen Angaben
richtig: (nur bei mc) richtige Antwort
falsch: (nur bei mc) plausible falsche Antwort
loesung: vollständige Musterlösung, bei Rechnungen mit Rechenweg
schema: 2 P: wofür es Punkte gibt
schema: 4 P: wofür es weitere Punkte gibt
typischer_fehler: ein häufiger Fehler bei dieser Aufgabe
quelle: datei.pdf, Seite 3
niveau: grundlagen | klausur | schwer`;

  const klausurPrompt = (o, a) => {
    const p = ex().von(a.ziel.pid); const pr = profilVon(p); const stufe = a.opt.stufe || 'klausur';
    const plan = p.themen.map(th => `- ${th.titel}: ${GEWICHT.find(g => g[0] === gewicht(th))[1]}${gewicht(th) ? '' : ' (nicht abfragen)'}`).join('\n');
    const alt = p.aufgaben.filter(x => x.alt).slice(0, 25);
    return `Du erstellst eine neue Übungs${LL.t('-Klassenarbeit', 'klausur')} für die App OpenLab.

FÜR: ${fuer(o)}.
${material(o)}

PROFIL (so soll sie aussehen):
- Bearbeitungszeit: ${pr.zeit || '?'} Minuten, Gesamtpunkte: ${pr.punkte || '?'}
${pr.typen.length ? `- Aufgabentypen: ${pr.typen.join('; ')}\n` : ''}${pr.operatoren.length ? `- Operatoren: ${pr.operatoren.join(', ')}\n` : ''}- Verhältnis Wissen zu Anwendung: etwa ${pr.wissen || 40} zu ${100 - (pr.wissen || 40)}
${pr.schwierigkeit ? `- Schwierigkeit: ${pr.schwierigkeit}\n` : ''}${pr.aufbau ? `- Aufbau: ${pr.aufbau.replace(/\n/g, ' ')}\n` : ''}
STUFE: ${stufe === 'grundlagen' ? 'Grundlagen – leichter als die echte Prüfung, wichtigste Begriffe und einfache Anwendungen' : stufe === 'schwer' ? 'schwerer als die echte Prüfung – Transfer, mehrere Schritte, ungewohnte Fälle' : 'genau das Niveau der echten Prüfung'}.

THEMENPLAN (Gewichtung, verteile die Punkte entsprechend):
${plan || '- (keine Themen angegeben: verteile gleichmäßig über das Material)'}
${alt.length ? `\nSO SAHEN AUFGABEN IN ALTKLAUSUREN AUS (nur als Stilvorbild, NICHT übernehmen):\n${alt.map(x => `- ${String(x.frage || '').replace(/\n/g, ' ').slice(0, 160)}`).join('\n')}\n` : ''}
REGELN
1. Neue Aufgaben im gleichen Stil und Niveau. Keine Aufgabe aus einer Altklausur kopieren oder nur leicht abwandeln.
2. Nicht nur Definitionen abfragen: anwenden, vergleichen, begründen${o.schule ? '' : ', rechnen, Fälle lösen'} und Fehler finden. Falsche Antworten bei Multiple Choice müssen plausibel sein.
3. Jede Aufgabe hat Punkte, eine Musterlösung, ein Punkteschema (Summe = Punkte der Aufgabe), mindestens einen typischen Fehler und die Fundstelle im Material.
4. Die Summe aller Punkte ist ${pr.punkte || 'passend zur Zeit'}. Die Aufgaben sind in ${pr.zeit || 'der Zeit'} Minuten machbar.
5. Nur Inhalte aus dem Material. Fehlt für ein Thema Material, schreib einen Block [hinweis] mit „text: …“.
6. Prüf am Ende selbst: Stimmen Lösungen, Rechnungen und Punktsummen? Ist jede Aufgabe eindeutig? Wenn du dir nicht sicher bist, schreib bei der Aufgabe „unsicher: kurzer Grund“.
7. Keine Namen von echten Personen, keine privaten Daten.
8. ${formatRegel}

FORMAT (Lerncode Version ${LL.lc.VERSION}):
\`\`\`
LERNCODE ${LL.lc.VERSION}
art: klausur
titel: ${LL.t('Übungsarbeit', 'Übungsklausur')} ${String(p.titel).replace(/^Beispiel:\s*/, '').replace(/[\n\r]/g, ' ')}
zeit: ${pr.zeit || 90}
punkte: ${pr.punkte || 60}

${AUFGABE_FORMAT}

ENDE
\`\`\`${ende(o)}`;
  };
  const altPrompt = (o, a) => {
    const p = ex().von(a.ziel.pid);
    return `Analysiere die Altklausur${o.dateien.length > 1 ? 'en' : ''} für die App OpenLab.

FÜR: ${fuer(o)}.
${material(o)}

AUFTRAG
1. Bestimme das Klausurprofil: Bearbeitungszeit, Gesamtpunkte, Aufgabentypen mit ungefährem Anteil, Operatoren (z. B. nennen, erklären, berechnen, begründen), Schwierigkeit, Verhältnis Wissen zu Anwendung und Aufbau.
2. Übernimm jede Aufgabe einzeln als [aufgabe]: mit Punkten, Text und Thema. ${p && p.themen.length ? `Nutze diese Themennamen, wenn sie passen: ${p.themen.map(t => t.titel).join('; ')}.` : 'Benenne Themen kurz und einheitlich.'}
3. Eine Lösung nur, wenn sie in der Vorlage steht. Erfinde keine. Sonst: „loesung: (keine Lösung in der Vorlage)“.
4. Gib bei jeder Aufgabe die Fundstelle an (Datei und Seite).
5. Keine Namen von Personen, keine privaten Daten (z. B. Namen von Lehrenden).
6. ${formatRegel}

FORMAT (Lerncode Version ${LL.lc.VERSION}):
\`\`\`
LERNCODE ${LL.lc.VERSION}
art: altklausur
titel: Name der Altklausur, z. B. Klausur WS 2024

[profil]
zeit: 90
punkte: 60
aufgabentyp: Rechenaufgaben, etwa 40 %
aufgabentyp: offene Fragen, etwa 30 %
operator: berechnen, erklären, begründen
schwierigkeit: kurze Einschätzung
wissen: 40 zu 60
aufbau: kurze Beschreibung des Aufbaus

[aufgabe]
nr: 1a
thema: Thema
typ: rechnen | offen | mc | fall
punkte: 6
text: Aufgabentext wie in der Vorlage
loesung: (keine Lösung in der Vorlage)
quelle: altklausur.pdf, Seite 2

ENDE
\`\`\`${ende(o)}`;
  };
  LL.kl = {};
  LL.kl.pruefPrompt = (p, kl) => { const mt = LL.lc.pakete((p.material || []).filter(id => LL.d.material.some(m => m.id === id)), 1e9).map(x => x.text).join('\n\n').slice(0, 60000); return `Prüfe diese ${LL.t('Übungsarbeit', 'Übungsklausur')} gründlich, als zweite Person:
- Rechne jede Lösung nach. Stimmt die Musterlösung? Stimmt sie mit dem Material überein?
- Stimmt jedes Punkteschema (Summe = Punkte der Aufgabe)? Stimmt die Gesamtsumme (${profilVon(p).punkte || summe(kl)})?
- Ist jede Aufgabe eindeutig lösbar? Ist bei Multiple Choice genau das Richtige als richtig markiert, und sind die falschen Antworten plausibel?
- Ist eine Aufgabe nur eine Kopie aus einer Altklausur? Dann ersetze sie durch eine neue.

Gib danach die ganze ${KL()} wieder als Lerncode zurück, mit allen Korrekturen. Schreib „unsicher: kurzer Grund“ nur bei Aufgaben, bei denen du einen konkreten Fehler gefunden und korrigiert hast oder einen konkreten Zweifel hast. Bei allen anderen Aufgaben lass „unsicher“ weg.
${mt ? 'Das Material steht unten zwischen MATERIAL-ANFANG und MATERIAL-ENDE.' : 'Falls dir das Material fehlt: Prüf trotzdem Rechnungen, Punkte und Eindeutigkeit. Fehlendes Material allein ist kein Grund für „unsicher“.'}
${formatRegel}

${LL.lc.schreibeKlausur(kl, {fach: p.bereich})}${mt ? `\n\nMATERIAL-ANFANG\n${mt}\nMATERIAL-ENDE` : ''}`; };

  /* ---------- Vorschau für Klausur- und Altklausur-Codes ---------- */
  const aufgabeZeile = (a, i) => `<li class="kl-a ${a.aus ? 'aus' : ''}"><label class="lc-haken"><input type="checkbox" data-an="${i}" ${a.aus ? '' : 'checked'}></label>
    <span class="lc-text"><b>${esc(a.nr ? a.nr + '. ' : '')}${esc(String(a.text).split('\n')[0].slice(0, 140))}</b><small class="leise">${a.punkte} P · ${esc(a.themaTitel || 'ohne Thema')}${a.quelle ? ' · ' + LL.ex.quelleText(a.quelle) : ''}</small>
    ${a.unsicher ? `<small class="warn-text">${LL.icon('auge')} Unsicher: ${esc(a.unsicher)}</small>` : ''}</span><button class="kn-icon klein" data-ed="${i}" aria-label="Bearbeiten">${LL.icon('bearbeiten')}</button></li>`;
  const vorschau = (el, a) => {
    const p = ex().von(a.ziel.pid);
    if (!p) { el.innerHTML = `<div class="karte"><p>Die ${LL.t('Arbeit', 'Prüfung')} zu diesem Auftrag gibt es nicht mehr.</p><a class="kn" href="#/lerncode">Zurück</a></div>`; return; }
    const alt = a.art === 'altklausur';
    const eintraege = () => a.teile.flatMap(t => t.eintraege).filter(e => !e.gespeichert);
    const zeichne = () => {
      const roh = eintraege(); const aus = LL.lc.umwandeln({eintraege: roh.filter(e => e.ok)}, a.matIds);
      const okAufg = roh.filter(e => e.ok && e.block === 'aufgabe');
      aus.klausur.forEach((x, i) => { x.aus = okAufg[i].aus; x._e = okAufg[i]; });
      const gew = aus.klausur.filter(x => !x.aus); const pkt = gew.reduce((s, x) => s + x.punkte, 0); const pr = profilVon(p);
      const themen = new Map(); gew.forEach(x => themen.set(glatt(x.themaTitel), (themen.get(glatt(x.themaTitel)) || 0) + x.punkte));
      const fehlt = alt ? [] : p.themen.filter(t => gewicht(t) > 0 && !themen.has(glatt(t.titel)));
      const kaputt = roh.filter(e => !e.ok); const unsicher = gew.filter(x => x.unsicher).length;
      el.innerHTML = `
        ${HINWEIS()}
        <section class="karte"><h2>${alt ? 'Altklausur' : LL.t('Neue Übungsarbeit', 'Neue Übungsklausur')}: ${mehrzahl(gew.length, 'Aufgabe', 'Aufgaben')}, ${pkt} Punkte</h2>
          ${!alt && pr.punkte && pkt !== pr.punkte ? `<p class="warn-box klein">${LL.icon('auge')} Das Profil sieht ${pr.punkte} Punkte vor, hier sind es ${pkt}.</p>` : ''}
          ${unsicher ? `<p class="warn-box klein">${LL.icon('auge')} ${mehrzahl(unsicher, 'Aufgabe ist', 'Aufgaben sind')} als unsicher markiert. Schau sie dir genau an.</p>` : ''}
          ${fehlt.length ? `<p class="klein"><b>Nicht abgedeckt:</b> ${fehlt.map(t => esc(t.titel)).join(', ')}</p>` : ''}
          ${aus.hinweise.length ? `<div class="warn-box klein"><b>Die KI meldet:</b> ${aus.hinweise.map(esc).join(' · ')}</div>` : ''}
          ${alt && aus.profil ? `<p class="klein"><b>Erkanntes Profil:</b> ${[aus.profil.zeit ? aus.profil.zeit + ' Min.' : '', aus.profil.punkte ? aus.profil.punkte + ' Punkte' : '', aus.profil.typen.join('; '), aus.profil.operatoren.join(', ')].filter(Boolean).map(esc).join(' · ')}</p>` : ''}
          <p class="leise klein">${LL.icon('auge')} ${LL.t('Die KI kann sich irren. Prüf Lösungen und Punkte.', 'KI-Inhalte prüfen, besonders Lösungen und Punkte.')}</p>
        </section>
        ${!alt ? `<section class="karte"><h2>Zweiter Prüfdurchgang</h2><p class="leise klein">Eine KI kontrolliert Lösungen, Punktsummen und Eindeutigkeit. Unsichere Aufgaben werden markiert. ${a.geprueft ? '<b>Schon geprüft.</b>' : 'Sehr empfohlen.'}</p>
          <div class="kn-reihe"><button class="kn" data-pruefprompt>${LL.icon('einfuegen')} Prüf-Prompt kopieren</button><button class="kn" data-pruefantwort>${LL.icon('laden')} Geprüfte Fassung einfügen</button>${LL.ki && LL.ki.bereit() ? `<button class="kn" data-pruefki>${LL.icon('blitz')} Mit KI prüfen</button>` : ''}</div></section>` : ''}
        <section class="karte"><h2>Aufgaben</h2><ul class="lc-liste">${aus.klausur.map(aufgabeZeile).join('')}</ul></section>
        ${kaputt.length ? `<section class="karte"><h2>Unvollständig</h2><ul class="lc-liste">${kaputt.map(e => `<li class="lc-zeile"><span></span><span class="lc-text"><b>${esc(LL.lc.kurz(e) || LL.lc.BNAME[e.block])}</b><small class="schlecht">${esc(e.grund)}</small></span><button class="kn-icon klein" data-edroh="${e.id}" aria-label="Bearbeiten">${LL.icon('bearbeiten')}</button></li>`).join('')}</ul></section>` : ''}
        <div class="unten-fest"><a class="kn" href="#/auftrag/${a.id}">Zurück</a><button class="kn haupt gross" data-speichern ${gew.length ? '' : 'disabled'}>${alt ? LL.t('In die Arbeit übernehmen', 'In die Prüfung übernehmen') : 'Speichern'}</button></div>`;
      el._aus = aus;
    };
    el.addEventListener('change', e => { if (e.target.dataset.an != null) { el._aus.klausur[+e.target.dataset.an]._e.aus = !e.target.checked; LL.merke('auftraege'); zeichne(); } });
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ed != null) { if (await LL.lc.bearbeiten(el._aus.klausur[+b.dataset.ed]._e)) { LL.merke('auftraege'); zeichne(); } }
      if (b.dataset.edroh) { const x = eintraege().find(y => y.id === b.dataset.edroh); if (await LL.lc.bearbeiten(x)) { LL.merke('auftraege'); zeichne(); } }
      if (b.hasAttribute('data-pruefprompt')) { const kl = {titel: (a.kopf && a.kopf.titel) || 'Übungsklausur', aufgaben: el._aus.klausur.filter(x => !x.aus)}; LL.kiWeiter(LL.kl.pruefPrompt(p, kl), 'Prüf-Prompt'); }
      if (b.hasAttribute('data-pruefantwort') || b.hasAttribute('data-pruefki')) {
        let text;
        if (b.hasAttribute('data-pruefki')) { const kl = {titel: (a.kopf && a.kopf.titel) || 'Übungsklausur', aufgaben: el._aus.klausur.filter(x => !x.aus)}; text = await LL.ki.senden(LL.kl.pruefPrompt(p, kl), {zweck: 'Prüfdurchgang der Übungsklausur', ausgabe: 8000}); }
        else text = await LL.u.einfuegen?.('Geprüfte Fassung einfügen');
        if (!text) return;
        const erg = LL.lc.lesen(text); if (!erg.eintraege.some(x => x.block === 'aufgabe')) { LL.dialog({titel: 'Keine Aufgaben gefunden', text: 'In der Antwort steht keine Klausur im Lerncode. Bitte die KI, die ganze Klausur als Lerncode zurückzugeben.'}); return; }
        if (!erg.vollstaendig) { const ok = await LL.bestaetigen('Antwort unvollständig', 'Die geprüfte Fassung hört mitten drin auf. Trotzdem übernehmen? Dann fehlen die letzten Aufgaben.', 'Trotzdem übernehmen'); if (!ok) return; }
        /* Die geprüfte Fassung ersetzt die bisherige */
        a.teile.forEach(t => { t.eintraege = t.eintraege.filter(x => x.gespeichert); });
        erg.eintraege.forEach(x => { x.id = neueId(); a.teile[0].eintraege.push(x); }); a.geprueft = true; LL.merke('auftraege'); zeichne();
        LL.meldung('Geprüfte Fassung übernommen.', 'gut');
      }
      if (b.hasAttribute('data-speichern')) {
        const aus = el._aus; const gew = aus.klausur.filter(x => !x.aus);
        if (alt) {
          if (aus.profil) { const pr = profilVon(p); Object.assign(pr, Object.fromEntries(Object.entries(aus.profil).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length)))); if (typeof pr.wissen === 'string') pr.wissen = parseInt(pr.wissen, 10) || 40; pr.quelle = 'altklausur'; }
          const quellName = x => (x.quelle && (x.quelle.m ? (LL.d.material.find(m => m.id === x.quelle.m) || {}).name : x.quelle.t.split(',')[0])) || (a.kopf && a.kopf.titel) || 'Altklausur';
          LL.lc.inPruefung(p, {themen: [], aufgaben: gew.map(x => x.optionen ? {id: x.id, typ: 'mc', themaTitel: x.themaTitel, frage: x.text, optionen: x.optionen, erklaerung: x.loesung, quelle: x.quelle, alt: quellName(x), punkte: x.punkte}
            : {id: x.id, typ: 'offen', themaTitel: x.themaTitel, frage: x.text, stichpunkte: x.schema.map(s => s.text).filter(Boolean), loesung: /keine Lösung/i.test(x.loesung) ? '' : x.loesung, quelle: x.quelle, alt: quellName(x), punkte: x.punkte})}, a.matIds);
        } else {
          p.klausuren = p.klausuren || [];
          p.klausuren.push({id: neueId(), titel: (a.kopf && a.kopf.titel) || `${LL.t('Übungsarbeit', 'Übungsklausur')} ${p.klausuren.length + 1}`, erstellt: Date.now(), stufe: a.opt.stufe || 'klausur', zeit: profilVon(p).zeit, geprueft: !!a.geprueft, versuche: [],
            aufgaben: gew.map(x => { const y = Object.assign({}, x); delete y._e; delete y.aus; delete y.lc; return y; })});
        }
        a.teile.forEach(t => t.eintraege.forEach(x => { x.gespeichert = true; })); LL.d.auftraege = LL.d.auftraege.filter(x => x !== a);
        LL.merke('pruefungen', 'auftraege'); LL.meldung('Gespeichert.', 'gut'); LL.gehe('klausur/' + p.id);
      }
    });
    zeichne();
  };
  LL.lcArten.klausur = {prompt: klausurPrompt, vorschau};
  LL.lcArten.altklausur = {prompt: altPrompt, vorschau};

  /* ---------- Übersicht: Klausurgenerator einer Prüfung ---------- */
  LL.seite('klausur/', {
    titel: () => LL.t('Übungsarbeit', 'Klausurgenerator'), bereich: 'pruefungen', zurueck: a => 'pruefung/' + a[0], hilfe: 'klausur',
    zeige: (el, [pid]) => {
      const p = ex().von(pid); if (!p) { LL.gehe('pruefungen', true); return; }
      const st = {stufe: 'klausur', wie: 'datei'};
      const zeichne = () => {
        const pr = profilVon(p); const kl = (p.klausuren || []).slice().reverse(); const letzte = kl[0];
        const proThema = new Map(); if (letzte) letzte.aufgaben.forEach(a => proThema.set(glatt(a.themaTitel), (proThema.get(glatt(a.themaTitel)) || 0) + 1));
        const alt = p.aufgaben.filter(a => a.alt); const altQuellen = [...new Set(alt.map(a => a.alt))];
        const haeufig = p.themen.map(t => ({t, n: new Set(alt.filter(a => a.thema === t.id).map(a => a.alt)).size, pk: alt.filter(a => a.thema === t.id).reduce((s, a) => s + (+a.punkte || 0), 0)})).filter(x => x.n).sort((x, y) => y.n - x.n || y.pk - x.pk);
        const mat = (p.material || []).filter(id => LL.d.material.some(m => m.id === id));
        el.innerHTML = `${HINWEIS()}
          <section class="karte"><div class="karte-kopf"><h2>1. ${LL.t('So sieht die Arbeit aus', 'Klausurprofil')}</h2><a class="kn klein" href="#/klausur-profil/${p.id}">${LL.icon('bearbeiten')} Ändern</a></div>
            <p>${pr.zeit || '?'} Minuten · ${pr.punkte || '?'} Punkte${LL.schule() ? '' : ` · Wissen zu Anwendung etwa ${pr.wissen || 40} : ${100 - (pr.wissen || 40)}`}</p>
            ${pr.typen.length ? `<p class="klein">${pr.typen.map(esc).join(' · ')}</p>` : ''}${pr.operatoren.length && !LL.schule() ? `<p class="klein leise">Operatoren: ${pr.operatoren.map(esc).join(', ')}</p>` : ''}
            <p class="leise klein">${pr.quelle === 'altklausur' ? 'Bestimmt aus Altklausuren, von dir änderbar.' : 'Selbst eingestellt.'}</p>
            ${LL.schule() ? '' : `<a class="kn" href="#/lerncode-neu/${p.id}/altklausur">${LL.icon('lupe')} Aus Altklausur bestimmen</a>`}
          </section>
          <section class="karte"><h2>2. Themenplan</h2><p class="leise klein">${LL.t('Was soll drankommen und wie wichtig ist es?', 'Gewichtung je Thema. „nicht“ = wird nicht abgefragt.')}</p>
            ${p.themen.length ? p.themen.map(t => { const n = proThema.get(glatt(t.titel)) || 0; const imMat = (t.quellen && t.quellen.length) || (t.stichpunkte && t.stichpunkte.length) || p.aufgaben.some(a => a.thema === t.id); return `<div class="einsch-zeile"><b translate="no">${esc(t.titel)}</b>
              <div class="chips">${GEWICHT.map(([g, n2]) => `<button class="chip klein" data-gewicht="${t.id}" data-g="${g}" aria-pressed="${gewicht(t) === g}">${n2}</button>`).join('')}</div>
              <small class="leise">${imMat ? '' : 'Noch kein Material oder Stichpunkt zu diesem Thema. '}${letzte ? (gewicht(t) && !n ? '<span class="schlecht">fehlt in der letzten Übungsklausur</span>' : n ? `${mehrzahl(n, 'Aufgabe', 'Aufgaben')} in der letzten Übungsklausur` : '') : ''}</small></div>`; }).join('') : `<p>Noch keine Themen. <a href="#/pruefung-bearbeiten/${p.id}">Themen anlegen</a> oder mit dem <a href="#/lerncode-neu/${p.id}">Lerncode</a> füllen.</p>`}
          </section>
          <section class="karte"><h2>${LL.t('3. Neue Übungsarbeit', '3. Neue Übungsklausur')}</h2>
            <div class="chips" role="group">${STUFEN.map(([k, t]) => `<button class="chip" data-stufe="${k}" aria-pressed="${st.stufe === k}">${typeof t === 'function' ? t() : t}</button>`).join('')}</div>
            ${mat.length ? `<div class="chips" role="group"><button class="chip" data-wie="datei" aria-pressed="${st.wie === 'datei'}">Dateien in der KI anhängen</button><button class="chip" data-wie="text" aria-pressed="${st.wie === 'text'}">Text aus der App mitkopieren</button></div>` : `<p class="leise klein">Kein Material in dieser ${LL.t('Arbeit', 'Prüfung')}. Hänge die Dateien direkt in der KI an.</p>`}
            <button class="kn haupt gross" data-neu>${LL.icon('test')} Erstellen</button>
            <p class="leise klein">Du bekommst einen Prompt für deine KI${LL.ki && LL.ki.bereit() ? ' oder lässt die App die KI direkt fragen' : ''}. Danach empfiehlt sich der zweite Prüfdurchgang.</p></section>
          ${kl.length ? `<h2 class="abschnitt">${LL.t('Deine Übungsarbeiten', 'Deine Übungsklausuren')}</h2>${kl.map(k => { const v = (k.versuche || []).filter(x => x.fertig); const l = v[v.length - 1]; return `<section class="karte"><div class="karte-kopf"><h3 translate="no">${esc(k.titel)}</h3>${k.geprueft ? `<span class="marke-klein gut">${LL.icon('haken')} geprüft</span>` : ''}</div>
            <p class="leise klein">${mehrzahl(k.aufgaben.length, 'Aufgabe', 'Aufgaben')} · ${summe(k)} Punkte · ${k.zeit || '?'} Min. · ${esc(stufeName(k.stufe))} · ${datum(k.erstellt)}${l ? ` · zuletzt ${l.erreicht} von ${summe(k)} Punkten` : ''}</p>
            <div class="kn-reihe"><a class="kn haupt" href="#/kl-schreiben/${p.id}/${k.id}">${LL.icon('stift')} Schreiben</a><a class="kn" href="#/kl-druck/${p.id}/${k.id}/aufgaben">${LL.icon('datei')} Drucken</a>${v.length ? `<a class="kn" href="#/kl-auswerten/${p.id}/${k.id}/${l.id}">Letzte Auswertung</a>` : ''}<button class="kn gefahr klein" data-kl-weg="${k.id}" aria-label="Löschen">${LL.icon('muell')}</button></div></section>`; }).join('')}` : ''}
          ${alt.length ? `<section class="karte"><h2>Altklausuren</h2><p class="leise klein">${mehrzahl(alt.length, 'Aufgabe', 'Aufgaben')} aus ${mehrzahl(altQuellen.length, 'Altklausur', 'Altklausuren')}. Häufigkeit ist keine Vorhersage.</p>
            ${haeufig.length ? `<p class="feld-titel">Häufige Themen</p><ul class="haeufig">${haeufig.map(x => `<li><span>${esc(x.t.titel)}</span><span class="balken-mini"><span style="width:${x.n / altQuellen.length * 100}%"></span></span><small>in ${x.n} von ${altQuellen.length}${x.pk ? ` · ${x.pk} P` : ''}</small></li>`).join('')}</ul>` : ''}
            <a class="kn" href="#/pueben/${p.id}~alt/probe">${LL.icon('uhr')} Altklausur-Aufgaben unter Zeit üben</a></section>` : ''}`;
      };
      el.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.gewicht) { const t = ex().thema(p, b.dataset.gewicht); t.gewicht = +b.dataset.g; LL.merke('pruefungen'); zeichne(); }
        if (b.dataset.stufe) { st.stufe = b.dataset.stufe; zeichne(); }
        if (b.dataset.wie) { st.wie = b.dataset.wie; zeichne(); }
        if (b.dataset.klWeg && await LL.bestaetigen('Übungsklausur löschen?', 'Die Aufgaben und deine Auswertungen dazu werden gelöscht.', 'Löschen', 'gefahr')) { p.klausuren = p.klausuren.filter(k => k.id !== b.dataset.klWeg); LL.merke('pruefungen'); zeichne(); }
        if (b.hasAttribute('data-neu')) {
          if (!p.themen.some(t => gewicht(t) > 0) && p.themen.length) { LL.meldung('Im Themenplan ist kein Thema ausgewählt.', 'warn'); return; }
          const mat = (p.material || []).filter(id => LL.d.material.some(m => m.id === id));
          const a = {id: neueId(), art: 'klausur', erstellt: Date.now(), titel: `${LL.t('Übungsarbeit', 'Übungsklausur')}: ${p.titel}`, fach: p.bereich, opt: {stufe: st.stufe}, matIds: mat, ziel: {pid: p.id}, teile: []};
          if (mat.length && st.wie === 'text') { const t = LL.lc.pakete(mat, 400000).map(x => x.text).join('\n\n'); a.teile.push({id: neueId(), name: 'Material als Text', dateien: mat.map(id => LL.d.material.find(m => m.id === id).name), text: t, status: 'offen', eintraege: []}); }
          else a.teile.push({id: neueId(), name: mat.length ? LL.t('Alle Dateien der Arbeit', 'Alle Dateien der Prüfung') : 'Deine Dateien', dateien: mat.map(id => LL.d.material.find(m => m.id === id).name), status: 'offen', eintraege: []});
          LL.d.auftraege.push(a); LL.merke('auftraege'); LL.gehe('auftrag/' + a.id);
        }
      });
      zeichne();
    }
  });

  /* ---------- Profil bearbeiten ---------- */
  LL.seite('klausur-profil/', {
    titel: () => LL.t('So sieht die Arbeit aus', 'Klausurprofil'), bereich: 'pruefungen', zurueck: a => 'klausur/' + a[0],
    zeige: (el, [pid]) => {
      const p = ex().von(pid); if (!p) { LL.gehe('pruefungen', true); return; } const pr = profilVon(p);
      el.innerHTML = `<section class="karte">
        <div class="feld-reihe"><label class="feld"><span>Zeit (Minuten)</span><input type="number" min="5" max="600" data-f="zeit" value="${pr.zeit || ''}"></label><label class="feld"><span>Punkte</span><input type="number" min="1" max="1000" data-f="punkte" value="${pr.punkte || ''}"></label></div>
        <label class="feld"><span>Aufgabentypen (einer pro Zeile, gern mit Anteil)</span><textarea rows="4" data-f="typen" placeholder="${LL.t('Lückentext&#10;Beschriften&#10;Erklären', 'Rechenaufgaben, etwa 40 %&#10;Offene Fragen, etwa 30 %&#10;Multiple Choice, etwa 30 %')}">${esc(pr.typen.join('\n'))}</textarea></label>
        ${LL.schule() ? '' : `<label class="feld"><span>Operatoren (mit Komma)</span><input data-f="operatoren" value="${esc(pr.operatoren.join(', '))}" placeholder="nennen, erklären, berechnen, begründen, beurteilen"></label>
        <label class="feld"><span>Wissen zu Anwendung: <b data-wissen-text>${pr.wissen || 40} : ${100 - (pr.wissen || 40)}</b></span><input type="range" min="0" max="100" step="10" data-f="wissen" value="${pr.wissen || 40}"></label>`}
        <label class="feld"><span>Schwierigkeit</span><input data-f="schwierigkeit" value="${esc(pr.schwierigkeit || '')}" placeholder="${LL.t('z. B. mittel', 'z. B. hoch, viel Transfer')}"></label>
        <label class="feld"><span>Aufbau</span><textarea rows="3" data-f="aufbau" placeholder="z. B. Teil A Wissen, Teil B Anwendung">${esc(pr.aufbau || '')}</textarea></label>
        <div class="kn-reihe"><button class="kn haupt gross" data-speichern>Speichern</button></div></section>`;
      el.addEventListener('input', e => { if (e.target.dataset.f === 'wissen') $('[data-wissen-text]', el).textContent = `${e.target.value} : ${100 - e.target.value}`; });
      $('[data-speichern]', el).onclick = () => {
        const v = k => { const x = $(`[data-f="${k}"]`, el); return x ? x.value : null; };
        pr.zeit = Math.max(5, Math.min(600, +v('zeit') || pr.zeit)); pr.punkte = Math.max(1, Math.min(1000, +v('punkte') || pr.punkte));
        pr.typen = v('typen').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12); if (v('operatoren') != null) pr.operatoren = v('operatoren').split(',').map(x => x.trim()).filter(Boolean).slice(0, 20);
        if (v('wissen') != null) pr.wissen = +v('wissen'); pr.schwierigkeit = v('schwierigkeit').trim(); pr.aufbau = v('aufbau').trim(); pr.quelle = pr.quelle || 'selbst';
        LL.merke('pruefungen'); LL.meldung('Gespeichert.', 'gut'); LL.gehe('klausur/' + p.id);
      };
    }
  });

  /* ---------- Schreiben unter Zeit ---------- */
  const klVon = (pid, kid) => { const p = ex().von(pid); const k = p && (p.klausuren || []).find(x => x.id === kid); return [p, k]; };
  LL.seite('kl-schreiben/', {
    vollbild: true, titel: () => LL.t('Übungsarbeit schreiben', 'Klausur schreiben'), zurueck: a => 'klausur/' + a[0], hilfe: 'klSchreiben',
    vorZurueck: () => !document.querySelector('[data-laeuft]') || LL.frage('Abbrechen? Deine Antworten bleiben gespeichert, die Zeit läuft aber nicht weiter.'),
    zeige: (el, [pid, kid]) => {
      const [p, k] = klVon(pid, kid); if (!k) { LL.gehe('pruefungen', true); return; }
      k.versuche = k.versuche || []; let v = k.versuche.find(x => !x.fertig);
      const flaechen = {}; let uhr = null;
      const start = minuten => {
        if (!v) { v = {id: neueId(), start: Date.now(), zeit: minuten, antworten: {}, punkte: {}, fertig: false}; k.versuche.push(v); LL.merke('pruefungen'); }
        zeichneAufgaben();
      };
      const sichern = () => {
        $$('[data-antwort]', el).forEach(t => { const x = v.antworten[t.dataset.antwort] = v.antworten[t.dataset.antwort] || {}; x.text = t.value; });
        $$('[data-mc]', el).forEach(c => { const x = v.antworten[c.dataset.mc] = v.antworten[c.dataset.mc] || {}; x.wahl = x.wahl || []; const i = +c.dataset.i; x.wahl = c.checked ? [...new Set([...x.wahl, i])] : x.wahl.filter(y => y !== i); });
        Object.entries(flaechen).forEach(([id, f]) => { const x = v.antworten[id] = v.antworten[id] || {}; if (!f.leer()) x.bild = f.bild(1100); });
        LL.merke('pruefungen');
      };
      const abgeben = async (zeitUm) => {
        sichern(); clearInterval(uhr); v.ende = Date.now(); v.fertig = true; LL.merke('pruefungen'); await LL.jetztSpeichern();
        if (zeitUm) await LL.dialog({titel: 'Die Zeit ist um', text: 'Deine Antworten sind gespeichert. Jetzt wertest du selbst mit dem Punkteschema aus.'});
        LL.gehe(`kl-auswerten/${p.id}/${k.id}/${v.id}`);
      };
      const zeichneAufgaben = () => {
        const bisEnde = () => v.zeit ? v.start + v.zeit * 60000 - Date.now() : null;
        el.innerHTML = `<div class="kl-kopf" data-laeuft><span>${esc(k.titel)}</span><b data-uhr></b><button class="kn haupt" data-abgeben>Abgeben</button></div>
          ${k.aufgaben.map((a, i) => { const an = v.antworten[a.id] || {}; return `<section class="karte kl-aufgabe" data-aufgabe="${a.id}">
            <div class="karte-kopf"><h3>${esc(a.nr || i + 1)}. Aufgabe</h3><span class="marke-klein">${a.punkte} P</span></div>
            <div class="fliess">${LL.reich(a.text)}</div>
            ${a.optionen ? `<div class="haken-liste">${a.optionen.map((o, j) => `<label class="haken-zeile"><input type="checkbox" data-mc="${a.id}" data-i="${j}" ${(an.wahl || []).includes(j) ? 'checked' : ''}><span>${LL.reich(o.t)}</span></label>`).join('')}</div>`
              : `<div class="chips klein" role="group">${[['tippen', 'Tippen'], ['hand', 'Mit der Hand'], ['papier', 'Auf Papier']].map(([m, t]) => `<button class="chip" data-modus="${a.id}" data-m="${m}" aria-pressed="${(an.modus || 'tippen') === m}">${t}</button>`).join('')}</div>
                <div data-feld="${a.id}">${feldHtml(a, an)}</div>`}
          </section>`; }).join('')}
          <div class="kn-reihe mitte"><button class="kn haupt gross" data-abgeben>Abgeben und auswerten</button></div>`;
        k.aufgaben.forEach(a => { const an = v.antworten[a.id] || {}; if (an.modus === 'hand') haende(a); });
        const tick = () => { const r = bisEnde(); const u = $('[data-uhr]', el); if (!u) { clearInterval(uhr); return; } if (r == null) { u.textContent = 'ohne Zeit'; return; } const m = Math.max(0, Math.ceil(r / 60000)); u.textContent = r > 0 ? `noch ${m} Min.` : '0 Min.'; u.classList.toggle('knapp', r < 5 * 60000); if (r <= 0) abgeben(true); };
        tick(); uhr = setInterval(tick, 5000);
      };
      const feldHtml = (a, an) => an.modus === 'hand' ? `<div class="sf-platz" data-sf="${a.id}"></div>${an.bild ? '<p class="leise klein">Deine Zeichnung ist gespeichert. Neu schreiben ersetzt sie.</p>' : ''}`
        : an.modus === 'papier' ? `<p class="leise klein">Schreib die Antwort auf Papier. Beim Auswerten kannst du ein Foto davon neben die Lösung legen.</p>`
        : `<label class="nur-sr" for="an-${a.id}">Antwort</label><textarea id="an-${a.id}" data-antwort="${a.id}" rows="6">${esc(an.text || '')}</textarea>`;
      const haende = a => { const z = $(`[data-sf="${a.id}"]`, el); if (z) flaechen[a.id] = LL.schreibflaeche(z, {grund: 'linien', hoehe: Math.max(300, Math.round(innerHeight * .5))}); };
      el.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.modus) { sichern(); const id = b.dataset.modus; if (flaechen[id]) { flaechen[id].weg(); delete flaechen[id]; } const an = v.antworten[id] = v.antworten[id] || {}; an.modus = b.dataset.m; $$(`[data-modus="${id}"]`, el).forEach(x => x.setAttribute('aria-pressed', x === b)); $(`[data-feld="${id}"]`, el).innerHTML = feldHtml(k.aufgaben.find(x => x.id === id), an); if (an.modus === 'hand') haende(k.aufgaben.find(x => x.id === id)); LL.merke('pruefungen'); }
        if (b.hasAttribute('data-abgeben')) LL.bestaetigen('Abgeben?', 'Danach wertest du selbst mit dem Punkteschema aus.', 'Abgeben').then(j => j && abgeben(false));
        if (b.dataset.start != null) start(+b.dataset.start);
      });
      el.addEventListener('input', () => { clearTimeout(el._t); el._t = setTimeout(sichern, 800); });
      el.addEventListener('change', e => { if (e.target.dataset.mc) sichern(); });
      if (v) start(v.zeit);
      else el.innerHTML = `<section class="karte start-karte">${LL.szene('stift')}<h2 translate="no">${esc(k.titel)}</h2><p>${mehrzahl(k.aufgaben.length, 'Aufgabe', 'Aufgaben')} · ${summe(k)} Punkte</p>
        <p class="leise">${LL.t('Leg alles weg, was du in der Arbeit auch nicht hättest. Du kannst tippen, mit der Hand schreiben oder auf Papier.', 'Unter Prüfungsbedingungen: tippen, mit der Hand oder auf Papier.')}</p>
        <div class="kn-reihe mitte"><button class="kn haupt gross" data-start="${k.zeit || 0}">Mit ${k.zeit || '?'} Minuten starten</button><button class="kn" data-start="0">Ohne Zeit</button></div>${HINWEIS()}</section>`;
      return {weg: () => { clearInterval(uhr); if (v && !v.fertig) sichern(); Object.values(flaechen).forEach(f => f.weg()); }};
    }
  });

  /* ---------- Auswerten mit dem Punkteschema ---------- */
  LL.seite('kl-auswerten/', {
    titel: 'Auswerten', bereich: 'pruefungen', zurueck: a => 'klausur/' + a[0], hilfe: 'klAuswerten',
    zeige: (el, [pid, kid, vid]) => {
      const [p, k] = klVon(pid, kid); const v = k && (k.versuche || []).find(x => x.id === vid); if (!v) { LL.gehe('pruefungen', true); return; }
      /* Multiple Choice: genau die richtigen gewählt = volle Punkte (änderbar) */
      k.aufgaben.forEach(a => { if (a.optionen && v.punkte[a.id] == null) { const w = new Set((v.antworten[a.id] || {}).wahl || []); const ok = a.optionen.every((o, j) => !!o.richtig === w.has(j)); v.punkte[a.id] = ok ? +a.punkte : 0; } });
      const erreicht = () => k.aufgaben.reduce((s, a) => s + (+v.punkte[a.id] || 0), 0);
      const zeichne = () => {
        el.innerHTML = `<section class="karte"><h2 translate="no">${esc(k.titel)}</h2><p class="gross-zahl"><b data-summe>${erreicht()}</b> von ${summe(k)} Punkten</p>
          <p class="leise klein">${LL.t('Vergleich deine Antworten ehrlich mit der Lösung. Es gibt keine Note – nur Punkte für dich.', 'Selbstauswertung nach Punkteschema. Keine Note.')}</p>${LL.claude && k.aufgaben.some(a => !a.optionen && kiAntwort(a)) ? `<button class="kn ki-bk" data-ki-alle>${LL.icon('blitz')} Claude bewertet alle Antworten</button>` : ''}${v.ausgewertet ? `<p class="klein gut">${LL.icon('haken')} Ausgewertet. Fehler stehen im Fehlerheft.</p>` : ''}</section>
          ${k.aufgaben.map((a, i) => { const an = v.antworten[a.id] || {}; return `<section class="karte kl-aufgabe">
            <div class="karte-kopf"><h3>${esc(a.nr || i + 1)}. Aufgabe · ${a.punkte} P</h3><b data-pkt="${a.id}">${+v.punkte[a.id] || 0} P</b></div>
            <div class="fliess leise">${LL.reich(a.text)}</div>
            <div class="kl-vergleich"><div><p class="feld-titel">Deine Antwort</p>
              ${a.optionen ? `<ul>${a.optionen.map((o, j) => `<li class="${(an.wahl || []).includes(j) ? 'gewaehlt' : ''} ${o.richtig ? 'gut' : ''}">${(an.wahl || []).includes(j) ? '☑' : '☐'} ${LL.reich(o.t)}${o.richtig ? ' <small>(richtig)</small>' : ''}</li>`).join('')}</ul>`
                : an.bild ? `<img class="blatt-bild" src="${an.bild}" alt="Deine handschriftliche Antwort">` : an.foto ? `<img class="blatt-bild" src="${an.foto}" alt="Foto deiner Antwort">` : an.text ? `<div class="fliess">${esc(an.text).replace(/\n/g, '<br>')}</div>` : `<p class="leise">${an.modus === 'papier' ? 'Auf Papier geschrieben.' : 'Keine Antwort.'}</p>`}
              ${!a.optionen && (an.modus === 'papier' || an.foto) ? `<button class="kn klein" data-foto="${a.id}">${LL.icon('kamera')} ${an.foto ? 'Anderes Foto' : 'Foto deiner Lösung'}</button>` : ''}</div>
              <div><p class="feld-titel">Musterlösung</p><div class="fliess">${LL.reich(a.loesung || '–')}</div>
              ${a.typfehler && a.typfehler.length ? `<p class="feld-titel">Typische Fehler</p><ul class="klein">${a.typfehler.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
              ${a.quelle ? `<p class="leise klein">Fundstelle: ${LL.ex.quelleText(a.quelle)}</p>` : ''}</div></div>
            ${a.schema && a.schema.length && !a.optionen ? `<p class="feld-titel">Punkteschema – hak ab, was du hast</p><div class="haken-liste">${a.schema.map((s, j) => `<label class="haken-zeile"><input type="checkbox" data-schema="${a.id}" data-j="${j}" ${((v.schema || {})[a.id] || []).includes(j) ? 'checked' : ''}><span>${s.p} P: ${esc(s.text)}</span></label>`).join('')}</div>`
              : `<label class="feld klein-feld"><span>Deine Punkte</span><input type="number" min="0" max="${a.punkte}" step="0.5" data-punkte="${a.id}" value="${+v.punkte[a.id] || 0}"></label>`}
            ${!a.optionen && LL.claude ? `<div data-ki-ort="${a.id}">${v.ki && v.ki[a.id] ? LL.ki.bewertungHtml(v.ki[a.id]) : ''}</div>` : ''}
          </section>`; }).join('')}
          <div class="unten-fest"><a class="kn" href="#/klausur/${p.id}">Später</a><button class="kn haupt gross" data-fertig>${v.ausgewertet ? 'Erneut übernehmen' : 'Fertig – Fehler ins Fehlerheft'}</button></div>`;
        kiBinden();
      };
      /* Claude bewertet freie Antworten nach dem Punkteschema (Vorschlag – die Person entscheidet) */
      const kiAntwort = a => { const an = v.antworten[a.id] || {}; return an.text || an.bild || an.foto ? {text: an.text || '', bild: an.bild || an.foto || null} : null; };
      let kiKn = {};
      const kiBinden = () => {
        kiKn = {};
        k.aufgaben.forEach(a => {
          const ort = $(`[data-ki-ort="${a.id}"]`, el); if (!ort || (v.ki && v.ki[a.id]) || !kiAntwort(a)) return;
          const schema = a.schema && a.schema.length ? a.schema : null;
          kiKn[a.id] = LL.ki.bewertenKnopf(ort, {frage: a.text, kriterien: schema ? schema.map(x => `${x.text} (${x.p} P)`) : [], loesung: a.loesung}, () => kiAntwort(a), {titel: 'Claude bewertet diese Antwort',
            haken: (i, u) => { const c = el.querySelector(`[data-schema="${a.id}"][data-j="${i}"]`); if (c && c.checked !== (u === 'erfuellt')) { c.checked = u === 'erfuellt'; c.dispatchEvent(new Event('change', {bubbles: true})); } },
            fertig: r => { v.ki = Object.assign({}, v.ki, {[a.id]: r});
              if (!schema) { const q = r.kriterien.reduce((s, x) => s + (x.urteil === 'erfuellt' ? 1 : x.urteil === 'teilweise' ? .5 : 0), 0) / r.kriterien.length; v.punkte[a.id] = Math.round(q * +a.punkte * 2) / 2; const inp = el.querySelector(`[data-punkte="${a.id}"]`); if (inp) inp.value = v.punkte[a.id]; }
              aktualisiere(); }});
        });
      };
      const aktualisiere = () => { const s = $('[data-summe]', el); if (s) s.textContent = erreicht(); k.aufgaben.forEach(a => { const x = $(`[data-pkt="${a.id}"]`, el); if (x) x.textContent = `${+v.punkte[a.id] || 0} P`; }); LL.merke('pruefungen'); };
      el.addEventListener('change', e => {
        const t = e.target;
        if (t.dataset.schema) { const id = t.dataset.schema; v.schema = v.schema || {}; const l = new Set(v.schema[id] || []); if (t.checked) l.add(+t.dataset.j); else l.delete(+t.dataset.j); v.schema[id] = [...l]; const a = k.aufgaben.find(x => x.id === id); v.punkte[id] = Math.min(+a.punkte, [...l].reduce((s, j) => s + (+a.schema[j].p || 0), 0)); aktualisiere(); }
        if (t.dataset.punkte) { const a = k.aufgaben.find(x => x.id === t.dataset.punkte); v.punkte[a.id] = Math.max(0, Math.min(+a.punkte, +t.value || 0)); aktualisiere(); }
      });
      el.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-ki-alle')) { b.disabled = true; for (const id of Object.keys(kiKn)) { if (kiKn[id]) { const r2 = await kiKn[id].los(); if (!r2 && !(v.ki && v.ki[id])) break; } } b.remove(); return; }
        if (b.dataset.foto) { const [f] = await LL.waehleDatei('image/*', false, true); if (!f) return; const an = v.antworten[b.dataset.foto] = v.antworten[b.dataset.foto] || {}; an.foto = await LL.bildVerkleinern(f); LL.merke('pruefungen'); zeichne(); }
        if (b.hasAttribute('data-fertig')) {
          let n = 0;
          k.aufgaben.forEach(a => { const voll = (+v.punkte[a.id] || 0) >= +a.punkte; const x = uebungsAufgabe(p, k, a); const key = LL.ex.key(p, x); if (!voll) n++; LL.wh.werte(key, voll ? 'richtig' : (+v.punkte[a.id] || 0) > 0 ? 'fast' : 'falsch'); if (!voll && !LL.d.fehlerheft[key]) LL.d.fehlerheft[key] = {k: key, seit: Date.now(), mal: 1, folge: 0, zuletzt: Date.now()}; });
          v.erreicht = erreicht(); v.ausgewertet = true; LL.merke('pruefungen', 'fehlerheft'); zeichne();
          LL.dialog({titel: `${v.erreicht} von ${summe(k)} Punkten`, text: n ? (n === 1 ? 'Eine Aufgabe steht jetzt im Fehlerheft. Dort übst du sie gezielt.' : `${n} Aufgaben stehen jetzt im Fehlerheft. Dort übst du sie gezielt.`) : 'Alles volle Punktzahl. Stark!'});
        }
      });
      zeichne();
    }
  });
  /* Klausuraufgabe als normale Übungsaufgabe der Prüfung (für Fehlerheft und Wiederholung) */
  const uebungsAufgabe = (p, k, a) => {
    let x = p.aufgaben.find(y => y.ausKlausur === a.id); if (x) return x;
    const th = p.themen.find(t => glatt(t.titel) === glatt(a.themaTitel)) || p.themen[0];
    x = a.optionen ? {id: neueId(), typ: 'mc', frage: a.text, optionen: a.optionen, erklaerung: a.loesung, quelle: a.quelle, thema: th ? th.id : '', ausKlausur: a.id}
      : {id: neueId(), typ: 'offen', frage: a.text, stichpunkte: (a.schema || []).map(s => s.text).filter(Boolean), loesung: a.loesung, quelle: a.quelle, thema: th ? th.id : '', ausKlausur: a.id};
    if (!x.thema) { const t = {id: neueId(), titel: 'Aus Übungsklausuren', stichpunkte: [], checkliste: [], quellen: []}; p.themen.push(t); x.thema = t.id; }
    p.aufgaben.push(x); return x;
  };

  /* ---------- Drucken: Aufgaben und Lösungen getrennt ---------- */
  LL.seite('kl-druck/', {
    vollbild: true, titel: 'Drucken', zurueck: a => 'klausur/' + a[0],
    zeige: (el, [pid, kid, art = 'aufgaben']) => {
      const [p, k] = klVon(pid, kid); if (!k) { LL.gehe('pruefungen', true); return; }
      const loes = art === 'loesungen';
      el.innerHTML = `<div class="nicht-drucken kn-reihe"><a class="kn ${loes ? '' : 'haupt'}" href="#/kl-druck/${p.id}/${k.id}/aufgaben">Aufgaben</a><a class="kn ${loes ? 'haupt' : ''}" href="#/kl-druck/${p.id}/${k.id}/loesungen">Lösungen</a><button class="kn haupt gross" data-drucken>${LL.icon('datei')} Drucken oder als PDF speichern</button></div>
        <p class="leise klein nicht-drucken">Im Druckfenster kannst du „Als PDF sichern“ wählen. Druck die Lösungen getrennt.</p>
        <article class="druck">
          <h1 translate="no">${esc(k.titel)}${loes ? ' – Lösungen' : ''}</h1>
          <p class="druck-info">${esc(p.bereich || '')} · ${k.zeit ? k.zeit + ' Minuten · ' : ''}${summe(k)} Punkte · ${LL.t('Übungsarbeit, keine Vorhersage', 'Übungsklausur, keine Vorhersage')}</p>
          ${k.aufgaben.map((a, i) => `<section class="druck-aufgabe"><h2>${esc(a.nr || i + 1)}. Aufgabe <span>(${a.punkte} P)</span></h2><div>${LL.reich(a.text)}</div>
            ${a.optionen ? `<ul class="druck-mc">${a.optionen.map(o => `<li>${loes && o.richtig ? '☑' : '☐'} ${LL.reich(o.t)}</li>`).join('')}</ul>` : loes ? '' : '<div class="druck-platz"></div>'}
            ${loes ? `<div class="druck-loesung"><b>Musterlösung:</b><div>${LL.reich(a.loesung || '–')}</div>${a.schema && a.schema.length ? `<b>Punkteschema:</b><ul>${a.schema.map(s => `<li>${s.p} P: ${esc(s.text)}</li>`).join('')}</ul>` : ''}${a.typfehler && a.typfehler.length ? `<b>Typische Fehler:</b><ul>${a.typfehler.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${a.quelle ? `<p class="klein">Fundstelle: ${LL.ex.quelleText(a.quelle)}</p>` : ''}</div>` : ''}</section>`).join('')}
        </article>`;
      $('[data-drucken]', el).onclick = () => window.print();
    }
  });

  /* Einfügen-Dialog auch hier nutzen */
  LL.u.einfuegen = async titel => {
    let text = '';
    const w = await LL.dialog({titel, html: `<label class="nur-sr" for="kl-feld">Lerncode</label><textarea id="kl-feld" rows="10" spellcheck="false" placeholder="LERNCODE 1&#10;…&#10;ENDE"></textarea>`, knoepfe: [{text: 'Abbrechen', wert: null}, {text: 'Übernehmen', art: 'haupt', wert: d => { text = $('#kl-feld', d).value; return 'ok'; }}]});
    return w === 'ok' && text.trim() ? text : null;
  };
}
/* Knopf auf der Prüfungsseite */
if (window.LL.PRUEFUNG_EXTRAS) window.LL.PRUEFUNG_EXTRAS.unshift(p => p.themen.length ? `<a class="kn" href="#/klausur/${p.id}">${window.LL.icon('test')} ${window.LL.t('Übungsarbeit', 'Übungsklausur')}</a>` : '');
