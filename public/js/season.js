/* Natton's Lab: the season. Runs in <head>, before the page paints, so the colours never flash.
   Christmas is on by itself from 1 December to 1 January (the device's date).
   To try it on any day, open the game with ?season=christmas (or ?season=none to switch it off);
   that is remembered until the tab is closed. To force it for everyone, set FORCE below. */
(function () {
  var FORCE = null;                       // null = by date, or 'christmas' / 'none'
  var picked = null;
  try {
    var q = new URLSearchParams(location.search).get('season');
    if (q === 'christmas' || q === 'none') sessionStorage.setItem('nattonslab.season', q);
    picked = sessionStorage.getItem('nattonslab.season');
  } catch (e) { /* storage blocked: go by the date */ }
  var d = new Date(), byDate = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() === 1) ? 'christmas' : 'none';
  var season = FORCE || picked || byDate;
  window.NL = window.NL || {};
  NL.season = season;
  if (season !== 'none') document.documentElement.dataset.season = season;
})();
