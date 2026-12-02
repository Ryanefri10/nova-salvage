// Nova Salvage — the things on screen. One job: the shapes and motion of the player
// ship, the three enemy kinds, bolts, pickups, particles and floating score text.
import { ENEMY, FIELD, PLAYER } from './config.js';

export const KIND_MOTE = 'mote';
export const KIND_WEAVER = 'weaver';
export const KIND_BULWARK = 'bulwark';

/** The player's salvage skiff. */
export function makePlayer() {
  return {
    x: FIELD.width / 2,
    y: PLAYER.y,
    radius: PLAYER.radius,
    lives: PLAYER.lives,
    cooldown: 0,
    invulnerable: 0,
    overdrive: 0,
    shield: false,
    tilt: 0,
    alive: true,
  };
}

/**
 * Spawn one enemy of `kind` at (x, y) for the given wave. Motes dive straight down,
 * weavers sine across the field, bulwarks crawl down and shoot back.
 */
export function makeEnemy(kind, x, y, wave, rng) {
  const base = ENEMY[kind];
  const speedScale = Math.pow(1.07, wave - 1);
  return {
    kind,
    x,
    y,
    radius: base.radius,
    hp: base.hp,
    score: base.score,
    color: base.color,
    speed: base.speed * speedScale * rng.range(0.9, 1.1),
    phase: rng.range(0, Math.PI * 2),
    amplitude: kind === KIND_WEAVER ? rng.range(60, 130) : 0,
    baseX: x,
    shootCooldown: rng.range(1.2, 2.6),
    drift: rng.range(-30, 30),
    spin: rng.range(-1.5, 1.5),
    angle: 0,
  };
}

/** Advance one enemy one step; returns 'shoot' when a bulwark fires. */
export function stepEnemy(enemy, dt, wave) {
  enemy.angle += enemy.spin * dt;
  if (enemy.kind === KIND_MOTE) {
    enemy.y += enemy.speed * dt;
    enemy.x += enemy.drift * dt;
    if (enemy.x < 20 || enemy.x > FIELD.width - 20) enemy.drift *= -1;
  } else if (enemy.kind === KIND_WEAVER) {
    enemy.y += enemy.speed * dt;
    enemy.phase += dt * 2.4;
    enemy.x = enemy.baseX + Math.sin(enemy.phase) * enemy.amplitude;
  } else {
    enemy.y += enemy.speed * dt;
    enemy.x += Math.sin(enemy.phase + enemy.y * 0.004) * 12 * dt;
    enemy.shootCooldown -= dt;
    if (enemy.shootCooldown <= 0 && enemy.y > 40 && enemy.y < 420) {
      enemy.shootCooldown = 2.2 - Math.min(0.9, wave * 0.08);
      return 'shoot';
    }
  }
  return null;
}

export function makeBolt(x, y, vx, vy, friendly) {
  return { x, y, vx, vy, radius: friendly ? 5 : 7, friendly, alive: true };
}

export function makePickup(x, y, kind, rng) {
  return { x, y, kind, radius: 14, vy: 120, alive: true, phase: rng.range(0, Math.PI * 2) };
}

export function makeParticle(x, y, color, speed, life, size) {
  const angle = Math.random() * Math.PI * 2;
  return {
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    color,
    life,
    maxLife: life,
    size,
    alive: true,
  };
}

/** A burst of sparks for an explosion or a pickup. */
export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    particles.push(makeParticle(x, y, color, speed * (0.3 + Math.random() * 0.7), 0.4 + Math.random() * 0.5, 2 + Math.random() * 3));
  }
}

export function makeFloatText(x, y, text, color) {
  return { x, y, text, color, life: 1.0, alive: true };
}

/** A star for the parallax background: three depths drift at three speeds. */
export function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rng.range(0, FIELD.width),
      y: rng.range(0, FIELD.height),
      depth: rng.pick([0.3, 0.6, 1]),
      size: rng.range(0.8, 2.4),
      twinkle: rng.range(0, Math.PI * 2),
    });
  }
  return stars;
}
