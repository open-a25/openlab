/* OpenLab – Texte sauber darstellen: Absätze, `Code`, ```Codeblöcke``` und Formeln ($…$, $$…$$).
   Formeln zeichnet KaTeX (liegt in vendor/, wird erst geladen, wenn ein Text eine Formel enthält).
   Alles wird zuerst maskiert; KaTeX läuft ohne „trust“, Links und HTML werden nie ausgeführt. */
'use strict';
{
  const LL = window.LL, {esc} = LL.u;
  let katex = null, laedt = null;
  const katexLaden = () => laedt = laedt || new Promise(ok => {
    if (!document.querySelector('link[data-katex]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LL.lib('katex/katex.min.css'); l.dataset.katex = '1'; document.head.appendChild(l); }
    const s = document.createElement('script'); s.src = LL.lib('katex/katex.min.js'); s.onload = () => { katex = window.katex; ok(true); LL.emit('formeln'); }; s.onerror = () => ok(false); document.head.appendChild(s);
  });
  const hatFormel = t => /\$[^$\n]+\$/.test(t) || /\\\(|\\\[/.test(t);
  const formel = (f, block) => {
    if (!katex) return `<span class="formel-roh" data-f="${esc(f)}"${block ? ' data-b="1"' : ''}>${esc(f)}</span>`;
    try { return katex.renderToString(f, {displayMode: block, throwOnError: false, trust: false, strict: 'ignore', output: 'html', maxSize: 20, maxExpand: 200}); }
    catch (e) { return `<span class="formel-roh">${esc(f)}</span>`; }
  };
  /* Text → sicheres HTML */
  LL.reich = text => {
    const t = String(text ?? ''); if (!t) return '';
    if (hatFormel(t) && !katex) katexLaden();
    const teile = []; let rest = t;
    /* Codeblöcke zuerst herausnehmen */
    rest = rest.replace(/```[a-z0-9]*\n?([\s\S]*?)```/gi, (_, c) => { teile.push(`<pre class="code"><code>${esc(c.replace(/\n$/, ''))}</code></pre>`); return `\u0000${teile.length - 1}\u0000`; });
    rest = rest.replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g, (_, a, b) => { teile.push(formel(a || b, true)); return `\u0000${teile.length - 1}\u0000`; });
    rest = rest.replace(/\$([^$\n]+?)\$|\\\((.+?)\\\)/g, (_, a, b) => { teile.push(formel(a || b, false)); return `\u0000${teile.length - 1}\u0000`; });
    rest = rest.replace(/`([^`\n]+)`/g, (_, c) => { teile.push(`<code>${esc(c)}</code>`); return `\u0000${teile.length - 1}\u0000`; });
    return esc(rest).replace(/\*\*(?=\S)([^*\n]+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>').replace(/\u0000(\d+)\u0000/g, (_, i) => teile[+i]);
  };
  /* Wenn KaTeX nachgeladen ist, die Formeln an Ort und Stelle ersetzen */
  LL.on('formeln', () => document.querySelectorAll('.formel-roh[data-f]').forEach(x => { const t = document.createElement('span'); t.innerHTML = formel(x.dataset.f, !!x.dataset.b); x.replaceWith(...t.childNodes); }));
  /* Neu gezeichnete Seiten: falls KaTeX schon da war, als die Seite gebaut wurde, ist nichts zu tun */

  /* ---------- Vorlesen (Gerätestimme, Deutsch) ---------- */
  LL.vorlesKnopf = text => LL.kannHoeren(LL.sprache) ? `<button class="kn-icon klein" data-vorlesen="${esc(String(text).slice(0, 3000))}" aria-label="Vorlesen">${LL.icon('hoeren')}</button>` : '';
  document.addEventListener('click', e => { const b = e.target.closest('[data-vorlesen]'); if (!b) return; if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; } LL.sprich(b.dataset.vorlesen.replace(/\$/g, ''), 'de'); });
}
