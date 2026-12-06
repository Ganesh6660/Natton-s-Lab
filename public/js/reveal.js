/* Natton's Lab — the success moment: molecule assembles, confetti, fun fact, high five. */
window.NL = window.NL || {};

NL.reveal = (function () {
  const $ = id => document.getElementById(id);
  let raysDrawn = false;

  function drawRays() {
    if (raysDrawn) return;
    let p = '';
    for (let a = 0; a < 16; a++) {
      const t = a * Math.PI / 8;
      p += `<path d="M0 0L${(100 * Math.cos(t)).toFixed(1)} ${(100 * Math.sin(t)).toFixed(1)}L${(100 * Math.cos(t + .2)).toFixed(1)} ${(100 * Math.sin(t + .2)).toFixed(1)}Z" fill="#FFC93C"/>`;
    }
    $('rays').innerHTML = p;
    raysDrawn = true;
  }

  /* m = molecule, line = what Robo says, ms = how long before the next mission,
     score = { pts, tags: [{t, c}], record } */
  function show(m, line, ms, score) {
    drawRays();
    NL.ui.toast(null);                     // never stack the TURBO banner on top of the celebration
    const title = m.name.toUpperCase() + '!';
    $('rvTitle').className = 'rv-title' + (title.length > 15 ? ' xlong' : title.length > 9 ? ' long' : '');
    $('rvTitle').setAttribute('aria-label', m.name);
    let i = 0;                                   // letters pop in one by one, but a word never breaks in the middle
    $('rvTitle').innerHTML = title.split(' ').map(w => `<span class="w">${[...w].map(c => `<span style="animation-delay:${(.08 + i++ * .025).toFixed(2)}s">${c}</span>`).join('')}</span>`).join(' ');
    $('rvFormula').innerHTML = m.formula;
    const sc = score || { pts: 0, tags: [] };
    $('rvPts').textContent = '+' + NL.ui.fmt(sc.pts);
    $('rvTags').innerHTML = sc.tags.map((g, i) => `<span class="tag ${g.c}" style="animation-delay:${(.25 + i * .08).toFixed(2)}s">${g.t}</span>`).join('');
    $('rvRecord').hidden = !sc.record;
    $('reveal').classList.toggle('boss', m.level === 4);
    $('rvMol').innerHTML = NL.art.mol(m.id, true);
    $('rvFact').textContent = m.fact;
    $('rvBubble').innerHTML = line;
    $('rvBar').style.setProperty('--d', (ms / 1000) + 's');
    NL.art.confetti($('rvConfetti'), 60);
    $('reveal').hidden = false;
  }

  function hide() {
    $('reveal').hidden = true;
    $('rvConfetti').innerHTML = '';
  }

  return { show, hide };
})();
