/* Natton's Lab — artwork: Robo, the flask, molecules, mission icons and confetti.
   Everything is drawn as inline SVG, so the game needs no image files. */
window.NL = window.NL || {};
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
  /* Santa hat, at Christmas (see season.js); it hangs over the right side of Robo's head */
  const HAT = `<g class="r-hat"><path d="M24 24C30 2 70-4 96 6C108 11 114 22 111 36L100 34C98 26 92 22 88 24Z" fill="#E8384F" stroke="${NAVY}" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M34 12C50 4 72 4 88 10" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>
<rect x="14" y="16" width="92" height="14" rx="7" fill="#fff" stroke="${NAVY}" stroke-width="2.6"/>
<circle cx="108" cy="38" r="7" fill="#fff" stroke="${NAVY}" stroke-width="2.6"/></g>`;
  function robo(m) {
    const [l, r] = ARMS[m] || ARMS.happy, f = face(m), xmas = NL.season === 'christmas';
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
${xmas ? '' : `<line x1="60" y1="18" x2="60" y2="8" stroke="${NAVY}" stroke-width="3"/>
<circle class="r-ant" cx="60" cy="6" r="6" fill="#FFC93C" stroke="${NAVY}" stroke-width="2"/>`}
<rect x="16" y="18" width="88" height="64" rx="28" fill="#fff" stroke="${NAVY}" stroke-width="3"/>
<path d="M26 34q4-10 16-12" fill="none" stroke="#E3F8FC" stroke-width="3" stroke-linecap="round"/>
<rect x="26" y="28" width="68" height="44" rx="18" fill="${NAVY}"/>
<g class="r-eyes">${f.eyes}</g>${f.mouth}
<circle cx="33" cy="61" r="3.6" fill="#FF8A2A" opacity=".75"/><circle cx="87" cy="61" r="3.6" fill="#FF8A2A" opacity=".75"/>${drop}${xmas ? HAT : ''}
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
    const d = (NL.MOLECULES || []).find(x => x.id === id);
    const m = d && d.atoms ? { a: d.atoms, b: d.bonds } : MOL[id]; if (!m) return '';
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
    /* frame the picture around its atoms so bigger molecules still fit */
    const xs = m.a.map(([e, x]) => [x - R[e], x + R[e]]).flat(), ys = m.a.map(([e, , y]) => [y - R[e], y + R[e]]).flat();
    const x0 = Math.min(...xs, 2) - 3, x1 = Math.max(...xs, 118) + 3, y0 = Math.min(...ys, -6) - 3, y1 = Math.max(...ys, 76) + 3;
    return `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" aria-hidden="true">${s}${atoms}</svg>`;
  }

  /* ---------- mission icons ---------- */
  const N = NAVY;
  const ICONS = {
    rocket: `<path d="M20 4c6 4 9 11 8 19l-4 5h-8l-4-5c-1-8 2-15 8-19z" fill="#fff" stroke="${N}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="20" cy="16" r="3.6" fill="${CYAN}" stroke="${N}" stroke-width="2"/><path d="M13 25l-5 6 1-8zM27 25l5 6-1-8z" fill="#FF8A2A" stroke="${N}" stroke-width="2" stroke-linejoin="round"/><path d="M17 29q3 9 6 0" fill="#FFC93C" stroke="#FF8A2A" stroke-width="2"/>`,
    air: `<path d="M6 14h17a5 5 0 1 0-5-5M6 21h25a5 5 0 1 1-5 5M6 28h11" fill="none" stroke="${CYAN}" stroke-width="3.6" stroke-linecap="round"/>`,
    balloon: `<ellipse cx="20" cy="16" rx="10" ry="12" fill="#FF6FA8" stroke="${N}" stroke-width="2.4"/><path d="M15 10q2-3 5-3" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M18 28h4l-2 3z" fill="#FF6FA8" stroke="${N}" stroke-width="1.6"/><path d="M20 31q-4 4 0 8" stroke="${N}" stroke-width="2" fill="none"/>`,
    drop: `<path d="M20 4C14 13 9 19 9 25a11 11 0 0 0 22 0c0-6-5-12-11-21z" fill="${CYAN}" stroke="${N}" stroke-width="2.5"/><path d="M15 25a5 5 0 0 0 4 5" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
    salt: `<path d="M13 15h14l-2 21H15z" fill="#fff" stroke="${N}" stroke-width="2.4" stroke-linejoin="round"/><rect x="12" y="8" width="16" height="7" rx="3" fill="#2F6FD6" stroke="${N}" stroke-width="2.2"/><g fill="${N}"><circle cx="17" cy="11.5" r="1"/><circle cx="20" cy="11.5" r="1"/><circle cx="23" cy="11.5" r="1"/></g><path d="M16 24h8" stroke="#CFE0F5" stroke-width="3" stroke-linecap="round"/>`,
    soda: `<path d="M11 7h18l-3 29H14z" fill="#E3F8FC" stroke="${N}" stroke-width="2.4" stroke-linejoin="round"/><path d="M12.4 15h15.2l-2.1 20h-11z" fill="#FF8A2A"/><g fill="#fff"><circle cx="17" cy="28" r="1.8"/><circle cx="22" cy="23" r="1.4"/><circle cx="19" cy="19" r="1.2"/><circle cx="23" cy="31" r="1.6"/></g><path d="M23 7l4-5" stroke="${N}" stroke-width="2.4" stroke-linecap="round"/>`,
    plant: `<path d="M12 26h16l-2 10H14z" fill="#FF8A2A" stroke="${N}" stroke-width="2.4" stroke-linejoin="round"/><path d="M20 26V14" stroke="#3A9A2C" stroke-width="3"/><path d="M20 19c-6 0-9-4-9-8 6 0 9 3 9 8zM20 15c0-6 4-9 9-9 0 6-4 9-9 9z" fill="#5CC94B" stroke="${N}" stroke-width="1.8" stroke-linejoin="round"/>`,
    flame: `<path d="M20 3c2 7 10 10 10 20a10 10 0 0 1-20 0c0-5 3-8 5-10 0 4 2 6 4 6 0-5-2-10 1-16z" fill="#2F6FD6" stroke="${N}" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 20c1 3 5 4 5 8a5 5 0 0 1-10 0c0-2 1.5-3.5 2.5-4 .2 1.6 1 2.4 2 2.4 0-2.3-.8-4.4.5-6.4z" fill="${CYAN}"/>`
  };
  Object.assign(ICONS, {
    pool: `<rect x="5" y="9" width="30" height="24" rx="6" fill="#E3F8FC" stroke="${N}" stroke-width="2.4"/><path d="M5 22q5-4 10 0t10 0t10 0V27a6 6 0 0 1-6 6H11a6 6 0 0 1-6-6z" fill="${CYAN}"/><path d="M27 9V4h4" fill="none" stroke="${N}" stroke-width="2.4" stroke-linecap="round"/>`,
    acid: `<path d="M15 5h10M16 5v9L8 32a3 3 0 0 0 3 4h18a3 3 0 0 0 3-4l-8-18V5" fill="#fff" stroke="${N}" stroke-width="2.4" stroke-linejoin="round"/><path d="M11 26h18l3 6a3 3 0 0 1-3 4H11a3 3 0 0 1-3-4z" fill="#5CC94B"/><circle cx="18" cy="21" r="1.8" fill="#5CC94B"/>`,
    car: `<path d="M5 26v-5l4-8h18l6 8h2v5z" fill="#FF8A2A" stroke="${N}" stroke-width="2.2" stroke-linejoin="round"/><path d="M11 15h7v6h-10zM21 15h5l4 6h-9z" fill="#E3F8FC"/><circle cx="12" cy="27" r="4" fill="${N}"/><circle cx="29" cy="27" r="4" fill="${N}"/><g fill="#C9D3E3"><circle cx="2" cy="31" r="2.4"/><circle cx="4" cy="36" r="1.8"/></g>`,
    sun: `<circle cx="20" cy="20" r="8" fill="#FFC93C" stroke="${N}" stroke-width="2.2"/><g stroke="#FF8A2A" stroke-width="3" stroke-linecap="round"><path d="M20 3v4M20 33v4M3 20h4M33 20h4M8 8l3 3M29 29l3 3M8 32l3-3M29 11l3-3"/></g>`,
    soap: `<rect x="7" y="18" width="26" height="15" rx="6" fill="#FF6FA8" stroke="${N}" stroke-width="2.2"/><g fill="#E3F8FC" stroke="${N}" stroke-width="1.6"><circle cx="15" cy="11" r="5"/><circle cx="26" cy="8" r="3.5"/><circle cx="29" cy="15" r="2.5"/></g>`,
    laugh: `<circle cx="20" cy="20" r="15" fill="#FFC93C" stroke="${N}" stroke-width="2.2"/><path d="M12 16q2-3 4 0M24 16q2-3 4 0" fill="none" stroke="${N}" stroke-width="2.4" stroke-linecap="round"/><path d="M11 22q9 12 18 0z" fill="${N}"/><path d="M15 27q5 3 10 0" fill="none" stroke="#FF6FA8" stroke-width="2.4" stroke-linecap="round"/>`,
    sparkle: `<path d="M13 9h14l2 6v18a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V15z" fill="#fff" stroke="${N}" stroke-width="2.2" stroke-linejoin="round"/><rect x="15" y="4" width="10" height="5" rx="1.5" fill="#2F6FD6"/><path d="M20 19l1.5 4 4 1.5-4 1.5L20 30l-1.5-4-4-1.5 4-1.5z" fill="${CYAN}"/>`,
    bandage: `<rect x="3" y="14" width="34" height="12" rx="6" fill="#FFC9A0" stroke="${N}" stroke-width="2.2" transform="rotate(-30 20 20)"/><rect x="14" y="15" width="12" height="10" rx="2" fill="#fff" transform="rotate(-30 20 20)"/><g fill="#FFC9A0"><circle cx="18" cy="21" r="1"/><circle cx="22" cy="19" r="1"/></g>`,
    spark: `<path d="M6 34l14-14" stroke="${N}" stroke-width="5" stroke-linecap="round"/><path d="M20 20l5-5" stroke="#5A6B92" stroke-width="4" stroke-linecap="round"/><g fill="#FFC93C" stroke="#FF8A2A" stroke-width="1.4"><path d="M29 11l2-7 1 7 7 1-7 2-2 7-1-7-7-1z"/></g><circle cx="34" cy="22" r="2" fill="#FF8A2A"/><circle cx="22" cy="6" r="1.6" fill="#FF8A2A"/>`,
    extinguisher: `<rect x="13" y="12" width="14" height="25" rx="5" fill="#FF4B4B" stroke="${N}" stroke-width="2.2"/><path d="M17 12V7h6v5M23 8h8l3 4" fill="none" stroke="${N}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><rect x="15" y="20" width="10" height="7" rx="2" fill="#fff"/>`,
    cake: `<rect x="7" y="20" width="26" height="15" rx="3" fill="#FFC9A0" stroke="${N}" stroke-width="2.2"/><path d="M7 25q4 4 8 0t9 0t9 0" fill="none" stroke="#FF6FA8" stroke-width="3"/><rect x="18" y="11" width="4" height="9" rx="1" fill="${CYAN}" stroke="${N}" stroke-width="1.5"/><path d="M20 4q3 4 0 6q-3-2 0-6z" fill="#FF8A2A"/>`,
    flag: `<path d="M10 36V5" stroke="${N}" stroke-width="3" stroke-linecap="round"/><path d="M11 6h22v16H11z" fill="#fff" stroke="${N}" stroke-width="2"/><g fill="${N}"><rect x="11" y="6" width="5.5" height="5.3"/><rect x="22" y="6" width="5.5" height="5.3"/><rect x="16.5" y="11.3" width="5.5" height="5.3"/><rect x="27.5" y="11.3" width="5.5" height="5.3"/><rect x="11" y="16.6" width="5.5" height="5.3"/><rect x="22" y="16.6" width="5.5" height="5.3"/></g>`,
    banana: `<path d="M8 12q2 20 24 18q-2 6-12 5Q6 32 6 14z" fill="#FFC93C" stroke="${N}" stroke-width="2.2" stroke-linejoin="round"/><path d="M8 12l-2-6" stroke="#5CC94B" stroke-width="3" stroke-linecap="round"/><path d="M12 20q4 8 14 9" fill="none" stroke="#E8A91F" stroke-width="2"/>`,
    battery: `<rect x="8" y="9" width="24" height="26" rx="4" fill="#5CC94B" stroke="${N}" stroke-width="2.2"/><rect x="16" y="5" width="8" height="4" rx="1" fill="${N}"/><path d="M22 14l-6 9h6l-3 8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`,
    cylinder: `<rect x="11" y="10" width="18" height="27" rx="7" fill="#2F6FD6" stroke="${N}" stroke-width="2.2"/><path d="M16 10V5h8v5" fill="#C9D3E3" stroke="${N}" stroke-width="2"/><rect x="14" y="19" width="12" height="7" rx="2" fill="#fff"/>`,
    leaf: `<path d="M8 32C6 16 18 6 34 6c0 16-10 28-26 26z" fill="#5CC94B" stroke="${N}" stroke-width="2.2" stroke-linejoin="round"/><path d="M8 32L26 14M15 25h7M19 21v-6" stroke="#3A9A2C" stroke-width="2" stroke-linecap="round"/>`
  });
  const icon = k => `<svg viewBox="0 0 40 40" aria-hidden="true">${ICONS[k] || ICONS.drop}</svg>`;

  /* ---------- confetti ---------- */
  function confetti(el, n) {
    const cols = NL.season === 'christmas' ? ['#E8384F', '#2E9E5B', '#FFC93C', '#FFFFFF', '#E8384F', '#5CC94B']
      : ['#FF8A2A', '#5CC94B', '#FFC93C', '#1EC8E8', '#2F6FD6', '#FF6FA8'];
    let h = '';
    for (let i = 0; i < n; i++) {
      const r = Math.random, w = 8 + r() * 8, round = r() > .7;
      h += `<i style="left:${(r() * 100).toFixed(1)}%;width:${w.toFixed(0)}px;height:${(round ? w : w * .5).toFixed(0)}px;border-radius:${round ? '50%' : '2px'};background:${cols[i % cols.length]};animation-duration:${(2.2 + r() * 2).toFixed(2)}s;animation-delay:${(r() * .6).toFixed(2)}s;--drift:${Math.round(r() * 120 - 60)}px;--spin:${Math.round(360 + r() * 540)}deg"></i>`;
    }
    el.innerHTML = h;
  }

  const ballHTML = (e, cls) => `<span class="${('ball ' + e + ' ' + (cls || '')).trim()}">${e}</span>`;

  /* fill any static [data-robo] / [data-flask] / [data-mol] placeholders in the page */
  function hydrate(root) {
    (root || document).querySelectorAll('[data-robo]').forEach(el => setRobo(el, el.dataset.robo));
    (root || document).querySelectorAll('[data-flask]').forEach(el => { el.innerHTML = flask(); });
    (root || document).querySelectorAll('[data-mol]').forEach(el => { el.innerHTML = mol(el.dataset.mol, el.hasAttribute('data-anim')); });
  }
  const MOODS = ['happy', 'wave', 'cheer', 'think', 'oops', 'hint'];
  function setRobo(el, mood) {
    if (el._mood === mood) return;
    el._mood = mood;
    el.classList.remove(...MOODS);
    el.classList.add('robo', mood);
    el.innerHTML = robo(mood);
  }

  NL.art = { robo, flask, mol, icon, confetti, ball: ballHTML, hydrate, setRobo };
})();
