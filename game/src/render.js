// Everything the eye sees: the vale, its creatures, the day-night light and
// the HUD — all drawn on one canvas, in the same flat, warm art style.
import { CFG } from './config.js';
import { RESOURCE_NAMES, costText } from './craft.js';

// ---------------------------------------------------------------- palette
const PAL = {
  grassA: '#5d8a46',
  grassB: '#527e3e',
  grassC: '#6b9a4e',
  dirt: '#8a6b46',
  pond: '#4f8fb8',
  pondDeep: '#3a6f94',
  trunk: '#6b4a2a',
  leaf: '#3e7a34',
  leafLight: '#57a047',
  leafDark: '#2f6129',
  rock: '#8d9299',
  rockDark: '#6e737a',
  berry: '#d84a5a',
  mushroom: '#d84a3a',
  mushroomDot: '#fff3e0',
  flower: '#e8a2c0',
  fire: '#ff9a2a',
  fireCore: '#ffd94d',
  hudPanel: 'rgba(24, 20, 14, 0.72)',
  hudEdge: 'rgba(255, 214, 130, 0.55)',
  parchment: '#f2e3c0',
  ink: '#2a2118',
};

// Ground is pre-rendered once per world into an offscreen canvas.
let groundCache = null;
let groundSeed = -1;

