// Ember Isle — the island, its clock and its weather.
// One clear job: build the world once from a seed, then answer questions
// about it (what is under this point, how dark is it, is it raining).

import { WORLD, TIME, WEATHER, COLORS } from './config.js';
import { makeRng, range, rangeInt, smoothNoise } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    flowers: [],
    tufts: [],
    day: 1,
    clock: 0, // seconds since the current day began (daylight first)
    weather: 'clear',
    weatherTimer: range(rng, 45, 80),
    rainDrops: [],
    fogPuffs: [],
  };

  const cx = WORLD.width / 2;
  const cy = WORLD.height / 2;
  const islandRX = WORLD.width / 2 - 40;
  const islandRY = WORLD.height / 2 - 40;

  // A point is land when it sits inside the island ellipse, minus the
  // beach ring; the pond is a hole of water in the middle of it.
  function onLand(x, y) {
    const dx = (x - cx) / islandRX;
    const dy = (y - cy) / islandRY;
    if (dx * dx + dy * dy > 1) return false;
    const px = x - WORLD.pondX;
    const py = y - WORLD.pondY;
    return px * px + py * py > (WORLD.pondR + 26) * (WORLD.pondR + 26);
  }

  function onBeach(x, y) {
    const dx = (x - cx) / islandRX;
    const dy = (y - cy) / islandRY;
    const e = dx * dx + dy * dy;
    return e <= 1 && e > 0.86;
  }

  function scatter(count, minGap, place) {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < count * 60) {
      guard++;
      const x = range(rng, 90, WORLD.width - 90);
      const y = range(rng, 90, WORLD.height - 90);
      if (!onLand(x, y) || onBeach(x, y)) continue;
      if (placed.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < minGap * minGap)) continue;
      // Keep the landing clearing near the spawn free of clutter.
      if ((x - 420) ** 2 + (y - 1500) ** 2 < 170 * 170) continue;
      const item = place(x, y, rng);
      if (item) placed.push(item);
    }
    return placed;
  }

  world.trees = scatter(96, 74, (x, y) => ({
    kind: 'tree', x, y,
    size: range(rng, 0.85, 1.3),
    hits: 0, sway: range(rng, 0, Math.PI * 2),
  }));
  world.rocks = scatter(46, 80, (x, y) => ({
    kind: 'rock', x, y,
    size: range(rng, 0.8, 1.4),
    hits: 0, rot: range(rng, 0, Math.PI * 2),
  }));
  world.bushes = scatter(30, 90, (x, y) => ({
    kind: 'bush', x, y,
    size: range(rng, 0.9, 1.25),
    berries: 3, regrowAt: 0,
  }));
  world.flowers = scatter(70, 40, (x, y) => ({
    x, y, color: ['#e86a8a', '#f2d13d', '#c9a7f5', '#f5f5f5'][rangeInt(rng, 0, 3)],
  }));
  world.tufts = scatter(150, 30, (x, y) => ({ x, y, rot: range(rng, 0, Math.PI) }));

  world.onLand = onLand;
  world.onBeach = onBeach;
  return world;
}

// --- the clock -------------------------------------------------------

export function cycleLength() {
  return TIME.dayLength + TIME.nightLength;
}

export function isNight(world) {
  return world.clock >= TIME.dayLength;
}

export function dayProgress(world) {
  return world.clock / cycleLength();
}

// 0..1 brightness of the world: 1 at noon, ~0.16 at midnight.
export function daylight(world) {
  const t = world.clock;
  const D = TIME.dayLength;
  const N = TIME.nightLength;
  if (t < D * 0.12) return 0.55 + (t / (D * 0.12)) * 0.45; // dawn
  if (t < D * 0.85) return 1;
  if (t < D) return 1 - ((t - D * 0.85) / (D * 0.15)) * 0.55; // dusk
  if (t < D + N * 0.15) return 0.45 - ((t - D) / (N * 0.15)) * 0.29; // nightfall
  if (t < D + N * 0.85) return 0.16; // deep night
  return 0.16 + ((t - D - N * 0.85) / (N * 0.15)) * 0.39; // first light
}

export function clockLabel(world) {
  // The island day runs 06:00 -> 06:00; daylight is 06:00-21:00.
  const minutes = Math.floor((world.clock / cycleLength()) * 24 * 60);
  const total = 6 * 60 + minutes;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// --- weather ---------------------------------------------------------

export function updateWeather(world, dt, rng) {
  world.weatherTimer -= dt;
  if (world.weatherTimer > 0) return;
  const roll = rng() * 100;
  if (roll < WEATHER.clearWeight) world.weather = 'clear';
  else if (roll < WEATHER.clearWeight + WEATHER.rainWeight) world.weather = 'rain';
  else world.weather = 'fog';
  world.weatherTimer = range(rng, WEATHER.minSpan, WEATHER.maxSpan);
}

// Grass tone at a point: the noise field gives the island its patchwork.
export function grassShade(x, y, seed) {
  const n = smoothNoise(x / 260, y / 260, seed);
  if (n < 0.36) return COLORS.grassDark;
  if (n > 0.64) return COLORS.grassLight;
  return COLORS.grass;
}
