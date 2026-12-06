// Keyboard and pointer input. Held keys give thrust and steering; one-shot presses
// (scan, start, pause) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. A click on the map sets a
// waypoint the ship steers toward on its own; a click anywhere also confirms a panel.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;

const THRUST = new Set(['KeyW', 'ArrowUp']);
const BRAKE = new Set(['KeyS', 'ArrowDown']);
const LEFT = new Set(['KeyA', 'ArrowLeft']);
const RIGHT = new Set(['KeyD', 'ArrowRight']);
const CONFIRM = new Set(['Space', 'Enter']);
const SCAN = new Set(['KeyE']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let thrust = false;
  let brake = false;
  let left = false;
  let right = false;
  let actions = 0;
  let waypoint = null;

  window.addEventListener('keydown', (event) => {
    if (THRUST.has(event.code)) thrust = true;
    else if (BRAKE.has(event.code)) brake = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (SCAN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SCAN;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (THRUST.has(event.code)) thrust = false;
    else if (BRAKE.has(event.code)) brake = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    thrust = false;
    brake = false;
    left = false;
    right = false;
  });
  target.addEventListener('pointerdown', (event) => {
    actions |= ACTION_CONFIRM;
    const rect = target.getBoundingClientRect();
    waypoint = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });

  return {
    /** Held-key steering: thrust, brake, turn -1/0/1. */
    thrust() { return thrust; },
    brake() { return brake; },
    turn() { return (right ? 1 : 0) - (left ? 1 : 0); },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last clicked point in canvas pixels, or null; cleared when taken. */
    takeWaypoint() {
      const taken = waypoint;
      waypoint = null;
      return taken;
    },
  };
}
