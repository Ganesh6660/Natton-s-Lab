/* Natton's Lab — the round: missions that get harder, points, combos, TURBO TIME,
   hints and the race against the champ. */
window.NL = window.NL || {};
NL.ROUND_SECONDS = 90;

NL.game = (function () {
  const ui = NL.ui, L = NL.LINES;
  const FLASK_MAX = 8;              // atoms the flask can hold (boss molecules need 8)
  const HINT_AFTER = { junior: 8, pro: 12 };   // seconds of no action before Robo's first hint
  const HINT2_AFTER = 7;            // more seconds before the atom starts to glow
  const REVEAL_MS = { normal: 1500, boss: 2200 };
  const MIN_REVEAL_MS = 300;        // earliest a tap can skip the celebration
  const TURBO_AT = 15;              // last seconds are worth double
  const STREAK_MARKS = [3, 5, 8, 10];
  const MAX_LEVEL = { junior: 3, pro: 4 };

  const S = { running: false };
  let loop = 0, lastT = 0, revealTimer = 0, revealAt = 0, onEnd = null, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  const byId = id => NL.MOLECULES.find(m => m.id === id);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- what the player can see ---------- */
  /* Junior: recipe always. Pro: formula for levels 1–2 only; from level 3 just the clue, until a hint. */
  const showRecipe = () => S.mode === 'junior' || S.hintLevel >= 1;
  const showFormula = () => showRecipe() || S.mission.level <= 2;
  NL.view = { showRecipe, showFormula };

  /* ---------- missions: a shuffled deck per level, difficulty climbs during the round ---------- */
  function targetLevel(i) {
    if (S.mode === 'junior') return i < 3 ? 1 : i < 6 ? 2 : 3;
    return i < 2 ? 1 : i < 4 ? 2 : i < 7 ? 3 : (i % 2 ? 4 : 3);
  }
  function dealDecks() {
    S.decks = {};
    for (let lv = 1; lv <= MAX_LEVEL[S.mode]; lv++) S.decks[lv] = shuffle(NL.MOLECULES.filter(m => m.level === lv).map(m => m.id));
  }
  function pickMission() {
    const want = targetLevel(S.order), max = MAX_LEVEL[S.mode];
    let id = null;
    /* try the wanted level, then the nearest levels above and below */
    for (const d of [0, 1, -1, 2, -2, 3, -3]) {
      const lv = want + d;
      if (lv >= 1 && lv <= max && S.decks[lv].length) { id = S.decks[lv].shift(); break; }
    }
    if (!id) { dealDecks(); return pickMission(); }   // played them all: shuffle again
    S.order++;
    Object.assign(S, { mission: byId(id), flask: [], hintLevel: 0, wrongThis: 0, diff: null, idle: 0, missionTime: 0 });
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

  /* ---------- points ---------- */
  function scoreFor() {
    const m = S.mission, base = NL.LEVEL_POINTS[m.level];
    const speed = Math.max(0, Math.min(1, (20 - S.missionTime) / 15));     // up to x2 if built within 5 s
    const combo = comboOf(S.streak);
    const hinted = S.mode === 'pro' && S.hintLevel >= 1;
    const tags = [];
    if (speed > 0.05) tags.push({ t: speed > 0.95 ? 'SUPER FAST ×2' : 'FAST ×' + (1 + speed).toFixed(1), c: 'fast' });
    if (combo > 1) tags.push({ t: 'COMBO ×' + combo, c: 'combo' });
    if (S.turbo) tags.push({ t: 'TURBO ×2', c: 'turbo' });
    if (hinted) tags.push({ t: 'HINT ×½', c: 'hint' });
    const pts = Math.round(base * (1 + speed) * combo * (S.turbo ? 2 : 1) * (hinted ? 0.5 : 1) / 10) * 10;
    return { pts, tags };
  }
  function comboOf(n) { return n >= 8 ? 3 : n >= 5 ? 2 : n >= 3 ? 1.5 : 1; }

  /* ---------- round lifecycle ---------- */
  function start(mode, endCallback) {
    stop();
    onEnd = endCallback;
    const champ = NL.board.top(1, mode)[0] || null;
    Object.assign(S, { mode, timeLeft: NL.ROUND_SECONDS, points: 0, streak: 0, bestStreak: 0, misses: 0, hints: 0,
      built: [], order: 0, mission: null, running: false, paused: true, accepting: false, said10: false, lastSec: 99,
      turbo: false, champ, record: false });
    dealDecks();
    ui.renderTimer(S.timeLeft, false);
    ui.renderScore(0, 0);
    ui.renderStreak(0, 1);
    ui.renderShelf([]);
    ui.renderChamp(champ, 0, false);
    pickMission();
    ui.say(NL.pick(L.ready), 'wave');
    /* 3, 2, 1, GO! (quick) */
    ui.overlay('countdown', true);
    ['3', '2', '1', 'GO!'].forEach((t, i) => later(() => { ui.countNum(t); NL.sound.play(t === 'GO!' ? 'go' : 'count'); }, i * 550));
    later(() => {
      ui.overlay('countdown', false);
      S.running = true; S.paused = false; S.accepting = true;
      ui.say(missionLine(), 'happy');
      lastT = performance.now();
      loop = setInterval(tick, 100);
    }, 2100);
  }

  function stop() {
    clearInterval(loop); clearTimeout(revealTimer);
    timers.forEach(clearTimeout); timers = [];
    S.running = false; S.accepting = false;
    NL.reveal.hide();
    ui.overlay('countdown', false); ui.overlay('timeup', false); ui.toast(null);
    ui.setTurbo(false); NL.sound.setFast(false);
  }

  function tick() {
    const now = performance.now(), dt = Math.min(0.5, (now - lastT) / 1000);
    lastT = now;
    if (!S.running || S.paused || document.hidden) return;
    S.timeLeft -= dt;
    S.idle += dt;
    S.missionTime += dt;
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
    if (S.accepting && S.hintLevel === 0 && S.idle >= HINT_AFTER[S.mode]) setHint(1);
    else if (S.accepting && S.hintLevel === 1 && S.idle >= HINT2_AFTER) setHint(2);
  }

  function timeUp() {
    S.running = false; S.accepting = false; S.timeLeft = 0;
    clearInterval(loop);
    ui.renderTimer(0, false);
    ui.setTurbo(false); NL.sound.setFast(false);
    NL.sound.play('whistle');
    ui.overlay('timeup', true);
    later(() => {
      ui.overlay('timeup', false);
      const r = { points: S.points, molecules: S.built.length, built: S.built.slice(), bestStreak: S.bestStreak,
        misses: S.misses, hints: S.hints, mode: S.mode, record: S.record, champ: S.champ };
      r.rank = NL.board.rankFor(r);
      onEnd && onEnd(r);
    }, 1300);
  }

  /* ---------- player actions ---------- */
  const canAdd = () => S.running && S.accepting && !S.paused;
  /* tapping an atom during the celebration skips straight to the next mission */
  const canTouch = () => canAdd() || (S.running && S.paused && performance.now() - revealAt > MIN_REVEAL_MS);

  function touched() { S.idle = 0; if (S.diff) S.diff = null; }

  function add(e) {
    if (S.running && S.paused) next(true);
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
    NL.sound.play('mix');
    ui.flaskFX('mixing', 300);
    const have = ui.count(S.flask), need = S.mission.recipe;
    const keys = new Set([...Object.keys(have), ...Object.keys(need)]);
    const right = [...keys].every(k => (have[k] || 0) === (need[k] || 0));
    right ? success() : wrong(have, need, keys);
  }

  function success() {
    const m = S.mission;
    S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak);
    const { pts, tags } = scoreFor();
    S.points += pts;
    S.built.push(m.id);
    S.paused = true;
    ui.renderTimer(S.timeLeft, true);
    ui.renderScore(S.points, S.built.length, true);
    ui.renderStreak(S.streak, comboOf(S.streak));
    ui.renderShelf(S.built);
    NL.sound.play('success');
    const mark = STREAK_MARKS.includes(S.streak);
    let line = mark ? L.streak[S.streak] : NL.fill(NL.pick(L.cheer), { name: m.name });
    if (mark) later(() => NL.sound.play('streak'), 500);
    /* passing the champ */
    const beat = !!(S.champ && !S.record && S.points > S.champ.points);
    if (beat) { S.record = true; line = L.record; later(() => NL.sound.play('record'), 350); }
    ui.renderChamp(S.champ, S.points, S.record);
    const ms = m.level === 4 ? REVEAL_MS.boss : REVEAL_MS.normal;
    NL.reveal.show(m, line, ms, { pts, tags, record: beat });
    revealAt = performance.now();
    revealTimer = setTimeout(() => next(true), ms);
  }

  /* end of the celebration: by timer, tap, key or the next atom */
  function next(force) {
    if (!S.running || !S.paused) return;
    if (!force && performance.now() - revealAt < MIN_REVEAL_MS) return;
    clearTimeout(revealTimer);
    NL.reveal.hide();
    if (STREAK_MARKS.includes(S.streak)) ui.spinRobo();
    pickMission();
    ui.say(missionLine(), 'happy');
    S.paused = false; S.accepting = true;
    lastT = performance.now();
    ui.renderTimer(S.timeLeft, false);
  }

  function wrong(have, need, keys) {
    S.misses++; S.wrongThis++; S.streak = 0;
    ui.renderStreak(0, 1);
    NL.sound.play('wrong');
    ui.flaskFX('shake', 650);
    ui.puffFX();
    let msg;
    if (showRecipe()) {
      /* recipe is visible: say exactly what to change, with badges */
      S.diff = true;
      const parts = [];
      for (const k of keys) { const d = (need[k] || 0) - (have[k] || 0); if (d > 0) parts.push(`<b>${d === 1 ? 'one' : d} more ${ui.NAMES[k]}</b>`); }
      const extra = [...keys].filter(k => (have[k] || 0) > (need[k] || 0))
        .map(k => { const d = have[k] - (need[k] || 0); return `<b>${d === 1 ? 'one' : d} ${ui.NAMES[k]}</b> too many`; });
      msg = NL.pick(L.wrongStart) + ' ';
      if (parts.length) msg += `We need ${parts.join(' and ')}.`;
      if (extra.length) msg += (parts.length ? ' And ' : '') + extra.join(' and ') + (parts.length ? '.' : '!');
      msg += ' ' + NL.pick(L.wrongEnd);
    } else {
      /* Pro clue mode: only say how many atoms, so the answer is not given away */
      const total = Object.values(need).reduce((a, b) => a + b, 0);
      msg = S.flask.length === total ? NL.pick(L.wrongProCount) : NL.fill(NL.pick(L.wrongPro), { n: total });
    }
    ui.say(msg, 'oops', 3000);
    ui.renderAll(S);
    /* after 2+ misses on the same mission, Robo steps in with a hint once he has finished talking */
    const level = S.wrongThis >= 3 ? 2 : S.wrongThis >= 2 ? Math.max(1, S.hintLevel + 1) : 0, mission = S.mission;
    if (level) later(() => { if (S.running && S.mission === mission && !S.paused) setHint(level, level === 1 && S.mode === 'junior'); }, 2200);
  }

  function skip() {
    if (S.running && S.paused) { next(); return; }
    if (!canAdd()) return;
    S.streak = 0;
    ui.renderStreak(0, 1);
    NL.sound.play('click');
    pickMission();
    ui.say(NL.pick(L.skip) + ' ' + missionLine(), 'happy');
  }

  /* ---------- hints ---------- */
  function setHint(level, quiet) {
    if (level <= S.hintLevel) return;
    if (S.hintLevel === 0) S.hints++;
    S.hintLevel = Math.min(2, level);
    S.idle = 0;
    ui.renderMission(S.mission, S, true);
    ui.renderAll(S);
    if (quiet && S.hintLevel === 1) return;
    NL.sound.play('hint');
    hintLine();
  }

  function hintLine() {
    const m = S.mission;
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

  return {
    start, stop, add, removeAt, undo, mix, skip, next, canAdd, canTouch,
    get state() { return S; },
    get inReveal() { return S.running && S.paused; }
  };
})();
