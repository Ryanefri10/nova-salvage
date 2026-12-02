// Nova Salvage — drawing. One job: paint the whole game on the canvas — the
// parallax sky, the player and enemies, the HUD (score on top, lives in a corner,
// wave number) and the title / pause / game-over screens.
import { FIELD, PALETTE } from './config.js';
import { KIND_BULWARK, KIND_MOTE, KIND_WEAVER } from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, stars, time, width, height) {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Slow nebula blobs, painted as soft radial glows.
  const blobs = [
    { x: width * 0.18, y: height * 0.24, r: 260, color: PALETTE.nebulaA, a: 0.10 },
    { x: width * 0.82, y: height * 0.55, r: 300, color: PALETTE.nebulaB, a: 0.10 },
    { x: width * 0.55, y: height * 0.85, r: 240, color: PALETTE.nebulaC, a: 0.08 },
  ];
  for (const blob of blobs) {
    const g = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
    g.addColorStop(0, blob.color + Math.round(blob.a * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, blob.color + '00');
    ctx.fillStyle = g;
    ctx.fillRect(blob.x - blob.r, blob.y - blob.r, blob.r * 2, blob.r * 2);
  }

  // A ringed planet hanging low on the horizon.
  ctx.save();
  ctx.fillStyle = PALETTE.planet;
  ctx.beginPath();
  ctx.arc(width * 0.86, height * 0.92, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3f9e';
  ctx.beginPath();
  ctx.arc(width * 0.86 - 30, height * 0.92 - 24, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(234, 246, 255, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(width * 0.86, height * 0.92, 170, 26, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Parallax stars, twinkling, drifting down at their depth's speed.
  for (const star of stars) {
    const y = (star.y + time * 12 * star.depth) % height;
    const alpha = 0.45 + 0.4 * Math.sin(time * 2 + star.twinkle);
    ctx.globalAlpha = Math.max(0.1, alpha);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(star.x, y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, player, time) {
  if (!player.alive) return;
  const blink = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.tilt);
  if (blink) ctx.globalAlpha = 0.35;
  // Engine glow.
  const flame = 10 + Math.sin(time * 30) * 4;
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(-7, 16);
  ctx.lineTo(0, 16 + flame);
  ctx.lineTo(7, 16);
  ctx.closePath();
  ctx.fill();
  // Hull: a swept salvage skiff in cyan and white.
  ctx.fillStyle = '#19c8ff';
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(16, 12);
  ctx.lineTo(8, 18);
  ctx.lineTo(-8, 18);
  ctx.lineTo(-16, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(7, 8);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0b2a4a';
  ctx.beginPath();
  ctx.arc(0, -4, 5, 0, Math.PI * 2);
  ctx.fill();
  // Shield ring.
  if (player.shield) {
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = '#7dd8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 30 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawEnemy(ctx, enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  if (enemy.kind === KIND_MOTE) {
    ctx.rotate(enemy.angle);
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 15);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd7db';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === KIND_WEAVER) {
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(17, 0);
    ctx.lineTo(0, 19);
    ctx.lineTo(-17, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2400';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(-4, -3, 2.5, 0, Math.PI * 2);
    ctx.arc(4, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === KIND_BULWARK) {
    ctx.rotate(Math.sin(enemy.angle * 0.5) * 0.1);
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 30;
      const py = Math.sin(a) * 30;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a0a4a';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    // Health pips around the rim.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < enemy.hp; i += 1) {
      const a = -Math.PI / 2 + (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 22, Math.sin(a) * 22, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPickup(ctx, pickup) {
  ctx.save();
  ctx.translate(pickup.x, pickup.y + Math.sin(pickup.phase) * 3);
  const color = pickup.kind === 'core' ? '#ffd94a' : pickup.kind === 'shield' ? '#7dd8ff' : '#ffb02e';
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  if (pickup.kind === 'core') {
    ctx.rotate(pickup.phase * 0.5);
    ctx.fillRect(-8, -8, 16, 16);
    ctx.fillStyle = '#fff8d0';
    ctx.fillRect(-4, -4, 8, 8);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b2a4a';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pickup.kind === 'shield' ? 'S' : '×2', 0, 1);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  const width = FIELD.width;
  ctx.save();
  ctx.textBaseline = 'top';
  // Score, big, across the top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`SCORE  ${String(world.score).padStart(6, '0')}`, width / 2, 12);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(`BEST ${String(Math.max(world.best, world.score)).padStart(6, '0')}`, width / 2, 46);
  // Wave number, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, 20, 14);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`KILLS ${world.kills}`, 20, 46);
  // Lives as ship icons, top right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('LIVES', width - 20, 14);
  for (let i = 0; i < 3; i += 1) {
    const x = width - 34 - i * 34;
    const y = 48;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = i < world.lives ? '#19c8ff' : 'rgba(143, 180, 216, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(9, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-9, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Combo meter under the score.
  if (world.multiplier > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`COMBO ×${world.multiplier}`, width / 2, 66);
  }
  // Overdrive timer.
  if (world.player.overdrive > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb02e';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`OVERDRIVE ${Math.ceil(world.player.overdrive)}s`, width / 2, 92);
  }
  ctx.restore();
}

function centreText(ctx, lines, y) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, FIELD.width / 2, y);
    y += line.gap;
  }
  ctx.restore();
}

/** Paint one frame: background, world, HUD, then the screen overlay. */
export function render(ctx, world, stars, screen, time) {
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawBackground(ctx, stars, time, FIELD.width, FIELD.height);

  for (const pickup of world.pickups) drawPickup(ctx, pickup);
  for (const enemy of world.enemies) drawEnemy(ctx, enemy);
  for (const bolt of world.bolts) {
    ctx.save();
    ctx.fillStyle = bolt.friendly ? '#9fe8ff' : '#ff8ba0';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(bolt.x, bolt.y, bolt.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawPlayer(ctx, world.player, time);

  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;

  for (const float of world.floats) {
    ctx.globalAlpha = Math.max(0, float.life);
    ctx.fillStyle = float.color;
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(float.text, float.x, float.y);
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, world);

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 93, 115, ${world.flash * 0.6})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();

  // Screen overlays sit above the world, unshaken.
  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(4, 8, 24, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    centreText(ctx, [
      { text: 'NOVA SALVAGE', font: 'bold 72px sans-serif', color: '#eaf6ff', gap: 84 },
      { text: 'Harvest the star-cores. Dodge the void swarm.', font: 'bold 24px sans-serif', color: '#8fb4d8', gap: 44 },
      { text: '← → / A D or MOUSE — steer    SPACE / CLICK — fire', font: 'bold 20px sans-serif', color: '#ffd94a', gap: 34 },
      { text: 'Cores pay 250 · Kills build a ×5 combo · Bulwarks shoot back', font: '18px sans-serif', color: '#eaf6ff', gap: 34 },
      { text: 'P pause · M sound', font: '16px sans-serif', color: '#8fb4d8', gap: 60 },
      { text: 'PRESS ENTER OR CLICK TO LAUNCH', font: 'bold 26px sans-serif', color: '#19c8ff', gap: 0 },
    ], 210);
  } else if (screen === SCREEN_PAUSE) {
    ctx.fillStyle = 'rgba(4, 8, 24, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    centreText(ctx, [
      { text: 'PAUSED', font: 'bold 64px sans-serif', color: '#eaf6ff', gap: 70 },
      { text: 'Press P to keep flying', font: 'bold 22px sans-serif', color: '#8fb4d8', gap: 0 },
    ], 320);
  } else if (screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(20, 2, 10, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    centreText(ctx, [
      { text: 'GAME OVER', font: 'bold 76px sans-serif', color: '#ff5d73', gap: 92 },
      { text: `FINAL SCORE  ${world.score}`, font: 'bold 40px sans-serif', color: '#ffd94a', gap: 56 },
      { text: `You reached WAVE ${world.wave} · ${world.kills} kills · BEST ${Math.max(world.best, world.score)}`, font: 'bold 22px sans-serif', color: '#eaf6ff', gap: 50 },
      { text: 'PRESS ENTER OR CLICK TO FLY AGAIN', font: 'bold 24px sans-serif', color: '#19c8ff', gap: 0 },
    ], 220);
  }
}
