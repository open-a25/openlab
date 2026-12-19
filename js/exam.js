/* OpenLab – ExamLab ohne KI: Prüfung anlegen, Material hinzufügen, Themen auswählen, Wissensstand einschätzen,
   üben, Probeprüfung. Eigene Aufgaben, Karteikarten (auch von Hand) und Checklisten.
   Lückenkarte: zeigt je Thema, was sitzt und was nicht – nur aus echten Übungsdaten.
   Die Lernzeit teilt man selbst ein. Die App macht höchstens einen Vorschlag. */
'use strict';
{
  const LL = window.LL, {esc, neueId, mehrzahl, datum, tagIso, $, $$} = LL.u;
  const bereiche = () => LL.schule() ? (LL.d.profil.faecher || []) : (LL.d.profil.module || []);
  const TAG = 864e5;

  /* ---------- Daten und Helfer ---------- */
  const TYPEN = {
    karte: {name: 'Karteikarte', icon: 'karte', info: () => LL.t('Vorne eine Frage, hinten die Antwort. Auch mit Zeichnung oder Foto.', 'Vorder- und Rückseite mit Text, Zeichnung oder Foto.')},
    offen: {name: 'Offene Frage', icon: 'bearbeiten', info: () => LL.t('Du schreibst eine Antwort und vergleichst sie mit Stichpunkten.', 'Freie Antwort, Vergleich mit Stichpunkten.')},
    mc: {name: 'Multiple Choice', icon: 'auswahl', info: () => LL.t('Mehrere Antworten zur Auswahl, eine oder mehrere sind richtig.', 'Eine oder mehrere richtige Antworten.')},
    reihenfolge: {name: 'Reihenfolge', icon: 'reihenfolge', info: () => LL.t('Schritte oder Ereignisse in die richtige Reihenfolge bringen.', 'Abläufe, Ereignisse oder Rechenschritte ordnen.')},
    sortieren: {name: 'Sortieren', icon: 'sortieren', info: () => LL.t('Begriffe in die passenden Gruppen ziehen.', 'Begriffe Gruppen zuordnen.')},
    fehler: {name: 'Fehler finden', icon: 'lupe', info: () => LL.t('Stimmt die Aussage? Wenn nicht: Wie ist es richtig?', 'Aussage prüfen und berichtigen.')}
  };
  const EINSCH = [[1, () => LL.t('Kann ich noch nicht', 'Noch nicht')], [2, () => 'Unsicher'], [3, () => LL.t('Kann ich gut', 'Sicher')]];

  const ex = LL.ex = {
    TYPEN, EINSCH,
    liste: () => LL.d.pruefungen || (LL.d.pruefungen = []),
    von: id => ex.liste().find(p => p.id === id),
    key: (p, a) => `e:${p.id}:${a.id}`,
    thema: (p, tid) => p.themen.find(t => t.id === tid),
    eintraege: (p, tid) => p.aufgaben.filter(a => !tid || a.thema === tid).filter(ex.brauchbar).map(a => ({p, a, key: ex.key(p, a)})),
    alle: () => ex.liste().flatMap(p => ex.eintraege(p)),
    /* Ist eine Aufgabe vollständig genug zum Üben? */
    brauchbar: a => {
      const t = s => !!String(s || '').trim();
      if (a.typ === 'karte') return (t(a.vorne && a.vorne.text) || !!(a.vorne && a.vorne.bild)) && (t(a.hinten && a.hinten.text) || !!(a.hinten && a.hinten.bild));
      if (a.typ === 'offen') return t(a.frage);
      if (a.typ === 'mc') return t(a.frage) && (a.optionen || []).filter(o => t(o.t)).length >= 2 && (a.optionen || []).some(o => o.richtig && t(o.t));
      if (a.typ === 'reihenfolge') return (a.schritte || []).filter(t).length >= 3;
      if (a.typ === 'sortieren') return (a.gruppen || []).filter(g => t(g.name) && (g.begriffe || []).length).length >= 2;
      if (a.typ === 'fehler') return t(a.aussage) && (a.stimmt || t(a.korrektur));
      return false;
    },
    /* Kurzer Text für Listen */
    kurz: a => {
      if (a.typ === 'karte') return (a.vorne && a.vorne.text) || (a.vorne && a.vorne.bild ? (a.vorne.art === 'foto' ? '(Foto)' : '(Zeichnung)') : '(leer)');
      if (a.typ === 'fehler') return a.aussage || '(leer)';
      return a.frage || '(leer)';
    },
    /* Tage bis zur Prüfung; null ohne Datum */
    tage: p => { if (!p.datum) return null; const [y, m, d] = p.datum.split('-').map(Number); const ziel = new Date(y, m - 1, d); const heute = new Date(); heute.setHours(0, 0, 0, 0); return Math.round((ziel - heute) / TAG); },
    tageText: p => { const t = ex.tage(p); if (t == null) return ''; if (t === 0) return 'heute'; if (t === 1) return 'morgen'; if (t > 1) return `in ${t} Tagen`; return t === -1 ? 'gestern' : `vor ${-t} Tagen`; },
    datumText: p => { if (!p.datum) return ''; const [y, m, d] = p.datum.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(LL.loc(), {weekday: 'short', day: 'numeric', month: 'short'}); },
    /* Stand je Prüfung oder Thema – nur aus echten Übungsdaten */
    stand: (p, tid) => {
      const e = ex.eintraege(p, tid); const r = {n: e.length, sitzt: 0, lernen: 0, neu: 0, fehler: 0, faellig: 0};
      e.forEach(x => { const s = LL.wh.status(x.key); r[s]++; if (LL.d.fehlerheft[x.key]) r.fehler++; if (LL.wh.faellig(x.key)) r.faellig++; });
      return r;
    },
    balken: r => { const n = r.n || 1; return `<div class="balken3" role="img" aria-label="${r.sitzt} sitzen, ${r.lernen} im Lernen, ${r.neu} noch nicht geübt"><span class="b-sitzt" style="width:${r.sitzt / n * 100}%"></span><span class="b-lernen" style="width:${r.lernen / n * 100}%"></span></div>`; },
    /* Fundstelle: Datei und Seite */
    quelleText: (q, roh) => { if (!q) return ''; const e = roh ? (x => String(x)) : esc; const m = q.m && LL.d.material.find(x => x.id === q.m); if (!m) return q.t ? e(q.t) : ''; const s = q.s != null && m.seiten.find(x => x.nr === q.s); return e(m.name) + (s ? ', ' + e(LL.materialLabel(s)) : ''); },
    /* Fällige Prüfungsaufgaben für „Heute dran“ */
    heute: () => { const alle = ex.alle(); return {faellig: alle.filter(x => LL.wh.faellig(x.key)), fehler: alle.filter(x => LL.d.fehlerheft[x.key])}; },
    wort: () => LL.t('Arbeit', 'Prüfung'),
    loeschen: p => { LL.wh.vergiss(`e:${p.id}:`); LL.d.pruefungen = ex.liste().filter(x => x !== p); LL.merke('pruefungen'); }
  };

  /* ---------- Übersicht ---------- */
  /* Eine Aufgabe als Paar Vorderseite/Rückseite für Anki (nur Text) */
  const ankiPaar = a => {
    const z = x => String(x || '').trim();
    if (a.typ === 'karte') return z(a.vorne && a.vorne.text) && z(a.hinten && a.hinten.text) ? [a.vorne.text, a.hinten.text] : null;
    if (a.typ === 'offen') return z(a.frage) && (a.stichpunkte || []).length ? [a.frage, a.stichpunkte.map(t => '• ' + t).join('\n')] : null;
    if (a.typ === 'mc') return z(a.frage) && (a.optionen || []).some(o => o.richtig && z(o.t)) ? [a.frage + '\n\n' + a.optionen.filter(o => z(o.t)).map(o => '– ' + o.t).join('\n'), a.optionen.filter(o => o.richtig).map(o => o.t).join('\n')] : null;
    if (a.typ === 'fehler') return z(a.aussage) ? ['Stimmt das? ' + a.aussage, a.stimmt ? 'Stimmt.' : 'Stimmt nicht. ' + z(a.korrektur)] : null;
    return null;
  };
  LL.seite('pruefungen', {
    titel: 'ExamLab', untertitel: () => LL.bereichInfo.pruefungen().kurz, hilfe: 'pruefungen',
    zeige: el => {
      /* Die nächste zuerst, ohne Datum danach, vergangene zugeklappt */
      const alle = ex.liste().slice(); const nachDatum = (a, b) => (a.datum || '').localeCompare(b.datum || '');
      const kommend = alle.filter(p => p.datum && ex.tage(p) >= 0).sort(nachDatum);
      const ohne = alle.filter(p => !p.datum).sort((a, b) => (b.erstellt || 0) - (a.erstellt || 0));
      const vorbei = alle.filter(p => p.datum && ex.tage(p) < 0).sort((a, b) => nachDatum(b, a));
      let pi = 0;
      const karte = p => { const r = ex.stand(p); const t = ex.tage(p); return `<a class="karte set-karte" href="#/pruefung/${p.id}">
          <div class="set-karte-kopf">${window.LA ? `<span class="ol-bild f${(++pi) % 4 + 1}">${LA.bild('ck')}</span>` : ''}<b translate="no">${esc(p.titel)}</b>${p.beispiel ? '<span class="marke-klein">Beispiel</span>' : ''}</div>
          <small class="leise">${[p.bereich ? `<span translate="no">${esc(p.bereich)}</span>` : '', p.datum ? `${ex.datumText(p)} · <b class="${t != null && t >= 0 && t <= 3 ? 'bald' : ''}">${ex.tageText(p)}</b>` : '', mehrzahl(p.themen.length, 'Thema', 'Themen')].filter(Boolean).join(' · ')}</small>
          ${ex.balken(r)}<small>${r.n ? `${r.sitzt} von ${r.n} ${r.n === 1 ? 'Aufgabe sitzt' : 'Aufgaben sitzen'}${r.faellig ? ` · <b>${r.faellig} dran</b>` : ''}` : 'Noch keine Aufgaben'}</small></a>`; };
      el.innerHTML = `
        <p class="bereich-satz">${esc(LL.bereichInfo.pruefungen().satz)} <a href="#/vokabeln">Sprachen: VocabLab</a></p>
        <div class="kn-reihe"><a class="kn haupt gross" href="#/pruefung-neu">${LL.icon('plus')} ${LL.t('Neue Arbeit', 'Neue Prüfung')}</a></div>
        ${kommend.length ? `<section class="gruppe"><h2 class="abschnitt">Demnächst</h2><div class="set-gitter">${kommend.map(karte).join('')}</div></section>` : ''}
        ${ohne.length ? `<section class="gruppe"><h2 class="abschnitt">Ohne Datum</h2><div class="set-gitter">${ohne.map(karte).join('')}</div></section>` : ''}
        ${vorbei.length ? `<details class="gruppe"><summary><h2 class="abschnitt">Vorbei (${vorbei.length})</h2></summary><div class="set-gitter">${vorbei.map(karte).join('')}</div></details>` : ''}
        ${alle.length ? '' : `<section class="karte mitte">${LL.szene('pruefung')}<p><b>${LL.t('Noch keine Arbeit.', 'Noch keine Prüfung.')}</b></p>
          <p class="leise">${LL.t('Leg eine Arbeit an, zum Beispiel „Bio-Arbeit am Freitag“. Dann sammelst du Themen, Fachbegriffe und Aufgaben und übst bis zum Termin.', 'Leg eine Prüfung an. Dann sammelst du Themen, Fachbegriffe und Aufgaben und übst bis zum Termin.')}</p>
          <div class="kn-reihe mitte"><a class="kn haupt" href="#/pruefung-neu">${LL.icon('plus')} ${LL.t('Erste Arbeit anlegen', 'Erste Prüfung anlegen')}</a><button class="kn" data-beispiel>${LL.icon('auge')} Beispiel ansehen</button></div></section>`}`;
      const b = el.querySelector('[data-beispiel]'); if (b) b.onclick = () => { const p = ex.beispiel(); LL.gehe('pruefung/' + p.id); };
    }
  });

  /* ---------- Anlegen und bearbeiten ---------- */
  const vorschlaege = matIds => {
    const aus = []; const gesehen = new Set();
    matIds.forEach(id => { const m = LL.d.material.find(x => x.id === id); if (!m) return; m.seiten.forEach(s => {
      if (s.leer || !s.text) return; const z = s.text.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).find(x => x.length >= 3 && /\p{L}{2}/u.test(x)); if (!z) return;
      const titel = z.length > 70 ? z.slice(0, 68).replace(/\s+\S*$/, '') + ' …' : z; const k = titel.toLowerCase(); if (gesehen.has(k)) return; gesehen.add(k);
      aus.push({titel, q: {m: m.id, s: s.nr}, wo: `${m.name}, ${LL.materialLabel(s)}`});
    }); });
    return aus;
  };
  const formular = (el, p, neu) => {
    const b = bereiche(); const themen = p.themen.map(t => ({...t}));
    const zeichne = () => {
      el.innerHTML = `
        <section class="karte">
          <label class="feld"><span>Name</span><input data-titel value="${esc(p.titel)}" maxlength="80" placeholder="${LL.t('z. B. Bio-Arbeit: Die Zelle', 'z. B. Statistik I – Klausur')}"></label>
          <div class="feld-reihe">
            <label class="feld"><span>${LL.t('Fach', 'Modul')}</span><select data-bereich><option value="">Ohne</option>${[...new Set([...b, p.bereich].filter(Boolean))].map(x => `<option ${x === p.bereich ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
            <label class="feld"><span>Datum (freiwillig)</span><input type="date" data-datum value="${esc(p.datum || '')}"></label>
          </div>
        </section>
        <section class="karte">
          <h2>Material</h2>
          ${LL.d.material.length ? `<p class="leise klein">${LL.t('Was gehört zu dieser Arbeit?', 'Welches Material gehört zur Prüfung?')}</p><div class="haken-liste">${LL.d.material.slice().reverse().map(m => `<label class="haken-zeile"><input type="checkbox" data-mat="${m.id}" ${p.material.includes(m.id) ? 'checked' : ''}><span>${esc(m.name)}<small class="leise"> · ${esc(m.art)}${m.bereich ? ' · ' + esc(m.bereich) : ''}</small></span></label>`).join('')}</div>`
            : `<p class="leise">Noch kein Material da. Du kannst die ${ex.wort()} auch ohne anlegen und später Material hochladen.</p>`}
          <a class="kn klein" href="#/material">${LL.icon('hochladen')} Material hochladen</a>
        </section>
        <section class="karte">
          <h2>Themen</h2>
          <div class="themen-ed">${themen.map((t, i) => `<div class="zeile-eingabe"><label class="nur-sr" for="th${i}">Thema ${i + 1}</label><input id="th${i}" data-th="${i}" value="${esc(t.titel)}" placeholder="Thema ${i + 1}" maxlength="90"><button class="kn-icon klein" data-th-weg="${i}" aria-label="Thema ${i + 1} entfernen">${LL.icon('muell')}</button></div>`).join('')}</div>
          <div class="kn-reihe"><button class="kn" data-th-neu>${LL.icon('plus')} Thema</button><button class="kn" data-vorschlag>${LL.icon('material')} Aus Material vorschlagen</button></div>
        </section>
        <div class="unten-fest"><button class="kn" data-abbruch>Abbrechen</button><button class="kn haupt gross" data-speichern>Speichern</button></div>`;
    };
    const lesen = () => { $$('[data-th]', el).forEach(i => { themen[+i.dataset.th].titel = i.value; }); p.titel = $('[data-titel]', el).value.trim(); p.bereich = $('[data-bereich]', el).value; p.datum = $('[data-datum]', el).value; p.material = $$('[data-mat]', el).filter(c => c.checked).map(c => c.dataset.mat); };
    el.addEventListener('click', async e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.thWeg != null) { lesen(); themen.splice(+t.dataset.thWeg, 1); zeichne(); }
      if (t.hasAttribute('data-th-neu')) { lesen(); themen.push({id: neueId(), titel: '', stichpunkte: [], checkliste: [], quellen: []}); zeichne(); const z = $$('[data-th]', el); z[z.length - 1].focus(); }
      if (t.hasAttribute('data-vorschlag')) {
        lesen(); if (!p.material.length) { LL.meldung('Wähle zuerst oben Material aus.'); return; }
        const v = vorschlaege(p.material); if (!v.length) { LL.meldung('In dem Material wurden keine Überschriften gefunden.'); return; }
        const da = new Set(themen.map(x => x.titel.trim().toLowerCase()));
        const w = await LL.dialog({titel: 'Themen vorschlagen', html: `<p class="leise klein">Das sind die ersten Zeilen der Seiten und Folien. Wähle die passenden aus, du kannst sie danach umbenennen.</p><div class="haken-liste lang">${v.map((x, i) => `<label class="haken-zeile"><input type="checkbox" data-v="${i}" ${da.has(x.titel.toLowerCase()) ? 'disabled' : ''}><span>${esc(x.titel)}<small class="leise"> · ${esc(x.wo)}</small></span></label>`).join('')}</div>`,
          knoepfe: [{text: 'Abbrechen', wert: null}, {text: 'Übernehmen', art: 'haupt', wert: d => $$('[data-v]', d).filter(c => c.checked).map(c => +c.dataset.v)}]});
        if (w && w.length) { for (let k = themen.length - 1; k >= 0; k--) if (!themen[k].titel.trim() && !p.aufgaben.some(a => a.thema === themen[k].id)) themen.splice(k, 1); w.forEach(i => themen.push({id: neueId(), titel: v[i].titel, stichpunkte: [], checkliste: [], quellen: [v[i].q]})); zeichne(); }
      }
      if (t.hasAttribute('data-abbruch')) history.back();
      if (t.hasAttribute('data-speichern')) {
        lesen(); if (!p.titel) { LL.meldung(LL.t('Gib der Arbeit einen Namen.', 'Gib der Prüfung einen Namen.'), 'warn'); $('[data-titel]', el).focus(); return; }
        let neuT = themen.filter(x => x.titel.trim()).map(x => ({...x, titel: x.titel.trim()}));
        if (!neuT.length) neuT = [{id: neueId(), titel: 'Allgemein', stichpunkte: [], checkliste: [], quellen: []}];
        const weg = p.themen.filter(x => !neuT.some(y => y.id === x.id)); const wegA = p.aufgaben.filter(a => weg.some(x => x.id === a.thema));
        if (wegA.length && !await LL.bestaetigen('Themen entfernen?', `Zu ${weg.length === 1 ? 'dem entfernten Thema' : 'den entfernten Themen'} ${wegA.length === 1 ? 'gehört 1 Aufgabe. Sie wird' : `gehören ${wegA.length} Aufgaben. Sie werden`} mit gelöscht.`, 'Entfernen', 'gefahr')) return;
        wegA.forEach(a => LL.wh.vergiss(ex.key(p, a))); p.aufgaben = p.aufgaben.filter(a => !wegA.includes(a)); p.themen = neuT;
        if (neu) ex.liste().push(p); else { const l = ex.liste(); const i = l.findIndex(x => x.id === p.id); if (i >= 0) l[i] = p; } LL.merke('pruefungen'); LL.meldung('Gespeichert.', 'gut'); LL.gehe('pruefung/' + p.id, true);
      }
    });
    zeichne();
  };
  LL.seite('pruefung-neu', {
    titel: () => LL.t('Neue Arbeit', 'Neue Prüfung'), vollbild: true, zurueck: 'pruefungen', hilfe: 'pruefungNeu',
    zeige: el => formular(el, {id: neueId(), titel: '', bereich: '', datum: '', material: [], themen: [{id: neueId(), titel: '', stichpunkte: [], checkliste: [], quellen: []}], aufgaben: [], erstellt: Date.now()}, true)
  });
  LL.seite('pruefung-bearbeiten/', {
    titel: 'Bearbeiten', vollbild: true, zurueck: a => 'pruefung/' + a[0],
    zeige: (el, [id]) => { const p = ex.von(id); if (!p) { LL.gehe('pruefungen', true); return; } formular(el, JSON.parse(JSON.stringify(p)), false); }
  });

  /* ---------- Eine Prüfung mit Lückenkarte ---------- */
  /* Materialanalyse aus der KI-Werkstatt: Lernziele mit Anforderungsbereich, Vorwissen, Fehlvorstellungen, Lücken im Material */
  const AFB_NAME = {1: 'Wiedergeben', 2: 'Anwenden', 3: 'Beurteilen'};
  const analyseKarte = p => {
    const a = p.analyse; if (!a || !(a.lernziele || []).length) return '';
    const th = id => (p.themen.find(t => t.id === id) || {}).titel || '';
    const liste = (titel, l) => l && l.length ? `<h3 class="klein-titel">${titel}</h3><ul class="analyse-liste">${l.map(x => `<li translate="no">${esc(x)}</li>`).join('')}</ul>` : '';
    return `<details class="karte analyse-karte"><summary><h2>${LL.icon('lupe')} Materialanalyse</h2><small class="leise">${[a.fach, a.niveau].filter(Boolean).map(x => `<span translate="no">${esc(x)}</span>`).join(' · ')}${a.fach || a.niveau ? ' · ' : ''}${mehrzahl(a.lernziele.length, 'Lernziel', 'Lernziele')}</small><span class="an-zu"><span class="z-an">Anzeigen</span><span class="z-zu">Ausblenden</span></span></summary>
      <p class="leise klein">Von Claude aus deinem Material erstellt. Kann Fehler enthalten.</p>
      <h3 class="klein-titel">Lernziele</h3><ul class="analyse-ziele">${a.lernziele.map(z => `<li><span class="marke-klein afb${z.afb}">${AFB_NAME[z.afb] || ''}</span><span><span translate="no">${esc(z.text)}</span>${th(z.thema) ? `<small class="leise"> · <span translate="no">${esc(th(z.thema))}</span></small>` : ''}</span></li>`).join('')}</ul>
      ${liste('Das solltest du schon können', a.vorwissen)}${liste('Achtung, häufige Denkfehler', a.fehlvorstellungen)}${liste('Fehlt im Material – frag nach oder schau im Buch nach', a.luecken)}
      ${a.lesbarkeit ? `<p class="klein schlecht">Schwer lesbar: <span translate="no">${esc(a.lesbarkeit)}</span></p>` : ''}</details>`;
  };
  LL.seite('pruefung-inhalt/', {
    titel: 'Themen und Aufgaben', bereich: 'pruefungen', zurueck: a => 'pruefung/' + a[0], hilfe: 'pruefung',
    zeige: (el, [id]) => {
      const p = ex.von(id); if (!p) { el.innerHTML = `<div class="karte"><p>Diese ${ex.wort()} gibt es nicht mehr.</p><a class="kn" href="#/pruefungen">Zur Übersicht</a></div>`; return; }
      LL.eigenerTitel(p.titel);
      const zeichne = () => {
        const r = ex.stand(p); const t = ex.tage(p); const offenTh = p.themen.filter(th => !th.einschaetzung);
        const typen = new Set(ex.eintraege(p).map(x => x.a.typ)); const spiele = LL.schule() || LL.d.profil.spiele !== false;
        const nichtSicher = p.themen.filter(th => { const s = ex.stand(p, th.id); return !(s.n && s.sitzt === s.n); }).length;
        el.innerHTML = `
          <section class="karte">
            <p class="leise">${[esc(p.bereich), p.datum ? `${LL.icon('kalender')} ${ex.datumText(p)} · <b>${ex.tageText(p)}</b>` : '', p.beispiel ? '<span class="marke-klein">Beispiel</span>' : ''].filter(Boolean).join(' · ')}</p>
            ${ex.balken(r)}<p class="klein"><span class="punkt sitzt"></span>${r.sitzt} sitzen <span class="punkt lernen"></span>${r.lernen} im Lernen <span class="punkt neu"></span>${r.neu} neu${r.fehler ? ` <span class="punkt falsch"></span>${r.fehler} im Fehlerheft` : ''}</p>
            ${r.n ? `<a class="kn haupt gross breit" href="#/pueben/${p.id}/mix">${LL.t('Jetzt üben', 'Lernen')}</a><p class="leise klein mitte">${r.faellig ? `${r.faellig} dran` : 'Nichts fällig'}${r.neu ? ` · ${r.neu} neu` : ''}</p>`
              : `<p>${LL.t('Noch keine Aufgaben. Öffne ein Thema und leg dort Karten oder Fragen an.', 'Noch keine Aufgaben. Aufgaben werden je Thema angelegt.')}</p>`}
            <div class="kn-reihe">${typen.has('karte') ? `<a class="kn" href="#/pueben/${p.id}/karte">${LL.icon('karte')} Karteikarten</a>` : ''}${r.n ? `<a class="kn" href="#/pueben/${p.id}/probe">${LL.icon('uhr')} ${LL.t('Probearbeit', 'Probeprüfung')}</a>` : ''}<a class="kn" href="#/blatt/${p.id}">${LL.icon('blatt')} Leeres Blatt</a></div>
            ${(LL.PRUEFUNG_EXTRAS || []).map(f => f(p)).filter(Boolean).length ? `<div class="kn-reihe">${LL.PRUEFUNG_EXTRAS.map(f => f(p)).join('')}</div>` : ''}
          </section>
          ${analyseKarte(p)}
          ${t != null && t > 0 && nichtSicher ? `<aside class="tipp vorschlag">${LL.icon('kalender')}<p><b>Vorschlag:</b> ${LL.t(`Bis zur Arbeit sind es ${mehrzahl(t, 'Tag', 'Tage')}. ${mehrzahl(nichtSicher, 'Thema sitzt', 'Themen sitzen')} noch nicht ganz.`, `${mehrzahl(t, 'Tag', 'Tage')} bis zur Prüfung, ${mehrzahl(nichtSicher, 'Thema', 'Themen')} noch nicht sicher.`)} ${t >= nichtSicher ? `Wenn du ${t >= 2 * nichtSicher ? 'jeden zweiten Tag' : 'an den meisten Tagen'} ein Thema übst, kommst du einmal durch alle.` : `Etwa ${Math.ceil(nichtSicher / t)} Themen pro Tag reichen für einen Durchgang.`} Wann du lernst, entscheidest du selbst.</p></aside>` : ''}
          ${offenTh.length ? `<section class="karte"><h2>${LL.t('Wie gut kannst du das schon?', 'Wissensstand einschätzen')}</h2><p class="leise klein">${LL.t('Schätz dich ehrlich ein. Das ist nur für dich.', 'Selbsteinschätzung je Thema. Sie steht getrennt von den Übungsdaten.')}</p>
            ${offenTh.map(th => `<div class="einsch-zeile"><b translate="no">${esc(th.titel)}</b><div class="chips">${EINSCH.map(([w, n]) => `<button class="chip" data-einsch="${th.id}" data-w="${w}" aria-pressed="false">${n()}</button>`).join('')}</div></div>`).join('')}</section>` : ''}
          <section class="karte">
            <div class="karte-kopf"><h2>${LL.icon('luecke')} Lückenkarte</h2></div>
            <p class="leise klein">${LL.t('Für jedes Thema: was schon sitzt und was nicht. Nur aus deinen Übungen.', 'Je Thema: Stand aus echten Übungsdaten. Selbsteinschätzung separat.')}</p>
            <div class="luecken">${p.themen.map(th => { const s = ex.stand(p, th.id); const e = EINSCH.find(x => x[0] === th.einschaetzung); const geuebt = s.n - s.neu;
              const zustand = !s.n ? 'Noch keine Aufgaben' : !geuebt ? 'Noch nicht geübt' : [s.sitzt && `${s.sitzt} ${s.sitzt === 1 ? 'sitzt' : 'sitzen'}`, s.lernen && `${s.lernen} im Lernen`, s.neu && `${s.neu} neu`, s.fehler && `<b class="schlecht">${s.fehler} im Fehlerheft</b>`].filter(Boolean).join(' · ');
              const luecke = s.fehler > 0;
              return `<a class="luecke-zeile ${luecke ? 'luecke' : ''} ${s.n && s.sitzt === s.n ? 'sicher' : ''}" href="#/thema/${p.id}/${th.id}">
                <span class="luecke-kopf"><b translate="no">${esc(th.titel)}</b>${LL.icon('weiter')}</span>${s.n ? ex.balken(s) : '<div class="balken3 leer"></div>'}
                <small>${zustand}${th.blatt ? ` · Leeres Blatt: ${th.blatt.gewusst} von ${th.blatt.gesamt}` : ''}${th.checkliste && th.checkliste.length ? ` · Checkliste ${th.checkliste.filter(c => c.erledigt).length}/${th.checkliste.length}` : ''}</small>
                ${e ? `<small class="leise">Deine Einschätzung: ${e[1]()}</small>` : ''}</a>`; }).join('')}</div>
            <p class="leise klein legende"><span class="punkt sitzt"></span>${LL.t('sitzt: mehrmals mit Abstand gewusst', 'sitzt: mehrfach mit Abstand richtig')} · <span class="punkt lernen"></span>im Lernen · <span class="punkt falsch"></span>Lücke: im Fehlerheft</p>
            <a class="kn klein" href="#/pruefung-bearbeiten/${p.id}">${LL.icon('plus')} Themen ändern</a>
          </section>
          ${spiele && [...typen].some(x => ['reihenfolge', 'sortieren', 'fehler'].includes(x)) ? `<section><h2 class="abschnitt">Spiele</h2><div class="uebungen spiele">
            ${['reihenfolge', 'sortieren', 'fehler'].filter(x => typen.has(x)).map(x => `<a class="uebung" href="#/pueben/${p.id}/${x}">${LL.icon(TYPEN[x].icon)}<span>${TYPEN[x].name}</span></a>`).join('')}
          </div><p class="leise klein">${LL.t('Es erscheinen nur Spiele, zu denen du passende Aufgaben hast.', 'Nur Spiele mit passenden Aufgaben werden angezeigt.')}</p></section>` : ''}
          ${p.material.length ? `<section class="karte"><h2>Material</h2><ul class="wortliste">${p.material.map(mid => LL.d.material.find(m => m.id === mid)).filter(Boolean).map(m => `<li>${LL.icon('datei')}<a href="#/material/${m.id}">${esc(m.name)}</a></li>`).join('')}</ul></section>` : ''}
          ${LL.tipp('testen')}
          <div class="kn-reihe"><a class="kn" href="#/pruefung-bearbeiten/${p.id}">${LL.icon('bearbeiten')} Bearbeiten</a>${ex.eintraege(p).some(x => ankiPaar(x.a)) ? `<button class="kn" data-anki>${LL.icon('hochladen')} Für Anki speichern</button>` : ''}<button class="kn" data-reset>${LL.icon('rueckgaengig')} Lernstand zurücksetzen</button><button class="kn gefahr" data-loeschen>${LL.icon('muell')} Löschen</button></div>`;
      };
      el.addEventListener('click', async e => {
        if (e.target.closest('[data-anki]')) { const l = ex.eintraege(p).map(x => ankiPaar(x.a)).filter(Boolean); LL.ankiFrage(p.titel, l, 'Mit dabei: Karteikarten, offene Fragen (mit Stichpunkten), Multiple Choice und „Fehler finden“. Bilder und Zeichnungen kommen nicht mit.'); return; }
        const c = e.target.closest('[data-einsch]'); if (c) { const th = ex.thema(p, c.dataset.einsch); th.einschaetzung = +c.dataset.w; LL.merke('pruefungen'); zeichne(); return; }
        if (e.target.closest('[data-reset]') && await LL.bestaetigen('Lernstand zurücksetzen?', 'Alle Aufgaben gelten danach wieder als neu. Die Aufgaben selbst bleiben.', 'Zurücksetzen', 'gefahr')) { LL.wh.vergiss(`e:${p.id}:`); p.themen.forEach(th => { delete th.blatt; }); LL.merke('pruefungen'); zeichne(); }
        if (e.target.closest('[data-loeschen]') && await LL.bestaetigen(`${ex.wort()} löschen?`, `„${p.titel}“ mit allen Themen, Aufgaben und dem Lernstand wird von diesem Gerät gelöscht. Das Material bleibt.`, 'Löschen', 'gefahr')) { ex.loeschen(p); LL.gehe('pruefungen'); }
      });
      zeichne();
    }
  });

  /* ---------- Ein Thema ---------- */
  LL.seite('thema/', {
    titel: 'Thema', bereich: 'pruefungen', zurueck: a => 'pruefung/' + a[0], hilfe: 'thema',
    zeige: (el, [pid, tid]) => {
      const p = ex.von(pid); const th = p && ex.thema(p, tid); if (!th) { LL.gehe(p ? 'pruefung/' + pid : 'pruefungen', true); return; }
      LL.eigenerTitel(th.titel); th.checkliste = th.checkliste || []; th.stichpunkte = th.stichpunkte || []; th.quellen = th.quellen || [];
      let stichEdit = false;
      const zeichne = () => {
        const s = ex.stand(p, th.id); const aufg = p.aufgaben.filter(a => a.thema === th.id);
        el.innerHTML = `
          <section class="karte">
            <p class="leise klein" translate="no">${esc(p.titel)}</p>
            ${s.n ? ex.balken(s) + `<p class="klein">${s.sitzt} von ${s.n} sitzen${s.fehler ? ` · ${s.fehler} im Fehlerheft` : ''}</p>` : ''}
            <p class="feld-titel">${LL.t('So schätze ich mich ein', 'Selbsteinschätzung')}</p>
            <div class="chips">${EINSCH.map(([w, n]) => `<button class="chip" data-einsch="${w}" aria-pressed="${th.einschaetzung === w}">${n()}</button>`).join('')}</div>
            <div class="kn-reihe">${s.n ? `<a class="kn haupt gross" href="#/pueben/${p.id}~${th.id}/mix">${LL.t('Thema üben', 'Thema lernen')}</a>` : ''}<a class="kn" href="#/blatt/${p.id}/${th.id}">${LL.icon('blatt')} Leeres Blatt</a></div>
            ${th.blatt ? `<p class="leise klein">Leeres Blatt am ${datum(th.blatt.datum)}: ${th.blatt.gewusst} von ${th.blatt.gesamt} Stichpunkten.${th.blatt.bild ? ' <button class="kn-text" data-blatt-zeigen>Blatt ansehen</button>' : ''}</p>` : ''}
          </section>
          <section class="karte">
            <div class="karte-kopf"><h2>Aufgaben</h2><button class="kn klein haupt" data-neu>${LL.icon('plus')} Neu</button></div>
            ${aufg.length ? `<ul class="wortliste aufg-liste">${aufg.map(a => { const k = ex.key(p, a); const st = ex.brauchbar(a) ? LL.wh.status(k) : 'neu'; return `<li><span class="punkt ${LL.d.fehlerheft[k] ? 'falsch' : st}"></span>${LL.icon(TYPEN[a.typ].icon)}<a href="#/aufgabe/${p.id}/${a.id}"><span class="aufg-text">${esc(ex.kurz(a))}</span><small class="leise">${TYPEN[a.typ].name}${a.vorne && a.vorne.bild || a.hinten && a.hinten.bild ? ' · mit Bild' : ''}${ex.brauchbar(a) ? '' : ' · <b class="schlecht">unvollständig</b>'}${a.quelle && ex.quelleText(a.quelle) ? ' · ' + ex.quelleText(a.quelle) : ''}</small></a></li>`; }).join('')}</ul>`
              : `<p class="leise">${LL.t('Noch keine Aufgaben. Leg Karteikarten, Fragen oder Spiele an. Karten kannst du auch mit der Hand schreiben.', 'Noch keine Aufgaben zu diesem Thema.')}</p>`}
          </section>
          ${th.zusammenfassung ? `<section class="karte"><div class="karte-kopf"><h2>Zusammenfassung</h2>${LL.vorlesKnopf ? LL.vorlesKnopf(th.zusammenfassung) : ''}</div><p class="fliess">${LL.reich ? LL.reich(th.zusammenfassung) : esc(th.zusammenfassung)}</p></section>` : ''}
          <section class="karte">
            <div class="karte-kopf"><h2>Stichpunkte</h2>${stichEdit ? '' : `<button class="kn klein" data-stich>${LL.icon('bearbeiten')} ${th.stichpunkte.length ? 'Ändern' : 'Eintragen'}</button>`}</div>
            ${stichEdit ? `<p class="leise klein">Ein Stichpunkt pro Zeile. Damit vergleichst du beim Leeren Blatt.</p><label class="nur-sr" for="stich">Stichpunkte</label><textarea id="stich" rows="7">${esc(th.stichpunkte.join('\n'))}</textarea><div class="kn-reihe"><button class="kn" data-stich-ab>Abbrechen</button><button class="kn haupt" data-stich-ok>Speichern</button></div>`
              : th.stichpunkte.length ? `<ul class="stich-liste">${th.stichpunkte.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="leise">${LL.t('Was gehört alles zu diesem Thema? Schreib es in Stichpunkten auf, zum Beispiel aus deinem Heft.', 'Kernpunkte des Themas, z. B. aus dem Skript. Grundlage für „Leeres Blatt“.')}</p>`}
          </section>
          <section class="karte">
            <h2>${LL.icon('liste')} Checkliste</h2>
            ${th.checkliste.length ? `<div class="haken-liste">${th.checkliste.map(c => `<div class="haken-zeile"><input type="checkbox" id="c${c.id}" data-cl="${c.id}" ${c.erledigt ? 'checked' : ''}><label for="c${c.id}" class="${c.erledigt ? 'erledigt' : ''}">${esc(c.text)}</label><button class="kn-icon klein" data-cl-weg="${c.id}" aria-label="Punkt entfernen">${LL.icon('zu')}</button></div>`).join('')}</div>` : `<p class="leise klein">${LL.t('Zum Beispiel: „Heftseiten 12–15 gelesen“ oder „Arbeitsblatt nochmal gemacht“.', 'Z. B. „Kapitel 3 gelesen“, „Übungsblatt 4 gerechnet“.')}</p>`}
            <form class="zeile-eingabe" data-cl-form><label class="nur-sr" for="cl-neu">Neuer Punkt</label><input id="cl-neu" placeholder="Neuer Punkt" maxlength="120"><button class="kn" type="submit">${LL.icon('plus')}<span class="nur-sr">Hinzufügen</span></button></form>
          </section>
          ${th.quellen.length ? `<section class="karte"><h2>Im Material</h2><ul class="wortliste">${th.quellen.map(q => ex.quelleText(q) ? `<li>${LL.icon('datei')}<a href="#/material/${q.m}">${ex.quelleText(q)}</a></li>` : '').join('')}</ul></section>` : ''}`;
      };
      el.addEventListener('click', async e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.einsch) { th.einschaetzung = th.einschaetzung === +t.dataset.einsch ? 0 : +t.dataset.einsch; LL.merke('pruefungen'); zeichne(); }
        if (t.hasAttribute('data-neu')) {
          const w = await LL.dialog({titel: 'Neue Aufgabe', html: `<div class="wege eng">${Object.entries(TYPEN).map(([k, v]) => `<button class="weg" data-wert="${k}">${LL.icon(v.icon)}<b>${v.name}</b><span>${esc(v.info())}</span></button>`).join('')}</div>`, knoepfe: [{text: 'Abbrechen', wert: null}]});
          if (w && TYPEN[w]) LL.gehe(`aufgabe-neu/${p.id}/${th.id}/${w}`);
        }
        if (t.hasAttribute('data-stich')) { stichEdit = true; zeichne(); $('#stich', el).focus(); }
        if (t.hasAttribute('data-stich-ab')) { stichEdit = false; zeichne(); }
        if (t.hasAttribute('data-stich-ok')) { th.stichpunkte = $('#stich', el).value.split('\n').map(x => x.replace(/^\s*[-•*–]\s*/, '').trim()).filter(Boolean); stichEdit = false; LL.merke('pruefungen'); zeichne(); }
        if (t.dataset.clWeg) { th.checkliste = th.checkliste.filter(c => c.id !== t.dataset.clWeg); LL.merke('pruefungen'); zeichne(); }
        if (t.hasAttribute('data-blatt-zeigen')) LL.dialog({titel: 'Dein Leeres Blatt', html: `<img class="blatt-bild" src="${th.blatt.bild}" alt="Dein Blatt vom ${datum(th.blatt.datum)}">`});
      });
      el.addEventListener('change', e => { const c = e.target.closest('[data-cl]'); if (c) { const x = th.checkliste.find(y => y.id === c.dataset.cl); x.erledigt = c.checked; LL.merke('pruefungen'); c.nextElementSibling.classList.toggle('erledigt', c.checked); } });
      el.addEventListener('submit', e => { if (!e.target.matches('[data-cl-form]')) return; e.preventDefault(); const i = $('#cl-neu', el); const v = i.value.trim(); if (!v) return; th.checkliste.push({id: neueId(), text: v, erledigt: false}); LL.merke('pruefungen'); zeichne(); $('#cl-neu', el).focus(); });
      zeichne();
    }
  });

  /* ---------- Beispielprüfungen (als Beispiel gekennzeichnet und löschbar), passend zur Sprache der App ---------- */
  /* i18n-aus: Lerninhalte, keine Oberfläche */
  const BEISPIEL = {
    de: {
      schule: {titel: 'Beispiel: Bio-Arbeit – Zelle und Fotosynthese', bereich: 'Biologie', themen: [
        ['Die Pflanzenzelle', ['Zellwand: gibt der Zelle Form und Festigkeit', 'Zellmembran: grenzt die Zelle ab und regelt, welche Stoffe hinein- und hinausgehen', 'Zellkern: steuert die Zelle und enthält die Erbinformation', 'Zellplasma: füllt die Zelle aus', 'Chloroplasten: hier findet die Fotosynthese statt', 'Vakuole: speichert Zellsaft']],
        ['Fotosynthese', ['Ausgangsstoffe: Kohlenstoffdioxid und Wasser', 'Energie kommt aus dem Licht', 'Es entstehen Traubenzucker und Sauerstoff', 'Ort: Chloroplasten, grüner Farbstoff Chlorophyll', 'Wortgleichung: Kohlenstoffdioxid + Wasser → Traubenzucker + Sauerstoff']],
        ['Mikroskopieren', ['Präparat: Objektträger, Wassertropfen, Deckgläschen', 'Deckgläschen schräg auflegen, damit keine Luftblasen entstehen', 'Immer mit der kleinsten Vergrößerung beginnen']]], aufgaben: [
        [0, 'karte', {vorne: {text: 'Chloroplast'}, hinten: {text: 'Zellbestandteil, in dem die Fotosynthese stattfindet. Er enthält den grünen Farbstoff Chlorophyll.'}}],
        [0, 'karte', {vorne: {text: 'Vakuole'}, hinten: {text: 'Speichert Zellsaft, also Wasser mit gelösten Stoffen. Sie hält die Pflanzenzelle prall.'}}],
        [0, 'sortieren', {frage: 'Was gibt es nur in Pflanzenzellen, was in Pflanzen- und Tierzellen?', gruppen: [{name: 'Nur in Pflanzenzellen', begriffe: ['Zellwand', 'Chloroplasten', 'Große Vakuole']}, {name: 'In beiden', begriffe: ['Zellkern', 'Zellmembran', 'Zellplasma']}]}],
        [0, 'fehler', {aussage: 'Der Zellkern enthält die Erbinformation.', stimmt: true, erklaerung: 'Das stimmt. Der Zellkern steuert die Zelle.'}],
        [1, 'mc', {frage: 'Welche Stoffe braucht eine Pflanze für die Fotosynthese?', optionen: [{t: 'Kohlenstoffdioxid', richtig: true}, {t: 'Wasser', richtig: true}, {t: 'Sauerstoff', richtig: false}, {t: 'Traubenzucker', richtig: false}], erklaerung: 'Dazu kommt Licht als Energiequelle. Sauerstoff und Traubenzucker entstehen erst.'}],
        [1, 'fehler', {aussage: 'Bei der Fotosynthese nehmen Pflanzen Sauerstoff auf und geben Kohlenstoffdioxid ab.', stimmt: false, korrektur: 'Bei der Fotosynthese nehmen Pflanzen Kohlenstoffdioxid auf und geben Sauerstoff ab.'}],
        [1, 'offen', {frage: 'Erkläre, warum Pflanzen ohne Licht nicht wachsen können.', stichpunkte: ['Licht liefert die Energie für die Fotosynthese', 'Ohne Fotosynthese entsteht kein Traubenzucker', 'Traubenzucker braucht die Pflanze als Baustoff und Energiequelle zum Wachsen']}],
        [2, 'reihenfolge', {frage: 'Bring die Schritte für ein Zwiebelhaut-Präparat in die richtige Reihenfolge.', schritte: ['Einen Wassertropfen auf den Objektträger geben', 'Ein Stück Zwiebelhaut mit der Pinzette abziehen', 'Die Zwiebelhaut in den Wassertropfen legen', 'Das Deckgläschen schräg auflegen und langsam absenken', 'Mit der kleinsten Vergrößerung mikroskopieren']}]]},
      studium: {titel: 'Beispiel: Statistik I – Klausur', bereich: 'Statistik I', themen: [
        ['Lagemaße', ['Modus: häufigster Wert', 'Median: mittlerer Wert der geordneten Reihe', 'Arithmetisches Mittel: Summe der Werte geteilt durch ihre Anzahl', 'Median ist robust gegenüber Ausreißern, das Mittel nicht']],
        ['Streuungsmaße', ['Spannweite: Maximum minus Minimum', 'Varianz: mittlere quadrierte Abweichung vom Mittelwert', 'Standardabweichung: Wurzel der Varianz, gleiche Einheit wie die Daten', 'Interquartilsabstand: Q3 minus Q1, robust gegenüber Ausreißern']],
        ['Korrelation', ['r liegt zwischen −1 und +1', 'Vorzeichen zeigt die Richtung, Betrag die Stärke', 'Pearson-r misst nur lineare Zusammenhänge', 'Korrelation allein belegt keine Ursache']]], aufgaben: [
        [0, 'karte', {vorne: {text: 'Median'}, hinten: {text: 'Der Wert, der in der geordneten Reihe in der Mitte liegt. Robust gegenüber Ausreißern.'}}],
        [0, 'offen', {frage: 'Daten: 2, 4, 4, 5, 10. Berechne Mittelwert und Median und erkläre den Unterschied.', stichpunkte: ['Mittelwert = 25 / 5 = 5', 'Median = 4', 'Der Ausreißer 10 zieht den Mittelwert nach oben, den Median nicht']}],
        [0, 'mc', {frage: 'Welche Kennwerte sind robust gegenüber Ausreißern?', optionen: [{t: 'Median', richtig: true}, {t: 'Interquartilsabstand', richtig: true}, {t: 'Arithmetisches Mittel', richtig: false}, {t: 'Spannweite', richtig: false}]}],
        [1, 'reihenfolge', {frage: 'Ordne die Rechenschritte für die Stichprobenvarianz.', schritte: ['Mittelwert berechnen', 'Abweichung jedes Werts vom Mittelwert bilden', 'Abweichungen quadrieren', 'Quadrate aufsummieren', 'Summe durch n − 1 teilen']}],
        [1, 'sortieren', {frage: 'Lagemaß oder Streuungsmaß?', gruppen: [{name: 'Lagemaß', begriffe: ['Modus', 'Median', 'Arithmetisches Mittel']}, {name: 'Streuungsmaß', begriffe: ['Varianz', 'Standardabweichung', 'Spannweite', 'Interquartilsabstand']}]}],
        [1, 'fehler', {aussage: 'Die Standardabweichung ist die Quadratwurzel der Varianz.', stimmt: true}],
        [2, 'fehler', {aussage: 'Ein Korrelationskoeffizient von r = −0,8 zeigt einen schwachen Zusammenhang.', stimmt: false, korrektur: 'r = −0,8 zeigt einen starken negativen Zusammenhang.', erklaerung: 'Das Vorzeichen gibt die Richtung an, der Betrag die Stärke.'}],
        [2, 'fehler', {aussage: 'Aus einer hohen Korrelation folgt, dass ein Merkmal das andere verursacht.', stimmt: false, korrektur: 'Korrelation allein sagt nichts über Ursache und Wirkung.'}]]}
    },
    en: {
      schule: {titel: 'Example: Biology test – Cells and photosynthesis', bereich: 'Biologie', themen: [
        ['The plant cell', ['Cell wall: gives the cell its shape and strength', 'Cell membrane: surrounds the cell and controls which substances go in and out', 'Nucleus: controls the cell and contains the genetic information', 'Cytoplasm: fills the cell', 'Chloroplasts: this is where photosynthesis takes place', 'Vacuole: stores cell sap']],
        ['Photosynthesis', ['Starting materials: carbon dioxide and water', 'The energy comes from light', 'Glucose and oxygen are produced', 'Where: in the chloroplasts, green pigment chlorophyll', 'Word equation: carbon dioxide + water → glucose + oxygen']],
        ['Using a microscope', ['Slide: microscope slide, drop of water, cover slip', 'Lower the cover slip at an angle so that no air bubbles form', 'Always start with the lowest magnification']]], aufgaben: [
        [0, 'karte', {vorne: {text: 'Chloroplast'}, hinten: {text: 'The part of the cell where photosynthesis takes place. It contains the green pigment chlorophyll.'}}],
        [0, 'karte', {vorne: {text: 'Vacuole'}, hinten: {text: 'Stores cell sap, which is water with dissolved substances. It keeps the plant cell firm.'}}],
        [0, 'sortieren', {frage: 'What is found only in plant cells, and what is found in both plant and animal cells?', gruppen: [{name: 'Only in plant cells', begriffe: ['Cell wall', 'Chloroplasts', 'Large vacuole']}, {name: 'In both', begriffe: ['Nucleus', 'Cell membrane', 'Cytoplasm']}]}],
        [0, 'fehler', {aussage: 'The nucleus contains the genetic information.', stimmt: true, erklaerung: 'That’s right. The nucleus controls the cell.'}],
        [1, 'mc', {frage: 'Which substances does a plant need for photosynthesis?', optionen: [{t: 'Carbon dioxide', richtig: true}, {t: 'Water', richtig: true}, {t: 'Oxygen', richtig: false}, {t: 'Glucose', richtig: false}], erklaerung: 'Light is also needed as a source of energy. Oxygen and glucose are what is produced.'}],
        [1, 'fehler', {aussage: 'During photosynthesis, plants take in oxygen and give off carbon dioxide.', stimmt: false, korrektur: 'During photosynthesis, plants take in carbon dioxide and give off oxygen.'}],
        [1, 'offen', {frage: 'Explain why plants cannot grow without light.', stichpunkte: ['Light provides the energy for photosynthesis', 'Without photosynthesis, no glucose is produced', 'The plant needs glucose as building material and as a source of energy for growth']}],
        [2, 'reihenfolge', {frage: 'Put the steps for preparing an onion skin slide in the right order.', schritte: ['Put a drop of water on the microscope slide', 'Peel off a piece of onion skin with tweezers', 'Place the onion skin in the drop of water', 'Lower the cover slip at an angle, slowly', 'Look at it with the lowest magnification']}]]},
      studium: {titel: 'Example: Statistics I – Exam', bereich: 'Statistics I', themen: [
        ['Measures of central tendency', ['Mode: the most frequent value', 'Median: the middle value of the ordered data', 'Arithmetic mean: the sum of the values divided by their number', 'The median is robust to outliers, the mean is not']],
        ['Measures of spread', ['Range: maximum minus minimum', 'Variance: mean squared deviation from the mean', 'Standard deviation: square root of the variance, same unit as the data', 'Interquartile range: Q3 minus Q1, robust to outliers']],
        ['Correlation', ['r lies between −1 and +1', 'The sign shows the direction, the absolute value the strength', 'Pearson’s r only measures linear relationships', 'Correlation alone does not prove causation']]], aufgaben: [
        [0, 'karte', {vorne: {text: 'Median'}, hinten: {text: 'The value in the middle of the ordered data. Robust to outliers.'}}],
        [0, 'offen', {frage: 'Data: 2, 4, 4, 5, 10. Calculate the mean and the median and explain the difference.', stichpunkte: ['Mean = 25 / 5 = 5', 'Median = 4', 'The outlier 10 pulls the mean up, but not the median']}],
        [0, 'mc', {frage: 'Which statistics are robust to outliers?', optionen: [{t: 'Median', richtig: true}, {t: 'Interquartile range', richtig: true}, {t: 'Arithmetic mean', richtig: false}, {t: 'Range', richtig: false}]}],
        [1, 'reihenfolge', {frage: 'Put the steps for calculating the sample variance in order.', schritte: ['Calculate the mean', 'Find the deviation of each value from the mean', 'Square the deviations', 'Add up the squares', 'Divide the sum by n − 1']}],
        [1, 'sortieren', {frage: 'Measure of central tendency or measure of spread?', gruppen: [{name: 'Central tendency', begriffe: ['Mode', 'Median', 'Arithmetic mean']}, {name: 'Spread', begriffe: ['Variance', 'Standard deviation', 'Range', 'Interquartile range']}]}],
        [1, 'fehler', {aussage: 'The standard deviation is the square root of the variance.', stimmt: true}],
        [2, 'fehler', {aussage: 'A correlation coefficient of r = −0.8 shows a weak relationship.', stimmt: false, korrektur: 'r = −0.8 shows a strong negative relationship.', erklaerung: 'The sign gives the direction, the absolute value the strength.'}],
        [2, 'fehler', {aussage: 'A high correlation means that one variable causes the other.', stimmt: false, korrektur: 'Correlation alone says nothing about cause and effect.'}]]}
    },
    fr: {
      schule: {titel: 'Exemple : contrôle de SVT – la cellule et la photosynthèse', bereich: 'Biologie', themen: [
        ['La cellule végétale', ['Paroi : donne sa forme et sa solidité à la cellule', 'Membrane : délimite la cellule et contrôle les substances qui entrent et qui sortent', 'Noyau : dirige la cellule et contient l’information génétique', 'Cytoplasme : remplit la cellule', 'Chloroplastes : c’est là qu’a lieu la photosynthèse', 'Vacuole : stocke le suc cellulaire']],
        ['La photosynthèse', ['Ce qu’il faut : du dioxyde de carbone et de l’eau', 'L’énergie vient de la lumière', 'Il se forme du glucose et du dioxygène', 'Où : dans les chloroplastes, pigment vert : la chlorophylle', 'Bilan : dioxyde de carbone + eau → glucose + dioxygène']],
        ['Utiliser le microscope', ['Préparation : lame, goutte d’eau, lamelle', 'Poser la lamelle en biais pour éviter les bulles d’air', 'Toujours commencer par le plus petit grossissement']]], aufgaben: [
        [0, 'karte', {vorne: {text: 'Chloroplaste'}, hinten: {text: 'Partie de la cellule où a lieu la photosynthèse. Il contient le pigment vert, la chlorophylle.'}}],
        [0, 'karte', {vorne: {text: 'Vacuole'}, hinten: {text: 'Elle stocke le suc cellulaire, c’est-à-dire de l’eau avec des substances dissoutes. Elle maintient la cellule végétale bien gonflée.'}}],
        [0, 'sortieren', {frage: 'Qu’est-ce qu’on trouve seulement dans les cellules végétales, et qu’est-ce qu’on trouve dans les cellules végétales et animales ?', gruppen: [{name: 'Seulement dans les cellules végétales', begriffe: ['Paroi', 'Chloroplastes', 'Grande vacuole']}, {name: 'Dans les deux', begriffe: ['Noyau', 'Membrane', 'Cytoplasme']}]}],
        [0, 'fehler', {aussage: 'Le noyau contient l’information génétique.', stimmt: true, erklaerung: 'C’est exact. Le noyau dirige la cellule.'}],
        [1, 'mc', {frage: 'De quelles substances une plante a-t-elle besoin pour la photosynthèse ?', optionen: [{t: 'Du dioxyde de carbone', richtig: true}, {t: 'De l’eau', richtig: true}, {t: 'Du dioxygène', richtig: false}, {t: 'Du glucose', richtig: false}], erklaerung: 'Il faut aussi de la lumière comme source d’énergie. Le dioxygène et le glucose sont produits.'}],
        [1, 'fehler', {aussage: 'Pendant la photosynthèse, les plantes absorbent du dioxygène et rejettent du dioxyde de carbone.', stimmt: false, korrektur: 'Pendant la photosynthèse, les plantes absorbent du dioxyde de carbone et rejettent du dioxygène.'}],
        [1, 'offen', {frage: 'Explique pourquoi les plantes ne peuvent pas pousser sans lumière.', stichpunkte: ['La lumière fournit l’énergie de la photosynthèse', 'Sans photosynthèse, il ne se forme pas de glucose', 'La plante a besoin du glucose pour se construire et comme source d’énergie pour pousser']}],
        [2, 'reihenfolge', {frage: 'Remets dans l’ordre les étapes pour préparer une lame d’épiderme d’oignon.', schritte: ['Déposer une goutte d’eau sur la lame', 'Prélever un morceau d’épiderme d’oignon avec une pince', 'Placer l’épiderme dans la goutte d’eau', 'Poser la lamelle en biais et l’abaisser doucement', 'Observer avec le plus petit grossissement']}]]},
      studium: {titel: 'Exemple : Statistiques I – examen', bereich: 'Statistiques I', themen: [
        ['Indicateurs de position', ['Mode : la valeur la plus fréquente', 'Médiane : la valeur du milieu de la série ordonnée', 'Moyenne arithmétique : somme des valeurs divisée par leur nombre', 'La médiane résiste aux valeurs extrêmes, la moyenne non']],
        ['Indicateurs de dispersion', ['Étendue : maximum moins minimum', 'Variance : moyenne des carrés des écarts à la moyenne', 'Écart type : racine carrée de la variance, même unité que les données', 'Écart interquartile : Q3 moins Q1, résiste aux valeurs extrêmes']],
        ['Corrélation', ['r est compris entre −1 et +1', 'Le signe indique le sens, la valeur absolue l’intensité', 'Le r de Pearson ne mesure que les liens linéaires', 'Une corrélation seule ne prouve pas une causalité']]], aufgaben: [
        [0, 'karte', {vorne: {text: 'Médiane'}, hinten: {text: 'La valeur qui se trouve au milieu de la série ordonnée. Elle résiste aux valeurs extrêmes.'}}],
        [0, 'offen', {frage: 'Données : 2, 4, 4, 5, 10. Calcule la moyenne et la médiane, puis explique la différence.', stichpunkte: ['Moyenne = 25 / 5 = 5', 'Médiane = 4', 'La valeur extrême 10 tire la moyenne vers le haut, mais pas la médiane']}],
        [0, 'mc', {frage: 'Quels indicateurs résistent aux valeurs extrêmes ?', optionen: [{t: 'La médiane', richtig: true}, {t: 'L’écart interquartile', richtig: true}, {t: 'La moyenne arithmétique', richtig: false}, {t: 'L’étendue', richtig: false}]}],
        [1, 'reihenfolge', {frage: 'Remets dans l’ordre les étapes de calcul de la variance d’un échantillon.', schritte: ['Calculer la moyenne', 'Calculer l’écart de chaque valeur à la moyenne', 'Élever les écarts au carré', 'Additionner les carrés', 'Diviser la somme par n − 1']}],
        [1, 'sortieren', {frage: 'Indicateur de position ou de dispersion ?', gruppen: [{name: 'Position', begriffe: ['Mode', 'Médiane', 'Moyenne arithmétique']}, {name: 'Dispersion', begriffe: ['Variance', 'Écart type', 'Étendue', 'Écart interquartile']}]}],
        [1, 'fehler', {aussage: 'L’écart type est la racine carrée de la variance.', stimmt: true}],
        [2, 'fehler', {aussage: 'Un coefficient de corrélation r = −0,8 indique un lien faible.', stimmt: false, korrektur: 'r = −0,8 indique un lien négatif fort.', erklaerung: 'Le signe donne le sens, la valeur absolue l’intensité.'}],
        [2, 'fehler', {aussage: 'Une forte corrélation signifie qu’une variable est la cause de l’autre.', stimmt: false, korrektur: 'Une corrélation seule ne dit rien sur la cause et l’effet.'}]]}
    }
  };
  /* i18n-an */
  ex.beispiel = () => {
    const b = (BEISPIEL[LL.sprache] || BEISPIEL.de)[LL.schule() ? 'schule' : 'studium'];
    const themen = b.themen.map(([titel, stichpunkte]) => ({id: neueId(), titel, stichpunkte, checkliste: [], quellen: []}));
    const p = {id: neueId(), titel: b.titel, bereich: b.bereich, datum: tagIso(new Date(Date.now() + 21 * TAG)), material: [], beispiel: true, erstellt: Date.now(), themen,
      aufgaben: b.aufgaben.map(([t, typ, rest]) => ({id: neueId(), thema: themen[t].id, typ, ...JSON.parse(JSON.stringify(rest))}))};
    ex.liste().push(p); LL.merke('pruefungen'); return p;
  };
}
