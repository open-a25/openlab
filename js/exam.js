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
    titel: 'ExamLab', hilfe: 'pruefungen',
    zeige: el => {
      const liste = ex.liste().slice().sort((a, b) => (a.datum || '9999').localeCompare(b.datum || '9999'));
      el.innerHTML = `
        <div class="kn-reihe"><a class="kn haupt gross" href="#/pruefung-neu">${LL.icon('plus')} ${LL.t('Neue Arbeit', 'Neue Prüfung')}</a></div>
        ${liste.length ? `<div class="set-gitter">${liste.map((p, pi) => { const r = ex.stand(p); const t = ex.tage(p); return `<a class="karte set-karte" href="#/pruefung/${p.id}">
          <div class="set-karte-kopf">${window.LA ? `<span class="ol-bild f${(pi + 1) % 4 + 1}">${LA.bild('ck')}</span>` : ''}<b translate="no">${esc(p.titel)}</b>${p.beispiel ? '<span class="marke-klein">Beispiel</span>' : ''}</div>
          <small class="leise">${[esc(p.bereich), p.datum ? `${ex.datumText(p)} · <b class="${t != null && t >= 0 && t <= 3 ? 'bald' : ''}">${ex.tageText(p)}</b>` : '', mehrzahl(p.themen.length, 'Thema', 'Themen')].filter(Boolean).join(' · ')}</small>
          ${ex.balken(r)}<small>${r.n ? `${r.sitzt} von ${r.n} ${r.n === 1 ? 'Aufgabe sitzt' : 'Aufgaben sitzen'}${r.faellig ? ` · <b>${r.faellig} dran</b>` : ''}` : 'Noch keine Aufgaben'}</small></a>`; }).join('')}</div>`
        : `<section class="karte mitte">${LL.szene('pruefung')}<p>${LL.t('Hier bereitest du dich auf Klassenarbeiten und Tests vor.', 'Hier planst du Prüfungen und übst gezielt dafür.')}</p>
          <p class="leise klein">${LL.t('Du legst eine Arbeit an, wählst Themen und machst dir Aufgaben, Karteikarten und Checklisten. Alles ohne KI.', 'Prüfung anlegen, Themen festlegen, eigene Aufgaben, Karten und Checklisten erstellen. Alles ohne KI, mehrere Prüfungen gleichzeitig.')}</p>
          <button class="kn" data-beispiel>${LL.icon('auge')} Beispiel ansehen</button></section>`}`;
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
        lesen(); if (!p.titel) { LL.meldung('Gib der ' + ex.wort() + ' einen Namen.', 'warn'); $('[data-titel]', el).focus(); return; }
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
  LL.seite('pruefung-inhalt/', {
    titel: 'Themen und Aufgaben', bereich: 'pruefungen', zurueck: a => 'pruefung/' + a[0], hilfe: 'pruefung',
    zeige: (el, [id]) => {
      const p = ex.von(id); if (!p) { el.innerHTML = `<div class="karte"><p>Diese ${ex.wort()} gibt es nicht mehr.</p><a class="kn" href="#/pruefungen">Zur Übersicht</a></div>`; return; }
      $('.kopf h1').textContent = p.titel;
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
          ${t != null && t > 0 && nichtSicher ? `<aside class="tipp vorschlag">${LL.icon('kalender')}<p><b>Vorschlag:</b> ${LL.t(`Bis zur Arbeit sind es ${mehrzahl(t, 'Tag', 'Tage')}. ${mehrzahl(nichtSicher, 'Thema sitzt', 'Themen sitzen')} noch nicht ganz.`, `${mehrzahl(t, 'Tag', 'Tage')} bis zur Prüfung, ${mehrzahl(nichtSicher, 'Thema', 'Themen')} noch nicht sicher.`)} ${t >= nichtSicher ? `Wenn du ${t >= 2 * nichtSicher ? 'jeden zweiten Tag' : 'an den meisten Tagen'} ein Thema übst, kommst du einmal durch alle.` : `Etwa ${Math.ceil(nichtSicher / t)} Themen pro Tag reichen für einen Durchgang.`} Wann du lernst, entscheidest du selbst.</p></aside>` : ''}
          ${offenTh.length ? `<section class="karte"><h2>${LL.t('Wie gut kannst du das schon?', 'Wissensstand einschätzen')}</h2><p class="leise klein">${LL.t('Schätz dich ehrlich ein. Das ist nur für dich.', 'Selbsteinschätzung je Thema. Sie steht getrennt von den Übungsdaten.')}</p>
            ${offenTh.map(th => `<div class="einsch-zeile"><b>${esc(th.titel)}</b><div class="chips">${EINSCH.map(([w, n]) => `<button class="chip" data-einsch="${th.id}" data-w="${w}" aria-pressed="false">${n()}</button>`).join('')}</div></div>`).join('')}</section>` : ''}
          <section class="karte">
            <div class="karte-kopf"><h2>${LL.icon('luecke')} Lückenkarte</h2></div>
            <p class="leise klein">${LL.t('Für jedes Thema: was schon sitzt und was nicht. Nur aus deinen Übungen.', 'Je Thema: Stand aus echten Übungsdaten. Selbsteinschätzung separat.')}</p>
            <div class="luecken">${p.themen.map(th => { const s = ex.stand(p, th.id); const e = EINSCH.find(x => x[0] === th.einschaetzung); const geuebt = s.n - s.neu;
              const zustand = !s.n ? 'Noch keine Aufgaben' : !geuebt ? 'Noch nicht geübt' : [s.sitzt && `${s.sitzt} ${s.sitzt === 1 ? 'sitzt' : 'sitzen'}`, s.lernen && `${s.lernen} im Lernen`, s.neu && `${s.neu} neu`, s.fehler && `<b class="schlecht">${s.fehler} im Fehlerheft</b>`].filter(Boolean).join(' · ');
              const luecke = s.fehler > 0;
              return `<a class="luecke-zeile ${luecke ? 'luecke' : ''} ${s.n && s.sitzt === s.n ? 'sicher' : ''}" href="#/thema/${p.id}/${th.id}">
                <span class="luecke-kopf"><b>${esc(th.titel)}</b>${LL.icon('weiter')}</span>${s.n ? ex.balken(s) : '<div class="balken3 leer"></div>'}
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
      $('.kopf h1').textContent = th.titel; th.checkliste = th.checkliste || []; th.stichpunkte = th.stichpunkte || []; th.quellen = th.quellen || [];
      let stichEdit = false;
      const zeichne = () => {
        const s = ex.stand(p, th.id); const aufg = p.aufgaben.filter(a => a.thema === th.id);
        el.innerHTML = `
          <section class="karte">
            <p class="leise klein">${esc(p.titel)}</p>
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

  /* ---------- Beispielprüfungen (als Beispiel gekennzeichnet und löschbar) ---------- */
  ex.beispiel = () => {
    const id = neueId(); const th = (titel, stichpunkte) => ({id: neueId(), titel, stichpunkte, checkliste: [], quellen: []});
    const in21 = tagIso(new Date(Date.now() + 21 * TAG));
    let p;
    if (LL.schule()) {
      const zelle = th('Die Pflanzenzelle', ['Zellwand: gibt der Zelle Form und Festigkeit', 'Zellmembran: grenzt die Zelle ab und regelt, welche Stoffe hinein- und hinausgehen', 'Zellkern: steuert die Zelle und enthält die Erbinformation', 'Zellplasma: füllt die Zelle aus', 'Chloroplasten: hier findet die Fotosynthese statt', 'Vakuole: speichert Zellsaft']);
      const foto = th('Fotosynthese', ['Ausgangsstoffe: Kohlenstoffdioxid und Wasser', 'Energie kommt aus dem Licht', 'Es entstehen Traubenzucker und Sauerstoff', 'Ort: Chloroplasten, grüner Farbstoff Chlorophyll', 'Wortgleichung: Kohlenstoffdioxid + Wasser → Traubenzucker + Sauerstoff']);
      const mikro = th('Mikroskopieren', ['Präparat: Objektträger, Wassertropfen, Deckgläschen', 'Deckgläschen schräg auflegen, damit keine Luftblasen entstehen', 'Immer mit der kleinsten Vergrößerung beginnen']);
      p = {id, titel: 'Beispiel: Bio-Arbeit – Zelle und Fotosynthese', bereich: 'Biologie', datum: in21, material: [], beispiel: true, erstellt: Date.now(), themen: [zelle, foto, mikro], aufgaben: [
        {id: neueId(), thema: zelle.id, typ: 'karte', vorne: {text: 'Chloroplast'}, hinten: {text: 'Zellbestandteil, in dem die Fotosynthese stattfindet. Er enthält den grünen Farbstoff Chlorophyll.'}},
        {id: neueId(), thema: zelle.id, typ: 'karte', vorne: {text: 'Vakuole'}, hinten: {text: 'Speichert Zellsaft, also Wasser mit gelösten Stoffen. Sie hält die Pflanzenzelle prall.'}},
        {id: neueId(), thema: zelle.id, typ: 'sortieren', frage: 'Was gibt es nur in Pflanzenzellen, was in Pflanzen- und Tierzellen?', gruppen: [{name: 'Nur in Pflanzenzellen', begriffe: ['Zellwand', 'Chloroplasten', 'Große Vakuole']}, {name: 'In beiden', begriffe: ['Zellkern', 'Zellmembran', 'Zellplasma']}]},
        {id: neueId(), thema: zelle.id, typ: 'fehler', aussage: 'Der Zellkern enthält die Erbinformation.', stimmt: true, erklaerung: 'Das stimmt. Der Zellkern steuert die Zelle.'},
        {id: neueId(), thema: foto.id, typ: 'mc', frage: 'Welche Stoffe braucht eine Pflanze für die Fotosynthese?', optionen: [{t: 'Kohlenstoffdioxid', richtig: true}, {t: 'Wasser', richtig: true}, {t: 'Sauerstoff', richtig: false}, {t: 'Traubenzucker', richtig: false}], erklaerung: 'Dazu kommt Licht als Energiequelle. Sauerstoff und Traubenzucker entstehen erst.'},
        {id: neueId(), thema: foto.id, typ: 'fehler', aussage: 'Bei der Fotosynthese nehmen Pflanzen Sauerstoff auf und geben Kohlenstoffdioxid ab.', stimmt: false, korrektur: 'Bei der Fotosynthese nehmen Pflanzen Kohlenstoffdioxid auf und geben Sauerstoff ab.'},
        {id: neueId(), thema: foto.id, typ: 'offen', frage: 'Erkläre, warum Pflanzen ohne Licht nicht wachsen können.', stichpunkte: ['Licht liefert die Energie für die Fotosynthese', 'Ohne Fotosynthese entsteht kein Traubenzucker', 'Traubenzucker braucht die Pflanze als Baustoff und Energiequelle zum Wachsen']},
        {id: neueId(), thema: mikro.id, typ: 'reihenfolge', frage: 'Bring die Schritte für ein Zwiebelhaut-Präparat in die richtige Reihenfolge.', schritte: ['Einen Wassertropfen auf den Objektträger geben', 'Ein Stück Zwiebelhaut mit der Pinzette abziehen', 'Die Zwiebelhaut in den Wassertropfen legen', 'Das Deckgläschen schräg auflegen und langsam absenken', 'Mit der kleinsten Vergrößerung mikroskopieren']}
      ]};
    } else {
      const lage = th('Lagemaße', ['Modus: häufigster Wert', 'Median: mittlerer Wert der geordneten Reihe', 'Arithmetisches Mittel: Summe der Werte geteilt durch ihre Anzahl', 'Median ist robust gegenüber Ausreißern, das Mittel nicht']);
      const streu = th('Streuungsmaße', ['Spannweite: Maximum minus Minimum', 'Varianz: mittlere quadrierte Abweichung vom Mittelwert', 'Standardabweichung: Wurzel der Varianz, gleiche Einheit wie die Daten', 'Interquartilsabstand: Q3 minus Q1, robust gegenüber Ausreißern']);
      const korr = th('Korrelation', ['r liegt zwischen −1 und +1', 'Vorzeichen zeigt die Richtung, Betrag die Stärke', 'Pearson-r misst nur lineare Zusammenhänge', 'Korrelation allein belegt keine Ursache']);
      p = {id, titel: 'Beispiel: Statistik I – Klausur', bereich: 'Statistik I', datum: in21, material: [], beispiel: true, erstellt: Date.now(), themen: [lage, streu, korr], aufgaben: [
        {id: neueId(), thema: lage.id, typ: 'karte', vorne: {text: 'Median'}, hinten: {text: 'Der Wert, der in der geordneten Reihe in der Mitte liegt. Robust gegenüber Ausreißern.'}},
        {id: neueId(), thema: lage.id, typ: 'offen', frage: 'Daten: 2, 4, 4, 5, 10. Berechne Mittelwert und Median und erkläre den Unterschied.', stichpunkte: ['Mittelwert = 25 / 5 = 5', 'Median = 4', 'Der Ausreißer 10 zieht den Mittelwert nach oben, den Median nicht']},
        {id: neueId(), thema: lage.id, typ: 'mc', frage: 'Welche Kennwerte sind robust gegenüber Ausreißern?', optionen: [{t: 'Median', richtig: true}, {t: 'Interquartilsabstand', richtig: true}, {t: 'Arithmetisches Mittel', richtig: false}, {t: 'Spannweite', richtig: false}]},
        {id: neueId(), thema: streu.id, typ: 'reihenfolge', frage: 'Ordne die Rechenschritte für die Stichprobenvarianz.', schritte: ['Mittelwert berechnen', 'Abweichung jedes Werts vom Mittelwert bilden', 'Abweichungen quadrieren', 'Quadrate aufsummieren', 'Summe durch n − 1 teilen']},
        {id: neueId(), thema: streu.id, typ: 'sortieren', frage: 'Lagemaß oder Streuungsmaß?', gruppen: [{name: 'Lagemaß', begriffe: ['Modus', 'Median', 'Arithmetisches Mittel']}, {name: 'Streuungsmaß', begriffe: ['Varianz', 'Standardabweichung', 'Spannweite', 'Interquartilsabstand']}]},
        {id: neueId(), thema: streu.id, typ: 'fehler', aussage: 'Die Standardabweichung ist die Quadratwurzel der Varianz.', stimmt: true},
        {id: neueId(), thema: korr.id, typ: 'fehler', aussage: 'Ein Korrelationskoeffizient von r = −0,8 zeigt einen schwachen Zusammenhang.', stimmt: false, korrektur: 'r = −0,8 zeigt einen starken negativen Zusammenhang.', erklaerung: 'Das Vorzeichen gibt die Richtung an, der Betrag die Stärke.'},
        {id: neueId(), thema: korr.id, typ: 'fehler', aussage: 'Aus einer hohen Korrelation folgt, dass ein Merkmal das andere verursacht.', stimmt: false, korrektur: 'Korrelation allein sagt nichts über Ursache und Wirkung.'}
      ]};
    }
    ex.liste().push(p); LL.merke('pruefungen'); return p;
  };
}
