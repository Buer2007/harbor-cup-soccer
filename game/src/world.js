// The match itself: two teams of five, a ball, a ninety-minute clock, goals,
// halftime and full time. This module has no drawing and no DOM in it; step()
// advances one fixed tick and returns bit flags describing what happened.
import {
  BALL, CLOCK_SCALE, FIELD, GOAL_CELEBRATION_SECONDS,
  HALFTIME_GAME_SECONDS, HALFTIME_PAUSE_SECONDS, PLAYER, ROLES, TEAMS,
} from './config.js';
import { clamp, distance, normalize } from './geometry.js';
import { bounceTouchlines, dribbleBall, steerPlayer, stepBall, strikeBall, updateStamina } from './physics.js';
import { aiIntent, attackSign } from './ai.js';

export const EVENT_GOAL = 1;
export const EVENT_WHISTLE = 2;
export const EVENT_KICK = 4;
export const EVENT_SAVE = 8;

export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_HALFTIME = 'halftime';
export const PHASE_FULLTIME = 'fulltime';

const FULL_MATCH_SECONDS = 90 * 60;

function makePlayer(team, index) {
  return {
    team,
    number: index + 1,
    role: ROLES[index],
    name: TEAMS[team].short + ' ' + (index + 1),
    x: FIELD.cx,
    y: FIELD.cy,
    vx: 0,
    vy: 0,
    stamina: PLAYER.staminaMax,
    cooldown: 0,
  };
}

