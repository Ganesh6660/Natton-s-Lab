/* Natton's Lab: talking to the game server (/api).
   Round actions go one at a time, in order. Each carries a number so the server can tell a retry
   from a new action. If the network blips, the action is retried a few times; onTrouble lets Robo
   say "trying again" while that happens. */
window.NL = window.NL || {};

NL.api = (function () {
  const TIMEOUT_MS = 8000, RETRIES = [400, 1000, 2000];     // waits between tries
  let queue = Promise.resolve(), round = null, n = 0;
  let onTrouble = () => {};

  class ApiError extends Error {
    constructor(code, status, data) { super(code); this.code = code; this.status = status; this.data = data || {}; }
  }

  async function once(method, path, body) {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch('/api/' + path, {
        method, signal: ctrl.signal, cache: 'no-store',
        headers: body ? { 'content-type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new ApiError(data.error || 'http_' + res.status, res.status, data);
      return data;
    } finally { clearTimeout(timer); }
  }

  /* network errors and server hiccups (5xx) are retried; game answers like "time_up" are not */
  async function request(method, path, body) {
    for (let i = 0; ; i++) {
      try { return await once(method, path, body); }
      catch (e) {
        const retry = !(e instanceof ApiError) || e.status >= 500;
        if (!retry || i >= RETRIES.length) throw e;
        onTrouble(i);
        await new Promise(r => setTimeout(r, RETRIES[i]));
      }
    }
  }

  /* one round action, after the ones before it */
  function act(path, extra) {
    const id = round;
    const job = queue.then(() => {
      if (id !== round) throw new ApiError('old_round', 0);
      return request('POST', 'round/' + path, Object.assign({ roundId: id, n: ++n }, extra));
    });
    queue = job.catch(() => {});
    return job;
  }

  return {
    ApiError,
    set onTrouble(f) { onTrouble = f; },
    async start(mode) {
      round = null; n = 0;
      const data = await request('POST', 'round/start', { mode });
      round = data.roundId;
      return data;
    },
    stop() { round = null; },
    get roundId() { return round; },
    mix: atoms => act('mix', { atoms }),
    next: () => act('next'),
    skip: () => act('skip'),
    hint: () => act('hint'),
    end: () => act('end'),
    save: (roundId, name) => request('POST', 'round/save', { roundId, name }),
    leaderboard: mode => request('GET', 'leaderboard?mode=' + encodeURIComponent(mode))
  };
})();
