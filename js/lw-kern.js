'use strict';
/* OpenLab – Lernwelt: Kern für die Spiele in VocabLab und die Lernbereiche in ExamLab.
   Fragerunden, Auswahl, Reihenfolge, Paare, Schreibfläche, Aufgaben. Ohne KI, sendet nichts.
   Der Lernstand liegt in den OpenLab-Daten (LL.d.welt) und zählt zusätzlich für Wiederholung, Fehlerheft und Lernlampe. */
{
const LA = window.LA = {arten: {}};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const arr = a => Array.isArray(a) ? a : [];
const misch = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const zufall = a => a[Math.floor(Math.random() * a.length)];
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const tagIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const datum = iso => { const [y, m, d] = String(iso || '').split('-').map(Number); return d ? new Date(y, m - 1, d).toLocaleDateString(window.LL && LL.loc ? LL.loc() : 'de-DE', {day: 'numeric', month: 'long'}) : ''; };
const inline = s => '<span translate="no">' + esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*(?!\s)(.+?)\*/g, '$1<i>$2</i>') + '</span>';
/* Kleines Markdown: Überschriften, Listen, Tabellen, Absätze – alles wird vorher entschärft */
const md = t => {
  const out = []; const z = String(t || '').split('\n'); let i = 0;
  while (i < z.length) {
    const l = z[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^#{1,4}\s+(.*)/))) { out.push(`<h4>${inline(m[1])}</h4>`); i++; continue; }
    if (/^\s*\|/.test(l)) { const r = []; while (i < z.length && /^\s*\|/.test(z[i])) { if (!/^\s*\|[\s:|-]+\|?\s*$/.test(z[i])) r.push(z[i].trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim())); i++; } out.push(tabelle(r[0], r.slice(1))); continue; }
    if (/^\s*[-*•]\s+/.test(l)) { const r = []; while (i < z.length && /^\s*[-*•]\s+/.test(z[i])) r.push(z[i++].replace(/^\s*[-*•]\s+/, '')); out.push(`<ul>${r.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`); continue; }
    if (/^\s*\d+[.)]\s+/.test(l)) { const r = []; while (i < z.length && /^\s*\d+[.)]\s+/.test(z[i])) r.push(z[i++].replace(/^\s*\d+[.)]\s+/, '')); out.push(`<ol>${r.map(x => `<li>${inline(x)}</li>`).join('')}</ol>`); continue; }
    const r = []; while (i < z.length && z[i].trim() && !/^(#{1,4}\s|\s*\||\s*[-*•]\s|\s*\d+[.)]\s)/.test(z[i])) r.push(z[i++]);
    if (!r.length) r.push(z[i++]);
    out.push(`<p>${r.map(inline).join('<br>')}</p>`);
  }
  return out.join('');
};
const tabelle = (kopf, zeilen) => `<div class="tab"><table><thead><tr>${arr(kopf).map(x => `<th>${inline(x)}</th>`).join('')}</tr></thead><tbody>${arr(zeilen).map(r => `<tr>${arr(r).map(x => `<td>${inline(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

const P = {
  plus: '<path d="M12 5v14M5 12h14"/>', zu: '<path d="M6 6l12 12M18 6L6 18"/>', hoch: '<path d="M6 14l6-6 6 6"/>', runter: '<path d="M6 10l6 6 6-6"/>', muell: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/>',
  zurueck: '<path d="M15 5l-7 7 7 7"/>', haus: '<path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"/>', stift: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', karte: '<rect x="7" y="4" width="13" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2"/>',
  tausch: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', hand: '<path d="M3 17c3-8 5-10 6-9s-3 8-1 8 4-7 6-7-1 6 1 6 3-3 6-3"/><path d="M4 21h16"/>', raster: '<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><rect x="13" y="13" width="7" height="7" rx="1.500"/>',
  puzzle: '<path d="M5 9h4a2 2 0 1 1 4 0h5v4a2 2 0 1 0 0 4v3H5z"/>', satz: '<path d="M3 8h8M14 8h7M3 13h5M11 13h10M3 18h12"/>', luecke: '<path d="M3 9h5M16 9h5M3 16h18"/><rect x="9.500" y="5" width="5" height="6" rx="1"/>', artikel: '<path d="M5 19L10 5l5 14M7 14h6M19 9v10"/>',
  nochmal: '<path d="M5 12a7 7 0 1 0 2.500-5.300M5 4v4h4"/>', akzent: '<path d="M7 18c0-6 10-6 10 0M7 15h10M11 7l4-4"/>', link: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="12" r="3"/><path d="M9 12h6"/>', ohr: '<path d="M4 10v4h4l5 4V6L8 10zM16 9c1.500 2 1.500 4 0 6M19 7c2.500 3.500 2.500 6.500 0 10"/>', lupe: '<circle cx="10" cy="10" r="6"/><path d="M20 20l-5.500-5.500"/>',
  blitz: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', flagge: '<path d="M6 21V4h12l-3 4 3 4H6"/>', krone: '<path d="M4 18h16l1-11-5 4-4-6-4 6-5-4z"/>', werkzeug: '<path d="M5 12a7 7 0 0 1 12-5l2 2M19 4v5h-5M19 12a7 7 0 0 1-12 5l-2-2M5 20v-5h5"/>',
  buch: '<path d="M12 6C10 4.500 7 4 3.500 4.500v13.500C7 17.500 10 18 12 19.500 14 18 17 17.500 20.500 18V4.500C17 4 14 4.500 12 6zM12 6v13"/>', ziel: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/>', plan: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>', uhr: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3 2"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>', haken: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', gruppe: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.500"/><path d="M3 20c.5-3.500 3-5 6-5s5.500 1.500 6 5M15 15c3 0 5 1.500 5.500 4.500"/>', sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.500 5.500L7 7M17 17l1.500 1.500M5.500 18.500L7 17M17 7l1.500-1.500"/>',
  mehr: '<circle cx="6" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="18" cy="12" r="1.300"/>', schloss: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', stern: '<path d="M12 4l2.500 5.200 5.500.8-4 4 1 5.600-5-2.700-5 2.700 1-5.600-4-4 5.500-.8z"/>', frage: '<path d="M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 18v.1"/>', weiter: '<path d="M9 5l7 7-7 7"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[k] || P.stern}</svg>`;

/* ---------- Sprachausgabe des Geräts ---------- */
const CODE = {fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', la: 'it-IT', de: ((window.LL && LL.loc) ? LL.loc() : 'de-DE')};
const stimmen = () => { try { return window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (e) { return []; } };
try { if (window.speechSynthesis) speechSynthesis.addEventListener('voiceschanged', () => {}); } catch (e) { /* keine Sprachausgabe */ }
const stimme0 = l => { const v = stimmen().filter(x => x.lang.replace('_', '-').toLowerCase().startsWith(l)); return v.find(x => x.lang.replace('_', '-') === CODE[l] && x.localService) || v.find(x => x.lang.replace('_', '-') === CODE[l]) || v[0] || null; };
const sprich0 = (text, l = 'fr', tempo = .9) => { const v = stimme(l); if (!v) return false; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = tempo; speechSynthesis.speak(u); return true; } catch (e) { return false; } };
const stimme = l => window.LL && LL.kannHoeren ? LL.kannHoeren(l) : stimme0(l);
const sprich = (text, l = 'fr') => window.LL && LL.sprich ? (LL.sprich(text, l), true) : sprich0(text, l);
const still = () => { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* egal */ } };

/* ---------- Textvergleich ---------- */
const ohneAkz = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
const glatt = s => String(s ?? '').normalize('NFC').replace(/[’‘`´]/g, "'").replace(/[«»„“”"]/g, '').replace(/\s+/g, ' ').replace(/\s*'\s*/g, "'").replace(/[\s.!?…;:,]+$/, '').trim().toLowerCase();
const abstand = (a, b) => { const m = a.length, n = b.length; if (Math.abs(m - n) > 3) return 9; let v = Array.from({length: n + 1}, (_, i) => i), u = null; for (let i = 1; i <= m; i++) { const w = [i]; for (let j = 1; j <= n; j++) { w[j] = Math.min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (u && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) w[j] = Math.min(w[j], u[j - 2] + 1); } u = v; v = w; } return v[n]; };
const tippOk = (a, b) => { const l = b.length; return abstand(a, b) <= (l >= 9 ? 2 : l >= 4 ? 1 : 0); };
/* Einfacher Vergleich für Lücken und kurze Antworten: 2 = richtig, 1 = kleiner Schreibfehler, 0 = falsch */
const kurz = (eingabe, loesungen) => { const e = glatt(eingabe); if (!e) return 0; let b = 0; for (const l of arr(loesungen)) { const g = glatt(l); if (!g) continue; if (e === g) return 2; if (ohneAkz(e) === ohneAkz(g) || (!/^\d+$/.test(g) && tippOk(e, g))) b = 1; } return b; };
LA.u = {esc, arr, misch, zufall, mmss, tagIso, datum, inline, md, tabelle, icon, stimme, sprich, still, ohneAkz, glatt, abstand, tippOk, kurz};


/* ---------- Anzeigen einer Lernapp ---------- */
LA.mount = (host, paket, o = {}) => {
  const probe = !!o.probe; host.classList.add('la'); host.style.setProperty('--f', paket.farbe || '#5b4bff');
  const ctx = {p: paket, root: host, probe, s: o.stand || {}, weg: [], o};
  if (!ctx.s.seit) ctx.s.seit = Date.now();
  ctx.thema = () => { const t = document.documentElement.dataset.thema; host.dataset.hell = t === 'hell' ? '1' : t === 'dunkel' ? '0' : ''; };
    ctx.sichern = () => { if (probe) return; ctx.s.zuletzt = Date.now(); if (o.sichern) o.sichern(ctx.s); };
  ctx.spaeter = fn => { ctx.weg.push(fn); };
  ctx.raeumeAuf = () => { still(); ctx.weg.splice(0).forEach(f => { try { f(); } catch (e) { console.warn(e); } }); };
  ctx.q = s => host.querySelector(s); ctx.qa = s => [...host.querySelectorAll(s)];
  /* Ein Bildschirm: Kopfzeile mit Zurück, Titel und Inhalt */
  ctx.schirm = (html, {titel = '', zurueck = null, breit = false, klasse = ''} = {}) => {
    ctx.raeumeAuf();
    host.innerHTML = `<header class="kopf"><button class="rund" data-zur aria-label="${zurueck ? 'Zurück' : 'Zur Übersicht'}" ${zurueck || o.verlassen ? '' : 'hidden'}>${icon('zurueck')}</button><b ${titel ? '' : 'translate="no"'}>${esc(titel || paket.titel)}</b>${o.knopf && !zurueck ? o.knopf : ''}${o.menue && !zurueck ? `<button class="rund" data-menu aria-label="Mehr">${icon('mehr')}</button>` : ''}</header><main class="inhalt ${breit ? 'breit' : ''} ${klasse}">${html}</main>`;
    ctx.q('[data-zur]').onclick = () => zurueck ? zurueck() : o.verlassen && o.verlassen();
    const mb = ctx.q('[data-menu]'); if (mb) mb.onclick = () => o.menue(ctx); if (o.nachSchirm) o.nachSchirm(ctx);
    const sc = o.scroller || host; if (sc.scrollTo) sc.scrollTo(0, 0); if (!probe) window.scrollTo(0, 0);
    return ctx.q('main');
  };
  ctx.lage = v => { const sc = o.scroller || host; if (!v) return [sc.scrollTop || 0, probe ? 0 : window.scrollY]; if (sc.scrollTo) sc.scrollTo(0, v[0]); if (!probe) window.scrollTo(0, v[1]); };
  ctx.meldung = t => { let m = ctx.q('.meld'); if (!m) { m = document.createElement('div'); m.className = 'meld'; m.setAttribute('role', 'status'); host.appendChild(m); } m.textContent = t; m.classList.add('da'); clearTimeout(ctx._m); ctx._m = setTimeout(() => m.classList.remove('da'), 3600); };
  ctx.frage = (titel, html, knoepfe, bind) => { const d = document.createElement('div'); d.className = 'decke'; d.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="${esc(titel)}"><h3>${esc(titel)}</h3>${html}<div class="reihe">${knoepfe.map((k, i) => `<button class="k ${k.pri ? 'pri' : ''}" data-k="${i}">${esc(k.t)}</button>`).join('')}</div></div>`; host.appendChild(d); const zu = () => d.remove(); d.onclick = e => { if (e.target === d) zu(); }; d.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = knoepfe[+b.dataset.k]; if (!k.fn || k.fn(d) !== false) zu(); }); if (bind) bind(d, zu); const f = d.querySelector('button,input,textarea'); if (f) f.focus(); return d; };
  /* Lernzeit: zählt nur, solange geübt wird und die Seite sichtbar ist */
  ctx.lernzeit = () => { let t = Date.now(); const iv = setInterval(() => { const j = Date.now(); if (document.visibilityState === 'visible' && j - t < 40000) { const k = tagIso(); ctx.s.zeit = ctx.s.zeit || {}; ctx.s.zeit[k] = Math.round((ctx.s.zeit[k] || 0) + (j - t) / 1000); ctx.sichern(); } t = j; }, 10000); ctx.spaeter(() => clearInterval(iv)); };
  ctx.zeitGesamt = () => Object.values(ctx.s.zeit || {}).reduce((a, b) => a + b, 0);
  const start = () => { const a = LA.arten[paket.art]; if (!a) { ctx.schirm('<p>Diese Lernapp kann hier nicht geöffnet werden.</p>'); return; } a(ctx); };
  ctx.start = start; ctx.thema(); start();
  return {ctx, schliessen() { ctx.raeumeAuf(); host.innerHTML = ''; }};
};

