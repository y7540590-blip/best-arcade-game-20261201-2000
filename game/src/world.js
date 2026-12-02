// The whole game state and its rules: waves, movement, shooting, collisions,
// scoring, grazes and power-ups. Rendering lives in render.js; this file
// never touches the canvas, so the screenshot scenes can run it headlessly.
import { BULLET, COLOURS, FIELD, PARTICLES, PLAYER, POWERUP, SCORING, STARFIELD, WAVES } from './config.js';
import { KIND_BOSS, KIND_DRONE, KIND_TANK, KIND_WEAVER, POWER_RAPID, POWER_SHIELD, POWER_SPREAD, enemyColour, explosionBurst, makeBoss, makeEnemy, makeEnemyBullet, makeFloater, makePlayerBullet, makePowerUp } from './entities.js';
import { makeRng, pick, range, rangeInt } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_WAVE_CLEAR = 2;
export const EVENT_PLAYER_HIT = 4;

export class World {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.best = 0;
    this.reset(1);
  }

  reset(seed) {
    this.rng = makeRng(seed >>> 0 || 1);
    this.time = 0;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.lives = PLAYER.startLives;
    this.wave = 1;
    this.over = false;
    this.shake = 0;
    this.player = {
      x: this.width / 2,
      y: this.height - 110,
      radius: PLAYER.radius,
      alive: true,
      invulnerable: 0,
      fireTimer: 0,
      spreadUntil: 0,
      rapidUntil: 0,
      shield: false,
    };
    this.enemies = [];
    this.playerBullets = [];
    this.enemyBullets = [];
    this.powerups = [];
    this.particles = [];
    this.floaters = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.betweenTimer = 1.2;
    this.waveActive = false;
    this.bossSpawned = false;
    this.stars = this.buildStars();
    this.startWave();
  }

  buildStars() {
    const stars = [];
    for (const layer of STARFIELD.layers) {
      for (let i = 0; i < layer.count; i += 1) {
        stars.push({
          x: this.rng() * this.width,
          y: this.rng() * this.height,
          speed: layer.speed,
          size: layer.size,
          alpha: layer.alpha,
        });
      }
    }
    return stars;
  }

  /** The spawn list for a wave: drones, weavers, tanks, or a boss with escort. */
  buildWaveList(wave) {
    const list = [];
    if (wave % WAVES.bossEvery === 0) {
      const escorts = 4 + Math.floor(wave / WAVES.bossEvery);
      for (let i = 0; i < escorts; i += 1) list.push(KIND_DRONE);
      list.push(KIND_BOSS);
      for (let i = 0; i < escorts; i += 1) list.push(KIND_WEAVER);
      return list;
    }
    const drones = WAVES.baseDrones + (wave - 1) * WAVES.dronesPerWave;
    const weavers = WAVES.baseWeavers + (wave - 1) * WAVES.weaversPerWave;
    const tanks = wave >= WAVES.tanksFromWave ? (wave - WAVES.tanksFromWave + 1) * WAVES.tanksPerWave : 0;
    for (let i = 0; i < drones; i += 1) list.push(KIND_DRONE);
    for (let i = 0; i < weavers; i += 1) list.push(KIND_WEAVER);
    for (let i = 0; i < tanks; i += 1) list.push(KIND_TANK);
    return list;
  }

  startWave() {
    this.spawnQueue = this.buildWaveList(this.wave);
    this.spawnTimer = 0.4;
    this.waveActive = true;
    this.bossSpawned = false;
  }

  spawnNext() {
    const kind = this.spawnQueue.shift();
    const margin = 50;
    if (kind === KIND_BOSS) {
      const boss = makeBoss(this.width / 2, -80, this.wave, this.rng);
      this.enemies.push(boss);
      this.bossSpawned = true;
      return boss;
    }
    const x = range(this.rng, margin, this.width - margin);
    const enemy = makeEnemy(kind, x, -40, this.wave, this.rng);
    this.enemies.push(enemy);
    return enemy;
  }

  /** One fixed step. `steer` is {ax, ay, focus} with axes in [-1, 1]. Returns event flags. */
  step(dt, steer) {
    if (this.over) {
      this.updateParticles(dt);
      this.updateStars(dt);
      return EVENT_OVER;
    }
    this.time += dt;
    let events = EVENT_NONE;
    this.updatePlayer(dt, steer);
    this.updateSpawning(dt);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updatePowerups(dt);
    this.updateParticles(dt);
    this.updateFloaters(dt);
    this.updateStars(dt);
    events |= this.checkCollisions();
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.waveActive && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      const bonus = SCORING.waveClearBonus * this.wave;
      this.addScore(bonus, this.width / 2, 200, `WAVE ${this.wave} CLEAR +${bonus}`);
      this.wave += 1;
      this.waveActive = false;
      this.betweenTimer = WAVES.betweenWavesSeconds;
      events |= EVENT_WAVE_CLEAR;
    }
    if (!this.waveActive) {
      this.betweenTimer -= dt;
      if (this.betweenTimer <= 0) this.startWave();
    }
    return events;
  }

  updatePlayer(dt, steer) {
    const p = this.player;
    if (!p.alive) return;
    const speed = steer.focus ? PLAYER.focusSpeed : PLAYER.speed;
    p.x += steer.ax * speed * dt;
    p.y += steer.ay * speed * dt;
    p.x = Math.max(20, Math.min(this.width - 20, p.x));
    p.y = Math.max(FIELD.playTop + 24, Math.min(this.height - 28, p.y));
    if (p.invulnerable > 0) p.invulnerable -= dt;
    p.fireTimer -= dt;
    if (p.fireTimer <= 0) {
      this.firePlayerBullets();
      p.fireTimer = this.time < p.rapidUntil ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
    }
  }

  firePlayerBullets() {
    const p = this.player;
    const spread = this.time < p.spreadUntil;
    const speed = PLAYER.bulletSpeed;
    this.playerBullets.push(makePlayerBullet(p.x, p.y - 18, 0, -speed));
    if (spread) {
      this.playerBullets.push(makePlayerBullet(p.x, p.y - 14, -140, -speed * 0.94));
      this.playerBullets.push(makePlayerBullet(p.x, p.y - 14, 140, -speed * 0.94));
    }
    this.audio?.shoot();
  }

  updateSpawning(dt) {
    if (!this.waveActive || this.spawnQueue.length === 0) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnNext();
      this.spawnTimer = WAVES.spawnGapSeconds * range(this.rng, 0.7, 1.3);
    }
  }

  /** The sound effects object main.js plugs in; null when silent. */
  attachAudio(audio) {
    this.audio = audio;
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      enemy.phase += dt;
      enemy.flash = Math.max(0, enemy.flash - dt * 6);
      if (enemy.kind === KIND_BOSS) {
        if (!enemy.entered) {
          enemy.y += 60 * dt;
          if (enemy.y >= 130) enemy.entered = true;
        } else {
          enemy.x += enemy.vx * dt;
          if (enemy.x < 90 || enemy.x > this.width - 90) enemy.vx *= -1;
          enemy.y = 130 + Math.sin(enemy.phase * 0.8) * 18;
        }
      } else if (enemy.kind === KIND_WEAVER) {
        enemy.y += enemy.vy * dt;
        enemy.x += Math.sin(enemy.phase * 2.2) * enemy.drift * dt;
      } else {
        enemy.y += enemy.vy * dt;
      }
      enemy.fireTimer -= dt;
      if (enemy.fireTimer <= 0 && enemy.y > 40 && enemy.y < this.height * 0.75) {
        this.enemyFire(enemy);
        enemy.fireTimer = enemy.fireInterval * range(this.rng, 0.85, 1.25);
      }
      if (enemy.y > this.height + 60) enemy.alive = false;
    }
    this.enemies = this.enemies.filter((e) => e.alive);
  }

  enemyFire(enemy) {
    const p = this.player;
    const aimAt = (x, y, speed) => {
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      return makeEnemyBullet(x, y, (dx / d) * speed, (dy / d) * speed);
    };
    if (enemy.kind === KIND_BOSS) {
      if (Math.floor(enemy.phase) % 2 === 0) {
        for (let i = 0; i < 10; i += 1) {
          const angle = (i / 10) * Math.PI * 2 + enemy.phase * 0.3;
          this.enemyBullets.push(makeEnemyBullet(enemy.x, enemy.y + 30, Math.cos(angle) * BULLET.enemySpeed, Math.sin(angle) * BULLET.enemySpeed));
        }
      } else {
        for (const offset of [-0.22, 0, 0.22]) {
          const b = aimAt(enemy.x, enemy.y + 40, BULLET.enemySpeed + 40);
          const speed = Math.hypot(b.vx, b.vy);
          const angle = Math.atan2(b.vy, b.vx) + offset;
          b.vx = Math.cos(angle) * speed;
          b.vy = Math.sin(angle) * speed;
          this.enemyBullets.push(b);
        }
      }
      return;
    }
    if (enemy.kind === KIND_TANK) {
      for (const offset of [-0.28, 0, 0.28]) {
        const b = aimAt(enemy.x, enemy.y + enemy.radius, BULLET.enemySpeed);
        const speed = Math.hypot(b.vx, b.vy);
        const angle = Math.atan2(b.vy, b.vx) + offset;
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * speed;
        this.enemyBullets.push(b);
      }
      return;
    }
    this.enemyBullets.push(aimAt(enemy.x, enemy.y + enemy.radius, BULLET.enemySpeed));
  }

  updateBullets(dt) {
    for (const b of this.playerBullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > this.width + 20) b.alive = false;
    }
    for (const b of this.enemyBullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -30 || b.y > this.height + 30 || b.x < -30 || b.x > this.width + 30) b.alive = false;
    }
    this.playerBullets = this.playerBullets.filter((b) => b.alive);
    this.enemyBullets = this.enemyBullets.filter((b) => b.alive);
  }

  updatePowerups(dt) {
    for (const power of this.powerups) {
      power.y += power.vy * dt;
      power.bob += dt * 4;
      if (power.y > this.height + 30) power.alive = false;
    }
    this.powerups = this.powerups.filter((p) => p.alive);
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 1 - 2.2 * dt;
      pt.vy *= 1 - 2.2 * dt;
      pt.life -= dt;
      if (pt.life <= 0) pt.alive = false;
    }
    this.particles = this.particles.filter((pt) => pt.alive);
    if (this.particles.length > PARTICLES.maxParticles) {
      this.particles.splice(0, this.particles.length - PARTICLES.maxParticles);
    }
  }

  updateFloaters(dt) {
    for (const f of this.floaters) {
      f.y -= PARTICLES.floaterRiseSpeed * dt;
      f.life -= dt;
      if (f.life <= 0) f.alive = false;
    }
    this.floaters = this.floaters.filter((f) => f.alive);
  }

  updateStars(dt) {
    for (const star of this.stars) {
      star.y += star.speed * dt;
      if (star.y > this.height) {
        star.y = -2;
        star.x = this.rng() * this.width;
      }
    }
  }

  addScore(points, x, y, label) {
    this.score += points;
    if (this.score > this.best) this.best = this.score;
    if (label) this.floaters.push(makeFloater(x, y, label, COLOURS.text));
  }

  killEnemy(enemy) {
    enemy.alive = false;
    const multiplier = 1 + this.combo * 0.1;
    const points = Math.round(enemy.score * multiplier);
    this.combo = Math.min(SCORING.comboCap, this.combo + 1);
    this.comboTimer = SCORING.comboWindowSeconds;
    this.addScore(points, enemy.x, enemy.y, `+${points}`);
    this.particles.push(...explosionBurst(this.rng, enemy.x, enemy.y, enemyColour(enemy.kind), enemy.kind === KIND_BOSS ? 60 : PARTICLES.explosionCount));
    this.audio?.explode();
    if (enemy.kind === KIND_BOSS) {
      this.shake = 14;
      this.addScore(0, enemy.x, enemy.y - 40, 'MOTHERSHIP DOWN');
    }
    if (this.rng() < POWERUP.dropChance && enemy.kind !== KIND_BOSS) {
      this.powerups.push(makePowerUp(enemy.x, enemy.y, this.rng));
    }
  }

  hitPlayer() {
    const p = this.player;
    if (p.invulnerable > 0 || !p.alive) return EVENT_NONE;
    if (p.shield) {
      p.shield = false;
      this.particles.push(...explosionBurst(this.rng, p.x, p.y, COLOURS.powerShield, 18));
      this.floaters.push(makeFloater(p.x, p.y - 30, 'SHIELD DOWN', COLOURS.powerShield));
      this.audio?.enemyHit();
      p.invulnerable = 1.0;
      return EVENT_PLAYER_HIT;
    }
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.particles.push(...explosionBurst(this.rng, p.x, p.y, COLOURS.player, 40));
    this.shake = 16;
    this.audio?.playerHit();
    if (this.lives <= 0) {
      p.alive = false;
      this.over = true;
      this.audio?.gameOver();
      return EVENT_OVER | EVENT_PLAYER_HIT;
    }
    p.invulnerable = PLAYER.invulnerableSeconds;
    return EVENT_PLAYER_HIT;
  }

  checkCollisions() {
    let events = EVENT_NONE;
    const p = this.player;
    for (const bullet of this.playerBullets) {
      if (!bullet.alive) continue;
      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        const dx = bullet.x - enemy.x;
        const dy = bullet.y - enemy.y;
        const hit = enemy.radius + bullet.radius;
        if (dx * dx + dy * dy < hit * hit) {
          bullet.alive = false;
          enemy.hp -= 1;
          enemy.flash = 1;
          this.audio?.enemyHit();
          if (enemy.hp <= 0) this.killEnemy(enemy);
          break;
        }
      }
    }
    this.playerBullets = this.playerBullets.filter((b) => b.alive);
    if (p.alive && p.invulnerable <= 0) {
      for (const bullet of this.enemyBullets) {
        if (!bullet.alive) continue;
        const dx = bullet.x - p.x;
        const dy = bullet.y - p.y;
        const hit = p.radius + bullet.radius;
        if (dx * dx + dy * dy < hit * hit) {
          bullet.alive = false;
          events |= this.hitPlayer();
          break;
        }
        // A near miss pays for risk: a graze feeds the combo.
        const graze = p.radius + SCORING.grazeRadius;
        if (!bullet.grazed && dx * dx + dy * dy < graze * graze) {
          bullet.grazed = true;
          const points = Math.round(SCORING.grazePoints * (1 + this.combo * 0.1));
          this.combo = Math.min(SCORING.comboCap, this.combo + 1);
          this.comboTimer = SCORING.comboWindowSeconds;
          this.addScore(points, p.x + 18, p.y - 18, `GRAZE +${points}`);
          this.audio?.graze();
        }
      }
      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        const dx = enemy.x - p.x;
        const dy = enemy.y - p.y;
        const hit = p.radius + enemy.radius - 4;
        if (dx * dx + dy * dy < hit * hit) {
          this.killEnemy(enemy);
          events |= this.hitPlayer();
          break;
        }
      }
      for (const power of this.powerups) {
        if (!power.alive) continue;
        const dx = power.x - p.x;
        const dy = power.y - p.y;
        const hit = p.radius + power.radius + 6;
        if (dx * dx + dy * dy < hit * hit) {
          power.alive = false;
          this.collectPowerup(power.kind);
        }
      }
    }
    this.enemyBullets = this.enemyBullets.filter((b) => b.alive);
    this.powerups = this.powerups.filter((pw) => pw.alive);
    return events;
  }

  collectPowerup(kind) {
    const p = this.player;
    if (kind === POWER_SPREAD) p.spreadUntil = this.time + POWERUP.durationSeconds;
    if (kind === POWER_RAPID) p.rapidUntil = this.time + POWERUP.durationSeconds;
    if (kind === POWER_SHIELD) p.shield = true;
    this.floaters.push(makeFloater(p.x, p.y - 34, kind === POWER_SPREAD ? 'SPREAD SHOT' : kind === POWER_RAPID ? 'RAPID FIRE' : 'SHIELD UP', COLOURS.powerShield));
    this.audio?.powerup();
  }
}