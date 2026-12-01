// Ember Isle — staged states for the entry's screenshots.
// One clear job: put the real game into a photogenic, deterministic pose
// for each screenshot, driven by ?shot=start|day|night|end&seed=N.
// Nothing here is a mock: the same world, player, wolves and renderer the
// player sees, frozen mid-frame so headless capture is stable.

import { createWorld } from './world.js';
import { createPlayer } from './player.js';

function baseGame(seed) {
  const world = createWorld(seed);
  const player = createPlayer();
  return {
    world,
    player,
    wolves: [],
    state: 'playing',
    toast: '',
    toastAt: 0,
    coldWarning: false,
    wolvesSlain: 0,
    muted: false,
    frozen: true, // staged poses never fade their toast or advance time
    seed,
  };
}

function stockPlayer(player, wood, stone, berries, rawMeat, cookedMeat) {
  player.wood = wood;
  player.stone = stone;
  player.berries = berries;
  player.rawMeat = rawMeat;
  player.cookedMeat = cookedMeat;
}

function plantCamp(player, x, y, withShelter) {
  player.campfires.push({ x, y, fuel: 82, lit: true });
  if (withShelter) player.shelter = { x: x + 120, y: y + 60 };
}

// The cover: high noon, the castaway at a lit campfire by the pond, a
// shelter behind them, a stocked inventory, trees and berries all around.
function stageDay(game) {
  const { world, player } = game;
  world.clock = 60; // late morning
  world.weather = 'clear';
  player.x = 1060;
  player.y = 980;
  player.facing = -0.5;
  player.hasAxe = true;
  player.hasSpear = true;
  stockPlayer(player, 14, 9, 6, 2, 3);
  plantCamp(player, 1130, 1030, true);
  game.toast = 'Campfire lit! Wolves fear it.';
  game.toastAt = performance.now();
  return game;
}

// Night: the fire is the only warm light, two wolves circle just outside
// its glow, rain on the way — the threat the judge must see.
function stageNight(game) {
  const { world, player, wolves } = game;
  world.clock = 178; // deep night
  world.weather = 'rain';
  player.x = 1060;
  player.y = 980;
  player.facing = 0.9;
  player.health = 64;
  player.hunger = 52;
  player.thirst = 41;
  player.hasAxe = true;
  player.hasSpear = true;
  stockPlayer(player, 9, 5, 4, 2, 1);
  plantCamp(player, 1130, 1030, true);
  game.coldWarning = false;
  wolves.push(
    { x: 1330, y: 860, hp: 3, biteAt: 0, growlAt: 0, flash: 0, howl: true, wander: 0 },
    { x: 890, y: 1180, hp: 3, biteAt: 0, growlAt: 0, flash: 0.18, howl: false, wander: 0 },
  );
  game.toast = 'Wolves! Stay by the fire.';
  game.toastAt = performance.now();
  return game;
}

// The end: dawn breaks over an empty camp — the game-over screen.
function stageEnd(game) {
  const { world, player } = game;
  world.clock = 6;
  world.day = 4;
  world.weather = 'clear';
  player.x = 1060;
  player.y = 980;
  player.dead = true;
  player.health = 0;
  player.daysSurvived = 4;
  player.hasAxe = true;
  player.hasSpear = true;
  stockPlayer(player, 3, 2, 1, 0, 0);
  player.campfires.push({ x: 1130, y: 1030, fuel: 0, lit: false });
  game.wolvesSlain = 5;
  game.state = 'over';
  return game;
}

export function stageShot(name, seed) {
  const game = baseGame(seed);
  if (name === 'start') {
    game.state = 'title';
    game.world.clock = 12; // sunrise over the island
    return game;
  }
  if (name === 'day') return stageDay(game);
  if (name === 'night') return stageNight(game);
  if (name === 'end') return stageEnd(game);
  return game;
}

// Read ?shot= and ?seed= from the page URL. Returns null in normal play.
export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
  return { shot, seed };
}
