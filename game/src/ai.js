// Team tactics for every player the human is not steering. Each call returns a
// movement vector and, when the player is on the ball, a kick with an aim point.
// Team 0 attacks the right goal; team 1 attacks the left goal.
import { BALL, FIELD, PLAYER } from './config.js';
import { distance, normalize } from './geometry.js';

export function attackSign(team) {
  return team === 0 ? 1 : -1;
}

export function goalCentre(team) {
  return team === 0
    ? { x: FIELD.right + BALL.goalLineGrace, y: FIELD.cy }
    : { x: FIELD.left - BALL.goalLineGrace, y: FIELD.cy };
}

function ownGoalX(team) {
  return team === 0 ? FIELD.left : FIELD.right;
}

/** The non-keeper on this team closest to the ball; only that player actively presses. */
function nearestChaser(world, team) {
  let best = null;
  let bestDist = Infinity;
  for (const player of world.players) {
    if (player.team !== team || player.role === 'keeper') continue;
    const d = distance(player.x, player.y, world.ball.x, world.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

/** Choose a teammate in front of the ball with room around them. */
function pickPass(world, player) {
  const sign = attackSign(player.team);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.players) {
    if (mate.team !== player.team || mate === player || mate.role === 'keeper') continue;
    const forward = (mate.x - player.x) * sign;
    const room = nearestOpponent(world, mate);
    const score = forward * 0.6 + room * 0.22 - distance(player.x, player.y, mate.x, mate.y) * 0.18;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function nearestOpponent(world, player) {
  let closest = Infinity;
  for (const other of world.players) {
    if (other.team === player.team) continue;
    const d = distance(player.x, player.y, other.x, other.y);
    if (d < closest) closest = d;
  }
  return closest;
}

/** A formation anchor for a role, shifted gently toward the ball. */
function anchorFor(player, world) {
  const sign = attackSign(player.team);
  const ballBias = (world.ball.x - FIELD.cx) / FIELD.width;
  if (player.role === 'keeper') {
    const line = ownGoalX(player.team) + sign * 22;
    return { x: line, y: world.ball.y };
  }
  if (player.role === 'defender') {
    const side = player.number === 2 ? -1 : 1;
    const baseX = FIELD.cx - sign * 230 + ballBias * 70;
    return { x: baseX, y: FIELD.cy + side * 132 + (world.ball.y - FIELD.cy) * 0.28 };
  }
  const side = player.number === 4 ? -1 : 1;
  const baseX = FIELD.cx + sign * 170 + ballBias * 90;
  return { x: baseX, y: FIELD.cy + side * 112 + (world.ball.y - FIELD.cy) * 0.34 };
}

/**
 * Decide what one AI player wants to do this step.
 * Returns { moveX, moveY, sprint, kick, aimX, aimY, power, loft }.
 */
export function aiIntent(world, player) {
  const ball = world.ball;
  const sign = attackSign(player.team);
  const goal = goalCentre(player.team);
  const ballDist = distance(player.x, player.y, ball.x, ball.y);
  const chaser = nearestChaser(world, player.team);
  const intent = { moveX: 0, moveY: 0, sprint: false, kick: false, aimX: goal.x, aimY: goal.y, power: BALL.passSpeed, loft: 0 };

  // The keeper guards the mouth of the goal and rushes out only for a close ball.
  if (player.role === 'keeper') {
    const line = ownGoalX(player.team) + sign * 20;
    const rush = ballDist < 118 && sign * (ball.x - line) < 0;
    const targetX = rush ? ball.x : line;
    const targetY = Math.max(FIELD.cy - FIELD.goalHalf + 10, Math.min(FIELD.cy + FIELD.goalHalf - 10, ball.y));
    const to = normalize(targetX - player.x, targetY - player.y);
    intent.moveX = to.x;
    intent.moveY = to.y;
    if (ballDist < PLAYER.keeperReach && player.cooldown <= 0) {
      intent.kick = true;
      intent.aimX = FIELD.cx + sign * 200;
      intent.aimY = FIELD.cy + (world.random() - 0.5) * 200;
      intent.power = BALL.passSpeed * 1.1;
    }
    return intent;
  }

  const anchor = anchorFor(player, world);
  const isChaser = chaser === player;
  let targetX = anchor.x;
  let targetY = anchor.y;

  if (isChaser) {
    // Approach behind the ball so the first touch goes toward the opponent's goal.
    const behind = normalize(ball.x - goal.x, ball.y - goal.y);
    targetX = ball.x + behind.x * 18;
    targetY = ball.y + behind.y * 18;
    intent.sprint = ballDist > 90 && player.stamina > 26;
  } else if (player.role === 'forward') {
    // Off-ball forwards pull toward the goal when the ball is in the attacking half.
    if (sign * (ball.x - FIELD.cx) > 20) {
      targetX += sign * 80;
      targetY = FIELD.cy + (player.number === 4 ? -70 : 70);
    }
    intent.sprint = player.stamina > 55 && sign * (ball.x - player.x) > 180;
  }

  const to = normalize(targetX - player.x, targetY - player.y);
  intent.moveX = to.x;
  intent.moveY = to.y;

  // On the ball: shoot when close enough, otherwise find a teammate or clear.
  if (ballDist < 26 && player.cooldown <= 0 && ball.z < 18) {
    const goalDist = distance(player.x, player.y, goal.x, goal.y);
    const pass = pickPass(world, player);
    if (goalDist < 330 && world.random() < 0.72) {
      intent.kick = true;
      intent.aimX = goal.x + (world.random() - 0.5) * 34;
      intent.aimY = goal.y + (world.random() - 0.5) * (FIELD.goalHalf * 1.3);
      intent.power = BALL.shotSpeed;
      intent.loft = BALL.liftSpeed * (0.55 + world.random() * 0.35);
    } else if (pass && world.random() < 0.78) {
      intent.kick = true;
      intent.aimX = pass.x + pass.vx * 0.18;
      intent.aimY = pass.y + pass.vy * 0.18;
      intent.power = BALL.passSpeed * (0.8 + world.random() * 0.4);
    } else {
      intent.kick = true;
      intent.aimX = goal.x;
      intent.aimY = FIELD.cy + (world.random() - 0.5) * 260;
      intent.power = BALL.passSpeed * 1.15;
    }
  }
  return intent;
}
