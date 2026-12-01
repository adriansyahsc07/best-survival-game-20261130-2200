// Ember Isle — the game loop and the state machine.
// One clear job: boot the canvas, run the frame loop, and wire input,
// the world, the wolves, crafting and sound together. Title -> playing ->
// paused -> game over, with R to restart and a staged ?shot= mode for
// the entry's screenshots.

import { FIRE } from './config.js';
import { makeRng } from './random.js';
import { createWorld, isNight, cycleLength, updateWeather } from './world.js';
import { createPlayer, movePlayer, drainMeters, nearestFire, nearShelter, eatBerry, drinkFromPond, sleepInShelter } from './player.js';
import { createWolfPack, spawnWolves, updateWolves, swingAtWolves, removeDeadWolves } from './wolves.js';
import { craftCampfire, craftAxe, craftSpear, craftShelter, updateFires, gatherAction, regrowBushes } from './crafting.js';
import { createInput, wasPressed, endFrame } from './input.js';
import { createAudio, ensureAudio, sfx, toggleMute } from './audio.js';
import { createCamera, updateCamera, render } from './render.js';
import { stageShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const input = createInput();
const audio = createAudio();
const rng = makeRng(20261130);
const camera = createCamera(canvas.width, canvas.height);

let game = newGame();
let staged = null;

function newGame() {
  return {
    world: createWorld(20261130),
    player: createPlayer(),
    wolves: createWolfPack(),
    state: 'title',
    toast: '',
    toastAt: 0,
    coldWarning: false,
    wolvesSlain: 0,
    elapsed: 0, // seconds of play, for wolf bite timing
    muted: false,
  };
}

function say(text) {
  game.toast = text;
  game.toastAt = performance.now();
  statusLine.textContent = text;
}

// A wolf that just died drops meat and earns a toast of its own.
function handleKills(kills) {
  for (const kill of kills) {
    game.wolvesSlain += 1;
    sfx.wolfDie(audio);
    say(kill.text);
  }
}

// --- one frame of play ---------------------------------------------------

function tickPlaying(dt) {
  const { world, player, wolves } = game;
  const now = game.elapsed;

  movePlayer(player, input, dt, world);
  player.swing = Math.max(0, player.swing - dt);

  // The clock: day rolls into night, night into the next morning.
  world.clock += dt;
  if (world.clock >= cycleLength()) {
    world.clock -= cycleLength();
    world.day += 1;
    player.daysSurvived = world.day - 1;
    regrowBushes(world);
    say(`Day ${world.day} — you survived the night.`);
    sfx.dawn(audio);
  }
  updateWeather(world, dt, rng);
  updateFires(player, world, dt);

  const fire = nearestFire(player, FIRE.radius);
  const sheltered = nearShelter(player);
  game.coldWarning = drainMeters(player, world, dt, Boolean(fire), sheltered);

  if (isNight(world)) {
    spawnWolves(world, wolves, rng, player);
  }
  const events = [];
  updateWolves(wolves, player, world, dt, now, events);
  for (const event of events) {
    if (event.kind === 'bite') {
      sfx.hurt(audio);
      say('A wolf bites you! (-9 health)');
    }
    if (event.kind === 'howl') sfx.howl(audio);
    if (event.kind === 'dawn') say('Dawn breaks. The wolves are gone.');
  }
  handleKills(removeDeadWolves(wolves, player));

  // Actions: one key, context decides. Crafting keys are instant.
  if (wasPressed(input, 'action') && player.swing <= 0) {
    ensureAudio(audio);
    const hitWolves = swingAtWolves(wolves, player, player.hasSpear ? 2 : 1, player.hasSpear ? 70 : 52);
    if (hitWolves.length > 0) {
      player.swing = 0.32;
      player.swingKind = 'attack';
      sfx.chop(audio);
      handleKills(removeDeadWolves(wolves, player));
    } else {
      const result = gatherAction(player, world);
      player.swing = 0.32;
      player.swingKind = 'chop';
      if (result) {
        say(result);
        if (result.startsWith('+')) sfx.pickup(audio);
        else if (result.includes('Chop') || result.includes('Chip')) sfx.chop(audio);
        else if (result.includes('Cooked')) sfx.craft(audio);
      }
    }
  }
  if (wasPressed(input, 'craftFire')) {
    const result = craftCampfire(player);
    say(result);
    if (result.includes('lit')) sfx.fire(audio);
  }
  if (wasPressed(input, 'craftAxe')) {
    const result = craftAxe(player);
    say(result);
    if (result.includes('crafted')) sfx.craft(audio);
  }
  if (wasPressed(input, 'craftSpear')) {
    const result = craftSpear(player);
    say(result);
    if (result.includes('crafted')) sfx.craft(audio);
  }
  if (wasPressed(input, 'craftShelter')) {
    const result = craftShelter(player);
    say(result);
    if (result.includes('built')) sfx.craft(audio);
  }
  if (wasPressed(input, 'eat')) {
    say(eatBerry(player));
    sfx.eat(audio);
  }
  if (wasPressed(input, 'drink')) {
    const result = drinkFromPond(player, world);
    say(result);
    if (result.startsWith('Drank')) sfx.eat(audio);
  }
  if (wasPressed(input, 'sleep')) {
    const result = sleepInShelter(player, world);
    if (result === 'slept') {
      world.clock = 0;
      world.day += 1;
      player.daysSurvived = world.day - 1;
      regrowBushes(world);
      say(`You sleep through the night. Day ${world.day}.`);
      sfx.dawn(audio);
    } else {
      say(result);
    }
  }
  if (wasPressed(input, 'pause')) {
    game.state = 'paused';
  }
  if (wasPressed(input, 'mute')) {
    game.muted = toggleMute(audio);
    say(game.muted ? 'Sound off (M to turn back on).' : 'Sound on.');
  }
  if (wasPressed(input, 'restart')) {
    game = newGame();
    game.state = 'playing';
  }

  if (player.dead) {
    player.daysSurvived = Math.max(player.daysSurvived, world.day - 1);
    game.state = 'over';
    sfx.gameOver(audio);
  }
}

function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - frame.last) / 1000 || 0.016);
  frame.last = nowMs;
  camera.w = canvas.width;
  camera.h = canvas.height;

  if (staged) {
    // Screenshot mode: the staged pose renders, the world holds still.
    updateCamera(camera, staged.player);
    render(ctx, staged, camera, nowMs);
    requestAnimationFrame(frame);
    return;
  }

  if (game.state === 'title') {
    if (wasPressed(input, 'start') || input.mouseClicked) {
      ensureAudio(audio);
      sfx.click(audio);
      game.state = 'playing';
      say('Gather wood and stone — build a fire before dark.');
    }
    updateCamera(camera, game.player);
  } else if (game.state === 'playing') {
    game.elapsed += dt;
    tickPlaying(dt);
    updateCamera(camera, game.player);
  } else if (game.state === 'paused') {
    if (wasPressed(input, 'pause') || wasPressed(input, 'start')) {
      game.state = 'playing';
      sfx.click(audio);
    }
    if (wasPressed(input, 'restart')) {
      game = newGame();
      game.state = 'playing';
    }
  } else if (game.state === 'over') {
    if (wasPressed(input, 'restart') || wasPressed(input, 'start')) {
      game = newGame();
      game.state = 'playing';
      sfx.click(audio);
    }
  }
  endFrame(input);
  render(ctx, game, camera, nowMs);
  requestAnimationFrame(frame);
}
frame.last = 0;

// --- boot ------------------------------------------------------------------

const shot = shotFromUrl();
if (shot) {
  staged = stageShot(shot.shot, shot.seed);
  // The staged game still needs a camera centred on its pose.
  camera.w = canvas.width;
  camera.h = canvas.height;
  camera.x = staged.player.x - canvas.width / 2;
  camera.y = staged.player.y - canvas.height / 2;
}
requestAnimationFrame(frame);
