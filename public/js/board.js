/* Natton's Lab — the leaderboards (Junior and Pro), kept on the server and shared by every device.
   top() answers at once from the last copy; refresh() fetches a fresh one. */
window.NL = window.NL || {};

NL.board = (function () {
  const cache = { junior: [], pro: [] };
  return {
    top: (n, mode) => (cache[mode] || []).slice(0, n || 10),
    async refresh(mode) {
      const data = await NL.api.leaderboard(mode);
      cache[mode] = (data.top || []).map(e => Object.assign(e, { stars: NL.ui.starsFor(e.points) }));
      return cache[mode];
    }
  };
})();
