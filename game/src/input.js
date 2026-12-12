// Keyboard + mouse intents: translates raw events into game actions.
// The renderer registers clickable hotspots each frame; clicks dispatch to
// the topmost hotspot under the pointer. Keys go to the main loop's handler.

export function bindInput(canvas, S) {
  function toGameCoords(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toGameCoords(e);
    S.mouse.x = p.x;
    S.mouse.y = p.y;
    S.ui.hover = null;
    for (let i = S.ui.hotspots.length - 1; i >= 0; i--) {
      const h = S.ui.hotspots[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        S.ui.hover = h.id || null;
        break;
      }
    }
    canvas.style.cursor = S.ui.hover ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (e) => {
    const p = toGameCoords(e);
    for (let i = S.ui.hotspots.length - 1; i >= 0; i--) {
      const h = S.ui.hotspots[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        if (h.onClick) h.onClick();
        return;
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (S.onKey) S.onKey(e.code, e.key);
  });
}
