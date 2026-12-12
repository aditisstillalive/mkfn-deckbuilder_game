// Mouse and keyboard, mapped into the 1280x800 view: tracks the pointer, and forwards presses, releases and
// keys to whichever scene is active through the handlers main.js installs.

export function createInput(canvas, view) {
  const input = {
    mouse: { x: -1, y: -1, down: false },
    handlers: { down: null, up: null, move: null, key: null },
  };
  const toView = (event) => {
    const rect = canvas.getBoundingClientRect();
    const t = view();
    return { x: (event.clientX - rect.left - t.ox) / t.scale, y: (event.clientY - rect.top - t.oy) / t.scale };
  };
  canvas.addEventListener('pointermove', (e) => {
    const p = toView(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.handlers.move?.(p.x, p.y);
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toView(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.handlers.down?.(p.x, p.y, e.button);
  });
  window.addEventListener('pointerup', (e) => {
    const p = toView(e);
    input.mouse.down = false;
    input.handlers.up?.(p.x, p.y, e.button);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if ([' ', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
    input.handlers.key?.(e.key);
  });
  return input;
}
