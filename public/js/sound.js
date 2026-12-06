/* Natton's Lab — sounds, all made in code with the Web Audio API (no audio files).
   Audio can only start after the first tap or key press, so init() is called then. */
window.NL = window.NL || {};

NL.sound = (function () {
  let ctx = null, master = null, musicGain = null, musicTimer = null, step = 0;
  let muted = false;
  try { muted = localStorage.getItem('nattonslab.muted') === '1'; } catch (e) { /* storage blocked */ }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.18; musicGain.connect(master);
    startMusic();
  }

  /* one note: frequency, start offset, length, wave type, volume, optional slide target */
  function tone(f, at, dur, type, vol, to, out) {
    if (!ctx) return;
    const t = ctx.currentTime + (at || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out || master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, A4 = 440;
  const SFX = {
    click: () => tone(520, 0, 0.06, 'triangle', 0.18),
    pick: () => tone(500, 0, 0.08, 'sine', 0.22, 760),
    pop: () => { tone(380, 0, 0.12, 'sine', 0.3, 160); tone(900, 0.02, 0.06, 'triangle', 0.12); },
    remove: () => tone(600, 0, 0.12, 'sine', 0.22, 300),
    mix: () => { for (let i = 0; i < 6; i++) tone(260 + i * 90, i * 0.06, 0.1, 'triangle', 0.14); },
    success: () => { [C5, E5, G5, C6].forEach((f, i) => tone(f, 0.05 + i * 0.1, 0.25, 'triangle', 0.28)); tone(C6 * 1.5, 0.5, 0.4, 'sine', 0.14); },
    streak: () => { [G5, C6, E5 * 2].forEach((f, i) => tone(f, i * 0.07, 0.18, 'square', 0.08)); },
    wrong: () => { tone(392, 0, 0.18, 'sine', 0.22); tone(330, 0.16, 0.26, 'sine', 0.2); },
    hint: () => { tone(880, 0, 0.25, 'sine', 0.18); tone(1320, 0.12, 0.35, 'sine', 0.14); },
    full: () => tone(220, 0, 0.15, 'triangle', 0.2),
    tick: () => tone(1100, 0, 0.04, 'square', 0.06),
    count: () => tone(A4, 0, 0.18, 'triangle', 0.25),
    go: () => { tone(A4 * 2, 0, 0.35, 'triangle', 0.3); tone(A4 * 3, 0.05, 0.3, 'sine', 0.12); },
    whistle: () => { tone(1800, 0, 0.18, 'sine', 0.25, 2100); tone(1800, 0.22, 0.45, 'sine', 0.25, 1500); },
    star: i => tone([C5, E5, G5][i] * 2, 0, 0.35, 'triangle', 0.25),
    save: () => { [G5, C6].forEach((f, i) => tone(f, i * 0.09, 0.2, 'triangle', 0.22)); },
    turbo: () => { for (let i = 0; i < 8; i++) tone(300 + i * 120, i * 0.04, 0.08, 'square', 0.07); tone(C6, 0.34, 0.35, 'triangle', 0.25); },
    record: () => { [C5, E5, G5, C6, G5, C6 * 1.26].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', 0.26)); },
    boss: () => { tone(196, 0, 0.25, 'sawtooth', 0.08); tone(147, 0.22, 0.4, 'sawtooth', 0.08); }
  };

  /* ---------- Christmas: sleigh bells on the happy sounds, and a jolly tune ---------- */
  const XMAS = NL.season === 'christmas';
  function bells(at, n, vol, out) {
    for (let i = 0; i < (n || 6); i++) {
      const f = 2600 + Math.random() * 2200;
      tone(f, (at || 0) + i * 0.035 + Math.random() * 0.01, 0.09, 'sine', vol || 0.07, 0, out);
      tone(f * 1.47, (at || 0) + i * 0.035, 0.06, 'triangle', (vol || 0.07) * 0.5, 0, out);
    }
  }
  if (XMAS) {
    const add = (name, at, n, vol) => { const base = SFX[name]; SFX[name] = arg => { base(arg); bells(at, n, vol); }; };
    add('go', 0, 8, 0.08); add('success', 0.05, 6, 0.06); add('streak', 0, 5, 0.06);
    add('save', 0, 6, 0.07); add('record', 0.1, 10, 0.07); add('star', 0, 3, 0.05);
  }

  /* gentle looping background tune (pentatonic, very quiet); at Christmas a jollier one with bells */
  const TUNE = XMAS ? [0, 4, 7, 4, 9, 7, 4, 7, 5, 9, 12, 9, 7, 4, 2, 4] : [0, 4, 7, 9, 7, 4, 2, 4, 0, 4, 7, 12, 9, 7, 4, 2];
  let beat = 300;
  function setFast(on) {
    beat = on ? 170 : 300;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; startMusic(); }
  }
  function startMusic() {
    if (musicTimer || !ctx) return;
    musicTimer = setInterval(() => {
      if (muted || ctx.state !== 'running' || document.hidden) return;
      const n = TUNE[step % TUNE.length], f = 261.63 * Math.pow(2, n / 12);
      tone(f, 0, 0.32, 'sine', 0.22, 0, musicGain);
      if (step % 4 === 0) tone(f / 2, 0, 0.6, 'triangle', 0.16, 0, musicGain);
      if (XMAS && step % 2 === 1) bells(0, 3, 0.05, musicGain);
      step++;
    }, beat);
  }

  function play(name, arg) { if (!ctx || muted) return; try { SFX[name] && SFX[name](arg); } catch (e) { /* never let sound break the game */ } }

  function setMuted(m) {
    muted = m;
    try { localStorage.setItem('nattonslab.muted', m ? '1' : '0'); } catch (e) { /* ignore */ }
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.7, ctx.currentTime, 0.05);
    document.documentElement.classList.toggle('muted', m);
  }
  document.documentElement.classList.toggle('muted', muted);

  return { init, play, setMuted, setFast, toggle: () => setMuted(!muted), get muted() { return muted; } };
})();
