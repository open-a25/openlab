/* OpenLab – Aus gelesenen Zeilen (Datei, Foto, eingefügter Text) Wortpaare machen.
   Übernommen aus VocabLab: erkennt Spalten, Trennzeichen („la gare = der Bahnhof“), Überschriften,
   Lautschrift und zwei Listen nebeneinander. Unsichere oder unvollständige Zeilen werden markiert. */
'use strict';
{
  const LL = window.LL, {glatt} = LL.u;
  const W = {
    de: /^(der|die|das|den|dem|ein|eine|einen|einem|sich|etwas|etw|jdn|jdm|jmd|jmdn|jmdm|jemand|jemanden|jemandem|und|oder|nicht|mit|zu|zum|zur|auf|von|für|ist|sein|haben|werden|machen|gehen|ich|du|er|wir|ihr|sehr|viel|weit|nah|gut|wie|was|wo)$/,
    fr: /^(le|la|les|l|un|une|des|du|de|d|se|s|qc|qn|qqch|qqn|à|au|aux|en|et|ou|je|tu|il|elle|on|nous|vous|est|être|avoir|faire|aller|très|pour|dans|sur|avec|chez|près|loin)$/,
    en: /^(the|a|an|to|of|and|or|sb|sth|somebody|something|be|is|are|have|do|go|i|you|he|she|we|they|in|on|at|for|with|up|out|my|your)$/,
    es: /^(el|la|los|las|un|una|unos|unas|de|del|a|al|y|o|yo|tú|es|ser|estar|tener|hacer|ir|muy|para|con|en|algo|alguien|se)$/,
    it: /^(il|lo|la|i|gli|le|l|un|uno|una|di|del|a|al|e|o|io|tu|è|essere|avere|fare|andare|molto|per|con|in|si|qc|qn)$/,
    la: /^(et|in|ad|a|ab|cum|de|ex|non|est|esse|sum|m|f|n|us|um|is|ere|are|ire|abl|akk|gen|dat)$/,
    tr: /^(ve|bir|bu|şu|o|ben|sen|biz|siz|onlar|ile|için|gibi|çok|ne|var|yok|değil|mi|mı|mu|mü|da|de)$/
  };
  const Z = {de: /[äöüß]/i, fr: /[éèêëàâçîïôùûœ]/i, es: /[áéíóúñ¿¡]/i, it: /[àèéìòù]/i, en: /$^/, la: /[āēīōū]/i, tr: /[ğış]/i, pl: /[ąćęłńśźż]/i, cs: /[čďěňřšťůž]/i, ro: /[ăîșțş]/i, pt: /[ãõâêôç]/i, nl: /\b(het|een|van|niet|ij)\b|ij/i, sv: /[åäö]/i, da: /[æøå]/i, no: /[æøå]/i, hu: /[őű]/i, hr: /[čćđšž]/i, sq: /[ëç]/i, ku: /[êîûş]/i};
  /* Schriften: eindeutige Erkennung über das Alphabet */
  const SCHRIFT = {ru: /[\u0400-\u04ff]/, uk: /[\u0400-\u04ff]/, bg: /[\u0400-\u04ff]/, el: /[\u0370-\u03ff\u1f00-\u1fff]/, grc: /[\u0370-\u03ff\u1f00-\u1fff]/, ar: /[\u0600-\u06ff]/, fa: /[\u0600-\u06ff]/, ur: /[\u0600-\u06ff]/, he: /[\u0590-\u05ff]/, hi: /[\u0900-\u097f]/, zh: /[\u4e00-\u9fff]/, ja: /[\u3040-\u30ff\u4e00-\u9fff]/, ko: /[\uac00-\ud7af\u1100-\u11ff]/};
  const LATEIN = /[a-z]/i;
  const worte = t => String(t).toLowerCase().replace(/[’'`´]/g, "' ").split(/[^\p{L}]+/u).filter(Boolean);
  const punkte = (t, l) => { let p = 0; if (SCHRIFT[l]) return SCHRIFT[l].test(t) ? 3 : LATEIN.test(t) ? -1 : 0; if (Object.values(SCHRIFT).some(r => r.test(t)) && !LATEIN.test(t)) return -1; if (W[l]) worte(t).forEach(w => { if (W[l].test(w)) p += 1; }); if (Z[l] && Z[l].test(t)) p += 1.2; if (l === 'de') { const k = String(t).replace(/^(der|die|das|ein|eine)\s+/i, ''); if (/^\p{Lu}\p{Ll}{2,}/u.test(k) && !/[éèêàâçîôûœ]/i.test(t)) p += .5; if (/^\p{Ll}+(en|eln|ern)$/u.test(String(t).trim())) p += .6; } return p; };
  /* Wie sehr eine Spalte nach Seite B (l2) statt nach Seite A (l) aussieht */
  const kennt = l => !!(W[l] || Z[l] || SCHRIFT[l]);
  const deutsch = (l, texte, l2 = 'de') => { const t = texte.filter(Boolean); if (!t.length) return 0; return t.reduce((s, x) => s + punkte(x, l2) - punkte(x, l), 0) / t.length; };

  const UEBER = /^(französisch|englisch|spanisch|italienisch|türkisch|latein(isch)?|deutsch|fran[cç]ais|allemand|anglais|english|german|español|alemán|vokabeln?|vocabulaire|vocabulary|bedeutung|übersetzung|fremdsprache|begriff|erklärung|definition|beispiel(satz)?|lautschrift|satz)$/i;
  const KAPITEL = /^(unité|unit|lektion|le[cç]on|lesson|lección|unidad|kapitel|chapitre|atelier|approche|volet|seite|page|station|partie|teil|module?)\b.{0,40}$/i;
  const putze = t => String(t || '').normalize('NFC').replace(/[|_{}~©®™¦]+/g, ' ').replace(/\[[^\]]*\]?/g, ' ').replace(/\/[^/\s]*[əɛɔɑʃʒŋθðɪʊʌæœ̃ʁɲɥˈː][^/]*\//g, ' ').replace(/[‘`´]/g, '’').replace(/\s+/g, ' ').replace(/(\p{L})\s*’\s+(?=\p{L})/gu, '$1’').replace(/^[\s•·*»«>\-–—.,;:=]+(?=\S)/, '').replace(/^\(?\d{1,3}[.)]\s+/, '').replace(/[\s=|;:,–—-]+$/, '').trim();
  const TRENN = [/\t+/, /\s*=\s*/, /\s*(?:→|->|=>)\s*/, /\s+[–—-]\s+/, /\s*\|\s*/, /\s*;\s*/, /\s*:\s+/];
  const teile = t => { const s = String(t).replace(/^\s*[•*]\s*/, '').replace(/^\s*\|/, '').replace(/\|\s*$/, ''); for (const r of TRENN) { const x = s.split(r).map(y => y.trim()).filter(Boolean); if (x.length >= 2 && x.length <= 4) return x; } return null; };
  const spalten = Z0 => {
    const xs = Z0.flatMap(z => z.map(c => c.x)).sort((a, b) => a - b); if (!xs.length) return [];
    const tabelle = xs.every(x => Number.isInteger(x) && x < 40); const br = Math.max(...Z0.flatMap(z => z.map(c => c.xe || c.x))) - xs[0]; const tol = tabelle ? .4 : Math.max(8, br * .035);
    const g = []; xs.forEach(x => { const k = g[g.length - 1]; if (k && x - k.l < tol) { k.l = x; k.n++; k.s += x; } else g.push({a: x, l: x, n: 1, s: x}); });
    const m = g.filter(k => k.n >= Math.max(2, Z0.length * (tabelle ? .12 : .22))); return (m.length ? m : g.slice(0, 1)).map(k => ({a: k.a - tol * .6, m: k.s / k.n}));
  };

  /* zeilen: Liste von Zeilen aus Zellen {t, x, xe?, c?, w?}; l: Sprachcode der Fremdsprache ('de' bei Fachbegriffen) */
  LL.paare = (zeilen, l, l2 = 'de') => {
    let roh = zeilen.map(z => z.map(c => Object.assign({}, c, {t: String(c.t == null ? '' : c.t).replace(/\s*\n\s*/g, ' ')})).filter(c => c.t.trim())).filter(z => z.length);
    roh = roh.map(z => z.filter(c => !/^[^\p{L}\p{N}]*\d+[^\p{L}\p{N}]*$/u.test(c.t) && /\p{L}/u.test(c.t))).filter(z => z.length && !(z.length === 1 && KAPITEL.test(z[0].t.trim()) && !teile(z[0].t)) && !z.every(c => UEBER.test(putze(c.t))));
    const einzeln = roh.filter(z => z.length === 1), mitT = einzeln.filter(z => teile(z[0].t)); const S0 = spalten(roh);
    let R;
    if (S0.length < 2 || mitT.length > roh.length * .6) R = roh.map(z => { const t = teile(z.map(c => c.t).join('  ')); const c = Math.min(...z.map(x => x.c == null ? 100 : x.c)); return t ? {z: [t[0], t[1], t[2] || ''], c} : {z: [z.map(x => x.t).join(' '), '', ''], c}; });
    else {
      const ort = x => { let k = 0; S0.forEach((s, i) => { if (x >= s.a) k = i; }); return k; };
      R = roh.map(z => { const o = []; let c = 100; z.forEach(q => { c = Math.min(c, q.c == null ? 100 : q.c); const w = q.w && q.w.length > 1 ? q.w : [q]; let k = ort(w[0].x); w.forEach((y, i) => { if (i) { const n = ort(y.x); if (n > k && Math.abs(y.x - S0[n].m) < (S0[n].m - S0[n].a) * 1.5) k = n; } o[k] = (o[k] ? o[k] + ' ' : '') + y.t; }); }); return {z: S0.map((_, i) => o[i] || ''), c}; });
      if (S0.length >= 4 && l !== l2) { const d = [0, 1, 2, 3].map(i => deutsch(l, R.map(r => r.z[i]), l2)); if (Math.sign(d[0] - d[1]) === Math.sign(d[2] - d[3]) && Math.abs(d[0] - d[1]) > .3 && Math.abs(d[2] - d[3]) > .3) R = [...R.map(r => ({z: r.z.slice(0, 2), c: r.c})), ...R.map(r => ({z: r.z.slice(2, 4), c: r.c}))].filter(r => r.z.some(Boolean)); }
    }
    let a = 0, b = 1, s = 2; const n = Math.max(2, ...R.map(r => r.z.length));
    if (l !== l2 && (kennt(l) || kennt(l2))) {
      const d = Array.from({length: n}, (_, i) => deutsch(l, R.map(r => r.z[i]), l2)); const voll = Array.from({length: n}, (_, i) => R.filter(r => r.z[i]).length);
      if (n > 2) { const kand = d.map((v, i) => i).filter(i => voll[i] >= R.length * .4); const lang = i => { const t = R.map(r => worte(r.z[i]).length).filter(Boolean); return t.reduce((x, y) => x + y, 0) / (t.length || 1); }; const kurz = kand.filter(i => lang(i) < 4.5); const k = kurz.length >= 2 ? kurz : kand.length >= 2 ? kand : [0, 1]; b = k.reduce((x, y) => d[y] > d[x] ? y : x); const rest = k.filter(i => i !== b); a = rest.length ? rest.reduce((x, y) => d[y] < d[x] - .2 ? y : x) : b ? 0 : 1; s = Array.from({length: n}, (_, i) => i).find(i => i !== a && i !== b && d[i] < .4 && lang(i) >= 3); }
      else if (d[0] - d[1] > .25) { a = 1; b = 0; }
    }
    const zl = [];
    R.forEach(r => {
      const f = putze(r.z[a]), g = putze(r.z[b]), q = s === undefined ? '' : putze(r.z[s]); if (!f && !g && !q) return; const v = zl[zl.length - 1];
      if (UEBER.test(f) && (UEBER.test(g) || !g)) return;
      if (!f && v && !(v.b && /^(der|die|das) \S/i.test(g) && !/[,;(/-]$/.test(v.b))) { if (g) v.b = (v.b + ' ' + g).trim(); if (q) v.satz = (v.satz + ' ' + q).trim(); v.c = r.c < 100 && g ? 0 : v.c; return; }
      if (f && !g && v && (/[,(/-]$/.test(v.a) || /^(\(|de\b|à\b|d’|qc\b|qn\b|qqch\b|qqn\b|sth\b|sb\b)/.test(f)) && worte(f).length <= 3) { v.a += ' ' + f; return; }
      zl.push({a: f, b: g, satz: q, c: r.c});
    });
    const da = new Set(); const aus = [];
    zl.forEach(v => { const k = glatt(v.a) + '|' + glatt(v.b); if (da.has(k)) return; if (/^(unit|unité|lektion|lesson|lección|unidad|kapitel|chapitre|le[cç]on|module?|teil|station|seite|page)\s*\d+\b/i.test(v.a)) return; da.add(k); if (!/\p{L}/u.test(v.a + v.b)) return; aus.push({a: v.a.slice(0, 160), b: v.b.slice(0, 300), satz: worte(v.satz).length >= 3 ? v.satz.slice(0, 240) : '', pruefen: !v.a || !v.b ? 'fehlt' : v.c < 62 ? 'lesen' : ''}); });
    return aus.slice(0, 500);
  };

  /* Grobe Vermutung, welche Fremdsprache eine Liste hat */
  LL.rateSprache = (zeilen, sonst) => {
    const t = zeilen.flat().map(c => c.t).join(' ');
    const schrift = [['ru', /[\u0400-\u04ff]/g], ['el', /[\u0370-\u03ff]/g], ['ar', /[\u0600-\u06ff]/g], ['he', /[\u0590-\u05ff]/g], ['ko', /[\uac00-\ud7af]/g], ['ja', /[\u3040-\u30ff]/g], ['zh', /[\u4e00-\u9fff]/g], ['hi', /[\u0900-\u097f]/g]].map(([l, r]) => [l, (t.match(r) || []).length]).sort((x, y) => y[1] - x[1]);
    if (schrift[0][1] >= 6) return sonst && SCHRIFT[sonst] && SCHRIFT[sonst].test(t) ? sonst : schrift[0][0];
    const p = ['fr', 'en', 'es', 'it', 'tr', 'pl', 'pt', 'nl'].map(l => [l, worte(t).filter(w => W[l] && W[l].test(w)).length + (t.match(new RegExp(Z[l].source, 'gi')) || []).filter(Boolean).length * .8]).sort((x, y) => y[1] - x[1]);
    return p[0][1] >= 4 && p[0][1] > p[1][1] * 1.5 ? p[0][0] : sonst;
  };
}