/* ---------- Fragerunde: zeigt Fragen nacheinander, gibt Rückmeldung, wiederholt Fehler ---------- */
/* frage: {zeichne(el, fertig)}; fertig({ok: 'ja'|'fast'|'nein', html, info}) */
LA.runde = (ctx, {titel, fragen, zurueck, sek = 0, wiederholen = true, schnell = false, ende, leiste, naechste, stopp}) => {
  const offen = fragen.slice(); const erg = []; let serie = 0; let n = 0, ges = offen.length, aus = false; const t0 = Date.now();
  const main = ctx.schirm(`<div class="lauf"><i></i></div><div class="lauf-t"><span id="r-n"></span><span id="r-u"></span></div>${leiste ? '<div id="r-l"></div>' : ''}<div id="r-f"></div><div id="r-r" aria-live="polite"></div>`, {titel, zurueck});
  ctx.lernzeit();
  const schluss = () => { if (aus || !main.isConnected) return; aus = true; ende({erg, dauer: (Date.now() - t0) / 1000}); };
  if (sek) { const iv = setInterval(() => { const r = sek - (Date.now() - t0) / 1000; const u = ctx.q('#r-u'); if (u) u.textContent = mmss(r); if (r <= 0) { clearInterval(iv); schluss(); } }, 250); ctx.spaeter(() => clearInterval(iv)); }
  const zeige = () => {
    if (aus || !main.isConnected) return; // Spiel wurde inzwischen verlassen
    if (stopp && stopp(erg)) { schluss(); return; } // z. B. Boss Battle: keine Herzen mehr
    if (!offen.length && naechste) { const m = naechste(erg); if (m && m.length) { offen.push(...m); ges += m.length; } }
    if (!offen.length) { schluss(); return; }
    const f = offen.shift(); n++;
    main.querySelector('.lauf i').style.width = (naechste || sek ? 100 * Math.min(1, (Date.now() - t0) / 1000 / (sek || 300)) : 100 * (n - 1) / ges) + '%';
    ctx.q('#r-n').textContent = naechste || sek ? `Aufgabe ${n}` : `${n} von ${ges}`;
    if (leiste) ctx.q('#r-l').innerHTML = leiste(erg);
    const el = document.createElement('div'); el.className = 'frage'; ctx.q('#r-f').replaceChildren(el); const rm = ctx.q('#r-r'); rm.innerHTML = '';
    let fertig = false;
    f.zeichne(el, r => {
      if (fertig || aus) return; fertig = true; erg.push(Object.assign({frage: f}, r)); serie = r.ok === 'ja' ? serie + 1 : 0;
      if (wiederholen && r.ok === 'nein' && !f.nochmal) { f.nochmal = true; offen.splice(Math.min(3, offen.length), 0, f); ges++; }
      if (leiste) ctx.q('#r-l').innerHTML = leiste(erg, r);
      if (schnell && r.ok === 'ja') { el.classList.add('gut'); setTimeout(zeige, 260); return; }
      rm.innerHTML = `<div class="rueck ${r.ok}"><i class="rz">${icon(r.ok === 'nein' ? 'nochmal' : 'haken')}</i><div><b>${r.titel ? esc(r.titel) : r.ok === 'ja' ? zufall(['Richtig.', 'Stimmt.', 'Genau.']) : r.ok === 'fast' ? 'Fast richtig.' : 'Noch nicht.'}</b>${serie >= 3 ? `<span class="serie">${serie} in Folge</span>` : ''}${r.html || ''}</div><button class="k pri" id="r-w">Weiter</button></div>`;
      const w = ctx.q('#r-w'); w.onclick = zeige; w.focus({preventScroll: true}); rm.scrollIntoView({block: 'nearest', behavior: 'smooth'});
      const ta = e => { if (e.key === 'Enter' && document.activeElement === w) return; };
      rm.onkeydown = ta;
    });
  };
  zeige();
};

