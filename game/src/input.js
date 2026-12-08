// Lantern League — keyboard and mouse input.
// One job: turn keys and clicks into the intents the game loop reads.
export function makeInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    passPressed: false, // edge-triggered, consumed by the loop
    shootPressed: false,
    pausePressed: false,
    restartPressed: false,
    startPressed: false,
    mutePressed: false,
    click: null, // {x, y} in canvas coordinates, consumed by the loop
    clickPlayer: null, // clicked teammate id, consumed by the loop
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
};

export function attachInput(input, canvas, onFirstGesture) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const field = KEYMAP[e.code];
    if (field) {
      input[field] = true;
      e.preventDefault();
      onFirstGesture();
      return;
    }
    if (e.code === 'Space') {
      input.passPressed = true;
      e.preventDefault();
      onFirstGesture();
    } else if (e.code === 'KeyX' || e.code === 'KeyF') {
      input.shootPressed = true;
      onFirstGesture();
    } else if (e.code === 'Enter') {
      input.startPressed = true;
      onFirstGesture();
    } else if (e.code === 'KeyR') {
      input.restartPressed = true;
    } else if (e.code === 'KeyM') {
      input.mutePressed = true;
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      input.pausePressed = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.click = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
    onFirstGesture();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
