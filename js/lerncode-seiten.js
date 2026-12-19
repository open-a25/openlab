/* OpenLab – Lerncode-Seiten: Prompt bauen und kopieren, Antwort einfügen, prüfen, Vorschau zum Ändern und Löschen, speichern.
   Viele Dateien: ein „Auftrag“ führt Teil für Teil durch („4 von 12 fertig“), führt alles zusammen und entfernt Doppeltes.
   Andere Teile (Klausurgenerator, KI in der Claude-Version) hängen sich über LL.lcArten und LL.ki an. */
'use strict';
{
  const LL = window.LL, {esc, neueId, mehrzahl, glatt, $, $$} = LL.u;
  LL.lcArten = LL.lcArten || {};
  const bereiche = () => LL.schule() ? (LL.d.profil.faecher || []) : (LL.d.profil.module || []);
  const auftraege = () => LL.d.auftraege || (LL.d.auftraege = []);
  const auftrag = id => auftraege().find(a => a.id === id);
  const fertig = a => a.teile.filter(t => t.status === 'fertig').length;
  const offeneEintraege = a => a.teile.flatMap(t => t.eintraege).filter(e => !e.gespeichert);

  /* ---------- Kopieren (mit Ausweg, wenn die Zwischenablage gesperrt ist) ---------- */
  LL.kopieren = async (text, was = 'Text') => {
    try { await navigator.clipboard.writeText(text); LL.meldung(`${was} kopiert.`, 'gut'); return true; }
    catch (e) {
      await LL.dialog({titel: `${was} kopieren`, html: `<p class="leise">Automatisch kopieren ging hier nicht. Markiere alles und kopiere es:</p><textarea class="link-feld" readonly rows="10" data-kopie>${esc(text)}</textarea>`});
      return false;
    }
  };
  /* ---------- Prompt kopieren und die eigene KI öffnen: Claude, ChatGPT oder Gemini (oder jede andere) ---------- */
  LL.KI_APPS = [
    {id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/', datei: 'Datei mit + anhängen.', kopie: 'Unter der Antwort auf das Kopieren-Symbol tippen.'},
    {id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/app', datei: 'Datei mit + anhängen.', kopie: 'Unter der Antwort auf das Kopieren-Symbol tippen (oder ⋮ → Kopieren).'},
    {id: 'claude', name: 'Claude', url: 'https://claude.ai/new', datei: 'Datei mit + anhängen.', kopie: 'Unter der Antwort auf „Kopieren“ tippen.'}
  ];
  LL.kiWeiter = async (text, was = 'Prompt') => {
    text += LL.sprachRegel(); let ok = true;
    try { await navigator.clipboard.writeText(text); } catch (e) { ok = false; }
    const gew = LL.d.profil && LL.d.profil.kiApp;
    const apps = [...LL.KI_APPS].sort((a, b) => (b.id === gew) - (a.id === gew));
    const tipp = LL.KI_APPS.find(a => a.id === gew);
    const w = await LL.dialog({titel: ok ? `${was} kopiert` : `${was} kopieren`, html: `${ok ? '' : `<p class="leise">Automatisch kopieren ging hier nicht. Markiere alles und kopiere es:</p><textarea class="link-feld" readonly rows="6" data-kopie>${esc(text)}</textarea>`}
      <p>Öffne deine KI und füg dort alles ein. Danach die ganze Antwort kopieren und hier einfügen.</p>
      <div class="ki-apps">${apps.map(a => `<a class="kn ${a.id === gew ? 'haupt' : ''}" href="${a.url}" target="_blank" rel="noopener" data-wert="${a.id}"><span translate="no">${a.name}</span> ${LL.icon('link')}</a>`).join('')}</div>
      ${tipp ? `<p class="leise klein"><b translate="no">${tipp.name}:</b> <span>${esc(tipp.datei)}</span> <span>${esc(tipp.kopie)}</span></p>` : '<p class="leise klein">Hast du Dateien? Häng sie in der KI mit + an. Jede andere KI-App geht auch.</p>'}`,
      knoepfe: [{text: 'Andere KI-App', wert: 'andere'}]});
    if (w && w !== 'andere' && LL.d.profil && w !== gew) { LL.d.profil.kiApp = w; LL.merke('profil'); }
    if (w === 'andere' && LL.d.profil && gew) { LL.d.profil.kiApp = ''; LL.merke('profil'); }
    return ok;
  };
  const laenge = n => n > 60000 ? `<p class="warn-box klein">${LL.icon('auge')} Sehr lang (${Math.round(n / 1000)} 000 Zeichen). Kostenlose KI-Versionen nehmen oft nicht so viel auf. Wähle kleinere Pakete.</p>` : `<p class="leise klein">Länge: etwa ${n < 1000 ? n : Math.round(n / 1000) + ' 000'} Zeichen.</p>`;

  /* ---------- Einfügen-Dialog: Text oder Datei ---------- */
  const einfuegenDialog = async (titel = 'Antwort der KI einfügen', vorgabe = '') => {
    for (;;) {
      let text = vorgabe;
      const w = await LL.dialog({titel, html: `<p class="leise klein">${LL.t('Kopiere die ganze Antwort der KI und füge sie hier ein.', 'Ganze Antwort einfügen.')} Der Code wird nur gelesen, nie ausgeführt.</p><label class="nur-sr" for="lc-feld">Lerncode</label><textarea id="lc-feld" rows="10" placeholder="LERNCODE 1&#10;…&#10;ENDE" spellcheck="false">${esc(vorgabe)}</textarea>`,
        knoepfe: [{text: 'Abbrechen', wert: null}, {text: 'Aus Datei', wert: 'datei'}, {text: 'Prüfen', art: 'haupt', wert: d => { text = $('#lc-feld', d).value; return 'ok'; }}]});
      if (w === 'ok') return text.trim() ? text : null;
      if (w === 'datei') { const [f] = await LL.waehleDatei('.txt,.md,.lerncode,text/plain'); if (f) { if (f.size > 3e6) { LL.meldung('Die Datei ist zu groß.', 'warn'); continue; } vorgabe = await f.text(); } continue; }
      return null;
    }
  };

  /* ---------- Antwort in einen Teil übernehmen ---------- */
  const uebernehmen = (a, teil, text) => {
    const erg = LL.lc.lesen(text);
    if (!erg.eintraege.length && !erg.verworfen) return {leer: true, erg};
    const da = new Set(teil.eintraege.map(LL.lc.schluessel)); let neu = 0, doppelt = 0;
    erg.eintraege.forEach(e => { e.id = neueId(); e.teil = teil.id; const k = LL.lc.schluessel(e); if (da.has(k)) { doppelt++; return; } da.add(k); teil.eintraege.push(e); neu++; });
    if (erg.kopf && Object.keys(erg.kopf).length) a.kopf = Object.assign({}, erg.kopf, a.kopf || {});
    const ok = teil.eintraege.filter(e => e.ok); teil.letzter = ok.length ? LL.lc.kurz(ok[ok.length - 1]) : '';
    teil.verworfen = erg.verworfen ? LL.lc.kurz(erg.verworfen) : '';
    teil.weiter = !erg.vollstaendig || erg.fortsetzen;
    if (!teil.weiter) teil.status = 'fertig';
    LL.merke('auftraege');
    return {neu, doppelt, erg};
  };
  const ergebnisText = r => {
    if (r.leer) return {titel: 'Kein Lerncode gefunden', text: 'In dem Text steht kein Lerncode. Prüfe, ob du die ganze Antwort kopiert hast. Sie beginnt mit „LERNCODE 1“.'};
    const kaputt = r.erg.eintraege.filter(e => !e.ok).length;
    const zeilen = [`${mehrzahl(r.neu, 'Eintrag', 'Einträge')} übernommen.`];
    if (r.doppelt) zeilen.push(`${mehrzahl(r.doppelt, 'Eintrag war', 'Einträge waren')} schon da.`);
    if (kaputt) zeilen.push(`${mehrzahl(kaputt, 'Eintrag ist', 'Einträge sind')} unvollständig. Du kannst sie in der Vorschau ergänzen.`);
    if (r.erg.probleme.length) zeilen.push(r.erg.probleme[0]);
    if (!r.erg.vollstaendig) zeilen.push('Die Antwort hört mitten drin auf. Alles Vollständige ist gerettet. Mit „Weiter-Prompt kopieren“ bittest du die KI um den Rest.');
    else if (r.erg.fortsetzen) zeilen.push('Die KI hat noch nicht alles geschrieben. Kopiere den Weiter-Prompt oder schreib der KI einfach „weiter“.');
    return {titel: r.neu ? 'Lerncode gelesen' : 'Nichts Neues', text: zeilen.join(' ')};
  };

  /* ---------- Prompt für einen Teil ---------- */
  const optionenFuer = (a, teil) => {
    const p = a.ziel && a.ziel.pid && LL.ex.von(a.ziel.pid); const sp = (a.ziel && a.ziel.sprachen) || {};
    return Object.assign({}, a.opt, {art: a.art, schule: LL.schule(), klasse: LL.d.profil.klasse, fach: a.fach || (p && p.bereich) || '', titel: a.titel, dateien: teil.dateien, text: teil.text,
      teil: {nr: a.teile.indexOf(teil) + 1, von: a.teile.length}, nameA: LL.nameVon(sp, 'a'), nameB: LL.nameVon(sp, 'b'), pid: p && p.id});
  };
  LL.lc.promptFuer = (a, teil) => { const o = optionenFuer(a, teil); return LL.lcArten[a.art] && LL.lcArten[a.art].prompt ? LL.lcArten[a.art].prompt(o, a, teil) : LL.lc.prompt(o); };
  LL.lc.uebernehmen = uebernehmen;

  /* ---------- Übersicht ---------- */
  LL.seite('lerncode', {
    titel: 'Lerncode', bereich: 'mehr', zurueck: 'mehr', hilfe: 'lerncode',
    zeige: el => {
      const liste = auftraege().slice().reverse();
      el.innerHTML = `
        <section class="karte lc-intro">
          <h2>Mit deiner eigenen KI-App</h2><p class="leise klein">ChatGPT, Gemini, Claude oder eine andere – du entscheidest.</p>
          <ol class="lc-schritte">
            <li>${LL.icon('einfuegen')}<span><b>Prompt kopieren.</b> ${LL.t('Die App schreibt ihn für dich.', 'Passend zu Ziel, Fach und Material.')}</span></li>
            <li>${LL.icon('datei')}<span><b>In deine KI geben,</b> ${LL.t('mit deinen Dateien.', 'zusammen mit den Dateien.')}</span></li>
            <li>${LL.icon('laden')}<span><b>Antwort hier einfügen.</b> ${LL.t('Die App prüft alles. Du schaust drüber und speicherst.', 'Prüfen, Vorschau, speichern.')}</span></li>
          </ol>
          <div class="kn-reihe"><a class="kn haupt gross" href="#/lerncode-neu">${LL.icon('plus')} Neuer Auftrag</a><a class="kn" href="#/lerncode-einfuegen">${LL.icon('einfuegen')} Lerncode einfügen</a></div>
          <p class="leise klein">${LL.t('Das geht mit jeder KI, auch mit kostenlosen. Bitte keine Namen oder privaten Daten in die KI geben. Ohne KI lernst du genauso gut weiter.', 'Funktioniert mit jedem Chat-Programm. Bitte keine Namen oder privaten Daten in die KI geben.')}</p>
          <div class="kn-reihe"><a class="kn klein" href="#/lerncode-einfuegen/beispiel">${LL.icon('gluehbirne')} Beispiel ausprobieren</a><a class="kn klein" href="#/anleitung/lerncode">${LL.icon('frage')} Anleitung mit Bildern</a></div>
          ${LL.GEMINI_LINK && !LL.claude ? `<p class="leise klein">Ohne Prompt-Kopieren: Die <a href="${LL.GEMINI_LINK}" target="_blank" rel="noopener">OpenLab-Werkstatt in Gemini</a> macht Karten und Quiz und gibt dir den Lerncode zum Einfügen.</p>` : ''}
        </section>
        ${liste.length ? `<h2 class="abschnitt">Deine Aufträge</h2>${liste.map(a => `<a class="karte zeile-link" href="#/auftrag/${a.id}">${LL.icon(a.art === 'vokabeln' ? 'vokabeln' : a.art === 'klausur' ? 'test' : 'pruefung')}<span><b>${esc(a.titel || 'Auftrag')}</b><small class="leise">${fertig(a)} von ${a.teile.length} fertig · ${mehrzahl(offeneEintraege(a).filter(e => e.ok).length, 'Eintrag', 'Einträge')} noch nicht gespeichert</small></span>${LL.icon('weiter')}</a>`).join('')}` : ''}`;
    }
  });

  /* ---------- Neuer Auftrag ---------- */
  const TYP_WAHL = [['karte', 'Karteikarten'], ['offen', 'Offene Fragen'], ['mc', 'Multiple Choice'], ['reihenfolge', 'Reihenfolge'], ['sortieren', 'Sortieren'], ['fehler', 'Fehler finden']];
  LL.seite('lerncode-neu', {
    titel: 'Neuer Auftrag', bereich: 'mehr', zurueck: a => a[0] && LL.ex.von(a[0]) ? 'pruefung/' + a[0] : 'lerncode', hilfe: 'lerncodeNeu',
    zeige: (el, [pid0, art0]) => {
      const p0 = pid0 && LL.ex.von(pid0);
      const st = {art: art0 || 'pruefung', pid: p0 ? p0.id : (LL.ex.liste()[0] ? LL.ex.liste()[0].id : ''), neuTitel: '', mat: p0 ? [...(p0.material || [])] : [], extra: '', wie: 'datei', groesse: 15000, einzeln: true,
        anzahl: LL.schule() ? 12 : 20, typen: LL.schule() ? ['karte', 'mc', 'reihenfolge', 'fehler'] : ['karte', 'offen', 'mc', 'fehler'], niveau: 'klausur', sprachen: LL.d.profil.sprachen || {sprache: 'en', sprache2: 'de'}, setId: ''};
      const zeichne = () => {
        const ex = LL.ex.liste(); const mats = LL.d.material;
        el.innerHTML = `
          <section class="karte"><h2>1. Was soll entstehen?</h2><div class="chips" role="group">
            ${[['pruefung', LL.t('Lernstoff für eine Arbeit', 'Lernstoff für eine Prüfung')], ['vokabeln', 'Vokabeln'], ...(LL.lcArten.klausur ? [['klausur', LL.t('Übungs-Klassenarbeit', 'Übungsklausur')]] : []), ...(LL.lcArten.altklausur && !LL.schule() ? [['altklausur', 'Altklausur aufbereiten']] : [])].map(([k, t]) => `<button class="chip" data-art="${k}" aria-pressed="${st.art === k}">${esc(t)}</button>`).join('')}
          </div><p class="leise klein">${st.art === 'pruefung' ? LL.t('Themen mit Stichpunkten, Karteikarten und Fragen – direkt in deiner Arbeit zum Üben.', 'Themen, Zusammenfassungen und Aufgaben mit Fundstellen.') : st.art === 'vokabeln' ? 'Die KI zieht die Wörter aus deiner Liste, auch aus Fotos.' : st.art === 'klausur' ? 'Weiter im Klausurgenerator: dort stellst du Aufbau und Themen ein.' : 'Aufgaben aus alten Klausuren nach Themen ordnen und den Aufbau erkennen.'}</p></section>
          ${st.art === 'klausur' ? `<section class="karte"><p>${ex.length ? 'Wähle die Prüfung und öffne den Klausurgenerator.' : 'Leg zuerst eine Prüfung mit Themen an.'}</p>${ex.length ? `<label class="feld"><span>Prüfung</span><select data-pid>${ex.map(p => `<option translate="no" value="${p.id}" ${p.id === st.pid ? 'selected' : ''}>${esc(p.titel)}</option>`).join('')}</select></label><button class="kn haupt gross" data-klausur>Zum Klausurgenerator</button>` : '<a class="kn haupt" href="#/pruefung-neu">Neue Prüfung</a>'}</section>` : `
          <section class="karte"><h2>2. ${st.art === 'vokabeln' ? 'Welche Sprachen?' : LL.t('Für welche Arbeit?', 'Für welche Prüfung?')}</h2>
            ${st.art === 'vokabeln' ? LL.sprachWahl(st.sprachen) : `<label class="feld"><span>${LL.t('Arbeit', 'Prüfung')}</span><select data-pid><option value="">Neu anlegen</option>${ex.map(p => `<option translate="no" value="${p.id}" ${p.id === st.pid ? 'selected' : ''}>${esc(p.titel)}</option>`).join('')}</select></label>
            ${st.pid ? '' : `<label class="feld"><span>Name</span><input data-neu-titel value="${esc(st.neuTitel)}" placeholder="${LL.t('z. B. Bio-Arbeit Zelle', 'z. B. Statistik I')}" maxlength="80"></label>`}`}
          </section>
          <section class="karte"><h2>3. Welches Material?</h2>
            ${mats.length ? `<p class="feld-titel">Aus deinem Material in der App</p><div class="haken-liste">${mats.map(m => `<label class="haken-zeile"><input type="checkbox" data-mat="${m.id}" ${st.mat.includes(m.id) ? 'checked' : ''}><span>${esc(m.name)} <small class="leise">${m.seiten.length} ${m.seiten[0] ? esc(m.seiten[0].art) : ''}${m.seiten.length === 1 ? '' : 'n'}</small></span></label>`).join('')}</div>` : `<p class="leise klein">Noch kein Material in der App. Das ist kein Problem: Du hängst die Dateien direkt in der KI an.</p>`}
            <label class="feld"><span>Weitere Dateien, die nur in der KI liegen (Namen, eine pro Zeile)</span><textarea data-extra rows="3" placeholder="vorlesung-05.pdf&#10;vorlesung-06.pdf">${esc(st.extra)}</textarea></label>
            ${st.mat.length ? `<p class="feld-titel">Wie kommt das Material zur KI?</p><div class="chips" role="group">
              <button class="chip" data-wie="datei" aria-pressed="${st.wie === 'datei'}">Ich hänge die Dateien an</button><button class="chip" data-wie="text" aria-pressed="${st.wie === 'text'}">Text aus der App mitkopieren</button></div>
              ${st.wie === 'text' ? `<p class="leise klein">${LL.icon('auge')} Dabei fehlen Bilder, Diagramme und Formeln aus Bildern. Gut für KIs ohne Datei-Upload.</p><label class="feld"><span>Größe der Pakete</span><select data-groesse>${[[6000, 'klein – für kostenlose KI-Versionen'], [15000, 'mittel'], [40000, 'groß – für KIs mit viel Platz']].map(([v, t]) => `<option value="${v}" ${+st.groesse === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}` : ''}
            ${dateiNamen().length > 1 && st.wie === 'datei' ? `<label class="schalter"><input type="checkbox" data-einzeln ${st.einzeln ? 'checked' : ''}><span>Eine Datei je Durchgang (besser bei vielen Vorlesungen)</span></label>` : ''}
          </section>
          ${st.art === 'pruefung' ? `<section class="karte"><h2>4. Wie viel?</h2>
            <p class="feld-titel">Aufgaben je Durchgang</p><div class="chips" role="group">${[8, 12, 20, 30].map(n => `<button class="chip" data-anzahl="${n}" aria-pressed="${st.anzahl === n}">etwa ${n}</button>`).join('')}</div>
            <p class="feld-titel">Arten</p><div class="chips" role="group">${TYP_WAHL.map(([k, t]) => `<button class="chip" data-typ="${k}" aria-pressed="${st.typen.includes(k)}">${t}</button>`).join('')}</div>
            ${LL.schule() ? '' : `<p class="feld-titel">Niveau</p><div class="chips" role="group">${[['grundlagen', 'Grundlagen'], ['klausur', 'Klausurniveau'], ['schwer', 'Schwerer als die Klausur']].map(([k, t]) => `<button class="chip" data-niveau="${k}" aria-pressed="${st.niveau === k}">${t}</button>`).join('')}</div>`}</section>` : ''}
          <div class="kn-reihe"><button class="kn haupt gross" data-anlegen>${LL.icon('haken')} Auftrag anlegen</button></div>`}`;
        if (st.art === 'vokabeln') LL.sprachWahlBinden(el, w => { st.sprachen = w; });
      };
      const dateiNamen = () => [...st.mat.map(id => (LL.d.material.find(m => m.id === id) || {}).name).filter(Boolean), ...st.extra.split('\n').map(x => x.trim()).filter(Boolean)];
      const lesen = () => { const x = $('[data-extra]', el); if (x) st.extra = x.value; const t = $('[data-neu-titel]', el); if (t) st.neuTitel = t.value; const g = $('[data-groesse]', el); if (g) st.groesse = +g.value; if ($('[data-spr-a]', el)) st.sprachen = LL.sprachWahlLesen(el, {}); };
      el.addEventListener('change', e => {
        if (e.target.matches('[data-mat]')) { lesen(); const id = e.target.dataset.mat; st.mat = e.target.checked ? [...st.mat, id] : st.mat.filter(x => x !== id); zeichne(); }
        if (e.target.matches('[data-pid]')) { lesen(); st.pid = e.target.value; const p = LL.ex.von(st.pid); if (p && p.material && p.material.length && !st.mat.length) st.mat = [...p.material]; zeichne(); }
        if (e.target.matches('[data-einzeln]')) st.einzeln = e.target.checked;
        if (e.target.matches('[data-groesse]')) st.groesse = +e.target.value;
      });
      el.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.art) { lesen(); st.art = b.dataset.art; zeichne(); }
        if (b.dataset.wie) { lesen(); st.wie = b.dataset.wie; zeichne(); }
        if (b.dataset.anzahl) { st.anzahl = +b.dataset.anzahl; $$('[data-anzahl]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); }
        if (b.dataset.niveau) { st.niveau = b.dataset.niveau; $$('[data-niveau]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); }
        if (b.dataset.typ) { const k = b.dataset.typ; st.typen = st.typen.includes(k) ? st.typen.filter(x => x !== k) : [...st.typen, k]; if (!st.typen.length) st.typen = [k]; b.setAttribute('aria-pressed', st.typen.includes(k)); }
        if (b.hasAttribute('data-klausur')) { const pid = $('[data-pid]', el).value; LL.gehe('klausur/' + pid); }
        if (b.hasAttribute('data-anlegen')) {
          lesen();
          const namen = dateiNamen(); const extra = st.extra.split('\n').map(x => x.trim()).filter(Boolean);
          if (!namen.length && !LL.schule() && st.art !== 'vokabeln') { /* ohne Dateinamen geht es trotzdem: Datei in der KI anhängen */ }
          const a = {id: neueId(), art: st.art, erstellt: Date.now(), opt: {anzahl: st.anzahl, typen: st.typen, niveau: st.niveau}, matIds: [...st.mat], teile: [], ziel: {}};
          if (st.art === 'vokabeln') { a.ziel.sprachen = st.sprachen; a.titel = `Vokabeln ${LL.nameVon(st.sprachen, 'a')}`; }
          else { const p = LL.ex.von(st.pid); if (!p && !st.neuTitel.trim()) { LL.meldung(LL.t('Gib der Arbeit einen Namen.', 'Name der Prüfung fehlt.'), 'warn'); $('[data-neu-titel]', el)?.focus(); return; } a.ziel.pid = p ? p.id : ''; a.ziel.neuTitel = st.neuTitel.trim(); a.titel = p ? p.titel : st.neuTitel.trim(); a.fach = p ? p.bereich : ''; }
          if (st.mat.length && st.wie === 'text') {
            LL.lc.pakete(st.mat, st.groesse).forEach((pk, i) => a.teile.push({id: neueId(), name: `${pk.namen.join(', ')}${pk.bereich ? ` (${pk.bereich})` : ''}`, dateien: pk.namen, text: pk.text, status: 'offen', eintraege: []}));
            extra.forEach(n => a.teile.push({id: neueId(), name: n, dateien: [n], status: 'offen', eintraege: []}));
          } else if (namen.length > 1 && st.einzeln) namen.forEach(n => a.teile.push({id: neueId(), name: n, dateien: [n], status: 'offen', eintraege: []}));
          else a.teile.push({id: neueId(), name: namen.length ? namen.join(', ') : 'Deine Dateien', dateien: namen, status: 'offen', eintraege: []});
          if (st.mat.length && st.wie === 'text' && !a.teile.length) { LL.meldung('In diesem Material steht kein lesbarer Text. Hänge die Datei lieber direkt in der KI an.', 'warn'); return; }
          auftraege().push(a); LL.merke('auftraege'); LL.gehe('auftrag/' + a.id);
        }
      });
      zeichne();
    }
  });

  /* ---------- Ein Auftrag ---------- */
  LL.seite('auftrag/', {
    titel: 'Auftrag', bereich: 'mehr', zurueck: 'lerncode', hilfe: 'auftrag',
    zeige: (el, [id]) => {
      const a = auftrag(id); if (!a) { LL.gehe('lerncode', true); return; }
      if (a.titel) LL.eigenerTitel(a.titel); else $('.kopf h1').textContent = 'Auftrag';
      const zeichne = () => {
        const n = a.teile.length, f = fertig(a); const offen = offeneEintraege(a); const gut = offen.filter(e => e.ok).length;
        const ki = LL.ki && LL.ki.bereit();
        el.innerHTML = `
          <section class="karte">
            <p class="leise">${esc({pruefung: LL.t('Lernstoff für eine Arbeit', 'Lernstoff für eine Prüfung'), vokabeln: 'Vokabeln', klausur: 'Übungsklausur', altklausur: 'Altklausur aufbereiten'}[a.art] || '')}${a.ziel.sprachen ? ' · ' + esc(LL.setSprachen(a.ziel.sprachen)) : ''}</p>
            ${n > 1 ? `<div class="balken3"><span class="b-sitzt" style="width:${f / n * 100}%"></span></div><p><b>${f} von ${n} fertig</b></p>` : ''}
            <p class="leise klein">${LL.t('Für jeden Teil: Prompt kopieren, mit der Datei in die KI geben, Antwort hier einfügen.', 'Je Teil: Prompt kopieren → KI → Antwort einfügen.')}</p>
          </section>
          <div class="teile">${a.teile.map((t, i) => { const ok = t.eintraege.filter(e => e.ok).length; const kaputt = t.eintraege.length - ok; return `<section class="karte teil ${t.status === 'fertig' ? 'fertig' : ''}" data-teil="${t.id}">
            <div class="karte-kopf"><h3>${n > 1 ? `${i + 1}. ` : ''}${esc(t.name)}</h3>${t.status === 'fertig' ? `<span class="marke-klein gut">${LL.icon('haken')} fertig</span>` : ''}</div>
            ${t.text ? `<p class="leise klein">Text aus der App, ${Math.round(t.text.length / 1000) || 1} 000 Zeichen. Bilder fehlen.</p>` : `<p class="leise klein">${LL.t('Häng diese Datei in der KI an:', 'Datei in der KI anhängen:')} <b translate="no">${esc(t.dateien.join(', ') || 'deine Datei')}</b></p>`}
            ${t.eintraege.length ? `<p class="klein">${mehrzahl(ok, 'Eintrag', 'Einträge')} gelesen${kaputt ? `, ${kaputt} unvollständig` : ''}.</p>` : ''}
            ${t.weiter ? `<p class="warn-box klein">${LL.icon('auge')} Die Antwort war noch nicht vollständig.</p>` : ''}
            <div class="kn-reihe">
              <button class="kn ${t.status === 'fertig' || t.eintraege.length ? '' : 'haupt'}" data-prompt="${t.id}">${LL.icon('einfuegen')} Prompt kopieren</button>
              ${t.weiter ? `<button class="kn haupt" data-weiterprompt="${t.id}">${LL.icon('wiederholen')} Weiter-Prompt kopieren</button>` : ''}
              <button class="kn ${t.eintraege.length && !t.weiter ? '' : 'haupt'}" data-einfuegen="${t.id}">${LL.icon('laden')} Antwort einfügen</button>
              ${ki && t.status !== 'fertig' ? `<button class="kn" data-ki="${t.id}">${LL.icon('blitz')} Mit KI erstellen</button>` : ''}
              ${t.status !== 'fertig' && t.eintraege.length ? `<button class="kn klein" data-fertig="${t.id}">Als fertig markieren</button>` : ''}
            </div></section>`; }).join('')}</div>
          <div class="unten-fest"><button class="kn gefahr klein" data-loeschen>${LL.icon('muell')}</button><a class="kn haupt gross ${gut ? '' : 'aus'}" ${gut ? `href="#/lc-vorschau/${a.id}"` : 'aria-disabled="true"'}>${n > 1 ? 'Zusammenführen und ansehen' : 'Ansehen und speichern'}${gut ? ` (${gut})` : ''}</a></div>`;
      };
      el.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        const teil = id => a.teile.find(t => t.id === id);
        if (b.dataset.prompt) { const t = teil(b.dataset.prompt); const pr = LL.lc.promptFuer(a, t); if (pr.length > 60000) LL.meldung('Der Prompt ist sehr lang. Kostenlose KIs schneiden ihn eventuell ab.', 'warn'); await LL.kiWeiter(pr, 'Prompt'); }
        if (b.dataset.weiterprompt) { const t = teil(b.dataset.weiterprompt); LL.kiWeiter(LL.lc.fortsetzen(t.letzter, t.verworfen), 'Weiter-Prompt'); }
        if (b.dataset.einfuegen) { const t = teil(b.dataset.einfuegen); const text = await einfuegenDialog(); if (!text) return; const r = uebernehmen(a, t, text); zeichne(); const m = ergebnisText(r); LL.dialog({titel: m.titel, text: m.text}); }
        if (b.dataset.fertig) { teil(b.dataset.fertig).status = 'fertig'; teil(b.dataset.fertig).weiter = false; LL.merke('auftraege'); zeichne(); }
        if (b.dataset.ki) { const t = teil(b.dataset.ki); const text = await LL.ki.lerncode(a, t); if (!text) return; const r = uebernehmen(a, t, text); zeichne(); const m = ergebnisText(r); LL.dialog({titel: m.titel, text: m.text}); }
        if (b.hasAttribute('data-loeschen') && await LL.bestaetigen('Auftrag löschen?', 'Alles, was noch nicht gespeichert ist, geht verloren. Bereits Gespeichertes bleibt in deinen Prüfungen und Sets.', 'Löschen', 'gefahr')) { LL.d.auftraege = auftraege().filter(x => x !== a); LL.merke('auftraege'); LL.gehe('lerncode'); }
      });
      zeichne();
    }
  });

  /* ---------- Einfügen ohne Auftrag (oder Beispiel) ---------- */
  LL.seite('lerncode-einfuegen', {
    titel: 'Lerncode einfügen', bereich: 'mehr', zurueck: 'lerncode', hilfe: 'lerncode',
    zeige: (el, [art]) => {
      const beispiel = art === 'beispiel';
      el.innerHTML = `<section class="karte">${beispiel ? `<p>${LL.t('So sieht ein Lerncode aus. Tippe auf „Prüfen“ und schau dir an, was die App daraus macht.', 'Beispiel eines Lerncodes. „Prüfen“ zeigt die Vorschau.')}</p>` : `<p class="leise">Füge die ganze Antwort deiner KI ein. Text davor und danach stört nicht.</p>`}
        <label class="nur-sr" for="lc-text">Lerncode</label><textarea id="lc-text" rows="14" spellcheck="false" placeholder="LERNCODE 1&#10;…&#10;ENDE">${beispiel ? esc(LL.lc.beispiel()) : ''}</textarea>
        <div class="kn-reihe"><button class="kn" data-datei>${LL.icon('datei')} Aus Datei</button><button class="kn haupt gross" data-pruefen>Prüfen</button></div>
        <p class="leise klein">${LL.icon('schloss')} Der Code wird nur als Text gelesen, nie ausgeführt.</p></section>`;
      if (LL.lcVorlage) { $('#lc-text').value = LL.lcVorlage; LL.lcVorlage = null; setTimeout(() => { const b = $('[data-pruefen]', el); if (b) b.click(); }, 0); }
      $('[data-datei]', el).onclick = async () => { const [f] = await LL.waehleDatei('.txt,.md,.lerncode,text/plain'); if (f && f.size < 3e6) $('#lc-text').value = await f.text(); };
      $('[data-pruefen]', el).onclick = () => {
        const text = $('#lc-text').value; const erg = LL.lc.lesen(text);
        if (!erg.eintraege.length) { LL.dialog({titel: 'Kein Lerncode gefunden', text: 'In dem Text steht kein Lerncode. Er beginnt mit „LERNCODE 1“ und enthält Blöcke wie [karte].'}); return; }
        const kart = String(erg.kopf.art || '').toLowerCase(); const artN = /vok/.test(kart) || erg.eintraege.some(e => e.block === 'vokabel') ? 'vokabeln' : /alt/.test(kart) ? 'altklausur' : /klausur/.test(kart) || erg.eintraege.some(e => e.block === 'aufgabe') ? 'klausur' : 'pruefung';
        const a = {id: neueId(), art: artN, erstellt: Date.now(), titel: erg.kopf.titel || (beispiel ? 'Beispiel' : 'Eingefügter Lerncode'), fach: erg.kopf.fach || '', opt: {}, matIds: [], ziel: {}, teile: [{id: neueId(), name: 'Eingefügt', dateien: [], status: 'offen', eintraege: []}], beispiel};
        if (artN === 'vokabeln') a.ziel.sprachen = {sprache: spracheAus(erg.kopf.sprache, 'en'), sprache2: spracheAus(erg.kopf.sprache2, 'de')};
        const r = uebernehmen(a, a.teile[0], text); a.teile[0].status = 'fertig';
        auftraege().push(a); LL.merke('auftraege');
        if (!erg.vollstaendig) LL.meldung('Der Code endet mitten drin. Alles Vollständige ist gerettet.', 'warn');
        LL.gehe('lc-vorschau/' + a.id);
      };
    }
  });
  /* „Englisch“ → en; unbekannt → xx */
  const spracheAus = (t, sonst) => { const g = glatt(t); if (!g) return sonst; if (LL.SPRACHEN[g]) return g; const e = Object.entries(LL.SPRACHEN).find(([k, v]) => glatt(v.name).startsWith(g) || g.startsWith(glatt(v.name).split(' ')[0])); return e ? e[0] : 'xx'; };
  LL.lc.spracheAus = spracheAus;

  /* ---------- Vorschau: ändern, löschen, speichern ---------- */
  const LABEL = {titel: 'Name', stichpunkt: 'Stichpunkte (einer pro Zeile)', zusammenfassung: 'Zusammenfassung', check: 'Checkliste (eine Aufgabe pro Zeile)', quelle: 'Fundstelle', thema: 'Thema', vorne: 'Vorderseite', hinten: 'Rückseite',
    tipp: 'Tipps (einer pro Zeile)', frage: 'Frage', loesung: 'Musterlösung', richtig: 'Richtige Antworten (eine pro Zeile)', falsch: 'Falsche Antworten (eine pro Zeile)', erklaerung: 'Erklärung', schritt: 'Schritte in richtiger Reihenfolge (einer pro Zeile)',
    gruppe: 'Gruppen („Name: Begriff, Begriff“, eine pro Zeile)', aussage: 'Aussage', stimmt: 'Stimmt die Aussage? (ja oder nein)', korrektur: 'Richtig heißt es', wort: 'Wort', bedeutung: 'Bedeutung', satz: 'Beispielsatz', text: 'Text',
    nr: 'Nummer', typ: 'Art', punkte: 'Punkte', schema: 'Punkteschema („2 P: …“, eine Zeile je Teil)', typfehler: 'Typische Fehler (einer pro Zeile)', niveau: 'Niveau', unsicher: 'Unsicher, weil …', zeit: 'Zeit (Minuten)', aufgabentyp: 'Aufgabentypen', operator: 'Operatoren', schwierigkeit: 'Schwierigkeit', wissen: 'Wissen zu Anwendung', aufbau: 'Aufbau'};
  const BNAME = {thema: 'Thema', karte: 'Karteikarte', offen: 'Offene Frage', mc: 'Multiple Choice', reihenfolge: 'Reihenfolge', sortieren: 'Sortieren', fehler: 'Fehler finden', vokabel: 'Vokabel', hinweis: 'Hinweis der KI', profil: 'Klausurprofil', aufgabe: 'Klausuraufgabe'};
  const BICON = {thema: 'liste', karte: 'karte', offen: 'bearbeiten', mc: 'auswahl', reihenfolge: 'reihenfolge', sortieren: 'sortieren', fehler: 'lupe', vokabel: 'vokabeln', hinweis: 'gluehbirne', profil: 'liste', aufgabe: 'test'};
  LL.lc.BNAME = BNAME; LL.lc.BICON = BICON;
  /* Bearbeiten eines Eintrags: alle Felder als Eingaben */
  LL.lc.bearbeiten = async e => {
    const felder = LL.lc.felder(e.block);
    const w = await LL.dialog({titel: BNAME[e.block] + ' bearbeiten', html: `<div class="lc-ed">${felder.map(([k, mehr]) => { const v = mehr ? (e.f[k] || []).join('\n') : (e.f[k] || ''); const lang = mehr || ['loesung', 'zusammenfassung', 'erklaerung', 'text', 'hinten', 'frage', 'aussage', 'korrektur'].includes(k); return `<label class="feld"><span>${esc(LABEL[k] || k)}</span>${lang ? `<textarea data-k="${k}" rows="${mehr ? 4 : 3}">${esc(v)}</textarea>` : `<input data-k="${k}" value="${esc(v)}">`}</label>`; }).join('')}</div>`,
      knoepfe: [{text: 'Abbrechen', wert: null}, {text: 'Übernehmen', art: 'haupt', wert: d => { const f = {}; felder.forEach(([k, mehr]) => { const v = $(`[data-k="${k}"]`, d).value; f[k] = mehr ? v.split('\n').map(x => x.trim()).filter(Boolean) : v.trim(); }); return f; }}]});
    if (!w) return false; e.f = w; const p = LL.lc.pruefeEintrag(e); e.ok = p === true; e.grund = p === true ? '' : p; return true;
  };

  /* Einträge aller Teile zusammenführen: Doppeltes entfernen, Themen gleichen Namens vereinen */
  LL.lc.zusammen = (a, vorhanden = new Set()) => {
    const seen = new Set(); const themen = new Map(); const liste = []; let doppelt = 0, schonDa = 0;
    offeneEintraege(a).forEach(e => {
      if (e.block === 'thema' && e.ok) { const k = glatt(e.f.titel); const t = themen.get(k); if (t) { (e.f.stichpunkt || []).forEach(s => { if (!t.f.stichpunkt.some(x => glatt(x) === glatt(s))) t.f.stichpunkt.push(s); }); (e.f.quelle || []).forEach(q => t.f.quelle.push(q)); if (!t.f.zusammenfassung && e.f.zusammenfassung) t.f.zusammenfassung = e.f.zusammenfassung; e.doppelt = true; doppelt++; return; } themen.set(k, e); e.doppelt = false; liste.push(e); return; }
      const k = LL.lc.schluessel(e); if (e.ok && seen.has(k)) { e.doppelt = true; doppelt++; return; }
      seen.add(k); e.doppelt = false;
      if (e.ok && vorhanden.has(glatt(LL.lc.kurz(e)))) { e.schonDa = true; schonDa++; if (e.aus == null) e.aus = true; }
      liste.push(e);
    });
    return {liste, doppelt, schonDa};
  };

  LL.seite('lc-vorschau/', {
    titel: 'Vorschau', bereich: 'mehr', zurueck: a => auftrag(a[0]) && !auftrag(a[0]).beispiel && auftrag(a[0]).teile.length > 1 ? 'auftrag/' + a[0] : (auftrag(a[0]) && auftrag(a[0]).teile[0].name !== 'Eingefügt' ? 'auftrag/' + a[0] : 'lerncode'), hilfe: 'lcVorschau',
    zeige: (el, [id]) => {
      const a = auftrag(id); if (!a) { LL.gehe('lerncode', true); return; }
      if (LL.lcArten[a.art] && LL.lcArten[a.art].vorschau) return LL.lcArten[a.art].vorschau(el, a);
      const vok = a.art === 'vokabeln';
      const st = {pid: a.ziel.pid || '', neuTitel: a.ziel.neuTitel || (a.kopf && a.kopf.titel) || a.titel || '', setId: a.ziel.setId || '', setTitel: (a.kopf && a.kopf.titel) || '', sprachen: a.ziel.sprachen || {sprache: 'en', sprache2: 'de'}};
      if (!vok && !st.pid) { const g = LL.ex.liste().find(p => glatt(p.titel) === glatt(st.neuTitel)); if (g) st.pid = g.id; }
      const zeichne = () => {
        const p = !vok && LL.ex.von(st.pid); const set = vok && LL.setVon(st.setId);
        const vorhanden = new Set(p ? p.aufgaben.map(x => glatt(LL.ex.kurz(x))) : set ? set.karten.map(k => glatt(k.a)) : []);
        const {liste, doppelt, schonDa} = LL.lc.zusammen(a, vorhanden);
        const hinweise = liste.filter(e => e.block === 'hinweis' && e.ok); const gut = liste.filter(e => e.ok && e.block !== 'hinweis'); const kaputt = liste.filter(e => !e.ok);
        const gewaehlt = gut.filter(e => !e.aus).length;
        const gruppen = {}; gut.filter(e => e.block !== 'thema').forEach(e => { const k = e.f.thema || (vok ? '' : 'Ohne Thema'); (gruppen[k] = gruppen[k] || []).push(e); });
        const zeile = e => `<li class="lc-zeile ${e.aus ? 'aus' : ''}"><label class="lc-haken"><input type="checkbox" data-an="${e.id}" ${e.aus ? '' : 'checked'}><span>${LL.icon(BICON[e.block])}</span></label>
          <span class="lc-text"><b ${vok ? LL.la(LL.sprA(st.sprachen)) : ''}>${esc(vok ? e.f.wort : LL.lc.kurz(e))}</b>${vok ? `<small ${LL.la(LL.sprB(st.sprachen))}>${esc(e.f.bedeutung)}</small>` : `<small class="leise">${esc(BNAME[e.block])}${e.f.quelle && (typeof e.f.quelle === 'string' ? e.f.quelle : e.f.quelle[0]) ? ' · ' + esc(typeof e.f.quelle === 'string' ? e.f.quelle : e.f.quelle[0]) : ''}${e.schonDa ? ' · schon vorhanden' : ''}</small>`}${e.ok ? '' : `<small class="schlecht">${esc(e.grund)}</small>`}</span>
          <button class="kn-icon klein" data-ed="${e.id}" aria-label="Bearbeiten">${LL.icon('bearbeiten')}</button></li>`;
        el.innerHTML = `
          ${a.beispiel ? `<p class="warn-box">${LL.icon('gluehbirne')} Das ist das Beispiel. Speichern ist erlaubt – es landet als eigene ${LL.t('Arbeit', 'Prüfung')} mit dem Namen „${esc(a.titel)}“ und lässt sich wieder löschen.</p>` : ''}
          <section class="karte"><h2>${mehrzahl(gut.length, 'Eintrag', 'Einträge')} erkannt</h2>
            <p class="leise klein">${[doppelt ? `${mehrzahl(doppelt, 'doppelter Eintrag', 'doppelte Einträge')} entfernt` : '', schonDa ? (schonDa === 1 ? 'Einer ist schon vorhanden (abgewählt)' : `${schonDa} sind schon vorhanden (abgewählt)`) : '', kaputt.length ? `${kaputt.length} unvollständig` : ''].filter(Boolean).join(' · ') || 'Schau alles durch. Häkchen weg = wird nicht gespeichert.'}</p>
            <p class="leise klein">${LL.icon('auge')} ${LL.t('Die KI kann sich irren. Prüf die Inhalte mit deinem Material.', 'KI-Inhalte können Fehler enthalten. Mit dem Material abgleichen.')}</p></section>
          ${hinweise.length ? `<section class="karte warn-box"><h3>${LL.icon('gluehbirne')} Die KI meldet</h3><ul>${hinweise.flatMap(h => [].concat(h.f.text)).filter(Boolean).map(h => `<li>${esc(h)}</li>`).join('')}</ul></section>` : ''}
          <section class="karte"><h2>Speichern in</h2>
            ${vok ? `<label class="feld"><span>Set</span><select data-set><option value="">Neues Set</option>${LL.d.sets.map(s => `<option translate="no" value="${s.id}" ${s.id === st.setId ? 'selected' : ''}>${esc(s.titel)}</option>`).join('')}</select></label>
              ${set ? `<p class="leise klein">${esc(LL.setSprachen(set))}</p>` : `<label class="feld"><span>Name des Sets</span><input data-set-titel value="${esc(st.setTitel)}" maxlength="80" placeholder="z. B. Unit 3"></label>${LL.sprachWahl(st.sprachen)}`}`
            : `<label class="feld"><span>${LL.t('Arbeit', 'Prüfung')}</span><select data-pid><option value="">Neu anlegen</option>${LL.ex.liste().map(x => `<option translate="no" value="${x.id}" ${x.id === st.pid ? 'selected' : ''}>${esc(x.titel)}</option>`).join('')}</select></label>
              ${p ? '' : `<label class="feld"><span>Name</span><input data-neu-titel value="${esc(st.neuTitel)}" maxlength="80"></label>`}`}
          </section>
          ${gut.some(e => e.block === 'thema') ? `<section class="karte"><h2>Themen</h2><ul class="lc-liste">${gut.filter(e => e.block === 'thema').map(zeile).join('')}</ul></section>` : ''}
          ${Object.entries(gruppen).map(([t, l]) => `<section class="karte"><h2>${esc(t || 'Wörter')}</h2><ul class="lc-liste">${l.map(zeile).join('')}</ul></section>`).join('')}
          ${kaputt.length ? `<section class="karte"><h2>Unvollständig</h2><p class="leise klein">Diese Einträge werden nicht gespeichert. Mit dem Stift kannst du sie ergänzen.</p><ul class="lc-liste">${kaputt.map(zeile).join('')}</ul></section>` : ''}
          <div class="unten-fest"><button class="kn" data-zurueck2>Zurück</button><button class="kn haupt gross" data-speichern ${gewaehlt ? '' : 'disabled'}>${mehrzahl(gewaehlt, 'Eintrag', 'Einträge')} speichern</button></div>`;
        if (vok && !set) LL.sprachWahlBinden(el, w => { st.sprachen = w; });
      };
      const lesen = () => { const t = $('[data-neu-titel]', el); if (t) st.neuTitel = t.value; const s = $('[data-set-titel]', el); if (s) st.setTitel = s.value; if ($('[data-spr-a]', el)) st.sprachen = LL.sprachWahlLesen(el, {}); };
      const eintrag = id => offeneEintraege(a).find(e => e.id === id);
      el.addEventListener('change', e => {
        if (e.target.dataset.an) { const x = eintrag(e.target.dataset.an); x.aus = !e.target.checked; LL.merke('auftraege'); lesen(); zeichne(); }
        if (e.target.matches('[data-pid]')) { lesen(); st.pid = e.target.value; offeneEintraege(a).forEach(x => { if (x.schonDa) { x.schonDa = false; x.aus = false; } }); zeichne(); }
        if (e.target.matches('[data-set]')) { lesen(); st.setId = e.target.value; zeichne(); }
      });
      el.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.ed) { lesen(); if (await LL.lc.bearbeiten(eintrag(b.dataset.ed))) { LL.merke('auftraege'); zeichne(); } }
        if (b.hasAttribute('data-zurueck2')) history.back();
        if (b.hasAttribute('data-speichern')) { lesen(); speichern(a, st); }
      });
      zeichne();
    }
  });

  /* ---------- Speichern in Prüfung oder Set ---------- */
  const speichern = (a, st) => {
    const {liste} = LL.lc.zusammen(a); const wahl = liste.filter(e => e.ok && !e.aus && !e.doppelt);
    const aus = LL.lc.umwandeln({eintraege: wahl, kopf: a.kopf || {}}, a.matIds);
    let ziel;
    if (a.art === 'vokabeln') {
      let set = LL.setVon(st.setId);
      if (!set) { set = {id: neueId(), titel: st.setTitel.trim() || `${LL.nameVon(st.sprachen, 'a')} ${new Date().toLocaleDateString(LL.loc())}`, sprache: st.sprachen.sprache, sprache2: st.sprachen.sprache2, nameA: st.sprachen.nameA || '', nameB: st.sprachen.nameB || '', bereich: '', erstellt: Date.now(), karten: []}; LL.d.sets.push(set); }
      const da = new Set(set.karten.map(k => glatt(k.a) + '|' + glatt(k.b))); aus.vokabeln.forEach(v => { const k = glatt(v.a) + '|' + glatt(v.b); if (!da.has(k)) { da.add(k); set.karten.push(v); } });
      LL.merke('sets'); ziel = 'set/' + set.id;
    } else {
      let p = LL.ex.von(st.pid);
      if (!p) { const b = bereiche(); const fach = (a.kopf && a.kopf.fach) || a.fach || ''; p = {id: neueId(), titel: st.neuTitel.trim() || a.titel || 'Neue Prüfung', bereich: b.find(x => glatt(x) === glatt(fach)) || fach.slice(0, 60), datum: '', material: [...(a.matIds || [])], erstellt: Date.now(), themen: [], aufgaben: []}; LL.ex.liste().push(p); }
      LL.lc.inPruefung(p, aus, a.matIds);
      LL.merke('pruefungen'); ziel = 'pruefung/' + p.id;
    }
    wahl.forEach(e => { e.gespeichert = true; }); liste.filter(e => e.block === 'hinweis').forEach(e => { e.gespeichert = true; });
    if (a.teile.every(t => t.status === 'fertig') && !offeneEintraege(a).some(e => e.ok && !e.aus && !e.doppelt)) LL.d.auftraege = auftraege().filter(x => x !== a);
    LL.merke('auftraege');
    LL.meldung(`${mehrzahl(wahl.filter(e => e.block !== 'hinweis').length, 'Eintrag', 'Einträge')} gespeichert.`, 'gut'); LL.gehe(ziel);
  };
  /* Themen und Aufgaben in eine Prüfung einfügen (auch vom Klausurgenerator benutzt) */
  LL.lc.inPruefung = (p, aus, matIds = []) => {
    const thema = titel => { const t0 = (titel || '').trim() || 'Allgemein'; let t = p.themen.find(x => glatt(x.titel) === glatt(t0)); if (!t) { t = {id: neueId(), titel: t0.slice(0, 120), stichpunkte: [], checkliste: [], quellen: []}; p.themen.push(t); } return t; };
    aus.themen.forEach(x => {
      const t = thema(x.titel);
      x.stichpunkte.forEach(s => { if (!(t.stichpunkte || []).some(y => glatt(y) === glatt(s))) (t.stichpunkte = t.stichpunkte || []).push(s); });
      if (x.zusammenfassung && !t.zusammenfassung) t.zusammenfassung = x.zusammenfassung;
      x.checkliste.forEach(c => { if (!(t.checkliste || []).some(y => glatt(y.text) === glatt(c))) (t.checkliste = t.checkliste || []).push({id: neueId(), text: c, erledigt: false}); });
      x.quellen.filter(q => q && q.m).forEach(q => { t.quellen = t.quellen || []; if (!t.quellen.some(y => y.m === q.m && y.s === q.s)) t.quellen.push({m: q.m, s: q.s}); });
    });
    const da = new Set(p.aufgaben.map(x => glatt(LL.ex.kurz(x))));
    aus.aufgaben.forEach(x => { const k = glatt(LL.ex.kurz(x)); if (da.has(k)) return; da.add(k); const t = thema(x.themaTitel); const a = Object.assign({}, x, {thema: t.id}); delete a.themaTitel; delete a.lc; if (!a.tipps || !a.tipps.length) delete a.tipps; p.aufgaben.push(a); });
    (matIds || []).forEach(m => { p.material = p.material || []; if (!p.material.includes(m) && LL.d.material.some(x => x.id === m)) p.material.push(m); });
  };
}
