// Nova Salvage — tuning constants and palette. One job: every number the game
// balances on lives here, so the wave curve and the look can be tuned in one place.
export const FIELD = { width: 1280, height: 720 };

export const PLAYER = {
  y: 648,
  radius: 20,
  speed: 540,
  lives: 3,
  fireCooldown: 0.16,
  invulnerableSeconds: 2.0,
  boltSpeed: 820,
};

export const ENEMY = {
  mote: { radius: 15, hp: 1, score: 100, speed: 150, color: '#ff5d73' },
  weaver: { radius: 19, hp: 2, score: 150, speed: 105, color: '#ffb02e' },
  bulwark: { radius: 30, hp: 4, score: 400, speed: 52, color: '#b06bff' },
};

export const PICKUP = {
  coreScore: 250,
  shieldSeconds: 0,
  overdriveSeconds: 8,
  fallSpeed: 120,
};

export const WAVE = {
  baseCount: 6,
  perWave: 3,
  speedGrowth: 1.07,
  clearBonus: 500,
  betweenSeconds: 2.2,
};

export const COMBO = {
  killsPerStep: 5,
  maxMultiplier: 5,
};

export const STEP = 1 / 60;

export const PALETTE = {
  skyTop: '#070b1e',
  skyBottom: '#1a0f38',
  nebulaA: '#ff2e88',
  nebulaB: '#2e7dff',
  nebulaC: '#7d2eff',
  hud: '#eaf6ff',
  hudDim: '#8fb4d8',
  gold: '#ffd94a',
  danger: '#ff5d73',
  planet: '#3b2a6e',
};
