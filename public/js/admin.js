/* Natton's Lab — admin page: sign in, stats, molecules, leaderboards, blocked names.
   Talks to /api/admin/* (signed cookie). Names come from players, so they are always escaped. */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(Number(n) || 0).toLocaleString('en-IN');
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const MODE_NAME = { junior: 'Junior', pro: 'Pro', all: 'All' };
  const ERRORS = {
    wrong_password: 'That password is not right.', too_many_tries: 'Too many wrong tries. Wait 15 minutes and try again.',
    admin_not_set_up: 'The admin page is not set up yet: add ADMIN_PASSWORD and SESSION_SECRET in Vercel.',
    server_error: 'Something went wrong on the server. Try again.', network: 'No connection to the server. Check the internet and try again.'
  };
  const say = code => ERRORS[code] || 'Something went wrong (' + code + ').';

  let lastDays = null;
  addEventListener('resize', () => { if (lastDays && !$('app').hidden) drawChart(lastDays); });
  let boardMode = 'junior', molMode = 'all', scores = [], molRows = [], selected = new Set(), toastTimer = 0;

  async function api(path, body) {
    let res;
    try {
      res = await fetch('/api/admin/' + path, {
        method: body ? 'POST' : 'GET', cache: 'no-store', credentials: 'same-origin',
        headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) { throw Object.assign(new Error('network'), { code: 'network' }); }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && data.error === 'not_signed_in') { showLogin(); throw Object.assign(new Error('not_signed_in'), { code: 'not_signed_in' }); }
    if (!res.ok) throw Object.assign(new Error(data.error || 'server_error'), { code: data.error || 'server_error' });
    return data;
  }
  function toast(text, bad) {
    const t = $('toast'); t.textContent = text; t.classList.toggle('bad', !!bad); t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
  }
  const fail = e => { if (e.code !== 'not_signed_in') toast(say(e.code), true); };

  /* ---------- sign in ---------- */
  function showLogin() {
    $('app').hidden = true; $('nav').hidden = true; $('logoutBtn').hidden = true; $('login').hidden = false;
    setTimeout(() => $('password').focus(), 50);
  }
  function showApp() {
    $('login').hidden = true; $('app').hidden = false; $('nav').hidden = false; $('logoutBtn').hidden = false;
    loadAll();
  }
  $('loginForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    $('loginBtn').disabled = true; $('loginMsg').textContent = '';
    try { await api('login', { password: $('password').value }); $('password').value = ''; showApp(); }
    catch (e) { $('loginMsg').textContent = say(e.code); $('password').select(); }
    finally { $('loginBtn').disabled = false; }
  });
  $('logoutBtn').addEventListener('click', async () => { try { await api('logout', {}); } catch (e) { /* signed out anyway */ } showLogin(); });

  function loadAll() { loadStats(); loadMolecules(); loadScores(); loadBlocked(); }
  $('refreshBtn').addEventListener('click', loadAll);

  /* ---------- stats ---------- */
  async function loadStats() {
    let s;
    try { s = await api('stats'); } catch (e) { return fail(e); }
    const tile = (k, v, sub) => `<div class="card tile"><p class="k">${k}</p><p class="v">${v}</p>${sub ? `<p class="s">${sub}</p>` : ''}</div>`;
    $('tiles').innerHTML =
      tile('Games today', fmt(s.gamesToday)) +
      tile('Last 7 days', fmt(s.gamesWeek)) +
      tile('All time', fmt(s.gamesAll), `Junior ${fmt(s.junior)} · Pro ${fmt(s.pro)}`) +
      tile('Average points', fmt(s.avgPoints), 'per finished game') +
      tile('Best Junior', fmt(s.bestJunior), 'points') +
      tile('Best Pro', fmt(s.bestPro), 'points') +
      tile('Scores saved', fmt(s.saved), 'on the boards');
    drawChart(s.perDay || []);
  }

  const dayLabel = (iso, last) => last ? 'Today' : new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  function niceMax(v) { if (v <= 4) return 4; const p = Math.pow(10, Math.floor(Math.log10(v))); for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p; return 10 * p; }

  /* one series of columns: 4px rounded tops, square at the baseline, a hover tooltip per day */
  function drawChart(days) {
    const total = days.reduce((a, d) => a + d.games, 0);
    $('chartSub').textContent = `last 14 days · ${fmt(total)} games`;
    lastDays = days;
    const W = Math.max(320, $('plot').clientWidth || 700), H = 220, L = 34, R = 6, T = 18, B = 26, plotH = H - T - B;
    const max = niceMax(Math.max(...days.map(d => d.games), 0));
    const slot = (W - L - R) / Math.max(1, days.length), bw = Math.min(24, slot - 8);
    const y = v => T + plotH - (v / max) * plotH;
    let svg = '';
    [0, max / 2, max].forEach(v => {
      svg += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
    });
    const peak = Math.max(...days.map(d => d.games));
    days.forEach((d, i) => {
      const x = L + slot * i + (slot - bw) / 2, h = (d.games / max) * plotH, top = T + plotH - h, base = T + plotH;
      const r = Math.min(4, h, bw / 2);
      const path = h <= 0 ? '' : `M${x} ${base}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + bw - r}Q${x + bw} ${top} ${x + bw} ${top + r}V${base}Z`;
      svg += `<rect class="hit" data-i="${i}" x="${L + slot * i}" y="${T}" width="${slot}" height="${plotH}"/>`;
      svg += `<path class="bar" data-bar="${i}" d="${path}"/>`;
      const last = i === days.length - 1;
      if (d.games > 0 && (last || d.games === peak)) svg += `<text class="val" x="${x + bw / 2}" y="${top - 5}" text-anchor="middle">${fmt(d.games)}</text>`;
      const every = W < 560 ? 3 : 2;
      if (last || (days.length - 1 - i) % every === 0) svg += `<text class="axis" x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${dayLabel(d.day, last)}</text>`;
    });
    $('plot').innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Games per day, last 14 days, ${total} games in total">${svg}</svg><div class="tip" id="tip" hidden></div>`;
    const tip = $('tip'), sv = $('plot').querySelector('svg');
    sv.addEventListener('pointermove', ev => {
      const hit = ev.target.closest('.hit');
      sv.querySelectorAll('.bar.on').forEach(b => b.classList.remove('on'));
      if (!hit) { tip.hidden = true; return; }
      const i = +hit.dataset.i, d = days[i];
      sv.querySelector(`[data-bar="${i}"]`).classList.add('on');
      const box = sv.getBoundingClientRect(), sx = box.width / W;
      tip.innerHTML = `<b>${fmt(d.games)}</b> ${d.games === 1 ? 'game' : 'games'} · ${dayLabel(d.day, i === days.length - 1)}`;
      tip.style.left = ((L + slot * i + slot / 2) * sx) + 'px';
      tip.style.top = (y(d.games) * (box.height / H) - 8) + 'px';
      tip.hidden = false;
    });
    sv.addEventListener('pointerleave', () => { tip.hidden = true; sv.querySelectorAll('.bar.on').forEach(b => b.classList.remove('on')); });
    $('dayTable').innerHTML = '<thead><tr><th>Day</th><th class="num">Games</th></tr></thead><tbody>' +
      days.slice().reverse().map((d, i) => `<tr><td>${dayLabel(d.day, i === 0)}</td><td class="num">${fmt(d.games)}</td></tr>`).join('') + '</tbody>';
  }

  /* ---------- molecules ---------- */
  async function loadMolecules() {
    try { molRows = await api('molecules'); } catch (e) { return fail(e); }
    drawMolecules();
  }
  function drawMolecules() {
    const by = new Map();
    for (const r of molRows) {
      if (molMode !== 'all' && r.mode !== molMode) continue;
      const o = by.get(r.id) || { id: r.id, name: r.name, formula: r.formula, level: r.level, shown: 0, built: 0, skipped: 0, unfinished: 0, wrong: 0, hinted: 0, msSum: 0 };
      o.shown += r.shown; o.built += r.built; o.skipped += r.skipped; o.unfinished += r.unfinished; o.wrong += r.wrong; o.hinted += r.hinted;
      o.msSum += (r.avg_ms || 0) * r.built;
      by.set(r.id, o);
    }
    const list = [...by.values()].sort((a, b) => pct(a.built, a.shown) - pct(b.built, b.shown) || b.shown - a.shown);
    const head = '<thead><tr><th>Molecule</th><th>Level</th><th class="num">Came up</th><th>Built</th><th class="num">Skipped</th><th class="num">Unfinished</th><th class="num">Avg time</th><th class="num">Wrong mixes</th><th class="num">Hints</th></tr></thead>';
    $('molTable').innerHTML = head + '<tbody>' + (list.length ? list.map(o => {
      const p = pct(o.built, o.shown);
      return `<tr><td class="mol"><b>${esc(o.name)}</b><small>${o.formula}</small></td>
        <td>${o.level === 4 ? '<span class="lvl boss">Boss</span>' : `<span class="lvl">Level ${o.level}</span>`}</td>
        <td class="num">${fmt(o.shown)}</td>
        <td><div class="meter" title="${o.built} of ${o.shown} built"><span><i style="width:${p}%"></i></span><b>${p}%</b></div></td>
        <td class="num">${fmt(o.skipped)}</td><td class="num">${fmt(o.unfinished)}</td>
        <td class="num">${o.built ? (o.msSum / o.built / 1000).toFixed(1) + ' s' : '–'}</td>
        <td class="num">${fmt(o.wrong)}</td><td class="num">${fmt(o.hinted)}</td></tr>`;
    }).join('') : '<tr><td class="empty" colspan="9">No finished games yet.</td></tr>') + '</tbody>';
  }
  $('molMode').addEventListener('click', ev => {
    const b = ev.target.closest('[data-mode]'); if (!b) return;
    molMode = b.dataset.mode;
    $('molMode').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    drawMolecules();
  });

  /* ---------- leaderboards ---------- */
  async function loadScores() {
    $('exportBtn').href = '/api/admin/export?mode=' + boardMode;
    $('resetName').textContent = MODE_NAME[boardMode];
    try { scores = await api('scores?mode=' + boardMode); } catch (e) { return fail(e); }
    selected = new Set([...selected].filter(id => scores.some(s => s.id === id)));
    drawScores();
  }
  const when = iso => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  function drawScores() {
    const all = scores.length && scores.every(s => selected.has(s.id));
    const head = `<thead><tr><th><input type="checkbox" id="selAll" aria-label="Select all" ${all ? 'checked' : ''} ${scores.length ? '' : 'disabled'}></th><th class="num">#</th><th>Name</th><th class="num">Points</th><th class="num">Molecules</th><th class="num">Best combo</th><th class="num">Wrong mixes</th><th class="num">Hints</th><th>Saved</th><th></th></tr></thead>`;
    $('scoreTable').innerHTML = head + '<tbody>' + (scores.length ? scores.map((s, i) => `<tr class="${selected.has(s.id) ? 'sel' : ''}">
      <td><input type="checkbox" data-id="${s.id}" aria-label="Select ${esc(s.name)}" ${selected.has(s.id) ? 'checked' : ''}></td>
      <td class="num">${i + 1}</td><td><b>${esc(s.name)}</b></td><td class="num"><b>${fmt(s.points)}</b></td><td class="num">${fmt(s.molecules)}</td>
      <td class="num">${fmt(s.best_streak)}</td><td class="num">${fmt(s.misses)}</td><td class="num">${fmt(s.hints)}</td><td>${when(s.created_at)}</td>
      <td><button class="linkbtn" type="button" data-block="${s.id}">Block</button></td></tr>`).join('')
      : `<tr><td class="empty" colspan="10">The ${MODE_NAME[boardMode]} board is empty.</td></tr>`) + '</tbody>';
    $('removeBtn').disabled = !selected.size;
    $('selCount').textContent = selected.size ? `${selected.size} selected` : '';
    $('resetOpen').disabled = !scores.length;
  }
  $('scoreTable').addEventListener('change', ev => {
    const box = ev.target;
    if (box.id === 'selAll') { selected = box.checked ? new Set(scores.map(s => s.id)) : new Set(); }
    else if (box.dataset.id) { const id = +box.dataset.id; box.checked ? selected.add(id) : selected.delete(id); }
    drawScores();
  });
  $('scoreTable').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-block]'); if (!b) return;
    const s = scores.find(x => x.id === +b.dataset.block);
    if (!s || !confirm(`Block "${s.name}"?\n\nAll scores with this name are removed, on both boards, and anyone who types it (or a look-alike) shows up as "Scientist".`)) return;
    try { const r = await api('block', { scoreId: s.id }); toast(`Blocked "${s.name}" and removed ${r.removed} ${r.removed === 1 ? 'score' : 'scores'}.`); loadScores(); loadBlocked(); }
    catch (e) { fail(e); }
  });
  $('removeBtn').addEventListener('click', async () => {
    const n = selected.size;
    if (!n || !confirm(`Remove ${n} ${n === 1 ? 'score' : 'scores'} from the ${MODE_NAME[boardMode]} board?`)) return;
    try { const r = await api('delete', { ids: [...selected] }); selected.clear(); toast(`Removed ${r.removed} ${r.removed === 1 ? 'score' : 'scores'}.`); loadScores(); }
    catch (e) { fail(e); }
  });
  $('boardMode').addEventListener('click', ev => {
    const b = ev.target.closest('[data-mode]'); if (!b || b.dataset.mode === boardMode) return;
    boardMode = b.dataset.mode; selected.clear(); closeReset();
    $('boardMode').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    loadScores();
  });

  /* reset: type RESET to confirm */
  function closeReset() { $('resetBox').hidden = true; $('resetText').value = ''; $('resetBtn').disabled = true; }
  $('resetOpen').addEventListener('click', () => { $('resetBox').hidden = false; $('resetText').focus(); });
  $('resetCancel').addEventListener('click', closeReset);
  $('resetText').addEventListener('input', () => { $('resetBtn').disabled = $('resetText').value.trim() !== 'RESET'; });
  $('resetBtn').addEventListener('click', async () => {
    try { const r = await api('reset', { mode: boardMode, confirm: 'RESET' }); closeReset(); toast(`The ${MODE_NAME[boardMode]} board is empty (${r.removed} removed).`); loadScores(); loadStats(); }
    catch (e) { fail(e); }
  });

  /* ---------- blocked names ---------- */
  async function loadBlocked() {
    let list;
    try { list = await api('blocked'); } catch (e) { return fail(e); }
    $('blockList').innerHTML = list.length ? list.map(b => `<li>${esc(b.name)}<button type="button" data-unblock="${esc(b.name_key)}" aria-label="Unblock ${esc(b.name)}">Unblock</button></li>`).join('')
      : '<li class="none">No names blocked.</li>';
  }
  $('blockForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    const name = $('blockInput').value.trim(); if (!name) return;
    try { const r = await api('block', { name }); $('blockInput').value = ''; toast(`Blocked "${r.blocked.name}"${r.removed ? ` and removed ${r.removed} ${r.removed === 1 ? 'score' : 'scores'}` : ''}.`); loadBlocked(); loadScores(); }
    catch (e) { fail(e); }
  });
  $('blockList').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-unblock]'); if (!b) return;
    try { await api('unblock', { key: b.dataset.unblock }); toast('Unblocked.'); loadBlocked(); }
    catch (e) { fail(e); }
  });

  /* start: already signed in? */
  api('me').then(showApp).catch(e => { if (e.code !== 'not_signed_in') { showLogin(); $('loginMsg').textContent = say(e.code); } });
})();