function groundCanvas(world) {
  if (groundCache && groundSeed === world.seed) return groundCache;
  const c = document.createElement('canvas');
  c.width = world.w;
  c.height = world.h;
  const g = c.getContext('2d');
  g.fillStyle = PAL.grassA;
  g.fillRect(0, 0, world.w, world.h);
  // Soft mottling: hundreds of translucent blobs in two greens.
  let s = world.seed;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 900; i++) {
    const x = rnd() * world.w;
    const y = rnd() * world.h;
    const r = 14 + rnd() * 46;
    g.fillStyle = rnd() < 0.5 ? 'rgba(82,126,62,0.35)' : 'rgba(107,154,78,0.30)';
    g.beginPath();
    g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // Fine speckle so the grass is not one flat wash.
  for (let i = 0; i < 700; i++) {
    const x = rnd() * world.w;
    const y = rnd() * world.h;
    g.fillStyle = rnd() < 0.6 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.04)';
    g.beginPath();
    g.arc(x, y, 1 + rnd() * 2.5, 0, Math.PI * 2);
    g.fill();
  }
  // Soft shade discs under trunks and boulders, so nothing floats.
  for (const t of world.trees) {
    g.fillStyle = 'rgba(0,0,0,0.13)';
    g.beginPath();
    g.ellipse(t.x, t.y + 5, t.r * 1.15, t.r * 0.5, 0, 0, Math.PI * 2);
    g.fill();
  }
  for (const r of world.rocks) {
    g.fillStyle = 'rgba(0,0,0,0.10)';
    g.beginPath();
    g.ellipse(r.x, r.y + 3, r.r, r.r * 0.5, 0, 0, Math.PI * 2);
    g.fill();
  }
  // Worn dirt around the spawn clearing.
  g.fillStyle = 'rgba(138,107,70,0.2)';
  g.beginPath();
  g.ellipse(world.w / 2, world.h / 2, 150, 105, 0, 0, Math.PI * 2);
  g.fill();
  // Pond.
  const p = world.pond;
  g.fillStyle = PAL.pondDeep;
  g.beginPath();
  g.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PAL.pond;
  g.beginPath();
  g.ellipse(p.x, p.y, p.rx - 14, p.ry - 10, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(p.x - 20, p.y - 8, p.rx * 0.55, p.ry * 0.4, -0.2, 0.3, 2.2);
  g.stroke();
  // Lily pads on the water, reeds at the edge.
  for (let i = 0; i < 5; i++) {
    const a = rnd() * Math.PI * 2;
    const lx = p.x + Math.cos(a) * p.rx * 0.55;
    const ly = p.y + Math.sin(a) * p.ry * 0.55;
    g.fillStyle = '#3e7a34';
    g.beginPath();
    g.ellipse(lx, ly, 12 + rnd() * 6, 8 + rnd() * 4, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = '#2f6129';
  g.lineWidth = 2.5;
  for (let i = 0; i < 9; i++) {
    const a = -0.4 + rnd() * 0.8 + Math.PI; // reeds along the near edge
    const rx = p.x + Math.cos(a) * (p.rx - 6);
    const ry = p.y + Math.sin(a) * (p.ry - 6) + 4;
    for (let j = -1; j <= 1; j++) {
      g.beginPath();
      g.moveTo(rx + j * 4, ry);
      g.quadraticCurveTo(rx + j * 5, ry - 10, rx + j * 7, ry - 15 - rnd() * 5);
      g.stroke();
    }
  }
  groundCache = c;
  groundSeed = world.seed;
  return c;
}

// ---------------------------------------------------------------- helpers
function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x, y, Math.max(h, w * frac), h, h / 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- world
function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 0.9 + t.seed) * 1.5;
  ctx.fillStyle = PAL.trunk;
  ctx.fillRect(t.x - 3, t.y - 4, 6, 12);
  if (t.pine) {
    // Pines: stacked triangles, darker green — a second silhouette in the vale.
    const tiers = [
      { y: -30, w: 13 },
      { y: -20, w: 17 },
      { y: -10, w: 21 },
    ];
    const shades = [PAL.leafDark, '#356e2c', PAL.leaf];
    tiers.forEach((tier, i) => {
      ctx.fillStyle = shades[i];
      ctx.beginPath();
      ctx.moveTo(t.x + sway * 0.4, t.y + tier.y - 8);
      ctx.lineTo(t.x - tier.w + sway, t.y + tier.y + 8);
      ctx.lineTo(t.x + tier.w + sway, t.y + tier.y + 8);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    circle(ctx, t.x + sway, t.y - 16, t.r, PAL.leafDark);
    circle(ctx, t.x - 6 + sway, t.y - 10, t.r * 0.75, PAL.leaf);
    circle(ctx, t.x + 6 + sway, t.y - 10, t.r * 0.7, PAL.leaf);
    circle(ctx, t.x + sway * 0.5, t.y - 22, t.r * 0.6, PAL.leafLight);
  }
  // Hit flash while being chopped.
  if (t.hp < t.maxHp) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 14, t.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRock(ctx, r) {
  ctx.fillStyle = PAL.rockDark;
  ctx.beginPath();
  ctx.ellipse(r.x, r.y, r.r, r.r * 0.8, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.rock;
  ctx.beginPath();
  ctx.ellipse(r.x - 2, r.y - 3, r.r * 0.8, r.r * 0.6, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(r.x - 5, r.y - 6, r.r * 0.35, r.r * 0.22, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBush(ctx, b, time) {
  circle(ctx, b.x, b.y - 4, b.r, PAL.leafDark);
  circle(ctx, b.x - 5, b.y - 2, b.r * 0.7, PAL.leaf);
  circle(ctx, b.x + 5, b.y - 2, b.r * 0.65, PAL.leafLight);
  if (b.regrow <= 0) {
    for (let i = 0; i < 4; i++) {
      const a = b.seed + i * 1.7 + Math.sin(time * 0.5 + i) * 0.05;
      circle(ctx, b.x + Math.cos(a) * b.r * 0.55, b.y - 4 + Math.sin(a) * b.r * 0.45, 3.2, PAL.berry);
    }
  }
}

function drawMushroom(ctx, m) {
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(m.x - 2, m.y - 2, 4, 7);
  ctx.fillStyle = PAL.mushroom;
  ctx.beginPath();
  ctx.arc(m.x, m.y - 2, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = PAL.mushroomDot;
  circle(ctx, m.x - 3, m.y - 5, 1.4, PAL.mushroomDot);
  circle(ctx, m.x + 2, m.y - 7, 1.4, PAL.mushroomDot);
}

function drawGrassTuft(ctx, g, time) {
  const sway = Math.sin(time * 1.4 + g.seed) * 2;
  ctx.strokeStyle = '#4c7a38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) {
    ctx.moveTo(g.x + i * 4, g.y + 4);
    ctx.quadraticCurveTo(g.x + i * 4 + sway, g.y - 4, g.x + i * 5 + sway * 1.6, g.y - 9);
  }
  ctx.stroke();
}

function drawFlower(ctx, f, time) {
  const sway = Math.sin(time + f.seed) * 1.5;
  ctx.strokeStyle = '#3e7a34';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y + 4);
  ctx.lineTo(f.x + sway, f.y - 4);
  ctx.stroke();
  circle(ctx, f.x + sway, f.y - 6, 4, PAL.flower);
  circle(ctx, f.x + sway, f.y - 6, 1.6, '#ffd94d');
}

function drawStump(ctx, s) {
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.ellipse(s.x, s.y, s.r * 0.55, s.r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a06a';
  ctx.beginPath();
  ctx.ellipse(s.x, s.y - 1, s.r * 0.42, s.r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------- creatures
function drawPlayer(ctx, p, time) {
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(time * 2) * 0.8;
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const blink = p.hurtT > 0 && Math.floor(time * 16) % 2 === 0;
  // Cloak.
  ctx.fillStyle = blink ? '#e8e0d0' : '#7a4a8a';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 16 + bob * 0.4);
  ctx.quadraticCurveTo(p.x - 13, p.y + 4, p.x - 10, p.y + 12);
  ctx.lineTo(p.x + 10, p.y + 12);
  ctx.quadraticCurveTo(p.x + 13, p.y + 4, p.x, p.y - 16 + bob * 0.4);
  ctx.fill();
  // Hood + face.
  circle(ctx, p.x, p.y - 12 + bob * 0.4, 8, blink ? '#e8e0d0' : '#8a5aa0');
  circle(ctx, p.x + p.dir.x * 3, p.y - 11 + bob * 0.4, 5, '#f2c9a0');
  // Eyes look where she faces.
  ctx.fillStyle = '#2a2118';
  circle(ctx, p.x + p.dir.x * 5 - 1.6, p.y - 12 + bob * 0.4, 1.1, '#2a2118');
  circle(ctx, p.x + p.dir.x * 5 + 1.6, p.y - 12 + bob * 0.4, 1.1, '#2a2118');
  // Torch in hand.
  if (p.hasTorch) {
    const hx = p.x + p.dir.x * 12;
    const hy = p.y + 2 + bob * 0.4;
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + p.dir.x * 6, p.y + 4);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    flame(ctx, hx, hy - 6, 7 + Math.sin(time * 11) * 1.5, time);
  }
  // Swing arc.
  if (p.swingT > 0) {
    const prog = 1 - p.swingT / 0.28;
    const a0 = p.swingAng - 0.9 + prog * 1.8;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 40, a0 - 0.5, a0 + 0.5);
    ctx.stroke();
    if (p.hasSpear) {
      const sx = p.x + Math.cos(p.swingAng) * 44;
      const sy = p.y + Math.sin(p.swingAng) * 44;
      ctx.strokeStyle = '#8a6b46';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(p.swingAng) * 12, p.y + Math.sin(p.swingAng) * 12);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(p.swingAng) * 10, sy + Math.sin(p.swingAng) * 10);
      ctx.lineTo(sx + Math.cos(p.swingAng + 2.4) * 6, sy + Math.sin(p.swingAng + 2.4) * 6);
      ctx.lineTo(sx + Math.cos(p.swingAng - 2.4) * 6, sy + Math.sin(p.swingAng - 2.4) * 6);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function flame(ctx, x, y, r, time) {
  const f = 1 + Math.sin(time * 13 + x) * 0.15;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
  g.addColorStop(0, 'rgba(255, 217, 77, 0.85)');
  g.addColorStop(0.35, 'rgba(255, 154, 42, 0.5)');
  g.addColorStop(1, 'rgba(255, 120, 20, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.fire;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.7, r * f, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.fireCore;
  ctx.beginPath();
  ctx.ellipse(x, y + 1, r * 0.38, r * 0.6 * f, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawWolf(ctx, w, time) {
  // The alpha is drawn a fifth larger, with darker fur and a pale chest.
  if (w.alpha) {
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.scale(1.2, 1.2);
    ctx.translate(-w.x, -w.y);
  }
  const fur = w.alpha ? '#5e5a66' : '#7d7a84';
  const furHead = w.alpha ? '#6e6a78' : '#8a8794';
  const furDark = w.alpha ? '#4a4652' : '#6e6a72';
  const bob = Math.sin(w.walkPhase) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(w.x, w.y + 10, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const fx = w.dir.x >= 0 ? 1 : -1;
  // Tail.
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w.x - fx * 12, w.y - 2);
  ctx.quadraticCurveTo(w.x - fx * 20, w.y - 6 + bob, w.x - fx * 18, w.y - 12 + bob);
  ctx.stroke();
  // Body, with a dark outline so the wolf reads against the grass.
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(w.x, w.y, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,28,36,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (w.alpha) {
    ctx.fillStyle = '#c9c2b4';
    ctx.beginPath();
    ctx.ellipse(w.x + fx * 5, w.y + 5, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head.
  circle(ctx, w.x + fx * 13, w.y - 4 + bob * 0.5, 8, furHead);
  ctx.strokeStyle = 'rgba(30,28,36,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(w.x + fx * 13, w.y - 4 + bob * 0.5, 8, 0, Math.PI * 2);
  ctx.stroke();
  // Ears.
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.moveTo(w.x + fx * 9, w.y - 10);
  ctx.lineTo(w.x + fx * 7, w.y - 17);
  ctx.lineTo(w.x + fx * 13, w.y - 11);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w.x + fx * 15, w.y - 10);
  ctx.lineTo(w.x + fx * 15, w.y - 17);
  ctx.lineTo(w.x + fx * 19, w.y - 10);
  ctx.closePath();
  ctx.fill();
  // Snout + eye — the eye is the thing you spot first in the dark.
  ctx.fillStyle = '#5e5a66';
  ctx.beginPath();
  ctx.ellipse(w.x + fx * 20, w.y - 2 + bob * 0.5, 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff6a45';
  circle(ctx, w.x + fx * 14, w.y - 6 + bob * 0.5, 2.2, '#ff6a45');
  ctx.fillStyle = 'rgba(255,220,180,0.9)';
  circle(ctx, w.x + fx * 14.7, w.y - 6.7 + bob * 0.5, 0.8, 'rgba(255,220,180,0.9)');
  // Legs.
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 2) {
    ctx.beginPath();
    ctx.moveTo(w.x + i * 8, w.y + 6);
    ctx.lineTo(w.x + i * 8 + Math.sin(w.walkPhase + i) * 4, w.y + 12);
    ctx.stroke();
  }
  // Hurt bar.
  if (w.hp < w.maxHp) {
    bar(ctx, w.x - 16, w.y - 26, 32, 5, w.hp / w.maxHp, '#e84a3c', 'rgba(0,0,0,0.5)');
  }
  if (w.alpha) ctx.restore();
}

function drawFire(ctx, f, time) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(f.x, f.y + 8, 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    circle(ctx, f.x + Math.cos(a) * 18, f.y + Math.sin(a) * 8, 5, '#8d9299');
  }
  ctx.fillStyle = '#5e4630';
  ctx.beginPath();
  ctx.ellipse(f.x, f.y + 4, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  flame(ctx, f.x, f.y - 8, 12 + Math.sin(time * 9) * 2, time);
  // Embers rise off the flame — deterministic drift, no state.
  for (let i = 0; i < 5; i++) {
    const cyc = (time * 0.45 + i * 0.37) % 1;
    const ex = f.x + (i - 2) * 7 + Math.sin(time * 2 + i * 2.4) * 7 * (1 - cyc);
    const ey = f.y - 14 - cyc * 52;
    ctx.globalAlpha = (1 - cyc) * 0.9;
    circle(ctx, ex, ey, 2.4 - cyc, i % 2 ? '#ffb347' : '#ffd94d');
  }
  ctx.globalAlpha = 1;
}

function drawWall(ctx, w) {
  ctx.fillStyle = '#7a5230';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(w.x + i * 13 - 6, w.y + 10);
    ctx.lineTo(w.x + i * 13, w.y - 16);
    ctx.lineTo(w.x + i * 13 + 6, w.y + 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#5e3d22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w.x - 20, w.y + 2);
  ctx.lineTo(w.x + 20, w.y + 2);
  ctx.stroke();
  if (w.hp < w.maxHp) bar(ctx, w.x - 16, w.y - 24, 32, 4, w.hp / w.maxHp, '#e8a33c', 'rgba(0,0,0,0.5)');
}

// ---------------------------------------------------------------- lighting
function drawLighting(ctx, game, cam) {
  const { w, h } = CFG.view;
  const phase = game.phase;
  const time = game.time;
  let dark = 0;
  let tint = '8,12,38';
  if (phase === 'dusk') {
    dark = 0.34;
    tint = '30,16,52';
  } else if (phase === 'night' || phase === 'latenight') {
    dark = 0.66;
  } else if (phase === 'dawn') {
    dark = 0.18;
    tint = '46,32,66';
  }
  if (dark <= 0) return;
  const lc = drawLighting._c || (drawLighting._c = document.createElement('canvas'));
  lc.width = w;
  lc.height = h;
  const l = lc.getContext('2d');
  l.clearRect(0, 0, w, h);
  l.fillStyle = `rgba(${tint},${dark})`;
  l.fillRect(0, 0, w, h);
  l.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a) => {
    const g = l.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = g;
    l.beginPath();
    l.arc(x, y, r, 0, Math.PI * 2);
    l.fill();
  };
  for (const f of game.structures.fires) hole(f.x - cam.x, f.y - cam.y, 250, 0.96);
  const p = game.player;
  if (p.hasTorch) hole(p.x - cam.x, p.y - cam.y, 165, 0.92);
  else hole(p.x - cam.x, p.y - cam.y, 80, 0.55);
  l.globalCompositeOperation = 'source-over';
  ctx.drawImage(lc, 0, 0);
  // Warm glow on top of the dark, so firelight reads.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const f of game.structures.fires) {
    // The glow breathes with the flame — a slow flicker, pure function of time.
    const fr = 190 + Math.sin(time * 9 + f.x) * 14;
    const g = ctx.createRadialGradient(f.x - cam.x, f.y - cam.y, 0, f.x - cam.x, f.y - cam.y, fr);
    g.addColorStop(0, 'rgba(255,150,50,0.20)');
    g.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x - cam.x, f.y - cam.y, fr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Low sun on the horizon: sunrise at dawn, sunset at dusk.
  const sun = phase === 'dawn'
    ? { x: w * 0.82, y: h * 0.12, r: 520, c: '255,170,90', a: 0.20 }
    : phase === 'dusk'
      ? { x: w * 0.15, y: h * 0.16, r: 520, c: '255,120,50', a: 0.18 }
      : null;
  if (sun) {
    const g = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, sun.r);
    g.addColorStop(0, `rgba(${sun.c},${sun.a})`);
    g.addColorStop(1, `rgba(${sun.c},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // A visible disc on the horizon — the glow alone reads as haze.
    // Warm gradient, not a flat pale circle: bright core, gold middle,
    // orange rim, so it reads as a low sun and not a white ball.
    const disc = phase === 'dawn'
      ? { x: w * 0.82, y: h * 0.14 }
      : { x: w * 0.15, y: h * 0.18 };
    const dg = ctx.createRadialGradient(disc.x, disc.y, 0, disc.x, disc.y, 32);
    if (phase === 'dawn') {
      dg.addColorStop(0, 'rgba(255, 250, 225, 0.98)');
      dg.addColorStop(0.45, 'rgba(255, 214, 130, 0.95)');
      dg.addColorStop(1, 'rgba(255, 150, 60, 0.85)');
    } else {
      dg.addColorStop(0, 'rgba(255, 246, 214, 0.98)');
      dg.addColorStop(0.45, 'rgba(255, 190, 110, 0.95)');
      dg.addColorStop(1, 'rgba(255, 120, 40, 0.85)');
    }
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(disc.x, disc.y, 32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Sky: stars and a moon, drawn on the main canvas after the dark so the
  // firelight holes never eat them. Faint at dusk, full at night.
  if (phase === 'night' || phase === 'latenight' || phase === 'dusk') {
    const starA = phase === 'dusk' ? 0.4 : 1;
    for (let i = 0; i < 70; i++) {
      const x = hash01(i) * w;
      const y = hash01(i + 500) * h * 0.62;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i * 1.3));
      ctx.fillStyle = `rgba(235, 240, 255, ${0.75 * tw * starA})`;
      ctx.beginPath();
      ctx.arc(x, y, 0.8 + hash01(i + 900) * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    const moonA = phase === 'dusk' ? 0.55 : 0.95;
    const mx = w * 0.86;
    const my = h * 0.13;
    const mg = ctx.createRadialGradient(mx, my, 0, mx, my, 70);
    mg.addColorStop(0, `rgba(220, 230, 255, ${0.25 * moonA})`);
    mg.addColorStop(1, 'rgba(220, 230, 255, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(238, 242, 255, ${moonA})`;
    ctx.beginPath();
    ctx.arc(mx, my, 24, 0, Math.PI * 2);
    ctx.fill();
    // Craters, dark enough to survive JPEG: the old ones were nearly invisible.
    ctx.fillStyle = `rgba(172, 186, 218, ${moonA * 0.85})`;
    circle(ctx, mx - 7, my - 4, 5, `rgba(172, 186, 218, ${moonA * 0.85})`);
    circle(ctx, mx + 6, my + 7, 3.6, `rgba(172, 186, 218, ${moonA * 0.85})`);
    circle(ctx, mx + 9, my - 8, 2.8, `rgba(172, 186, 218, ${moonA * 0.85})`);
    circle(ctx, mx - 1, my + 11, 2.4, `rgba(172, 186, 218, ${moonA * 0.85})`);
  }
}

// ---------------------------------------------------------------- HUD
function drawHud(ctx, game) {
  const { w } = CFG.view;
  const p = game.player;
  ctx.textBaseline = 'alphabetic';
  // Top-left: health + hunger.
  ctx.fillStyle = PAL.hudPanel;
  roundRect(ctx, 14, 12, 238, 66, 10);
  ctx.fill();
  ctx.strokeStyle = PAL.hudEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#ff8a7a';
  ctx.fillText('♥', 24, 34);
  ctx.fillStyle = PAL.parchment;
  ctx.fillText(`Health ${Math.ceil(p.hp)}`, 44, 34);
  bar(ctx, 44, 40, 190, 9, p.hp / CFG.player.maxHp, '#e84a3c', 'rgba(0,0,0,0.55)');
  ctx.fillStyle = '#ffb347';
  ctx.fillText('◉', 24, 62);
  ctx.fillStyle = PAL.parchment;
  ctx.fillText(`Hunger ${Math.ceil(p.hunger)}`, 44, 62);
  bar(ctx, 44, 68, 190, 9, p.hunger / CFG.player.maxHunger, '#e8a33c', 'rgba(0,0,0,0.55)');
  // Top-centre: day + clock.
  ctx.fillStyle = PAL.hudPanel;
  roundRect(ctx, w / 2 - 110, 12, 220, 40, 10);
  ctx.fill();
  ctx.strokeStyle = PAL.hudEdge;
  ctx.stroke();
  const phaseIcon = game.phase === 'night' || game.phase === 'latenight' ? '☾' : game.phase === 'dusk' ? '◐' : '☀';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = PAL.parchment;
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${game.day}  ${phaseIcon} ${game.phaseLabel}`, w / 2, 38);
  ctx.textAlign = 'left';
  // Day progress arc under the label.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(w / 2 - 90, 44, 180, 3);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(w / 2 - 90, 44, 180 * game.dayFrac, 3);
  // Top-right: score + wolves.
  ctx.fillStyle = PAL.hudPanel;
  roundRect(ctx, w - 208, 12, 194, 66, 10);
  ctx.fill();
  ctx.strokeStyle = PAL.hudEdge;
  ctx.stroke();
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = PAL.parchment;
  ctx.fillText(`Score ${game.score}`, w - 196, 36);
  ctx.fillStyle = '#c9c2b4';
  ctx.fillText(`Wolves beaten ${game.slain}`, w - 196, 60);
  // Bottom: inventory + crafting.
  const slots = ['wood', 'stone', 'berry', 'mushroom', 'fiber', 'meat'];
  const slotW = 54;
  const invW = slots.length * slotW + 10;
  const invX = 14;
  const invY = CFG.view.h - 96;
  ctx.fillStyle = PAL.hudPanel;
  roundRect(ctx, invX, invY, invW, 82, 10);
  ctx.fill();
  ctx.strokeStyle = PAL.hudEdge;
  ctx.stroke();
  // Resource icons are drawn shapes, not emoji: headless browsers often
  // have no colour emoji font, and a tofu box in the HUD would look broken.
  const drawIcon = (kind, x, y) => {
    if (kind === 'wood') {
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath();
      ctx.ellipse(x, y, 11, 7, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9a06a';
      ctx.beginPath();
      ctx.ellipse(x + 8, y - 2, 4, 5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'stone') {
      ctx.fillStyle = '#8d9299';
      ctx.beginPath();
      ctx.ellipse(x, y, 10, 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6e737a';
      ctx.beginPath();
      ctx.ellipse(x - 2, y + 2, 5, 3, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'berry') {
      ctx.fillStyle = '#d84a5a';
      circle(ctx, x - 5, y + 2, 4.5, '#d84a5a');
      circle(ctx, x + 5, y + 2, 4.5, '#d84a5a');
      circle(ctx, x, y - 5, 4.5, '#e86a7a');
    } else if (kind === 'mushroom') {
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(x - 2, y, 4, 7);
      ctx.fillStyle = '#d84a3a';
      ctx.beginPath();
      ctx.arc(x, y, 8, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fff3e0';
      circle(ctx, x - 3, y - 3, 1.3, '#fff3e0');
      circle(ctx, x + 3, y - 5, 1.3, '#fff3e0');
    } else if (kind === 'fiber') {
      ctx.strokeStyle = '#57a047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = -1; i <= 1; i++) {
        ctx.moveTo(x + i * 5, y + 8);
        ctx.quadraticCurveTo(x + i * 5, y - 2, x + i * 7, y - 8);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = '#a85f3c';
      ctx.beginPath();
      ctx.ellipse(x - 2, y, 8, 6, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e8dcc0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 5, y - 4);
      ctx.lineTo(x + 11, y - 9);
      ctx.stroke();
    }
  };
  ctx.textAlign = 'center';
  slots.forEach((k, i) => {
    const x = invX + 10 + i * slotW + slotW / 2;
    drawIcon(k, x, invY + 24);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = PAL.parchment;
    ctx.fillText(String(p.inv[k] ?? 0), x, invY + 50);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#c9c2b4';
    ctx.fillText(RESOURCE_NAMES[k], x, invY + 66);
  });
  ctx.textAlign = 'left';
  // Crafting strip to the right of the inventory.
  const cx0 = invX + invW + 10;
  ctx.fillStyle = PAL.hudPanel;
  roundRect(ctx, cx0, invY, 560, 82, 10);
  ctx.fill();
  ctx.strokeStyle = PAL.hudEdge;
  ctx.stroke();
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = PAL.parchment;
  ctx.fillText('Craft  —  1 Campfire   2 Torch   3 Spikes   4 Spear', cx0 + 12, invY + 18);
  ctx.font = '11px sans-serif';
  CFG.recipes.forEach((r, i) => {
    const ok = p.inv.wood >= (r.cost.wood ?? 0) && p.inv.stone >= (r.cost.stone ?? 0) && p.inv.fiber >= (r.cost.fiber ?? 0);
    const x = cx0 + 12 + i * 136;
    ctx.fillStyle = ok ? '#ffd27d' : '#8a8378';
    ctx.fillText(`[${r.key}] ${r.name}`, x, invY + 38);
    // A gold underline under recipes you can afford right now — the name
    // colour alone is easy to miss at a glance in a screenshot.
    if (ok) {
      ctx.strokeStyle = 'rgba(255, 210, 125, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, invY + 44);
      ctx.lineTo(x + 116, invY + 44);
      ctx.stroke();
    }
    ctx.fillStyle = '#c9c2b4';
    ctx.fillText(costText(r.cost), x, invY + 56);
    ctx.fillText(r.blurb, x, invY + 72);
  });
  // Objective + hints, above the bottom panels so nothing overlaps.
  ctx.font = '12px sans-serif';
  ctx.fillStyle = 'rgba(242,227,192,0.9)';
  ctx.textAlign = 'right';
  ctx.fillText(game.objective, w - 14, invY - 28);
  ctx.fillStyle = 'rgba(201,194,180,0.85)';
  ctx.fillText('WASD move · E gather · Space / click attack · Q berry · F mushroom · G meat', w - 14, invY - 10);
  ctx.textAlign = 'left';
  // Toasts.
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px sans-serif';
  game.toasts.forEach((t, i) => {
    ctx.globalAlpha = Math.min(1, t.life / 0.6);
    ctx.fillStyle = t.ok === false ? '#ff9a8a' : '#ffe9b0';
    ctx.fillText(t.text, w / 2, 96 + i * 22);
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  // Gather progress ring over the target node.
  if (p.gatherTarget) {
    const n = p.gatherTarget;
    const frac = p.gatherT / CFG.player.gatherTime;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(n.x - game.camera.x, n.y - game.camera.y - n.r - 12, 9, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
  // Off-screen wolf warnings at night.
  if (game.phase === 'night' || game.phase === 'latenight' || game.phase === 'dusk') {
    for (const wolf of game.wolves) {
      const sx = wolf.x - game.camera.x;
      const sy = wolf.y - game.camera.y;
      if (sx > -20 && sx < w + 20 && sy > -20 && sy < CFG.view.h + 20) continue;
      const ex = Math.max(24, Math.min(w - 24, sx));
      const ey = Math.max(90, Math.min(CFG.view.h - 110, sy));
      const ang = Math.atan2(sy - ey, sx - ex);
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(232,74,60,0.9)';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#ff9a8a';
      ctx.fillText('wolf', ex - 12, ey + 22);
    }
  }
  // Hurt vignette.
  if (p.hurtT > 0 || p.hp < 30) {
    const a = p.hurtT > 0 ? 0.35 : 0.16 + 0.08 * Math.sin(game.time * 4);
    const g = ctx.createRadialGradient(w / 2, CFG.view.h / 2, CFG.view.h * 0.35, w / 2, CFG.view.h / 2, CFG.view.h * 0.75);
    g.addColorStop(0, 'rgba(200,30,20,0)');
    g.addColorStop(1, `rgba(200,30,20,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, CFG.view.h);
  }
}

// ---------------------------------------------------------------- screens
function panel(ctx, title, lines, foot) {
  const { w, h } = CFG.view;
  ctx.fillStyle = 'rgba(10, 8, 6, 0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = PAL.hudPanel;
  roundRect(ctx, w / 2 - 330, h / 2 - 190, 660, 380, 16);
  ctx.fill();
  ctx.strokeStyle = PAL.hudEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(title, w / 2, h / 2 - 118);
  ctx.fillStyle = PAL.parchment;
  ctx.font = '16px Georgia, serif';
  lines.forEach((ln, i) => ctx.fillText(ln, w / 2, h / 2 - 66 + i * 28));
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(foot, w / 2, h / 2 + 148);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, game) {
  panel(
    ctx,
    'EMBERFALL VALE',
    [
      'A lone forager. Three days. One hungry vale.',
      '',
      'Gather wood, stone and berries by day. Build a campfire',
      'before dusk — the grey wolves come out at night, and the',
      'cold bites anyone caught in the dark without a flame.',
      '',
      'WASD move · E gather · Space / click attack · 1–4 craft',
      'Q eat berry · F eat mushroom · G eat meat · P pause · M mute',
    ],
    'Click or press Enter to begin — survive 3 days to win',
  );
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(242,227,192,0.75)';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Best so far: ${game.bestDays} day${game.bestDays === 1 ? '' : 's'} survived`, CFG.view.w / 2, CFG.view.h / 2 + 178);
  ctx.textAlign = 'left';
}

function drawPause(ctx) {
  panel(ctx, 'PAUSED', ['The vale waits.', '', 'The fire keeps burning. The wolves keep circling.'], 'Press P or click to carry on');
}

function drawOver(ctx, game) {
  panel(
    ctx,
    'THE VALE CLAIMS YOU',
    [
      `You survived ${game.day - 1} day${game.day - 1 === 1 ? '' : 's'} · Score ${game.score}`,
      `Gathered ${game.gathered} · Built ${game.crafted} · Wolves beaten ${game.slain}`,
      '',
      'The wolves eat well tonight. The fire has gone out.',
    ],
    'Click or press Enter to try again',
  );
}

function drawWin(ctx, game) {
  panel(
    ctx,
    'YOU SURVIVED',
    [
      `Three dawns in Emberfall Vale — and you saw every one of them.`,
      `Score ${game.score} · Gathered ${game.gathered} · Built ${game.crafted} · Wolves beaten ${game.slain}`,
      '',
      'The vale is yours now. The fire is yours. The dawn is yours.',
    ],
    'Click or press Enter to play again',
  );
}

// ---------------------------------------------------------------- ambient
// Small life that costs almost nothing: fireflies after dark, drifting
// leaves and pollen by day. Screen-space, seeded by index so the pattern
// is stable; positions drift with game time.
// Sun glints on the pond — only while there is daylight to catch.
function drawPondSparkle(ctx, game) {
  const phase = game.phase;
  if (phase === 'night' || phase === 'latenight') return;
  const p = game.world.pond;
  const time = game.time;
  // Low sun catches the water: a warm streak across the pond at dawn and
  // dusk, when the pond is the cover shot's biggest feature.
  if (phase === 'dawn' || phase === 'dusk') {
    const warm = phase === 'dawn' ? '255, 200, 120' : '255, 150, 70';
    const sx = p.x + (phase === 'dawn' ? p.rx * 0.28 : -p.rx * 0.28);
    const sg = ctx.createRadialGradient(sx, p.y, 0, sx, p.y, p.rx * 0.7);
    sg.addColorStop(0, `rgba(${warm},0.30)`);
    sg.addColorStop(1, `rgba(${warm},0)`);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(sx, p.y, p.rx * 0.7, p.ry * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const spots = [[-0.42, -0.18], [0.08, 0.28], [0.46, -0.08], [-0.16, 0.38], [0.3, 0.06]];
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < spots.length; i++) {
    const a = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.4 + i * 1.9));
    const x = p.x + spots[i][0] * p.rx;
    const y = p.y + spots[i][1] * p.ry;
    const r = 4 + 2 * Math.sin(time * 1.1 + i);
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// A soft vignette pulls the eye to the middle of the vale.
function drawVignette(ctx) {
  const { w, h } = CFG.view;
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.8);
  g.addColorStop(0, 'rgba(10,8,6,0)');
  g.addColorStop(1, 'rgba(10,8,6,0.16)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function drawAmbient(ctx, game) {
  const { w, h } = CFG.view;
  const phase = game.phase;
  const time = game.time;
  if (phase === 'dusk' || phase === 'night' || phase === 'latenight') {
    // Fireflies: slow drift, pulsing glow.
    for (let i = 0; i < 14; i++) {
      const x = ((hash01(i) * (w + 120) + time * (6 + (i % 3) * 4)) % (w + 120)) - 60;
      const y = ((hash01(i + 50) * (h + 80) + Math.sin(time * 0.6 + i * 2.1) * 18) % (h + 80)) - 40;
      const a = 0.3 + 0.45 * Math.abs(Math.sin(time * 1.8 + i));
      ctx.fillStyle = `rgba(190,255,120,${a * 0.22})`;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(200,255,130,${a})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Leaves and pollen drifting down through the daylight.
    for (let i = 0; i < 10; i++) {
      const x = ((hash01(i + 100) * (w + 60) + time * 8 + Math.sin(time * 0.8 + i) * 12) % (w + 60)) - 30;
      const y = ((hash01(i + 150) * (h + 60) + time * (10 + (i % 3) * 4)) % (h + 60)) - 30;
      ctx.fillStyle = i % 2 ? 'rgba(240,230,150,0.55)' : 'rgba(190,220,140,0.5)';
      ctx.beginPath();
      ctx.ellipse(x, y, 2.6, 1.6, Math.sin(time + i) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Butterflies by day: two flapping wings on a slow deterministic drift.
    // The midday shot was the flattest of the four — this gives it life.
    const wingCols = ['#ffd94d', '#f2e3c0', '#a2c8e8'];
    for (let i = 0; i < 6; i++) {
      const bx = ((hash01(i + 300) * (w + 80) + time * (14 + (i % 3) * 6)) % (w + 80)) - 40;
      const by = ((hash01(i + 350) * (h * 0.7) + Math.sin(time * 0.9 + i * 2.3) * 26) % (h + 80)) - 40;
      const flap = Math.abs(Math.sin(time * 9 + i * 1.7));
      ctx.fillStyle = wingCols[i % 3];
      ctx.beginPath();
      ctx.ellipse(bx - 3 - flap * 1.5, by, 3.4, 2.4 - flap * 1.2, -0.5, 0, Math.PI * 2);
      ctx.ellipse(bx + 3 + flap * 1.5, by, 3.4, 2.4 - flap * 1.2, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---------------------------------------------------------------- main draw
export function renderGame(ctx, game) {
  const { w, h } = CFG.view;
  const cam = game.camera;
  const time = game.time;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  // Ground + pond.
  ctx.drawImage(groundCanvas(game.world), 0, 0);
  drawPondSparkle(ctx, game);
  // Flowers and grass first (under everything).
  for (const f of game.world.flowers) drawFlower(ctx, f, time);
  for (const g of game.world.grass) {
    if (g.hp > 0 && g.regrow <= 0) drawGrassTuft(ctx, g, time);
  }
  for (const s of game.world.stumps) drawStump(ctx, s);
  // Structures.
  for (const wl of game.structures.walls) drawWall(ctx, wl);
  for (const f of game.structures.fires) drawFire(ctx, f, time);
  // Nodes, sorted so nearer things draw over farther ones.
  const nodes = [...game.world.trees, ...game.world.rocks, ...game.world.bushes, ...game.world.mushrooms]
    .filter((n) => n.hp > 0 && n.regrow <= 0)
    .sort((a, b) => a.y - b.y);
  for (const n of nodes) {
    if (n.kind === 'tree') drawTree(ctx, n, time);
    else if (n.kind === 'rock') drawRock(ctx, n);
    else if (n.kind === 'bush') drawBush(ctx, n, time);
    else drawMushroom(ctx, n);
  }
  // Wolves then player (player on top when overlapping).
  const actors = [...game.wolves.filter((x) => x.alive), game.player].sort((a, b) => a.y - b.y);
  for (const a of actors) {
    if (a instanceof Object && a.hp !== undefined && a.state !== undefined) drawWolf(ctx, a, time);
    else drawPlayer(ctx, a, time);
  }
  // Particles and floating texts.
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    circle(ctx, pt.x, pt.y, pt.r, pt.color);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  for (const f of game.floats) {
    ctx.globalAlpha = Math.min(1, f.life / 0.5);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  // Drifting clouds cast soft moving shade.
  for (const c of game.world.clouds) {
    ctx.fillStyle = 'rgba(15,25,10,0.10)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 90 * c.s, 26 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(c.x + 60 * c.s, c.y + 8, 60 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Night lighting, then a soft vignette, then ambient life, then HUD, then screens.
  drawLighting(ctx, game, cam);
  drawVignette(ctx);
  drawAmbient(ctx, game);
  if (game.state === 'play' || game.state === 'pause') drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'pause') drawPause(ctx);
  if (game.state === 'over') drawOver(ctx, game);
  if (game.state === 'win') drawWin(ctx, game);
}
