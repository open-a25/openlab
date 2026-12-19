/* OpenLab – Sprache der Oberfläche: Deutsch, English, Français.
   Die App ist auf Deutsch geschrieben. Für Englisch und Französisch übersetzt diese Datei die sichtbaren Texte,
   sobald sie auf dem Bildschirm erscheinen (Wörterbücher in js/sprache-en.js und js/sprache-fr.js).
   Eigene Inhalte (Karten, Fragen, Material, Eingaben) werden nie übersetzt: Bereiche mit translate="no",
   Eingabefelder, Code und Formeln bleiben, wie sie sind. */
'use strict';
(() => {
  const LL = window.LL;
  const SPRACHEN = {de: {name: 'Deutsch', loc: 'de-DE'}, en: {name: 'English', loc: 'en-GB'}, fr: {name: 'Français', loc: 'fr-FR'}};
  const SCHLUESSEL = 'openlab-sprache';
  const erste = () => { const n = (navigator.languages || [navigator.language || 'de']).map(x => String(x).slice(0, 2).toLowerCase()).find(x => SPRACHEN[x]); return n || 'de'; };
  let spr = 'de'; try { spr = localStorage.getItem(SCHLUESSEL) || erste(); } catch (e) { spr = erste(); }
  if (!SPRACHEN[spr]) spr = 'de';
  LL.UI_SPRACHEN = SPRACHEN; /* nicht LL.SPRACHEN: das ist die Liste der Lernsprachen (kern.js) */
  LL.sprache = spr;
  LL.loc = () => SPRACHEN[LL.sprache].loc;
  LL.setzeSprache = s => { if (!SPRACHEN[s]) return; try { localStorage.setItem(SCHLUESSEL, s); } catch (e) { /* egal */ } location.reload(); };
  document.documentElement.lang = spr;
  /* Auswahl als Chips; Namen der Sprachen bleiben in ihrer eigenen Sprache */
  LL.sprachChips = () => `<div class="schalter-reihe" role="radiogroup" aria-label="Sprache · Language · Langue" translate="no">${Object.entries(SPRACHEN).map(([k, v]) => `<button class="chip" role="radio" lang="${k}" data-ui-sprache="${k}" aria-checked="${k === LL.sprache}" aria-pressed="${k === LL.sprache}">${v.name}</button>`).join('')}</div>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-ui-sprache]'); if (b && b.dataset.uiSprache !== LL.sprache) LL.setzeSprache(b.dataset.uiSprache); });
  LL.WOERTER = LL.WOERTER || {};

  /* ---------- Übersetzen eines Textes ---------- */
  const cache = new Map();
  let muster = null;
  const baueMuster = () => {
    const w = LL.WOERTER[spr] || {};
    muster = Object.keys(w).filter(k => k.includes('{}')).map(k => {
      const teile = k.split('{}').map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      return {re: new RegExp('^' + teile.join('(.*?)') + '$', 's'), ziel: w[k], fest: k.replace(/\{\}/g, '').length};
    }).filter(m => m.fest >= 2).sort((a, b) => b.fest - a.fest);
  };
  /* Mehrzahl im Wörterbuch: {{eins|mehrere}} richtet sich nach der letzten Zahl davor, {{2:eins|mehrere}} nach dem 2. Platzhalter */
  const regeln = {};
  const mehrzahlForm = (n, a, b) => { const r = regeln[spr] || (regeln[spr] = new Intl.PluralRules(SPRACHEN[spr].loc)); return r.select(n) === 'one' ? a : b; };
  const zahlAus = x => { const m = String(x).match(/(\d+(?:[.,]\d+)?)(?!.*\d)/s); return m ? parseFloat(m[1].replace(',', '.')) : NaN; };
  const formen = (text, werte = []) => !text.includes('{{') ? text : text.replace(/\{\{(?:(\d+):)?([^|{}]*)\|([^{}]*)\}\}/g, (all, i, a, b, pos, ganz) => {
    const n = i ? zahlAus(werte[+i - 1]) : zahlAus(ganz.slice(0, pos)); return isNaN(n) ? b : mehrzahlForm(n, a, b);
  });
  const kern = (t, tiefe, streng) => {
    const w = LL.WOERTER[spr]; if (!w) return t;
    if (Object.prototype.hasOwnProperty.call(w, t)) return formen(w[t]);
    if (!streng && cache.has(t)) return cache.get(t);
    let erg = t;
    if (tiefe < 3 && /[A-Za-zÄÖÜäöüß]{2}/.test(t)) {
      if (!muster) baueMuster();
      for (const m of muster) {
        const x = t.match(m.re); if (!x) continue;
        /* kurze Muster wie „{} bis {}“ nicht mitten in ganze Sätze greifen lassen */
        if (m.fest < 0.4 * t.length && x.slice(1).some(v => v.length > 60 || /[.,;:!?]/.test(v))) continue;
        const werte = x.slice(1).map(v => rand(v, tiefe + 1)); let i = 0;
        erg = formen(m.ziel.replace(/\{\}/g, () => werte[i++] ?? ''), werte); break;
      }
      if (streng) return erg;
      if (erg === t && t.includes(' · ')) erg = t.split(' · ').map(x => kern(x, tiefe + 1)).join(' · ');
      if (erg === t && /[.!?]\s+\S/.test(t)) { const satz = t.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ0-9„"(])/); if (satz.length > 1) erg = satz.map(x => kern(x, tiefe + 1)).join(' '); }
      if (erg === t && t.includes(' → ') && t.length < 80) erg = t.split(' → ').map(x => kern(x, tiefe + 1)).join(' → ');
      if (erg === t && / – /.test(t) && t.length < 60) erg = t.split(' – ').map(x => kern(x, tiefe + 1)).join(' – ');
      if (erg === t) { const z = t.match(/^([\d.,]+\s+)(\S.*)$/s); if (z) { const roh = w[z[2]]; let r = typeof roh === 'string' && roh.includes('{{') ? formen(z[1] + roh).slice(z[1].length) : kern(z[2], tiefe + 1); if (r !== z[2]) { if (/^[A-ZÀ-Ý][a-zà-ÿ]/.test(r) && /^[A-ZÄÖÜ][a-zäöüß]+( [a-zäöüß]+)*$/.test(z[2])) r = r[0].toLowerCase() + r.slice(1); erg = z[1] + r; } } }
    }
    if (cache.size < 5000) cache.set(t, erg);
    return erg;
  };
  /* übersetzt mit Rand (Leerzeichen, Trennpunkte) */
  const rand = (v, tiefe) => { const m = v.match(/^([\s·]*)([\s\S]*?)([\s·]*)$/); return m[2] ? m[1] + kern(m[2].replace(/\s+/g, ' '), tiefe) + m[3] : v; };
  /* übersetzt einen Text; Leerzeichen am Rand bleiben erhalten */
  LL.tr = s => {
    if (spr === 'de' || s == null) return s;
    const str = String(s); const m = str.match(/^([\s·]*)([\s\S]*?)([\s·]*)$/);
    if (!m[2]) return str;
    const innen = m[2].replace(/\s+/g, ' ');
    const r = kern(innen, 0);
    return r === innen ? str : m[1] + r + m[3];
  };
  LL.beobachteSprache = () => {};
  if (spr === 'de') return;

  /* ---------- Bildschirm übersetzen ---------- */
  const NIE = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'INPUT', 'OPTION-ROH', 'NOSCRIPT']);
  const ATTR = ['placeholder', 'aria-label', 'title', 'alt'];
  /* Klassen, in denen eigene Lerninhalte stehen (Karten, Fragen, Antworten, Wortlisten) */
  const INHALT = ['frage-text', 'kk-text', 'kk-satz', 'reihe-kn', 'sort-chip', 'option', 'antwort', 'loesung-text', 'aufg-text', 'seite-text', 'lc-text', 'wortliste', 'kachel', 'z-karte', 'stich-liste', 'begriff'];
  /* nur in der Lernwelt (Shadow-DOM): dort heißen Inhaltsbereiche so; in der App gibt es gleichnamige Bedienklassen */
  const INHALT_LW = ['opts', 'bahn', 'vorrat', 'paare', 'gross', 'lsg', 'lkarte', 'vliste', 'memo', 'pt-l', 'pt-s', 'stell', 'lt', 'zo', 'so', 'lese', 'begr', 'zl', 'thl', 'mag', 'merk', 'acht'];
  /* In der Lernwelt sind Kacheln Bedienung (Inhalte sind dort einzeln mit translate="no" geschützt) */
  const istInhalt = e => { if (!e.classList) return false; const la = e.closest && e.closest('.la'); return INHALT.some(k => e.classList.contains(k) && !(k === 'kachel' && la)) || (!!la && INHALT_LW.some(k => e.classList.contains(k))); };
  const frei = el => { for (let e = el; e && e.nodeType === 1; e = e.parentNode) { if (NIE.has(e.tagName) || e.isContentEditable || e.getAttribute('translate') === 'no' || istInhalt(e) || (e.classList && (e.classList.contains('katex') || e.classList.contains('formel-roh')))) return false; } return true; };
  const textKnoten = n => {
    const d = n.data; if (n.__ol === d || !/[A-Za-zÄÖÜäöüß]/.test(d)) return;
    if (!frei(n.parentNode)) return;
    const t = LL.tr(d); n.__ol = t; if (t !== d) n.data = t;
  };
  const attribute = el => {
    if (!frei(/^(INPUT|TEXTAREA)$/.test(el.tagName) ? el.parentNode : el)) return;
    for (const a of ATTR) { const v = el.getAttribute(a); if (!v || el['__ol_' + a] === v) continue; const t = v.includes('\n') ? v.split('\n').map(LL.tr).join('\n') : LL.tr(v); el['__ol_' + a] = t; if (t !== v) el.setAttribute(a, t); }
  };
  /* Ganze Sätze mit Hervorhebungen (<b>, <a> …) als eine Einheit übersetzen, damit jede Sprache ihre Wortstellung behält.
     Schlüssel: „Tipp auf <0>Prompt kopieren</0>. …“; Symbole am Rand bleiben stehen, geschützte Teile werden zu <n>{}</n>. */
  const INLINE = new Set(['B', 'STRONG', 'EM', 'I', 'A', 'SPAN', 'SMALL', 'U', 'MARK', 'KBD', 'SUB', 'SUP', 'CODE']);
  const geschuetzt = e => e.getAttribute('translate') === 'no' || NIE.has(e.tagName) || istInhalt(e) || (e.classList && e.classList.contains('katex'));
  const satz = el => {
    if (!LL.WOERTER[spr] || el.__olSatz === el.textContent) return el.__olSatz === el.textContent;
    const k = [...el.childNodes]; let a = 0, z = k.length;
    const rand_ = n => n.nodeType === 1 && (n.tagName.toLowerCase() === 'svg' || (n.classList && n.classList.contains('ic')));
    const leer = n => n.nodeType === 3 && !n.data.trim();
    while (a < z && (rand_(k[a]) || leer(k[a]))) a++;
    while (z > a && (rand_(k[z - 1]) || leer(k[z - 1]))) z--;
    const mitte = k.slice(a, z); if (mitte.length < 2) return false;
    let text = 0, inl = 0; const teile = []; const elemente = [];
    for (const n of mitte) {
      if (n.nodeType === 3) { teile.push(n.data); if (/[A-Za-zÄÖÜäöüß]{2}/.test(n.data)) text++; continue; }
      if (n.nodeType !== 1 || !INLINE.has(n.tagName)) return false;
      const zu = geschuetzt(n);
      if (!zu && [...n.childNodes].some(c => c.nodeType !== 3)) return false;
      const i = elemente.length; elemente.push(n); inl++;
      teile.push(`<${i}>${zu ? '{}' : n.textContent}</${i}>`);
    }
    if (!text || !inl) return false;
    const roh = teile.join(''); const m = roh.match(/^(\s*)([\s\S]*?)(\s*)$/); const schl = m[2].replace(/\s+/g, ' ');
    const r = kern(schl, 0, true); if (!r || r === schl) return false;
    /* Ergebnis zerlegen; jedes Element muss genau einmal vorkommen */
    const neu = []; const genutzt = new Set(); let pos = 0; const re = /<(\d+)>([\s\S]*?)<\/\1>/g; let x;
    while ((x = re.exec(r))) {
      if (x.index > pos) neu.push(document.createTextNode(r.slice(pos, x.index)));
      const e = elemente[+x[1]]; if (!e || genutzt.has(e)) return false; genutzt.add(e);
      if (!geschuetzt(e)) { e.textContent = x[2]; if (e.firstChild) e.firstChild.__ol = e.firstChild.data; }
      neu.push(e); pos = re.lastIndex;
    }
    if (genutzt.size !== elemente.length || /<\/?\d+>/.test(r.slice(pos))) return false;
    if (pos < r.length) neu.push(document.createTextNode(r.slice(pos)));
    if (m[1]) neu.unshift(document.createTextNode(m[1])); if (m[3]) neu.push(document.createTextNode(m[3]));
    neu.forEach(n => { if (n.nodeType === 3) n.__ol = n.data; });
    el.replaceChildren(...k.slice(0, a), ...neu, ...k.slice(z));
    el.__olSatz = el.textContent; return true;
  };
  const bereich = root => {
    if (root.nodeType === 3) { textKnoten(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (!frei(root)) return; attribute(root); if (satz(root)) { root.querySelectorAll('[' + ATTR.join('],[') + ']').forEach(attribute); return; } }
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {acceptNode: n => n.nodeType === 1 && /^(INPUT|TEXTAREA)$/.test(n.tagName) ? (attribute(n), NodeFilter.FILTER_REJECT) : n.nodeType === 1 && (NIE.has(n.tagName) || n.getAttribute('translate') === 'no' || istInhalt(n) || n.classList.contains('katex')) ? NodeFilter.FILTER_REJECT : n.nodeType === 1 && satz(n) ? (attribute(n), n.querySelectorAll('[' + ATTR.join('],[') + ']').forEach(attribute), NodeFilter.FILTER_REJECT) : NodeFilter.FILTER_ACCEPT});
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (n.nodeType === 3) textKnoten(n); else attribute(n); }
  };
  LL.uebersetzeBereich = bereich;
  LL.wirdUebersetzt = el => frei(el);
  const beobachter = new MutationObserver(liste => {
    for (const m of liste) {
      if (m.type === 'characterData') textKnoten(m.target);
      else if (m.type === 'attributes') attribute(m.target);
      else m.addedNodes.forEach(bereich);
    }
  });
  /* Bereiche in einem Shadow-Root (Lernwelt) beobachten */
  LL.beobachteSprache = root => { bereich(root); beobachter.observe(root, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR}); };
  const los = () => {
    bereich(document.body);
    beobachter.observe(document.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR});
    const titel = document.querySelector('title');
    const tt = () => { const t = LL.tr(document.title); if (t !== document.title) document.title = t; };
    if (titel) { new MutationObserver(tt).observe(titel, {childList: true, characterData: true, subtree: true}); tt(); }
  };
  if (document.body) los(); else document.addEventListener('DOMContentLoaded', los);
})();
