/* OpenLab – Lernwelt einbinden: Ein Vokabelset öffnet die Spielwelt (18 Spiele), eine Prüfung die Lernbereiche.
   Die Lernwelt läuft in einem eigenen Bereich (Shadow DOM), damit sich ihre Gestaltung und die der App nicht stören.
   Jedes Ergebnis zählt zusätzlich für Wiederholung, Fehlerheft, Wochenverlauf und Lernlampe. */
'use strict';
{
  const LL = window.LL, LA = window.LA, {esc} = LL.u;
  const ERG = {ja: 'richtig', fast: 'fast', nein: 'falsch'};

  /* Bereich mit eigener Gestaltung anlegen und die Lernwelt hineinsetzen */
  const einsetzen = (el, paket, o) => {
    el.innerHTML = ''; el.classList.add('lw-rahmen');
    const halter = document.createElement('div'); halter.className = 'lw-halter'; el.appendChild(halter);
    const sr = halter.attachShadow({mode: 'open'});
    sr.innerHTML = `<link rel="stylesheet" href="css/lernwelt.css"><div class="la"></div>`;
    const host = sr.querySelector('.la');
    LL.beobachteSprache(sr);
    const welt = LL.d.welt || (LL.d.welt = {});
    const m = LA.mount(host, paket, Object.assign({
      stand: welt[paket.id] || (welt[paket.id] = {}),
      sichern: s => { welt[paket.id] = s; LL.merke('welt'); }
    }, o));
    return {weg: () => { try { m.schliessen(); } catch (e) { /* egal */ } }};
  };
  LL.lernwelt = einsetzen;

  /* ---------- VocabLab: Set als Spielwelt ---------- */
  const vocabPaket = s => {
    const fach = LL.istFach(s); const dreh = !fach && LL.sprA(s) === 'de' && LL.sprB(s) !== 'de';
    const fremd = dreh ? LL.sprB(s) : LL.sprA(s);
    return {
      id: 'v:' + s.id, titel: s.titel, art: 'vocab', farbe: '#5b4bff',
      inhalt: {sprache: fach ? 'de' : fremd, vokabeln: s.karten.filter(k => k.a && k.b).map(k => ({id: k.id, fr: dreh ? k.b : k.a, de: dreh ? k.a : k.b, satzFr: dreh ? '' : (k.satz || '')}))},
      einst: {}, nameA: fach ? 'Begriff' : LL.nameVon(s, dreh ? 'b' : 'a'), nameB: fach ? 'Erklärung' : LL.nameVon(s, dreh ? 'a' : 'b')
    };
  };
  const setMenue = (s, neu) => ctx => {
    LL.dialog({titel: s.titel, html: `<div class="lw-menue">
      <a class="kn breit" href="#/bearbeiten/${s.id}">${LL.icon('bearbeiten')} Wörter bearbeiten</a>
      <button class="kn breit" data-w="teilen">${LL.icon('teilen')} Teilen</button>
      <button class="kn breit" data-w="anki">${LL.icon('hochladen')} Für Anki speichern</button>
      ${LL.istFach(s) && !s.beispiel ? `<button class="kn breit" data-w="exam">${LL.icon('pruefung')} Ins ExamLab verschieben</button>` : ''}
      <button class="kn breit" data-w="reset">${LL.icon('rueckgaengig')} Lernstand zurücksetzen</button>
      <button class="kn breit gefahr" data-w="loeschen">${LL.icon('muell')} Set löschen</button></div>`, knoepfe: [{text: 'Schließen', wert: null}]});
    const d = document.querySelector('.dialog-hg:last-of-type .lw-menue') || document.querySelector('.lw-menue'); if (!d) return;
    const zu = () => { const hg = d.closest('.dialog-hg'); if (hg && hg._zu) hg._zu(); else if (hg) hg.remove(); };
    d.querySelector('a').addEventListener('click', zu);
    d.addEventListener('click', async e => {
      const b = e.target.closest('[data-w]'); if (!b) return; zu(); const w = b.dataset.w;
      if (w === 'exam') LL.setInsExamLab(s);
      if (w === 'teilen') LL.setTeilen(s);
      if (w === 'anki') LL.ankiFrage(s.titel, s.karten.map(k => [k.a, k.satz ? `${k.b}\n\n${k.satz}` : k.b]));
      if (w === 'reset' && await LL.bestaetigen('Lernstand zurücksetzen?', 'Alle Wörter dieses Sets gelten danach wieder als neu. Die Wörter selbst bleiben.', 'Zurücksetzen', 'gefahr')) { LL.wh.vergiss(`v:${s.id}:`); delete LL.d.welt['v:' + s.id]; LL.merke('welt'); neu(); }
      if (w === 'loeschen' && await LL.bestaetigen('Set löschen?', `„${s.titel}“ und der Lernstand dazu werden von diesem Gerät gelöscht.`, 'Löschen', 'gefahr')) { LL.wh.vergiss(`v:${s.id}:`); delete LL.d.welt['v:' + s.id]; LL.d.sets = LL.d.sets.filter(x => x.id !== s.id); LL.merke('sets', 'welt'); LL.gehe('vokabeln'); }
    });
  };
  LL.seite('set/', {
    titel: 'Set', bereich: 'vokabeln', zurueck: 'vokabeln', hilfe: 'set', hilfeLeise: true, ohneKopf: true,
    zeige: (el, [id]) => {
      const s = LL.setVon(id);
      if (!s) { el.innerHTML = '<div class="karte"><p>Dieses Set gibt es nicht mehr.</p><a class="kn" href="#/vokabeln">Zu den Vokabeln</a></div>'; return; }
      if (s.karten.filter(k => k.a && k.b).length < 1) { el.innerHTML = `<div class="karte"><h2 translate="no">${esc(s.titel)}</h2><p>Das Set ist noch leer. Füge Wörter hinzu, dann geht es los.</p><a class="kn haupt" href="#/bearbeiten/${s.id}">${LL.icon('bearbeiten')} Wörter hinzufügen</a></div>`; return; }
      let w = null; const p = vocabPaket(s);
      const neu = () => { if (w) w.weg(); w = einsetzen(el, p, {
        nameA: p.nameA, nameB: p.nameB,
        verlassen: () => LL.gehe('vokabeln'),
        menue: setMenue(s, () => neu()),
        gemerkt: (v, ok) => LL.wh.werte(`v:${s.id}:${v.id}`, ERG[ok] || 'falsch', {setId: s.id, kartenId: v.id})
      }); };
      neu();
      if (LL.istFach(s) && !s.beispiel && !s.examHinweisWeg) {
        el.insertAdjacentHTML('afterbegin', `<aside class="tipp lw-exam-tipp">${LL.icon('pruefung')}<p><b>Passt besser ins ExamLab.</b> Fachbegriffe ohne Fremdsprache übst du dort mit Themen und Aufgaben.</p><button class="kn-icon klein" data-exam-weg aria-label="Hinweis schließen">${LL.icon('zu')}</button><button class="kn klein" data-ins-exam>Ins ExamLab verschieben</button></aside>`);
        el.querySelector('[data-ins-exam]').addEventListener('click', () => LL.setInsExamLab(s));
        el.querySelector('[data-exam-weg]').addEventListener('click', e => { s.examHinweisWeg = true; LL.merke('sets'); e.target.closest('aside').remove(); });
      }
      return {weg: () => w && w.weg()};
    }
  });

  /* ---------- ExamLab: Prüfung als Lernbereich ---------- */
  const zeilenMd = l => (l || []).filter(x => String(x || '').trim()).map(x => '- ' + String(x).trim()).join('\n');
  const seitenText = q => { const m = q && LL.d.material.find(x => x.id === q.m); if (!m) return ''; const s = m.seiten[q.s] || m.seiten.find(x => x.nr === q.s); return s && s.text ? String(s.text).trim() : ''; };
  const examPaket = p => {
    const kapitel = p.themen.map(t => {
      const text = (t.quellen || []).map(seitenText).filter(Boolean).join('\n\n').slice(0, 12000); const e = t.erklaerung || {};
      const zusatz = [(t.begriffe || []).length ? '### Fachbegriffe\n' + t.begriffe.map(b => `- **${b.wort}**: ${b.bedeutung}`).join('\n') : '', (t.fehler || []).length ? '### Typische Fehler\n' + zeilenMd(t.fehler) : ''].filter(Boolean).join('\n\n');
      return {id: t.id, titel: t.titel || 'Ohne Titel', kurz: e.kurz || '', einfach: e.einfach ? e.einfach + (t.stichpunkte && t.stichpunkte.length ? '\n\n' + zeilenMd(t.stichpunkte) : '') : zeilenMd(t.stichpunkte),
        ausfuehrlich: e.ausfuehrlich ? [e.ausfuehrlich, zusatz].filter(Boolean).join('\n\n') : [text, zusatz].filter(Boolean).join('\n\n'), schritte: (t.schritte || []).filter(s => s && s.t)};
    });
    const ziele = p.themen.flatMap(t => [{id: t.id, kapitel: t.id, text: t.titel || 'Ohne Titel'}, ...(t.checkliste || []).map(x => String((x && typeof x === 'object' ? x.text || x.t : x) || '').trim()).filter(Boolean).map((x, i) => ({id: t.id + ':' + i, kapitel: t.id, text: x}))]);
    const bild = s => s && /^data:image\/(jpeg|png|webp);base64,/.test(s.bild || '') ? s.bild : '';
    const aufgaben = LL.ex.eintraege(p).map(({a}) => {
      const g = {id: a.id, ziel: a.thema, punkte: 2, ...(a.afb ? {afb: a.afb} : {}), ...((a.tipps || []).length ? {hilfen: a.tipps.slice(0, 2)} : {})};
      if (a.typ === 'mc') return {...g, typ: 'mc', frage: a.frage, optionen: (a.optionen || []).filter(o => o.t).map(o => ({t: o.t, ok: !!o.richtig, ...(o.warum && !o.richtig ? {erkl: o.warum} : {})})), erkl: a.erklaerung || ''};
      if (a.typ === 'reihenfolge') return {...g, typ: 'sortieren', frage: a.frage || 'Bring die Schritte in die richtige Reihenfolge.', folge: a.schritte.filter(x => String(x).trim())};
      if (a.typ === 'sortieren') return {...g, typ: 'zuordnen', frage: a.frage || 'Ordne die Begriffe den Gruppen zu.', paare: a.gruppen.flatMap(gr => gr.begriffe.map(b => [b, gr.name]))};
      if (a.typ === 'fehler') return {...g, typ: 'mc', punkte: 1, frage: 'Stimmt diese Aussage?\n\n' + a.aussage, optionen: [{t: 'Stimmt', ok: !!a.stimmt}, {t: 'Stimmt nicht', ok: !a.stimmt}], erkl: a.stimmt ? '' : 'Richtig ist: ' + a.korrektur};
      if (a.typ === 'offen') return {...g, typ: 'frei', punkte: 4, frage: a.frage, loesung: a.loesung ? a.loesung + (a.stichpunkte && a.stichpunkte.length ? '\n\n**Erwartet:**\n' + zeilenMd(a.stichpunkte) : '') : zeilenMd(a.stichpunkte) || 'Vergleiche mit deinen Unterlagen.', kriterien: (a.stichpunkte || []).filter(Boolean)};
      if (a.typ === 'karte') return {...g, typ: 'frei', frage: (a.vorne && a.vorne.text) || 'Was gehört auf die Rückseite?', bild: bild(a.vorne), loesung: (a.hinten && a.hinten.text) || '(Zeichnung auf der Rückseite)', kriterien: []};
      return null;
    }).filter(Boolean).map(x => { const a = p.aufgaben.find(y => y.id === x.id); if (!a) return x; const q = a.quelle ? LL.ex.quelleText(a.quelle, true) : ''; const e = [x.erkl || (a.typ !== 'mc' && a.typ !== 'fehler' ? a.erklaerung : '') || '', q ? 'Fundstelle: ' + q : ''].filter(Boolean).join('\n\n'); return e ? {...x, erkl: e} : x; });
    return {id: 'e:' + p.id, titel: p.titel, art: 'exam', farbe: '#5b4bff', beschreibung: p.bereich ? `${p.bereich}: deine Vorbereitung` : 'Deine Vorbereitung',
      inhalt: {kapitel, ziele, aufgaben, pruefung: aufgaben.length >= 3 ? {zeit: 45} : null}, einst: {termin: p.datum || ''}};
  };
  const pruefMenue = p => ctx => {
    const extra = (LL.PRUEFUNG_EXTRAS || []).map(f => { try { return f(p); } catch (e) { return ''; } }).join('');
    LL.dialog({titel: p.titel, html: `<div class="lw-menue">
      <a class="kn breit" href="#/pruefung-inhalt/${p.id}">${LL.icon('liste')} Themen, Aufgaben und Material</a>
      <a class="kn breit" href="#/aufgabe-neu/${p.id}">${LL.icon('plus')} Aufgabe hinzufügen</a>
      <a class="kn breit" href="#/pruefung-bearbeiten/${p.id}">${LL.icon('bearbeiten')} Titel, Datum, Themen</a>
      ${extra}</div>`, knoepfe: [{text: 'Schließen', wert: null}]});
    const d = [...document.querySelectorAll('.lw-menue')].pop(); if (!d) return;
    d.addEventListener('click', e => { if (e.target.closest('a')) { const hg = d.closest('.dialog-hg'); if (hg && hg._zu) hg._zu(); else if (hg) hg.remove(); } });
  };
  LL.seite('pruefung/', {
    titel: 'Prüfung', bereich: 'pruefungen', zurueck: 'pruefungen', hilfe: 'pruefung', hilfeLeise: true, ohneKopf: true,
    zeige: (el, [id]) => {
      const p = LL.ex.von(id);
      if (!p) { el.innerHTML = `<div class="karte"><p>Diese ${LL.ex.wort()} gibt es nicht mehr.</p><a class="kn" href="#/pruefungen">Zur Übersicht</a></div>`; return; }
      if (!LL.ex.eintraege(p).length && !p.themen.some(t => (t.quellen || []).length || (t.stichpunkte || []).length)) { LL.gehe('pruefung-inhalt/' + p.id, true); return; }
      const spiele = (LL.schule() || LL.d.profil.spiele !== false) && LL.spielQuelle && (LL.spielQuelle('p~' + p.id) || {karten: []}).karten.length >= 4;
      const w = einsetzen(el, examPaket(p), {
        verlassen: () => LL.gehe('pruefungen'),
        probe: LL.t('Probearbeit', 'Probeklausur'), arbeit: LL.t('Arbeit', 'Klausur'),
        menue: pruefMenue(p),
        kacheln: [
          spiele && ['karten', 'karte', 3, 'Karteikarten-Spiele', 'Paare finden und Blitzrunde', () => LL.gehe(`spiel/p~${p.id}/paare`)],
          ['simulation', 'gluehbirne', 1, 'KI-Werkstatt', LL.claude ? 'Claude macht aus deinem Material Themen und geprüfte Aufgaben' : 'Mit Claude: Material wird zu Lernstoff', () => LL.werkstatt.pruefung(p)],
          ['zettel', 'liste', 2, 'Themen und Aufgaben', `${LL.u.mehrzahl(LL.ex.eintraege(p).length, 'Aufgabe', 'Aufgaben')}, Material, neue Aufgaben`, () => LL.gehe('pruefung-inhalt/' + p.id)]
        ].filter(Boolean),
        gemerkt: (a, r) => LL.wh.werte(`e:${p.id}:${a.id}`, ERG[r.ok] || 'falsch', {pid: p.id, aid: a.id}),
        video: {
          holen: kid => { const v = (p.videos || {})[kid]; return v && window.LA ? LA.videoPruefen(v) : null; },
          machen: (kid, mitKi) => { const t = LL.ex.thema(p, kid); return t ? LL.werkstatt.video(p, t, mitKi) : Promise.resolve(null); },
          kannKi: () => true
        }
      });
      return w;
    }
  });
}
