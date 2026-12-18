/* OpenLab – Schreibfläche für Apple Pencil, andere Stifte, Finger und Maus.
   Werkzeuge: Stift, Marker, Radierer, rückgängig, wiederholen, leeren; Hintergrund: Linien, Karos oder leer.
   Handballen: Sobald ein Stift erkannt wurde, zeichnen Finger nicht mehr (lässt sich umschalten).
   Große Berührungsflächen (Handballen) und zweite Finger werden ignoriert.
   Es gibt keine Handschrifterkennung: Die Fläche ist nur zum Schreiben und Vergleichen. */
'use strict';
{
  const LL = window.LL, {esc} = LL.u;
  const FARBEN = [['Schwarz', 'var(--tinte)'], ['Blau', '#1d5bd8'], ['Rot', '#d33a2c'], ['Grün', '#16884a']];
  let stiftGesehen = false; /* gilt für die ganze Sitzung */

  LL.schreibflaeche = (ziel, opt = {}) => {
    const st = {werkzeug: 'stift', farbe: 1, grund: opt.grund || (LL.d.profil && LL.d.profil.grund) || 'linien', striche: [], weg: [], fingerAus: stiftGesehen};
    ziel.innerHTML = `<div class="sf">
      <div class="sf-leiste" role="toolbar" aria-label="Werkzeuge">
        <button class="sf-kn" data-w="stift" aria-label="Stift" title="Stift">${LL.icon('stift')}</button>
        <button class="sf-kn" data-w="marker" aria-label="Marker" title="Marker">${LL.icon('marker')}</button>
        <button class="sf-kn" data-w="radierer" aria-label="Radierer" title="Radierer">${LL.icon('radierer')}</button>
        <span class="sf-trenn"></span>
        ${FARBEN.map(([n, f], i) => `<button class="sf-farbe" data-f="${i}" aria-label="Farbe ${n}" title="${n}" style="--f:${f}"></button>`).join('')}
        <span class="sf-trenn"></span>
        <button class="sf-kn" data-a="rueck" aria-label="Rückgängig" title="Rückgängig">${LL.icon('rueckgaengig')}</button>
        <button class="sf-kn" data-a="vor" aria-label="Wiederholen" title="Wiederholen">${LL.icon('wiederholen')}</button>
        <button class="sf-kn" data-a="leeren" aria-label="Alles löschen" title="Alles löschen">${LL.icon('muell')}</button>
        <span class="sf-trenn"></span>
        <button class="sf-kn" data-g="linien" aria-label="Linien" title="Linien">${LL.icon('linien')}</button>
        <button class="sf-kn" data-g="karos" aria-label="Karos" title="Karos">${LL.icon('karos')}</button>
        <button class="sf-kn" data-g="leer" aria-label="Leer" title="Leer">${LL.icon('leer')}</button>
      </div>
      <div class="sf-blatt grund-${st.grund}" style="height:${opt.hoehe || 260}px">
        ${opt.vorlage ? `<div class="sf-vorlage" aria-hidden="true">${esc(opt.vorlage)}</div>` : ''}
        <canvas class="sf-tinte"></canvas><canvas class="sf-live"></canvas>
      </div>
      <p class="sf-stift klein" hidden>${LL.icon('stift')} <span>Stift erkannt: Finger zeichnen nicht.</span> <button class="kn-text" data-finger>Finger erlauben</button></p>
    </div>`;
    const blatt = ziel.querySelector('.sf-blatt'), tinte = ziel.querySelector('.sf-tinte'), live = ziel.querySelector('.sf-live');
    const ct = tinte.getContext('2d'), cl = live.getContext('2d');
    let dpr = 1, B = 0, H = 0;

    const groesse = () => {
      const r = blatt.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(window.devicePixelRatio || 1, 3); B = r.width; H = r.height;
      [tinte, live].forEach(c => { c.width = Math.round(B * dpr); c.height = Math.round(H * dpr); c.style.width = B + 'px'; c.style.height = H + 'px'; });
      ct.setTransform(dpr, 0, 0, dpr, 0, 0); cl.setTransform(dpr, 0, 0, dpr, 0, 0); alles();
    };
    const farbe = s => { const f = FARBEN[s.farbe][1]; return f.startsWith('var') ? getComputedStyle(blatt).getPropertyValue('--tinte').trim() || '#111' : f; };
    const strich = (c, s) => {
      const p = s.p; if (!p.length) return; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      if (s.w === 'radierer') { c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000'; }
      else if (s.w === 'marker') { c.globalAlpha = .35; c.strokeStyle = s.f; }
      else c.strokeStyle = s.f;
      const breite = q => s.w === 'radierer' ? 22 : s.w === 'marker' ? 16 : 2.6 * (s.stift ? .45 + q * 1.1 : 1);
      if (p.length === 1) { c.beginPath(); c.fillStyle = c.strokeStyle; c.arc(p[0][0], p[0][1], breite(p[0][2]) / 2, 0, 7); if (s.w === 'radierer') c.fillStyle = '#000'; c.fill(); c.restore(); return; }
      if (s.w === 'stift' && s.stift) {
        /* Druckstärke: Abschnitt für Abschnitt mit eigener Breite */
        for (let i = 1; i < p.length; i++) { c.beginPath(); c.lineWidth = breite((p[i][2] + p[i - 1][2]) / 2); c.moveTo(p[i - 1][0], p[i - 1][1]); c.lineTo(p[i][0], p[i][1]); c.stroke(); }
      } else {
        c.lineWidth = breite(.5); c.beginPath(); c.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; c.quadraticCurveTo(p[i][0], p[i][1], mx, my); }
        c.lineTo(p[p.length - 1][0], p[p.length - 1][1]); c.stroke();
      }
      c.restore();
    };
    const alles = () => { ct.clearRect(0, 0, B, H); st.striche.forEach(s => strich(ct, s)); };

    /* ---------- Eingabe ---------- */
    let akt = null, zeiger = null;
    const punkt = e => { const r = tinte.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pressure || .5]; };
    const handballen = e => e.pointerType === 'touch' && ((e.width || 0) > 40 || (e.height || 0) > 40);
    const runter = e => {
      if (e.pointerType === 'pen' && !stiftGesehen) { stiftGesehen = true; st.fingerAus = true; hinweis(); }
      if (e.pointerType === 'touch' && (st.fingerAus || handballen(e))) return; /* Finger oder Handballen: nicht zeichnen */
      if (akt) return; /* nur ein Strich gleichzeitig */
      e.preventDefault(); zeiger = e.pointerId; try { live.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
      akt = {w: st.werkzeug, f: farbe(st), fi: st.farbe, stift: e.pointerType === 'pen', p: [punkt(e)]}; st.weg = [];
      if (akt.w === 'radierer') strich(ct, akt); else strich(cl, akt);
    };
    const bewegen = e => {
      if (!akt || e.pointerId !== zeiger) return; e.preventDefault();
      const liste = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; (liste.length ? liste : [e]).forEach(x => akt.p.push(punkt(x)));
      if (akt.w === 'radierer') { const n = akt.p.length; strich(ct, {...akt, p: akt.p.slice(Math.max(0, n - 3))}); }
      else { cl.clearRect(0, 0, B, H); strich(cl, akt); }
    };
    const hoch = e => {
      if (!akt || e.pointerId !== zeiger) return; cl.clearRect(0, 0, B, H);
      st.striche.push(akt); if (akt.w !== 'radierer') strich(ct, akt); akt = null; zeiger = null; opt.beiAenderung && opt.beiAenderung();
    };
    live.addEventListener('pointerdown', runter); live.addEventListener('pointermove', bewegen);
    live.addEventListener('pointerup', hoch); live.addEventListener('pointercancel', hoch);
    live.addEventListener('touchstart', e => { if (akt || !st.fingerAus) e.preventDefault(); }, {passive: false});

    /* ---------- Leiste ---------- */
    const hinweis = () => { const h = ziel.querySelector('.sf-stift'); h.hidden = !stiftGesehen; h.querySelector('span').textContent = st.fingerAus ? 'Stift erkannt: Finger zeichnen nicht.' : 'Finger zeichnen gerade mit.'; h.querySelector('[data-finger]').textContent = st.fingerAus ? 'Finger erlauben' : 'Nur Stift'; };
    const markiere = () => {
      ziel.querySelectorAll('[data-w]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === st.werkzeug));
      ziel.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === st.farbe));
      ziel.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === st.grund));
      ziel.querySelector('[data-a="rueck"]').disabled = !st.striche.length; ziel.querySelector('[data-a="vor"]').disabled = !st.weg.length;
    };
    ziel.querySelector('.sf-leiste').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.w) st.werkzeug = b.dataset.w;
      if (b.dataset.f) { st.farbe = +b.dataset.f; if (st.werkzeug === 'radierer') st.werkzeug = 'stift'; }
      if (b.dataset.g) { st.grund = b.dataset.g; blatt.className = 'sf-blatt grund-' + st.grund; if (LL.d.profil) { LL.d.profil.grund = st.grund; LL.merke('profil'); } }
      if (b.dataset.a === 'rueck' && st.striche.length) { st.weg.push(st.striche.pop()); alles(); }
      if (b.dataset.a === 'vor' && st.weg.length) { st.striche.push(st.weg.pop()); alles(); }
      if (b.dataset.a === 'leeren' && st.striche.length) { st.weg = [...st.striche].reverse(); st.striche = []; alles(); }
      markiere();
    });
    ziel.querySelector('[data-finger]').addEventListener('click', () => { st.fingerAus = !st.fingerAus; hinweis(); });
    const ro = new ResizeObserver(() => groesse()); ro.observe(blatt);
    groesse(); markiere(); hinweis();
    live.addEventListener('pointerup', markiere);

    return {
      leer: () => !st.striche.some(s => s.w !== 'radierer'),
      leeren: () => { st.striche = []; st.weg = []; alles(); markiere(); },
      /* Bild zum Speichern: immer dunkle Tinte auf weißem Papier (auch im dunklen Modus), höchstens maxB Pixel breit */
      bild: (maxB = 1400) => {
        const s = Math.min(dpr, maxB / (B || 1)); const neu = () => { const c = document.createElement('canvas'); c.width = Math.round(B * s); c.height = Math.round(H * s); const x = c.getContext('2d'); x.setTransform(s, 0, 0, s, 0, 0); return [c, x]; };
        const [c, x] = neu(); const [t, y] = neu(); x.fillStyle = '#fff'; x.fillRect(0, 0, B, H);
        st.striche.forEach(k => strich(y, k.fi === 0 ? {...k, f: '#1a1f2b'} : k));
        x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(t, 0, 0); return c.toDataURL('image/png');
      },
      vorlage: t => { let v = blatt.querySelector('.sf-vorlage'); if (!t) { if (v) v.remove(); return; } if (!v) { v = document.createElement('div'); v.className = 'sf-vorlage'; blatt.prepend(v); } v.textContent = t; },
      weg: () => ro.disconnect()
    };
  };
}
