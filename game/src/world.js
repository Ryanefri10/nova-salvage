// Nova Salvage — the rules. One job: waves, movement, collisions, scoring, combos,
// lives and game over. Rendering never lives here; this file only moves the world.
import { COMBO, FIELD, PICKUP, PLAYER, STEP, WAVE } from './config.js';
import { KIND_BULWARK, KIND_MOTE, KIND_WEAVER, burst, makeBolt, makeEnemy, makeFloatText, makePickup, makePlayer, stepEnemy } from './entities.js';
import { makeRng } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_WAVE_CLEAR = 2;

const ENEMY_KINDS = [KIND_MOTE, KIND_WEAVER, KIND_BULWARK];

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    player: makePlayer(),
    enemies: [],
    bolts: [],
    pickups: [],
    particles: [],
    floats: [],
    score: 0,
    best: 0,
    wave: 1,
    lives: PLAYER.lives,
    comboKills: 0,
    multiplier: 1,
    kills: 0,
    toSpawn: 0,
    spawnTimer: 0,
    betweenTimer: 0,
    shake: 0,
    time: 0,
    over: false,
    flash: 0,
  };
  startWave(world);
  return world;
}

export function resetWorld(world, seed) {
  const keptBest = Math.max(world.best, world.score);
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  world.best = keptBest;
}

function startWave(world) {
  world.toSpawn = WAVE.baseCount + WAVE.perWave * (world.wave - 1);
  world.spawnTimer = 0.4;
}

function spawnOne(world) {
  const wave = world.wave;
  let kind;
  const roll = world.rng.next();
  if (wave === 1) kind = roll < 0.8 ? KIND_MOTE : KIND_WEAVER;
  else if (wave === 2) kind = roll < 0.55 ? KIND_MOTE : roll < 0.9 ? KIND_WEAVER : KIND_BULWARK;
  else kind = roll < 0.4 ? KIND_MOTE : roll < 0.75 ? KIND_WEAVER : KIND_BULWARK;
  const margin = 60;
  const x = world.rng.range(margin, FIELD.width - margin);
  const enemy = makeEnemy(kind, x, -40, wave, world.rng);
  world.enemies.push(enemy);
  world.toSpawn -= 1;
  // From wave 2 the swarm arrives in clusters, so the field stays busy.
  if (wave >= 2 && world.toSpawn > 0 && world.rng.chance(0.4)) {
    const kind2 = world.rng.next() < 0.6 ? KIND_MOTE : KIND_WEAVER;
    world.enemies.push(makeEnemy(kind2, world.rng.range(margin, FIELD.width - margin), -40, wave, world.rng));
    world.toSpawn -= 1;
  }
  world.spawnTimer = Math.max(0.2, 0.7 - wave * 0.04) * world.rng.range(0.7, 1.3);
}

function firePlayer(world) {
  const p = world.player;
  const spread = p.overdrive > 0 ? [-90, 90] : [0];
  for (const dx of spread) {
    world.bolts.push(makeBolt(p.x + dx * 0.35, p.y - 24, dx * 1.6, -PLAYER.boltSpeed, true));
  }
  return spread.length;
}

function addScore(world, base, x, y) {
  const gained = base * world.multiplier;
  world.score += gained;
  world.floats.push(makeFloatText(x, y, `+${gained}`, world.multiplier > 1 ? '#ffd94a' : '#eaf6ff'));
}

function killEnemy(world, enemy) {
  enemy.hp = 0;
  world.kills += 1;
  world.comboKills += 1;
  world.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(world.comboKills / COMBO.killsPerStep));
  addScore(world, enemy.score, enemy.x, enemy.y);
  burst(world.particles, enemy.x, enemy.y, enemy.color, enemy.kind === KIND_BULWARK ? 26 : 14, 260);
  burst(world.particles, enemy.x, enemy.y, '#ffffff', 6, 140);
  // Bulwarks and lucky kills drop salvage: cores pay points, cells pay power.
  const dropRoll = world.rng.next();
  if (enemy.kind === KIND_BULWARK || dropRoll < 0.14) {
    const kind = dropRoll < 0.06 ? 'overdrive' : dropRoll < 0.10 ? 'shield' : 'core';
    world.pickups.push(makePickup(enemy.x, enemy.y, kind, world.rng));
  }
}

function damagePlayer(world, audio) {
  const p = world.player;
  if (p.invulnerable > 0 || world.over) return;
  if (p.shield) {
    p.shield = false;
    p.invulnerable = 1.2;
    world.shake = 10;
    burst(world.particles, p.x, p.y, '#7dd8ff', 18, 220);
    audio?.hit();
    return;
  }
  world.lives -= 1;
  world.comboKills = 0;
  world.multiplier = 1;
  world.shake = 16;
  world.flash = 0.35;
  burst(world.particles, p.x, p.y, '#ff5d73', 30, 320);
  burst(world.particles, p.x, p.y, '#ffd94a', 12, 200);
  audio?.hit();
  if (world.lives <= 0) {
    world.over = true;
    p.alive = false;
    burst(world.particles, p.x, p.y, '#ff5d73', 60, 420);
    audio?.gameOver();
  } else {
    p.invulnerable = PLAYER.invulnerableSeconds;
  }
}

