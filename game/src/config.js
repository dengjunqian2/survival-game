// Emberfall Vale — tuning constants. One place for every number the game
// balances on, so a play-test can retune without hunting through logic.
export const CFG = {
  world: { w: 2600, h: 1900 },
  view: { w: 1280, h: 800 },

  // A full day is 150 seconds: dawn, day, dusk, night, late night.
  dayLength: 150,
  phases: [
    { name: 'dawn', from: 0.0, to: 0.08 },
    { name: 'day', from: 0.08, to: 0.55 },
    { name: 'dusk', from: 0.55, to: 0.65 },
    { name: 'night', from: 0.65, to: 0.95 },
    { name: 'latenight', from: 0.95, to: 1.0 },
  ],
  daysToWin: 3,

  player: {
    speed: 178,
    radius: 14,
    maxHp: 100,
    maxHunger: 100,
    hungerDrain: 100 / 300, // per second
    starveDps: 2,
    nightColdDps: 1.2,
    fireRegen: 1.0,
    gatherRange: 62,
    gatherHits: 3,
    gatherTime: 0.42, // seconds per hit
    fistDamage: 10,
    spearDamage: 26,
    attackRange: 54,
    attackArc: 1.9, // radians, centred on aim
    attackCooldown: 0.3,
    hurtCooldown: 0.7, // brief invulnerability after a bite
  },

  wolf: {
    hp: 55,
    speed: 138,
    radius: 15,
    biteDamage: 9,
    biteCooldown: 1.1,
    sight: 520,
    // Wolves will not step inside a lit campfire's ward radius.
    fireWard: 235,
    spawnPerNight: [2, 3, 4],
    // From night 2 one wolf is an alpha: bigger, faster, harder, richer.
    alphaHp: 85,
    alphaSpeedBonus: 12,
    alphaBite: 12,
    alphaMeat: 3,
    // Every wolf gets a little quicker as the nights go on.
    speedPerDay: 5,
  },

  // Crafting recipes: key, name, cost, and what it builds.
  recipes: [
    { key: '1', id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, blurb: 'Light, warmth, safety' },
    { key: '2', id: 'torch', name: 'Torch', cost: { wood: 2, fiber: 1 }, blurb: 'Light that walks with you' },
    { key: '3', id: 'spikes', name: 'Spike Wall', cost: { wood: 4 }, blurb: 'Wolves break on it' },
    { key: '4', id: 'spear', name: 'Spear', cost: { wood: 3, stone: 2 }, blurb: 'Long reach, hard hit' },
  ],

  food: {
    berry: { hunger: 18, hp: 0 },
    mushroom: { hunger: 12, hp: 4 },
    meat: { hunger: 30, hp: 0 },
  },

  // World dressing counts (seeded scatter).
  scatter: { trees: 96, rocks: 42, bushes: 36, mushrooms: 26, grass: 70, flowers: 24, clouds: 7 },

  // Points: a day survived is worth far more than a chop.
  score: { day: 1000, gather: 10, wolf: 60, craft: 25 },
};
