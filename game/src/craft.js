// Gathering and crafting: turning the vale's wood, stone and berries into
// fire, light, walls and a spear — the loop that answers the night.
import { CFG } from './config.js';
import { nearestNode } from './world.js';

export const RESOURCE_NAMES = {
  wood: 'Wood',
  stone: 'Stone',
  berry: 'Berry',
  mushroom: 'Mushroom',
  fiber: 'Fiber',
  meat: 'Meat',
};

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] ?? 0) >= v);
}

export function payCost(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

// Where a built thing lands: just in front of the player.
export function buildSpot(player) {
  const d = 48;
  return { x: player.x + player.dir.x * d, y: player.y + player.dir.y * d };
}

// Try to build the recipe with this key. Returns a result the game turns
// into feedback (a toast, a sound, a particle burst).
export function tryCraft(game, key) {
  const recipe = CFG.recipes.find((r) => r.key === key);
  if (!recipe) return null;
  const p = game.player;
  if (!canAfford(p.inv, recipe.cost)) {
    return { ok: false, text: `Need ${costText(recipe.cost)}` };
  }
  if (recipe.id === 'spear' && p.hasSpear) return { ok: false, text: 'You already carry a spear' };
  if (recipe.id === 'torch' && p.hasTorch) return { ok: false, text: 'You already carry a torch' };
  payCost(p.inv, recipe.cost);
  const at = buildSpot(p);
  if (recipe.id === 'campfire') {
    game.structures.fires.push({ x: at.x, y: at.y, r: 230, age: 0 });
    game.burst(at.x, at.y, '#ffb347', 14);
    game.score += CFG.score.craft;
    game.crafted++;
    return { ok: true, text: 'Campfire built — its light holds the wolves back' };
  }
  if (recipe.id === 'torch') {
    p.hasTorch = true;
    game.score += CFG.score.craft;
    game.crafted++;
    return { ok: true, text: 'Torch lit — the dark pulls back a little' };
  }
  if (recipe.id === 'spikes') {
    game.structures.walls.push({ x: at.x, y: at.y, r: 22, hp: 40, maxHp: 40 });
    game.score += CFG.score.craft;
    game.crafted++;
    return { ok: true, text: 'Spike wall raised' };
  }
  // spear
  p.hasSpear = true;
  game.score += CFG.score.craft;
  game.crafted++;
  return { ok: true, text: 'Spear crafted — Space or click hits much harder now' };
}

export function costText(cost) {
  return Object.entries(cost)
    .map(([k, v]) => `${v} ${RESOURCE_NAMES[k]}`)
    .join(' + ');
}

// One gather tick: the player works the nearest node in range. Returns an
// event the game turns into feedback, or null while the channel runs.
export function gatherTick(game, dt) {
  const p = game.player;
  const node = nearestNode(game.world, p.x, p.y, CFG.player.gatherRange);
  if (!node) {
    p.gatherTarget = null;
    p.gatherT = 0;
    return null;
  }
  if (p.gatherTarget !== node) {
    p.gatherTarget = node;
    p.gatherT = 0;
  }
  p.gatherT += dt;
  if (p.gatherT < CFG.player.gatherTime) return null;
  p.gatherT = 0;
  node.hp -= 1;
  game.sounds.chop();
  game.burst(node.x, node.y - 6, node.kind === 'tree' ? '#8a5a2b' : '#9aa0a6', 6);
  if (node.hp > 0) return { hit: true, node };
  // Node spent: pay out its yield.
  p.inv[node.resource] = (p.inv[node.resource] ?? 0) + node.yield;
  game.gathered += node.yield;
  game.score += CFG.score.gather * node.yield;
  if (node.kind === 'tree') {
    game.world.stumps.push({ x: node.x, y: node.y, r: node.r });
    game.burst(node.x, node.y, '#7ec850', 16);
    game.floatText(node.x, node.y - 24, `+${node.yield} Wood`, '#ffd27d');
  } else {
    game.floatText(node.x, node.y - 24, `+${node.yield} ${RESOURCE_NAMES[node.resource]}`, '#ffd27d');
  }
  game.sounds.pickup();
  if (node.kind === 'bush' || node.kind === 'mushroom' || node.kind === 'grass') {
    node.regrow = 60; // it grows back after a minute
    node.hp = node.maxHp;
  }
  p.gatherTarget = null;
  return { done: true, node };
}
