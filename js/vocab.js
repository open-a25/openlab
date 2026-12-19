/* OpenLab – VocabLab: Sets anlegen (tippen, einfügen, Datei, Foto), prüfen, bearbeiten, teilen, laden. */
'use strict';
{
  const LL = window.LL, {esc, neueId, mehrzahl, glatt, $, $$} = LL.u;
  const bereiche = () => LL.schule() ? (LL.d.profil.faecher || []) : (LL.d.profil.module || []);
  /* Sprache zu einem Fach: „Russisch“ → ru usw. */
  const SPRACHFACH = f => { const e = Object.entries(LL.SPRACHEN).find(([k, v]) => k !== 'de' && k !== 'xx' && (v.name === f || v.name.split(' ')[0] === f)); return e ? e[0] : null; };
  /* Sprachen für ein neues Set: zuletzt benutzte, sonst aus den Fächern */
  const standardWahl = () => {
    const z = LL.d.profil.sprachen; if (z && LL.SPRACHEN[z.sprache]) return Object.assign({}, z);
    if (!LL.schule()) return {sprache: 'de', sprache2: 'de'};
    const f = (LL.d.profil.faecher || []).map(SPRACHFACH).find(Boolean); return {sprache: f || 'en', sprache2: 'de'};
  };
  /* ---------- Sprachwahl für ein Set: Seite A und Seite B, beliebige Sprachen ---------- */
  const HAEUFIG = ['en', 'fr', 'es', 'la', 'it', 'tr', 'ru', 'ar', 'pl', 'de'];
  const optionen = (aktiv, ohne = []) => {
    const o = ([k, v]) => `<option value="${k}" ${k === aktiv ? 'selected' : ''}>${esc(v.name)}</option>`;
    const alle = Object.entries(LL.SPRACHEN).filter(([k]) => !ohne.includes(k));
    return `<optgroup label="Häufig">${alle.filter(([k]) => HAEUFIG.includes(k)).sort((x, y) => HAEUFIG.indexOf(x[0]) - HAEUFIG.indexOf(y[0])).map(o).join('')}</optgroup>
      <optgroup label="Weitere Sprachen">${alle.filter(([k]) => !HAEUFIG.includes(k) && k !== 'xx').sort((x, y) => x[1].name.localeCompare(y[1].name, 'de')).map(o).join('')}</optgroup>
      ${ohne.includes('xx') ? '' : `<optgroup label="Nicht dabei?">${o(['xx', {name: 'Andere Sprache (Name eintippen)'}])}</optgroup>`}`;
  };
  LL.sprachWahl = set => {
    const fach = LL.istFach(set); const a = LL.sprA(set), b = LL.sprB(set);
    return `<div class="sprach-wahl">
      <label class="feld"><span>${LL.t('Was lernst du?', 'Inhalt')}</span><select data-spr-a>
        <optgroup label="Fachbegriffe"><option value="fach" ${fach ? 'selected' : ''}>Fachbegriffe mit Erklärung</option></optgroup>${optionen(fach ? '' : a)}</select></label>
      <label class="feld" data-name-a ${!fach && a === 'xx' ? '' : 'hidden'}><span>Name der Sprache</span><input data-name-a-in value="${esc(set.nameA || '')}" maxlength="30" placeholder="z. B. Tigrinya"></label>
      <label class="feld"><span data-b-titel>${fach ? 'Sprache der Begriffe' : LL.t('Übersetzung auf', 'Übersetzung in')}</span><select data-spr-b>${optionen(b)}</select></label>
      <label class="feld" data-name-b ${b === 'xx' ? '' : 'hidden'}><span>Name der Sprache</span><input data-name-b-in value="${esc(set.nameB || '')}" maxlength="30" placeholder="z. B. Paschtu"></label>
      <p class="leise klein" data-ocr-hinweis></p></div>`;
  };
  /* liest die Wahl in set (sprache, sprache2, nameA, nameB) */
  LL.sprachWahlLesen = (el, set) => {
    const a = $('[data-spr-a]', el).value, b = $('[data-spr-b]', el).value;
    if (a === 'fach') { set.sprache = b; set.sprache2 = b; } else { set.sprache = a; set.sprache2 = b; }
    const na = $('[data-name-a-in]', el), nb = $('[data-name-b-in]', el);
    set.nameA = set.sprache === 'xx' && na ? na.value.trim().slice(0, 30) : ''; set.nameB = set.sprache2 === 'xx' && nb ? nb.value.trim().slice(0, 30) : '';
    if (set.sprache === set.sprache2 && set.sprache === 'xx') set.nameA = set.nameB = set.nameA || set.nameB;
    return set;
  };
  /* Felder ein- und ausblenden, ohne neu zu zeichnen */
  LL.sprachWahlBinden = (el, nachher) => {
    const neu = () => {
      const a = $('[data-spr-a]', el).value, b = $('[data-spr-b]', el).value;
      $('[data-name-a]', el).hidden = a !== 'xx'; $('[data-name-b]', el).hidden = b !== 'xx';
      $('[data-b-titel]', el).textContent = a === 'fach' ? 'Sprache der Begriffe' : LL.t('Übersetzung auf', 'Übersetzung in');
      const w = LL.sprachWahlLesen(el, {}); const fehlt = LL.ocrFehlt(w.sprache, w.sprache2); const h = $('[data-ocr-hinweis]', el);
      if (h) h.textContent = fehlt.length ? `Fotos und Scans: Für ${[...new Set(fehlt)].join(' und ')} kann die App Text auf Bildern nicht sicher erkennen. Eintippen, Einfügen und Dateien mit Text (Word, PDF, Excel) gehen.` : '';
      if (el._sprNach) el._sprNach(w);
    };
    if (nachher) el._sprNach = nachher;
    if (!el._sprGebunden) { el._sprGebunden = true;
      el.addEventListener('change', e => { if (e.target.matches('[data-spr-a],[data-spr-b]')) neu(); });
      el.addEventListener('input', e => { if (e.target.matches('[data-name-a-in],[data-name-b-in]') && el._sprNach) el._sprNach(LL.sprachWahlLesen(el, {})); }); }
    if ($('[data-spr-a]', el)) neu();
  };
  LL.setVon = id => LL.d.sets.find(s => s.id === id);
  const seitenA = s => LL.istFach(s) ? 'Begriff' : LL.nameVon(s, 'a');
  const seitenB = s => LL.istFach(s) ? 'Erklärung' : LL.nameVon(s, 'b');
  LL.seitenNamen = s => [seitenA(s), seitenB(s)];

  /* ---------- Liste der Sets ---------- */
  /* Wann zuletzt geübt (für die Sortierung) */
  LL.setZuletzt = s => s.karten.reduce((m, k) => Math.max(m, (LL.wh.stand(`v:${s.id}:${k.id}`) || {}).zuletzt || 0), 0) || s.erstellt || 0;
  const setKarte = (s, si) => { const f = LL.fortschrittBalken(s); const dran = s.karten.filter(k => LL.wh.faellig(`v:${s.id}:${k.id}`)).length; return `<a class="karte set-karte" href="#/set/${s.id}">
          <div class="set-karte-kopf">${window.LA ? `<span class="ol-bild f${si % 4 + 1}">${LA.bild(LL.istFach && LL.istFach(s) ? 'mag' : 'karten')}</span>` : ''}<b translate="no">${esc(s.titel)}</b>${s.beispiel ? '<span class="marke-klein">Beispiel</span>' : ''}</div>
          <small class="leise">${esc(LL.setSprachen(s))} · ${mehrzahl(s.karten.length, 'Karte', 'Karten')}</small>
          ${f.html}<small>${f.sitzt} sitzen${dran ? ` · <b>${dran} dran</b>` : ''}</small></a>`; };
  LL.seite('vokabeln', {
    titel: 'VocabLab', untertitel: () => LL.bereichInfo.vokabeln().kurz, hilfe: 'vokabeln',
    zeige: el => {
      const fh = LL.heute().fehler.length;
      /* Gruppen nach Sprache, Fachbegriffe zuletzt; in jeder Gruppe das zuletzt Geübte oben */
      const gruppen = new Map();
      LL.d.sets.forEach(s => { const g = LL.istFach(s) ? '' : LL.nameVon(s, 'a'); if (!gruppen.has(g)) gruppen.set(g, []); gruppen.get(g).push(s); });
      const namen = [...gruppen.keys()].sort((a, b) => !a ? 1 : !b ? -1 : LL.tr(a).localeCompare(LL.tr(b), LL.loc()));
      let si = 0;
      el.innerHTML = `
        <p class="bereich-satz">${esc(LL.bereichInfo.vokabeln().satz)} <a href="#/pruefungen">${LL.t('Andere Fächer: ExamLab', 'Andere Fächer: ExamLab')}</a></p>
        <div class="kn-reihe"><a class="kn haupt gross" href="#/neu">${LL.icon('plus')} Neues Set</a><button class="kn gross" data-laden>${LL.icon('laden')} Set-Datei laden</button></div>
        ${fh ? `<a class="karte zeile-link" href="#/fehlerheft">${LL.icon('heft')}<span><b>Fehlerheft</b><small class="leise">${mehrzahl(fh, 'Eintrag', 'Einträge')} zum Wiederholen</small></span>${LL.icon('weiter')}</a>` : ''}
        ${namen.map(g => `<section class="gruppe"><h2 class="abschnitt">${g ? esc(g) : 'Fachbegriffe'}</h2><div class="set-gitter">${gruppen.get(g).sort((a, b) => LL.setZuletzt(b) - LL.setZuletzt(a)).map(s => setKarte(s, si++)).join('')}</div></section>`).join('')
          || `<section class="karte mitte">${LL.szene('eingeben')}<p><b>Noch kein Vokabelset.</b></p><p class="leise">Leg ein Set für eine Sprache an: Wörter tippen, einfügen, aus einer Datei oder mit einem Foto.</p><div class="kn-reihe mitte"><a class="kn haupt" href="#/neu">${LL.icon('plus')} Erstes Set anlegen</a><button class="kn" data-beispiel-set>${LL.icon('auge')} Beispiel ansehen</button></div></section>`}`;
      el.querySelector('[data-laden]').onclick = async () => { const [f] = await LL.waehleDatei('.json,application/json'); if (f) setLaden(await f.text()); };
      const bs = el.querySelector('[data-beispiel-set]'); if (bs) bs.onclick = () => { const s = LL.beispielSet('schule'); LL.d.sets.push(s); LL.merke('sets'); LL.gehe('set/' + s.id); };
    }
  });

  /* Fachbegriffe ohne Fremdsprache passen besser ins ExamLab: auf Wunsch verschieben, mit Lernstand und Fehlerheft */
  LL.setInsExamLab = async s => {
    const liste = LL.ex.liste().filter(p => !p.beispiel);
    const w = await LL.dialog({titel: 'Ins ExamLab verschieben', html: `<p>Die Karten aus „<span translate="no">${esc(s.titel)}</span>“ werden ein Thema im ExamLab. Dein Lernstand bleibt erhalten.</p><p class="feld-titel">${LL.t('In welche Arbeit?', 'In welche Prüfung?')}</p>
      <div class="wege eng">${liste.map(p => `<button class="weg" data-wert="${p.id}">${LL.icon('pruefung')}<b translate="no">${esc(p.titel)}</b></button>`).join('')}<button class="weg" data-wert="neu">${LL.icon('plus')}<b>${LL.t('Neue Arbeit', 'Neue Prüfung')}</b><span translate="no">${esc(s.titel)}</span></button></div>`, knoepfe: [{text: 'Abbrechen', wert: null}]});
    if (!w) return;
    let p = liste.find(x => x.id === w);
    if (!p) { p = {id: neueId(), titel: s.titel, bereich: s.bereich || '', datum: '', material: [], themen: [], aufgaben: [], erstellt: Date.now()}; LL.ex.liste().push(p); }
    const th = {id: neueId(), titel: s.titel, stichpunkte: [], checkliste: [], quellen: []}; p.themen.push(th);
    s.karten.forEach(k => {
      const a = {id: neueId(), thema: th.id, typ: 'karte', vorne: {text: k.a}, hinten: {text: k.satz ? `${k.b}\n\n${k.satz}` : k.b}}; p.aufgaben.push(a);
      const alt = `v:${s.id}:${k.id}`, neu = `e:${p.id}:${a.id}`;
      if (LL.d.lernstand[alt]) LL.d.lernstand[neu] = LL.d.lernstand[alt];
      if (LL.d.fehlerheft[alt]) LL.d.fehlerheft[neu] = Object.assign({}, LL.d.fehlerheft[alt], {k: neu});
    });
    LL.wh.vergiss(`v:${s.id}:`); if (LL.d.welt) delete LL.d.welt['v:' + s.id];
    LL.d.sets = LL.d.sets.filter(x => x.id !== s.id); LL.merke('sets', 'pruefungen', 'lernstand', 'fehlerheft');
    LL.meldung(`Verschoben: „${s.titel}“ ist jetzt im ExamLab.`, 'gut'); LL.gehe('pruefung/' + p.id);
  };

  /* ---------- Teilen: nur Titel, Sprache und Wörter, nichts Persönliches ---------- */
  const teilDaten = s => ({app: 'OpenLab', art: 'set', version: 1, titel: s.titel, sprache: s.sprache, sprache2: LL.sprB(s), nameA: s.nameA || '', nameB: s.nameB || '', karten: s.karten.map(k => ({a: k.a, b: k.b, satz: k.satz || ''}))});
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };
  const packen = async obj => { const roh = new TextEncoder().encode(JSON.stringify({t: obj.titel, s: obj.sprache, s2: obj.sprache2, na: obj.nameA || undefined, nb: obj.nameB || undefined, k: obj.karten.map(k => k.satz ? [k.a, k.b, k.satz] : [k.a, k.b])})); if (window.CompressionStream) { const z = new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); return 'z' + b64(z); } return 'j' + b64(roh); };
  const entpacken = async t => { let u = unb64(t.slice(1)); if (t[0] === 'z') { if (!window.DecompressionStream) throw new Error('Dieser Browser kann den Link nicht öffnen. Lass dir das Set als Datei schicken.'); u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } const j = JSON.parse(new TextDecoder().decode(u)); return {app: 'OpenLab', art: 'set', version: 1, titel: j.t, sprache: j.s, sprache2: j.s2 || 'de', nameA: j.na || '', nameB: j.nb || '', karten: (j.k || []).map(x => ({a: x[0], b: x[1], satz: x[2] || ''}))}; };
  /* Eingehende Daten nur als Text lesen und begrenzen */
  const pruefeSet = j => {
    if (!j || !['OpenLab', 'LernLab'].includes(j.app) || j.art !== 'set' || !Array.isArray(j.karten)) throw new Error('Das ist keine OpenLab-Set-Datei.');
    const txt = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
    const karten = j.karten.slice(0, 3000).map(k => ({id: neueId(), a: txt(k && k.a, 200), b: txt(k && k.b, 400), satz: txt(k && k.satz, 300)})).filter(k => k.a || k.b);
    if (!karten.length) throw new Error('In dem Set sind keine Wörter.');
    const sp = x => LL.SPRACHEN[x] ? x : 'xx';
    return {id: neueId(), titel: txt(j.titel, 80) || 'Geteiltes Set', sprache: sp(j.sprache), sprache2: j.sprache2 ? sp(j.sprache2) : 'de', nameA: txt(j.nameA, 30), nameB: txt(j.nameB, 30), bereich: '', erstellt: Date.now(), karten};
  };
  const vorschau = async set => {
    const ok = await LL.dialog({titel: 'Set übernehmen?', html: `<p><b translate="no">${esc(set.titel)}</b><br><span class="leise">${esc(LL.setSprachen(set))} · ${mehrzahl(set.karten.length, 'Karte', 'Karten')}</span></p><ul class="vorschau-liste">${set.karten.slice(0, 6).map(k => `<li><span ${LL.la(LL.sprA(set))}>${esc(k.a)}</span> – <span ${LL.la(LL.sprB(set))}>${esc(k.b)}</span></li>`).join('')}${set.karten.length > 6 ? '<li class="leise">…</li>' : ''}</ul>`, knoepfe: [{text: 'Abbrechen', wert: false}, {text: 'Übernehmen', wert: true, art: 'haupt'}]});
    if (!ok) { if (location.hash.startsWith('#/teilen/')) LL.gehe('vokabeln', true); return; } LL.d.sets.push(set); LL.merke('sets'); LL.meldung('Set gespeichert.', 'gut'); LL.gehe('set/' + set.id);
  };
  const setLaden = async text => { try { await vorschau(pruefeSet(JSON.parse(text))); } catch (e) { LL.dialog({titel: 'Das ging nicht', text: e instanceof SyntaxError ? 'Die Datei lässt sich nicht lesen.' : e.message}); } };
  LL.seite('teilen/', {
    titel: 'Geteiltes Set', vollbild: true, zurueck: 'vokabeln',
    zeige: (el, [d]) => { el.innerHTML = '<p class="leise">Wird gelesen …</p>'; entpacken(d || '').then(j => vorschau(pruefeSet(j))).catch(e => { el.innerHTML = `<div class="karte"><p>${esc(e.message && / /.test(e.message) && !/JSON|atob|token/i.test(e.message) ? e.message : 'Der Link ist unvollständig oder beschädigt.')}</p><a class="kn haupt" href="#/vokabeln">Zu den Vokabeln</a></div>`; }); }
  });
  const teilen = LL.setTeilen = async s => {
    const d = teilDaten(s); const code = await packen(d); const link = location.origin + location.pathname + '#/teilen/' + code; const lang = link.length > 6000;
    const w = await LL.dialog({titel: 'Set teilen', html: `<p class="leise">Geteilt werden nur Titel, Sprache und Wörter. Dein Lernstand und persönliche Daten bleiben hier.</p>${lang ? '<p class="klein">Das Set ist für einen Link zu groß. Teile es als Datei.</p>' : ''}${location.protocol === 'file:' || /localhost|127\.0\.0\.1/.test(location.host) ? '<p class="klein leise">Hinweis: Die App läuft gerade nur auf diesem Rechner. Ein Link funktioniert für andere erst, wenn die App im Internet steht.</p>' : ''}`, knoepfe: [{text: 'Als Datei speichern', wert: 'datei', art: lang ? 'haupt' : ''}, ...(lang ? [] : [{text: 'Link kopieren', wert: 'link', art: 'haupt'}]), {text: 'Schließen', wert: null}]});
    if (w === 'datei') LL.speichereDatei(s.titel.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '-') + '.openlab.json', JSON.stringify(d, null, 1));
    if (w === 'link') { try { await navigator.clipboard.writeText(link); LL.meldung('Link kopiert.', 'gut'); } catch (e) { LL.dialog({titel: 'Link', html: `<p class="leise">Kopieren ging nicht automatisch. Markiere den Link und kopiere ihn:</p><textarea class="link-feld" readonly rows="4">${esc(link)}</textarea>`}); } }
  };

  /* ---------- Ein Set ---------- */
  const UEB = [['karten', 'Karteikarten', 'karte'], ['auswahl', 'Auswahl', 'auswahl'], ['schreiben', 'Schreiben', 'tippen'], ['zuordnen', 'Zuordnen', 'zuordnen'], ['hoeren', 'Hören', 'hoeren'], ['hand', 'Mit der Hand', 'stift'], ['probetest', 'Probetest', 'test']];
  LL.seite('set/', {
    titel: 'Set', bereich: 'vokabeln', zurueck: 'vokabeln', hilfe: 'set',
    zeige: (el, [id]) => {
      const s = LL.setVon(id); if (!s) { el.innerHTML = '<div class="karte"><p>Dieses Set gibt es nicht mehr.</p><a class="kn" href="#/vokabeln">Zu den Vokabeln</a></div>'; return; }
      LL.eigenerTitel(s.titel);
      const zeichne = () => {
        const f = LL.fortschrittBalken(s); const n = s.karten.length; const hoeren = LL.kannHoeren(LL.sprA(s));
        const dran = s.karten.filter(k => LL.wh.faellig(`v:${s.id}:${k.id}`)).length; const neu = f.neu;
        const spiele = LL.schule() || LL.d.profil.spiele !== false;
        el.innerHTML = `
          <section class="karte">
            <p class="leise">${esc(LL.setSprachen(s))}${s.bereich && s.bereich !== LL.nameVon(s, 'a') ? ' · ' + esc(s.bereich) : ''} · ${mehrzahl(n, 'Karte', 'Karten')} ${s.beispiel ? '<span class="marke-klein">Beispiel</span>' : ''}</p>
            ${f.html}<p class="klein"><span class="punkt sitzt"></span>${f.sitzt} sitzen <span class="punkt lernen"></span>${f.lernen} im Lernen <span class="punkt neu"></span>${neu} neu</p>
            ${n ? `<a class="kn haupt gross breit" href="#/ueben/${s.id}/mix">${LL.t('Jetzt üben', 'Lernen')}</a><p class="leise klein mitte">${dran ? `${dran} dran` : 'Nichts fällig'}${neu ? ` · ${neu} neu` : ''}</p>` : '<p>Das Set ist leer. Füge Wörter hinzu.</p>'}
          </section>
          ${LL.istFach(s) && !s.beispiel && !s.examHinweisWeg ? `<aside class="tipp">${LL.icon('pruefung')}<p><b>Passt besser ins ExamLab.</b> Fachbegriffe ohne Fremdsprache übst du dort zusammen mit Themen und Aufgaben.</p><button class="kn klein" data-ins-exam>Verschieben</button><button class="kn-icon klein" data-exam-weg aria-label="Hinweis ausblenden">${LL.icon('zu')}</button></aside>` : ''}
          ${LL.tipp('testen')}
          ${n ? `<section><h2 class="abschnitt">${LL.t('Übungen', 'Übungsarten')}</h2><div class="uebungen">
            ${UEB.map(([k, t, i]) => k === 'hoeren' && !hoeren ? '' : `<a class="uebung" href="#/${k === 'hand' ? 'hand' : 'ueben'}/${s.id}${k === 'hand' ? '' : '/' + k}">${LL.icon(i)}<span>${t}</span></a>`).join('')}
          </div>${hoeren ? '' : `<p class="leise klein">${!(LL.SPRACHEN[LL.sprA(s)] || {}).stimme?.length ? `Für ${esc(LL.nameVon(s, 'a'))} gibt es keine Vorlese-Stimme. Darum fehlt „Hören“.` : `Dein Gerät hat gerade keine Vorlese-Stimme für ${esc(LL.nameVon(s, 'a'))}. Darum fehlt „Hören“.`}</p>`}</section>` : ''}
          ${n >= 3 && spiele ? `<section><h2 class="abschnitt">${LL.t('Spiele', 'Spiele')}</h2><div class="uebungen spiele">
            <a class="uebung" href="#/spiel/${s.id}/paare">${LL.icon('paare')}<span>Paare finden</span></a>
            ${n >= 4 ? `<a class="uebung" href="#/spiel/${s.id}/blitz">${LL.icon('blitz')}<span>Blitzrunde</span></a>` : ''}
          </div></section>` : ''}
          <section class="karte"><div class="karte-kopf"><h2>Wörter</h2><span class="kn-reihe klein-kn"><a class="kn klein" href="#/bearbeiten/${s.id}">${LL.icon('bearbeiten')} Bearbeiten</a></span></div>
            <ul class="wortliste">${s.karten.map(k => `<li><span class="punkt ${LL.wh.status(`v:${s.id}:${k.id}`)}" title="${{neu: 'neu', lernen: 'im Lernen', sitzt: 'sitzt'}[LL.wh.status(`v:${s.id}:${k.id}`)]}"></span><b ${LL.la(LL.sprA(s))}>${esc(k.a)}</b><span ${LL.la(LL.sprB(s))}>${esc(k.b)}</span></li>`).join('')}</ul>
          </section>
          <div class="kn-reihe"><button class="kn" data-teilen>${LL.icon('teilen')} Teilen</button><button class="kn" data-anki>${LL.icon('hochladen')} Für Anki speichern</button>${LL.istFach(s) ? `<button class="kn" data-ins-exam>${LL.icon('pruefung')} Ins ExamLab verschieben</button>` : ''}<button class="kn" data-reset>${LL.icon('rueckgaengig')} Lernstand zurücksetzen</button><button class="kn gefahr" data-loeschen>${LL.icon('muell')} Set löschen</button></div>`;
        el.querySelectorAll('[data-ins-exam]').forEach(x => { x.onclick = () => LL.setInsExamLab(s); });
        const iw = el.querySelector('[data-exam-weg]'); if (iw) iw.onclick = () => { s.examHinweisWeg = true; LL.merke('sets'); iw.closest('.tipp').remove(); };
        el.querySelector('[data-teilen]').onclick = () => teilen(s);
        el.querySelector('[data-anki]').onclick = () => LL.ankiFrage(s.titel, s.karten.map(k => [k.a, k.satz ? `${k.b}\n\n${k.satz}` : k.b]));
        el.querySelector('[data-reset]').onclick = async () => { if (await LL.bestaetigen('Lernstand zurücksetzen?', 'Alle Wörter dieses Sets gelten danach wieder als neu. Die Wörter selbst bleiben.', 'Zurücksetzen', 'gefahr')) { LL.wh.vergiss(`v:${s.id}:`); zeichne(); } };
        el.querySelector('[data-loeschen]').onclick = async () => { if (await LL.bestaetigen('Set löschen?', `„${s.titel}“ und der Lernstand dazu werden von diesem Gerät gelöscht.`, 'Löschen', 'gefahr')) { LL.wh.vergiss(`v:${s.id}:`); LL.d.sets = LL.d.sets.filter(x => x.id !== s.id); LL.merke('sets'); LL.gehe('vokabeln'); } };
      };
      zeichne(); LL.on('stimmen', () => { if (el.isConnected) zeichne(); });
    }
  });

  /* ---------- Editor: Wörter prüfen und bearbeiten ---------- */
  const editor = (el, set, opt = {}) => {
    const b = bereiche(); const [na, nb] = LL.seitenNamen(set);
    const zeile = (k, i) => `<div class="ed-zeile ${k.pruefen ? 'pruefen' : ''}" data-i="${i}">
      <label class="nur-sr" for="a${i}">${esc(na)}, Zeile ${i + 1}</label><input id="a${i}" class="ed-a" value="${esc(k.a)}" placeholder="${esc(na)}" autocomplete="off" autocapitalize="off" spellcheck="false" ${LL.la(LL.sprA(set))}>
      <label class="nur-sr" for="b${i}">${esc(nb)}, Zeile ${i + 1}</label><input id="b${i}" class="ed-b" value="${esc(k.b)}" placeholder="${esc(nb)}" autocomplete="off" ${LL.la(LL.sprB(set))}>
      <button class="kn-icon klein" data-weg="${i}" aria-label="Zeile ${i + 1} löschen">${LL.icon('muell')}</button>
      ${k.satz ? `<input class="ed-satz" value="${esc(k.satz)}" placeholder="Beispielsatz" aria-label="Beispielsatz ${i + 1}">` : ''}
      ${k.pruefen ? `<small class="ed-warn">${k.pruefen === 'fehlt' ? 'Hier fehlt etwas.' : 'Bitte genau prüfen: schwer zu lesen.'}</small>` : ''}</div>`;
    const lesen = () => { $$('.ed-zeile', el).forEach(z => { const k = set.karten[+z.dataset.i]; k.a = z.querySelector('.ed-a').value.trim(); k.b = z.querySelector('.ed-b').value.trim(); const sz = z.querySelector('.ed-satz'); if (sz) k.satz = sz.value.trim(); }); };
    const zeichne = () => {
      const flag = set.karten.filter(k => k.pruefen).length;
      el.innerHTML = `
        ${opt.kopf || ''}
        ${flag ? `<p class="warn-box">${LL.icon('auge')} ${mehrzahl(flag, 'Zeile ist', 'Zeilen sind')} markiert. Prüfe sie besonders genau.</p>` : ''}
        <section class="karte">
          <label class="feld"><span>Name des Sets</span><input data-titel value="${esc(set.titel)}" placeholder="z. B. Unit 3 – Freizeit" maxlength="80"></label>
          ${LL.sprachWahl(set)}
          <div class="feld-reihe">
            ${b.length ? `<label class="feld"><span>${LL.t('Fach', 'Modul')}</span><select data-bereich><option value="">Ohne</option>${[...new Set([...b, set.bereich].filter(Boolean))].map(x => `<option ${x === set.bereich ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>` : ''}
          </div>
        </section>
        <section class="karte">
          <div class="ed-kopf"><span>${esc(na)}</span><span>${esc(nb)}</span></div>
          <div class="ed-liste">${set.karten.map(zeile).join('')}</div>
          <button class="kn" data-neu>${LL.icon('plus')} Zeile hinzufügen</button>
        </section>
        <div class="unten-fest"><button class="kn" data-abbruch>Abbrechen</button><button class="kn haupt gross" data-speichern>Speichern (${set.karten.filter(k => k.a || k.b).length})</button></div>`;
    };
    el.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.weg) { lesen(); set.karten.splice(+t.dataset.weg, 1); zeichne(); }
      if (t.hasAttribute('data-neu')) { lesen(); set.karten.push({id: neueId(), a: '', b: '', satz: ''}); zeichne(); const z = $$('.ed-a', el); z[z.length - 1].focus(); }
      if (t.hasAttribute('data-abbruch')) opt.abbrechen ? opt.abbrechen() : history.back();
      if (t.hasAttribute('data-speichern')) {
        lesen(); LL.sprachWahlLesen(el, set); set.titel = $('[data-titel]', el).value.trim() || (LL.istFach(set) ? 'Fachbegriffe' : LL.nameVon(set, 'a')) + ' ' + new Date().toLocaleDateString(LL.loc());
        LL.d.profil.sprachen = {sprache: set.sprache, sprache2: set.sprache2, nameA: set.nameA || '', nameB: set.nameB || ''}; LL.merke('profil'); const bs = $('[data-bereich]', el); if (bs) set.bereich = bs.value;
        set.karten = set.karten.filter(k => k.a || k.b).map(k => ({id: k.id || neueId(), a: k.a, b: k.b, satz: k.satz || ''}));
        if (!set.karten.length) { LL.meldung('Es gibt noch keine Wörter zum Speichern.', 'warn'); return; }
        const leer = set.karten.filter(k => !k.a || !k.b).length;
        const fertig = () => { const alt = LL.setVon(set.id); if (alt) Object.assign(alt, set); else LL.d.sets.push(set); LL.merke('sets'); LL.meldung('Gespeichert.', 'gut'); LL.gehe('set/' + set.id, true); };
        if (leer) LL.bestaetigen('Trotzdem speichern?', `Bei ${mehrzahl(leer, 'Zeile', 'Zeilen')} fehlt eine Seite. Diese Wörter kannst du erst richtig üben, wenn beide Seiten da sind.`, 'Speichern').then(j => j && fertig()); else fertig();
      }
    });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.ed-b')) { e.preventDefault(); const z = e.target.closest('.ed-zeile'); const n = z.nextElementSibling; if (n) n.querySelector('.ed-a').focus(); else el.querySelector('[data-neu]').click(); } });
    el.addEventListener('input', e => { if (e.target.matches('.ed-a,.ed-b')) { const z = e.target.closest('.ed-zeile'); if (z.classList.contains('pruefen')) { z.classList.remove('pruefen'); const w = z.querySelector('.ed-warn'); if (w) w.remove(); set.karten[+z.dataset.i].pruefen = ''; } } });
    el.addEventListener('change', e => { if (e.target.matches('[data-spr-a],[data-spr-b]')) { lesen(); LL.sprachWahlLesen(el, set); set.titel = $('[data-titel]', el).value; zeichne(); LL.sprachWahlBinden(el); } });
    zeichne(); LL.sprachWahlBinden(el);
    /* Für den KI-Helfer: Karten direkt als neue Zeilen in die offene Liste */
    LL.editorDazu = {el, dazu: paare => { lesen(); set.karten = set.karten.filter(k => k.a || k.b); const da = new Set(set.karten.map(k => glatt(k.a))); let n = 0;
      paare.forEach(([a, b]) => { if (da.has(glatt(a))) return; da.add(glatt(a)); set.karten.push({id: neueId(), a: a.slice(0, 200), b: b.slice(0, 400), satz: ''}); n++; }); zeichne(); LL.sprachWahlBinden(el); return n; }};
  };

  LL.seite('bearbeiten/', {
    titel: 'Set bearbeiten', bereich: 'vokabeln', zurueck: a => 'set/' + a[0],
    zeige: (el, [id]) => { const s = LL.setVon(id); if (!s) { LL.gehe('vokabeln'); return; } editor(el, JSON.parse(JSON.stringify(s)), {abbrechen: () => LL.gehe('set/' + id)}); }
  });

  /* ---------- Neues Set ---------- */
  const lesenUndPruefen = async (el, dateien, w) => {
    const stopp = {abbruch: false};
    el.innerHTML = `<section class="karte"><h2>Wird gelesen …</h2><div class="fortschritt" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span style="width:0%"></span></div><p class="klein" data-text>Wird geöffnet</p><button class="kn" data-stopp>Abbrechen</button><p class="hinweis-klein">${LL.icon('schloss')} Wird auf deinem Gerät gelesen. Nichts wird hochgeladen.</p></section>`;
    el.querySelector('[data-stopp]').onclick = () => { stopp.abbruch = true; LL.gehe('neu', true); };
    const bar = el.querySelector('.fortschritt span'), txt = el.querySelector('[data-text]'), pb = el.querySelector('.fortschritt');
    let zeilen = []; const hinweise = []; const fehler = [];
    for (let i = 0; i < dateien.length; i++) {
      const f = dateien[i];
      try {
        const erg = await LL.lesen(f, {sprachen: LL.ocrSprachen(w.sprache, w.sprache2), psm: '11', signal: stopp, melde: (t, p) => { const g = (i + (p || 0)) / dateien.length; bar.style.width = Math.round(g * 100) + '%'; pb.setAttribute('aria-valuenow', Math.round(g * 100)); txt.textContent = `${dateien.length > 1 ? `Datei ${i + 1} von ${dateien.length}: ` : ''}${t} – ${Math.round(g * 100)} %`; }});
        if (stopp.abbruch) return;
        erg.seiten.forEach(s => { zeilen = zeilen.concat(s.zeilen); }); hinweise.push(...erg.hinweise);
      } catch (e) { if (stopp.abbruch) return; fehler.push(`${f.name || 'Foto'}: ${LL.lesenFehler(e)}`); }
    }
    setTimeout(() => LL.ocrEnde(), 30000);
    const paare = zeilen.length ? LL.paare(zeilen, w.sprache, w.sprache2) : [];
    if (!paare.length) { el.innerHTML = `<section class="karte"><h2>Keine Wörter gefunden</h2>${fehler.map(x => `<p class="schlecht">${esc(x)}</p>`).join('')}<p>${fehler.length ? '' : 'In der Datei wurde keine Wortliste erkannt.'} Du kannst die Wörter auch eintippen oder einfügen.</p><a class="kn haupt" href="#/neu">Zurück</a></section>`; return; }
    neuEditor(el, paare, w, [...new Set(hinweise.filter(h => !/Word sind ungefähr|Excel werden/.test(h)))], fehler);
  };
  const neuEditor = (el, paare, w, hinweise = [], fehler = []) => {
    const set = {id: neueId(), titel: '', sprache: w.sprache, sprache2: w.sprache2, nameA: w.nameA || '', nameB: w.nameB || '', bereich: '', erstellt: Date.now(), karten: paare.map(p => ({id: neueId(), a: p.a, b: p.b, satz: p.satz || '', pruefen: p.pruefen || ''}))};
    const f = bereiche().find(x => SPRACHFACH(x) === w.sprache); if (f) set.bereich = f;
    editor(el, set, {abbrechen: () => LL.gehe('neu', true), kopf: `<section class="karte erkannt"><h2>${LL.t(`${mehrzahl(paare.length, 'Wortpaar', 'Wortpaare')} erkannt`, `${paare.length} Paare erkannt`)}</h2><p>${LL.t('Schau alles durch und verbessere Fehler. Erst dann speichern.', 'Vor dem Speichern prüfen und korrigieren.')}</p>${[...hinweise, ...fehler].map(h => `<p class="klein leise">${esc(h)}</p>`).join('')}</section>`});
  };

  LL.seite('neu', {
    titel: 'Neues Set', bereich: 'vokabeln', zurueck: 'vokabeln', hilfe: 'neu',
    zeige: el => {
      let sprache = standardWahl();
      el.innerHTML = `
        <section class="karte">${LL.sprachWahl(sprache)}</section>
        <h2 class="abschnitt">${LL.t('Wie kommen die Wörter in die App?', 'Eingabe')}</h2>
        <div class="wege">
          <button class="weg" data-weg="tippen">${LL.icon('tippen')}<b>Eintippen</b><span>${LL.t('Wort für Wort', 'Manuell')}</span></button>
          <button class="weg" data-weg="einfuegen">${LL.icon('einfuegen')}<b>Einfügen</b><span>${LL.t('Liste aus einem Text', 'Text aus der Zwischenablage')}</span></button>
          <button class="weg" data-weg="datei">${LL.icon('datei')}<b>Aus Datei</b><span>PDF, Word, Excel …</span></button>
          <button class="weg" data-weg="foto">${LL.icon('kamera')}<b>Foto</b><span>${LL.t('Vokabelliste fotografieren', 'Kamera oder Bild')}</span></button>
        </div>
        ${LL.d.material.length ? `<details class="karte optionen"><summary>Aus deinem Material</summary>${LL.d.material.slice().reverse().map(m => `<a class="set-zeile" href="#/neu/material/${m.id}">${LL.icon('datei')}<span><b translate="no">${esc(m.name)}</b></span>${LL.icon('weiter')}</a>`).join('')}</details>` : ''}`;
      LL.sprachWahlBinden(el, w => { sprache = w; });
      el.addEventListener('click', async e => {
        const b = e.target.closest('[data-weg]'); if (!b) return; const w = b.dataset.weg;
        if (w === 'tippen') neuEditor(el, [{a: '', b: ''}, {a: '', b: ''}, {a: '', b: ''}], sprache);
        if (w === 'einfuegen') {
          el.innerHTML = `<section class="karte"><h2>Liste einfügen</h2><p class="leise">${LL.t('Eine Vokabel pro Zeile, z. B. „the weekend = das Wochenende“ oder zwei Spalten aus Word oder Excel.', 'Eine Zeile pro Eintrag. Trennzeichen: Tab, =, –, ; oder :.')}</p>
            <label class="nur-sr" for="liste">Liste</label><textarea id="liste" rows="10" placeholder="the weekend = das Wochenende&#10;to read – lesen"></textarea>
            <div class="kn-reihe"><button class="kn" data-zurueck>Zurück</button><button class="kn haupt gross" data-erkennen>Erkennen</button></div></section>`;
          $('#liste').focus();
          el.querySelector('[data-zurueck]').onclick = () => LL.zeigen();
          el.querySelector('[data-erkennen]').onclick = () => { const t = $('#liste').value; const p = LL.paare(LL.textZeilen(t), sprache.sprache, sprache.sprache2); if (!p.length) { LL.meldung('Da wurden keine Wörter erkannt.', 'warn'); return; } neuEditor(el, p, sprache); };
        }
        if (w === 'datei') { const d = await LL.waehleDatei(LL.ARTEN, true); if (d.length) lesenUndPruefen(el, d, sprache); }
        if (w === 'foto') { const d = await LL.waehleDatei('image/*', false, true); if (d.length) lesenUndPruefen(el, d, sprache); }
      });
    }
  });
  LL.seite('neu/', {
    titel: 'Neues Set', bereich: 'vokabeln', zurueck: 'neu',
    zeige: (el, [art, id]) => {
      const m = art === 'material' && LL.d.material.find(x => x.id === id); if (!m) { LL.gehe('neu', true); return; }
      const zeilen = m.seiten.flatMap(s => LL.textZeilen(s.text)); const sw = standardWahl(); const sprache = {sprache: LL.rateSprache(zeilen, sw.sprache), sprache2: sw.sprache2, nameA: sw.nameA, nameB: sw.nameB};
      const p = LL.paare(zeilen, sprache.sprache, sprache.sprache2);
      if (!p.length) { el.innerHTML = `<div class="karte"><p>In „${esc(m.name)}“ wurde keine Wortliste erkannt.</p><a class="kn" href="#/neu">Zurück</a></div>`; return; }
      neuEditor(el, p, sprache, [`Aus: ${m.name}`]);
    }
  });
}
