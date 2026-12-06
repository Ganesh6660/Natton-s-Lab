/* Natton's Lab — leaderboard, saved in this browser (localStorage). Works offline.
   If storage is blocked, scores are kept in memory until the page is closed. */
window.NL = window.NL || {};

NL.board = (function () {
  const KEY = 'nattonslab.board.v2';   // v2 = points + Junior/Pro boards
  let memory = [];

  function load() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return memory.slice(); }
  }
  function save(list) {
    memory = list.slice();
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* memory only */ }
  }
  /* most points first; ties go to more molecules, then fewer wrong mixes, then whoever played first */
  const order = (a, b) => b.points - a.points || b.molecules - a.molecules || a.misses - b.misses || a.time - b.time;
  const forMode = mode => load().filter(e => e.mode === mode).sort(order);

  /* names: letters, numbers and spaces, max 12; rude words become "Scientist" */
  /* BAD: blocked anywhere in the name (long words only, so real names like Kshitij are safe).
     BAD_WORDS: blocked only as a whole word. */
  const BAD = ['fuck', 'bitch', 'bastard', 'whore', 'penis', 'chutiya', 'chutia', 'bhosdi', 'madarchod', 'behenchod', 'bhenchod', 'harami'];
  const BAD_WORDS = ['ass', 'sex', 'fag', 'nazi', 'shit', 'cunt', 'slut', 'porn', 'dick', 'boob', 'lund', 'loda', 'lavda',
    'randi', 'gandu', 'kamina', 'kutta', 'kutti', 'saala', 'gaand', 'idiot', 'stupid'];
  function cleanName(raw) {
    let n = String(raw || '').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();
    const low = n.toLowerCase(), squashed = low.replace(/[^a-z]/g, '');
    if (!n || BAD.some(w => squashed.includes(w)) || low.split(/[^a-z]+/).some(w => BAD_WORDS.includes(w))) n = 'Scientist';
    return n.charAt(0).toUpperCase() + n.slice(1);
  }

  function add(entry) {
    const now = new Date();
    const e = Object.assign({}, entry, {
      id: now.getTime() + '-' + Math.floor(Math.random() * 1000),
      name: cleanName(entry.name),
      time: now.getTime(),
      date: now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0')
    });
    const list = load(); list.push(e); list.sort(order);
    /* keep the best 100 of each board */
    const kept = ['junior', 'pro'].flatMap(m => list.filter(x => x.mode === m).slice(0, 100));
    save(kept);
    return { entry: e, rank: forMode(e.mode).findIndex(x => x.id === e.id) + 1 };
  }

  /* where a score WOULD land before it is saved (1 = top) */
  function rankFor(r) {
    return forMode(r.mode).filter(e => order(e, Object.assign({ time: Infinity }, r)) < 0).length + 1;
  }

  return {
    add, cleanName, rankFor,
    top: (n, mode) => forMode(mode).slice(0, n || 10),
    clear: () => save([])
  };
})();
