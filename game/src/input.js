// Keyboard + mouse input. The handler owns the listeners and exposes a
// small queue of intents; main.js consumes them once per frame so a single
// keypress never fires twice.
import { GRID, plotAt } from './config.js';

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: [], // key codes consumed once per frame
    clicks: [], // {x, y} in canvas coordinates, consumed once per frame
    mouse: { x: -1, y: -1, inside: false },
  };

  const scale = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  };

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.push(code);
    input.keys.add(code);
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));

  canvas.addEventListener('mousemove', (event) => {
    const p = scale(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { input.mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const p = scale(event);
    input.clicks.push(p);
  });
  return input;
}

/** Drain one frame's queued presses and clicks. */
export function drain(input) {
  const out = { pressed: input.pressed.splice(0), clicks: input.clicks.splice(0) };
  return out;
}

/** Which plot the mouse is hovering, if any. */
export function hoverPlot(input) {
  if (!input.mouse.inside) return null;
  return plotAt(input.mouse.x, input.mouse.y);
}

export { GRID };
