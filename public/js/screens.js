/* Natton's Lab — screens and everything the player sees.
   game.js decides WHAT happens; this file decides how it LOOKS. */
window.NL = window.NL || {};

NL.ui = (function () {
  const $ = id => document.getElementById(id);
  const art = NL.art;
  const NAMES = Object.fromEntries(NL.ATOMS.map(a => [a.e, a.name]));
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8z" fill="#FFC93C" stroke="#16295E" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const restart = el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; };

  /* ---------- screens ---------- */
  let current = 'splash';
  const hooks = {};
  function show(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'scr-' + name));
    document.body.classList.toggle('in-game', name === 'game');
    document.body.classList.toggle('on-splash', name === 'splash');
    document.body.classList.toggle('on-board', name === 'board');
    current = name;
    if (hooks[name]) hooks[name]();
  }

  /* ---------- Robo ---------- */
  let revertTimer = 0;
  function say(html, mood, revertMs) {
    const b = $('bubble');
    b.innerHTML = html;
    restart(b);
    art.setRobo($('robo'), mood || 'happy');
    clearTimeout(revertTimer);
    if (revertMs) revertTimer = setTimeout(() => art.setRobo($('robo'), 'happy'), revertMs);
  }
  function spinRobo() {
    const r = $('robo'); r.classList.remove('spin'); void r.offsetWidth; r.classList.add('spin');
    setTimeout(() => r.classList.remove('spin'), 900);
  }

  /* ---------- game screen ---------- */
  function buildTray() {
    $('tray').innerHTML = NL.ATOMS.map(a =>
      `<button class="atom" type="button" data-e="${a.e}" aria-label="Add ${a.name} (${a.key})"><span class="key">${a.key}</span>${art.ball(a.e)}<span class="nm">${a.name}</span></button>`).join('');
  }

  const count = list => list.reduce((c, e) => (c[e] = (c[e] || 0) + 1, c), {});

  const fmt = n => Math.round(n).toLocaleString('en-US');
  const STARS_AT = [1500, 3500];                       // points for 2 and 3 stars
  const starsFor = pts => pts >= STARS_AT[1] ? 3 : pts >= STARS_AT[0] ? 2 : 1;

  /* mission card: clue, level badge, and the formula (hidden as "?" in Pro clue mode) */
  function renderMission(m, s, quiet) {
    $('missionIco').innerHTML = art.icon(m.icon);
    $('missionTitle').textContent = m.mission;
    const showF = NL.view.showFormula();
    $('formula').innerHTML = showF ? m.formula : '?';
    $('formula').classList.toggle('secret', !showF);
    const pts = NL.LEVEL_POINTS[m.level];
    $('missionNeed').innerHTML = m.level === 4 ? `<span class="lvl boss">BOSS · ${pts} pts</span>` : `<span class="lvl l${m.level}">Level ${m.level} · ${pts} pts</span>`;
    $('mission').classList.toggle('boss', m.level === 4);
    if (quiet) return;
    restart($('mission'));
    $('mission').style.animation = 'pop .35s cubic-bezier(.3,1.6,.5,1) both';
  }

  /* recipe slots: shown in Easy mode, or in Challenge once Robo gives a hint */
  function renderSlots(s) {
    const m = s.mission, el = $('slots');
    if (!NL.view.showRecipe()) {
      el.innerHTML = `<span class="mystery"><span class="ball">?</span><span class="ball">?</span>${s.mission.level <= 2 ? 'Read the formula!' : 'Work it out from the clue!'}</span>`;
      return;
    }
    const have = count(s.flask), need = nextNeeded(s);
    let html = '', first = true;
    for (const [e, n] of Object.entries(m.recipe)) {
      if (!first) html += '<span class="plus">+</span>';
      first = false;
      for (let i = 0; i < n; i++) {
        const filled = (have[e] || 0) > i;
        const want = !filled && e === need && i === (have[e] || 0) && (s.hintLevel >= 2 || s.diff);
        html += art.ball(e, (filled ? '' : 'dim') + (want ? ' want' : ''));
      }
    }
    el.innerHTML = html;
  }

  /* first atom still missing from the recipe (in recipe order), or null */
  function nextNeeded(s) {
    if (!s.mission || !s.mission.recipe) return null;
    const have = count(s.flask);
    for (const [e, n] of Object.entries(s.mission.recipe)) if ((have[e] || 0) < n) return e;
    return null;
  }
  /* atoms in the flask that are not part of the recipe or are too many */
  function extras(s) {
    if (!s.mission || !s.mission.recipe) return [];
    const left = Object.assign({}, s.mission.recipe), out = [];
    s.flask.forEach((e, i) => { if (left[e] > 0) left[e]--; else out.push(i); });
    return out;
  }

  function renderFlask(s) {
    const ex = s.diff ? extras(s) : [];
    $('inflask').classList.toggle('many', s.flask.length > 5);
    $('inflask').innerHTML = s.flask.map((e, i) => {
      const extra = ex.includes(i);
      return `<span class="ball ${e}${extra ? ' extra' : ''}" data-i="${i}" role="button" tabindex="-1" aria-label="${NAMES[e]}, tap to take out">${e}${extra ? '<span class="badge take">−</span>' : ''}</span>`;
    }).join('');
    $('mixBtn').classList.toggle('ready', s.flask.length > 0 && !nextNeeded(s) && !extras(s).length && s.hintLevel >= 1);
  }

  /* tray: "+n" badges after a wrong mix, glow on the atom Robo is hinting at */
  function renderTray(s) {
    const have = count(s.flask), need = s.mission ? nextNeeded(s) : null;
    const showGlow = s.hintLevel >= 2 && need;
    document.querySelectorAll('#tray .atom').forEach(b => {
      const e = b.dataset.e;
      b.classList.toggle('glow', !!(showGlow && e === need));
      const old = b.querySelector('.badge'); if (old) old.remove();
      if (s.diff && s.mission && s.mission.recipe) {
        const miss = (s.mission.recipe[e] || 0) - (have[e] || 0);
        if (miss > 0) b.insertAdjacentHTML('beforeend', `<span class="badge add">+${miss}</span>`);
      }
    });
    const ex = s.mission ? extras(s).length : 0;
    $('undoBtn').classList.toggle('glow', s.hintLevel >= 2 && !need && ex > 0);
  }

  function renderAll(s) { renderSlots(s); renderFlask(s); renderTray(s); }

  function renderTimer(t, paused) {
    const secs = Math.max(0, Math.ceil(t));
    $('timerNum').textContent = secs;
    $('timerBar').style.setProperty('--p', Math.max(0, t / NL.ROUND_SECONDS));
    $('timer').classList.toggle('last10', secs <= 10 && secs > 0);
    $('timer').classList.toggle('paused', !!paused);
    $('timer').setAttribute('aria-label', secs + ' seconds left');
  }

  function renderScore(points, molecules, bump) {
    $('scoreNum').textContent = fmt(points);
    $('shelfCount').textContent = molecules;
    if (bump) { const sc = $('score'); sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump'); }
  }

  function renderStreak(n, combo) {
    const st = $('streak');
    st.hidden = n < 2;
    $('streakTxt').textContent = n + ' in a row' + (combo > 1 ? ' · ×' + combo : '!');
    $('streakMult').textContent = combo > 1 ? '×' + combo : n;
    if (n >= 2) { st.classList.remove('pop'); void st.offsetWidth; st.classList.add('pop'); }
  }

  /* shelf of molecules built this round: newest 5, then "+n more", then an empty "?" jar */
  function renderShelf(built) {
    const shown = built.slice(-5).reverse(), more = built.length - shown.length;
    const byId = id => NL.MOLECULES.find(m => m.id === id);
    $('jars').innerHTML = shown.map(id => `<div class="jar">${art.mol(id)}${esc((byId(id) || {}).name || '')}</div>`).join('') +
      (more > 0 ? `<div class="jar more">+${more} more</div>` : '') + '<div class="jar empty">?</div>';
  }

  /* the score to beat, always visible */
  function renderChamp(champ, points, record) {
    const el = $('champ');
    el.classList.toggle('beaten', !!record);
    if (record) { $('champTxt').innerHTML = '<b>NEW RECORD!</b>'; $('champPts').textContent = fmt(points); return; }
    if (!champ) { $('champTxt').innerHTML = 'Set the first record!'; $('champPts').textContent = ''; return; }
    $('champTxt').innerHTML = 'Beat <b>' + esc(champ.name) + '</b>';
    $('champPts').textContent = fmt(champ.points);
    el.style.setProperty('--p', Math.min(1, points / Math.max(1, champ.points)));
  }
  function setTurbo(on) { $('scr-game').classList.toggle('turbo', !!on); }
  let toastTimer = 0;
  function toast(title, sub) {
    const t = $('toast');
    clearTimeout(toastTimer);
    if (!title) { t.hidden = true; return; }
    t.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ''}`;
    t.hidden = false; restart(t);
    toastTimer = setTimeout(() => { t.hidden = true; }, 1800);
  }

  function flaskFX(cls, ms) {
    const f = $('flask'); f.classList.remove(cls); void f.offsetWidth; f.classList.add(cls);
    setTimeout(() => f.classList.remove(cls), ms || 800);
  }
  function puffFX() {
    const f = $('flask');
    [[30, 2, 54, 0], [46, -6, 66, .15], [60, 2, 50, .3], [38, -14, 44, .45]].forEach(([x, y, sz, d]) => {
      const p = document.createElement('span');
      p.className = 'puff';
      p.style.cssText = `left:${x}%;top:${y}%;width:${sz}px;height:${sz}px;animation-delay:${d}s`;
      f.appendChild(p);
      setTimeout(() => p.remove(), 2800);
    });
  }

  function overlay(id, on) { $(id).hidden = !on; }
  function countNum(text) {
    const n = $('countNum'); n.textContent = text; n.classList.toggle('go', text === 'GO!'); restart(n);
  }

  /* ---------- round end ---------- */
  function renderEnd(r) {
    const stars = starsFor(r.points);
    $('endBubble').innerHTML = r.record ? NL.LINES.record : NL.LINES.end[stars];
    $('endUnit').textContent = 'points!';
    $('endMols').textContent = r.molecules + (r.molecules === 1 ? ' molecule' : ' molecules') + ' built together';
    $('endRank').innerHTML = r.record ? '<b>NEW RECORD!</b> You beat the champ!' : r.rank <= 10 ? `You're <b>#${r.rank}</b> on the ${r.mode === 'pro' ? 'Pro' : 'Junior'} board!` : 'Can you make the top 10 next time?';
    $('endRank').classList.toggle('record', !!r.record);
    $('endStars').innerHTML = [0, 1, 2].map(i => STAR.replace('<svg', `<svg class="${i < stars ? '' : 'off'}"`)).join('');
    $('endStars').setAttribute('aria-label', stars + (stars === 1 ? ' star' : ' stars'));
    $('endPraise').textContent = NL.LINES.praise[stars];
    $('endChips').innerHTML = r.built.slice(0, 10).map(id => `<div title="${id}">${art.mol(id)}</div>`).join('');
    $('endStreak').textContent = 'Best combo ' + r.bestStreak + ' in a row';
    $('endHints').textContent = r.hints === 0 ? 'No hints needed!' : r.hints + (r.hints === 1 ? ' hint' : ' hints') + ' from Robo';
    art.confetti($('endConfetti'), 36);
    $('nameInput').value = '';
    $('nameLen').textContent = '0/12';
    $('saveBtn').disabled = false;
    countUp($('endCount'), r.points);
    stars >= 1 && [0, 1, 2].slice(0, stars).forEach(i => setTimeout(() => NL.sound.play('star', i), 1150 + i * 350));
    return stars;
  }
  function countUp(el, to) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || to === 0) { el.textContent = fmt(to); return; }
    const t0 = performance.now() + 400, dur = 900;
    const step = t => { const p = Math.min(1, Math.max(0, (t - t0) / dur)); el.textContent = fmt(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    el.textContent = 0; requestAnimationFrame(step);
  }

  /* ---------- leaderboard ---------- */
  const COLORS = ['#FF6FA8', '#2F6FD6', '#5CC94B', '#A66BFF', '#FF8A2A', '#1EC8E8', '#2FBF63', '#FF4B4B', '#3B7BFF', '#E8A91F'];
  const CROWN = '<svg class="crown" viewBox="0 0 40 28" aria-hidden="true"><path d="M3 24L1 6l10 8 9-12 9 12 10-8-2 18z" fill="#FFC93C" stroke="#16295E" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="17" r="3" fill="#FF4B4B"/></svg>';
  const SMALLSTAR = '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8z" fill="#FFC93C" stroke="#16295E" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  function renderBoard(mode, myId, myName, loading) {
    document.querySelectorAll('#boardTabs [data-board]').forEach(b => b.setAttribute('aria-pressed', b.dataset.board === mode));
    const top = NL.board.top(10, mode);
    const pod = (e, place) => {
      const cls = 'pod p' + place + (e ? '' : ' empty');
      if (!e) return `<div class="${cls}"><div class="av">?</div><div class="nm">Your name?</div><div class="sc">&nbsp;</div><div class="block">${place}</div></div>`;
      const i = top.indexOf(e);
      return `<div class="${cls}"><div class="av" style="background:${COLORS[i % COLORS.length]}">${esc(e.name.charAt(0))}${place === 1 ? CROWN : ''}</div><div class="nm">${esc(e.name)}${e.id === myId ? ' ★' : ''}</div><div class="sc">${fmt(e.points)} pts · ${e.molecules} mol.</div><div class="block">${place}</div></div>`;
    };
    $('podium').innerHTML = (top[0] ? '<div class="champ-banner">Bow to the champ!</div>' : '') + pod(top[1], 2) + pod(top[0], 1) + pod(top[2], 3);
    const rest = top.slice(3);
    $('list').innerHTML = rest.length ? rest.map((e, k) => {
      const me = e.id === myId;
      return `<div class="row${me ? ' me' : ''}" style="animation-delay:${.15 + k * .07}s"><span class="rk">${k + 4}</span><span class="a" style="background:${COLORS[(k + 3) % COLORS.length]}">${esc(e.name.charAt(0))}</span><span class="n">${esc(e.name)}${me ? '<span class="you">That\'s you!</span>' : ''}</span><span class="st">${SMALLSTAR.repeat(e.stars || 1)}</span><span class="s">${fmt(e.points)}</span></div>`;
    }).join('') : loading ? '' : `<div class="none">${top.length < 3 ? 'Places 4 to 10 are waiting for you!' : 'Places 4 to 10 are still open!'}</div>`;
    const line = loading ? NL.LINES.boardLoading : myName ? NL.fill(NL.LINES.board, { player: esc(myName) }) : (top.length ? NL.LINES.boardIdle : NL.LINES.boardEmpty);
    $('boardBubble').innerHTML = line;
  }
  function renderBack(secsLeft, total) {
    $('backTxt').textContent = 'Back to start in ' + Math.max(0, Math.ceil(secsLeft)) + ' s';
    $('backRing').style.strokeDashoffset = (88 * (1 - secsLeft / total)).toFixed(1);
  }

  return {
    $, esc, show, onShow: (n, f) => { hooks[n] = f; }, get current() { return current; },
    say, spinRobo, buildTray, renderChamp, setTurbo, toast, starsFor, fmt, renderMission, renderAll, renderSlots, renderFlask, renderTray, renderTimer, renderScore, renderStreak, renderShelf,
    flaskFX, puffFX, overlay, countNum, renderEnd, renderBoard, renderBack, nextNeeded, extras, count, NAMES
  };
})();
