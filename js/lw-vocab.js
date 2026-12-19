'use strict';
/* OpenLab – Lernwelt VocabLab: Bewertung nach Regeln, verteiltes Wiederholen und 18 Lernspiele. Ohne KI. */
{
const LA = window.LA; const {esc, arr, misch, zufall, mmss, icon, stimme, sprich, ohneAkz, glatt, tippOk} = LA.u;

/* ---------- Regeln für Antworten ---------- */
const ART_FR = /^(les |le |la |l'|une |un |des |du |de la |de l')/;
const ART_DE = /^(der|die|das|den|dem|ein|eine|einen|einem|einer) /;
const PRAEP = new Set(["à", "a", "de", "d'", "en", "dans", "sur", "avec", "pour", "par", "chez", "sans", "au", "aux", "du", "des", "sous", "contre", "entre", "vers"]);
const aus = (s, l) => l === 'de'
  ? s.replace(/\betw\b\.?/g, 'etwas').replace(/\bjdm\b\.?/g, 'jemandem').replace(/\bjdn\b\.?/g, 'jemanden').replace(/\bjds\b\.?/g, 'jemandes').replace(/\bjmd?m\b\.?/g, 'jemandem').replace(/\bjmd?n\b\.?/g, 'jemanden')
  : s.replace(/\b(qqch|qch|qc)\b\.?/g, 'quelque chose').replace(/\b(qqn|qn)\b\.?/g, "quelqu'un");
const form = (s, l) => aus(glatt(aus(String(s || '').toLowerCase(), l)), l);
const teile = s => s.replace(/'/g, "' ").split(' ').filter(Boolean);
const klammern = s => { const o = s.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim(); return [o, s.replace(/[()]/g, '')].filter(Boolean); };
const kandFr = v => { const h = [v.fr, v.voll].filter(Boolean); const f = h.flatMap(x => { const k = klammern(x); return k.flatMap(y => /[,/]/.test(y) ? [y, y.split(/\s*[,/]\s*/)[0]] : [y]); }); return {haupt: f, alt: arr(v.altFr).filter(Boolean)}; };
const kandDe = v => { const t = s => klammern(String(s || '')).flatMap(x => [x, ...x.split(/\s*[;,/]\s*/)]).filter(Boolean); return {haupt: t(v.de), alt: arr(v.alt).flatMap(t)}; };
const TEXT = {richtig: '', alternativ: 'Auch diese Antwort ist richtig.', akzent_fehlt: 'Es fehlt ein Akzent.', akzent_falsch: 'Ein Akzent stimmt nicht.', artikel_fehlt: 'Der Artikel fehlt.', artikel_falsch: 'Der Artikel stimmt nicht. Achte auf das Geschlecht.', praeposition: 'Die Präposition stimmt nicht.', unvollstaendig: 'Der Ausdruck ist noch nicht vollständig.', tippfehler: 'Kleiner Schreibfehler.', falsch: ''};
const RANG = ['richtig', 'alternativ', 'akzent_fehlt', 'akzent_falsch', 'artikel_fehlt', 'artikel_falsch', 'praeposition', 'tippfehler', 'unvollstaendig', 'falsch'];
const eins = (e, c, l) => {
  if (!c) return 'falsch'; if (e === c) return 'richtig';
  const akz = (a, b) => { if (ohneAkz(a) !== ohneAkz(b)) return ''; const x = [...a], y = [...b]; if (x.length !== y.length) return 'akzent_fehlt'; return x.every((z, i) => z === y[i] || z === ohneAkz(y[i])) ? 'akzent_fehlt' : 'akzent_falsch'; };
  if (l === 'de') { const um = s => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'); const a = um(e).replace(ART_DE, ''), b = um(c).replace(ART_DE, ''); if (a === b) return 'richtig'; if (tippOk(a, b)) return 'tippfehler'; }
  else {
    const a1 = akz(e, c); if (a1) return a1.startsWith('akzent') && ohneAkz(e) === e && e.replace(/œ/g, 'oe') === c.replace(/œ/g, 'oe') ? 'richtig' : a1;
    const ae = (e.match(ART_FR) || [''])[0], ac = (c.match(ART_FR) || [''])[0]; const re = e.slice(ae.length), rc = c.slice(ac.length);
    if (l === 'fr' && re && ohneAkz(re) === ohneAkz(rc) && ac) return ae ? 'artikel_falsch' : 'artikel_fehlt';
    if (l === 'fr' && re && ohneAkz(re) === ohneAkz(rc)) return 'artikel_falsch';
    const x = teile(e), y = teile(c); const oA = t => ohneAkz(t);
    if (x.length === y.length) { const d = x.map((t, i) => oA(t) === oA(y[i]) ? -1 : i).filter(i => i >= 0); if (d.length === 1 && PRAEP.has(x[d[0]]) && PRAEP.has(y[d[0]])) return 'praeposition'; }
    const oP = t => t.filter(z => !PRAEP.has(z)).map(oA).join(' '); if (y.length > 2 && oP(x) === oP(y) && oP(y)) return 'praeposition';
    if (tippOk(ohneAkz(e), ohneAkz(c))) return 'tippfehler';
  }
  const x = teile(e), y = teile(c); if (y.length >= 3 && x.length < y.length && x.length >= Math.ceil(y.length / 2) && x.every(t => y.map(ohneAkz).includes(ohneAkz(t)))) return 'unvollstaendig';
  return 'falsch';
};
/* modus: lern | training | test; streng: {akzent, artikel} nur für den Testmodus */
LA.pruefe = (eingabe, kand, l, modus = 'lern', streng = {}) => {
  const e = form(eingabe, l); let best = 'falsch', soll = kand.haupt[0] || '';
  if (e) { const t = (c, alt) => { let a = eins(e, form(c, l), l); if (alt && a === 'richtig') a = 'alternativ'; if (RANG.indexOf(a) < RANG.indexOf(best)) { best = a; soll = a === 'richtig' || !alt ? kand.haupt[0] : c; } }; kand.haupt.forEach(c => t(c, false)); kand.alt.forEach(c => t(c, true)); }
  let ok = best === 'richtig' || best === 'alternativ' ? 'ja' : best === 'falsch' ? 'nein' : 'fast';
  if (modus === 'test' && ok === 'fast') ok = (best.startsWith('akzent') && streng.akzent === false) || (best.startsWith('artikel') && streng.artikel === false) ? 'fast' : 'nein';
  if (modus !== 'lern' && best === 'unvollstaendig') ok = 'nein';
  return {art: best, ok, text: TEXT[best], soll};
};

/* ---------- Wiederholen mit wachsenden Abständen ---------- */
const MIN = 60000, TAG = 86400000; const PAUSE = [0, 10 * MIN, TAG, 3 * TAG, 7 * TAG, 16 * TAG, 40 * TAG];
const stand = (ctx, id) => { const v = ctx.s.v = ctx.s.v || {}; return v[id] || null; };
const merke = (ctx, v, ri, ok, art) => {
  const a = ctx.s.v = ctx.s.v || {}; const x = a[v.id] = a[v.id] || {r: 0, f: 0, st: {}, n: {}, e: {}}; const j = Date.now(); const s = x.st[ri] || 0;
  if (ok === 'ja') { x.r++; if (!s || j >= (x.n[ri] || 0)) x.st[ri] = Math.min(6, s + 1); x.n[ri] = Math.max(x.n[ri] || 0, j + PAUSE[x.st[ri]]); x.p = Math.max(0, (x.p || 0) - 1); }
  else if (ok === 'fast') { x.r += .5; x.f += .5; x.st[ri] = Math.max(1, s - 1); x.n[ri] = j + 5 * MIN; x.p = Math.min(3, (x.p || 0) + 1); }
  else { x.f++; x.st[ri] = Math.max(0, s - 2); x.n[ri] = j; x.p = Math.min(4, (x.p || 0) + 2); }
  if (ok !== 'ja' && art) x.e[art] = (x.e[art] || 0) + 1; x.t = j;
  const t = ctx.s.tage = ctx.s.tage || {}; const k = LA.u.tagIso(); t[k] = t[k] || [0, 0]; t[k][ok === 'nein' ? 1 : 0]++; ctx.sichern();
  if (ctx.o.gemerkt) ctx.o.gemerkt(v, ok, art);
};
const stufe = x => { if (!x || !x.t) return 0; const w = Object.values(x.st); const m = w.length ? w.reduce((a, b) => a + b, 0) / w.length : 0; return m >= 2.5 ? 3 : m >= 1.5 ? 2 : 1; }; // 0 neu, 1 in Arbeit, 2 fast sicher, 3 sicher
const problem = (ctx, v) => { const x = stand(ctx, v.id); return !!x && (x.p || 0) >= 2; };
const waehle = (ctx, alle, n, {neu = 5} = {}) => {
  const j = Date.now(); const mit = alle.map(v => ({v, x: stand(ctx, v.id)}));
  const alt = mit.filter(m => m.x && m.x.t); const faellig = m => Math.min(...['fd', 'df'].map(r => m.x.n[r]).filter(z => z !== undefined), Infinity) <= j;
  const gew = m => (m.x.p || 0) * 10 - stufe(m.x) * 4 + (j - m.x.t) / TAG;
  const a = alt.filter(faellig).sort((p, q) => gew(q) - gew(p)); const b = mit.filter(m => !m.x || !m.x.t).slice(0, neu); const c = alt.filter(m => !faellig(m)).sort((p, q) => gew(q) - gew(p));
  const out = [...a.slice(0, Math.max(n - b.length, 0)), ...b]; for (const m of [...a, ...c, ...mit]) { if (out.length >= n) break; if (!out.includes(m)) out.push(m); }
  return misch(out.slice(0, n).map(m => m.v));
};
LA.vokabelStand = {stufe, problem, waehle, merke};

const SPR = {fr: 'Französisch', en: 'Englisch', es: 'Spanisch', it: 'Italienisch', la: 'Latein', de: 'Begriff'};
const ZEICHEN = {fr: ['é', 'è', 'ê', 'ë', 'à', 'â', 'ç', 'î', 'ï', 'ô', 'ù', 'û', 'œ', '’'], es: ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'], it: ['à', 'è', 'é', 'ì', 'ò', 'ù'], de: ['ä', 'ö', 'ü', 'ß']};
const kern = fr => String(fr || '').replace(/[’‘]/g, "'").replace(/^(les |le |la |l'|une |un |des )/i, '').trim();
const artikelVon = v => { const m = String(v.fr || '').replace(/[’‘]/g, "'").match(/^(les|le|la|l'|une|un|des)(?=[\s\w'À-ÿ])/i); return m ? m[1].toLowerCase() : ''; };
const geschlecht = v => v.genus === 'm' || v.genus === 'f' ? v.genus : ({le: 'm', un: 'm', la: 'f', une: 'f'})[artikelVon(v)] || '';
const mitAkz = s => /[éèêëàâäçîïôöùûüœñáíóúì]/i.test(s || '');
const imSatz = v => { const s = String(v.satzFr || ''); if (!s) return null; for (const w of [v.imSatz, v.fr, kern(v.fr)].filter(Boolean)) { const i = s.replace(/[’‘]/g, "'").toLowerCase().indexOf(String(w).replace(/[’‘]/g, "'").toLowerCase()); if (i >= 0) return [s.slice(0, i), s.slice(i, i + w.length), s.slice(i + w.length)]; } return null; };
const satzTeile = s => String(s || '').trim().split(/\s+/).filter(Boolean);
const praepVon = v => { const p = String(v.praep || '').toLowerCase().trim(); if (['à', 'de'].includes(p)) return p; const t = teile(form(v.fr, 'fr')); if (t.length < 2 || ART_FR.test(form(v.fr, 'fr'))) return ''; const x = t.slice(1).find(z => z === 'à' || z === 'de' || z === "d'"); return x === "d'" ? 'de' : x || ''; };

/* Alle Spiele: [Name, Icon, Farbton, Kurztext, Bedingung(Vokabeln, Sprache)] */
const SPIELE = LA.VOKABELSPIELE = {
  karten: ['Flashcards', 'karte', 1, 'Karten umdrehen und selbst einschätzen', () => true],
  schreiben: ['Write it', 'stift', 2, 'Gesuchte Vokabel schreiben', () => true],
  wechsel: ['Switch it', 'tausch', 3, 'Die Richtung wechselt', (v, l) => l !== 'de'],
  hand: ['Handwriting Studio', 'hand', 4, 'Mit Finger oder Stift schreiben', () => true],
  memory: ['Memory', 'raster', 2, 'Paare finden', v => v.length >= 4],
  match: ['Word Match', 'link', 3, 'Paare verbinden', v => v.length >= 4],
  puzzle: ['Word Puzzle', 'puzzle', 4, 'Buchstaben ordnen', v => v.filter(x => kern(x.fr).replace(/[^\p{L}]/gu, '').length >= 4).length >= 3],
  satz: ['Sentence Builder', 'satz', 1, 'Sätze zusammensetzen', v => v.filter(x => satzTeile(x.satzFr).length >= 3).length >= 2],
  luecke: ['Fill the Gap', 'luecke', 2, 'Vokabel im Satz ergänzen', v => v.filter(imSatz).length >= 2],
  artikel: ['Article Challenge', 'artikel', 3, 'Den richtigen Artikel wählen', (v, l) => l === 'fr' && v.filter(artikelVon).length >= 3],
  akzent: ['Accent Detective', 'akzent', 4, 'Akzente richtig setzen', (v, l) => ['fr', 'es', 'it'].includes(l) && v.filter(x => mitAkz(x.fr)).length >= 3],
  verb: ['Grammar Connections', 'link', 1, 'à oder de? Anschlüsse üben', (v, l) => l === 'fr' && v.filter(praepVon).length >= 2],
  hoeren: ['Listen and Write', 'ohr', 2, 'Hören und schreiben', (v, l) => l !== 'de' && l !== 'la'],
  detektiv: ['Vocabulary Detective', 'lupe', 3, 'Fehler in der Schreibweise finden', (v, l) => l !== 'de' && v.length >= 3],
  speed: ['Speed Challenge', 'blitz', 4, '60 Sekunden gegen die Uhr', v => v.length >= 4],
  abenteuer: ['Vocabulary Adventure', 'flagge', 1, 'Etappe für Etappe freischalten', v => v.length >= 6],
  boss: ['Boss Battle', 'krone', 2, 'Schwierige Wörter, drei Herzen', v => v.length >= 6],
  fehler: ['Mistake Trainer', 'werkzeug', 3, 'Deine Problemwörter', () => true],
  probetest: ['Probetest', 'ziel', 1, 'Gemischte Aufgaben mit Punkten am Ende', v => v.length >= 6]
};

const {bild, birne, konfetti} = LA;
/* Bereiche der Startseite: [Überschrift, Farbe, Spiele] */
const BEREICHE = [['Kennenlernen', 'b1', ['karten', 'match', 'memory', 'wechsel']], ['Schreiben und Hören', 'b2', ['schreiben', 'hand', 'puzzle', 'hoeren']], ['Sätze und Grammatik', 'b3', ['satz', 'luecke', 'artikel', 'akzent', 'verb', 'detektiv']], ['Herausforderung', 'b4', ['speed', 'abenteuer', 'boss', 'fehler']]];

LA.arten.vocab = ctx => {

  const I = ctx.p.inhalt; const E = ctx.p.einst || {}; const V = arr(I.vokabeln).filter(v => v.fr && v.de); const l = I.sprache || 'fr'; const fremd = l !== 'de';
  const modus = E.modus || 'training'; const streng = E.streng || {}; const heim = () => start();
  const LF = fremd ? ctx.o.nameA || SPR[l] || 'Fremdsprache' : 'Begriff', LD = fremd ? ctx.o.nameB || 'Deutsch' : 'Erklärung';
  const frei = Object.keys(SPIELE).filter(k => (!arr(E.spiele).length || E.spiele.includes(k)) && SPIELE[k][4](V, l));
  const loesung = v => `<div class="lsg"><b lang="${l}"><span translate="no">${esc(v.fr)}</span></b>${v.voll && form(v.voll, l) !== form(v.fr, l) ? ` <span class="leise">(<span translate="no">${esc(v.voll)}</span>)</span>` : ''} = <span translate="no">${esc(v.de)}</span></div>${v.satzFr ? `<div class="leise" lang="${l}"><span translate="no">${esc(v.satzFr)}</span></div>` : ''}${v.tipp ? `<div class="leise"><span translate="no">${esc(v.tipp)}</span></div>` : ''}`;
  const ton = (t, gross) => fremd && l !== 'la' && stimme(l) ? `<button class="rund ${gross ? 'riesig' : ''}" data-ton="${esc(t)}" aria-label="Vorlesen">${icon('ohr')}</button>` : '';
  if (!ctx.ton) { ctx.ton = true; ctx.root.addEventListener('click', e => { const b = e.target.closest('[data-ton]'); if (b) { e.stopPropagation(); sprich(b.dataset.ton, l); } }); }

  /* --- Tipps: der erste ist frei, ab dem zweiten zählt die Aufgabe halb --- */
  const TZ = `<div class="tp-z"><div class="tp-b" hidden>${birne('rede')}<div role="status"></div></div><button type="button" class="k tp" data-tipp>${birne()}<span>Tipp</span></button></div>`;
  const tipps = (el, hilfen) => {
    let n = 0; const z = el.querySelector('.tp-z'); const h = hilfen.filter(Boolean); if (!h.length) { z.remove(); return {n: () => 0, ende() {}}; }
    const b = z.querySelector('[data-tipp]'), box = z.querySelector('.tp-b'), t = box.querySelector('div');
    b.onclick = e => { e.stopPropagation(); const x = h[n++]; const s = typeof x === 'function' ? x() : x; box.hidden = false; t.insertAdjacentHTML('beforeend', `<p>${s}</p>`); const f = box.querySelector('.birne'); f.classList.remove('hopp'); void f.getBoundingClientRect(); f.classList.add('hopp'); if (n >= h.length) b.remove(); else b.querySelector('span').textContent = n === 1 ? 'Noch ein Tipp, zählt dann halb' : 'Noch ein Tipp'; };
    return {n: () => n, ende: () => { if (b.isConnected) b.remove(); }};
  };
  const mitT = (ok, t) => ok === 'ja' && t >= 2 ? {ok: 'fast', titel: 'Richtig, mit Tipps.'} : {ok};
  const geruest = w => { const a = [...w]; let k = 0; return a.map((c, i) => { if (!/\p{L}/u.test(c)) { k = 0; return c === ' ' ? ' ' : c; } return k++ % 2 === 0 ? c : '_'; }).join(' '); };
  const wortTipps = w => { const k = String(w || '').trim(); const n = k.split(/\s+/).length, b = [...k].filter(c => /\p{L}/u.test(c)).length; return [n > 1 ? `Es sind ${n} Wörter mit zusammen ${b} Buchstaben.` : `Das Wort hat ${b} Buchstaben.`, `Es beginnt mit <b translate="no">${esc(k.slice(0, 2))}</b>.`, b > 3 ? `So sieht es aus: <b class="ger">${esc(geruest(k))}</b>` : '']; };
  const zweiWeg = (el, richtig) => () => { misch([...el.querySelectorAll('.opt')].filter(b => b.textContent !== richtig)).slice(0, 2).forEach(b => { b.disabled = true; b.classList.add('weg'); }); return 'Zwei falsche Antworten sind weg.'; };
  const naechstesTeil = (el, soll) => () => { const ba = el.querySelector('.bahn'); const da = () => [...ba.querySelectorAll('.teil')]; let i = 0; while (i < da().length && da()[i].textContent === soll[i]) i++; while (da().length > i) da()[da().length - 1].click(); const b = [...el.querySelectorAll('.vorrat .teil:not(:disabled)')].find(x => x.textContent === soll[i]); if (b) b.click(); return `An Stelle ${i + 1} kommt <b translate="no">${esc(soll[i] || '')}</b>.`; };

  /* --- Fragetypen --- */
  const eingabe = (el, {kopf, kand, sprache, v, ri, hilfen = [], streng2, cb}) => {
    const z = sprache === 'de' && fremd ? [] : arr(ZEICHEN[sprache]);
    el.innerHTML = `${kopf}<form class="ein"><input type="text" lang="${sprache}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Deine Antwort" placeholder="Antwort schreiben">${z.length ? `<div class="zeichen">${z.map(c => `<button type="button" data-z="${c}">${c}</button>`).join('')}</div>` : ''}<div class="reihe mitte"><button type="button" class="k" data-w>Weiß ich nicht</button><button class="k pri">Prüfen</button></div></form>${TZ}`; const T = tipps(el, hilfen);
    const f = el.querySelector('form'), i = el.querySelector('input');
    f.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.z) { const a = i.selectionStart ?? i.value.length, c = i.selectionEnd ?? a; i.value = i.value.slice(0, a) + b.dataset.z + i.value.slice(c); i.focus(); i.setSelectionRange(a + b.dataset.z.length, a + b.dataset.z.length); } if (b.dataset.w !== undefined) { zu({art: 'falsch', ok: 'nein', text: ''}); } };
    const zu = r => { f.querySelectorAll('button,input').forEach(x => x.disabled = true); if (streng2 && r.ok === 'fast' && r.art.startsWith('akzent')) r.ok = 'nein'; i.classList.add(r.ok === 'ja' ? 'gut' : r.ok === 'fast' ? 'halb' : 'schlecht'); T.ende(); const m = mitT(r.ok, T.n()); merke(ctx, v, ri, m.ok, r.art); cb({...m, v, html: `${r.text ? `<p>${r.text}</p>` : ''}${loesung(v)}`}); };
    f.onsubmit = e => { e.preventDefault(); if (!i.value.trim()) { i.focus(); return; } zu(LA.pruefe(i.value, kand, sprache, modus, streng)); };
    if (!ctx.probe || matchMedia('(pointer:fine)').matches) setTimeout(() => i.focus({preventScroll: true}), 40);
  };
  const F = {
    schreib: (v, ri = 'df') => ({v, zeichne: (el, cb) => ri === 'df'
      ? eingabe(el, {kopf: `<p class="fr-t">${fremd ? `Auf ${LF}` : 'Welcher Begriff passt?'}</p><div class="gross"><span translate="no">${esc(v.de)}</span></div>`, kand: kandFr(v), sprache: l, v, ri, hilfen: wortTipps(kern(v.fr)).map((x, i) => !i && l === 'fr' && artikelVon(v) ? x + ' Denk auch an den Artikel.' : x), cb})
      : eingabe(el, {kopf: `<p class="fr-t">Auf Deutsch</p><div class="gross" lang="${l}"><span translate="no">${esc(v.fr)}</span> ${ton(v.fr)}</div>`, kand: kandDe(v), sprache: 'de', v, ri, hilfen: [v.satzFr ? `So steht es im Satz: <i lang="${l}"><span translate="no">${esc(v.satzFr)}</span></i>` : '', ...wortTipps(String(v.de).replace(ART_DE, '')).slice(1)], cb})}),
    wahl: (v, ri = 'fd', ohne = false) => ({v, zeichne: (el, cb) => {
      const zeig = x => ri === 'fd' ? x.de : x.fr; const gl = x => glatt(zeig(x)); const pool = misch(V.filter(x => x.id !== v.id && gl(x) !== gl(v))); pool.sort((a, b) => (b.wortart === v.wortart) - (a.wortart === v.wortart)); const o = []; for (const x of pool) { if (o.length >= 3) break; if (!o.some(y => gl(y) === gl(x))) o.push(x); }
      LA.wahl(el, {kopf: `<p class="fr-t">${ri === 'fd' ? (fremd ? 'Was heißt das?' : 'Was bedeutet der Begriff?') : fremd ? `Auf ${LF}` : 'Welcher Begriff passt?'}</p><div class="gross"><span translate="no">${esc(ri === 'fd' ? v.fr : v.de)}</span> ${ri === 'fd' ? ton(v.fr) : ''}</div>`, optionen: misch([v, ...o]).map(zeig), richtig: zeig(v), cb: ok => { if (T) T.ende(); merke(ctx, v, ri, ok ? 'ja' : 'nein', 'falsch'); cb({ok: ok ? 'ja' : 'nein', v, html: ok ? '' : loesung(v)}); }}); let T = null; if (!ohne && o.length >= 3) { el.insertAdjacentHTML('beforeend', TZ); T = tipps(el, [zweiWeg(el, zeig(v))]); }
    }}),
    luecke: v => ({v, zeichne: (el, cb) => { const s = imSatz(v); eingabe(el, {kopf: `<p class="fr-t">Ergänze den Satz</p><div class="gross satz" lang="${l}">${esc(s[0])}<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>${esc(s[2])}</div><p class="leise"><span translate="no">${esc(v.satzDe || v.de)}</span></p>`, kand: {haupt: [s[1]], alt: []}, sprache: l, v, ri: 'df', hilfen: wortTipps(s[1]), cb}); }}),
    satz: v => ({v, zeichne: (el, cb) => { LA.reihe(el, {kopf: `<p class="fr-t">Baue den Satz</p><div class="gross satz"><span translate="no">${esc(v.satzDe || v.de)}</span></div>`, teile: satzTeile(v.satzFr), cb: ok => { const m = mitT(ok ? 'ja' : 'nein', T.n()); T.ende(); merke(ctx, v, 'df', m.ok, 'satzbau'); cb({...m, v, html: ok ? '' : `<div class="lsg" lang="${l}"><span translate="no">${esc(v.satzFr)}</span></div>`}); }}); el.insertAdjacentHTML('beforeend', TZ); const T = tipps(el, satzTeile(v.satzFr).slice(0, -2).map(() => naechstesTeil(el, satzTeile(v.satzFr)))); }}),
    puzzle: v => ({v, zeichne: (el, cb) => { const w = kern(v.fr).split(/[,/(]/)[0].trim(); const b = [...w].filter(c => c !== ' '); LA.reihe(el, {kopf: `<p class="fr-t">Ordne die Buchstaben</p><div class="gross"><span translate="no">${esc(v.de)}</span></div>${/ /.test(w) ? `<p class="leise">${w.split(' ').length} Wörter: ${w.split(' ').map(x => x.length).join(' + ')} Zeichen</p>` : ''}`, teile: b, klasse: 'buchst', trenner: '', cb: ok => { const m = mitT(ok ? 'ja' : 'nein', T.n()); T.ende(); merke(ctx, v, 'df', m.ok, 'schreibung'); cb({...m, v, html: loesung(v)}); }}); el.insertAdjacentHTML('beforeend', TZ); const T = tipps(el, b.slice(0, -2).map(() => naechstesTeil(el, b))); }}),
    artikel: v => ({v, zeichne: (el, cb) => { const a = artikelVon(v); const un = ['un', 'une', 'des'].includes(a); const o = a === "l'" ? ['le', 'la', "l'", 'les'] : un ? ['un', 'une', 'des'] : ['le', 'la', 'les']; LA.wahl(el, {klasse: 'kurz', kopf: `<p class="fr-t">Welcher Artikel?</p><div class="gross" lang="fr"><u>&nbsp;&nbsp;&nbsp;&nbsp;</u> <span translate="no">${esc(kern(v.fr))}</span></div><p class="leise"><span translate="no">${esc(v.de)}</span></p>`, optionen: o, richtig: a, html: x => esc(x.replace("'", '’')), cb: ok => { merke(ctx, v, 'df', ok ? 'ja' : 'nein', 'artikel_falsch'); const g = geschlecht(v); cb({ok: ok ? 'ja' : 'nein', v, html: `${loesung(v)}${g ? `<p>${g === 'm' ? 'Männlich (masculin)' : 'Weiblich (féminin)'}${a === "l'" ? ', vor Vokal oder stummem h steht l’' : ''}.</p>` : ''}`}); }}); }}),
    akzent: v => ({v, zeichne: (el, cb) => eingabe(el, {kopf: `<p class="fr-t">Setze die fehlenden Akzente</p><div class="gross" lang="${l}"><span translate="no">${esc(ohneAkz(v.fr))}</span></div><p class="leise"><span translate="no">${esc(v.de)}</span></p>`, kand: {haupt: [v.fr], alt: []}, sprache: l, v, ri: 'df', streng2: true, hilfen: akzentTipps(v.fr), cb})}),
    verb: v => ({v, zeichne: (el, cb) => { const p = praepVon(v); const w = teile(form(v.voll || v.fr, 'fr')); let i = w.findIndex((x, n) => n && (x === p || (p === 'de' && x === "d'"))); const t = i > 0 ? `${w.slice(0, i).join(' ')} <u>&nbsp;&nbsp;&nbsp;&nbsp;</u> ${w.slice(i + 1).join(' ')}`.replace(/' /g, '’') : esc(kern(v.fr)) + ' …'; LA.wahl(el, {klasse: 'kurz', kopf: `<p class="fr-t">Mit à oder mit de?</p><div class="gross" lang="fr">${i > 0 ? t.replace(/[^<>&;/\p{L}\p{M}\s’\-…]/gu, '') : t}</div><p class="leise"><span translate="no">${esc(v.de)}</span></p>`, optionen: ['à', 'de'], richtig: p, cb: ok => { merke(ctx, v, 'df', ok ? 'ja' : 'nein', 'praeposition'); cb({ok: ok ? 'ja' : 'nein', v, html: loesung(v)}); }}); }}),
    hoeren: (v, satz) => ({v, zeichne: (el, cb) => { const t = satz ? v.satzFr : v.fr.split(/[,/(]/)[0].trim(); eingabe(el, {kopf: `<p class="fr-t">Hör zu und schreibe</p><div class="gross">${ton(t, true)}</div>`, kand: {haupt: [t], alt: satz ? [] : [v.fr]}, sprache: l, v, ri: 'df', hilfen: [(satz ? v.satzDe : v.de) ? `Es bedeutet: <span translate="no">${esc(satz ? v.satzDe : v.de)}</span>` : '', ...wortTipps(satz ? t : kern(t)).slice(1)], cb}); setTimeout(() => sprich(t, l), 250); }}),
    detektiv: v => ({v, zeichne: (el, cb) => LA.wahl(el, {klasse: 'eins', kopf: `<p class="fr-t">Nur eine Schreibweise stimmt</p><div class="gross"><span translate="no">${esc(v.de)}</span></div>`, optionen: misch([v.fr, ...falsche(v)]), richtig: v.fr, cb: ok => { merke(ctx, v, 'df', ok ? 'ja' : 'nein', 'schreibung'); cb({ok: ok ? 'ja' : 'nein', v, html: ok ? '' : loesung(v)}); }})})
  };
  const falsche = v => {
    const w = v.fr; const s = new Set(); const a = artikelVon(v); const add = x => { if (x && glatt(x) !== glatt(w)) s.add(x); };
    if (l === 'fr' && a) add(w.replace(/^(les|le|la|une|un)(?= )/i, x => ({le: 'la', la: 'le', un: 'une', une: 'un', les: 'le'})[x.toLowerCase()] || x));
    if (mitAkz(w)) { add(ohneAkz(w)); add(w.replace(/[éèêàâ]/, c => ({é: 'è', è: 'é', ê: 'é', à: 'á', â: 'à'})[c])); } else add(w.replace(/e(?=[^e]*$)/, 'é'));
    const p = praepVon(v); if (l === 'fr' && p) add(p === 'de' ? w.replace(/ (de |d['’])/, ' à ') : w.replace(/ à /, ' de '));
    const d = w.match(/([b-df-hj-np-tv-z])\1/i); if (d) add(w.replace(d[0], d[1])); const k = kern(w); for (let i = 1; i < k.length - 2 && s.size < 3; i++) if (k[i] !== k[i + 1] && /\p{L}/u.test(k[i]) && /\p{L}/u.test(k[i + 1])) add(w.replace(k, k.slice(0, i) + k[i + 1] + k[i] + k.slice(i + 2)));
    return misch([...s]).slice(0, 3);
  };
  const akzentTipps = w => { const st = [...kern(w)].map((c, i) => mitAkz(c) ? i + 1 : 0).filter(Boolean); return [`${st.length === 1 ? 'Es fehlt ein Akzent' : `Es fehlen ${st.length} Akzente`}.`, st.length ? `${st.length === 1 ? 'Er gehört' : 'Der erste gehört'} auf das <b translate="no">${esc(ohneAkz([...kern(w)][st[0] - 1]))}</b> an ${st[0]}. Stelle${artikelVon({fr: w}) ? ' nach dem Artikel' : ''}.` : '']; };
  const leichter = v => { const x = stand(ctx, v.id); if (!fremd) return 'df'; if (!x) return 'fd'; return (x.st.df || 0) <= (x.st.fd || 0) ? 'df' : 'fd'; };
  /* Passende Frage je nach Lernstand: neu → auswählen, später → schreiben und anwenden */
  const passend = v => { const s = stufe(stand(ctx, v.id)); const m = []; if (s === 0) return V.length >= 4 ? F.wahl(v, 'fd') : F.schreib(v, 'df'); if (s === 1) m.push(F.wahl(v, 'df'), F.schreib(v, 'df')); if (kern(v.fr).length >= 4 && kern(v.fr).length <= 12 && s === 1) m.push(F.puzzle(v)); if (s >= 2) m.push(F.schreib(v, leichter(v)), F.schreib(v, 'df')); if (s >= 1 && imSatz(v)) m.push(F.luecke(v)); if (s >= 1 && l === 'fr' && artikelVon(v)) m.push(F.artikel(v)); if (s >= 1 && l === 'fr' && praepVon(v)) m.push(F.verb(v)); return zufall(m); };

  const punkte = erg => { const e = erg.filter(x => x.ok); return {n: e.length, ja: e.filter(x => x.ok === 'ja').length, fast: e.filter(x => x.ok === 'fast').length}; };
  const ergebnis = (titel, {erg, dauer}, nochmal, extra = '') => {
    const p = punkte(erg); const q = p.n ? (p.ja + p.fast * .5) / p.n : 0; const f = [...new Map(erg.filter(x => x.ok !== 'ja' && x.v).map(x => [x.v.id, x.v])).values()];
    ctx.s.verlauf = [{t: Date.now(), s: titel, n: p.n, ja: p.ja, d: Math.round(dauer || 0)}, ...arr(ctx.s.verlauf)].slice(0, 30); ctx.sichern();
    ctx.schirm(`<div class="erg"><div class="erg-k">${birne(q >= .7 ? 'froh' : 'rede')}${LA.ring(q)}<div><h2>${q >= .9 ? 'Sehr stark' : q >= .7 ? 'Gut gemacht' : q >= .4 ? 'Dranbleiben lohnt sich' : 'Das kommt noch'}</h2><p>${p.ja} von ${p.n} richtig${p.fast ? `, ${p.fast} fast richtig` : ''}${dauer ? `, ${mmss(dauer)} Minuten` : ''}</p>${extra}</div></div>${f.length ? `<h3>Schau dir diese noch einmal an</h3><div class="vliste">${f.slice(0, 12).map(v => `<div>${ton(v.fr)}<span><b lang="${l}"><span translate="no">${esc(v.fr)}</span></b><small><span translate="no">${esc(v.de)}</span></small></span></div>`).join('')}</div>` : ''}<div class="reihe"><button class="k pri" id="e-n">Noch einmal</button><button class="k" id="e-h">Zur Übersicht</button>${f.length >= 2 ? '<button class="k" id="e-f">Diese Wörter üben</button>' : ''}</div></div>`, {titel, zurueck: heim});
    if (q >= .8) konfetti(ctx.root);
    ctx.q('#e-n').onclick = nochmal; ctx.q('#e-h').onclick = heim; const ef = ctx.q('#e-f'); if (ef) ef.onclick = () => runde('Diese Wörter üben', f.map(v => F.schreib(v, fremd ? 'df' : 'df')), () => spiel('fehler'));
  };
  const runde = (titel, fragen, nochmal, o = {}) => { if (!fragen.length) { ctx.meldung('Dafür gibt es in diesem Set noch nicht genug Wörter.'); return; } LA.runde(ctx, Object.assign({titel, fragen, zurueck: heim, ende: r => ergebnis(titel, r, nochmal)}, o)); };

  /* --- Spiele mit eigener Oberfläche --- */
  const karten = () => {
    const q = waehle(ctx, V, Math.min(15, V.length), {neu: 8}); const erg = []; let i = 0; const t0 = Date.now();
    const zeige = () => {
      if (i >= q.length) { ergebnis('Flashcards', {erg, dauer: (Date.now() - t0) / 1000}, karten); return; }
      const v = q[i]; const vorn = !fremd || i % 2 === 0;
      ctx.schirm(`<div class="lauf"><i style="width:${100 * i / q.length}%"></i></div><div class="lauf-t"><span>${i + 1} von ${q.length}</span><span>Tippe auf die Karte</span></div><button class="lkarte" aria-label="Karte umdrehen"><span class="lk-i"><span class="vo"><small>${vorn ? LF : LD}</small><b><span translate="no">${esc(vorn ? v.fr : v.de)}</span></b></span><span class="hi"><small>${vorn ? LD : LF}</small><b><span translate="no">${esc(vorn ? v.de : v.fr)}</span></b>${v.satzFr ? `<em lang="${l}"><span translate="no">${esc(v.satzFr)}</span></em>${v.satzDe ? `<em class="leise"><span translate="no">${esc(v.satzDe)}</span></em>` : ''}` : ''}${v.voll && v.voll !== v.fr ? `<em class="leise"><span translate="no">${esc(v.voll)}</span></em>` : ''}</span></span></button><div class="reihe mitte">${ton(v.fr)}</div><div class="reihe mitte drei" id="sk" hidden><button class="k rot" data-s="nein">Noch nicht</button><button class="k gelb" data-s="fast">Teilweise</button><button class="k gruen" data-s="ja">Sicher</button></div>`, {titel: 'Flashcards', zurueck: heim}); ctx.lernzeit();
      const k = ctx.q('.lkarte'); k.onclick = () => { k.classList.toggle('um'); ctx.q('#sk').hidden = false; };
      ctx.qa('[data-s]').forEach(b => b.onclick = () => { merke(ctx, v, vorn ? 'fd' : 'df', b.dataset.s, 'selbst'); erg.push({ok: b.dataset.s, v}); i++; zeige(); });
    }; zeige();
  };
  const hand = () => {
    const q = waehle(ctx, V, Math.min(8, V.length)); const erg = []; let i = 0; const t0 = Date.now();
    const zeige = () => {
      if (i >= q.length) { ergebnis('Handwriting Studio', {erg, dauer: (Date.now() - t0) / 1000}, hand); return; }
      const v = q[i]; const main = ctx.schirm(`<div class="lauf"><i style="width:${100 * i / q.length}%"></i></div><p class="fr-t">Schreibe ${fremd ? 'auf ' + LF : 'den Begriff'}</p><div class="gross"><span translate="no">${esc(v.de)}</span> ${ton(v.fr)}</div><div id="fl"></div><div class="reihe mitte" id="hw-a"><button class="k pri" id="hw-v">Mit der Lösung vergleichen</button></div>`, {titel: 'Handwriting Studio', zurueck: heim}); ctx.lernzeit();
      const fl = LA.flaeche(main.querySelector('#fl'), {linien: true, hoch: Math.min(300, Math.max(210, innerHeight * .34)), muster: v.fr}); ctx.spaeter(fl.ende);
      ctx.q('#hw-v').onclick = () => { fl.muster(true); ctx.q('#hw-a').innerHTML = `<div class="rueck fast"><div><b lang="${l}"><span translate="no">${esc(v.fr)}</span></b><p>Vergleiche Buchstabe für Buchstabe${fremd && mitAkz(v.fr) ? ', auch die Akzente' : ''}. Wie gut hat es geklappt?</p></div></div><button class="k rot" data-s="nein">Noch nicht</button><button class="k gelb" data-s="fast">Kleine Fehler</button><button class="k gruen" data-s="ja">Alles richtig</button>`; ctx.qa('#hw-a [data-s]').forEach(b => b.onclick = () => { const s = b.dataset.s; merke(ctx, v, 'df', s, 'selbst'); erg.push({ok: s, v}); if (s === 'nein' && !v._w) { v._w = 1; q.push(v); } i++; zeige(); }); };
    }; V.forEach(v => delete v._w); zeige();
  };
  const memory = n => {
    if (!n) { ctx.schirm(`<h2>Wie viele Paare?</h2><div class="kacheln">${[4, 6, 8, 10].filter(x => x <= V.length).map(x => `<button class="kachel" data-n="${x}"><b>${x} Paare</b><small>${(ctx.s.best || {})['m' + x] ? `Bestleistung: ${ctx.s.best['m' + x]} Züge` : 'Noch nicht gespielt'}</small></button>`).join('')}</div>`, {titel: 'Memory', zurueck: heim}); ctx.qa('[data-n]').forEach(b => b.onclick = () => memory(+b.dataset.n)); return; }
    const q = waehle(ctx, V, n); const k = misch(q.flatMap(v => [{v, t: v.fr, s: 1}, {v, t: v.de, s: 0}])); let auf = [], zug = 0, da = 0, sperre = false;
    ctx.schirm(`<div class="lauf-t"><span id="mz">0 Züge</span><span id="mp">0 von ${n} Paaren</span></div><div class="memo" style="--n:${n <= 4 ? 4 : n <= 6 ? 4 : n <= 8 ? 4 : 5}">${k.map((c, i) => `<button class="mk" data-i="${i}" aria-label="Verdeckte Karte ${i + 1}"><span><i></i><b class="${c.s ? 'f' : ''}">${esc(c.t)}</b></span></button>`).join('')}</div>`, {titel: 'Memory', zurueck: heim, breit: true}); ctx.lernzeit();
    ctx.qa('.mk').forEach(b => b.onclick = () => { const c = k[+b.dataset.i]; if (sperre || b.classList.contains('um')) return; b.classList.add('um'); b.setAttribute('aria-label', c.t); auf.push([b, c]); if (auf.length < 2) return; zug++; ctx.q('#mz').textContent = `${zug} ${zug === 1 ? 'Zug' : 'Züge'}`; const [[x, p], [y, r]] = auf; auf = []; if (p.v === r.v) { x.classList.add('gut'); y.classList.add('gut'); da++; merke(ctx, p.v, 'fd', 'ja'); ctx.q('#mp').textContent = `${da} von ${n} Paaren`; if (da === n) { const best = ctx.s.best = ctx.s.best || {}; const neu = !best['m' + n] || zug < best['m' + n]; if (neu) best['m' + n] = zug; ctx.sichern(); setTimeout(() => b.isConnected && ctx.frage('Alle Paare gefunden', `<p>${zug} Züge für ${n} Paare. ${neu ? 'Das ist deine Bestleistung.' : `Deine Bestleistung: ${best['m' + n]} Züge.`}</p>`, [{t: 'Noch einmal', pri: true, fn: () => memory(n)}, {t: 'Zur Übersicht', fn: heim}]), 500); } } else { sperre = true; setTimeout(() => { [x, y].forEach(z => { z.classList.remove('um'); z.setAttribute('aria-label', 'Verdeckte Karte'); }); sperre = false; }, 1000); } });
  };
  const match = () => { const q = waehle(ctx, V, Math.min(15, V.length)); const bl = []; while (q.length) { const t = []; for (let i = 0; i < q.length && t.length < 5;) { if (t.some(x => glatt(x.de) === glatt(q[i].de) || glatt(x.fr) === glatt(q[i].fr))) i++; else t.push(q.splice(i, 1)[0]); } if (t.length < 3 && bl.length) break; bl.push(t); }
    const alle = []; LA.runde(ctx, {titel: 'Word Match', wiederholen: false, zurueck: heim, fragen: bl.map(t => ({zeichne: (el, cb) => LA.paare(el, {kopf: '<p class="fr-t">Tippe zusammengehörige Paare an</p>', paare: t.map(v => [v.fr, v.de]), cb: (f, li) => { t.forEach((v, i) => { const ok = li.includes(i) ? 'nein' : 'ja'; merke(ctx, v, 'fd', ok, 'falsch'); alle.push({ok, v}); }); cb({ok: f ? f > 2 ? 'nein' : 'fast' : 'ja', html: f ? `<p>${f} ${f === 1 ? 'Fehlversuch' : 'Fehlversuche'}</p>` : ''}); }})})), ende: r => ergebnis('Word Match', {erg: alle, dauer: r.dauer}, match)}); };
  const speed = () => { const mk = () => waehle(ctx, V, Math.min(20, V.length)).map(v => F.wahl(v, zufall(['fd', 'df']), true)); LA.runde(ctx, {titel: 'Speed Challenge', fragen: mk(), naechste: mk, sek: 60, schnell: true, wiederholen: false, zurueck: heim, ende: r => { const n = punkte(r.erg).ja; const b = ctx.s.best = ctx.s.best || {}; const neu = n > (b.speed || 0); if (neu) b.speed = n; ergebnis('Speed Challenge', r, speed, `<p><b>${neu ? 'Neue Bestleistung: ' + n : `Deine Bestleistung: ${b.speed}`}</b></p>`); }}); };
  const abenteuer = () => {
    const gr = 6; const et = []; for (let i = 0; i < V.length; i += gr) et.push(V.slice(i, i + gr)); if (et.length > 1 && et[et.length - 1].length < 4) { const r = et.pop(); et[et.length - 1].push(...r); } const A = ctx.s.abent = ctx.s.abent || {}; const offen = i => i === 0 || (A[i - 1] || 0) >= 1;
    ctx.schirm(`<h2>Deine Lernreise</h2><p class="leise">Schaffst du 70 Prozent, öffnet sich die nächste Etappe.</p><ol class="pfad">${et.map((t, i) => `<li class="${offen(i) ? 'auf' : 'zu'} ${A[i] ? 'ok' : ''}"><button data-e="${i}" ${offen(i) ? '' : 'disabled'}>${icon(A[i] ? 'haken' : offen(i) ? 'flagge' : 'schloss')}</button><span><b>Etappe ${i + 1}</b><small>${t.length} Wörter${A[i] ? ', ' + '★'.repeat(A[i]) + '☆'.repeat(3 - A[i]) : ''}</small></span></li>`).join('')}<li class="${offen(et.length) ? 'auf' : 'zu'}"><button data-b ${offen(et.length) ? '' : 'disabled'}>${icon('krone')}</button><span><b>Boss Battle</b><small>Das Finale mit allen Wörtern</small></span></li></ol>`, {titel: 'Vocabulary Adventure', zurueck: heim});
    ctx.qa('[data-e]').forEach(b => b.onclick = () => { const i = +b.dataset.e, t = et[i]; LA.runde(ctx, {titel: `Etappe ${i + 1}`, zurueck: abenteuer, fragen: [...misch(t).map(v => F.wahl(v, 'fd')), ...misch(t).map(v => zufall([F.schreib(v, 'df'), imSatz(v) ? F.luecke(v) : F.schreib(v, 'df')]))], wiederholen: false, ende: r => { const p = punkte(r.erg); const q = (p.ja + p.fast * .5) / Math.max(1, p.n); const s = q >= .95 ? 3 : q >= .85 ? 2 : q >= .7 ? 1 : 0; A[i] = Math.max(A[i] || 0, s); ergebnis(`Etappe ${i + 1}`, r, abenteuer, `<p>${s ? `Etappe geschafft: ${'★'.repeat(s)}` : 'Für die nächste Etappe brauchst du 70 Prozent.'}</p>`); }}); }); ctx.q('[data-b]').onclick = boss;
  };
  /* Boss Battle: Monster gegen Glühbirne. Jede richtige Antwort trifft, falsche Wörter kommen noch einmal.
     Drei Herzen = drei Fehler, beim dritten ist Schluss. */
  const MONSTER = '<svg class="mon" viewBox="0 0 160 150" aria-hidden="true"><g class="mon-k"><g class="mon-arm l"><path d="M28 92Q6 84 10 60" /></g><g class="mon-arm r"><path d="M132 92Q154 84 150 60" /></g><path class="mon-horn" d="M46 36l-10-22 22 13zM114 36l10-22-22 13z"/><path class="mon-leib" d="M20 140V64c0-24 26-34 60-34s60 10 60 34v76l-15-11-15 11-15-11-15 11-15-11-15 11-15-11z"/><path class="mon-bauch" d="M52 104c0-10 12-16 28-16s28 6 28 16v22H52z"/><g class="mon-augen"><circle cx="58" cy="62" r="14" fill="#fff"/><circle cx="102" cy="62" r="14" fill="#fff"/><circle class="mon-pu" cx="61" cy="65" r="6"/><circle class="mon-pu" cx="99" cy="65" r="6"/></g><g class="mon-x"><path d="M50 54l16 16M66 54L50 70M94 54l16 16M110 54L94 70"/></g><path class="mon-brauen" d="M40 44l26 8M120 44l-26 8"/><g class="mon-mund m-boese"><path d="M52 90h56l-6 13H58z" fill="#111a35"/><path d="M60 90l5 8 5-8zM77 90l5 8 5-8zM94 90l5 8 5-8z" fill="#fff"/></g><g class="mon-mund m-lacht"><path d="M50 86h60c0 18-13 28-30 28S50 104 50 86z" fill="#111a35"/><path d="M66 106c4-6 24-6 28 0-8 6-20 6-28 0z" fill="#ff6b8a"/><path d="M58 86l4 7 4-7zM94 86l4 7 4-7z" fill="#fff"/></g><g class="mon-mund m-au"><ellipse cx="80" cy="96" rx="10" ry="12" fill="#111a35"/></g><g class="mon-mund m-traurig"><path d="M56 104q24-18 48 0" fill="none" stroke="#111a35" stroke-width="6" stroke-linecap="round"/></g><path class="mon-schweiss" d="M128 40c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z"/></g></svg>';
  const SAGT = {
    start: ['Diese Wörter schaffst du nie!', 'Na, traust du dich?', 'Komm nur her!'],
    treffer: ['Autsch!', 'Uff!', 'Das saß!', 'Hey, nicht so fest!'],
    knapp: ['Knapp erwischt!', 'Gerade so …'],
    nervoes: ['Oh nein, oh nein …', 'Das läuft nicht gut für mich …', 'Hilfe!'],
    lacht: ['Ha! Daneben!', 'Hihi, knapp vorbei!', 'Das war nix!'],
    du_gut: ['Treffer!', 'Weiter so!', 'Ja!'],
    du_falsch: ['Nicht schlimm.', 'Weiter geht’s!', 'Gleich klappt es.'],
    du_mut: ['Ein Herz noch. Du schaffst das!']
  };
  const boss = () => { const n = Math.min(12, Math.max(8, V.length)); const schwer = V.slice().sort((a, b) => { const g = v => { const x = stand(ctx, v.id); return x ? (x.p || 0) * 10 + x.f * 3 - stufe(x) * 3 : 2; }; return g(b) - g(a); }).slice(0, n); const fr = misch(schwer).map(v => zufall([F.schreib(v, 'df'), V.length >= 4 ? F.wahl(v, 'df') : F.schreib(v, 'df'), imSatz(v) ? F.luecke(v) : F.schreib(v, 'df')]));
    const fehler = e => e.filter(x => x.ok === 'nein').length; const leben = e => Math.max(0, 3 - fehler(e)); const kraft = e => Math.max(0, n - e.filter(x => x.ok !== 'nein').length);
    const herzen = (e, r) => { const l = leben(e); return [0, 1, 2].map(i => `<i class="hz${i < l ? '' : ' weg'}${r && r.ok === 'nein' && i === l ? ' bricht' : ''}">♥</i>`).join(''); };
    const arena = (e, r) => {
      const k = kraft(e), l = leben(e); let z = 'ruhig', m = zufall(SAGT.start), d = '';
      if (r) { if (r.ok === 'nein') { z = 'lacht'; m = zufall(SAGT.lacht); d = l === 1 ? SAGT.du_mut[0] : zufall(SAGT.du_falsch); } else { z = 'treffer'; m = k / n <= .34 ? zufall(SAGT.nervoes) : zufall(r.ok === 'fast' ? SAGT.knapp : SAGT.treffer); d = zufall(SAGT.du_gut); } }
      else if (e.length) { z = k / n <= .34 ? 'nervoes' : 'ruhig'; m = ''; }
      return `<div class="arena" data-z="${z}"><div class="ar-du"><p class="ar-blase du${d ? '' : ' leer'}">${esc(d)}</p>${LA.birne(r ? (r.ok === 'nein' ? 'ar-traurig' : 'ar-jubel') : '')}<b class="herz" aria-label="${l} von 3 Herzen">${herzen(e, r)}</b></div><div class="ar-mon"><p class="ar-blase mo${m ? '' : ' leer'}">${esc(m)}</p><div class="ar-mon-f">${MONSTER}${r && r.ok !== 'nein' ? '<span class="ar-minus" aria-hidden="true">−1</span>' : ''}</div><div class="ar-kraft"><small>Kraft des Gegners</small><div class="lauf"><i style="width:${100 * k / Math.max(1, n)}%"></i></div></div></div></div>`;
    };
    LA.runde(ctx, {titel: 'Boss Battle', fragen: fr, wiederholen: true, zurueck: heim, stopp: e => leben(e) <= 0, leiste: (e, r) => arena(e, r), ende: r => { const g = leben(r.erg) > 0; if (g) { ctx.s.boss = (ctx.s.boss || 0) + 1; ctx.sichern(); }
      const schluss = `<div class="arena ende" data-z="${g ? 'besiegt' : 'jubelt'}"><div class="ar-du"><p class="ar-blase du">${g ? 'Geschafft!' : 'Beim nächsten Mal schaffen wir das.'}</p>${LA.birne(g ? 'ar-jubel' : 'ar-traurig')}</div><div class="ar-mon"><p class="ar-blase mo">${g ? 'Neiiin … du warst zu gut!' : 'Juhu! Ich habe gewonnen!'}</p><div class="ar-mon-f">${MONSTER}</div></div></div>`;
      ergebnis('Boss Battle', r, boss, `${schluss}<p><b>${g ? (leben(r.erg) === 1 ? 'Besiegt! Du hast noch 1 Herz.' : `Besiegt! Du hast noch ${leben(r.erg)} Herzen.`) : 'Diesmal war der Boss stärker. Übe die Wörter unten und versuche es noch einmal.'}</b></p>`); }}); };

  /* --- Probetest: alle Aufgaben stehen untereinander, ausgewertet wird erst nach dem Abgeben --- */
  const TEST = { // Reihenfolge im Test; spiel: zugehöriges Lernspiel, p: Punkte je Aufgabe
    match: {spiel: 'match', t: 'Ordne zu', p: 1, ok: () => true},
    schreiben: {spiel: 'schreiben', t: fremd ? `Schreibe auf ${LF}` : 'Schreibe den passenden Begriff', p: 2, ok: v => kern(v.fr).length <= 32},
    deutsch: {spiel: 'wechsel', t: 'Schreibe auf Deutsch', p: 2, ok: () => fremd},
    artikel: {spiel: 'artikel', t: 'Welcher Artikel passt?', p: 1, ok: v => l === 'fr' && artikelVon(v)},
    akzent: {spiel: 'akzent', t: 'Setze die fehlenden Akzente', p: 1, ok: v => ['fr', 'es', 'it'].includes(l) && mitAkz(v.fr)},
    verb: {spiel: 'verb', t: 'Mit à oder mit de?', p: 1, ok: v => l === 'fr' && praepVon(v) && teile(form(v.voll || v.fr, 'fr')).length > 1},
    luecke: {spiel: 'luecke', t: 'Ergänze die Sätze', p: 2, ok: imSatz},
    satz: {spiel: 'satz', t: 'Bringe die Sätze in die richtige Reihenfolge', p: 2, ok: v => { const n = satzTeile(v.satzFr).length; return n >= 3 && n <= 10; }},
    detektiv: {spiel: 'detektiv', t: 'Welche Schreibweise stimmt?', p: 1, ok: v => fremd && falsche(v).length >= 2},
    hoeren: {spiel: 'hoeren', t: 'Hör zu und schreibe', p: 2, ok: v => fremd && l !== 'la' && stimme(l) && kern(v.fr).length <= 24}
  };
  const arten = () => Object.keys(TEST).filter(k => (!arr(E.spiele).length || E.spiele.includes(TEST[k].spiel)) && V.filter(TEST[k].ok).length >= (k === 'match' ? 4 : 2));
  /* Jedes Wort kommt höchstens einmal vor; Wörter, die in einem Beispielsatz des Tests stehen, werden möglichst gemieden */
  const testBauen = n => {
    let ks = arten(); if (!ks.length) ks = ['schreiben']; const zahlT = n <= 10 ? 4 : n <= 20 ? 6 : 8; const fest = ks.filter(k => k === 'schreiben'); ks = [...fest, ...misch(ks.filter(k => k !== 'schreiben'))].slice(0, zahlT);
    let R = misch(V); const T = {}; let sicht = ' '; const quote = Math.max(2, Math.floor(n / ks.length)); const summe = () => Object.values(T).reduce((a, b) => a + b.length, 0);
    const nimm = (k, m) => { const geht = R.filter(TEST[k].ok); geht.sort((a, b) => sicht.includes(glatt(kern(a.fr))) - sicht.includes(glatt(kern(b.fr)))); const o = []; for (const v of geht) { if (o.length >= m || summe() + o.length >= n) break; if (k === 'match' && [...o, ...(T[k] || [])].some(x => glatt(x.de) === glatt(v.de) || glatt(x.fr) === glatt(v.fr))) continue; o.push(v); } R = R.filter(v => !o.includes(v)); if (k === 'luecke' || k === 'satz') sicht += o.map(v => glatt(v.satzFr)).join(' ') + ' '; T[k] = [...(T[k] || []), ...o]; };
    const enge = k => k === 'luecke' || k === 'satz' ? -1 : V.filter(TEST[k].ok).length; ks.slice().sort((a, b) => enge(a) - enge(b)).forEach(k => nimm(k, k === 'match' ? Math.min(5, Math.max(4, quote)) : quote));
    Object.keys(T).forEach(k => { if (T[k].length < (k === 'match' ? 3 : 1)) { R.push(...T[k]); delete T[k]; } });
    for (let s = 0; summe() < n && s < 6; s++) ['schreiben', 'deutsch', 'luecke', 'artikel', 'detektiv'].filter(k => T[k]).forEach(k => { if (summe() < n) nimm(k, 1); });
    return Object.keys(TEST).filter(k => T[k] && T[k].length).map(k => ({k, q: misch(T[k])}));
  };
  const kom = n => String(Math.round(n * 2) / 2).replace('.', ',');
  const probetest = () => {
    const g = [10, 20, 30].filter(x => x <= V.length); if (!g.length || (V.length <= 40 && V.length - g[g.length - 1] >= 3)) g.push(V.length); let n = g[0], min = 0;
    ctx.schirm(`<section class="pt-start">${bild('probetest')}<div><h1>Probetest</h1><p>Alle Aufgaben stehen auf einer Seite, bunt gemischt aus den Lernspielen. Du bekommst die Lösungen erst, wenn du abgibst.</p></div></section>
      <h2>Wie viele Aufgaben?</h2><div class="reihe">${g.map(x => `<button class="chip gr" data-n="${x}">${x === V.length && ![10, 20, 30].includes(x) ? `Alle ${x}` : x}</button>`).join('')}</div>
      <h2>Mit Zeit?</h2><div class="reihe">${[0, 5, 10, 15, 20].map(x => `<button class="chip gr" data-z="${x}">${x ? x + ' Minuten' : 'Ohne'}</button>`).join('')}</div>
      <div class="reihe"><button class="k pri gr" id="pt-los">Test starten</button></div>
      ${arr(ctx.s.tests).length ? `<h2>Deine letzten Tests</h2><div class="verl">${ctx.s.tests.slice(0, 5).map(x => `<div><span>${new Date(x.t).toLocaleDateString(window.LL && LL.loc ? LL.loc() : 'de-DE', {day: 'numeric', month: 'long'})}</span><b>${kom(x.p)} von ${kom(x.m)} Punkten</b></div>`).join('')}</div>` : ''}`, {titel: 'Probetest', zurueck: heim});
    const mal = () => { ctx.qa('[data-n]').forEach(b => { b.classList.toggle('an', +b.dataset.n === n); b.setAttribute('aria-pressed', +b.dataset.n === n); }); ctx.qa('[data-z]').forEach(b => { b.classList.toggle('an', +b.dataset.z === min); b.setAttribute('aria-pressed', +b.dataset.z === min); }); }; mal();
    ctx.qa('[data-n]').forEach(b => b.onclick = () => { n = +b.dataset.n; mal(); }); ctx.qa('[data-z]').forEach(b => b.onclick = () => { min = +b.dataset.z; mal(); }); ctx.q('#pt-los').onclick = () => testLauf(testBauen(n), min);
  };
  const testLauf = (T, min) => {
    const A = []; const t0 = Date.now(); let zu = false;
    const opt = (i, o, kl = '') => `<div class="pt-o ${kl}">${o.map(x => `<button type="button" class="opt" data-a="${i}" data-w="${esc(x)}" aria-pressed="false">${esc(x.replace("'", '’'))}</button>`).join('')}</div>`;
    const inp = (i, s, t) => `<input type="text" data-a="${i}" lang="${s}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="${esc(t)}">`;
    const teil = ({k, q}, ti) => {
      const de = misch(q.map(v => v.de));
      const zeilen = q.map(v => {
        const i = A.length; const a = {k, v, p: TEST[k].p, w: k === 'satz' ? [] : '', ti}; A.push(a); let h = '';
        if (k === 'match') h = `<div class="pt-z"><b lang="${l}"><span translate="no">${esc(v.fr)}</span></b><select data-a="${i}" aria-label="Passt zu ${esc(v.fr)}"><option value="">wählen</option>${de.map(x => `<option>${esc(x)}</option>`).join('')}</select></div>`;
        else if (k === 'schreiben') h = `<div class="pt-z"><b><span translate="no">${esc(v.de)}</span></b>${inp(i, l, v.de)}</div>`;
        else if (k === 'deutsch') h = `<div class="pt-z"><b lang="${l}"><span translate="no">${esc(v.fr)}</span></b>${inp(i, 'de', v.fr)}</div>`;
        else if (k === 'artikel') { const ar = a.soll = artikelVon(v); h = `<p><b lang="fr"><u>&nbsp;&nbsp;&nbsp;&nbsp;</u> <span translate="no">${esc(kern(v.fr))}</span></b> <span class="leise"><span translate="no">${esc(v.de)}</span></span></p>${opt(i, ar === "l'" ? ['le', 'la', "l'"] : ['un', 'une', 'des'].includes(ar) ? ['un', 'une', 'des'] : ['le', 'la', 'les'])}`; }
        else if (k === 'akzent') h = `<div class="pt-z"><span><b lang="${l}"><span translate="no">${esc(ohneAkz(v.fr))}</span></b> <span class="leise"><span translate="no">${esc(v.de)}</span></span></span>${inp(i, l, ohneAkz(v.fr))}</div>`;
        else if (k === 'verb') { a.soll = praepVon(v); const w = teile(form(v.voll || v.fr, 'fr')); const j = w.findIndex((x, m) => m && (x === a.soll || (a.soll === 'de' && x === "d'"))); h = `<p><b lang="fr">${j > 0 ? `${esc(w.slice(0, j).join(' ').replace(/' /g, '’'))} <u>&nbsp;&nbsp;&nbsp;&nbsp;</u> ${esc(w.slice(j + 1).join(' ').replace(/' /g, '’'))}` : `<span translate="no">${esc(kern(v.fr))}</span> <u>&nbsp;&nbsp;&nbsp;&nbsp;</u> …`}</b> <span class="leise"><span translate="no">${esc(v.de)}</span></span></p>${opt(i, ['à', 'de'])}`; }
        else if (k === 'luecke') { const s = imSatz(v); a.soll = s[1]; h = `<p class="pt-s" lang="${l}">${esc(s[0])}${inp(i, l, 'Lücke im Satz')}${esc(s[2])}</p><p class="leise"><span translate="no">${esc(v.satzDe || v.de)}</span></p>`; }
        else if (k === 'detektiv') { a.soll = v.fr; h = `<p><b><span translate="no">${esc(v.de)}</span></b></p>${opt(i, misch([v.fr, ...falsche(v).slice(0, 2)]), 'lang')}`; }
        else if (k === 'satz') { a.teile = satzTeile(v.satzFr); a.misch = misch(a.teile.map((x, j) => j)); if (a.misch.every((x, j) => x === j)) a.misch.reverse(); h = `<p><b><span translate="no">${esc(v.satzDe || v.de)}</span></b></p><div class="pt-b" data-b="${i}"></div>`; }
        else h = `<div class="pt-z"><span>${ton(v.fr.split(/[,/(]/)[0].trim())} <span class="leise">Antippen und zuhören</span></span>${inp(i, l, 'Was hörst du?')}</div>`;
        return `<li>${h}</li>`;
      });
      const von = A.length - q.length + 1; return `<section class="pt-t"><header><i>${ti + 1}</i><h2>${TEST[k].t}</h2><span>${q.length * TEST[k].p} ${q.length * TEST[k].p === 1 ? 'Punkt' : 'Punkte'}</span></header><ol start="${von}">${zeilen.join('')}</ol></section>`;
    };
    const html = T.map(teil).join('');
    const raus = () => A.some(a => a.w.length) ? ctx.frage('Test verlassen?', '<p>Deine Antworten gehen dabei verloren.</p>', [{t: 'Weiterschreiben', pri: true}, {t: 'Verlassen', fn: heim}]) : probetest();
    const main = ctx.schirm(`${html}<div class="pt-f"><div><div class="lauf"><i></i></div><span id="pt-n"></span>${min ? '<b id="pt-u"></b>' : ''}</div><button class="k pri" id="pt-ab">Abgeben</button></div>`, {titel: 'Probetest', zurueck: raus, klasse: 'pt'}); ctx.lernzeit();
    const stand2 = () => { const n = A.filter(a => a.w.length).length; ctx.q('#pt-n').textContent = `${n} von ${A.length} bearbeitet`; ctx.q('.pt-f .lauf i').style.width = 100 * n / A.length + '%'; };
    const mitTeilen = i => { const a = A[i]; const b = ctx.q(`[data-b="${i}"]`); b.innerHTML = `<div class="bahn">${a.w.map((x, j) => `<button type="button" class="teil" data-raus="${j}">${esc(a.teile[x])}</button>`).join('') || '<span class="leise">Tippe die Wörter in der richtigen Reihenfolge an.</span>'}</div><div class="vorrat">${a.misch.map(x => `<button type="button" class="teil" data-rein="${x}" ${a.w.includes(x) ? 'disabled' : ''}>${esc(a.teile[x])}</button>`).join('')}</div>`; };
    A.forEach((a, i) => { if (a.k === 'satz') mitTeilen(i); }); stand2();
    const leiste = document.createElement('div'); leiste.className = 'zeichen'; leiste.innerHTML = arr(ZEICHEN[l]).map(c => `<button type="button" tabindex="-1" data-z="${c}">${c}</button>`).join(''); let feld = null;
    leiste.onpointerdown = e => e.preventDefault(); leiste.onclick = e => { const b = e.target.closest('[data-z]'); if (!b || !feld) return; const p = feld.selectionStart ?? feld.value.length, q = feld.selectionEnd ?? p; feld.value = feld.value.slice(0, p) + b.dataset.z + feld.value.slice(q); feld.focus(); feld.setSelectionRange(p + b.dataset.z.length, p + b.dataset.z.length); A[+feld.dataset.a].w = feld.value.trim(); stand2(); };
    main.addEventListener('focusin', e => { const x = e.target; if (x.matches('input[data-a]') && x.lang !== 'de' && leiste.children.length) { feld = x; const li = x.closest('li'); if (leiste.parentNode !== li) li.append(leiste); } else if (x.matches('input[data-a]')) { feld = null; leiste.remove(); } });
    main.addEventListener('input', e => { if (e.target.dataset.a !== undefined) { A[+e.target.dataset.a].w = e.target.value.trim(); stand2(); } });
    main.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target.matches('input[data-a]')) return; e.preventDefault(); const f = [...main.querySelectorAll('input[data-a],select[data-a]')]; const n = f[f.indexOf(e.target) + 1]; if (n) n.focus(); else e.target.blur(); });
    main.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || zu) return; const d = b.dataset; if (d.w !== undefined) { const a = A[+d.a]; a.w = a.w === d.w ? '' : d.w; main.querySelectorAll(`button[data-a="${d.a}"]`).forEach(x => { const an = x.dataset.w === a.w; x.classList.toggle('an', an); x.setAttribute('aria-pressed', an); }); stand2(); } else if (d.rein !== undefined || d.raus !== undefined) { const i = +b.closest('[data-b]').dataset.b; if (d.rein !== undefined) A[i].w.push(+d.rein); else A[i].w.splice(+d.raus, 1); mitTeilen(i); stand2(); } });
    const ab = zeitUm => { if (zu) return; zu = true; testEnde(T, A, (Date.now() - t0) / 1000, zeitUm); };
    ctx.q('#pt-ab').onclick = () => { const o = A.filter(a => !a.w.length).length; if (!o) ab(); else ctx.frage('Schon abgeben?', `<p>${o === 1 ? 'Eine Aufgabe ist' : `${o} Aufgaben sind`} noch leer.</p>`, [{t: 'Weiterschreiben', pri: true}, {t: 'Abgeben', fn: () => ab()}]); };
    if (min) { const iv = setInterval(() => { const r = min * 60 - (Date.now() - t0) / 1000; const u = ctx.q('#pt-u'); if (u) { u.textContent = mmss(r); u.classList.toggle('knapp', r < 60); } if (r <= 0) { clearInterval(iv); const d = ctx.q('.decke'); if (d) d.remove(); ab(true); } }, 250); ctx.spaeter(() => clearInterval(iv)); }
  };
  const testEnde = (T, A, dauer, zeitUm) => {
    A.forEach(a => {
      let ok = 'nein', art = 'falsch', text = ''; const v = a.v;
      if (a.w.length) {
        if (['schreiben', 'deutsch', 'akzent', 'luecke', 'hoeren'].includes(a.k)) { const s = a.k === 'deutsch' ? 'de' : l; const r = LA.pruefe(a.w, a.k === 'deutsch' ? kandDe(v) : a.k === 'luecke' ? {haupt: [a.soll], alt: []} : a.k === 'akzent' ? {haupt: [v.fr], alt: []} : a.k === 'hoeren' ? {haupt: [v.fr.split(/[,/(]/)[0].trim()], alt: [v.fr]} : kandFr(v), s, modus, streng); ok = r.ok; art = r.art; text = r.text; if (a.k === 'akzent' && ok === 'fast') ok = 'nein'; }
        else if (a.k === 'satz') { ok = a.w.length === a.teile.length && a.w.map(x => a.teile[x]).join(' ') === a.teile.join(' ') ? 'ja' : 'nein'; art = 'satzbau'; }
        else { ok = (a.k === 'match' ? glatt(a.w) === glatt(v.de) : a.w === a.soll) ? 'ja' : 'nein'; art = {artikel: 'artikel_falsch', verb: 'praeposition', detektiv: 'schreibung'}[a.k] || 'falsch'; }
        merke(ctx, v, a.k === 'match' || a.k === 'deutsch' ? 'fd' : 'df', ok, art);
      }
      a.ok = ok; a.text = text; a.pkt = ok === 'ja' ? a.p : ok === 'fast' ? a.p / 2 : 0;
    });
    const P = A.reduce((s, a) => s + a.pkt, 0), M = A.reduce((s, a) => s + a.p, 0), q = P / Math.max(1, M); const vor = arr(ctx.s.tests)[0];
    ctx.s.tests = [{t: Date.now(), p: P, m: M, n: A.length}, ...arr(ctx.s.tests)].slice(0, 12); ctx.s.verlauf = [{t: Date.now(), s: 'Probetest', n: M, ja: P, pkt: 1, d: Math.round(dauer)}, ...arr(ctx.s.verlauf)].slice(0, 30); ctx.sichern();
    const teile2 = T.map((t, i) => { const x = A.filter(a => a.ti === i); const p = x.reduce((s, a) => s + a.pkt, 0), m = x.reduce((s, a) => s + a.p, 0); return {k: t.k, p, m, q: p / m, x}; }); const schwach = teile2.filter(t => t.q < .75).sort((a, b) => a.q - b.q)[0];
    const deine = a => a.k === 'satz' ? a.w.map(x => a.teile[x]).join(' ') : a.w; const soll = a => a.k === 'satz' ? a.v.satzFr : a.k === 'deutsch' || a.k === 'match' ? a.v.de : a.soll && a.k !== 'detektiv' ? a.soll.replace("'", '’') : a.v.fr; const frage = a => a.k === 'satz' || a.k === 'luecke' ? a.v.satzDe || a.v.de : a.k === 'deutsch' || a.k === 'match' ? a.v.fr : a.k === 'artikel' ? kern(a.v.fr) : a.v.de; const f = [...new Map(A.filter(a => a.ok !== 'ja').map(a => [a.v.id, a.v])).values()]; let nr = 0;
    const main = ctx.schirm(`<div class="erg"><div class="erg-k">${birne(q >= .7 ? 'froh' : 'rede')}${LA.ring(q)}<div><h2>${zeitUm ? 'Die Zeit ist um' : q >= .9 ? 'Du bist bereit' : q >= .7 ? 'Das sieht gut aus' : q >= .4 ? 'Ein Stück fehlt noch' : 'Gut, dass es nur die Probe war'}</h2><p><b>${kom(P)} von ${kom(M)} Punkten</b> in ${mmss(dauer)} Minuten</p>${vor ? `<p class="leise">Beim letzten Mal: ${kom(vor.p)} von ${kom(vor.m)}</p>` : ''}</div></div>
      <div class="pt-a">${teile2.map(t => `<div>${bild(TEST[t.k].spiel)}<span>${TEST[t.k].t}<i><b style="width:${Math.round(t.q * 100)}%"></b></i></span><em>${kom(t.p)} / ${kom(t.m)}</em></div>`).join('')}</div>
      <div class="reihe">${schwach && frei.includes(TEST[schwach.k].spiel) ? `<button class="k pri" id="t-s">Jetzt üben: ${SPIELE[TEST[schwach.k].spiel][0]}</button>` : ''}${f.length >= 2 ? '<button class="k" id="t-f">Diese Wörter üben</button>' : ''}<button class="k" id="t-n">Neuer Test</button><button class="k" id="t-h">Zur Übersicht</button></div>
      <h2>Dein Test mit Lösungen</h2>${teile2.map(t => `<h3>${TEST[t.k].t}</h3><ol class="pt-l" start="${nr + 1}">${t.x.map(a => { nr++; const d = deine(a); return `<li class="${a.ok}"><div><small>${esc(frage(a))}</small>${a.ok === 'ja' ? `<b translate="no">${esc(d.replace ? d.replace("'", '’') : d)}</b>` : `${d ? `<s>${esc(d)}</s>` : '<span class="leise">Keine Antwort</span>'}<b translate="no">${esc(soll(a))}</b>${a.text ? `<small>${a.text}</small>` : ''}`}</div><em>${kom(a.pkt)} / ${a.p}</em></li>`; }).join('')}</ol>`).join('')}
      <p class="leise">Der Probetest zeigt dir, was du noch üben kannst. Er sagt keine Note voraus.</p></div>`, {titel: 'Auswertung', zurueck: heim});
    if (q >= .8) konfetti(ctx.root);
    const k = (id, fn) => { const b = main.querySelector(id); if (b) b.onclick = fn; }; k('#t-s', () => spiel(TEST[schwach.k].spiel)); k('#t-f', () => runde('Diese Wörter üben', f.map(v => F.schreib(v, 'df')), () => spiel('fehler'))); k('#t-n', probetest); k('#t-h', heim);
  };

  const spiel = k => {
    const w = (f, n = 10) => waehle(ctx, f ? V.filter(f) : V, Math.min(n, (f ? V.filter(f) : V).length)); const R = (fr, n) => runde(SPIELE[k][0], fr, () => spiel(k), n);
    ({karten, hand, memory: () => memory(), match, speed, abenteuer, boss, probetest,
      schreiben: () => R(w().map(v => F.schreib(v, 'df'))), wechsel: () => wechsel(),
      puzzle: () => R(w(v => { const n = kern(v.fr).split(/[,/(]/)[0].replace(/ /g, '').length; return n >= 4 && n <= 16; }, 8).map(F.puzzle)), satz: () => R(w(v => { const n = satzTeile(v.satzFr).length; return n >= 3 && n <= 14; }, 8).map(F.satz)), luecke: () => R(w(imSatz).map(F.luecke)),
      artikel: () => R(w(artikelVon, 12).map(F.artikel)), akzent: () => R(w(v => mitAkz(v.fr)).map(F.akzent)), verb: () => R(w(praepVon).map(F.verb)), detektiv: () => R(w(v => falsche(v).length).map(F.detektiv)),
      hoeren: () => { if (!stimme(l)) { ctx.frage('Keine passende Stimme', `<p>Auf diesem Gerät ist keine Stimme für ${LF} installiert. Auf dem iPad findest du sie unter Einstellungen, Bedienungshilfen, Gesprochene Inhalte, Stimmen.</p>`, [{t: 'Alles klar', pri: true}]); return; } R(w(null, 8).map((v, i) => F.hoeren(v, i % 3 === 2 && v.satzFr))); },
      fehler: () => { const f = V.filter(v => problem(ctx, v)); if (!f.length) { ctx.frage('Gerade keine Problemwörter', '<p>Hier erscheinen Wörter, bei denen du zuletzt unsicher warst. Übe zuerst mit einem anderen Spiel.</p>', [{t: 'Alles klar', pri: true}]); return; } R(waehle(ctx, f, Math.min(12, f.length)).flatMap(v => [V.length >= 4 ? F.wahl(v, 'df') : F.schreib(v, 'df'), F.schreib(v, 'df')])); }
    })[k]();
  };
  const wechsel = ri => { if (!ri) { ctx.schirm(`<h2>In welche Richtung?</h2><div class="kacheln">${[['fd', `${LF} zu Deutsch`, 'Verstehen'], ['df', `Deutsch zu ${LF}`, 'Selbst schreiben'], ['zu', 'Zufällig gemischt', 'Die Richtung wechselt'], ['sc', 'Was mir schwerfällt', 'Wählt je Wort die schwächere Richtung']].map(([k, t, u]) => `<button class="kachel" data-r="${k}"><b>${t}</b><small>${u}</small></button>`).join('')}</div>`, {titel: 'Switch it', zurueck: heim}); ctx.qa('[data-r]').forEach(b => b.onclick = () => wechsel(b.dataset.r)); return; } runde('Switch it', waehle(ctx, V, Math.min(12, V.length)).map(v => F.schreib(v, ri === 'zu' ? zufall(['fd', 'df']) : ri === 'sc' ? leichter(v) : ri)), () => wechsel(ri)); };
  const training = min => { const mk = () => waehle(ctx, V, Math.min(6, V.length), {neu: 3}).map(passend); LA.runde(ctx, {titel: `Training, ${min} Minuten`, fragen: mk(), naechste: mk, sek: min * 60, zurueck: heim, ende: r => ergebnis(`Training, ${min} Minuten`, r, () => training(min))}); };
  const uebersicht = () => { const N = ['Neu', 'In Arbeit', 'Fast sicher', 'Sicher']; ctx.schirm(`<h2>Alle Wörter</h2><input type="search" id="vs" placeholder="Wort suchen" aria-label="Wort suchen"><div class="vliste" id="vl"></div>`, {titel: 'Wörterliste', zurueck: heim}); const mal = q => { ctx.q('#vl').innerHTML = V.filter(v => !q || ohneAkz(glatt(v.fr + ' ' + v.de)).includes(ohneAkz(glatt(q)))).map(v => { const s = stufe(stand(ctx, v.id)); return `<div>${ton(v.fr)}<span><b lang="${l}"><span translate="no">${esc(v.fr)}</span></b><small><span translate="no">${esc(v.de)}</span>${v.satzFr ? `<br><i lang="${l}"><span translate="no">${esc(v.satzFr)}</span></i>` : ''}</small></span><em class="s${s}">${N[s]}</em></div>`; }).join('') || '<p class="leise">Nichts gefunden.</p>'; }; mal(''); ctx.q('#vs').oninput = e => mal(e.target.value); };

  const start = () => {
    const st = V.map(v => stufe(stand(ctx, v.id))); const z = n => st.filter(x => x === n).length; const pr = V.filter(v => problem(ctx, v)); const j = Date.now(); const fae = V.filter(v => { const x = stand(ctx, v.id); return x && x.t && Object.values(x.n).some(n => n <= j); }).length;
    const tage = ctx.s.tage || {}; const ri = Object.values(tage).reduce((a, b) => a + b[0], 0), fa = Object.values(tage).reduce((a, b) => a + b[1], 0); const geuebt = V.length - z(0); const zeit = ctx.zeitGesamt();
    const tipp = !geuebt ? ['Starte mit den Flashcards', 'Lerne die ersten Wörter kennen.', 'karten'] : pr.length >= 3 ? ['Übe deine Problemwörter', `${pr.length} Wörter brauchen noch Übung.`, 'fehler'] : fae ? ['Zeit zum Wiederholen', `${fae} ${fae === 1 ? 'Wort ist' : 'Wörter sind'} heute dran.`, ''] : z(0) ? ['Lerne neue Wörter', `${z(0)} Wörter kennst du noch nicht.`, ''] : ['Alles im grünen Bereich', 'Fordere den Boss heraus.', 'boss'];
    const tk = tipp[2] && frei.includes(tipp[2]) ? tipp[2] : '';
    const erf = [[geuebt === V.length && V.length, 'Alle Wörter geübt'], [z(3) >= 10 || (z(3) && z(3) === V.length), z(3) === V.length ? 'Alles sicher' : '10 Wörter sicher'], [Object.keys(tage).length >= 3, 'An 3 Tagen geübt'], [ctx.s.boss, 'Boss besiegt'], [arr(ctx.s.tests).some(x => x.m && x.p / x.m >= .8), 'Probetest über 80 Prozent'], [ri >= 100, '100 richtige Antworten']].filter(x => x[0]);
    const heute = (tage[LA.u.tagIso()] || [0, 0]).reduce((a, b) => a + b, 0); let folge = 0; for (let d = new Date(), i = 0; i < 400; i++, d.setDate(d.getDate() - 1)) { if (tage[LA.u.tagIso(d)]) folge++; else if (i) break; }
    const t0 = arr(ctx.s.tests)[0]; const zahl = n => String(n).replace('.', ','); let nr = 0;
    const kachel = k => `<button class="vs" data-g="${k}" style="--d:${(nr++ * .55).toFixed(2)}s">${bild(k)}<b>${SPIELE[k][0]}</b><small>${SPIELE[k][3]}</small></button>`;
    ctx.schirm(`${LA.held(ctx.p, {text: ctx.p.beschreibung || `${V.length} ${fremd ? 'Wörter und Ausdrücke' : 'Begriffe'}`, zeichen: arr(ZEICHEN[l]).length > 4 ? arr(ZEICHEN[l]) : ['a', 'b', 'c', 'd', 'e', 'f', 'g'], plak: [folge && LA.FLAMME + (folge === 1 ? 'Heute dabei' : `${folge} Tage in Folge`), heute && `${icon('stern')}${heute} ${heute === 1 ? 'Antwort' : 'Antworten'} heute`], rechts: LA.ring(V.length ? (z(3) + z(2) * .6 + z(1) * .25) / V.length : 0, 'gelernt')})}
      <section class="sprech">${birne('rede')}<div class="blase"><div><b>${tipp[0]}</b><span>${tipp[1]}</span></div><button class="k pri" id="los">${tk ? 'Los geht’s' : '5 Minuten üben'}</button></div></section>
      <div class="reihe zeit"><span>Training nach deinem Lernstand:</span>${[5, 10, 15].map(m => `<button class="chip" data-m="${m}">${m} Minuten</button>`).join('')}</div>
      ${frei.includes('probetest') ? `<button class="ptk" data-g="probetest" style="--d:.2s">${bild('probetest')}<span><b>Probetest</b><small>${t0 ? `Zuletzt ${zahl(t0.p)} von ${zahl(t0.m)} Punkten. Schaffst du mehr?` : 'Gemischte Aufgaben wie in der Arbeit, mit Punkten am Ende'}</small></span><em>Starten</em></button>` : ''}
      ${BEREICHE.map(([t, c, ks]) => { const f = ks.filter(k => frei.includes(k)); return f.length ? `<h2>${t}</h2><div class="vsp ${c}">${f.map(kachel).join('')}</div>` : ''; }).join('')}
      <h2>Dein Lernstand</h2><div class="balken" role="img" aria-label="${z(3)} sicher, ${z(2)} fast sicher, ${z(1)} in Arbeit, ${z(0)} neu">${[3, 2, 1, 0].map(n => z(n) ? `<i class="s${n}" style="flex:${z(n)}"></i>` : '').join('')}</div><div class="leg">${[[3, 'sicher'], [2, 'fast sicher'], [1, 'in Arbeit'], [0, 'neu']].map(([n, t]) => `<span><i class="s${n}"></i>${z(n)} ${t}</span>`).join('')}</div>
      <div class="zahlen"><div><b>${geuebt}</b><span>von ${V.length} geübt</span></div><div><b>${ri + fa ? Math.round(100 * ri / (ri + fa)) + ' %' : '–'}</b><span>Trefferquote</span></div><div><b>${zeit >= 60 ? Math.round(zeit / 60) : zeit ? '< 1' : 0}</b><span>Minuten geübt</span></div></div>
      ${pr.length ? `<h3>Deine Problemwörter</h3><div class="vliste">${pr.slice(0, 6).map(v => `<div>${ton(v.fr)}<span><b lang="${l}"><span translate="no">${esc(v.fr)}</span></b><small><span translate="no">${esc(v.de)}</span></small></span></div>`).join('')}</div>` : ''}
      ${erf.length ? `<h3>Deine Erfolge</h3><div class="erfolge">${erf.map(x => `<span>${icon('stern')}${x[1]}</span>`).join('')}</div>` : ''}
      ${arr(ctx.s.verlauf).length ? `<h3>Zuletzt geübt</h3><div class="verl">${ctx.s.verlauf.slice(0, 5).map(x => `<div><span>${esc(x.s)}</span><span class="leise">${new Date(x.t).toLocaleDateString(window.LL && LL.loc ? LL.loc() : 'de-DE', {day: 'numeric', month: 'numeric'})}, ${zahl(x.ja)} von ${zahl(x.n)} ${x.pkt ? 'Punkten' : 'richtig'}</span></div>`).join('')}</div>` : ''}
      <div class="reihe"><button class="k" id="liste">Alle Wörter ansehen</button></div>`, {breit: true});
    ctx.q('#los').onclick = () => tk ? spiel(tk) : training(5); ctx.qa('[data-m]').forEach(b => b.onclick = () => training(+b.dataset.m)); ctx.qa('[data-g]').forEach(b => b.onclick = () => spiel(b.dataset.g)); ctx.q('#liste').onclick = uebersicht;
  };
  start();
};
}
