/* OpenLab – Lerncode: ein festes, einfaches Textformat, mit dem eine beliebige KI Lerninhalte an die App zurückgibt.
   Hier: Format lesen (nur als Text, nie ausführen), prüfen, bei Abbruch alles Vollständige retten,
   Code wieder schreiben (für den Prüfdurchgang) und die fertigen Prompts zum Kopieren bauen.

   Aufbau (Version 1):
     LERNCODE 1
     art: pruefung | vokabeln | klausur | altklausur
     titel: …            (Kopfangaben)
     [thema] / [karte] / [offen] / [mc] / [reihenfolge] / [sortieren] / [fehler] / [vokabel] / [hinweis] / [profil] / [aufgabe]
     schluessel: wert    (eine Angabe pro Zeile; manche Schlüssel dürfen mehrfach vorkommen)
     ENDE */
'use strict';
{
  const LL = window.LL, {glatt, neueId, misch} = LL.u;
  const VERSION = 1;
  const LANG = 4000; /* höchstens so viele Zeichen je Angabe */

  /* ---------- Blöcke: erlaubte Schlüssel (mit * = mehrfach) ---------- */
  const BLOECKE = {
    kopf: 'art titel fach sprache sprache2 klasse niveau zeit punkte',
    thema: 'titel stichpunkt* zusammenfassung check* quelle*',
    karte: 'thema vorne hinten tipp* quelle',
    offen: 'thema frage stichpunkt* loesung tipp* quelle',
    mc: 'thema frage richtig* falsch* erklaerung tipp* quelle',
    reihenfolge: 'thema frage schritt* quelle',
    sortieren: 'thema frage gruppe* quelle',
    fehler: 'thema aussage stimmt korrektur erklaerung quelle',
    vokabel: 'wort bedeutung satz',
    hinweis: 'thema text*',
    profil: 'zeit punkte aufgabentyp* operator* schwierigkeit wissen aufbau text',
    aufgabe: 'nr thema typ punkte text richtig* falsch* loesung schema* typfehler* tipp* quelle niveau unsicher'
  };
  const ERLAUBT = {}; const MEHRFACH = {};
  Object.entries(BLOECKE).forEach(([b, s]) => { ERLAUBT[b] = new Set(); MEHRFACH[b] = new Set(); s.split(' ').forEach(k => { const m = k.endsWith('*'); const n = k.replace('*', ''); ERLAUBT[b].add(n); if (m) MEHRFACH[b].add(n); }); });
  const BLOCKNAME = {karteikarte: 'karte', lernkarte: 'karte', 'offene frage': 'offen', offene_frage: 'offen', frage: 'offen', 'multiple choice': 'mc', multiple_choice: 'mc', multiplechoice: 'mc', auswahl: 'mc',
    reihe: 'reihenfolge', ordnen: 'reihenfolge', sortier: 'sortieren', gruppen: 'sortieren', 'fehler finden': 'fehler', fehlerfinden: 'fehler', fehler_finden: 'fehler', wort: 'vokabel', vokabeln: 'vokabel',
    klausurprofil: 'profil', klausuraufgabe: 'aufgabe', 'klausur-aufgabe': 'aufgabe', themen: 'thema'};
  const ALIAS = {name: 'titel', modul: 'fach', stufe: 'niveau', stichpunkte: 'stichpunkt', kernpunkt: 'stichpunkt', checkliste: 'check', vorderseite: 'vorne', begriff: 'vorne', rückseite: 'hinten', rueckseite: 'hinten',
    antwort: 'hinten', definition: 'hinten', aufgabentext: 'text', erklärung: 'erklaerung', begründung: 'erklaerung', begruendung: 'erklaerung', hilfe: 'tipp', berichtigung: 'korrektur', vokabel: 'wort',
    übersetzung: 'bedeutung', uebersetzung: 'bedeutung', beispielsatz: 'satz', fundstelle: 'quelle', nummer: 'nr', lösung: 'loesung', musterlösung: 'loesung', musterloesung: 'loesung', punkteschema: 'schema',
    bewertung: 'schema', typischer_fehler: 'typfehler', 'typischer fehler': 'typfehler', typische_fehler: 'typfehler', 'typische fehler': 'typfehler', dauer: 'zeit', operatoren: 'operator', wissen_anwendung: 'wissen',
    'wissen/anwendung': 'wissen', schritte: 'schritt', gruppen: 'gruppe', option: 'falsch'};
  /* In diesen Blöcken heißt ein Schlüssel etwas anderes */
  const BLOCKALIAS = {karte: {frage: 'vorne'}, offen: {antwort: 'loesung'}, aufgabe: {frage: 'text', antwort: 'loesung', aufgabe: 'text'}, thema: {name: 'titel', thema: 'titel'}, hinweis: {hinweis: 'text'}, vokabel: {hinten: 'bedeutung', vorne: 'wort'}};
  const PFLICHT = {
    karte: f => f.vorne && f.hinten ? true : 'Vorder- oder Rückseite fehlt',
    offen: f => f.frage ? true : 'Die Frage fehlt',
    mc: f => !f.frage ? 'Die Frage fehlt' : !f.richtig.length ? 'Keine richtige Antwort' : f.richtig.length + f.falsch.length < 2 ? 'Zu wenige Antworten' : true,
    reihenfolge: f => f.schritt.length >= 3 || 'Weniger als 3 Schritte',
    sortieren: f => gruppen(f.gruppe).length >= 2 || 'Weniger als 2 Gruppen',
    fehler: f => !f.aussage ? 'Die Aussage fehlt' : stimmt(f.stimmt) === null ? '„stimmt: ja/nein“ fehlt' : !stimmt(f.stimmt) && !f.korrektur ? 'Die Berichtigung fehlt' : true,
    vokabel: f => f.wort && f.bedeutung ? true : 'Wort oder Bedeutung fehlt',
    thema: f => f.titel ? true : 'Der Name des Themas fehlt',
    hinweis: f => (Array.isArray(f.text) ? f.text.some(Boolean) : f.text) ? true : 'Leer',
    profil: () => true,
    aufgabe: f => !f.text ? 'Der Aufgabentext fehlt' : !f.loesung && !f.richtig.length ? 'Die Musterlösung fehlt' : true
  };
  const stimmt = v => { const t = glatt(v); if (/^(ja|j|yes|wahr|richtig|true|stimmt)\b/.test(t)) return true; if (/^(nein|n|no|falsch|false|stimmt nicht)\b/.test(t)) return false; return null; };
  /* „Pflanzenzelle: Zellwand, Chloroplasten; große Vakuole“ */
  const gruppen = liste => liste.map(z => { const i = z.indexOf(':'); if (i < 1) return null; const name = z.slice(0, i).trim(); const begriffe = z.slice(i + 1).split(/\s*[,;|]\s*/).map(x => x.trim()).filter(Boolean); return name && begriffe.length ? {name, begriffe} : null; }).filter(Boolean);
  const zahl = v => { const m = String(v || '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? +m[0] : null; };

  /* ---------- Lesen ---------- */
  const KOPFZEILE = /^\s*(?:[#=*`>-]+\s*)?LERNCODE\s*[:\-]?\s*(?:v(?:ersion)?\s*)?(\d+)?/i;
  const ENDZEILE = /^\s*[#=*`>-]*\s*ENDE((?:\s+TEIL\b.*|\s*\(.*\)))?\s*[=*`#-]*\s*$/;
  const BLOCK = /^\s*(?:#+\s*)?\*{0,2}\[\s*([\p{L} _-]{2,30}?)\s*\]\*{0,2}\s*:?\s*$/u;
  const FELD = /^\s*(?:[-*•]\s+)?\*{0,2}([\p{L}_ /]{2,24}?)\*{0,2}\s*:\*{0,2}\s?(.*)$/u;
  const putz = t => String(t).replace(/\s+$/, '').replace(/^\*\*(.*)\*\*$/, '$1');

  LL.lc = {VERSION};
  /* Gibt {version, kopf, eintraege:[{block, f, zeile, ok, grund}], vollstaendig, fortsetzen, probleme[]} zurück */
  LL.lc.lesen = roh => {
    const text = String(roh || '').replace(/\r\n?/g, '\n').replace(/[​﻿]/g, '').slice(0, 2e6);
    const zeilen = text.split('\n');
    const erg = {version: null, kopf: {}, eintraege: [], vollstaendig: false, fortsetzen: false, probleme: [], verworfen: null};
    let akt = null, feld = null, start = false, nr = 0;
    const neu = (block, zeile) => { akt = {block, f: {}, zeile}; MEHRFACH[block].forEach(k => { akt.f[k] = []; }); feld = null; };
    const abschliessen = () => { if (akt && akt.block !== 'kopf') erg.eintraege.push(akt); else if (akt) erg.kopf = akt.f; akt = null; feld = null; };
    neu('kopf', 0);
    for (const z0 of zeilen) {
      nr++; const z = z0.replace(/^\s*```\w*\s*$/, '');
      if (!z.trim()) { feld = feld && ['loesung', 'zusammenfassung', 'text', 'erklaerung'].includes(feld.k) ? feld : null; continue; }
      const kz = z.match(KOPFZEILE); if (kz && !start) { start = true; erg.version = kz[1] ? +kz[1] : VERSION; continue; }
      const ez = z.match(ENDZEILE); if (ez && (start || erg.eintraege.length || akt.block !== 'kopf')) { abschliessen(); erg.vollstaendig = true; erg.fortsetzen = /teil|weiter|unvollst/i.test(ez[1] || ''); break; }
      const bz = z.match(BLOCK);
      if (bz) { const n = glatt(bz[1]).replace(/\s+/g, ' '); const b = BLOECKE[n] ? n : BLOCKNAME[n] || BLOCKNAME[n.replace(/ /g, '_')]; if (b && b !== 'kopf') { abschliessen(); neu(b, nr); continue; } }
      const fz = z.match(FELD);
      if (fz && akt) {
        let k = glatt(fz[1]).replace(/\s+/g, ' '); k = (BLOCKALIAS[akt.block] || {})[k] || ALIAS[k] || ALIAS[k.replace(/ /g, '_')] || k.replace(/ /g, '_');
        if (ERLAUBT[akt.block].has(k)) {
          const w = putz(fz[2]).trim().slice(0, LANG);
          if (MEHRFACH[akt.block].has(k)) { if (w) akt.f[k].push(w); feld = {k, mehr: true}; continue; }
          if (akt.f[k] == null || akt.f[k] === '') { akt.f[k] = w; feld = {k}; continue; }
          /* dieselbe Angabe zweimal hintereinander: als weiteren Absatz anhängen */
          if (feld && feld.k === k && !feld.mehr) { if (w) akt.f[k] = (akt.f[k] + '\n' + w).slice(0, LANG); continue; }
          /* sonst: gehört wohl zum Text davor */
        }
      }
      /* Fortsetzung der vorigen Angabe (lange Antworten über mehrere Zeilen) */
      if (akt && feld) {
        const w = putz(z).trim(); if (!w) continue;
        if (feld.mehr) { const l = akt.f[feld.k]; if (l.length && /^[-*•]\s/.test(z.trim()) && ['stichpunkt', 'schritt', 'schema', 'typfehler', 'check'].includes(feld.k)) l.push(w.replace(/^[-*•]\s*/, '')); else if (l.length) l[l.length - 1] = (l[l.length - 1] + '\n' + w).slice(0, LANG); }
        else akt.f[feld.k] = ((akt.f[feld.k] || '') + '\n' + w).slice(0, LANG);
        continue;
      }
      if (akt && akt.block === 'kopf' && !start && !erg.eintraege.length) continue; /* Text vor dem Code: übergehen */
      if (erg.probleme.length < 8) erg.probleme.push(`Zeile ${nr} wurde nicht verstanden: „${z.trim().slice(0, 60)}“`);
    }
    if (!erg.vollstaendig) {
      /* Abgebrochen: der letzte Block kann mitten drin aufhören. Er wird nicht übernommen. */
      if (akt && akt.block !== 'kopf') erg.verworfen = akt; else if (akt) erg.kopf = akt.f;
    }
    if (erg.version && erg.version > VERSION) erg.probleme.unshift(`Dieser Lerncode hat Version ${erg.version}. Die App kennt Version ${VERSION}. Einiges wird vielleicht nicht verstanden.`);
    if (!start) erg.ohneKopf = true;
    erg.eintraege.forEach(e => { const p = PFLICHT[e.block](e.f); e.ok = p === true; e.grund = p === true ? '' : p; });
    erg.eintraege = erg.eintraege.slice(0, 1500);
    return erg;
  };

  LL.lc.felder = b => [...ERLAUBT[b]].map(k => [k, MEHRFACH[b].has(k)]);
  LL.lc.pruefeEintrag = e => { MEHRFACH[e.block].forEach(k => { if (!Array.isArray(e.f[k])) e.f[k] = e.f[k] ? [e.f[k]] : []; }); return PFLICHT[e.block](e.f); };
  /* Kurzer Text eines Eintrags (für Vorschau, Fortsetzen und Doppelte) */
  LL.lc.kurz = e => { const f = e.f || {}; return String(f.vorne || f.frage || f.aussage || f.wort || f.text || f.titel || (f.schritt && f.schritt[0]) || '').split('\n')[0].slice(0, 120); };
  LL.lc.schluessel = e => (e.block === 'thema' ? 'thema' : e.block) + '|' + glatt(LL.lc.kurz(e)).replace(/[^\p{L}\p{N} ]/gu, '');

  /* ---------- Fundstelle zuordnen: „vorlesung3.pdf, Folie 12“ → {m, s} oder {t} ---------- */
  const ohneEndung = n => glatt(n).replace(/\.[a-z0-9]{2,5}$/, '');
  LL.lc.quelle = (t, matIds) => {
    t = String(t || '').trim(); if (!t) return null;
    const kand = LL.d.material.filter(m => !matIds || !matIds.length || matIds.includes(m.id)).concat(LL.d.material);
    const tl = glatt(t); const m = kand.find(x => tl.includes(glatt(x.name))) || kand.find(x => ohneEndung(x.name).length >= 4 && tl.includes(ohneEndung(x.name)));
    const sm = t.match(/(?:seite|s\.|folie|slide|page|p\.|blatt|teil)\s*(\d{1,4})/i) || t.match(/,\s*(\d{1,4})\s*$/);
    const s = sm ? +sm[1] : null;
    if (m) return {m: m.id, s: s != null && m.seiten.some(x => x.nr === s) ? s : null, t: t.slice(0, 120)};
    return {t: t.slice(0, 120)};
  };

  /* ---------- In App-Daten umwandeln ---------- */
  const tippsVon = f => (f.tipp || []).slice(0, 3);
  LL.lc.umwandeln = (erg, matIds) => {
    const q = v => LL.lc.quelle(v, matIds);
    const aus = {themen: [], aufgaben: [], vokabeln: [], hinweise: [], profil: null, klausur: [], kopf: erg.kopf || {}};
    erg.eintraege.filter(e => e.ok && !e.aus).forEach(e => {
      const f = e.f; const th = (f.thema || '').trim();
      const basis = {id: neueId(), themaTitel: th, quelle: q(Array.isArray(f.quelle) ? f.quelle[0] : f.quelle), tipps: tippsVon(f), lc: true};
      if (e.block === 'thema') aus.themen.push({titel: f.titel.slice(0, 120), stichpunkte: f.stichpunkt.slice(0, 30), zusammenfassung: f.zusammenfassung || '', checkliste: f.check.slice(0, 30), quellen: f.quelle.map(q).filter(Boolean).slice(0, 10)});
      if (e.block === 'karte') aus.aufgaben.push({...basis, typ: 'karte', vorne: {text: f.vorne}, hinten: {text: f.hinten}});
      if (e.block === 'offen') aus.aufgaben.push({...basis, typ: 'offen', frage: f.frage, stichpunkte: f.stichpunkt.slice(0, 15), loesung: f.loesung || ''});
      if (e.block === 'mc') aus.aufgaben.push({...basis, typ: 'mc', frage: f.frage, optionen: misch([...f.richtig.map(t => ({t, richtig: true})), ...f.falsch.map(t => ({t, richtig: false}))]).slice(0, 8), erklaerung: f.erklaerung || ''});
      if (e.block === 'reihenfolge') aus.aufgaben.push({...basis, typ: 'reihenfolge', frage: f.frage || 'Bring die Schritte in die richtige Reihenfolge.', schritte: f.schritt.slice(0, 10)});
      if (e.block === 'sortieren') aus.aufgaben.push({...basis, typ: 'sortieren', frage: f.frage || 'Ordne die Begriffe den Gruppen zu.', gruppen: gruppen(f.gruppe).slice(0, 4)});
      if (e.block === 'fehler') aus.aufgaben.push({...basis, typ: 'fehler', aussage: f.aussage, stimmt: !!stimmt(f.stimmt), korrektur: f.korrektur || '', erklaerung: f.erklaerung || ''});
      if (e.block === 'vokabel') aus.vokabeln.push({id: neueId(), a: f.wort.slice(0, 200), b: f.bedeutung.slice(0, 400), satz: (f.satz || '').slice(0, 300)});
      if (e.block === 'hinweis') [].concat(f.text).filter(Boolean).forEach(t => aus.hinweise.push(t));
      if (e.block === 'profil') aus.profil = {zeit: zahl(f.zeit), punkte: zahl(f.punkte), typen: f.aufgabentyp.slice(0, 12), operatoren: f.operator.join(', ').split(/\s*[,;]\s*/).filter(Boolean).slice(0, 20), schwierigkeit: f.schwierigkeit || '', wissen: f.wissen || '', aufbau: [f.aufbau, f.text].filter(Boolean).join('\n')};
      if (e.block === 'aufgabe') aus.klausur.push({...basis, nr: f.nr || '', typ: (f.typ || 'offen').toLowerCase(), punkte: zahl(f.punkte) || 0, text: f.text,
        optionen: f.richtig.length + f.falsch.length >= 2 ? misch([...f.richtig.map(t => ({t, richtig: true})), ...f.falsch.map(t => ({t, richtig: false}))]) : null,
        loesung: f.loesung || f.richtig.join('; '), schema: f.schema.map(s => { const p = String(s).match(/^\s*\(?(\d+(?:[.,]\d+)?)\s*(?:p\.?|pkt\.?|punkte?)?\)?\s*[:–-]?\s*(.*)$/i) || String(s).match(/^(.*?)\(?(\d+(?:[.,]\d+)?)\s*(?:p\.?|pkt\.?|punkte?)\)?\s*$/i); if (!p) return {p: 0, text: s}; const vorn = /^\s*\(?\d/.test(s); return {p: +String(vorn ? p[1] : p[2]).replace(',', '.'), text: (vorn ? p[2] : p[1]).trim() || s}; }),
        typfehler: f.typfehler.slice(0, 8), niveau: f.niveau || '', unsicher: f.unsicher && !/^(nein|keine?|-|nichts)\b/i.test(f.unsicher.trim()) ? f.unsicher : ''});
    });
    return aus;
  };

  /* ---------- Wieder als Lerncode schreiben (für den Prüfdurchgang und zum Speichern) ---------- */
  const zl = (k, v) => v == null || v === '' ? '' : `${k}: ${String(v).replace(/\n+/g, '\n  ')}\n`;
  LL.lc.schreibeKlausur = (kl, kopf = {}) => {
    let t = `LERNCODE ${VERSION}\nart: klausur\n` + zl('titel', kl.titel) + zl('fach', kopf.fach) + zl('zeit', kl.zeit) + zl('punkte', kl.punkte) + '\n';
    kl.aufgaben.forEach(a => {
      t += '[aufgabe]\n' + zl('nr', a.nr) + zl('thema', a.themaTitel) + zl('typ', a.typ) + zl('punkte', a.punkte) + zl('text', a.text);
      (a.optionen || []).forEach(o => { t += zl(o.richtig ? 'richtig' : 'falsch', o.t); });
      t += zl('loesung', a.loesung); (a.schema || []).forEach(s => { t += zl('schema', `${s.p} P: ${s.text}`); }); (a.typfehler || []).forEach(x => { t += zl('typischer_fehler', x); });
      t += zl('quelle', a.quelle && (a.quelle.t || LL.ex.quelleText(a.quelle, true))) + zl('niveau', a.niveau) + zl('unsicher', a.unsicher) + '\n';
    });
    return t + 'ENDE\n';
  };

  /* ---------- Prompts zum Kopieren ---------- */
  const FORMAT = {
    thema: '[thema]\ntitel: Name des Themas\nstichpunkt: wichtige Kernaussage\nstichpunkt: weitere Kernaussage\nzusammenfassung: 2 bis 4 Sätze zum Thema\nquelle: datei.pdf, Seite 3',
    karte: '[karte]\nthema: Name des Themas\nvorne: Frage oder Fachbegriff\nhinten: Antwort oder Erklärung\nquelle: datei.pdf, Seite 3',
    offen: '[offen]\nthema: Name des Themas\nfrage: Offene Frage (z. B. erkläre, vergleiche, begründe, wende an)\nstichpunkt: was in einer guten Antwort vorkommen muss\nstichpunkt: noch ein Punkt\nloesung: kurze Musterantwort\nquelle: datei.pdf, Folie 7',
    mc: '[mc]\nthema: Name des Themas\nfrage: Frage\nrichtig: richtige Antwort\nfalsch: plausible falsche Antwort\nfalsch: plausible falsche Antwort\nfalsch: plausible falsche Antwort\nerklaerung: warum die richtige Antwort stimmt\nquelle: datei.pdf, Seite 4',
    reihenfolge: '[reihenfolge]\nthema: Name des Themas\nfrage: Was soll geordnet werden?\nschritt: erster Schritt\nschritt: zweiter Schritt\nschritt: dritter Schritt\nquelle: datei.pdf, Seite 5',
    sortieren: '[sortieren]\nthema: Name des Themas\nfrage: Wonach wird sortiert?\ngruppe: Name der Gruppe A: Begriff, Begriff, Begriff\ngruppe: Name der Gruppe B: Begriff, Begriff\nquelle: datei.pdf, Seite 6',
    fehler: '[fehler]\nthema: Name des Themas\naussage: eine Aussage, die einen typischen Fehler enthält (oder stimmt)\nstimmt: nein\nkorrektur: die richtige Aussage\nerklaerung: worin der Fehler liegt\nquelle: datei.pdf, Seite 2'
  };
  const TYPNAME = {karte: 'Karteikarten', offen: 'offene Fragen', mc: 'Multiple-Choice-Fragen', reihenfolge: 'Reihenfolge-Aufgaben', sortieren: 'Sortier-Aufgaben', fehler: 'Fehler-finden-Aufgaben'};
  const fuer = o => o.schule ? `eine Schülerin oder einen Schüler${o.klasse ? ` der Klasse ${o.klasse}` : ''}${o.fach ? `, Fach ${o.fach}` : ''}. Schreib einfach, klar und passend zur Klassenstufe` : `Studierende${o.fach ? `, Modul „${o.fach}“` : ''}. Schreib fachlich genau und knapp`;
  const materialText = o => o.text
    ? `MATERIAL: Der Text steht unten zwischen MATERIAL-ANFANG und MATERIAL-ENDE. Er wurde aus ${o.dateien.join(', ')} herausgelesen. Bilder, Diagramme und Formeln in Bildern fehlen darin. Die Fundstellen stehen als [Datei, Seite] im Text.`
    : `MATERIAL: die angehängte${o.dateien.length > 1 ? 'n' : ''} Datei${o.dateien.length > 1 ? 'en' : ''}: ${o.dateien.join(', ') || '(bitte anhängen)'}.`;
  const regeln = o => [
    'Nutze nur das Material. Erfinde nichts dazu. Wenn etwas Wichtiges fehlt, unklar ist oder nicht lesbar war, schreib das in einen Block [hinweis] mit „text: …“.',
    ...(o.ohneQuelle ? [] : ['Gib bei jedem Eintrag die Fundstelle an: Dateiname und Seite oder Folie, z. B. „quelle: vorlesung3.pdf, Folie 12“.']),
    'Schreib keine Namen von Personen, keine privaten Daten und keine Links.',
    ...(o.extraRegeln || []),
    'Antworte nur mit dem Lerncode in einem Codeblock. Kein Text davor oder danach. Halte das Format genau ein: Blöcke beginnen mit [name], jede Angabe steht in einer eigenen Zeile als „schlüssel: wert“, Schlüssel mit mehreren Werten schreibst du mehrmals untereinander. Die letzte Zeile ist ENDE.',
    'Wenn die Antwort zu lang wird, hör nach einem vollständigen Block auf und schreib als letzte Zeile „ENDE TEIL“. Ich schreibe dann „weiter“.'
  ].map((r, i) => `${i + 1}. ${r}`).join('\n');

  /* o: {art, schule, klasse, fach, titel, dateien[], text?, teil:{nr, von}, anzahl, typen[], niveau, sprache, sprache2, thema?} */
  LL.lc.prompt = o => {
    const teil = o.teil && o.teil.von > 1 ? `\nDIESER DURCHGANG: Teil ${o.teil.nr} von ${o.teil.von}. Bearbeite nur das Material dieses Teils. Die anderen Teile kommen in eigenen Durchgängen.` : '';
    const ende = o.text ? `\n\nMATERIAL-ANFANG\n${o.text}\nMATERIAL-ENDE` : '';
    if (o.art === 'vokabeln') {
      return `Du hilfst beim Vokabellernen mit der App OpenLab. Zieh die Vokabeln aus dem Material und gib sie als Lerncode zurück.

FÜR: ${fuer(o)}.
${materialText(o)}${teil}
SPRACHEN: „wort“ ist ${o.nameA}, „bedeutung“ ist ${o.nameB}.

REGELN
${regeln({ohneQuelle: true, extraRegeln: ['Übernimm die Vokabeln so, wie sie im Material stehen, mit Artikel oder Zusatzangaben (z. B. „to go, went, gone“). Sortiere nichts um und lass nichts weg.', 'Einen Beispielsatz („satz“) nur, wenn er im Material steht.']})}

FORMAT (Lerncode Version ${VERSION})
\`\`\`
LERNCODE ${VERSION}
art: vokabeln
titel: ${o.titel || 'Name der Liste, z. B. Unit 3'}
sprache: ${o.nameA}
sprache2: ${o.nameB}

[vokabel]
wort: Wort in ${o.nameA}
bedeutung: Bedeutung in ${o.nameB}
satz: Beispielsatz aus dem Material (nur wenn vorhanden)

ENDE
\`\`\`${ende}`;
    }
    const typen = (o.typen && o.typen.length ? o.typen : ['karte', 'offen', 'mc']);
    const niveau = o.schule ? '' : o.niveau === 'grundlagen' ? 'Niveau: Grundlagen (Verständnis der wichtigsten Begriffe).' : o.niveau === 'schwer' ? 'Niveau: schwerer als eine normale Klausur (Transfer, mehrere Schritte).' : 'Niveau: wie in einer Klausur.';
    return `Du bist eine Lernhilfe. Erstelle aus dem Material Lerninhalte für die App OpenLab und gib sie als Lerncode zurück.

ZIEL: ${o.thema ? `Lernstoff zum Thema „${o.thema}“` : 'Lernstoff für die Prüfung'}${o.titel ? ` „${o.titel}“` : ''}: zuerst die Themen mit Stichpunkten und kurzer Zusammenfassung, danach etwa ${o.anzahl || 15} Aufgaben, gut über die Themen verteilt.
FÜR: ${fuer(o)}.
${materialText(o)}${teil}
AUFGABEN: ${typen.map(t => TYPNAME[t]).join(', ')}. ${niveau}

REGELN
${regeln({extraRegeln: [
      'Frag nicht nur Definitionen ab. Lass auch anwenden, vergleichen, begründen' + (o.schule ? '' : ', rechnen und Fälle lösen') + '. Falsche Antworten bei Multiple Choice müssen plausibel sein, nicht offensichtlich falsch.',
      'Benutze für zusammengehörige Aufgaben genau denselben Themennamen wie im Block [thema].',
      ...(o.schule ? ['Gib bei schwierigeren Aufgaben bis zu drei Tipps in Stufen („tipp: …“, erst ein kleiner Hinweis, dann ein größerer). Der letzte Tipp verrät die Lösung noch nicht ganz.'] : [])
    ]})}

FORMAT (Lerncode Version ${VERSION}). Nimm nur die Blöcke, die zu den gewünschten Aufgaben passen:
\`\`\`
LERNCODE ${VERSION}
art: pruefung
titel: ${o.titel || 'Name der Prüfung'}
fach: ${o.fach || 'Fach oder Modul'}

${[FORMAT.thema, ...typen.map(t => o.schule && ['karte', 'mc', 'offen'].includes(t) ? FORMAT[t].replace(/\nquelle:/, '\ntipp: kleiner Hinweis (freiwillig, bis zu drei Zeilen „tipp:“)\nquelle:') : FORMAT[t])].join('\n\n')}

ENDE
\`\`\`${ende}`;
  };

  /* Prompt, wenn die Antwort abgeschnitten wurde */
  LL.lc.fortsetzen = (letzter, verworfen) => `Deine letzte Antwort ist abgebrochen. Schreib den Lerncode bitte weiter.
- Fang direkt nach dem Eintrag „${letzter || '(Anfang)'}“ an.${verworfen ? `\n- Der Eintrag „${verworfen}“ war unvollständig. Schreib ihn noch einmal ganz.` : ''}
- Wiederhole nichts, was schon fertig ist.
- Beginne wieder mit der Zeile LERNCODE ${VERSION} und ende mit ENDE (oder ENDE TEIL, wenn noch mehr kommt).
- Gleiches Format wie vorher, nur der Codeblock, kein Text davor oder danach.`;

  /* ---------- Text aus dem Material in Pakete teilen (für KIs ohne Datei-Upload) ---------- */
  LL.lc.pakete = (matIds, groesse = 15000) => {
    const out = []; let akt = null;
    const neu = name => { akt = {namen: new Set([name]), text: '', seiten: []}; out.push(akt); };
    matIds.map(id => LL.d.material.find(m => m.id === id)).filter(Boolean).forEach(m => {
      neu(m.name);
      m.seiten.filter(s => s.text && s.text.trim()).forEach(s => {
        const st = `[${m.name}, ${LL.materialLabel(s)}]\n${s.text.trim()}\n\n`;
        if (akt.text.length && akt.text.length + st.length > groesse) neu(m.name);
        akt.namen.add(m.name); akt.text += st.length > groesse * 1.5 ? st.slice(0, groesse * 1.5) + '\n[… gekürzt]\n\n' : st; akt.seiten.push(LL.materialLabel(s));
      });
      if (!akt.text) out.pop();
    });
    return out.map(p => ({namen: [...p.namen], text: p.text.trim(), bereich: p.seiten.length ? `${p.seiten[0]} bis ${p.seiten[p.seiten.length - 1]}` : ''}));
  };

  /* ---------- Beispiel zum Ausprobieren (kurz, ohne eigenes Material) ---------- */
  LL.lc.beispiel = () => LL.schule() ? `LERNCODE 1
art: pruefung
titel: Beispiel: Der Wasserkreislauf
fach: Erdkunde

[thema]
titel: Wasserkreislauf
stichpunkt: Die Sonne lässt Wasser verdunsten.
stichpunkt: Wasserdampf kühlt in der Höhe ab und kondensiert zu Wolken.
stichpunkt: Niederschlag fällt als Regen oder Schnee und fließt zurück ins Meer.
zusammenfassung: Wasser ist immer unterwegs: Es verdunstet, bildet Wolken, fällt als Niederschlag und fließt über Flüsse oder das Grundwasser zurück.
quelle: Beispiel, Seite 1

[karte]
thema: Wasserkreislauf
vorne: Was bedeutet „Kondensation“?
hinten: Wasserdampf kühlt ab und wird wieder zu winzigen Wassertropfen.
quelle: Beispiel, Seite 1

[reihenfolge]
thema: Wasserkreislauf
frage: Bring die Schritte des Wasserkreislaufs in die richtige Reihenfolge.
schritt: Wasser verdunstet über dem Meer.
schritt: Der Wasserdampf steigt auf und kühlt ab.
schritt: Es bilden sich Wolken.
schritt: Regen fällt auf das Land.
schritt: Flüsse bringen das Wasser zurück ins Meer.
quelle: Beispiel, Seite 1

[mc]
thema: Wasserkreislauf
frage: Was liefert die Energie für die Verdunstung?
richtig: die Sonne
falsch: der Wind
falsch: der Mond
falsch: die Erdanziehung
erklaerung: Die Wärme der Sonne lässt das Wasser verdunsten.
tipp: Denk daran, wann Pfützen am schnellsten trocknen.
quelle: Beispiel, Seite 1

ENDE` : `LERNCODE 1
art: pruefung
titel: Beispiel: Wahrscheinlichkeitsrechnung
fach: Statistik

[thema]
titel: Bedingte Wahrscheinlichkeit
stichpunkt: P(A|B) = P(A ∩ B) / P(B), falls P(B) > 0
stichpunkt: Unabhängigkeit: P(A|B) = P(A)
zusammenfassung: Die bedingte Wahrscheinlichkeit beschreibt, wie wahrscheinlich A ist, wenn B bereits eingetreten ist.
quelle: Beispiel, Folie 4

[offen]
thema: Bedingte Wahrscheinlichkeit
frage: Erkläre an einem eigenen Beispiel, warum P(A|B) und P(B|A) verschieden sein können.
stichpunkt: Definition P(A|B) = P(A ∩ B) / P(B)
stichpunkt: Bezugsgröße ist jeweils eine andere (P(B) bzw. P(A))
stichpunkt: passendes Zahlenbeispiel
loesung: Beide teilen denselben Schnitt, aber durch verschiedene Wahrscheinlichkeiten. Beispiel: P(krank|Test positiv) ≠ P(Test positiv|krank).
quelle: Beispiel, Folie 4

[fehler]
thema: Bedingte Wahrscheinlichkeit
aussage: Wenn A und B unabhängig sind, gilt P(A ∩ B) = P(A) + P(B).
stimmt: nein
korrektur: Bei Unabhängigkeit gilt P(A ∩ B) = P(A) · P(B).
erklaerung: Addiert wird bei unvereinbaren Ereignissen für P(A ∪ B), nicht für den Schnitt.
quelle: Beispiel, Folie 5

ENDE`;
}
