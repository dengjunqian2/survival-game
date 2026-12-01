// Emberfall Vale — the game itself. A lone forager, Asha, gathers by day,
// builds fire before dusk, and survives the wolves and the cold by night.
// Survive three days to win.
import { CFG } from './config.js';
import { generateWorld } from './world.js';
import { Input } from './input.js';
import { Player, Wolf } from './entities.js';
import { SoundBank } from './audio.js';
import { gatherTick, tryCraft } from './craft.js';
import { renderGame } from './render.js';
import { applyShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.state = 'title'; // title | play | pause | over | win
    this.time = 0;
    this.frozen = false; // staged screenshot mode: render only, no simulation
    this.bestDays = 0;
    try {
      this.bestDays = Number(localStorage.getItem('emberfall-best') || 0) || 0;
    } catch {
      this.bestDays = 0;
    }
    this.newGame(7);
    const params = new URLSearchParams(location.search);
    const shot = params.get('shot');
    const seed = Number(params.get('seed') || 7);
    if (shot) {
      this.newGame(seed);
      this.frozen = applyShot(this, shot, seed);
      if (!this.frozen) this.state = 'title';
    }
    window.__game = this;
  }

  newGame(seed) {
    this.world = generateWorld(seed);
    this.player = new Player(CFG.world.w / 2, CFG.world.h / 2);
    this.wolves = [];
    this.structures = { fires: [], walls: [] };
    this.particles = [];
    this.floats = [];
    this.toasts = [];
    this.day = 1;
    this.dayFrac = 0.05;
    this.score = 0;
    this.gathered = 0;
    this.slain = 0;
    this.crafted = 0;
    this.spawnedNight = 0;
    this.shake = 0;
    this.camera = { x: 0, y: 0 };
    this.objective = 'Gather wood and stone — build a campfire before dusk';
  }

  get phase() {
    for (const p of CFG.phases) {
      if (this.dayFrac >= p.from && this.dayFrac < p.to) return p.name;
    }
    return 'day';
  }

  get phaseLabel() {
    const p = this.phase;
    if (p === 'latenight') return 'Late night';
    if (p === 'day') return 'Midday';
    return p[0].toUpperCase() + p.slice(1);
  }

  setDayTime(day, frac) {
    this.day = day;
    this.dayFrac = frac;
  }

  // ---- feedback helpers -----------------------------------------------
  pushToast(text, ok = true) {
    this.toasts.push({ text, ok, life: 3.2 });
    if (this.toasts.length > 3) this.toasts.shift();
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 30 + Math.random() * 70;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 20,
        life: 0.5 + Math.random() * 0.4,
        max: 0.9,
        r: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  floatText(x, y, text, color) {
    this.floats.push({ x, y, text, color, life: 1.1 });
  }

  onWolfBite(wolf) {
    if (this.player.hurt(wolf.bite)) {
      this.sounds.hurt();
      this.shake = 7;
      this.floatText(this.player.x, this.player.y - 26, `-${wolf.bite}`, '#ff8a7a');
      if (this.player.hp <= 0) this.die();
    }
  }

  die() {
    this.state = 'over';
    this.bestDays = Math.max(this.bestDays, this.day - 1);
    this.saveBest();
  }

  win() {
    this.state = 'win';
    this.bestDays = Math.max(this.bestDays, CFG.daysToWin);
    this.saveBest();
    this.sounds.chime();
  }

  saveBest() {
    try {
      localStorage.setItem('emberfall-best', String(this.bestDays));
    } catch {
      // Private mode: the best stays in memory only.
    }
  }

  // ---- combat ----------------------------------------------------------
  attack() {
    const p = this.player;
    if (p.attackCd > 0 || this.state !== 'play') return;
    p.attackCd = CFG.player.attackCooldown;
    p.swingT = 0.28;
    // Aim at the mouse when it has moved off-centre, else face direction.
    const m = this.input.mouse;
    const wx = m.x + this.camera.x;
    const wy = m.y + this.camera.y;
    const dx = wx - p.x;
    const dy = wy - p.y;
    const aim = Math.hypot(dx, dy) > 30 ? Math.atan2(dy, dx) : Math.atan2(p.dir.y, p.dir.x);
    p.swingAng = aim;
    this.sounds.swing();
    let hitAny = false;
    for (const w of this.wolves) {
      if (!w.alive) continue;
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d > CFG.player.attackRange + w.r) continue;
      let da = Math.atan2(w.y - p.y, w.x - p.x) - aim;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > CFG.player.attackArc / 2) continue;
      hitAny = true;
      const dead = w.hurt(p.damage);
      this.burst(w.x, w.y - 6, '#ffd94d', 8);
      this.floatText(w.x, w.y - 24, `-${p.damage}`, '#ffe9b0');
      if (dead) {
        this.slain++;
        this.score += CFG.score.wolf + (w.alpha ? CFG.score.wolf : 0);
        this.player.inv.meat = (this.player.inv.meat ?? 0) + w.meatDrop;
        this.floatText(w.x, w.y - 40, `+${w.meatDrop} Meat`, '#ffb347');
        this.sounds.wolfDie();
        this.burst(w.x, w.y, '#8a8794', 16);
      }
    }
    if (!hitAny) {
      // A swing at nothing still feels like something: stir the air.
      this.burst(p.x + Math.cos(aim) * 40, p.y + Math.sin(aim) * 40, 'rgba(255,255,255,0.5)', 3);
    }
  }

  // ---- wolves ----------------------------------------------------------
  spawnNightWolves() {
    const n = CFG.wolf.spawnPerNight[Math.min(this.day - 1, CFG.wolf.spawnPerNight.length - 1)];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 700 + Math.random() * 260;
      const x = Math.max(60, Math.min(CFG.world.w - 60, this.player.x + Math.cos(a) * r));
      const y = Math.max(60, Math.min(CFG.world.h - 60, this.player.y + Math.sin(a) * r));
      const w = new Wolf(x, y);
      // The vale gets quicker every night; from night 2 the pack has an alpha.
      w.speedBonus = (this.day - 1) * CFG.wolf.speedPerDay;
      if (this.day >= 2 && i === 0) {
        w.alpha = true;
        w.hp = w.maxHp = CFG.wolf.alphaHp;
        w.r = CFG.wolf.radius + 3;
        w.bite = CFG.wolf.alphaBite;
        w.meatDrop = CFG.wolf.alphaMeat;
      }
      this.wolves.push(w);
    }
    if (n > 0) {
      this.sounds.howl();
      const alphaNote = this.day >= 2 ? ' — an alpha leads the pack' : '';
      this.pushToast(`Dusk — ${n} ${n === 1 ? 'wolf' : 'wolves'} stir in the dark${alphaNote}`, true);
    }
  }

  // ---- update ----------------------------------------------------------
  update(dt) {
    this.time += dt;
    // Toasts, particles and floats always age.
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const f of this.floats) {
      f.life -= dt;
      f.y -= 26 * dt;
    }
    this.floats = this.floats.filter((f) => f.life > 0);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    for (const c of this.world.clouds) {
      c.x += c.v * dt;
      if (c.x > CFG.world.w + 120) c.x = -120;
    }
    if (this.input.takeMute()) {
      this.sounds.setMuted(!this.sounds.muted);
      this.pushToast(this.sounds.muted ? 'Sound off' : 'Sound on');
    }

    if (this.state === 'title') {
      if (this.input.takeEnter() || this.input.takeClick()) {
        this.sounds.ensure();
        this.sounds.click();
        this.state = 'play';
        this.pushToast('Day 1 — chop a tree with E, then build a campfire (key 1)', true);
      }
      return;
    }
    if (this.state === 'over' || this.state === 'win') {
      if (this.input.takeEnter() || this.input.takeClick()) {
        this.sounds.ensure();
        this.newGame(7 + Math.floor(Math.random() * 1000));
        this.state = 'play';
      }
      return;
    }
    if (this.state === 'pause') {
      if (this.input.takePause() || this.input.takeClick()) this.state = 'play';
      return;
    }
    // state === 'play'
    if (this.input.takePause()) {
      this.state = 'pause';
      return;
    }
    if (this.frozen) {
      return; // staged scene: alive to the eye, still to the rules
    }

    const p = this.player;
    const prevPhase = this.phase;
    // Day clock.
    this.dayFrac += dt / CFG.dayLength;
    if (this.dayFrac >= 1) {
      this.dayFrac -= 1;
      this.day += 1;
      this.score += CFG.score.day;
      this.spawnedNight = 0;
      if (this.day > CFG.daysToWin) {
        this.win();
          return;
      }
      this.sounds.chime();
      this.sounds.birds(); // a new dawn, a few birds brave the light
      this.pushToast(`Day ${this.day} — you survived the night`, true);
    }
    const phase = this.phase;
    if (phase === 'dusk' && prevPhase !== 'dusk' && this.spawnedNight !== this.day) {
      this.spawnedNight = this.day;
      this.spawnNightWolves();
    }
    // Objective follows the light.
    this.objective =
      phase === 'night' || phase === 'latenight'
        ? 'Survive the night — stay near fire, watch the tree line'
        : phase === 'dusk'
          ? 'Dusk — light a campfire now (key 1)'
          : 'Gather wood and stone — build a campfire before dusk';

    // Movement.
    const ax = this.input.axis();
    p.move(ax.x, ax.y, dt, this.world, this.structures);
    // Gathering while E is held.
    if (this.input.isDown('KeyE')) gatherTick(this, dt);
    else {
      p.gatherTarget = null;
      p.gatherT = 0;
    }
    // Attack: Space or mouse click.
    if (this.input.takePressed('Space') || this.input.takeClick()) this.attack();
    // Crafting keys.
    for (const r of CFG.recipes) {
      if (this.input.takePressed(`Digit${r.key}`)) {
        const res = tryCraft(this, r.key);
        if (res) {
          this.pushToast(res.text, res.ok);
          if (res.ok) this.sounds.craft();
          else this.sounds.deny();
        }
      }
    }
    // Eating keys.
    if (this.input.takePressed('KeyQ') && p.eat('berry')) {
      this.sounds.eat();
      this.pushToast('Ate a berry (+18 hunger)');
    } else if (this.input.takePressed('KeyF') && p.eat('mushroom')) {
      this.sounds.eat();
      this.pushToast('Ate a mushroom (+12 hunger, +4 health)');
    } else if (this.input.takePressed('KeyG') && p.eat('meat')) {
      this.sounds.eat();
      this.pushToast('Ate meat (+30 hunger)');
    }
    // Metabolism: hunger, starving, night cold, fire warmth.
    const nearFire = this.structures.fires.some((f) => Math.hypot(p.x - f.x, p.y - f.y) < 190);
    p.metabolise(dt, phase, nearFire);
    if (p.hp <= 0) {
      this.die();
      return;
    }
    p.tick(dt);
    // Regrowing bushes, mushrooms and grass.
    for (const n of this.world.nodes) {
      if (n.regrow > 0) n.regrow -= dt;
    }
    // Wolves hunt.
    for (const w of this.wolves) {
      if (!w.alive) continue;
      w.update(dt, this);
      // Walls are solid to wolves; a cornered wolf chews through them.
      for (const wl of this.structures.walls) {
        const d = Math.hypot(w.x - wl.x, w.y - wl.y);
        if (d < wl.r + w.r) {
          w.x = wl.x + ((w.x - wl.x) / (d || 1)) * (wl.r + w.r);
          w.y = wl.y + ((w.y - wl.y) / (d || 1)) * (wl.r + w.r);
          if (w.state === 'chase') {
            wl.hp -= 9 * dt;
            if (wl.hp <= 0) {
              this.burst(wl.x, wl.y, '#8a5a2b', 14);
              this.pushToast('A spike wall was torn down', false);
            }
          }
        }
      }
    }
    this.structures.walls = this.structures.walls.filter((wl) => wl.hp > 0);
    this.wolves = this.wolves.filter((w) => w.alive);
    // Campfire crackle follows the nearest flame.
    let nearest = Infinity;
    for (const f of this.structures.fires) nearest = Math.min(nearest, Math.hypot(p.x - f.x, p.y - f.y));
    this.sounds.crackle(nearest < 400 ? 1 - nearest / 400 : 0);
    // Camera follows, leaning into the direction of travel.
    const leadX = ax.x * 36;
    const leadY = ax.y * 36;
    const tx = Math.max(0, Math.min(CFG.world.w - CFG.view.w, p.x + leadX - CFG.view.w / 2));
    const ty = Math.max(0, Math.min(CFG.world.h - CFG.view.h, p.y + leadY - CFG.view.h / 2));
    const k = 1 - Math.pow(0.001, dt);
    this.camera.x += (tx - this.camera.x) * k;
    this.camera.y += (ty - this.camera.y) * k;
  }

  frame() {
    const cam = this.camera;
    this.ctx.save();
    if (this.shake > 0) {
      this.ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    renderGame(this.ctx, this);
    this.ctx.restore();
  }
}

// Boot: fixed internal resolution, CSS scales it to the window.
const canvas = document.getElementById('game');
canvas.width = CFG.view.w;
canvas.height = CFG.view.h;
const game = new Game(canvas);
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.frame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
