// The living things: Asha the forager, and the grey wolves of the vale.
// Movement, hunger, health and combat live here; the game loop drives them.
import { CFG } from './config.js';
import { collideWorld, inPond } from './world.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = CFG.player.radius;
    this.dir = { x: 0, y: 1 }; // facing: down to start
    this.hp = CFG.player.maxHp;
    this.hunger = CFG.player.maxHunger;
    this.inv = { wood: 0, stone: 0, berry: 0, mushroom: 0, fiber: 0, meat: 0 };
    this.hasSpear = false;
    this.hasTorch = false;
    this.attackCd = 0;
    this.swingT = 0; // swing animation timer
    this.swingAng = 0;
    this.hurtT = 0; // invulnerability timer after a bite
    this.gatherTarget = null;
    this.gatherT = 0;
    this.walkPhase = 0;
    this.moving = false;
  }

  get damage() {
    return this.hasSpear ? CFG.player.spearDamage : CFG.player.fistDamage;
  }

  get speed() {
    return CFG.player.speed;
  }

  move(ax, ay, dt, world, structures) {
    this.moving = ax !== 0 || ay !== 0;
    if (!this.moving) return;
    const pond = inPond(world, this.x, this.y);
    const s = this.speed * (pond ? 0.62 : 1) * dt;
    this.x += ax * s;
    this.y += ay * s;
    this.dir = { x: ax, y: ay };
    this.walkPhase += dt * 11;
    collideWorld(world, this);
    // Spike walls are solid to the player too.
    for (const w of structures.walls) {
      const dx = this.x - w.x;
      const dy = this.y - w.y;
      const d = Math.hypot(dx, dy);
      const min = w.r + this.r;
      if (d > 0.01 && d < min) {
        this.x = w.x + (dx / d) * min;
        this.y = w.y + (dy / d) * min;
      }
    }
  }

  // Hunger always falls; starving and night cold eat health.
  metabolise(dt, phase, nearFire) {
    this.hunger = Math.max(0, this.hunger - CFG.player.hungerDrain * dt);
    if (this.hunger <= 0) this.hp -= CFG.player.starveDps * dt;
    const night = phase === 'night' || phase === 'latenight';
    if (night && !nearFire && !this.hasTorch) this.hp -= CFG.player.nightColdDps * dt;
    else if (nearFire && this.hp < CFG.player.maxHp) this.hp = Math.min(CFG.player.maxHp, this.hp + CFG.player.fireRegen * dt);
    this.hp = Math.max(0, this.hp);
  }

  eat(kind) {
    const food = CFG.food[kind];
    if (!food || (this.inv[kind] ?? 0) <= 0) return false;
    this.inv[kind]--;
    this.hunger = Math.min(CFG.player.maxHunger, this.hunger + food.hunger);
    this.hp = Math.min(CFG.player.maxHp, this.hp + food.hp);
    return true;
  }

  hurt(amount) {
    if (this.hurtT > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtT = CFG.player.hurtCooldown;
    return true;
  }

  tick(dt) {
    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.swingT > 0) this.swingT -= dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.gatherTarget && this.gatherTarget.hp <= 0) this.gatherTarget = null;
  }
}

export class Wolf {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = CFG.wolf.radius;
    this.hp = CFG.wolf.hp;
    this.maxHp = CFG.wolf.hp;
    this.alpha = false; // the night's alpha: bigger, faster, harder, richer
    this.speedBonus = 0; // nights get quicker as the vale gets darker
    this.bite = CFG.wolf.biteDamage;
    this.meatDrop = 2;
    this.state = 'stalk'; // stalk | chase | attack | circle
    this.attackCd = 0;
    this.walkPhase = Math.random() * 6;
    this.dir = { x: -1, y: 0 };
    this.circleAng = Math.random() * Math.PI * 2;
    this.circleDir = Math.random() < 0.5 ? 1 : -1;
  }

  get alive() {
    return this.hp > 0;
  }

  get spd() {
    return CFG.wolf.speed + this.speedBonus + (this.alpha ? CFG.wolf.alphaSpeedBonus : 0);
  }

  update(dt, game) {
    const p = game.player;
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    const dist = Math.hypot(dx, dy);
    const ux = dist > 0.01 ? dx / dist : 0;
    const uy = dist > 0.01 ? dy / dist : 0;
    this.dir = { x: ux, y: uy };
    if (this.attackCd > 0) this.attackCd -= dt;

    // A lit campfire wards wolves: they circle outside its light.
    let ward = null;
    for (const f of game.structures.fires) {
      const fd = Math.hypot(p.x - f.x, p.y - f.y);
      const wd = Math.hypot(this.x - f.x, this.y - f.y);
      if (wd < CFG.wolf.fireWard && fd < CFG.wolf.fireWard + 60) {
        ward = f;
        break;
      }
    }
    if (ward) {
      this.state = 'circle';
      this.circleAng += dt * 0.7 * this.circleDir;
      const tx = ward.x + Math.cos(this.circleAng) * (CFG.wolf.fireWard + 14);
      const ty = ward.y + Math.sin(this.circleAng) * (CFG.wolf.fireWard + 14);
      this.stepToward(tx, ty, dt, this.spd * 0.55);
      return;
    }

    if (dist < p.r + this.r + 6) {
      this.state = 'attack';
      if (this.attackCd <= 0) {
        this.attackCd = CFG.wolf.biteCooldown;
        game.onWolfBite(this);
      }
      return;
    }
    if (dist < CFG.wolf.sight) {
      this.state = 'chase';
      this.stepToward(p.x, p.y, dt, this.spd);
    } else {
      this.state = 'stalk';
      this.stepToward(p.x, p.y, dt, this.spd * 0.4);
    }
  }

  stepToward(tx, ty, dt, speed) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 1) return;
    this.x += (dx / d) * speed * dt;
    this.y += (dy / d) * speed * dt;
    this.walkPhase += dt * 10;
  }

  hurt(amount) {
    this.hp -= amount;
    return this.hp <= 0;
  }
}
