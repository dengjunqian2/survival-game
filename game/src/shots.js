// Staged scenes for the screenshots: each one builds a real, playable game
// state — same world, same rules, just a chosen moment. ?shot=dawn|gather|
// dusk|night with &seed= for the world. The cover is the first by name.
import { CFG } from './config.js';
import { Wolf } from './entities.js';

function placeWolves(game, spots) {
  game.wolves = spots.map(([x, y]) => {
    const w = new Wolf(x, y);
    w.state = 'chase';
    return w;
  });
}

function stock(game, inv) {
  Object.assign(game.player.inv, inv);
}

export function applyShot(game, name, seed) {
  const p = game.player;
  const cx = CFG.world.w / 2;
  const cy = CFG.world.h / 2;
  if (name === 'dawn') {
    // Day 1 dawn: Asha gathering berries at the pond's edge, full bars.
    // Fraction 0.04 is inside the dawn phase, so the shot reads as dawn:
    // purple light, low sun, the label says Dawn.
    game.setDayTime(1, 0.04);
    p.x = cx - 320;
    p.y = cy - 180;
    p.hp = 100;
    p.hunger = 92;
    stock(game, { wood: 4, stone: 2, berry: 3, fiber: 2 });
    // Compose the cover: a tree and a berry bush right beside her.
    const nearTree = game.world.trees.reduce((a, b) =>
      Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b);
    nearTree.x = p.x + 130;
    nearTree.y = p.y - 70;
    const nearBush = game.world.bushes.reduce((a, b) =>
      Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b);
    nearBush.x = p.x - 120;
    nearBush.y = p.y + 90;
    // A mushroom in the near foreground, so the cover has depth in front of her.
    const nearMushroom = game.world.mushrooms.reduce((a, b) =>
      Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b);
    nearMushroom.x = p.x + 78;
    nearMushroom.y = p.y + 118;
    game.objective = 'Gather wood and stone before dusk';
  } else if (name === 'gather') {
    // Midday: chopping a tree with a stocked pack, a wolf watching far off.
    game.setDayTime(1, 0.32);
    const tree = game.world.trees.find((t) => Math.hypot(t.x - (cx + 140), t.y - (cy + 60)) < 400);
    if (tree) {
      p.x = tree.x - 44;
      p.y = tree.y + 30;
      p.dir = { x: 0.8, y: -0.6 };
      p.gatherTarget = tree;
      p.gatherT = 0.3;
    } else {
      p.x = cx + 140;
      p.y = cy + 60;
    }
    p.hp = 96;
    p.hunger = 78;
    stock(game, { wood: 12, stone: 8, berry: 6, mushroom: 2, fiber: 5 });
    // Relative to the player, not the world centre: the shot's tree can sit
    // anywhere in a 400 px radius, and a world-anchored wolf lands off-frame.
    placeWolves(game, [[p.x + 300, p.y - 220]]);
    game.objective = 'Chop wood — a campfire takes 5 wood + 3 stone';
  } else if (name === 'dusk') {
    // Dusk: campfire lit, two wolves circling its light, torch in hand.
    game.setDayTime(1, 0.6);
    p.x = cx + 30;
    p.y = cy + 40;
    p.hp = 88;
    p.hunger = 64;
    p.hasTorch = true;
    stock(game, { wood: 9, stone: 4, berry: 4, mushroom: 1, fiber: 3, meat: 1 });
    game.structures.fires.push({ x: cx - 60, y: cy + 90, r: 230, age: 0 });
    game.structures.walls.push({ x: cx + 150, y: cy + 120, r: 22, hp: 40, maxHp: 40 });
    placeWolves(game, [
      [cx + 190, cy - 130],
      [cx - 260, cy + 190],
      [cx - 420, cy - 260],
    ]);
    game.objective = 'Night is coming — stay in the firelight';
  } else if (name === 'night') {
    // Night: dark vale, fire glow, a wolf lunging, spear ready.
    game.setDayTime(2, 0.78);
    p.x = cx - 20;
    p.y = cy + 30;
    p.hp = 71;
    p.hunger = 52;
    p.hasTorch = true;
    p.hasSpear = true;
    p.swingT = 0.2;
    p.swingAng = -0.6;
    stock(game, { wood: 6, stone: 5, berry: 2, mushroom: 3, fiber: 2, meat: 2 });
    game.structures.fires.push({ x: cx - 90, y: cy + 110, r: 230, age: 0 });
    game.structures.walls.push({ x: cx + 170, y: cy + 140, r: 22, hp: 28, maxHp: 40 });
    placeWolves(game, [
      [cx + 90, cy - 40],
      [cx - 300, cy - 90],
      [cx + 320, cy + 210],
    ]);
    // Day 2: the wolf nearest the player is the pack's alpha.
    const alpha = game.wolves[0];
    alpha.alpha = true;
    alpha.hp = alpha.maxHp = CFG.wolf.alphaHp;
    alpha.r = CFG.wolf.radius + 3;
    alpha.bite = CFG.wolf.alphaBite;
    alpha.meatDrop = CFG.wolf.alphaMeat;
    game.objective = 'Survive the night — dawn is coming';
  } else {
    return false;
  }
  game.state = 'play';
  game.camera.x = Math.max(0, Math.min(CFG.world.w - CFG.view.w, p.x - CFG.view.w / 2));
  game.camera.y = Math.max(0, Math.min(CFG.world.h - CFG.view.h, p.y - CFG.view.h / 2));
  game.pushToast('Emberfall Vale — a survival game', true);
  return true;
}
