// Everything the player sees: the starfield, the ships, the bullets, the HUD
// and the title, pause and game-over screens. It reads the world and never
// changes it, so a screenshot is just one draw call.
import { COLOURS, FIELD } from './config.js';
import { KIND_BOSS, KIND_DRONE, KIND_TANK, KIND_WEAVER, enemyColour, powerColour, powerLetter } from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function drawStars(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, world.height);
  gradient.addColorStop(0, COLOURS.backgroundTop);
  gradient.addColorStop(1, COLOURS.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, world.width, world.height);
  for (const star of world.stars) {
    ctx.globalAlpha = star.alpha;
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (!p.alive) return;
  if (p.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.shadowColor = COLOURS.player;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLOURS.player;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 7);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 7);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOURS.playerCore;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(6, 8);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  if (p.shield) {
    ctx.strokeStyle = COLOURS.powerShield;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.75 + Math.sin(world.time * 6) * 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawEnemies(ctx, world) {
  for (const enemy of world.enemies) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    const colour = enemyColour(enemy.kind);
    ctx.shadowColor = colour;
    ctx.shadowBlur = 14;
    ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : colour;
    if (enemy.kind === KIND_DRONE) {
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(14, -10);
      ctx.lineTo(0, -4);
      ctx.lineTo(-14, -10);
      ctx.closePath();
      ctx.fill();
    } else if (enemy.kind === KIND_WEAVER) {
      ctx.rotate(Math.sin(enemy.phase * 2.2) * 0.35);
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(15, 0);
      ctx.lineTo(0, 18);
      ctx.lineTo(-15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.kind === KIND_TANK) {
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const px = Math.cos(angle) * 26;
        const py = Math.sin(angle) * 26;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1a0b12';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.kind === KIND_BOSS) {
      ctx.beginPath();
      ctx.moveTo(0, 58);
      ctx.lineTo(58, -28);
      ctx.lineTo(30, -48);
      ctx.lineTo(0, -34);
      ctx.lineTo(-30, -48);
      ctx.lineTo(-58, -28);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1a0b12';
      ctx.beginPath();
      ctx.arc(0, -6, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd7e8';
      ctx.beginPath();
      ctx.arc(0, -6, 8, 0, Math.PI * 2);
      ctx.fill();
      const barWidth = 120;
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = '#3a1020';
      ctx.fillRect(-barWidth / 2, -76, barWidth, 8);
      ctx.fillStyle = COLOURS.boss;
      ctx.fillRect(-barWidth / 2, -76, barWidth * ratio, 8);
    }
    ctx.restore();
  }
}

function drawBullets(ctx, world) {
  ctx.save();
  ctx.shadowColor = COLOURS.bullet;
  ctx.shadowBlur = 10;
  ctx.fillStyle = COLOURS.bullet;
  for (const b of world.playerBullets) {
    ctx.fillRect(b.x - 2, b.y - 9, 4, 18);
  }
  ctx.shadowColor = COLOURS.enemyBullet;
  ctx.shadowBlur = 10;
  ctx.fillStyle = COLOURS.enemyBullet;
  for (const b of world.enemyBullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.enemyBullet;
  }
  ctx.restore();
}

function drawPowerups(ctx, world) {
  for (const power of world.powerups) {
    const colour = powerColour(power.kind);
    const bob = Math.sin(power.bob) * 2;
    ctx.save();
    ctx.translate(power.x, power.y + bob);
    ctx.shadowColor = colour;
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#0b1026';
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = colour;
    ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(powerLetter(power.kind), 0, 1);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.colour;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.colour;
    ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    // Keep the text on the canvas even when the ship hugs an edge.
    const x = Math.max(70, Math.min(world.width - 70, f.x));
    ctx.fillText(f.text, x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** Score across the top, lives in the top-right corner, wave in the top-left. */
function drawHud(ctx, world) {
  const w = world.width;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 20, 0.55)';
  ctx.fillRect(0, 0, w, 64);
  ctx.fillStyle = COLOURS.accent;
  ctx.fillRect(0, 64, w, 2);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WAVE', 24, 20);
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(world.wave), 24, 44);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SCORE', w / 2, 18);
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), w / 2, 44);
  if (world.combo > 1) {
    ctx.fillStyle = COLOURS.bullet;
    ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`COMBO x${world.combo}`, w / 2, 66);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('LIVES', w - 24, 20);
  for (let i = 0; i < world.lives; i += 1) {
    const x = w - 34 - i * 26;
    ctx.fillStyle = COLOURS.player;
    ctx.beginPath();
    ctx.moveTo(x, 36);
    ctx.lineTo(x + 9, 52);
    ctx.lineTo(x, 47);
    ctx.lineTo(x - 9, 52);
    ctx.closePath();
    ctx.fill();
  }
  if (world.player.shield) {
    ctx.fillStyle = COLOURS.powerShield;
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.fillText('SHIELD', w - 24, 62);
  }
  ctx.restore();
}

function drawTitle(ctx, world, best) {
  const w = world.width;
  const h = world.height;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 16, 0.45)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.accent;
  ctx.font = 'bold 84px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = COLOURS.accent;
  ctx.shadowBlur = 34;
  ctx.fillText('VOIDLIGHT', w / 2, h / 2 - 118);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOURS.text;
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('A neon arcade shooter — dodge the swarm, graze their fire, break the mothership.', w / 2, h / 2 - 62);
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = '17px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Move with the mouse or WASD / arrows · fire is automatic · hold Shift to focus', w / 2, h / 2 - 26);
  ctx.fillText('S spread shot · R rapid fire · H shield · graze enemy bullets for bonus points', w / 2, h / 2 + 4);
  ctx.fillStyle = COLOURS.bullet;
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO START', w / 2, h / 2 + 62);
  if (best > 0) {
    ctx.fillStyle = COLOURS.dimText;
    ctx.font = '16px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`BEST  ${String(best).padStart(6, '0')}`, w / 2, h / 2 + 100);
  }
  ctx.restore();
}

function drawPause(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 16, 0.6)';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 56px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PAUSED', world.width / 2, world.height / 2 - 10);
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = '18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Press P or click to keep flying', world.width / 2, world.height / 2 + 36);
  ctx.restore();
}

function drawGameOver(ctx, world, best) {
  const w = world.width;
  const h = world.height;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 10, 0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = 'bold 72px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = '#ff2e63';
  ctx.shadowBlur = 28;
  ctx.fillText('GAME OVER', w / 2, h / 2 - 110);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('FINAL SCORE', w / 2, h / 2 - 48);
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 54px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), w / 2, h / 2 + 4);
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = '18px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`WAVE ${world.wave}  ·  BEST ${String(best).padStart(6, '0')}`, w / 2, h / 2 + 52);
  ctx.fillStyle = COLOURS.bullet;
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', w / 2, h / 2 + 104);
  ctx.restore();
}

/**
 * Draw one frame. `screen` is one of the SCREEN_* constants; `best` is the
 * best score to show on the title and game-over screens.
 */
export function drawWorld(ctx, world, screen, best) {
  ctx.save();
  if (world.shake > 0.5) {
    const magnitude = world.shake;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  drawStars(ctx, world);
  drawPowerups(ctx, world);
  drawEnemies(ctx, world);
  drawBullets(ctx, world);
  drawPlayer(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();
  drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  else if (screen === SCREEN_PAUSE) drawPause(ctx, world);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, world, best);
}