/* ---------- Bausteine ---------- */
/* Auswahl aus mehreren Antworten (eine richtige) */
LA.wahl = (el, {kopf = '', optionen, richtig, html = x => esc(x), klasse = '', cb}) => {
  el.innerHTML = `${kopf}<div class="opts ${klasse}">${optionen.map((x, i) => `<button class="opt" data-i="${i}">${html(x)}</button>`).join('')}</div>`;
  const bs = [...el.querySelectorAll('.opt')];
  bs.forEach(b => b.onclick = () => { const i = +b.dataset.i; const ok = optionen[i] === richtig; bs.forEach(x => { x.disabled = true; if (optionen[+x.dataset.i] === richtig) x.classList.add('gut'); }); if (!ok) b.classList.add('schlecht'); cb(ok, optionen[i]); });
};
/* Teile in die richtige Reihenfolge tippen */
LA.reihe = (el, {kopf = '', teile, loesung, klasse = '', trenner = ' ', cb}) => {
  const l = teile.map((t, i) => ({t, i})); let m = misch(l); if (l.length > 2) for (let k = 0; k < 6 && m.map(x => x.t).join('\u0001') === teile.join('\u0001'); k++) m = misch(l);
  const g = [];
  el.innerHTML = `${kopf}<div class="bahn ${klasse}" aria-label="Deine Antwort"></div><div class="vorrat ${klasse}"></div><div class="reihe mitte"><button class="k" data-neu>Zurücksetzen</button><button class="k pri" data-ok disabled>Prüfen</button></div>`;
  const ba = el.querySelector('.bahn'), vo = el.querySelector('.vorrat'), ok = el.querySelector('[data-ok]'); let zu = false;
  const mal = () => { ba.innerHTML = g.map((x, i) => `<button class="teil" data-g="${i}">${esc(x.t)}</button>`).join('') || '<span class="leise">Tippe die Teile in der richtigen Reihenfolge an.</span>'; vo.innerHTML = m.map((x, i) => `<button class="teil" data-v="${i}" ${g.includes(x) ? 'disabled' : ''}>${esc(x.t)}</button>`).join(''); ok.disabled = g.length !== m.length; };
  el.onclick = e => { const b = e.target.closest('button'); if (!b || zu) return; if (b.dataset.v !== undefined) g.push(m[+b.dataset.v]); else if (b.dataset.g !== undefined) g.splice(+b.dataset.g, 1); else if (b.dataset.neu !== undefined) g.length = 0; else if (b.dataset.ok !== undefined) { zu = true; const a = g.map(x => x.t); const soll = loesung || teile; const richtig = a.join('\u0001') === soll.join('\u0001') || a.join(trenner) === soll.join(trenner); [...ba.children].forEach((c, i) => c.classList.add(a[i] === soll[i] ? 'gut' : 'schlecht')); ok.remove(); el.querySelector('[data-neu]').remove(); cb(richtig, a); return; } mal(); };
  mal();
};
/* Paare durch Antippen verbinden */
LA.paare = (el, {kopf = '', paare, cb, jedes}) => {
  const L = misch(paare.map((p, i) => [p[0], i])), R = misch(paare.map((p, i) => [p[1], i])); let a = null, fehler = 0, da = 0; const falsch = new Set();
  el.innerHTML = `${kopf}<div class="paare"><div>${L.map(([t, i]) => `<button class="teil" data-s="l" data-i="${i}">${esc(t)}</button>`).join('')}</div><div>${R.map(([t, i]) => `<button class="teil" data-s="r" data-i="${i}">${esc(t)}</button>`).join('')}</div></div>`;
  el.onclick = e => {
    const b = e.target.closest('.teil'); if (!b || b.disabled) return;
    if (!a || a.dataset.s === b.dataset.s) { if (a) a.classList.remove('an'); a = a === b ? null : b; if (a) a.classList.add('an'); return; }
    const gl = a.dataset.i === b.dataset.i || paare[+a.dataset.i][a.dataset.s === 'l' ? 1 : 0] === paare[+b.dataset.i][a.dataset.s === 'l' ? 1 : 0];
    const li = +(a.dataset.s === 'l' ? a : b).dataset.i; const x = a; a = null; x.classList.remove('an');
    if (gl) { [x, b].forEach(y => { y.disabled = true; y.classList.add('gut'); }); da++; if (jedes) jedes(li, true); if (da === paare.length) cb(fehler, [...falsch]); }
    else { fehler++; falsch.add(li); if (jedes) jedes(li, false); [x, b].forEach(y => { y.classList.add('schlecht'); setTimeout(() => y.classList.remove('schlecht'), 500); }); }
  };
};
/* Schreib- und Zeichenfläche für Finger, Maus und Apple Pencil */
LA.flaeche = (el, {striche = [], linien = false, hoch = 260, muster = '', aendern, farben = false} = {}) => {
  const Z = {striche, stift: 4, radieren: false, farbe: '', muster: false};
  el.innerHTML = `<div class="fl"><canvas style="height:${hoch}px" aria-label="Schreibfläche"></canvas></div><div class="reihe mitte fl-w">${[[2.5, 'Dünn'], [4, 'Mittel'], [8, 'Dick']].map(([d, t]) => `<button class="chip ${d === 4 ? 'an' : ''}" data-d="${d}" aria-label="Stift ${t}"><i style="width:${d * 2}px;height:${d * 2}px"></i></button>`).join('')}${farben ? ['', '#d0342c', '#1f8a4c'].map(f => `<button class="chip ${f ? '' : 'an'}" data-f="${f}" aria-label="Farbe"><i style="width:16px;height:16px;${f ? 'background:' + f : ''}"></i></button>`).join('') : ''}<button class="chip" data-r>Radierer</button><button class="chip" data-u>Rückgängig</button><button class="chip" data-n>Neu</button><button class="chip ${linien ? 'an' : ''}" data-l>Linien</button></div>`;
  const cv = el.querySelector('canvas'), cx = cv.getContext('2d'); let w = 0, h = 0, akt = null, pen = false, zug = 0;
  const mal = () => {
    cx.clearRect(0, 0, cv.width, cv.height); const st = getComputedStyle(cv); const tinte = st.color; const k = cv.width / Math.max(1, w); cx.save(); cx.scale(k, k);
    if (linien) { cx.strokeStyle = st.getPropertyValue('border-bottom-color'); cx.lineWidth = 1; const r = Math.max(1, Math.round(h / 130)); const s = h / r; for (let i = 0; i < r; i++) [.28, .52, .76].forEach((y, j) => { cx.setLineDash(j === 2 ? [] : [5, 5]); cx.beginPath(); cx.moveTo(8, s * (i + y)); cx.lineTo(w - 8, s * (i + y)); cx.stroke(); }); cx.setLineDash([]); }
    if (Z.muster && muster) { let g = Math.min(72, h * .34); const ff = 'ui-rounded,"Comic Sans MS",system-ui'; cx.font = `500 ${g}px ${ff}`; while (g > 16 && cx.measureText(muster).width > w - 30) { g -= 2; cx.font = `500 ${g}px ${ff}`; } cx.globalAlpha = .28; cx.fillStyle = st.getPropertyValue('--f') || tinte; cx.textAlign = 'center'; cx.fillText(muster, w / 2, h * .76); cx.globalAlpha = 1; }
    cx.lineCap = cx.lineJoin = 'round';
    Z.striche.forEach(s => { cx.globalCompositeOperation = s.r ? 'destination-out' : 'source-over'; cx.strokeStyle = s.f || tinte; cx.lineWidth = s.r ? 26 : s.d; const p = s.p; cx.beginPath(); cx.moveTo(p[0] * w, p[1] * h); if (p.length < 4) cx.lineTo(p[0] * w + .1, p[1] * h); for (let i = 2; i < p.length; i += 2) { const mx = (p[i - 2] + p[i]) / 2 * w, my = (p[i - 1] + p[i + 1]) / 2 * h; cx.quadraticCurveTo(p[i - 2] * w, p[i - 1] * h, mx, my); } if (p.length >= 4) cx.lineTo(p[p.length - 2] * w, p[p.length - 1] * h); cx.stroke(); });
    cx.globalCompositeOperation = 'source-over'; cx.restore();
  };
  const mass = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; w = r.width; h = r.height; const k = Math.min(2.5, window.devicePixelRatio || 1); cv.width = w * k; cv.height = h * k; mal(); };
  const ro = new ResizeObserver(mass); ro.observe(cv); mass();
  const pt = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 2000) / 2000, Math.round((e.clientY - r.top) / r.height * 2000) / 2000]; };
  cv.onpointerdown = e => { if (e.pointerType === 'pen') pen = true; if (pen && e.pointerType === 'touch') return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetisch */ } akt = {d: Z.stift, p: pt(e)}; if (Z.farbe) akt.f = Z.farbe; if (Z.radieren) akt.r = 1; Z.striche.push(akt); mal(); };
  cv.onpointermove = e => { if (!akt) return; e.preventDefault(); const c = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (c.length ? c : [e]).forEach(x => akt.p.push(...pt(x))); if (!zug) zug = requestAnimationFrame(() => { zug = 0; mal(); }); };
  cv.onpointerup = cv.onpointercancel = () => { if (!akt) return; akt = null; mal(); if (aendern) aendern(Z.striche); };
  el.querySelector('.fl-w').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.d) { Z.stift = +d.d; Z.radieren = false; } else if (d.f !== undefined) { Z.farbe = d.f; Z.radieren = false; } else if (d.r !== undefined) Z.radieren = !Z.radieren; else if (d.u !== undefined) Z.striche.pop(); else if (d.n !== undefined) Z.striche.length = 0; else if (d.l !== undefined) { linien = !linien; b.classList.toggle('an', linien); } el.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('an', +x.dataset.d === Z.stift && !Z.radieren)); el.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('an', x.dataset.f === Z.farbe)); el.querySelector('[data-r]').classList.toggle('an', Z.radieren); mal(); if (aendern && (d.u !== undefined || d.n !== undefined)) aendern(Z.striche); };
  return {get striche() { return Z.striche; }, muster(an) { Z.muster = an; mal(); }, leer: () => !Z.striche.length, ende: () => ro.disconnect()};
};
/* Gespeicherte Striche als kleines Bild zeigen */
LA.strichBild = (striche, hoch = 150) => `<svg class="skizze" viewBox="0 0 600 300" preserveAspectRatio="none" style="height:${hoch}px">${arr(striche).filter(s => !s.r).map(s => `<polyline points="${s.p.reduce((a, v, i) => a + (i % 2 ? ',' + (v * 300).toFixed(1) + ' ' : (v * 600).toFixed(1)), '')}" fill="none" stroke="${/^#[0-9a-f]{3,8}$/i.test(s.f || '') ? s.f : 'currentColor'}" stroke-width="${+s.d || 3}" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;

