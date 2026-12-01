// Ember Isle — the castaway: movement, meters and the inventory.
// One clear job: everything about the player character and what they carry.

import { PLAYER, METERS, WORLD, TIME } from './config.js';

export function createPlayer() {
  return {
    x: 420,
    y: 1500,
    facing: 0, // radians; 0 = east, -PI/2 = north
    moving: false,
    swing: 0, // seconds left on the chop/attack swing animation
    swingKind: 'chop',
    health: METERS.max,
    hunger: METERS.max,
    thirst: METERS.max,
    wood: 0,
    stone: 0,
    berries: 2,
    rawMeat: 0,
    cookedMeat: 0,
    hasAxe: false,
    hasSpear: false,
    campfires: [], // {x, y, fuel, lit}
    shelter: null, // {x, y} once built
    dead: false,
    daysSurvived: 0,
  };
}

export function movePlayer(player, input, dt, world) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  player.moving = dx !== 0 || dy !== 0;
  if (!player.moving) return;
  const len = Math.hypot(dx, dy);
  const step = (PLAYER.speed * dt) / len;
  const nx = player.x + dx * step;
  const ny = player.y + dy * step;
  // Stay on the island and out of the pond; trees and rocks are soft
  // (the player slides around them instead of getting stuck).
  if (world.onLand(nx, player.y)) player.x = nx;
  if (world.onLand(player.x, ny)) player.y = ny;
  player.x = Math.max(40, Math.min(WORLD.width - 40, player.x));
  player.y = Math.max(40, Math.min(WORLD.height - 40, player.y));
  player.facing = Math.atan2(dy, dx);
}

// --- meters ----------------------------------------------------------

export function drainMeters(player, world, dt, nearFire, nearShelter) {
  const night = world.clock >= TIME.dayLength;
  player.hunger = Math.max(0, player.hunger - METERS.hungerDrain * dt);
  player.thirst = Math.max(0, player.thirst - METERS.thirstDrain * dt);
  if (world.weather === 'rain') {
    player.thirst = Math.min(METERS.max, player.thirst + METERS.rainThirst * dt);
  }
  if (player.hunger <= 0 || player.thirst <= 0) {
    player.health -= METERS.starveDamage * dt;
  }
  const cold = night && !nearFire && !nearShelter;
  if (cold) player.health -= METERS.coldDamage * dt;
  if (!cold && player.hunger > 25 && player.thirst > 25) {
    player.health = Math.min(METERS.max, player.health + METERS.fedRegen * dt);
  }
  if (player.health <= 0) {
    player.health = 0;
    player.dead = true;
  }
  return cold;
}

export function nearestFire(player, range) {
  let best = null;
  let bestD = range;
  for (const fire of player.campfires) {
    if (!fire.lit) continue;
    const d = Math.hypot(fire.x - player.x, fire.y - player.y);
    if (d < bestD) {
      bestD = d;
      best = fire;
    }
  }
  return best;
}

export function nearShelter(player) {
  if (!player.shelter) return false;
  return Math.hypot(player.shelter.x - player.x, player.shelter.y - player.y) < 110;
}

// --- eating and drinking ----------------------------------------------

export function eatBerry(player) {
  if (player.berries <= 0) return 'No berries — pick a bush (E).';
  player.berries -= 1;
  player.hunger = Math.min(METERS.max, player.hunger + METERS.berryHunger);
  player.thirst = Math.min(METERS.max, player.thirst + METERS.berryThirst);
  return 'Ate a berry. (+hunger)';
}

export function eatMeat(player, cooked) {
  if (cooked) {
    if (player.cookedMeat <= 0) return 'No cooked meat — cook raw meat at a lit campfire.';
    player.cookedMeat -= 1;
    player.hunger = Math.min(METERS.max, player.hunger + METERS.cookedMeatHunger);
    return 'Ate cooked meat. (+38 hunger)';
  }
  if (player.rawMeat <= 0) return 'No raw meat — hunt a wolf with your spear.';
  player.rawMeat -= 1;
  player.hunger = Math.min(METERS.max, player.hunger + METERS.rawMeatHunger);
  player.health = Math.max(0, player.health + METERS.rawMeatHealth);
  return 'Ate raw meat. Risky… (-4 health)';
}

export function drinkFromPond(player, world) {
  const dx = player.x - WORLD.pondX;
  const dy = player.y - WORLD.pondY;
  const edge = Math.hypot(dx, dy) - WORLD.pondR;
  if (edge > PLAYER.reach + 30) return 'No water here — find the pond.';
  player.thirst = Math.min(METERS.max, player.thirst + METERS.drinkThirst);
  return 'Drank from the pond. (+thirst)';
}

export function sleepInShelter(player, world) {
  if (!player.shelter) return 'No shelter — build one first (4).';
  if (!nearShelter(player)) return 'Stand by your shelter to sleep (Z).';
  if (world.clock < TIME.dayLength) return 'Sleep is for the night — wait for dark.';
  player.hunger = Math.max(0, player.hunger - METERS.sleepHunger);
  player.thirst = Math.max(0, player.thirst - METERS.sleepThirst);
  player.health = Math.min(METERS.max, player.health + METERS.sleepHeal);
  return 'slept';
}