function dist2(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/**
 * Advance the world one fixed step. `steer` is -1/0/1, `firing` holds the trigger.
 * Returns a bitmask of EVENT_OVER / EVENT_WAVE_CLEAR. The audio object is optional
 * (screenshot staging runs silent).
 */
export function stepWorld(world, dt, steer, firing, audio) {
  if (world.over) {
    updateFx(world, dt);
    return EVENT_OVER;
  }
  world.time += dt;
  const p = world.player;

  // Player: steer, clamp to the field, tilt into the turn, fire on cooldown.
  const targetTilt = steer * 0.28;
  p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 12);
  p.x = Math.max(28, Math.min(FIELD.width - 28, p.x + steer * PLAYER.speed * dt));
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.overdrive > 0) p.overdrive -= dt;
  p.cooldown -= dt;
  if (firing && p.cooldown <= 0) {
    p.cooldown = PLAYER.fireCooldown;
    firePlayer(world);
    audio?.laser();
  }

  // Waves: trickle enemies in, then wait for the field to clear.
  if (world.toSpawn > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) spawnOne(world);
  } else if (world.enemies.length === 0 && world.betweenTimer <= 0) {
    world.betweenTimer = WAVE.betweenSeconds;
    const bonus = WAVE.clearBonus * world.wave;
    world.score += bonus;
    world.floats.push(makeFloatText(FIELD.width / 2, 300, `WAVE ${world.wave} CLEAR  +${bonus}`, '#ffd94a'));
    audio?.waveClear();
  }
  if (world.betweenTimer > 0) {
    world.betweenTimer -= dt;
    if (world.betweenTimer <= 0) {
      world.wave += 1;
      startWave(world);
    }
  }

  // Enemies move; bulwarks shoot back at the player.
  for (const enemy of world.enemies) {
    if (stepEnemy(enemy, dt, world.wave) === 'shoot') {
      const dx = p.x - enemy.x;
      const dy = p.y - enemy.y;
      const len = Math.hypot(dx, dy) || 1;
      world.bolts.push(makeBolt(enemy.x, enemy.y + enemy.radius, (dx / len) * 240, (dy / len) * 240, false));
      audio?.enemyShot();
    }
  }

  // Bolts fly; friendly bolts can only hit enemies, enemy orbs only the player.
  for (const bolt of world.bolts) {
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;
    if (bolt.y < -20 || bolt.y > FIELD.height + 20 || bolt.x < -20 || bolt.x > FIELD.width + 20) bolt.alive = false;
  }
  for (const bolt of world.bolts) {
    if (!bolt.alive) continue;
    if (bolt.friendly) {
      for (const enemy of world.enemies) {
        if (enemy.hp > 0 && dist2(bolt, enemy) < (bolt.radius + enemy.radius) * (bolt.radius + enemy.radius)) {
          bolt.alive = false;
          enemy.hp -= 1;
          burst(world.particles, bolt.x, bolt.y, '#9fe8ff', 4, 120);
          if (enemy.hp <= 0) killEnemy(world, enemy);
          break;
        }
      }
    } else if (p.alive && dist2(bolt, p) < (bolt.radius + p.radius - 6) * (bolt.radius + p.radius - 6)) {
      bolt.alive = false;
      damagePlayer(world, audio);
    }
  }

  // Enemies that reach the player ram them; ones that slip past cost the combo.
  for (const enemy of world.enemies) {
    if (enemy.hp <= 0) continue;
    if (p.alive && dist2(enemy, p) < (enemy.radius + p.radius - 4) * (enemy.radius + p.radius - 4)) {
      killEnemy(world, enemy);
      damagePlayer(world, audio);
    } else if (enemy.y > FIELD.height + 50) {
      enemy.hp = 0;
      world.comboKills = 0;
      world.multiplier = 1;
    }
  }

  // Pickups drift down and are collected on touch.
  for (const pickup of world.pickups) {
    pickup.y += PICKUP.fallSpeed * dt;
    pickup.phase += dt * 3;
    if (pickup.y > FIELD.height + 20) pickup.alive = false;
    if (p.alive && dist2(pickup, p) < (pickup.radius + p.radius) * (pickup.radius + p.radius)) {
      pickup.alive = false;
      if (pickup.kind === 'core') {
        addScore(world, PICKUP.coreScore, pickup.x, pickup.y);
      } else if (pickup.kind === 'shield') {
        p.shield = true;
        world.floats.push(makeFloatText(pickup.x, pickup.y, 'SHIELD UP', '#7dd8ff'));
      } else {
        p.overdrive = PICKUP.overdriveSeconds;
        world.floats.push(makeFloatText(pickup.x, pickup.y, 'OVERDRIVE!', '#ffb02e'));
      }
      burst(world.particles, pickup.x, pickup.y, '#ffd94a', 12, 180);
      audio?.pickup();
    }
  }

  world.enemies = world.enemies.filter((e) => e.hp > 0);
  world.bolts = world.bolts.filter((b) => b.alive);
  world.pickups = world.pickups.filter((k) => k.alive);
  updateFx(world, dt);

  if (world.over) return EVENT_OVER;
  if (world.betweenTimer > 0 && world.enemies.length === 0) return EVENT_WAVE_CLEAR;
  return 0;
}

function updateFx(world, dt) {
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.98;
    particle.vy *= 0.98;
    particle.life -= dt;
    if (particle.life <= 0) particle.alive = false;
  }
  world.particles = world.particles.filter((p) => p.alive);
  for (const float of world.floats) {
    float.y -= 34 * dt;
    float.life -= dt * 0.9;
    if (float.life <= 0) float.alive = false;
  }
  world.floats = world.floats.filter((f) => f.alive);
}
