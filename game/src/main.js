// Bootstraps VOIDLIGHT: sizes the canvas, owns the screen state machine
// (title, play, pause, game over), runs the fixed-step loop and hands the
// ?shot= scenes to shots.js for screenshots.
import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput, endFrame, readSteering, wasPressed } from './input.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_OVER, EVENT_WAVE_CLEAR, World } from './world.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : (Math.random() * 0xffffffff) >>> 0;

let world = new World(window.innerWidth, window.innerHeight);
let screen = SCREEN_TITLE;
let best = 0;
let staged = null;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  world.width = window.innerWidth;
  world.height = window.innerHeight;
  world.player.x = Math.max(20, Math.min(world.width - 20, world.player.x));
  world.player.y = Math.max(108, Math.min(world.height - 28, world.player.y));
}

function startGame() {
  audio.unlock();
  world = new World(window.innerWidth, window.innerHeight);
  world.attachAudio(audio);
  world.best = best;
  world.reset((Math.random() * 0xffffffff) >>> 0);
  screen = SCREEN_PLAY;
}

function restart() {
  startGame();
}

function togglePause() {
  if (screen === SCREEN_PLAY) screen = SCREEN_PAUSE;
  else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
}

window.addEventListener('resize', resize);
resize();

if (shotName) {
  world.reset(seed);
  world.attachAudio(null);
  staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  drawWorld(ctx, world, screen, best);
} else {
  world.reset(seed);
  world.attachAudio(audio);
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (wasPressed(input, 'enter') || wasPressed(input, ' ')) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER) restart();
    }
    if (wasPressed(input, 'r') && (screen === SCREEN_OVER || screen === SCREEN_PLAY)) restart();
    if (wasPressed(input, 'p')) togglePause();
    if (wasPressed(input, 'm')) audio.toggleMute();
    if (input.pointer.down) {
      audio.unlock();
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER) restart();
      else if (screen === SCREEN_PAUSE) togglePause();
      input.pointer.down = false;
    }
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      let steps = 0;
      while (accumulator >= STEP && steps < 5) {
        const events = world.step(STEP, readSteering(input, world.player));
        accumulator -= STEP;
        steps += 1;
        if (events & EVENT_OVER) {
          best = Math.max(best, world.score);
          document.title = `GAME OVER — ${world.score} pts · VOIDLIGHT`;
          screen = SCREEN_OVER;
          break;
        }
        if (events & EVENT_WAVE_CLEAR) audio.waveClear();
      }
      if (steps === 5) accumulator = 0;
    }
    drawWorld(ctx, world, screen, best);
    endFrame(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// A handle for automated play-testing: the world and the current screen.
window.__voidlight = {
  get world() {
    return world;
  },
  get screen() {
    return screen;
  },
  get best() {
    return best;
  },
  start: startGame,
  restart,
};
