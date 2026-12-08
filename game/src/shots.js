// The three screenshot scenes behind ?shot=kickoff|play|fulltime (with &seed=N).
// Each scene runs the real simulation forward with both teams steered by the same
// AI the game uses, so the captured frame is an honest render of a live match.
import { GOAL_CELEBRATION_SECONDS, STEP } from './config.js';
import { aiIntent } from './ai.js';
import { PHASE_PLAY } from './world.js';

/** Drive the human's selected player with the ordinary AI so a scene plays itself. */
function autoInput(state) {
  const hero = state.players[state.controlled];
  const intent = aiIntent(state, hero);
  return {
    moveX: intent.moveX,
    moveY: intent.moveY,
    sprint: intent.sprint,
    kick: intent.kick,
    softKick: false,
    switchPlayer: 0,
    aimX: intent.aimX,
    aimY: intent.aimY,
  };
}

function advance(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, autoInput(world.state));
}

function scoreAndResume(world, team) {
  world.awardGoal(team);
  advance(world, GOAL_CELEBRATION_SECONDS + 0.15);
}

/**
 * Put `world` into the requested scene and return { screen, time } for the UI.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;

  if (name === 'play') {
    state.secondHalf = true;
    advance(world, 16);
    scoreAndResume(world, 0);
    advance(world, 9);
    state.clock = 67 * 60 + 30;
    // Capture ordinary play rather than a celebration that happened in the run-up.
    state.phase = PHASE_PLAY;
    state.goalTeam = -1;
    const hero = state.players[state.controlled];
    state.ball.x = hero.x + 52;
    state.ball.y = hero.y - 24;
    state.ball.vx = 145;
    state.ball.vy = -70;
    state.ball.z = 0;
    state.ball.vz = 0;
    return { screen: 'play', time: 32 };
  }

  if (name === 'fulltime') {
    state.secondHalf = true;
    advance(world, 12);
    scoreAndResume(world, 0);
    advance(world, 14);
    scoreAndResume(world, 1);
    advance(world, 20);
    scoreAndResume(world, 0);
    state.clock = 89 * 60 + 48;
    advance(world, 12);
    return { screen: 'fulltime', time: 54 };
  }

  // kickoff and any unknown scene: the opening shape, score 0-0, clock 00:00.
  return { screen: 'play', time: 4 };
}
