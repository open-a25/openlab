/* OpenLab – Design „Aurora“ (siehe Masterprompt Design Aurora): zweites, wählbares Aussehen.
   Ändert nur Aussehen und Bewegung, keine Funktionen. Hier: Design anwenden, Polarlicht-Himmel mit schwebenden
   Lernsymbolen, Symbol-Klassen für eigene Bewegungen, Begrüßung auf der Startseite, Lichtwelle beim Antippen. */
'use strict';
(() => {
  const LL = window.LL;

  /* Jedes Symbol bekommt eine Klasse mit seinem Namen (ic-stern, ic-uhr …). Daran hängt seine eigene Bewegung. */
  const icon = LL.icon;
  LL.icon = (n, cls = '') => icon(n, `${cls} ic-${n}`.trim());

  LL.designName = () => (LL.d.profil && LL.d.profil.design) || window.OPENLAB_DESIGN || 'aurora';
  LL.istAurora = () => LL.designName() === 'aurora';

  /* Himmel: drei Farbwolken und schwebende Symbole. Nie anklickbar, für Screenreader unsichtbar. */
  const SYMBOLE = ['gluehbirne', 'Aa', 'stern', 'π', 'vokabeln', '∑', 'ziel', 'É', 'blitz', '√x', 'stift', '♪'];
  let himmel = null;
  const himmelBauen = () => {
    if (himmel) return;
    himmel = document.createElement('div'); himmel.className = 'au-himmel'; himmel.setAttribute('aria-hidden', 'true');
    const n = LL.schule() ? 12 : 7;
    himmel.innerHTML = '<i class="au-wolke w1"></i><i class="au-wolke w2"></i><i class="au-wolke w3"></i>' +
      SYMBOLE.slice(0, n).map((s, i) => {
        const links = (i * 83 + 7) % 92, dauer = 34 + (i * 7) % 26, start = -((i * 11) % dauer), groesse = 22 + (i * 5) % 18;
        const inhalt = /^[a-z]+$/.test(s) ? icon(s) : `<span>${s}</span>`;
        return `<b class="au-schwebt" style="left:${links}%;--d:${dauer}s;--s:${start}s;--g:${groesse}px;--r:${i % 2 ? 1 : -1}">${inhalt}</b>`;
      }).join('');
    document.body.prepend(himmel);
  };

  const design = () => {
    const html = document.documentElement; const p = LL.d.profil || {};
    const aurora = LL.istAurora();
    html.dataset.design = aurora ? 'aurora' : 'klassisch';
    if (p.wenigBewegung) html.dataset.bewegung = 'wenig'; else delete html.dataset.bewegung;
    if (aurora) himmelBauen();
    halter();
    const f = getComputedStyle(document.body).getPropertyValue('--au-statusleiste').trim() || '#090b1a';
    if (aurora) document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.content = f);
  };
  /* Lernwelt-Seiten liegen im Shadow DOM: der Halter bekommt data-au, darauf reagiert css/lernwelt.css */
  const halter = () => document.querySelectorAll('.lw-halter').forEach(h => { h.toggleAttribute('data-au', LL.istAurora()); h.toggleAttribute('data-wenig', !!(LL.d.profil && LL.d.profil.wenigBewegung)); });
  new MutationObserver(() => { if (document.querySelector('.lw-halter:not([data-au])') && LL.istAurora()) halter(); }).observe(document.getElementById('app') || document.body, {childList: true, subtree: true});
  /* Kopf erst beim Scrollen hinterlegen */
  const scrollt = () => document.documentElement.classList.toggle('au-gescrollt', window.scrollY > 6);
  addEventListener('scroll', scrollt, {passive: true}); addEventListener('hashchange', () => setTimeout(scrollt, 50));
  const alt = LL.darstellung;
  LL.darstellung = () => { alt(); design(); };

  /* Im Hintergrund nichts bewegen */
  document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('au-pause', document.visibilityState !== 'visible'));

  /* Begrüßung auf der Startseite (nur Aurora) */
  const gruss = () => {
    const h = new Date().getHours();
    if (h < 5 || h >= 22) return ['mond', 'Schön, dass du noch lernst.'];
    if (h < 11) return ['sonne', 'Guten Morgen!'];
    if (h < 18) return ['sonne', 'Schön, dass du da bist.'];
    return ['mond', 'Guten Abend!'];
  };
  let letztesAn = null;
  (LL.nachSeite = LL.nachSeite || []).push(a => {
    document.body.dataset.seite = a.name;
    /* Komet: Schweif nur während des Flugs */
    const nav = document.querySelector('.leiste'); const an = nav && nav.style.getPropertyValue('--an');
    if (nav && letztesAn !== null && an !== letztesAn) { nav.classList.add('fliegt'); clearTimeout(nav._flug); nav._flug = setTimeout(() => nav.classList.remove('fliegt'), 520); }
    letztesAn = an;
    document.body.classList.toggle('au-voll', !!a.def.vollbild);
    if (!LL.istAurora() || a.name !== 'start') return;
    const main = document.getElementById('inhalt'); if (!main || main.querySelector('.au-gruss')) return;
    const [ic, text] = gruss();
    const d = document.createElement('div'); d.className = 'au-gruss';
    d.innerHTML = `<span class="au-maskottchen">${LL.logo()}</span><p class="au-blase"><span class="au-gruss-ic">${LL.icon(ic)}</span><b>${text}</b></p>`;
    main.prepend(d);
  });

  /* Lichtwelle beim Antippen */
  document.addEventListener('pointerdown', e => {
    if (!LL.istAurora() || document.documentElement.dataset.bewegung === 'wenig') return;
    const z = e.target.closest('.kn, .wahl, .uebung, .chip, .set-karte, .lampe-karte'); if (!z || z.disabled) return;
    const r = z.getBoundingClientRect(); const w = document.createElement('span'); w.className = 'au-welle';
    const g = Math.max(r.width, r.height) * 2;
    w.style.cssText = `width:${g}px;height:${g}px;left:${e.clientX - r.left - g / 2}px;top:${e.clientY - r.top - g / 2}px`;
    z.appendChild(w); setTimeout(() => w.remove(), 650);
  }, {passive: true});
})();
