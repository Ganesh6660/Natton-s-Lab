/* Natton's Lab — wires everything together: screens, keyboard, idle timers, sound,
   fullscreen and the hidden "clear leaderboard" hold. */
(function () {
  const ui = NL.ui, game = NL.game, $ = ui.$;
  const IDLE_BACK = { meet: 60, end: 90, board: 30 };   // seconds before returning to the splash
  let lastAction = Date.now(), myEntry = null, lastResults = null, mode = 'junior', boardMode = 'junior';

  NL.art.hydrate();
  ui.buildTray();
  $('meetBubble').innerHTML = NL.LINES.greet;

  /* ---------- flow ---------- */
  function goSplash() { game.stop(); ui.show('splash'); }
  function goMeet() { game.stop(); ui.show('meet'); }
  function startRound(m) {
    mode = m || mode;
    myEntry = null;
    ui.show('game');
    game.start(mode, results => { lastResults = results; ui.show('end'); });
  }
  ui.onShow('end', () => {
    ui.renderEnd(lastResults);
    if (matchMedia('(pointer: fine)').matches) setTimeout(() => $('nameInput').focus(), 2500);
  });
  const showBoard = () => ui.renderBoard(boardMode, myEntry && myEntry.id, myEntry && myEntry.mode === boardMode ? myEntry.name : null);
  ui.onShow('board', () => { boardMode = mode; showBoard(); ui.renderBack(IDLE_BACK.board, IDLE_BACK.board); });
  document.querySelectorAll('#boardTabs [data-board]').forEach(b => b.addEventListener('click', () => { boardMode = b.dataset.board; showBoard(); }));

  function saveScore(ev) {
    ev && ev.preventDefault();
    if ($('saveBtn').disabled || !lastResults) return;
    $('saveBtn').disabled = true;
    const r = lastResults;
    myEntry = NL.board.add({ name: $('nameInput').value, points: r.points, molecules: r.molecules, stars: ui.starsFor(r.points),
      misses: r.misses, hints: r.hints, bestStreak: r.bestStreak, mode: r.mode }).entry;
    NL.sound.play('save');
    $('nameInput').blur();
    ui.show('board');
  }

  /* ---------- buttons ---------- */
  $('startBtn').addEventListener('click', goMeet);
  $('scr-splash').addEventListener('pointerup', ev => { if (!ev.target.closest('[data-admin]') && !ev.target.closest('button')) goMeet(); });
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => startRound(b.dataset.mode)));
  $('mixBtn').addEventListener('click', () => game.mix());
  $('undoBtn').addEventListener('click', () => game.undo());
  $('skipBtn').addEventListener('click', () => game.skip());
  $('reveal').addEventListener('click', () => game.next());
  $('nameForm').addEventListener('submit', saveScore);
  $('nameInput').addEventListener('input', e => { $('nameLen').textContent = e.target.value.length + '/12'; });
  $('againBtn').addEventListener('click', goMeet);
  $('boardAgainBtn').addEventListener('click', goMeet);
  document.querySelectorAll('.mute-btn').forEach(b => b.addEventListener('click', () => NL.sound.toggle()));
  $('fsBtn').addEventListener('click', toggleFullscreen);

  NL.input.init({ canAdd: game.canTouch, add: game.add, removeAt: game.removeAt });

  function toggleFullscreen() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    } catch (e) { /* not allowed here */ }
  }

  /* ---------- keyboard ---------- */
  const ATOM_KEYS = Object.fromEntries(NL.ATOMS.map(a => [a.key, a.e]));
  document.addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const k = ev.key, typing = ev.target.tagName === 'INPUT';
    if (!$('adminDialog').hidden) { if (k === 'Escape') closeAdmin(); return; }
    if (typing) return;                                    // let the name box receive letters (Enter submits the form)
    if (k === 'f' || k === 'F') { toggleFullscreen(); return; }
    if ((k === 'm' || k === 'M') && ui.current !== 'splash') { NL.sound.toggle(); return; }
    switch (ui.current) {
      case 'splash':
        if (k !== 'Tab' && k !== 'Shift') { ev.preventDefault(); goMeet(); }
        break;
      case 'meet':
        if ('jJeE1'.includes(k)) startRound('junior');
        if ('pPcC2'.includes(k)) startRound('pro');
        if (k === 'Escape') goSplash();
        break;
      case 'game':
        if (ATOM_KEYS[k]) { game.add(ATOM_KEYS[k]); flashKey(ATOM_KEYS[k]); break; }   // also skips the celebration
        if (game.inReveal) { if (k !== 'Tab') { ev.preventDefault(); game.next(); } break; }
        else if (k === ' ' || k === 'Enter') { ev.preventDefault(); game.mix(); }
        else if (k === 'Backspace' || k === 'Delete') { ev.preventDefault(); game.undo(); }
        else if (k === 's' || k === 'S') game.skip();
        break;
      case 'end':
        if (k === 'Enter') saveScore();
        break;
      case 'board':
        if (k === 'Enter' || k === ' ') { ev.preventDefault(); goMeet(); }
        if (k === 'ArrowLeft' || k === 'ArrowRight') { boardMode = boardMode === 'pro' ? 'junior' : 'pro'; showBoard(); }
        if (k === 'Escape') goSplash();
        break;
    }
  });
  function flashKey(e) {
    const b = document.querySelector(`#tray .atom[data-e="${e}"]`);
    if (!b) return;
    b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 140);
  }

  /* ---------- first interaction: start audio; any interaction resets the idle clock ---------- */
  ['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, () => { NL.sound.init(); lastAction = Date.now(); }, true));
  /* buttons should not keep focus after a click, so Space always means MIX */
  document.addEventListener('pointerup', () => { const a = document.activeElement; if (a && a.tagName === 'BUTTON') a.blur(); });
  document.addEventListener('click', ev => { if (ev.target.closest('button')) NL.sound.play('click'); });

  /* ---------- attract mode: idle screens drift back to the splash ---------- */
  setInterval(() => {
    const limit = IDLE_BACK[ui.current];
    if (!limit || !$('adminDialog').hidden) return;
    const left = limit - (Date.now() - lastAction) / 1000;
    if (ui.current === 'board') ui.renderBack(left, limit);
    if (left <= 0) goSplash();
  }, 500);

  /* ---------- grown-ups: hold the logo for 3 s to clear the leaderboard ---------- */
  let holdTimer = 0;
  document.querySelectorAll('[data-admin]').forEach(el => {
    el.addEventListener('pointerdown', ev => { ev.stopPropagation(); holdTimer = setTimeout(openAdmin, 3000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => el.addEventListener(t, ev => { ev.stopPropagation(); clearTimeout(holdTimer); }));
    el.addEventListener('contextmenu', ev => ev.preventDefault());
  });
  function openAdmin() { $('adminDialog').hidden = false; $('adminNo').focus(); }
  function closeAdmin() { $('adminDialog').hidden = true; }
  $('adminNo').addEventListener('click', closeAdmin);
  $('adminYes').addEventListener('click', () => {
    NL.board.clear(); myEntry = null; closeAdmin();
    if (ui.current === 'board') showBoard();
  });

  /* pause the clock while the tab is hidden (game.js checks document.hidden) */
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lastAction = Date.now(); });
})();
