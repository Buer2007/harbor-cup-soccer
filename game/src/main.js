// Boot and the single game loop. Input is read once per frame; the match advances
// in fixed 1/60 s steps; the renderer and UI then paint the current state. The
// four screens are title, play, paused and full time.
import { MAX_FRAME, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL, EVENT_WHISTLE } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { drawUI } from './ui.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedValue = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedValue) ? seedValue : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function announce(message) {
  status.textContent = message;
}

/** Deterministic path used only to capture the three real screenshots. */
function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint(now) {
    renderer.draw(world.state, scene.time);
    drawUI(renderer.ctx, renderer.font, world.state, scene.screen, scene.time);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** The ordinary interactive path. */
function runGame() {
  const input = createInput(canvas, world.state);
  let screen = 'title';
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  function paint(now) {
    renderer.draw(world.state, elapsed);
    drawUI(renderer.ctx, renderer.font, world.state, screen, elapsed);
  }

  function handleActions(actions) {
    if (actions.confirm && (screen === 'title' || screen === 'fulltime')) {
      world.reset();
      screen = 'play';
      audio.unlock();
      announce('Kick off. Harbor Cup Soccer is under way.');
    } else if (actions.pause && screen === 'play') {
      screen = 'paused';
      announce('Paused.');
    } else if (actions.pause && screen === 'paused') {
      screen = 'play';
      announce('Playing.');
    }
  }

  function step(snapshot) {
    const events = world.step(STEP, snapshot);
    if (events & EVENT_GOAL) {
      const name = world.state.goalTeam === 0 ? 'Azure Anchors' : 'Crimson Pilots';
      announce(`Goal for ${name}.`);
      audio.goal();
    }
    if (events & EVENT_WHISTLE) {
      audio.whistle();
      if (world.state.phase === 'fulltime') {
        screen = 'fulltime';
        announce(`Full time. ${world.state.score[0]} to ${world.state.score[1]}.`);
      } else {
        announce('Half time.');
      }
    }
    if (snapshot.kick || snapshot.softKick) audio.kick();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, MAX_FRAME);
    accumulator += delta;
    elapsed += delta;
    last = now;
    const snapshot = input.take();
    handleActions(snapshot);
    if (screen === 'play') {
      while (accumulator >= STEP && screen === 'play') {
        step(snapshot);
        accumulator -= STEP;
        // One-shot actions belong to the first tick only.
        snapshot.kick = false;
        snapshot.softKick = false;
        snapshot.switchPlayer = 0;
      }
    } else {
      accumulator = 0;
    }
    paint(now);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') {
      screen = 'paused';
      announce('Paused.');
    }
  });

  announce('Harbor Cup Soccer. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
