// Nova Salvage — screenshot staging. One job: play the real rules forward from a
// fresh world for a fixed number of steps, steered by a simple autopilot, so each
// ?shot= scene is a frame a short game really shows and the same seed stages the
// same frame every time.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stepWorld } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 13;
const SWARM_SECONDS = 52;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Seconds until the player, moving in `direction`, is rammed; Infinity if never. */
function timeToHit(world, direction, horizon) {
  const player = world.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(1252, Math.max(28, player.x + direction * 540 * t));
    for (const enemy of world.enemies) {
      if (enemy.hp <= 0) continue;
      const y = enemy.y + enemy.speed * t;
      const ex = enemy.kind === 'weaver' ? enemy.baseX + Math.sin(enemy.phase + t * 2.4) * enemy.amplitude : enemy.x;
      const dx = ex - x;
      const dy = y - player.y;
      if (dx * dx + dy * dy < (enemy.radius + player.radius) * (enemy.radius + player.radius)) return t;
    }
  }
  return Infinity;
}

/**
 * Autopilot: stay alive by dodging the nearest threat, drift toward the densest
 * column of enemies, and always fire. `horizon` is how far ahead it looks: long
 * for the play/swarm scenes, short for the end scene, so the pilot is caught out
 * once the swarm speeds up, as a hurried player is.
 */
function autopilot(world, horizon, fire) {
  const player = world.player;
  // Steer toward the enemy column nearest the player's x.
  let targetX = 640;
  let bestDist = Infinity;
  for (const enemy of world.enemies) {
    if (enemy.hp <= 0 || enemy.y < 0) continue;
    const d = Math.abs(enemy.x - player.x) + enemy.y * 0.4;
    if (d < bestDist) {
      bestDist = d;
      targetX = enemy.x;
    }
  }
  let wanted = targetX > player.x + 12 ? 1 : targetX < player.x - 12 ? -1 : 0;
  let bestTime = timeToHit(world, wanted, horizon);
  for (const direction of [0, -1, 1]) {
    const time = timeToHit(world, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      wanted = direction;
    }
  }
  return { steer: wanted, firing: fire };
}

/**
 * Set `world` to the named scene (start, play, swarm or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'swarm' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, 0, false, null);
    }
    return SCREEN_TITLE;
  }
  const seconds = name === 'play' ? PLAY_SECONDS : name === 'swarm' ? SWARM_SECONDS : END_LIMIT_SECONDS;
  const horizon = name === 'end' ? 0.22 : 0.8;
  const fire = name !== 'end';
  for (let i = 0; i < seconds / STEP; i += 1) {
    const move = autopilot(world, horizon, fire);
    const events = stepWorld(world, STEP, move.steer, move.firing, null);
    if (events & 1) break;
  }
  return world.over ? SCREEN_OVER : SCREEN_PLAY;
}
