// Nova Salvage — keyboard and mouse input. One job: turn keys and pointer moves
// into one clean control state (steer direction, firing, and edge-triggered presses).
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    firing: false,
    mouseX: null,
    mouseDown: false,
    pressed: new Set(),
  };

  function refresh() {
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.firing = keys.has('Space') || state.mouseDown;
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') event.preventDefault();
    if (!event.repeat) state.pressed.add(event.code);
    keys.add(event.code);
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    state.mouseDown = false;
    refresh();
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    state.mouseDown = true;
    state.pressed.add('Pointer');
    refresh();
  });
  window.addEventListener('pointerup', () => {
    state.mouseDown = false;
    refresh();
  });

  return {
    state,
    /** Steer: -1 left, 0 still, 1 right, from keys or from the pointer's position. */
    steer(playerX) {
      if (state.left && !state.right) return -1;
      if (state.right && !state.left) return 1;
      if (state.mouseX !== null) {
        if (state.mouseX > playerX + 10) return 1;
        if (state.mouseX < playerX - 10) return -1;
      }
      return 0;
    },
    /** True once for each fresh press of the named code (consumed on read). */
    wasPressed(code) {
      if (state.pressed.has(code)) {
        state.pressed.delete(code);
        return true;
      }
      return false;
    },
    clearPressed() {
      state.pressed.clear();
    },
  };
}
