// Pure motion helpers: steering a player and integrating the ball. The world
// owns the state; nothing in this file keeps any between calls.
import { BALL, FIELD, PLAYER } from './config.js';
import { clamp, normalize } from './geometry.js';

/** Ease a player's velocity toward the requested direction at a fixed acceleration. */
export function steerPlayer(player, wantX, wantY, sprinting, dt) {
  const unit = normalize(wantX, wantY);
  const top = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  const targetVx = unit.x * top;
  const targetVy = unit.y * top;
  const dvx = targetVx - player.vx;
  const dvy = targetVy - player.vy;
  const dlen = Math.hypot(dvx, dvy);
  const change = Math.min(dlen, PLAYER.acceleration * dt);
  if (dlen > 1e-6) {
    player.vx += (dvx / dlen) * change;
    player.vy += (dvy / dlen) * change;
  }
  player.x = clamp(player.x + player.vx * dt, FIELD.left + PLAYER.radius, FIELD.right - PLAYER.radius);
  player.y = clamp(player.y + player.vy * dt, FIELD.top + PLAYER.radius, FIELD.bottom - PLAYER.radius);
}

/** Drain or refill a player's stamina from the sprint flag. */
export function updateStamina(player, sprinting, moving, dt) {
  if (sprinting && moving) {
    player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrain * dt);
  } else {
    player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRecover * dt);
  }
}

/** Integrate one ball step: ground roll, lofted flight, air drag and bounce. */
export function stepBall(ball, dt) {
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= BALL.gravity * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (ball.vz < -40) {
        ball.vz = -ball.vz * BALL.restitution;
      } else {
        ball.vz = 0;
      }
      ball.vx *= 0.86;
      ball.vy *= 0.86;
    }
    const drag = BALL.airFriction;
    ball.vx *= drag;
    ball.vy *= drag;
  } else {
    const drag = BALL.groundFriction;
    ball.vx *= drag;
    ball.vy *= drag;
    if (Math.abs(ball.vx) < 2) ball.vx = 0;
    if (Math.abs(ball.vy) < 2) ball.vy = 0;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
}

/** Bounce the ball off the top and bottom touchlines; goal mouths are handled by the world. */
export function bounceTouchlines(ball) {
  if (ball.y < FIELD.top + BALL.radius) {
    ball.y = FIELD.top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * BALL.restitution;
  } else if (ball.y > FIELD.bottom - BALL.radius) {
    ball.y = FIELD.bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * BALL.restitution;
  }
}

/** Give the ball an impulse from a player's kick, with a little loft on a shot. */
export function strikeBall(ball, fromX, fromY, aimX, aimY, power, loft) {
  const unit = normalize(aimX - fromX, aimY - fromY);
  ball.vx = unit.x * power;
  ball.vy = unit.y * power;
  if (loft > 0) ball.vz = loft;
}

/** Nudge the ball along with a dribbling player, keeping it just in front of the feet. */
export function dribbleBall(ball, player, dt) {
  const speed = Math.hypot(player.vx, player.vy);
  if (speed < 4) return;
  const unit = normalize(player.vx, player.vy);
  const targetX = player.x + unit.x * PLAYER.dribbleReach;
  const targetY = player.y + unit.y * PLAYER.dribbleReach;
  const follow = Math.min(1, 9 * dt);
  ball.x += (targetX - ball.x) * follow;
  ball.y += (targetY - ball.y) * follow;
  ball.vx = unit.x * speed * 0.55;
  ball.vy = unit.y * speed * 0.55;
}
