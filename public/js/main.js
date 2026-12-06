/* Natton's Lab — wires everything together: screens, keyboard, idle timers, sound and fullscreen.
   The leaderboard is managed from the admin page (/admin), not from the game. */
(function () {
  const ui = NL.ui, game = NL.game, $ = ui.$;
  const IDLE_BACK = { meet: 60, end: 90, board: 30 };   // seconds before returning to the splash
  let lastAction = Date.now(), myEntry = null, lastResults = null, mode = 'junior', boardMode = 'junior';

  NL.art.hydrate();
  ui.buildTray();
  $('meetBubble').innerHTML = NL.LINES.greet;

  /* ---------- flow ---------- */
  function goSplash() { closeQuit(); game.stop(); ui.show('splash'); }
  function goMeet(line) {
    closeQuit();
    game.stop();
    $('meetBubble').innerHTML = line || NL.LINES.greet;
    ui.show('meet');
  }
  function startRound(m) {
    mode = m || mode;
    myEntry = null;
    closeQuit();
    ui.show('game');
    game.start(mode, results => { closeQuit(); lastResults = results; ui.show('end'); },
      err => goMeet(err && err.code === 'slow_down' ? NL.LINES.busy : NL.LINES.lost));
  }
  /* quit in the middle of a round: ask first (the clock keeps running, so it can't be used as a pause) */
  const quitOpen = () => !$('quitBox').hidden;
  function askQuit() {
    if (ui.current !== 'game') return;
    $('quitBox').hidden = false;
    $('quitNo').focus();
  }
  function closeQuit() { $('quitBox').hidden = true; }
  $('quitBtn').addEventListener('click', askQuit);
  $('brandHome').addEventListener('click', askQuit);
  $('quitNo').addEventListener('click', closeQuit);
  $('quitYes').addEventListener('click', goSplash);
  /* Home: the house button (and the logo) go back to the start screen from anywhere */
  $('homeBtn').addEventListener('click', goSplash);
  /* the leaderboard, any time from the start screen, Meet Robo or a round's end */
  function openBoard() { myEntry = null; ui.show('board'); }
  $('boardBtn').addEventListener('click', openBoard);
  $('meetBoardBtn').addEventListener('click', openBoard);
  $('meetLogo').addEventListener('click', goSplash);

  ui.onShow('end', () => {
    ui.renderEnd(lastResults);
    if (matchMedia('(pointer: fine)').matches) setTimeout(() => $('nameInput').focus(), 2500);
  });
  /* show the copy we have straight away, then the fresh one from the server */
  let boardAsk = 0;
  function showBoard() {
    const m = boardMode, ask = ++boardAsk, me = () => [myEntry && myEntry.id, myEntry && myEntry.mode === m ? myEntry.name : null];
    ui.renderBoard(m, ...me(), !NL.board.top(1, m).length);
    NL.board.refresh(m).then(() => { if (ask === boardAsk && ui.current === 'board') ui.renderBoard(m, ...me()); })
      .catch(() => { if (ask === boardAsk && ui.current === 'board') ui.renderBoard(m, ...me()); });
  }
  ui.onShow('board', () => { boardMode = mode; showBoard(); ui.renderBack(IDLE_BACK.board, IDLE_BACK.board); });
  document.querySelectorAll('#boardTabs [data-board]').forEach(b => b.addEventListener('click', () => { boardMode = b.dataset.board; showBoard(); }));

  /* the server saves the round it ran; only the name comes from here */
  async function saveScore(ev) {
    ev && ev.preventDefault();
    if ($('saveBtn').disabled || !lastResults) return;
    const r = lastResults;
    $('nameInput').blur();
    if (r.points <= 0) { ui.show('board'); return; }          // nothing to save
    $('saveBtn').disabled = true;
    try {
      const res = await NL.api.save(r.roundId, $('nameInput').value);
      myEntry = res.entry;
    } catch (e) {
      if (e.code !== 'already_saved' && e.code !== 'too_late') {
        $('saveBtn').disabled = false;
        $('endBubble').innerHTML = NL.LINES.saveFail;
        return;
      }
    }
    NL.sound.play('save');
    ui.show('board');
  }

  /* ---------- buttons ---------- */
  $('startBtn').addEventListener('click', () => goMeet());
  $('scr-splash').addEventListener('pointerup', ev => { if (!ev.target.closest('button')) goMeet(); });
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => startRound(b.dataset.mode)));
  $('mixBtn').addEventListener('click', () => game.mix());
  $('undoBtn').addEventListener('click', () => game.undo());
  $('skipBtn').addEventListener('click', () => game.skip());
  $('reveal').addEventListener('click', () => game.next());
  $('nameForm').addEventListener('submit', saveScore);
  $('nameInput').addEventListener('input', e => { $('nameLen').textContent = e.target.value.length + '/12'; });
  $('againBtn').addEventListener('click', () => goMeet());
  $('boardAgainBtn').addEventListener('click', () => goMeet());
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
    if (typing) return;                                    // let the name box receive letters (Enter submits the form)
    if (k === 'f' || k === 'F') { toggleFullscreen(); return; }
    if ((k === 'm' || k === 'M') && ui.current !== 'splash') { NL.sound.toggle(); return; }
    switch (ui.current) {
      case 'splash':
        if (k === 'l' || k === 'L') { openBoard(); break; }
        if (k !== 'Tab' && k !== 'Shift') { ev.preventDefault(); goMeet(); }
        break;
      case 'meet':
        if (k === 'l' || k === 'L') openBoard();
        if ('jJeE1'.includes(k)) startRound('junior');
        if ('pPcC2'.includes(k)) startRound('pro');
        if (k === 'Escape') goSplash();
        break;
      case 'game':
        if (quitOpen()) { if (k === 'Escape') closeQuit(); break; }        // Enter / Space press the focused button
        if (k === 'Escape') { askQuit(); break; }
        if (ATOM_KEYS[k]) { game.add(ATOM_KEYS[k]); flashKey(ATOM_KEYS[k]); break; }   // also skips the celebration
        if (game.inReveal) { if (k !== 'Tab') { ev.preventDefault(); game.next(); } break; }
        else if (k === ' ' || k === 'Enter') { ev.preventDefault(); game.mix(); }
        else if (k === 'Backspace' || k === 'Delete') { ev.preventDefault(); game.undo(); }
        else if (k === 's' || k === 'S') game.skip();
        break;
      case 'end':
        if (k === 'Enter') saveScore();
        if (k === 'Escape') goSplash();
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
    if (!limit) return;
    const left = limit - (Date.now() - lastAction) / 1000;
    if (ui.current === 'board') ui.renderBack(left, limit);
    if (left <= 0) goSplash();
  }, 500);

  document.addEventListener('visibilitychange', () => { if (!document.hidden) lastAction = Date.now(); });
})();
