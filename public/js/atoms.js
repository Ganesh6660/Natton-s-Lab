/* Natton's Lab — tap or drag atoms into the flask. One code path for mouse and touch
   (Pointer Events). A short press = tap (adds the atom); moving more than a few pixels
   = drag (drop it on the flask to add it, anywhere else to cancel). */
window.NL = window.NL || {};

NL.input = (function () {
  const $ = id => document.getElementById(id);
  const DRAG_PX = 10;
  let cb = null, press = null, ghost = null;

  function overFlask(x, y) {
    const r = $('flask').getBoundingClientRect(), padX = r.width * 0.25, padY = r.height * 0.2;
    return x > r.left - padX && x < r.right + padX && y > r.top - padY && y < r.bottom + padY;
  }

  function moveGhost(x, y) { ghost.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(1.15)`; }

  function onDown(ev) {
    const btn = ev.target.closest('.atom');
    if (!btn || !cb.canAdd() || press) return;
    ev.preventDefault();
    press = { e: btn.dataset.e, btn, id: ev.pointerId, x: ev.clientX, y: ev.clientY, drag: false };
    btn.classList.add('pressed');
    try { btn.setPointerCapture(ev.pointerId); } catch (e) { /* older browsers */ }
    NL.sound.play('pick');
  }

  function onMove(ev) {
    if (!press || ev.pointerId !== press.id) return;
    if (!press.drag && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > DRAG_PX) {
      press.drag = true;
      ghost = document.createElement('div');
      ghost.className = 'drag-ball';
      ghost.innerHTML = NL.art.ball(press.e);
      document.body.appendChild(ghost);
    }
    if (press.drag) {
      moveGhost(ev.clientX, ev.clientY);
      $('flask').classList.toggle('drop-ready', overFlask(ev.clientX, ev.clientY));
    }
  }

  function onUp(ev) {
    if (!press || ev.pointerId !== press.id) return;
    const p = press; press = null;
    p.btn.classList.remove('pressed');
    $('flask').classList.remove('drop-ready');
    if (!p.drag) { cb.add(p.e); return; }
    const g = ghost; ghost = null;
    if (ev.type !== 'pointercancel' && overFlask(ev.clientX, ev.clientY)) { g.remove(); cb.add(p.e); return; }
    /* cancelled: float back to the tray and fade */
    const r = p.btn.getBoundingClientRect();
    g.classList.add('back');
    g.style.transform = `translate(${r.left + r.width / 2}px,${r.top + r.height / 2}px) translate(-50%,-50%) scale(.6)`;
    setTimeout(() => g.remove(), 300);
  }

  function init(callbacks) {
    cb = callbacks;
    const tray = $('tray');
    tray.addEventListener('pointerdown', onDown);
    tray.addEventListener('pointermove', onMove);
    tray.addEventListener('pointerup', onUp);
    tray.addEventListener('pointercancel', onUp);
    /* keyboard users: Enter/Space on a focused atom button (click with detail 0) */
    tray.addEventListener('click', ev => {
      const btn = ev.target.closest('.atom');
      if (btn && ev.detail === 0 && cb.canAdd()) cb.add(btn.dataset.e);
    });
    /* tap an atom inside the flask to take it out */
    $('inflask').addEventListener('pointerup', ev => {
      const b = ev.target.closest('.ball[data-i]');
      if (b) cb.removeAt(+b.dataset.i);
    });
    tray.addEventListener('contextmenu', ev => ev.preventDefault());
  }

  return { init, get dragging() { return !!press; } };
})();
