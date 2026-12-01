// Ember Isle — crafting: what gathering turns into.
// One clear job: the four recipes, the campfire's fuel and cooking, and
// the shelter that lets the player sleep through the night.

import { RECIPES, FIRE, PLAYER } from './config.js';

export function canAfford(player, recipe) {
  return player.wood >= recipe.wood && player.stone >= recipe.stone;
}

export function missingFor(player, recipe) {
  const need = [];
  if (player.wood < recipe.wood) need.push(`${recipe.wood - player.wood} wood`);
  if (player.stone < recipe.stone) need.push(`${recipe.stone - player.stone} stone`);
  return need.join(' + ');
}

export function craftCampfire(player) {
  const recipe = RECIPES.campfire;
  if (!canAfford(player, recipe)) return `Need ${missingFor(player, recipe)} for a campfire.`;
  // One fire per clearing: a second fire must be a good walk away.
  for (const fire of player.campfires) {
    if (Math.hypot(fire.x - player.x, fire.y - player.y) < 190) {
      return 'Too close to your other fire — walk a little further.';
    }
  }
  player.wood -= recipe.wood;
  player.stone -= recipe.stone;
  player.campfires.push({
    x: player.x + Math.cos(player.facing) * 44,
    y: player.y + Math.sin(player.facing) * 44,
    fuel: FIRE.fuelMax,
    lit: true,
  });
  return 'Campfire lit! Wolves fear it. Cook meat and add wood (E).';
}

export function craftAxe(player) {
  if (player.hasAxe) return 'You already carry the stone axe.';
  const recipe = RECIPES.axe;
  if (!canAfford(player, recipe)) return `Need ${missingFor(player, recipe)} for the axe.`;
  player.wood -= recipe.wood;
  player.stone -= recipe.stone;
  player.hasAxe = true;
  return 'Stone axe crafted — trees fall in one swing now.';
}

export function craftSpear(player) {
  if (player.hasSpear) return 'You already carry the spear.';
  const recipe = RECIPES.spear;
  if (!canAfford(player, recipe)) return `Need ${missingFor(player, recipe)} for the spear.`;
  player.wood -= recipe.wood;
  player.stone -= recipe.stone;
  player.hasSpear = true;
  return 'Spear crafted — wolves die in two hits now.';
}

export function craftShelter(player) {
  if (player.shelter) return 'You already have a shelter.';
  const recipe = RECIPES.shelter;
  if (!canAfford(player, recipe)) return `Need ${missingFor(player, recipe)} for the shelter.`;
  player.wood -= recipe.wood;
  player.stone -= recipe.stone;
  player.shelter = {
    x: player.x + Math.cos(player.facing) * 60,
    y: player.y + Math.sin(player.facing) * 60,
  };
  return 'Shelter built! Sleep through the night with Z.';
}

// The fire lives on fuel: it drinks faster in the rain and goes out dry.
export function updateFires(player, world, dt) {
  for (const fire of player.campfires) {
    if (!fire.lit) continue;
    const drain = world.weather === 'rain' ? FIRE.fuelDrainRain : FIRE.fuelDrain;
    fire.fuel -= drain * dt;
    if (fire.fuel <= 0) {
      fire.fuel = 0;
      fire.lit = false;
    }
  }
}

export function stokeFire(player, fire) {
  if (player.wood <= 0) return 'No wood to feed the fire.';
  player.wood -= 1;
  fire.fuel = Math.min(FIRE.fuelMax, fire.fuel + FIRE.woodFuel);
  return 'Fed the fire. (+fuel)';
}

export function cookAtFire(player, fire) {
  if (player.rawMeat <= 0) return 'No raw meat to cook.';
  player.rawMeat -= 1;
  player.cookedMeat += 1;
  return 'Cooked meat over the fire. (+1 cooked meat)';
}

// Gathering: one action key, context decides what it does. Returns a
// message for the toast line, or null when nothing is in reach.
export function gatherAction(player, world) {
  const px = player.x + Math.cos(player.facing) * 40;
  const py = player.y + Math.sin(player.facing) * 40;
  const reach = PLAYER.reach;

  const fire = player.campfires.find(
    (f) => Math.hypot(f.x - player.x, f.y - player.y) < FIRE.cookRange,
  );
  if (fire) {
    if (!fire.lit) return 'The fire is out — build a new one (1).';
    if (player.rawMeat > 0) return cookAtFire(player, fire);
    if (player.wood > 0 && fire.fuel < 60) return stokeFire(player, fire);
    return 'The fire crackles. Cook meat here, or feed it wood (E).';
  }

  let best = null;
  let bestD = reach + 40;
  const consider = (list) => {
    for (const item of list) {
      const d = Math.hypot(item.x - px, item.y - py);
      if (d < bestD) {
        bestD = d;
        best = item;
      }
    }
  };
  consider(world.trees);
  consider(world.rocks);
  consider(world.bushes);
  if (!best) return null;

  if (best.kind === 'tree') {
    best.hits += player.hasAxe ? PLAYER.chopHitsAxe : 1;
    const need = player.hasAxe ? PLAYER.chopHitsAxe : PLAYER.chopHitsHands;
    if (best.hits >= need) {
      world.trees.splice(world.trees.indexOf(best), 1);
      player.wood += PLAYER.woodPerTree;
      return `+${PLAYER.woodPerTree} wood`;
    }
    return `Chop… (${best.hits}/${need})`;
  }
  if (best.kind === 'rock') {
    best.hits += 1;
    if (best.hits >= PLAYER.rockHits) {
      world.rocks.splice(world.rocks.indexOf(best), 1);
      player.stone += PLAYER.stonePerRock;
      return `+${PLAYER.stonePerRock} stone`;
    }
    return `Chip… (${best.hits}/${PLAYER.rockHits})`;
  }
  // Bushes give berries and grow back by the next morning.
  if (best.berries > 0) {
    const got = Math.min(PLAYER.berriesPerBush, best.berries);
    best.berries -= got;
    player.berries += got;
    if (best.berries === 0) best.regrowAt = world.day + 1;
    return `+${got} berries`;
  }
  return 'This bush is picked bare — it regrows by tomorrow.';
}

export function regrowBushes(world) {
  for (const bush of world.bushes) {
    if (bush.berries === 0 && world.day >= bush.regrowAt) bush.berries = 3;
  }
}