export function createWorld(random) {
  const players = [];
  for (let team = 0; team < 2; team += 1) {
    for (let index = 0; index < ROLES.length; index += 1) players.push(makePlayer(team, index));
  }
  const ball = { x: FIELD.cx, y: FIELD.cy, vx: 0, vy: 0, z: 0, vz: 0, lastTouch: -1 };

  const state = {
    players,
    ball,
    score: [0, 0],
    clock: 0,
    phase: PHASE_PLAY,
    phaseTimer: 0,
    goalTeam: -1,
    crowdCheer: 0,
    possession: -1,
    secondHalf: false,
    controlled: 4,
    aimX: FIELD.right,
    aimY: FIELD.cy,
    random,
  };

  /** Put everyone back in shape for a kickoff; `favoured` gets the first touch. */
  function resetKickoff(favoured = -1) {
    ball.x = FIELD.cx;
    ball.y = FIELD.cy;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
    ball.lastTouch = -1;
    for (const player of players) {
      const sign = attackSign(player.team);
      const side = player.number === 2 || player.number === 4 ? -1 : 1;
      if (player.role === 'keeper') {
        player.x = player.team === 0 ? FIELD.left + 24 : FIELD.right - 24;
        player.y = FIELD.cy;
      } else if (player.role === 'defender') {
        player.x = FIELD.cx - sign * 250;
        player.y = FIELD.cy + side * 140;
      } else {
        player.x = FIELD.cx - sign * (favoured === player.team ? 26 : 110);
        player.y = FIELD.cy + side * 78;
      }
      if (favoured === player.team && player.role === 'forward' && player.number === 5) {
        player.x = FIELD.cx - sign * 22;
        player.y = FIELD.cy;
      }
      player.vx = 0;
      player.vy = 0;
      player.stamina = Math.min(PLAYER.staminaMax, player.stamina + 40);
      player.cooldown = 0;
    }
    state.phase = PHASE_PLAY;
    state.phaseTimer = 0;
    state.possession = -1;
  }

  /** A full reset at the start of a match or a new game after full time. */
  function reset() {
    state.score[0] = 0;
    state.score[1] = 0;
    state.clock = 0;
    state.goalTeam = -1;
    state.crowdCheer = 0;
    state.secondHalf = false;
    state.controlled = 4;
    for (const player of players) player.stamina = PLAYER.staminaMax;
    resetKickoff(0);
  }

  function awardGoal(team) {
    state.score[team] += 1;
    state.goalTeam = team;
    state.crowdCheer = 1;
    state.phase = PHASE_GOAL;
    state.phaseTimer = GOAL_CELEBRATION_SECONDS;
    return EVENT_GOAL;
  }

  /** Restart from the touchline after the ball leaves the pitch. */
  function throwIn(team, x, y) {
    ball.x = clamp(x, FIELD.left + 16, FIELD.right - 16);
    ball.y = clamp(y, FIELD.top + 16, FIELD.bottom - 16);
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
    let nearest = null;
    let best = Infinity;
    for (const player of players) {
      if (player.team !== team) continue;
      const d = distance(player.x, player.y, ball.x, ball.y);
      if (d < best) { best = d; nearest = player; }
    }
    if (nearest) {
      const to = normalize(ball.x - nearest.x, ball.y - nearest.y);
      nearest.x = ball.x - to.x * 24;
      nearest.y = ball.y - to.y * 24;
    }
  }

  /** Try a kick with one of the controlled team's players. */
  function tryKick(player, aimX, aimY, power, loft) {
    if (player.cooldown > 0 || ball.z > 26) return 0;
    if (distance(player.x, player.y, ball.x, ball.y) > 30) return 0;
    strikeBall(ball, player.x, player.y, aimX, aimY, power, loft);
    player.cooldown = PLAYER.kickCooldown;
    ball.lastTouch = player.team;
    state.possession = player.team;
    return EVENT_KICK;
  }

  /** Cycle the human's selected outfield player. */
  function switchPlayer(direction) {
    let next = state.controlled;
    for (let step = 0; step < 4; step += 1) {
      next = ((next - 1 + direction + 4) % 4) + 1;
      if (next !== 0) break;
    }
    state.controlled = next;
  }

  /**
   * Advance one fixed tick. `input` is { moveX, moveY, sprint, kick, softKick, switchPlayer,
   * aimX, aimY } from input.js; AI players ignore it.
   */
  function step(dt, input) {
    let events = 0;
    if (state.phase === PHASE_FULLTIME) return events;

    if (state.phase === PHASE_GOAL || state.phase === PHASE_HALFTIME) {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        if (state.phase === PHASE_GOAL) {
          const conceding = state.goalTeam === 0 ? 1 : 0;
          resetKickoff(conceding);
        } else {
          state.secondHalf = true;
          resetKickoff(1);
        }
      }
      return events;
    }

    state.clock = Math.min(FULL_MATCH_SECONDS, state.clock + CLOCK_SCALE * dt);
    state.crowdCheer = Math.max(0, state.crowdCheer - dt * 0.42);
    if (input.switchPlayer) switchPlayer(input.switchPlayer);

    const human = players[state.controlled];
    for (const player of players) {
      if (player.cooldown > 0) player.cooldown = Math.max(0, player.cooldown - dt);
      let moveX = 0;
      let moveY = 0;
      let sprint = false;
      let kickIntent = null;

      if (player === human) {
        moveX = input.moveX || 0;
        moveY = input.moveY || 0;
        sprint = Boolean(input.sprint);
        const aimX = input.aimX ?? FIELD.right;
        const aimY = input.aimY ?? FIELD.cy;
        state.aimX = aimX;
        state.aimY = aimY;
        if (input.kick) {
          kickIntent = { aimX, aimY, power: BALL.shotSpeed, loft: BALL.liftSpeed };
        } else if (input.softKick) {
          kickIntent = { aimX, aimY, power: BALL.passSpeed, loft: 0 };
        }
      } else {
        const intent = aiIntent(state, player);
        moveX = intent.moveX;
        moveY = intent.moveY;
        sprint = intent.sprint;
        if (intent.kick) {
          kickIntent = { aimX: intent.aimX, aimY: intent.aimY, power: intent.power, loft: intent.loft };
        }
      }

      steerPlayer(player, moveX, moveY, sprint, dt);
      updateStamina(player, sprint, Math.hypot(moveX, moveY) > 0.1, dt);
      if (kickIntent) {
        events |= tryKick(player, kickIntent.aimX, kickIntent.aimY, kickIntent.power, kickIntent.loft);
      }
    }

    stepBall(ball, dt);
    bounceTouchlines(ball);

    // Dribbling: the closest player keeps the ball at their feet when it is slow.
    let nearest = null;
    let nearestDist = Infinity;
    for (const player of players) {
      const d = distance(player.x, player.y, ball.x, ball.y);
      if (d < nearestDist) { nearestDist = d; nearest = player; }
    }
    if (nearest && nearestDist < PLAYER.dribbleReach + 8 && ball.z < 12 && Math.hypot(ball.vx, ball.vy) < 260) {
      dribbleBall(ball, nearest, dt);
      state.possession = nearest.team;
    }

    // Goal line and touchline decisions.
    const inMouth = Math.abs(ball.y - FIELD.cy) < FIELD.goalHalf - BALL.radius;
    if (ball.x > FIELD.right + BALL.goalLineGrace && inMouth) {
      events |= awardGoal(0);
      return events;
    }
    if (ball.x < FIELD.left - BALL.goalLineGrace && inMouth) {
      events |= awardGoal(1);
      return events;
    }
    if (ball.x > FIELD.right + BALL.goalLineGrace || ball.x < FIELD.left - BALL.goalLineGrace) {
      const team = ball.lastTouch === 0 ? 1 : 0;
      throwIn(team, clamp(ball.x, FIELD.left + 20, FIELD.right - 20), ball.y);
    }

    if (!state.secondHalf && state.clock >= HALFTIME_GAME_SECONDS && state.phase === PHASE_PLAY) {
      state.phase = PHASE_HALFTIME;
      state.phaseTimer = HALFTIME_PAUSE_SECONDS;
      events |= EVENT_WHISTLE;
    }
    if (state.clock >= FULL_MATCH_SECONDS) {
      state.phase = PHASE_FULLTIME;
      events |= EVENT_WHISTLE;
    }
    return events;
  }

  reset();
  return { state, reset, resetKickoff, awardGoal, step, switchPlayer, tryKick };
}
