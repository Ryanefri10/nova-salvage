// Nova Salvage — the game loop. One job: own the canvas, the screen state machine
// (title → play → pause → game over), the fixed-step loop and the ?shot= staging
// that screenshots use. Rules live in world.js, drawing in render.js.
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { makeStars } from './entities.js';
import { makeRng } from './random.js';
import { render, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, resetWorld, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const audio = createAudio();
const input = createInput(canvas);
const stars = makeStars(makeRng(seed ^ 0x5f3759df), 170);
const world = createWorld(seed);

let screen = SCREEN_TITLE;
let time = 0;
let accumulator = 0;
let last = performance.now();
let best = 0;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.floor(FIELD.width * scale);
  canvas.height = Math.floor(FIELD.height * scale);
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function setStatus(text) {
  if (status) status.textContent = text;
}

function startGame() {
  resetWorld(world, seed);
  world.best = best;
  screen = SCREEN_PLAY;
  audio.unlock();
  audio.start();
  setStatus(`Playing Nova Salvage. Score ${world.score}, wave ${world.wave}, ${world.lives} lives.`);
}

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  time += elapsed;

  if (input.wasPressed('KeyM')) {
    const muted = audio.toggleMute();
    setStatus(muted ? 'Sound off.' : 'Sound on.');
  }

  if (screen === SCREEN_TITLE) {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('Pointer')) startGame();
  } else if (screen === SCREEN_PLAY) {
    if (input.wasPressed('KeyP')) {
      screen = SCREEN_PAUSE;
      setStatus('Paused.');
    } else {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const steer = input.steer(world.player.x);
        stepWorld(world, STEP, steer, input.state.firing, audio);
      }
      best = Math.max(best, world.score);
      world.best = best;
      if (world.over) {
        screen = SCREEN_OVER;
        setStatus(`Game over. Final score ${world.score}, wave ${world.wave}. Press Enter to fly again.`);
      }
    }
  } else if (screen === SCREEN_PAUSE) {
    if (input.wasPressed('KeyP') || input.wasPressed('Enter')) {
      screen = SCREEN_PLAY;
      setStatus('Playing.');
    }
  } else if (screen === SCREEN_OVER) {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('Pointer')) startGame();
  }

  render(ctx, world, stars, screen, time);
  requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot staging: play the real rules forward, draw once, signal ready.
  screen = stageShot(shot, world);
  best = Math.max(best, world.score);
  world.best = best;
  render(ctx, world, stars, screen, 0);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}

// Live handle for play-testing in the browser console.
window.__nova = { world, get screen() { return screen; }, startGame };
