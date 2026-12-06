/* Natton's Lab: the Christmas skin (only while NL.season is 'christmas', see season.js).
   Adds snow and twinkly lights to the screens, a snowy hill and a tree on the start screen,
   and Robo's festive lines. Robo's Santa hat is drawn in art.js; colours are in css/season.css.
   Snow stays off the game screen so nothing covers the atoms. */
(function () {
  if (NL.season !== 'christmas') return;

  /* ---------- what Robo says ---------- */
  const L = NL.LINES;
  Object.assign(L, {
    greet: "Ho ho ho! <b>Merry Christmas!</b> I'm <b>Robo</b>, Santa's lab helper. Let's build molecules <b>together!</b>",
    turbo: "<b>TURBO TIME!</b> Faster than Santa's sleigh, go go go!",
    record: '<b>NEW RECORD!</b> The best Christmas present ever!',
    board: 'Great job, <b>{player}</b>! Merry Christmas! Play again?',
    boardIdle: "Who wants to build molecules with Santa's lab helper?",
    boardEmpty: 'Be the first scientist on the Christmas board!',
    end: { 1: "Great try! Let's play again, Christmas scientist!", 2: 'We make a <b>great team!</b> Ho ho ho!', 3: "You're a <b>super scientist!</b> Best Christmas ever!" },
    praise: { 1: 'Great start, scientist!', 2: 'We make a great team!', 3: 'Super scientist duo! Ho ho ho!' }
  });
  L.ready = L.ready.concat(['Ho ho ho! Ready, scientist?', "Jingle all the way… to the lab! Let's go!"]);
  L.cheer = L.cheer.concat(['Ho ho ho! <b>{name}!</b> Santa would be proud!', 'A merry <b>{name}!</b> High five!', '<b>{name}!</b> Better than a Christmas present!']);
  L.streak = Object.assign({}, L.streak, { 5: '5 in a row! Jingle bells, you rock!' });

  /* ---------- decorations ---------- */
  const BULBS = ['#E8384F', '#FFC93C', '#5CC94B', '#1EC8E8'];
  function lights(n) {
    let h = '<svg class="decor-wire" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0 4Q100 40 200 4T400 4T600 4T800 4T1000 4T1200 4" fill="none" stroke="#2E5A3A" stroke-width="3"/></svg>';
    for (let i = 0; i < n; i++) {
      const c = BULBS[i % 4], top = 2 + 18 * Math.abs(Math.sin(((i + 0.5) / (n / 6)) * Math.PI));
      h += `<i class="decor-bulb" style="left:calc(${(((i + 0.5) / n) * 100).toFixed(2)}% - 6px);top:${top.toFixed(1)}px;background:${c};box-shadow:0 0 12px ${c};animation-delay:${(i % 4) * 0.4}s"></i>`;
    }
    return h;
  }
  function snow(n) {
    let h = '';
    for (let i = 0; i < n; i++) {
      const size = 3 + ((i * 7) % 6);
      h += `<i class="decor-flake" style="left:${(i * 61) % 100}%;width:${size}px;height:${size}px;animation-duration:${7 + ((i * 13) % 8)}s;animation-delay:-${(i * 29) % 14}s"></i>`;
    }
    return h;
  }
  const HILL = '<svg class="decor-hill" viewBox="0 0 1366 120" preserveAspectRatio="none"><path d="M0 60Q180 10 380 50T780 40T1140 30T1366 50V120H0Z" fill="#fff"/><path d="M0 80Q240 40 520 76T1040 66T1366 72V120H0Z" fill="#E3F0FF"/></svg>';
  const TREE = `<svg class="decor-tree" viewBox="0 0 120 160" aria-hidden="true">
<rect x="52" y="128" width="16" height="22" rx="3" fill="#8A5A2B"/>
<path d="M60 18L104 132H16Z" fill="#2E7D4F" stroke="#16295E" stroke-width="3" stroke-linejoin="round"/>
<path d="M60 18L92 100H28Z" fill="#3A9A5E"/><path d="M60 18L80 64H40Z" fill="#4CB572"/>
<path d="M34 112Q60 96 90 108M42 80Q60 70 80 78" fill="none" stroke="#FFC93C" stroke-width="3" stroke-linecap="round"/>
<circle cx="44" cy="118" r="5" fill="#E8384F"/><circle cx="74" cy="114" r="5" fill="#1EC8E8"/><circle cx="60" cy="88" r="5" fill="#FFC93C"/><circle cx="50" cy="66" r="4" fill="#E8384F"/><circle cx="70" cy="56" r="4" fill="#5CC94B"/>
<path class="decor-star" d="M60 2l4.5 9 10 1.4-7.3 7 1.8 10L60 24.6 51 29.4l1.8-10-7.3-7 10-1.4z" fill="#FFC93C" stroke="#16295E" stroke-width="2" stroke-linejoin="round"/>
</svg>`;

  const decor = (screen, inner) => {
    const el = document.createElement('div');
    el.className = 'decor';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = inner;
    document.getElementById(screen).prepend(el);
  };
  decor('scr-splash', lights(26) + snow(44) + HILL + TREE);
  decor('scr-meet', lights(26) + snow(30));
  decor('scr-game', lights(26));
  decor('scr-end', lights(26) + snow(30));
  decor('scr-board', lights(26) + snow(40));

  /* a Christmas greeting on the start screen */
  const presents = document.querySelector('#scr-splash .presents');
  if (presents) presents.insertAdjacentHTML('beforebegin', '<div class="xmas-tag">Merry Christmas!</div>');
})();