/* ---------- Aufgaben (ExamLab und CreativeLab) ---------- */
const AFB = {1: 'Wiedergeben', 2: 'Anwenden', 3: 'Beurteilen'};
const diagramm = d => { const w = arr(d && d.werte).filter(x => x && x.l !== undefined); if (!w.length) return ''; const m = Math.max(...w.map(x => Number(x.w) || 0), 1); return `<figure class="dia"><figcaption>${esc(d.titel || '')}</figcaption>${w.map(x => `<div><span>${esc(x.l)}</span><i><b style="width:${Math.max(1, 100 * (Number(x.w) || 0) / m)}%"></b></i><em>${esc(x.w)}${d.einheit ? ' ' + esc(d.einheit) : ''}</em></div>`).join('')}</figure>`; };
LA.diagramm = diagramm; LA.AFB = AFB;
const bildHtml = a => /^data:image\/(jpeg|png|webp);base64,/.test(a.bild || '') ? `<img class="abb" src="${esc(a.bild)}" alt="${esc(a.bildAlt || 'Abbildung zur Aufgabe')}">` : '';
/* Zeichnet eine Aufgabe. cb({punkte, max, ok}) nach der Auswertung. still: ohne Rückmeldung, liefert auswerten() */
LA.aufgabe = (el, a, {cb, still: st = false, hilfen = true} = {}) => {
  const max = Number(a.punkte) || (a.typ === 'frei' ? 4 : 2); let antwort = null, fertig = false, kiLos = null;
  const kopf = `<div class="auf-k">${a.afb ? `<span class="marke">${esc(AFB[a.afb] || '')}</span>` : ''}${st ? `<span class="marke">${max} Punkte</span>` : ''}</div><div class="stell">${md(a.frage)}</div>${bildHtml(a)}${diagramm(a.diagramm)}`;
  el.innerHTML = `${kopf}<div class="auf"></div>${hilfen && !st && arr(a.hilfen).filter(Boolean).length ? `<div class="hilfen"></div><button class="k hk tp">${LA.birne()}<span>Tipp</span></button>` : ''}<div class="auf-r" aria-live="polite"></div>`;
  const b = el.querySelector('.auf'), r = el.querySelector('.auf-r');
  const zeigWeiter = () => { const z = el.nextElementSibling; if (!st && z && z.id === 'aw') z.scrollIntoView({block: 'nearest', behavior: 'smooth'}); };
  const hk = el.querySelector('.hk'); if (hk) { let i = 0; const h = arr(a.hilfen).filter(Boolean); hk.onclick = () => { el.querySelector('.hilfen').insertAdjacentHTML('beforeend', `<div class="tp-b">${LA.birne('rede hopp')}<div><p>${inline(h[i])}</p></div></div>`); if (++i >= h.length) hk.remove(); else hk.querySelector('span').textContent = 'Noch ein Tipp'; }; }
  const melde = (p, html = '') => { if (fertig) return; fertig = true; if (hk) hk.remove(); const ok = p >= max * .99 ? 'ja' : p > 0 ? 'fast' : 'nein'; r.innerHTML = `<div class="rueck ${ok}"><i class="rz">${icon(ok === 'nein' ? 'nochmal' : 'haken')}</i><div><b>${ok === 'ja' ? 'Richtig.' : ok === 'fast' ? 'Teilweise richtig.' : 'Noch nicht richtig.'}</b>${html}${a.loesung && a.typ !== 'frei' ? `<div>${md(a.loesung)}</div>` : ''}${a.erkl ? `<div>${md(a.erkl)}</div>` : ''}</div></div>`; if (cb) cb({punkte: Math.round(p * 2) / 2, max, ok}); zeigWeiter(); };
  let aus = () => melde(0);
  const knopf = (t = 'Prüfen') => { if (st) return; const k = document.createElement('button'); k.className = 'k pri'; k.textContent = t; k.onclick = () => { if (!aus.geht || aus.geht()) { k.remove(); const h = b.parentNode && b.parentNode.querySelector('.leer-hinweis'); if (h) h.remove(); aus(); return; } /* noch nichts gewählt: sichtbar sagen, statt nichts zu tun */ k.classList.remove('wackel'); void k.offsetWidth; k.classList.add('wackel'); if (!k.nextElementSibling || !k.nextElementSibling.classList.contains('leer-hinweis')) k.insertAdjacentHTML('afterend', '<p class="leise leer-hinweis" role="status">Wähle oder schreib zuerst eine Antwort.</p>'); }; b.after(k); return k; };
  if (a.typ === 'mc') {
    const o = misch(arr(a.optionen)); const mehr = o.filter(x => x.ok).length > 1; const an = new Set();
    b.innerHTML = `${mehr ? '<p class="leise">Mehrere Antworten sind richtig.</p>' : ''}<div class="opts eins">${o.map((x, i) => `<button class="opt" data-i="${i}" aria-pressed="false">${inline(x.t)}</button>`).join('')}</div>`;
    const bs = [...b.querySelectorAll('.opt')]; bs.forEach((x, i) => x.onclick = () => { if (fertig) return; if (!mehr) { an.clear(); bs.forEach(y => y.classList.remove('an')); } an.has(i) ? an.delete(i) : an.add(i); x.classList.toggle('an', an.has(i)); bs.forEach((y, j) => y.setAttribute('aria-pressed', an.has(j))); if (!mehr && !st) aus(); });
    aus = () => { const gut = o.filter(x => x.ok).length || 1; let p = 0; o.forEach((x, i) => { if (an.has(i)) p += x.ok ? 1 : -1; bs[i].disabled = true; if (x.ok) bs[i].classList.add('gut'); else if (an.has(i)) bs[i].classList.add('schlecht'); }); const e = [...an].filter(i => !o[i].ok && o[i].erkl).map(i => `<div>${inline(o[i].erkl)}</div>`).join(''); melde(Math.max(0, p / gut) * max, e); };
    aus.geht = () => an.size > 0; if (mehr) knopf();
  } else if (a.typ === 'luecke') {
    const L = []; b.innerHTML = `<div class="lt">${esc(a.text || '').replace(/\[\[(.+?)\]\]/g, (m, x) => { L.push(x.replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').split('|').map(y => y.trim())); return `<input class="lk" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Lücke ${L.length}" size="${Math.max(6, Math.min(24, x.split('|')[0].length + 2))}">`; }).replace(/\n/g, '<br>')}</div>${a.wortspeicher ? `<p class="speicher">${misch(L.map(x => x[0])).map(x => `<span>${esc(x)}</span>`).join('')}</p>` : ''}`;
    const is = [...b.querySelectorAll('.lk')];
    aus = () => { let p = 0; is.forEach((x, i) => { const k = kurz(x.value, L[i]); x.disabled = true; x.classList.add(k ? 'gut' : 'schlecht'); if (k) p++; if (k < 2) x.insertAdjacentHTML('afterend', `<b class="soll">${esc(L[i][0])}</b>`); }); melde(max * p / Math.max(1, L.length)); };
    aus.geht = () => is.some(x => x.value.trim()); knopf();
  } else if (a.typ === 'zuordnen') {
    if (st) { const re = misch(arr(a.paare).map(p => p[1])); b.innerHTML = `<div class="zo">${arr(a.paare).map(p => `<label><span>${inline(p[0])}</span><select><option value="">wählen</option>${re.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>`).join('')}</div>`; aus = () => { let p = 0; [...b.querySelectorAll('select')].forEach((s, i) => { s.disabled = true; const ok = s.value === a.paare[i][1]; s.classList.add(ok ? 'gut' : 'schlecht'); if (ok) p++; else s.insertAdjacentHTML('afterend', `<b class="soll">${esc(a.paare[i][1])}</b>`); }); melde(max * p / Math.max(1, arr(a.paare).length)); }; }
    else LA.paare(b, {paare: arr(a.paare), cb: (f, l) => melde(max * Math.max(0, 1 - l.length / a.paare.length), f ? `<p>${f} ${f === 1 ? 'Fehlversuch' : 'Fehlversuche'}.</p>` : '')});
  } else if (a.typ === 'sortieren') {
    const soll = arr(a.folge);
    if (st) { let l = misch(soll); const mal = () => { b.innerHTML = `<ol class="so">${l.map((x, i) => `<li><span>${inline(x)}</span><button class="rund" data-a="${i}" aria-label="Nach oben" ${i ? '' : 'disabled'}>↑</button><button class="rund" data-b="${i}" aria-label="Nach unten" ${i < l.length - 1 ? '' : 'disabled'}>↓</button></li>`).join('')}</ol>`; }; mal(); b.onclick = e => { const x = e.target.closest('button'); if (!x || fertig) return; const i = +(x.dataset.a ?? x.dataset.b), j = x.dataset.a !== undefined ? i - 1 : i + 1; [l[i], l[j]] = [l[j], l[i]]; mal(); }; aus = () => { const p = l.filter((x, i) => x === soll[i]).length; [...b.querySelectorAll('li')].forEach((x, i) => x.classList.add(l[i] === soll[i] ? 'gut' : 'schlecht')); b.querySelectorAll('button').forEach(x => x.remove()); melde(max * p / Math.max(1, soll.length), `<ol>${soll.map(x => `<li>${inline(x)}</li>`).join('')}</ol>`); }; }
    else LA.reihe(b, {teile: soll, klasse: 'hoch', cb: (ok, x) => melde(max * (ok ? 1 : x.filter((y, i) => y === soll[i]).length / soll.length), ok ? '' : `<ol>${soll.map(y => `<li>${inline(y)}</li>`).join('')}</ol>`)});
  } else { // offene Aufgabe: angeleitete Selbstkontrolle, keine automatische Bewertung
    /* Claude-Fassung: Claude prüft die Kriterien, hakt Erfülltes vor und gibt einen nächsten Schritt. Die Person entscheidet selbst. */
    const kiKnopf = text => {
      const L = window.LL; if (!L || !L.claude || !L.ki || !L.ki.bewerten || String(text || '').trim().length < 8) return;
      const m = r.querySelector('.muster'); if (!m) return;
      m.querySelector('h4').insertAdjacentHTML('afterend', `<button class="k ki-bk">${LA.birne()}<span>Claude bewertet deine Antwort</span></button>`);
      const kb = m.querySelector('.ki-bk'); const altHinweis = m.querySelector('.ki-bk ~ p.leise');
      kiLos = async () => {
        if (!kb.isConnected || kb.disabled) return; kb.disabled = true; kb.querySelector('span').textContent = 'Claude liest deine Antwort …';
        const v = await L.ki.bewerten(a, text);
        if (!v) { kb.disabled = false; kb.querySelector('span').textContent = 'Noch einmal versuchen'; return; }
        const NAME = {erfuellt: 'erfüllt', teilweise: 'teilweise', fehlt: 'fehlt'};
        /* Ohne Erwartungshorizont hat Claude die Kriterien selbst festgelegt: Abhakliste damit ersetzen */
        if (v.ohneKriterien) { const alt = [...r.querySelectorAll('.hk-z')]; alt[0].insertAdjacentHTML('beforebegin', v.kriterien.map((k, i) => `<label class="hk-z"><input type="checkbox" data-c="${i}"><span>${inline(k.text)}</span></label>`).join('')); alt.forEach(x => x.remove()); }
        const cs = [...r.querySelectorAll('[data-c]')];
        v.kriterien.forEach((k, i) => { const c = cs[i]; if (!c || c.disabled) return; c.checked = k.urteil === 'erfuellt'; const z = c.closest('.hk-z');
          z.classList.add('ki-' + k.urteil); z.insertAdjacentHTML('afterend', `<div class="ki-krit ki-${k.urteil}"><b>${NAME[k.urteil]}</b>${k.beleg ? ` <q>${esc(k.beleg)}</q>` : ''}${k.hinweis ? `<span>${inline(k.hinweis)}</span>` : ''}</div>`); });
        if (altHinweis) altHinweis.remove();
        kb.outerHTML = `<div class="ki-bew"><p class="leise klein">Claude hat vorab angehakt, was erfüllt ist. Prüf es und ändere, was nicht stimmt.</p>${v.staerke ? `<p><b>Gut:</b> ${inline(v.staerke)}</p>` : ''}${v.fachsprache ? `<p><b>Fachlich:</b> ${inline(v.fachsprache)}</p>` : ''}${v.schritt ? `<p><b>Nächster Schritt:</b> ${inline(v.schritt)}</p>` : ''}</div>`;
        if (v.muster) { const d = m.querySelector('details'); const h = `<details class="ki-muster" open><summary>Musterlösung von Claude</summary>${md(v.muster)}</details>`; if (d) d.insertAdjacentHTML('afterend', h); else m.querySelector('[data-sk]').insertAdjacentHTML('beforebegin', h); }
      };
      kb.onclick = kiLos;
    };
    b.innerHTML = '<textarea rows="6" aria-label="Deine Antwort" placeholder="Schreibe deine Antwort hier oder in dein Heft."></textarea>'; const t = b.querySelector('textarea');
    aus = () => { antwort = t.value; t.readOnly = true; const k = arr(a.kriterien).filter(Boolean); r.innerHTML = `<div class="muster"><h4>Vergleiche selbst</h4><p class="leise">Offene Antworten kann die App nicht bewerten. Hake ehrlich ab, was in deiner Antwort vorkommt.</p>${k.length ? k.map((x, i) => `<label class="hk-z"><input type="checkbox" data-c="${i}"><span>${inline(x)}</span></label>`).join('') : '<label class="hk-z"><input type="checkbox" data-c="0"><span>Meine Antwort enthält die wichtigsten Punkte der Musterlösung.</span></label>'}<details ${st ? '' : 'open'}><summary>Musterlösung</summary>${md(a.loesung)}</details><button class="k pri" data-sk>Auswertung übernehmen</button></div>`;
      kiKnopf(antwort);
      r.querySelector('[data-sk]').onclick = e => { const c = [...r.querySelectorAll('[data-c]')]; const p = max * c.filter(x => x.checked).length / c.length; c.forEach(x => x.disabled = true); e.target.remove(); if (fertig) return; fertig = true; if (hk) hk.remove(); if (cb) cb({punkte: Math.round(p * 2) / 2, max, ok: p >= max * .99 ? 'ja' : p >= max * .4 ? 'fast' : 'nein', selbst: true}); zeigWeiter(); }; };
    knopf('Mit der Musterlösung vergleichen');
  }
  return {auswerten: () => aus(), max, frei: !['mc', 'luecke', 'zuordnen', 'sortieren'].includes(a.typ), kiBewerten: () => typeof kiLos === 'function' ? kiLos() : null};
};
/* Ring für den Fortschritt */
LA.ring = (p, t = '') => `<div class="ring" style="--p:${Math.round(p * 100)}" role="img" aria-label="${Math.round(p * 100)} Prozent"><b>${Math.round(p * 100)}<small>%</small></b>${t ? `<span>${esc(t)}</span>` : ''}</div>`;
}
