// Ember Isle — the wolves: the night threat.
// One clear job: spawn at dusk, hunt the player, fear the fire, drop meat.

import { WOLF, WORLD, TIME } from './config.js';
import { range } from './random.js';

export function createWolfPack() {
  return [];
}

export function wolvesAliveTonight(world, pack) {
  return Math.min(WOLF.spawnPerNight + Math.max(0, world.day - 1), WOLF.spawnCap);
}

export function spawnWolves(world, pack, rng, player) {
  const want = wolvesAliveTonight(world, pack);
  const missing = want - pack.length;
  for (let i = 0; i < missing; i++) {
    // Wolves slip in from the island edge, outside the camera's view.
    const angle = range(rng, 0, Math.PI * 2);
    const rx = WORLD.width / 2 + Math.cos(angle) * (WORLD.width / 2 - 120);
    const ry = WORLD.height / 2 + Math.sin(angle) * (WORLD.height / 2 - 120);
    pack.push({
      x: Math.max(80, Math.min(WORLD.width - 80, rx)),
      y: Math.max(80, Math.min(WORLD.height - 80, ry)),
      hp: WOLF.hp,
      biteAt: 0,
      growlAt: 0,
      flash: 0,
      howl: false,
      wander: range(rng, 0, Math.PI * 2),
    });
  }
}

export function updateWolves(pack, player, world, dt, now, events) {
  const litFires = player.campfires.filter((f) => f.lit);
  for (const wolf of pack) {
    wolf.flash = Math.max(0, wolf.flash - dt);
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    // A lit campfire is a wall: wolves circle it, never cross it.
    let scared = false;
    for (const fire of litFires) {
      if (Math.hypot(fire.x - wolf.x, fire.y - wolf.y) < WOLF.fearRadius) {
        scared = true;
        break;
      }
    }
    const speed = world.clock >= TIME.dayLength ? WOLF.speedNight : WOLF.speed;
    if (scared) {
      // Skirt the fire at a wary distance, looking for a gap.
      const fire = litFires[0];
      const fx = wolf.x - fire.x;
      const fy = wolf.y - fire.y;
      const fd = Math.hypot(fx, fy) || 1;
      const tx = fire.x + (fx / fd) * (WOLF.fearRadius + 30);
      const ty = fire.y + (fy / fd) * (WOLF.fearRadius + 30);
      const mx = tx - wolf.x;
      const my = ty - wolf.y;
      const md = Math.hypot(mx, my) || 1;
      wolf.x += (mx / md) * speed * 0.6 * dt;
      wolf.y += (my / md) * speed * 0.6 * dt;
      if (!wolf.howl) {
        wolf.howl = true;
        events.push({ kind: 'howl', x: wolf.x, y: wolf.y });
      }
    } else if (dist < 560) {
      // Hunt: close in, then bite on a cooldown.
      wolf.x += (dx / dist) * speed * dt;
      wolf.y += (dy / dist) * speed * dt;
      if (dist < 34 && now >= wolf.biteAt && !player.dead) {
        wolf.biteAt = now + WOLF.biteCooldown;
        player.health = Math.max(0, player.health - 9);
        events.push({ kind: 'bite', x: player.x, y: player.y });
        if (player.health <= 0) player.dead = true;
      }
    } else {
      // Too far to smell the player: wander the dark.
      wolf.wander += (Math.random() - 0.5) * 2 * dt;
      wolf.x += Math.cos(wolf.wander) * speed * 0.4 * dt;
      wolf.y += Math.sin(wolf.wander) * speed * 0.4 * dt;
      wolf.x = Math.max(60, Math.min(WORLD.width - 60, wolf.x));
      wolf.y = Math.max(60, Math.min(WORLD.height - 60, wolf.y));
    }
    wolf.howl = scared ? wolf.howl : false;
  }
  // Dawn breaks the hunt: the pack melts back into the trees.
  if (world.clock < TIME.dayLength && pack.length > 0) {
    pack.length = 0;
    events.push({ kind: 'dawn' });
  }
}

// The player's swing: an axe or spear arc in front of them. Returns the
// wolves hit, so the caller can score the kill and the meat.
export function swingAtWolves(pack, player, damage, reach) {
  const hit = [];
  const px = player.x + Math.cos(player.facing) * 34;
  const py = player.y + Math.sin(player.facing) * 34;
  for (const wolf of pack) {
    if (Math.hypot(wolf.x - px, wolf.y - py) < reach) {
      wolf.hp -= damage;
      wolf.flash = 0.18;
      hit.push(wolf);
    }
  }
  return hit;
}

export function removeDeadWolves(pack, player) {
  const kills = [];
  for (let i = pack.length - 1; i >= 0; i--) {
    if (pack[i].hp > 0) continue;
    const wolf = pack[i];
    pack.splice(i, 1);
    player.rawMeat += WOLF.meatDrop;
    kills.push({ kind: 'kill', x: wolf.x, y: wolf.y, text: `Wolf down! +${WOLF.meatDrop} raw meat` });
  }
  return kills;
}
