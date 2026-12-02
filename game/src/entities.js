// Factories for everything that flies: the player's bullets, enemies, enemy
// bullets, power-ups, particles and floating score text. Entities are plain
// objects; world.js moves them and decides what they hit.
import { BULLET, COLOURS, ENEMY, POWERUP } from './config.js';
import { pick, range } from './random.js';

export const KIND_DRONE = 'drone';
export const KIND_WEAVER = 'weaver';
export const KIND_TANK = 'tank';
export const KIND_BOSS = 'boss';

export const POWER_SPREAD = 'spread';
export const POWER_RAPID = 'rapid';
export const POWER_SHIELD = 'shield';

export function makePlayerBullet(x, y, vx, vy) {
  return { x, y, vx, vy, radius: 4, alive: true };
}

export function makeEnemyBullet(x, y, vx, vy) {
  return { x, y, vx, vy, radius: BULLET.enemyRadius, alive: true, grazed: false };
}

export function makeEnemy(kind, x, y, wave, rng) {
  const spec = ENEMY[kind];
  const speedScale = 1 + Math.min(0.9, (wave - 1) * 0.07);
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: spec.speed * speedScale,
    radius: spec.radius,
    hp: spec.hp + (kind === KIND_TANK ? Math.floor((wave - 1) / 3) : 0),
    maxHp: spec.hp,
    score: spec.score,
    fireTimer: range(rng, 1.2, spec.fireInterval),
    fireInterval: Math.max(0.9, spec.fireInterval - (wave - 1) * 0.06),
    phase: rng() * Math.PI * 2,
    drift: range(rng, 30, 90),
    alive: true,
    flash: 0,
  };
}

export function makeBoss(x, y, wave, rng) {
  const spec = ENEMY.boss;
  return {
    kind: KIND_BOSS,
    x,
    y,
    vx: spec.speed,
    vy: 0,
    radius: spec.radius,
    hp: spec.hp + (wave - 5) * 12,
    maxHp: spec.hp + (wave - 5) * 12,
    score: spec.score,
    fireTimer: 1.4,
    fireInterval: spec.fireInterval,
    phase: 0,
    drift: 0,
    alive: true,
    flash: 0,
    entered: false,
  };
}

export function makePowerUp(x, y, rng) {
  const kind = pick(rng, [POWER_SPREAD, POWER_RAPID, POWER_SHIELD, POWER_SPREAD, POWER_RAPID]);
  return { kind, x, y, vy: POWERUP.fallSpeed, radius: POWERUP.radius, alive: true, bob: rng() * Math.PI * 2 };
}

export function makeParticle(x, y, vx, vy, life, size, colour) {
  return { x, y, vx, vy, life, maxLife: life, size, colour, alive: true };
}

export function makeFloater(x, y, text, colour) {
  return { x, y, text, colour, life: 1.1, maxLife: 1.1, alive: true };
}

/** The burst of sparks and smoke when something is destroyed. */
export function explosionBurst(rng, x, y, colour, count) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = range(rng, 40, 320);
    out.push(makeParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, range(rng, 0.35, 0.9), range(rng, 2, 5), i % 3 === 0 ? '#ffffff' : colour));
  }
  return out;
}

/** The neon colour of an enemy kind, for drawing and explosions. */
export function enemyColour(kind) {
  if (kind === KIND_DRONE) return COLOURS.drone;
  if (kind === KIND_WEAVER) return COLOURS.weaver;
  if (kind === KIND_TANK) return COLOURS.tank;
  return COLOURS.boss;
}

/** The letter drawn on a power-up: S spread, R rapid, H shield. */
export function powerLetter(kind) {
  if (kind === POWER_SPREAD) return 'S';
  if (kind === POWER_RAPID) return 'R';
  return 'H';
}

/** The neon colour of a power-up kind. */
export function powerColour(kind) {
  if (kind === POWER_SPREAD) return COLOURS.powerSpread;
  if (kind === POWER_RAPID) return COLOURS.powerRapid;
  return COLOURS.powerShield;
}

/** A short label for the power-up the player just picked up. */
export function powerName(kind) {
  if (kind === POWER_SPREAD) return 'SPREAD SHOT';
  if (kind === POWER_RAPID) return 'RAPID FIRE';
  return 'SHIELD UP';
}
