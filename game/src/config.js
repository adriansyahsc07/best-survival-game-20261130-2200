// Ember Isle — tuning and shared constants.
// One clear job: every number the game balances on lives here, so a
// balance pass touches this file and nothing else.

export const WORLD = {
  width: 2560,
  height: 1920,
  beach: 120, // sand ring thickness around the island edge
  pondX: 1980,
  pondY: 560,
  pondR: 190,
};

export const TIME = {
  dayLength: 150, // seconds of daylight
  nightLength: 75, // seconds of night
  startHour: 8, // the first morning starts at 08:00
};

export const PLAYER = {
  radius: 16,
  speed: 185, // px per second on foot
  reach: 78, // how far an E / Space action reaches
  chopHitsHands: 3,
  chopHitsAxe: 1,
  rockHits: 3,
  woodPerTree: 2,
  stonePerRock: 2,
  berriesPerBush: 3,
};

export const METERS = {
  max: 100,
  hungerDrain: 0.34, // per second while awake
  thirstDrain: 0.42, // per second while awake
  starveDamage: 2.2, // health per second while hunger or thirst is 0
  fedRegen: 1.1, // health per second while fed, watered and warm
  coldDamage: 1.4, // health per second at night, far from fire or shelter
  wolfBite: 9,
  berryHunger: 14,
  berryThirst: 4,
  rawMeatHunger: 12,
  rawMeatHealth: -4, // raw meat is risky
  cookedMeatHunger: 38,
  drinkThirst: 42,
  rainThirst: 1.6, // per second while it rains
  sleepHunger: 15, // a night's sleep costs hunger
  sleepThirst: 15,
  sleepHeal: 30,
};

export const RECIPES = {
  campfire: { wood: 5, stone: 3, label: 'Campfire' },
  axe: { wood: 3, stone: 2, label: 'Stone Axe' },
  spear: { wood: 2, stone: 1, label: 'Spear' },
  shelter: { wood: 8, stone: 4, label: 'Shelter' },
};

export const FIRE = {
  radius: 250, // warmth and wolf-ward radius
  lightRadius: 330, // glow radius at night
  fuelMax: 100,
  fuelDrain: 0.55, // per second
  fuelDrainRain: 1.4, // rain drinks the fire faster
  woodFuel: 32, // fuel added per log tossed in
  cookRange: 120,
};

export const WOLF = {
  radius: 15,
  speed: 132,
  speedNight: 148,
  hp: 3,
  biteCooldown: 1.1,
  spawnPerNight: 2, // +1 per day survived, capped below
  spawnCap: 6,
  fearRadius: 235, // a lit campfire keeps wolves this far away
  meatDrop: 2,
};

export const WEATHER = {
  clearWeight: 55,
  rainWeight: 30,
  fogWeight: 15,
  minSpan: 35, // seconds a weather spell lasts at least
  maxSpan: 90,
};

export const COLORS = {
  grass: '#5d8a4a',
  grassDark: '#4c7a3e',
  grassLight: '#6f9c57',
  sand: '#d9c48a',
  sandWet: '#c4ac72',
  water: '#3f7fae',
  waterDeep: '#2e6390',
  treeTrunk: '#6b4a2f',
  treeLeaf: '#2f6b2e',
  treeLeafLight: '#3f8440',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c23b4e',
  playerCloak: '#d97b2f',
  playerSkin: '#e8b98a',
  wolfFur: '#4a4a55',
  wolfEye: '#ffb02e',
  fireCore: '#ffd23e',
  fireMid: '#ff7b2e',
  fireOuter: '#e2481f',
  night: '#0a1230',
  dusk: '#3a2a55',
  dawn: '#e88a4a',
};

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  action: ['KeyE', 'Space'],
  craftFire: ['Digit1'],
  craftAxe: ['Digit2'],
  craftSpear: ['Digit3'],
  craftShelter: ['Digit4'],
  eat: ['Digit5'],
  drink: ['KeyQ'],
  sleep: ['KeyZ'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
};
