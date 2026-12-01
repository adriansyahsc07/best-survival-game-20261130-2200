// Ember Isle — keyboard and mouse.
// One clear job: turn raw DOM events into the game's named inputs, with
// edge-triggered "just pressed" for actions and crafting keys.

import { KEYS } from './config.js';

export function createInput() {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    action: false,
    // Edge-triggered: set on keydown, cleared by the game after it reads.
    pressed: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseClicked: false,
  };

  // One physical key can mean two game keys (Space is both "start" on
  // the title screen and "action" in play), so the map holds a list.
  const map = {};
  for (const [name, codes] of Object.entries(KEYS)) {
    for (const code of codes) {
      (map[code] ??= []).push(name);
    }
  }

  function setHeld(name, held) {
    if (name === 'up') input.up = held;
    if (name === 'down') input.down = held;
    if (name === 'left') input.left = held;
    if (name === 'right') input.right = held;
    if (name === 'action') input.action = held;
  }

  function onKeyDown(event) {
    const names = map[event.code];
    if (!names) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    for (const name of names) {
      input.pressed.add(name);
      setHeld(name, true);
    }
  }

  function onKeyUp(event) {
    const names = map[event.code];
    if (!names) return;
    for (const name of names) setHeld(name, false);
  }

  function onMouseMove(event) {
    input.mouseX = event.clientX;
    input.mouseY = event.clientY;
  }

  function onMouseDown(event) {
    input.mouseX = event.clientX;
    input.mouseY = event.clientY;
    input.mouseClicked = true;
    // A click is an action too: gather, chop or swing toward the click.
    input.pressed.add('action');
    input.action = true;
  }

  function onMouseUp() {
    input.action = false;
  }

  function onBlur() {
    input.up = input.down = input.left = input.right = input.action = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', onBlur);
  return input;
}

// Read-and-clear: the game calls this once per frame for each named key.
export function wasPressed(input, name) {
  if (!input.pressed.has(name)) return false;
  input.pressed.delete(name);
  return true;
}

export function endFrame(input) {
  input.pressed.clear();
  input.mouseClicked = false;
}
