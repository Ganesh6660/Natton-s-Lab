/* Natton's Lab — the round on screen. The server runs the round (lib/engine.js): it deals the
   molecules, keeps the clock and works out the points. This file sends what the player does
   (MIX, hint, skip) and shows the answers: the celebration, points, combos, TURBO TIME and
   the race against the champ. Adding and removing atoms stays instant, in the browser. */
window.NL = window.NL || {};
NL.ROUND_SECONDS = 60;                // the server says the real length when a round starts

NL.game = (function () {
  const ui = NL.ui, L = NL.LINES, api = NL.api;
  const FLASK_MAX = 8;              // atoms the flask can hold (boss molecules need 8)
  const HINT_AFTER = { junior: 8, pro: 12 };   // seconds of no action before Robo's first hint
  const HINT2_AFTER = 7;            // more seconds before the atom starts to glow
  const MIN_REVEAL_MS = 300;        // earliest a tap can skip the celebration
  const PREFETCH_MS = 200;          // ask for the next mission this long before the celebration ends
  const TURBO_AT = 15;              // last seconds are worth double (the server decides the points)
  const STREAK_MARKS = [3, 5, 8, 10];

  const S = { running: false };
  let loop = 0, lastT = 0, revealTimer = 0, prefetchTimer = 0, revealAt = 0, onEnd = null, onFail = null, timers = [], gen = 0;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  /* ---------- what the player can see (the server only sends what may be shown) ---------- */
  const showRecipe = () => !!(S.mission && S.mission.recipe);
  const showFormula = () => !!(S.mission && S.mission.formula);
  NL.view = { showRecipe, showFormula };

  /* molecules the server has revealed (built ones), for the shelf, celebration and end screen */
  function remember(m) { if (!NL.MOLECULES.some(x => x.id === m.id)) NL.MOLECULES.push(m); }

  function setMission(v) {
    S.mission = { n: v.n, id: 'm' + v.n, level: v.level, icon: v.icon, mission: v.mission, points: v.points,
      formula: v.formula || null, recipe: v.recipe || null, name: v.name || '' };
    Object.assign(S, { flask: [], hintLevel: 0, wrongThis: 0, diff: null, idle: 0 });
    ui.renderMission(S.mission, S);
    ui.renderAll(S);
    if (S.mission.level === 4) NL.sound.play('boss');
  }

  function missionLine() {
    const m = S.mission;
    if (!showFormula()) return m.mission + ' ' + L.missionPro;
    if (m.level === 4) return '<b>BOSS molecule!</b> ' + m.mission;
    return m.mission + (S.mode === 'junior' ? ' Can you help me make it?' : '');
  }

  /* the server's numbers win: time left, points, combo */
  function sync(st) {
    if (!st) return;
    S.timeLeft = st.timeLeftMs / 1000;
    S.points = st.points;
    S.streak = st.streak;
    S.combo = st.combo;
  }

  /* ---------- round lifecycle ---------- */
  async function start(mode, endCallback, failCallback) {
    stop();
    const my = ++gen;
    onEnd = endCallback; onFail = failCallback;
    Object.assign(S, { mode, timeLeft: NL.ROUND_SECONDS, points: 0, streak: 0, combo: 1, bestStreak: 0, misses: 0, built: [],
      mission: null, flask: [], running: false, paused: true, accepting: false, busy: false, said10: false, lastSec: 99,
      turbo: false, champ: null, record: false, nextP: null, pendingAtoms: [], hintBusy: false });
    ui.renderTimer(S.timeLeft, false);
    ui.renderScore(0, 0);
    ui.renderStreak(0, 1);
    ui.renderShelf([]);
    ui.renderChamp(null, 0, false);
    ui.say(NL.pick(L.ready), 'wave');
    ui.overlay('countdown', true);
    ui.countNum('3');

    let data;
    try { data = await api.start(mode); }
    catch (e) { if (my === gen) fail(e); return; }
    if (my !== gen) return;                                    // left the screen meanwhile

    if (data.roundMs) NL.ROUND_SECONDS = data.roundMs / 1000;
    S.champ = data.champ;
    ui.renderChamp(S.champ, 0, false);
    setMission(data.mission);
    sync(data.status);
    ui.renderTimer(S.timeLeft, false);
    /* 3, 2, 1, GO! (quick) */
    const step = data.startsInMs / 4;
    ['3', '2', '1', 'GO!'].forEach((t, i) => later(() => { ui.countNum(t); NL.sound.play(t === 'GO!' ? 'go' : 'count'); }, i * step));
    later(() => {
      ui.overlay('countdown', false);
      S.running = true; S.paused = false; S.accepting = true;
      ui.say(missionLine(), 'happy');
      lastT = performance.now();
      loop = setInterval(tick, 100);
    }, data.startsInMs);
  }

  function stop() {
    gen++;
    api.stop();
    clearInterval(loop); clearTimeout(revealTimer); clearTimeout(prefetchTimer);
    timers.forEach(clearTimeout); timers = [];
    S.running = false; S.accepting = false;
    NL.reveal.hide();
    ui.overlay('countdown', false); ui.overlay('timeup', false); ui.toast(null);
    ui.setTurbo(false); NL.sound.setFast(false);
  }

  function tick() {
    /* real elapsed time, so a tab in the background (where timers slow down) stays in step with the server */
    const now = performance.now(), dt = Math.min(120, (now - lastT) / 1000);
    lastT = now;
    if (!S.running || S.paused) return;
    S.timeLeft -= dt;
    S.idle += dt;
    const sec = Math.ceil(S.timeLeft);
    if (sec !== S.lastSec) {
      S.lastSec = sec;
      if (sec <= 10 && sec > 0) NL.sound.play('tick');
      if (sec === 10 && !S.said10) { S.said10 = true; ui.say(L.last10, 'think', 2000); }
    }
    if (!S.turbo && S.timeLeft <= TURBO_AT) {
      S.turbo = true;
      ui.setTurbo(true); NL.sound.setFast(true); NL.sound.play('turbo');
      ui.toast('TURBO TIME!', 'Double points!');
      ui.say(L.turbo, 'cheer', 2000);
    }
    ui.renderTimer(S.timeLeft, false);
    if (S.timeLeft <= 0) return timeUp();
    if (S.accepting && !S.busy && S.hintLevel === 0 && S.idle >= HINT_AFTER[S.mode]) setHint(1);
    else if (S.accepting && !S.busy && S.hintLevel === 1 && S.idle >= HINT2_AFTER) setHint(2);
  }

  function timeUp() {
    S.running = false; S.accepting = false; S.timeLeft = 0;
    clearInterval(loop); clearTimeout(revealTimer); clearTimeout(prefetchTimer);
    NL.reveal.hide();
    ui.renderTimer(0, false);
    ui.setTurbo(false); NL.sound.setFast(false);
    NL.sound.play('whistle');
    ui.overlay('timeup', true);
    const my = gen, shownAt = performance.now();
    let tries = 0;
    const finish = () => api.end().then(r => {
      if (my !== gen) return;
      const wait = Math.max(0, 1300 - (performance.now() - shownAt));
      later(() => {
        ui.overlay('timeup', false);
        onEnd && onEnd(Object.assign({}, r, { roundId: api.roundId, champ: r.champ || S.champ }));
      }, wait);
    }).catch(e => {
      if (my !== gen) return;
      /* our clock ran a little ahead of the server's: wait for it */
      if (e.code === 'not_over' && tries++ < 3) { later(finish, Math.min(4000, (e.data.timeLeftMs || 1000)) + 250); return; }
      fail(e);
    });
    finish();
  }

  /* something went wrong with the server: end the round calmly */
  function fail(e) {
    if (e && e.code === 'old_round') return;
    console.warn('Natton\'s Lab:', e && (e.code || e.message));
    stop();
    onFail && onFail(e);
  }
  /* answers that are part of the game (not errors) */
  function handle(e) {
    if (!S.running && !(e && e.code === 'too_fast')) return;
    if (e && e.code === 'old_round') return;
    if (e && (e.code === 'time_up' || e.code === 'round_over')) { if (S.running) timeUp(); return; }   // the server's clock ran out first
    if (e && e.code === 'too_fast') { ui.say(L.tooFast, 'oops', 2000); return; }
    fail(e);
  }

  /* ---------- player actions ---------- */
  const canAdd = () => S.running && S.accepting && !S.paused && !S.busy;
  /* tapping an atom during the celebration skips straight to the next mission */
  const canTouch = () => canAdd() || (S.running && S.paused && performance.now() - revealAt > MIN_REVEAL_MS);

  function touched() { S.idle = 0; if (S.diff) S.diff = null; }

  function add(e) {
    if (S.running && S.paused) { if (S.pendingAtoms.length < FLASK_MAX) S.pendingAtoms.push(e); next(true); return; }
    if (!canAdd()) return;
    if (S.flask.length >= FLASK_MAX) {
      NL.sound.play('full'); ui.flaskFX('full', 450); ui.say(L.full, 'think', 2000);
      return;
    }
    S.flask.push(e);
    touched();
    NL.sound.play('pop');
    ui.renderAll(S);
    if (S.hintLevel >= 2) hintLine();
  }

  function removeAt(i) {
    if (!canAdd() || i < 0 || i >= S.flask.length) return;
    S.flask.splice(i, 1);
    touched();
    NL.sound.play('remove');
    ui.renderAll(S);
    if (S.hintLevel >= 2) hintLine();
  }
  const undo = () => removeAt(S.flask.length - 1);

  function mix() {
    if (S.running && S.paused) { next(); return; }
    if (!canAdd()) return;
    if (!S.flask.length) { NL.sound.play('full'); ui.say(NL.pick(L.empty), 'think', 2000); return; }
    S.idle = 0;
    S.busy = true;
    NL.sound.play('mix');
    ui.flaskFX('mixing', 300);
    const flask = S.flask.slice(), n = S.mission.n;
    api.mix(flask).then(res => {
      S.busy = false;
      if (!S.running || S.mission.n !== n) return;
      res.ok ? success(res) : wrong(res, flask);
    }).catch(e => { S.busy = false; handle(e); });
  }

  function success(res) {
    const m = res.molecule;
    remember(m);
    sync(res.status);
    S.bestStreak = Math.max(S.bestStreak, S.streak);
    S.built.push(m.id);
    S.paused = true;
    ui.renderTimer(S.timeLeft, true);
    ui.renderScore(S.points, S.built.length, true);
    ui.renderStreak(S.streak, S.combo);
    ui.renderShelf(S.built);
    NL.sound.play('success');
    const mark = STREAK_MARKS.includes(S.streak);
    let line = mark ? L.streak[S.streak] : NL.fill(NL.pick(L.cheer), { name: m.name });
    if (mark) later(() => NL.sound.play('streak'), 500);
    /* passing the champ */
    if (res.record) { S.record = true; line = L.record; later(() => NL.sound.play('record'), 350); }
    ui.renderChamp(S.champ, S.points, S.record);
    const ms = res.revealMs;
    NL.reveal.show(m, line, ms, { pts: res.pts, tags: res.tags, record: res.record });
    revealAt = performance.now();
    S.nextP = null; S.pendingAtoms = [];
    prefetchTimer = setTimeout(askNext, Math.max(0, ms - PREFETCH_MS));
    revealTimer = setTimeout(() => next(true), ms);
  }

  function askNext() {
    if (!S.nextP) S.nextP = api.next();
    return S.nextP;
  }

  /* end of the celebration: by timer, tap, key or the next atom */
  function next(force) {
    if (!S.running || !S.paused || S.advancing) return;
    if (!force && performance.now() - revealAt < MIN_REVEAL_MS) return;
    S.advancing = true;
    clearTimeout(revealTimer); clearTimeout(prefetchTimer);
    askNext().then(res => {
      S.advancing = false; S.nextP = null;
      if (!S.running) return;
      NL.reveal.hide();
      if (STREAK_MARKS.includes(S.streak)) ui.spinRobo();
      setMission(res.mission);
      sync(res.status);
      ui.say(missionLine(), 'happy');
      S.paused = false; S.accepting = true;
      lastT = performance.now();
      ui.renderTimer(S.timeLeft, false);
      const atoms = S.pendingAtoms.splice(0);
      atoms.forEach(add);
    }).catch(e => { S.advancing = false; S.nextP = null; handle(e); });
  }

  function wrong(res, flask) {
    S.misses++; S.wrongThis++;
    S.streak = 0;
    ui.renderStreak(0, 1);
    NL.sound.play('wrong');
    ui.flaskFX('shake', 650);
    ui.puffFX();
    let msg;
    if (showRecipe()) {
      /* recipe is visible: say exactly what to change, with badges */
      S.diff = true;
      const have = ui.count(flask), need = S.mission.recipe;
      const keys = new Set([...Object.keys(have), ...Object.keys(need)]);
      const parts = [];
      for (const k of keys) { const d = (need[k] || 0) - (have[k] || 0); if (d > 0) parts.push(`<b>${d === 1 ? 'one' : d} more ${ui.NAMES[k]}</b>`); }
      const extra = [...keys].filter(k => (have[k] || 0) > (need[k] || 0))
        .map(k => { const d = have[k] - (need[k] || 0); return `<b>${d === 1 ? 'one' : d} ${ui.NAMES[k]}</b> too many`; });
      msg = NL.pick(L.wrongStart) + ' ';
      if (parts.length) msg += `We need ${parts.join(' and ')}.`;
      if (extra.length) msg += (parts.length ? ' And ' : '') + extra.join(' and ') + (parts.length ? '.' : '!');
      msg += ' ' + NL.pick(L.wrongEnd);
    } else {
      /* recipe hidden: the server only says how many atoms, so the answer is not given away */
      msg = flask.length === res.atoms ? NL.pick(L.wrongProCount) : NL.fill(NL.pick(L.wrongPro), { n: res.atoms });
    }
    ui.say(msg, 'oops', 3000);
    ui.renderAll(S);
    /* after 2+ misses on the same mission, Robo steps in with a hint once he has finished talking */
    const level = S.wrongThis >= 3 ? 2 : S.wrongThis >= 2 ? Math.max(1, S.hintLevel + 1) : 0, n = S.mission.n;
    if (level) later(() => { if (S.running && S.mission.n === n && !S.paused) setHint(level, level === 1 && S.mode === 'junior'); }, 2200);
  }

  function skip() {
    if (S.running && S.paused) { next(); return; }
    if (!canAdd()) return;
    S.busy = true;
    NL.sound.play('click');
    api.skip().then(res => {
      S.busy = false;
      if (!S.running) return;
      setMission(res.mission);
      sync(res.status);
      ui.renderStreak(0, 1);
      ui.say(NL.pick(L.skip) + ' ' + missionLine(), 'happy');
    }).catch(e => { S.busy = false; handle(e); });
  }

  /* ---------- hints ---------- */
  /* The first hint goes to the server: it opens the recipe if it was hidden, and in Pro mode it
     halves this molecule's points. The atom glow (level 2) is shown here. */
  function setHint(level, quiet) {
    if (level <= S.hintLevel || S.hintBusy) return;
    const n = S.mission.n;
    const apply = () => {
      if (S.hintLevel === 0) S.hints = (S.hints || 0) + 1;
      S.hintLevel = Math.min(2, level);
      S.idle = 0;
      ui.renderMission(S.mission, S, true);
      ui.renderAll(S);
      if (quiet && S.hintLevel === 1) return;
      NL.sound.play('hint');
      hintLine();
    };
    if (S.hintLevel > 0) return apply();
    S.hintBusy = true;
    api.hint().then(res => {
      S.hintBusy = false;
      if (!S.running || S.mission.n !== n) return;
      Object.assign(S.mission, { recipe: res.recipe, formula: res.formula, name: res.name });
      apply();
    }).catch(e => { S.hintBusy = false; handle(e); });
  }

  function hintLine() {
    const m = S.mission;
    if (!m.recipe) return;
    const list = Object.entries(m.recipe).map(([e, n]) => `<b>${n} ${ui.NAMES[e]}</b>`).join(' and ');
    if (S.hintLevel === 1) {
      ui.say(NL.fill(S.mode === 'pro' ? L.hint1Pro : L.hint1, { name: m.name, formula: m.formula, list }), 'think');
      return;
    }
    const need = ui.nextNeeded(S), ex = ui.extras(S);
    if (need) {
      const have = ui.count(S.flask)[need] || 0, missing = m.recipe[need] - have;
      ui.say(NL.fill(L.hint2, { a: missing === 1 ? 'one' : missing, atom: ui.NAMES[need] }), 'hint');
    } else if (ex.length) ui.say(NL.fill(L.hint2Extra, { atom: ui.NAMES[S.flask[ex[0]]] }), 'hint');
    else ui.say(L.hint2Mix, 'cheer');
  }

  /* Robo says it while the network is wobbly and an action is being retried */
  api.onTrouble = i => { if (S.running && i === 0) ui.say(L.net, 'think', 2500); };

  return {
    start, stop, add, removeAt, undo, mix, skip, next, canAdd, canTouch,
    get state() { return S; },
    get inReveal() { return S.running && S.paused; }
  };
})();
