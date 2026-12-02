// Keyboard and mouse state for the player. The world reads a snapshot each
// step; nothing here knows about enemies or scoring.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const pointer = { x: null, y: null, active: false, down: false };

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(key);
    keys.add(key);
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.active = true;
  }

  function onPointerDown(event) {
    onPointerMove(event);
    pointer.down = true;
  }

  function onPointerUp() {
    pointer.down = false;
  }

  function onBlur() {
    keys.clear();
    pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return { keys, pressed, pointer };
}

/** Clear the keys pressed since the last frame; call once per frame. */
export function endFrame(input) {
  input.pressed.clear();
}

/** True only on the frame a key went down (edge-triggered). */
export function wasPressed(input, key) {
  return input.pressed.has(key.toLowerCase());
}

/** -1, 0 or 1 along an axis from the held keys. */
export function axisValue(keys, negative, positive) {
  const left = keys.has(negative) ? 1 : 0;
  const right = keys.has(positive) ? 1 : 0;
  return right - left;
}

/**
 * The steering the player wants this step: the mouse pulls the ship toward the
 * pointer when it has moved, otherwise the keys drive it. Returns {ax, ay,
 * focus} with each axis in [-1, 1].
 */
export function readSteering(input, player) {
  const ax = axisValue(input.keys, 'a', 'd') || axisValue(input.keys, 'arrowleft', 'arrowright');
  const ay = axisValue(input.keys, 'w', 's') || axisValue(input.keys, 'arrowup', 'arrowdown');
  const focus = input.keys.has('shift');
  if (input.pointer.active && input.pointer.x !== null) {
    const dx = input.pointer.x - player.x;
    const dy = input.pointer.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 6) {
      const pull = Math.min(1, distance / 90);
      return { ax: (dx / distance) * pull, ay: (dy / distance) * pull, focus };
    }
    return { ax: 0, ay: 0, focus };
  }
  return { ax, ay, focus };
}
