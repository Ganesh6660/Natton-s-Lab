/* Natton's Lab — mockup artwork (draws Robo, flask, molecules, confetti).
   Decoration only: no game logic lives here. */
(function () {
  const NAVY = '#16295E', CYAN = '#1EC8E8';
  const R = { H: 9, O: 12, C: 12, N: 12, Na: 13, Cl: 13 };
  const GRAD = {
    H: ['#ffffff', '#CFD7E4'], O: ['#FF9A9A', '#E23434'], C: ['#7A8090', '#2A2E38'],
    N: ['#8DB4FF', '#2560E0'], Na: ['#CDA8FF', '#8A4AF0'], Cl: ['#8BE6AC', '#1FA552']
  };

  /* shared <defs>, placed once in the page */
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('width', '0'); defs.setAttribute('height', '0');
  defs.setAttribute('aria-hidden', 'true');
  defs.style.position = 'absolute';
  defs.innerHTML = '<defs>' + Object.entries(GRAD).map(([e, [a, b]]) =>
    `<radialGradient id="g${e}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('') +
    `<linearGradient id="liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7BE7F7"/><stop offset="1" stop-color="#18B4D6"/></linearGradient>
     <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".6"/></linearGradient>
     <clipPath id="flaskClip"><path d="M99 98 L25 250 Q12 285 45 288 H195 Q228 285 215 250 L141 98 Z"/></clipPath></defs>`;
  document.body.prepend(defs);

  /* ---------- Robo ---------- */
  const ARMS = { happy: [-50, 50], wave: [-50, -70], cheer: [55, -55], think: [-50, -125], oops: [12, -12], hint: [-50, 12] };
  function face(m) {
    if (m === 'cheer') return { eyes: `<path d="M40 49q7-10 14 0M66 49q7-10 14 0" fill="none" stroke="${CYAN}" stroke-width="4.5" stroke-linecap="round"/>`, mouth: `<path d="M49 56q11 14 22 0z" fill="${CYAN}"/>` };
    if (m === 'think') return { eyes: `<circle cx="50" cy="43" r="6.5" fill="${CYAN}"/><circle cx="76" cy="43" r="6.5" fill="${CYAN}"/>`, mouth: `<circle cx="62" cy="60" r="3.2" fill="${CYAN}"/>` };
    if (m === 'oops') return { eyes: `<path d="M41 42l10 5-10 5M79 42l-10 5 10 5" fill="none" stroke="${CYAN}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`, mouth: `<path d="M50 61q5-5 10 0q5 5 10 0" fill="none" stroke="${CYAN}" stroke-width="3.5" stroke-linecap="round"/>` };
    if (m === 'hint') return { eyes: `<circle cx="47" cy="46" r="7" fill="${CYAN}"/><circle cx="49.5" cy="43.5" r="2.2" fill="#fff"/><path d="M66 47q7-8 14 0" fill="none" stroke="${CYAN}" stroke-width="4.5" stroke-linecap="round"/>`, mouth: `<path d="M52 57q8 8 16 0" fill="none" stroke="${CYAN}" stroke-width="4" stroke-linecap="round"/>` };
    return { eyes: `<circle cx="47" cy="46" r="7.5" fill="${CYAN}"/><circle cx="73" cy="46" r="7.5" fill="${CYAN}"/><circle cx="49.6" cy="43.4" r="2.4" fill="#fff"/><circle cx="75.6" cy="43.4" r="2.4" fill="#fff"/>`, mouth: `<path d="M51 57q9 9 18 0" fill="none" stroke="${CYAN}" stroke-width="4" stroke-linecap="round"/>` };
  }
  function robo(m) {
    const [l, r] = ARMS[m] || ARMS.happy, f = face(m);
    const drop = m === 'oops' ? `<path class="r-drop" d="M106 24q6 9 0 13q-6-4 0-13z" fill="#9BE8F7" stroke="${NAVY}" stroke-width="1.6"/>` : '';
    return `<svg viewBox="0 0 120 142" role="img" aria-label="Robo">
<ellipse cx="60" cy="136" rx="32" ry="5" fill="${NAVY}" opacity=".16"/>
<g class="r-all">
<g class="armL"><rect x="10" y="89" width="28" height="11" rx="5.5" fill="#fff" stroke="${NAVY}" stroke-width="2.6" transform="rotate(${l} 36 94)"/></g>
<g class="armR"><rect x="82" y="89" width="28" height="11" rx="5.5" fill="#fff" stroke="${NAVY}" stroke-width="2.6" transform="rotate(${r} 84 94)"/></g>
<rect x="42" y="118" width="14" height="13" rx="5" fill="${NAVY}"/><rect x="64" y="118" width="14" height="13" rx="5" fill="${NAVY}"/>
<rect x="34" y="80" width="52" height="42" rx="18" fill="${CYAN}" stroke="${NAVY}" stroke-width="3"/>
<path d="M40 93q4-8 12-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>
<circle cx="60" cy="101" r="8.5" fill="#fff" stroke="${NAVY}" stroke-width="2"/><circle cx="60" cy="101" r="3.2" fill="#FF8A2A"/>
<line x1="60" y1="18" x2="60" y2="8" stroke="${NAVY}" stroke-width="3"/>
<circle class="r-ant" cx="60" cy="6" r="6" fill="#FFC93C" stroke="${NAVY}" stroke-width="2"/>
<rect x="16" y="18" width="88" height="64" rx="28" fill="#fff" stroke="${NAVY}" stroke-width="3"/>
<path d="M26 34q4-10 16-12" fill="none" stroke="#E3F8FC" stroke-width="3" stroke-linecap="round"/>
<rect x="26" y="28" width="68" height="44" rx="18" fill="${NAVY}"/>
<g class="r-eyes">${f.eyes}</g>${f.mouth}
<circle cx="33" cy="61" r="3.6" fill="#FF8A2A" opacity=".75"/><circle cx="87" cy="61" r="3.6" fill="#FF8A2A" opacity=".75"/>${drop}
</g></svg>`;
  }

  /* ---------- flask ---------- */
  function flask() {
    const bubs = [[90, 270, 6, 0], [130, 280, 4, .7], [160, 268, 5, 1.4], [110, 282, 3, 2.1], [145, 276, 4, 2.8]]
      .map(([x, y, r, d]) => `<circle class="fl-bub" cx="${x}" cy="${y}" r="${r}" style="animation-delay:${d}s"/>`).join('');
    return `<svg viewBox="0 0 240 300" class="flask-svg" aria-hidden="true">
<ellipse cx="120" cy="292" rx="100" ry="8" fill="${NAVY}" opacity=".15"/>
<g clip-path="url(#flaskClip)"><path class="fl-liq" d="M-40 178 Q-10 168 20 178 T80 178 T140 178 T200 178 T260 178 T320 178 V310 H-40Z" fill="url(#liq)"/>${bubs}</g>
<path d="M95 18 h50 v10 h-4 v70 L215 250 Q228 285 195 288 H45 Q12 285 25 250 L99 98 V28 h-4 Z" fill="url(#glass)" fill-opacity=".55" stroke="${NAVY}" stroke-width="5" stroke-linejoin="round"/>
<path d="M88 14 h64" stroke="${NAVY}" stroke-width="8" stroke-linecap="round"/>
<path d="M112 40 v50 M60 230 q-6 18 4 34" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".85"/>
<path d="M160 160h16M168 190h22M176 220h22" stroke="${NAVY}" stroke-width="3" stroke-linecap="round" opacity=".35"/>
</svg>`;
  }

  /* ---------- molecules ---------- */
  const MOL = {
    h2: { a: [['H', 40, 35], ['H', 80, 35]], b: [[0, 1, 1]] },
    o2: { a: [['O', 38, 35], ['O', 82, 35]], b: [[0, 1, 2]] },
    n2: { a: [['N', 38, 35], ['N', 82, 35]], b: [[0, 1, 3]] },
    h2o: { a: [['O', 60, 26], ['H', 30, 50], ['H', 90, 50]], b: [[0, 1, 1], [0, 2, 1]] },
    nacl: { a: [['Na', 38, 35], ['Cl', 84, 35]], b: [[0, 1, 0]] },
    co2: { a: [['O', 18, 35], ['C', 60, 35], ['O', 102, 35]], b: [[0, 1, 2], [1, 2, 2]] },
    nh3: { a: [['N', 60, 24], ['H', 28, 50], ['H', 60, 62], ['H', 92, 50]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
    ch4: { a: [['C', 60, 35], ['H', 60, 8], ['H', 26, 35], ['H', 94, 35], ['H', 60, 62]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] }
  };
  const ball = (x, y, r, e) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g${e})" stroke="${e === 'H' ? '#AEB9CC' : 'rgba(0,0,0,.12)'}" stroke-width="1"/><circle cx="${x - r * .35}" cy="${y - r * .4}" r="${r * .22}" fill="#fff" opacity=".8"/><text x="${x}" y="${y + r * .36}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="${r * (e.length > 1 ? .78 : .98)}" fill="${e === 'H' ? NAVY : '#fff'}">${e}</text>`;
  function mol(id, anim) {
    const m = MOL[id]; if (!m) return '';
    let s = '';
    m.b.forEach(([i, j, o], k) => {
      const [, x1, y1] = m.a[i], [, x2, y2] = m.a[j];
      const st = anim ? ` class="m-bond" pathLength="1" style="animation-delay:${.55 + k * .12}s"` : '';
      if (!o) { s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#5A6B92" stroke-width="2.6" stroke-dasharray="3 4"/>`; return; }
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), px = -dy / L, py = dx / L;
      for (let n = 0; n < o; n++) {
        const off = (n - (o - 1) / 2) * 5;
        s += `<line${st} x1="${x1 + px * off}" y1="${y1 + py * off}" x2="${x2 + px * off}" y2="${y2 + py * off}" stroke="${NAVY}" stroke-width="2.8" stroke-linecap="round"/>`;
      }
    });
    const atoms = m.a.map(([e, x, y], i) => {
      if (!anim) return ball(x, y, R[e], e);
      const ang = i * 2.4 + 1, dx = Math.round(Math.cos(ang) * 90), dy = Math.round(Math.sin(ang) * 70);
      return `<g class="m-atom" style="--dx:${dx}px;--dy:${dy}px;animation-delay:${i * .08}s">${ball(x, y, R[e], e)}</g>`;
    }).join('');
    return `<svg viewBox="2 -6 116 82" aria-hidden="true">${s}${atoms}</svg>`;
  }

  /* ---------- hydrate ---------- */
  document.querySelectorAll('[data-robo]').forEach(el => {
    const m = el.dataset.robo; el.classList.add('robo', m); el.innerHTML = robo(m);
  });
  document.querySelectorAll('[data-flask]').forEach(el => { el.innerHTML = flask(); });
  document.querySelectorAll('[data-mol]').forEach(el => { el.innerHTML = mol(el.dataset.mol, el.hasAttribute('data-anim')); });
  document.querySelectorAll('[data-confetti]').forEach(el => {
    const n = +el.dataset.confetti || 50, cols = ['#FF8A2A', '#5CC94B', '#FFC93C', '#1EC8E8', '#2F6FD6', '#FF6FA8'];
    let seed = 7, rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, h = '';
    for (let i = 0; i < n; i++) {
      const w = 8 + rnd() * 8, round = rnd() > .7;
      h += `<i style="left:${(rnd() * 100).toFixed(1)}%;width:${w}px;height:${round ? w : w * .5}px;border-radius:${round ? '50%' : '2px'};background:${cols[i % cols.length]};animation-duration:${(2.6 + rnd() * 2.4).toFixed(2)}s;animation-delay:${(-rnd() * 4).toFixed(2)}s;--drift:${Math.round(rnd() * 120 - 60)}px;--spin:${Math.round(360 + rnd() * 540)}deg"></i>`;
    }
    el.innerHTML = h;
  });
  document.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 1200, delay = +el.dataset.delay || 0;
    const step = t => { const p = Math.min(1, Math.max(0, (t - t0 - delay) / dur)); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });

  /* ---------- review toolbar (mockups only) ---------- */
  const SCREENS = ['01-splash', '02-meet-robo', '03-game', '04-hint', '05-success', '06-wrong-combo', '07-round-end', '08-leaderboard'];
  const embedded = window.self !== window.top || location.hash === '#embed';
  if (embedded) document.documentElement.classList.add('embed');
  const i = +document.body.dataset.screen - 1;
  if (!embedded && i >= 0) {
    const nav = document.createElement('nav');
    nav.className = 'mock-nav'; nav.setAttribute('aria-label', 'Mockup navigation');
    nav.innerHTML = `<a href="index.html">All screens</a>` +
      (i > 0 ? `<a href="${SCREENS[i - 1]}.html">‹ Prev</a>` : '') +
      `<span style="padding:0 6px">${i + 1} / 8</span>` +
      (i < 7 ? `<a href="${SCREENS[i + 1]}.html">Next ›</a>` : '') +
      `<button type="button" id="replay">Replay</button>`;
    document.body.appendChild(nav);
    nav.querySelector('#replay').addEventListener('click', () => location.reload());
    document.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' && i < 7) location.href = SCREENS[i + 1] + '.html';
      if (e.key === 'ArrowLeft' && i > 0) location.href = SCREENS[i - 1] + '.html';
    });
  }
})();
