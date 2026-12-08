// Keyboard and pointer input. Held keys give a movement vector; one-shot presses
// are latched as flags so a click or tap between two frames is never lost.
export function createInput(canvas, worldState) {
  const held = new Set();
  let latchedKick = false;
  let latchedSoft = false;
  let latchedSwitch = 0;
  let latchedPause = false;
  let latchedConfirm = false;
  let pointerX = null;
  let pointerY = null;

  const MOVEMENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);
  const ONE_SHOT = new Set(['Space', 'KeyJ', 'KeyK', 'KeyQ', 'KeyE', 'KeyP', 'Escape', 'Enter']);

  window.addEventListener('keydown', (event) => {
    if (MOVEMENT.has(event.code) || ONE_SHOT.has(event.code) || event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === 'Space' || event.code === 'KeyJ') latchedKick = true;
    else if (event.code === 'KeyK') latchedSoft = true;
    else if (event.code === 'KeyQ') latchedSwitch -= 1;
    else if (event.code === 'KeyE') latchedSwitch += 1;
    else if (event.code === 'KeyP' || event.code === 'Escape') latchedPause = true;
    else if (event.code === 'Enter') latchedConfirm = true;
  });

  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width) * 1280;
    pointerY = ((event.clientY - rect.top) / rect.height) * 720;
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width) * 1280;
    pointerY = ((event.clientY - rect.top) / rect.height) * 720;
    latchedKick = true;
    latchedConfirm = true;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function direction() {
    let x = 0;
    let y = 0;
    if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
    if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
    if (held.has('ArrowUp') || held.has('KeyW')) y -= 1;
    if (held.has('ArrowDown') || held.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }

  /** Consume the latched presses and build this tick's input snapshot. */
  function take() {
    const move = direction();
    const hero = worldState.players[worldState.controlled];
    const aimX = pointerX ?? hero.x + (hero.team === 0 ? 120 : -120);
    const aimY = pointerY ?? hero.y;
    const snapshot = {
      moveX: move.x,
      moveY: move.y,
      sprint: held.has('ShiftLeft') || held.has('ShiftRight'),
      kick: latchedKick,
      softKick: latchedSoft,
      switchPlayer: latchedSwitch,
      confirm: latchedConfirm,
      pause: latchedPause,
      aimX,
      aimY,
    };
    latchedKick = false;
    latchedSoft = false;
    latchedSwitch = 0;
    latchedConfirm = false;
    latchedPause = false;
    return snapshot;
  }

  return { take, pointer: () => ({ x: pointerX, y: pointerY }) };
}
