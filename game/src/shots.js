// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot that keeps clear of bullets and enemies, so the frame is
// what a short game really looks like and the same seed always gives the
// same frame.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 8;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the autopilot checks each way it could move. */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.25;
const DIRECTIONS = [0, -1, 1];
const PLAYER_SPEED = 460;

/** The closest an enemy bullet or enemy gets to the ship if it steers `direction`. */
function closestThreat(world, direction, horizon) {
  const p = world.player;
  let closest = Infinity;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(world.width - 20, Math.max(20, p.x + direction * PLAYER_SPEED * t));
    for (const b of world.enemyBullets) {
      const bx = b.x + b.vx * t;
      const by = b.y + b.vy * t;
      const d = Math.hypot(bx - x, by - p.y);
      if (d < closest) closest = d;
    }
    for (const e of world.enemies) {
      const ey = e.y + e.vy * t;
      const d = Math.hypot(e.x - x, ey - p.y);
      if (d < closest) closest = d;
    }
  }
  return closest;
}

/** The direction that keeps the ship furthest from danger, or 0 when still. */
function autopilot(world, horizon) {
  // A small pull toward the centre keeps the ship from ratcheting to an edge,
  // and a pull under the lowest enemy keeps it hunting instead of camping:
  // a direction only wins when it is clearly safer.
  const centre = world.width / 2;
  let targetX = centre;
  let lowestY = -Infinity;
  for (const enemy of world.enemies) {
    if (enemy.y > lowestY) {
      lowestY = enemy.y;
      targetX = enemy.x;
    }
  }
  const scoreFor = (direction) => {
    const x = Math.min(world.width - 20, Math.max(20, world.player.x + direction * PLAYER_SPEED * horizon));
    return closestThreat(world, direction, horizon) - Math.abs(x - centre) * 0.12 - Math.abs(x - targetX) * 0.25;
  };
  let best = 0;
  let bestScore = scoreFor(0);
  for (const direction of DIRECTIONS) {
    const score = scoreFor(direction);
    if (score > bestScore + 4) {
      bestScore = score;
      best = direction;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset(1);
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { ax: 0, ay: 0, focus: false });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    const events = world.step(STEP, { ax: autopilot(world, horizon), ay: 0, focus: false });
    if (events & EVENT_OVER) break;
  }
  const over = world.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}
