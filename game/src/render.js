// Ember Isle — everything the eye sees.
// One clear job: draw the island, its creatures and the HUD on the canvas,
// including the day/night light, the weather and the start/game-over screens.

import { WORLD, COLORS, FIRE, PLAYER, METERS } from './config.js';
import { daylight, isNight, clockLabel, grassShade } from './world.js';

export function createCamera(viewW, viewH) {
  return { x: 0, y: 0, w: viewW, h: viewH };
}

export function updateCamera(camera, player) {
  const tx = player.x - camera.w / 2;
  const ty = player.y - camera.h / 2;
  camera.x += (tx - camera.x) * 0.16;
  camera.y += (ty - camera.y) * 0.16;
  camera.x = Math.max(-60, Math.min(WORLD.width - camera.w + 60, camera.x));
  camera.y = Math.max(-60, Math.min(WORLD.height - camera.h + 60, camera.y));
}

// --- world ----------------------------------------------------------------

function drawTerrain(ctx, world, camera) {
  const { x: vx, y: vy, w: vw, h: vh } = camera;
  // Sand base: the whole island footprint, so the beach ring is sand.
  ctx.fillStyle = COLORS.sand;
  ctx.fillRect(vx - 20, vy - 20, vw + 40, vh + 40);
  // Grass: one big rounded island, then the noise patchwork on top.
  ctx.fillStyle = COLORS.grass;
  ctx.beginPath();
  ctx.ellipse(
    WORLD.width / 2, WORLD.height / 2,
    WORLD.width / 2 - 40, WORLD.height / 2 - 40,
    0, 0, Math.PI * 2,
  );
  ctx.fill();
  // Patchwork: cheap speckles, only where the camera looks.
  const step = 46;
  for (let gx = Math.floor(vx / step) * step; gx < vx + vw; gx += step) {
    for (let gy = Math.floor(vy / step) * step; gy < vy + vh; gy += step) {
      const shade = grassShade(gx, gy, world.seed);
      if (shade === COLORS.grass) continue;
      ctx.fillStyle = shade;
      ctx.fillRect(gx, gy, step + 1, step + 1);
    }
  }
  // Pond, with a darker deep centre and a light shimmer.
  const px = WORLD.pondX;
  const py = WORLD.pondY;
  ctx.fillStyle = COLORS.waterDeep;
  ctx.beginPath();
  ctx.arc(px, py, WORLD.pondR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.water;
  ctx.beginPath();
  ctx.arc(px, py, WORLD.pondR - 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px - 20, py - 14, WORLD.pondR - 70, 0.4, 1.8);
  ctx.stroke();
  // Grass tufts and flowers, drawn as tiny strokes.
  ctx.lineWidth = 2;
  for (const tuft of world.tufts) {
    if (tuft.x < vx - 20 || tuft.x > vx + vw + 20 || tuft.y < vy - 20 || tuft.y > vy + vh + 20) continue;
    ctx.strokeStyle = 'rgba(38,92,32,0.7)';
    ctx.beginPath();
    ctx.moveTo(tuft.x - 4, tuft.y);
    ctx.lineTo(tuft.x - 6, tuft.y - 9);
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x, tuft.y - 11);
    ctx.moveTo(tuft.x + 4, tuft.y);
    ctx.lineTo(tuft.x + 6, tuft.y - 9);
    ctx.stroke();
  }
  for (const flower of world.flowers) {
    if (flower.x < vx - 10 || flower.x > vx + vw + 10 || flower.y < vy - 10 || flower.y > vy + vh + 10) continue;
    ctx.fillStyle = flower.color;
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTree(ctx, tree, now) {
  const sway = Math.sin(now / 900 + tree.sway) * 2 * tree.size;
  const s = tree.size;
  ctx.fillStyle = COLORS.treeTrunk;
  ctx.fillRect(tree.x - 4 * s, tree.y - 6 * s, 8 * s, 20 * s);
  ctx.fillStyle = COLORS.treeLeaf;
  ctx.beginPath();
  ctx.arc(tree.x + sway, tree.y - 22 * s, 22 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.treeLeafLight;
  ctx.beginPath();
  ctx.arc(tree.x + sway - 6 * s, tree.y - 28 * s, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  if (tree.hits > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tree.x - 8 * s, tree.y - 12 * s);
    ctx.lineTo(tree.x + 8 * s, tree.y - 2 * s);
    ctx.stroke();
  }
}

function drawRock(ctx, rock) {
  const s = rock.size;
  ctx.fillStyle = COLORS.rockDark;
  ctx.beginPath();
  ctx.ellipse(rock.x, rock.y + 4 * s, 20 * s, 13 * s, rock.rot, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.rock;
  ctx.beginPath();
  ctx.ellipse(rock.x - 2 * s, rock.y, 17 * s, 11 * s, rock.rot, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(rock.x - 6 * s, rock.y - 4 * s, 7 * s, 4 * s, rock.rot, 0, Math.PI * 2);
  ctx.fill();
}

function drawBush(ctx, bush) {
  const s = bush.size;
  ctx.fillStyle = '#2a5c2a';
  ctx.beginPath();
  ctx.arc(bush.x, bush.y, 17 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a7a35';
  ctx.beginPath();
  ctx.arc(bush.x - 5 * s, bush.y - 4 * s, 11 * s, 0, Math.PI * 2);
  ctx.fill();
  if (bush.berries > 0) {
    ctx.fillStyle = COLORS.berry;
    for (let i = 0; i < bush.berries; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      ctx.beginPath();
      ctx.arc(bush.x + Math.cos(a) * 9 * s, bush.y + Math.sin(a) * 7 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCampfire(ctx, fire, now) {
  const flick = Math.sin(now / 90) * 3 + Math.sin(now / 47) * 2;
  ctx.fillStyle = COLORS.rockDark;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(fire.x + Math.cos(a) * 20, fire.y + Math.sin(a) * 14, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!fire.lit) {
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath();
    ctx.arc(fire.x, fire.y, 8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Glow first (under the flame), then the flame itself.
  const glow = ctx.createRadialGradient(fire.x, fire.y, 4, fire.x, fire.y, 90);
  glow.addColorStop(0, 'rgba(255,170,60,0.5)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(fire.x, fire.y, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.fireOuter;
  ctx.beginPath();
  ctx.moveTo(fire.x - 12, fire.y + 6);
  ctx.quadraticCurveTo(fire.x - 8 + flick, fire.y - 22 - flick, fire.x, fire.y - 30 - flick);
  ctx.quadraticCurveTo(fire.x + 8 + flick, fire.y - 22, fire.x + 12, fire.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.fireMid;
  ctx.beginPath();
  ctx.moveTo(fire.x - 7, fire.y + 6);
  ctx.quadraticCurveTo(fire.x - 4, fire.y - 12, fire.x, fire.y - 20 - flick * 0.5);
  ctx.quadraticCurveTo(fire.x + 4, fire.y - 12, fire.x + 7, fire.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.fireCore;
  ctx.beginPath();
  ctx.arc(fire.x, fire.y - 2, 5 + flick * 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Fuel bar, small and quiet.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(fire.x - 18, fire.y + 24, 36, 5);
  ctx.fillStyle = '#ffb02e';
  ctx.fillRect(fire.x - 18, fire.y + 24, 36 * (fire.fuel / FIRE.fuelMax), 5);
}

function drawShelter(ctx, shelter) {
  ctx.fillStyle = '#8a6a45';
  ctx.beginPath();
  ctx.moveTo(shelter.x - 34, shelter.y + 16);
  ctx.lineTo(shelter.x, shelter.y - 30);
  ctx.lineTo(shelter.x + 34, shelter.y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d4630';
  ctx.beginPath();
  ctx.moveTo(shelter.x - 12, shelter.y + 16);
  ctx.lineTo(shelter.x, shelter.y - 8);
  ctx.lineTo(shelter.x + 12, shelter.y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3d2f1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(shelter.x, shelter.y - 30);
  ctx.lineTo(shelter.x, shelter.y + 16);
  ctx.stroke();
}

// --- creatures --------------------------------------------------------------

function drawPlayer(ctx, player, now) {
  const bob = player.moving ? Math.sin(now / 110) * 2 : 0;
  const { x, y } = player;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak body.
  ctx.fillStyle = COLORS.playerCloak;
  ctx.beginPath();
  ctx.arc(x, y + bob, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b85f1d';
  ctx.beginPath();
  ctx.arc(x, y + 6 + bob, 13, 0, Math.PI);
  ctx.fill();
  // Face, looking where the player faces.
  const fx = Math.cos(player.facing) * 5;
  const fy = Math.sin(player.facing) * 5;
  ctx.fillStyle = COLORS.playerSkin;
  ctx.beginPath();
  ctx.arc(x + fx, y - 2 + bob + fy * 0.4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(x + fx - 3, y - 3 + bob, 1.4, 0, Math.PI * 2);
  ctx.arc(x + fx + 3, y - 3 + bob, 1.4, 0, Math.PI * 2);
  ctx.fill();
  // Tool in hand: spear, axe, or bare hands.
  const hx = x + Math.cos(player.facing) * 18;
  const hy = y + Math.sin(player.facing) * 18 + bob;
  if (player.hasSpear) {
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx - Math.cos(player.facing) * 12, hy - Math.sin(player.facing) * 12);
    ctx.lineTo(hx + Math.cos(player.facing) * 16, hy + Math.sin(player.facing) * 16);
    ctx.stroke();
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(player.facing) * 22, hy + Math.sin(player.facing) * 22);
    ctx.lineTo(hx + Math.cos(player.facing) * 14, hy + Math.sin(player.facing) * 14 - 4);
    ctx.lineTo(hx + Math.cos(player.facing) * 14, hy + Math.sin(player.facing) * 14 + 4);
    ctx.closePath();
    ctx.fill();
  } else if (player.hasAxe) {
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + Math.cos(player.facing) * 12, hy + Math.sin(player.facing) * 12);
    ctx.stroke();
    ctx.fillStyle = '#9aa2ab';
    ctx.fillRect(hx + Math.cos(player.facing) * 10 - 4, hy + Math.sin(player.facing) * 10 - 4, 9, 9);
  }
  // Swing arc while chopping or fighting.
  if (player.swing > 0) {
    const a0 = player.facing - 1.1 + (0.32 - player.swing) * 6;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 42, a0, a0 + 1.1);
    ctx.stroke();
  }
}

function drawWolf(ctx, wolf, now) {
  const { x, y } = wolf;
  const run = Math.sin(now / 90) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = wolf.flash > 0 ? '#c9c9d4' : COLORS.wolfFur;
  // Body, head, ears, tail — a silhouette with glowing eyes.
  ctx.beginPath();
  ctx.ellipse(x, y, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 18, y - 3, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 13, y - 10);
  ctx.lineTo(x + 15, y - 18);
  ctx.lineTo(x + 19, y - 10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 2);
  ctx.quadraticCurveTo(x - 30, y - 6 + run, x - 28, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.wolfEye;
  ctx.beginPath();
  ctx.arc(x + 20, y - 5, 2.2, 0, Math.PI * 2);
  ctx.arc(x + 15, y - 5, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

// --- light, weather, danger ---------------------------------------------------

// The night overlay lives on its own canvas: the dark is painted there and
// the light holes are punched out of THAT canvas, so the game drawn on the
// main canvas is never erased — only dimmed around the lights.
const nightCanvas = document.createElement('canvas');

function drawNightOverlay(ctx, world, player, camera, now) {
  const light = daylight(world);
  if (light >= 0.98 && world.weather !== 'fog') return;
  const { w, h } = camera;
  const darkness = 1 - light;
  if (nightCanvas.width !== w || nightCanvas.height !== h) {
    nightCanvas.width = w;
    nightCanvas.height = h;
  }
  const nctx = nightCanvas.getContext('2d');
  nctx.clearRect(0, 0, w, h);
  nctx.globalCompositeOperation = 'source-over';
  nctx.fillStyle = `rgba(8,12,40,${(darkness * 0.82).toFixed(3)})`;
  nctx.fillRect(0, 0, w, h);
  // Cut holes of warm light around the player and every lit fire.
  nctx.globalCompositeOperation = 'destination-out';
  const px = player.x - camera.x;
  const py = player.y - camera.y;
  const pr = 190 + Math.sin(now / 500) * 8;
  const pg = nctx.createRadialGradient(px, py, 20, px, py, pr);
  pg.addColorStop(0, 'rgba(0,0,0,1)');
  pg.addColorStop(1, 'rgba(0,0,0,0)');
  nctx.fillStyle = pg;
  nctx.beginPath();
  nctx.arc(px, py, pr, 0, Math.PI * 2);
  nctx.fill();
  for (const fire of player.campfires) {
    if (!fire.lit) continue;
    const fx = fire.x - camera.x;
    const fy = fire.y - camera.y;
    const fr = FIRE.lightRadius * (0.9 + Math.sin(now / 300) * 0.06);
    const fg = nctx.createRadialGradient(fx, fy, 10, fx, fy, fr);
    fg.addColorStop(0, 'rgba(0,0,0,0.95)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    nctx.fillStyle = fg;
    nctx.beginPath();
    nctx.arc(fx, fy, fr, 0, Math.PI * 2);
    nctx.fill();
  }
  ctx.drawImage(nightCanvas, 0, 0);
  // A thin warm tint over the lit ground, so firelight feels warm.
  if (player.campfires.some((f) => f.lit)) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const fire of player.campfires) {
      if (!fire.lit) continue;
      const fx = fire.x - camera.x;
      const fy = fire.y - camera.y;
      const fg = ctx.createRadialGradient(fx, fy, 4, fx, fy, 150);
      fg.addColorStop(0, 'rgba(255,150,50,0.14)');
      fg.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, 150, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawWeather(ctx, world, camera, now) {
  const { w, h } = camera;
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,200,230,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const seed = i * 137.5;
      const rx = ((seed + now / 16) % (w + 40)) - 20;
      const ry = ((seed * 1.7 + now / 9) % (h + 40)) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 14);
    }
    ctx.stroke();
  } else if (world.weather === 'fog') {
    ctx.fillStyle = 'rgba(200,205,215,0.16)';
    for (let i = 0; i < 5; i++) {
      const fx = ((i * 317 + now / 60) % (w + 400)) - 200;
      const fy = (i * 173) % h;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 260, 70, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Red arrows at the screen edge point at wolves the camera cannot see.
function drawThreatArrows(ctx, pack, player, camera) {
  const { w, h } = camera;
  ctx.save();
  ctx.fillStyle = '#ff5a3c';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  for (const wolf of pack) {
    const sx = wolf.x - camera.x;
    const sy = wolf.y - camera.y;
    if (sx > -20 && sx < w + 20 && sy > -20 && sy < h + 20) continue;
    const cx = Math.max(30, Math.min(w - 30, sx));
    const cy = Math.max(30, Math.min(h - 30, sy));
    const ang = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillText('!', cx, cy - 16);
  }
  ctx.restore();
}

// --- HUD ----------------------------------------------------------------------

function meter(ctx, x, y, w, label, value, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 20);
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, value / METERS.max), 16);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${Math.round(value)}`, x + 5, y + 12);
}

function drawHud(ctx, game, camera) {
  const { w, h } = camera;
  const { player, world } = game;
  ctx.save();
  // Top-left: the three meters.
  meter(ctx, 16, 16, 190, '♥ Health', player.health, '#d94f3d');
  meter(ctx, 16, 40, 190, '🍖 Hunger', player.hunger, '#e8963c');
  meter(ctx, 16, 64, 190, '💧 Thirst', player.thirst, '#3d8fd9');
  if (game.coldWarning) {
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('❄ Cold! Get to your fire or shelter.', 16, 104);
  }
  // Top-centre: day, clock, weather.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const centre = `Day ${world.day}  ·  ${clockLabel(world)}  ·  ${isNight(world) ? '🌙 Night' : '☀️ Day'}  ·  ${world.weather}`;
  const cw = ctx.measureText(centre).width + 24;
  ctx.fillRect(w / 2 - cw / 2, 12, cw, 26);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(centre, w / 2, 30);
  // Bottom: inventory and crafting.
  const inv = [
    `🪵 ${player.wood}`,
    `🪨 ${player.stone}`,
    `🫐 ${player.berries}`,
    `🍖 ${player.rawMeat}`,
    `🍗 ${player.cookedMeat}`,
  ];
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  const invText = inv.join('   ');
  const iw = ctx.measureText(invText).width + 24;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(16, h - 84, iw, 30);
  ctx.fillStyle = '#fff';
  ctx.fillText(invText, 28, h - 63);
  const tools = [
    player.hasAxe ? '🪓 Axe' : '🪓 —',
    player.hasSpear ? '🔱 Spear' : '🔱 —',
    player.shelter ? '⛺ Shelter' : '⛺ —',
  ].join('   ');
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(16, h - 48, ctx.measureText(tools).width + 24, 30);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(tools, 28, h - 27);
  // Bottom-right: the keys.
  ctx.textAlign = 'right';
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const help = [
    'WASD move · E gather / chop / cook',
    '1 fire · 2 axe · 3 spear · 4 shelter',
    '5 eat berry · Q drink · Z sleep · P pause',
  ];
  const hw = Math.max(...help.map((line) => ctx.measureText(line).width)) + 20;
  ctx.fillRect(w - hw - 12, h - 84, hw, 66);
  ctx.fillStyle = '#fff';
  help.forEach((line, i) => ctx.fillText(line, w - 22, h - 62 + i * 18));
  // Toasts: the newest message, fading — except in a staged screenshot,
  // where the toast is part of the picture and never fades.
  if (game.toast && game.toastAt > 0) {
    const age = game.frozen ? 0 : (performance.now() - game.toastAt) / 1000;
    if (age < 3.2) {
      ctx.globalAlpha = Math.min(1, 3.2 - age);
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px sans-serif';
      const tw = ctx.measureText(game.toast).width + 28;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(w / 2 - tw / 2, 52, tw, 30);
      ctx.fillStyle = '#fff';
      ctx.fillText(game.toast, w / 2, 73);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

// --- screens --------------------------------------------------------------------

function panel(ctx, w, h, title, lines, foot) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,28,0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(title, w / 2, h / 2 - 110);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, w / 2, h / 2 - 58 + i * 30));
  if (foot) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(foot, w / 2, h / 2 - 58 + lines.length * 30 + 18);
  }
  ctx.restore();
}

function drawTitle(ctx, game, camera) {
  const { w, h } = camera;
  panel(ctx, w, h, '🔥 EMBER ISLE', [
    'A castaway. An island. One fire against the night.',
    '',
    'Gather wood, stone and berries. Craft a campfire, an axe,',
    'a spear and a shelter. Eat, drink, stay warm —',
    'and survive as many days as you can. Wolves hunt at night.',
    '',
    'WASD / arrows to move · E to gather, chop and cook',
    '1 fire · 2 axe · 3 spear · 4 shelter · 5 eat · Q drink · Z sleep',
  ], 'Press Enter or click to begin');
}

function drawGameOver(ctx, game, camera) {
  const { w, h } = camera;
  const { player } = game;
  panel(ctx, w, h, 'THE ISLE KEEPS YOU', [
    `You survived ${player.daysSurvived} ${player.daysSurvived === 1 ? 'day' : 'days'} on Ember Isle.`,
    '',
    `Wood ${player.wood} · Stone ${player.stone} · Berries ${player.berries}`,
    `Campfires built: ${player.campfires.length} · Wolves driven off: ${game.wolvesSlain}`,
    '',
    'The fire goes out. The island forgets your name —',
    'until the next castaway washes ashore.',
  ], 'Press R to try again');
}

function drawPaused(ctx, camera) {
  const { w, h } = camera;
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,28,0.6)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('Paused', w / 2, h / 2 - 10);
  ctx.font = '18px sans-serif';
  ctx.fillText('P to resume · M to mute · R to restart', w / 2, h / 2 + 28);
  ctx.restore();
}

// --- the frame ------------------------------------------------------------------

export function render(ctx, game, camera, now) {
  const { world, player, wolves } = game;
  const { w, h } = camera;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0a1230';
  ctx.fillRect(0, 0, w, h);
  ctx.translate(-Math.round(camera.x), -Math.round(camera.y));
  drawTerrain(ctx, world, camera);
  // Draw order: shelter, fires, rocks, bushes, trees, wolves, player.
  if (player.shelter) drawShelter(ctx, player.shelter);
  for (const fire of player.campfires) drawCampfire(ctx, fire, now);
  for (const rock of world.rocks) drawRock(ctx, rock);
  for (const bush of world.bushes) drawBush(ctx, bush);
  for (const tree of world.trees) drawTree(ctx, tree, now);
  for (const wolf of wolves) drawWolf(ctx, wolf, now);
  if (game.state === 'playing' || game.state === 'paused' || game.state === 'over') {
    drawPlayer(ctx, player, now);
  }
  ctx.restore();
  drawNightOverlay(ctx, world, player, camera, now);
  drawWeather(ctx, world, camera, now);
  if (game.state === 'playing') {
    drawThreatArrows(ctx, wolves, player, camera);
    drawHud(ctx, game, camera);
  }
  if (game.state === 'title') drawTitle(ctx, game, camera);
  if (game.state === 'over') drawGameOver(ctx, game, camera);
  if (game.state === 'paused') drawPaused(ctx, camera);
}
