// The vale itself: seeded scatter of trees, rocks, berry bushes, mushrooms,
// grass and flowers around a pond, plus the queries the player uses to work it.
import { CFG } from './config.js';
import { RNG } from './random.js';

// Keep the spawn clearing empty so day one never starts inside a tree.
const SPAWN_CLEAR = 260;

export function generateWorld(seed) {
  const rng = new RNG(seed);
  const { w, h } = CFG.world;
  const cx = w / 2;
  const cy = h / 2;

  const farFromSpawn = (x, y) => Math.hypot(x - cx, y - cy) > SPAWN_CLEAR;
  const scatter = (n, minR, maxR, keep) => {
    const out = [];
    let guard = 0;
    while (out.length < n && guard++ < n * 40) {
      const x = rng.range(70, w - 70);
      const y = rng.range(70, h - 70);
      if (!farFromSpawn(x, y)) continue;
      if (keep && !keep(x, y)) continue;
      out.push({ x, y, r: rng.range(minR, maxR), seed: rng.range(0, 1000) });
    }
    return out;
  };

  const pond = { x: w * 0.24, y: h * 0.3, rx: 210, ry: 130 };
  const inPond = (x, y) => {
    const dx = (x - pond.x) / pond.rx;
    const dy = (y - pond.y) / pond.ry;
    return dx * dx + dy * dy < 1.15;
  };

  const trees = scatter(CFG.scatter.trees, 15, 21, (x, y) => !inPond(x, y)).map((t) => ({
    ...t, kind: 'tree', hp: CFG.player.gatherHits, maxHp: CFG.player.gatherHits, yield: 3, resource: 'wood', regrow: 0,
    pine: rng.range(0, 1) < 0.35, // about a third of the trees are pines
  }));
  const rocks = scatter(CFG.scatter.rocks, 12, 18, (x, y) => !inPond(x, y)).map((t) => ({
    ...t, kind: 'rock', hp: CFG.player.gatherHits, maxHp: CFG.player.gatherHits, yield: 3, resource: 'stone', regrow: 0,
  }));
  const bushes = scatter(CFG.scatter.bushes, 12, 16, (x, y) => !inPond(x, y)).map((t) => ({
    ...t, kind: 'bush', hp: 1, maxHp: 1, yield: 2, resource: 'berry', regrow: 0,
  }));
  const mushrooms = scatter(CFG.scatter.mushrooms, 7, 10, (x, y) => !inPond(x, y)).map((t) => ({
    ...t, kind: 'mushroom', hp: 1, maxHp: 1, yield: 1, resource: 'mushroom', regrow: 0,
  }));
  const grass = scatter(CFG.scatter.grass, 9, 13, (x, y) => !inPond(x, y)).map((t) => ({
    ...t, kind: 'grass', hp: 1, maxHp: 1, yield: 1, resource: 'fiber', regrow: 0,
  }));
  const flowers = scatter(CFG.scatter.flowers, 5, 8, (x, y) => !inPond(x, y));
  const clouds = [];
  for (let i = 0; i < CFG.scatter.clouds; i++) {
    clouds.push({ x: rng.range(0, w), y: rng.range(0, h * 0.5), s: rng.range(0.7, 1.5), v: rng.range(6, 14) });
  }

  return {
    w, h, seed, pond, trees, rocks, bushes, mushrooms, grass, flowers, clouds,
    stumps: [],
    // Flat list of everything the player can work, in gather priority order.
    get nodes() {
      return [...this.trees, ...this.rocks, ...this.bushes, ...this.mushrooms, ...this.grass];
    },
  };
}

// Nearest workable node to (x, y) inside maxDist, or null.
export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const n of world.nodes) {
    if (n.hp <= 0) continue;
    if (n.regrow > 0) continue;
    const d = Math.hypot(n.x - x, n.y - y) - n.r;
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

// Push a circle out of solid trunks and boulders (and the world edge).
export function collideWorld(world, body) {
  const { w, h } = world;
  body.x = Math.max(body.r + 8, Math.min(w - body.r - 8, body.x));
  body.y = Math.max(body.r + 8, Math.min(h - body.r - 8, body.y));
  for (const t of world.trees) {
    pushOut(body, t.x, t.y, t.r * 0.55);
  }
  for (const r of world.rocks) {
    pushOut(body, r.x, r.y, r.r * 0.8);
  }
}

function pushOut(body, ox, oy, or) {
  const dx = body.x - ox;
  const dy = body.y - oy;
  const d = Math.hypot(dx, dy);
  const min = or + body.r;
  if (d > 0.01 && d < min) {
    body.x = ox + (dx / d) * min;
    body.y = oy + (dy / d) * min;
  }
}

// A point is inside the pond (shallow water: walkable, but slow and cold).
export function inPond(world, x, y) {
  const dx = (x - world.pond.x) / world.pond.rx;
  const dy = (y - world.pond.y) / world.pond.ry;
  return dx * dx + dy * dy < 1;
}
