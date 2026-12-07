// Neon Cup — input.js
// One job: keyboard + mouse state, translated into one intent per frame.

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    sprint: false,
    passPressed: false, // edge-triggered, consumed by main.js
    shootAt: null, // {x, y} in canvas coords, edge-triggered
    pointer: { x: 0, y: 0 },
    anyKey: false,
  };
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    input.anyKey = true;
    const field = keyMap[e.code];
    if (field) input[field] = true;
    if (e.code === 'Space' && !e.repeat) input.passPressed = true;
  });
  window.addEventListener('keyup', (e) => {
    const field = keyMap[e.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.pointer.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.pointer.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.shootAt = {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
    input.pointer.x = input.shootAt.x;
    input.pointer.y = input.shootAt.y;
  });
  return input;
}

// Move direction from held keys, normalised. Returns {x, y} or null.
export function moveIntent(input) {
  const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (x === 0 && y === 0) return null;
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}
