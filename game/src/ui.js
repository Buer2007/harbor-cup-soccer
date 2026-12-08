// The scoreboard, clock, stamina gauge, overlays and menu panels. Drawn on top of
// the pitch through the renderer's 2D context; it never touches the simulation.
import { FIELD, PALETTE, TEAMS } from './config.js';
import { formatClock } from './geometry.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_HALFTIME } from './world.js';

function text(ctx, font, value, x, y, size, color, align = 'center', weight = '400') {
  ctx.font = font(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function roundedRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundedRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The permanent score strip at the top of the pitch. */
function drawScoreboard(ctx, font, state) {
  panel(ctx, 384, 6, 512, 70);
  text(ctx, font, TEAMS[0].short, 412, 30, 21, TEAMS[0].kit, 'left', '700');
  text(ctx, font, TEAMS[1].short, 868, 30, 21, TEAMS[1].kit, 'right', '700');
  const score = `${state.score[0]}   -   ${state.score[1]}`;
  text(ctx, font, score, 640, 31, 36, PALETTE.text, 'center', '800');
  const half = state.secondHalf ? '2ND HALF' : '1ST HALF';
  text(ctx, font, `${formatClock(state.clock)}  ·  ${half}`, 640, 60, 16, PALETTE.accent, 'center', '600');
}

/** Stamina for the currently selected player, plus a compact controls reminder. */
function drawHud(ctx, font, state) {
  const hero = state.players[state.controlled];
  const x = 84;
  const y = 42;
  text(ctx, font, 'STAMINA', x, y - 14, 13, PALETTE.muted, 'left', '700');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundedRect(ctx, x, y, 160, 10, 5);
  ctx.fill();
  const ratio = Math.max(0, Math.min(1, hero.stamina / 100));
  ctx.fillStyle = ratio > 0.3 ? PALETTE.accent : '#d95d5d';
  roundedRect(ctx, x, y, Math.max(4, 160 * ratio), 10, 5);
  ctx.fill();
  text(ctx, font, 'WASD / ARROWS MOVE   ·   SHIFT SPRINT   ·   SPACE SHOOT   ·   K PASS   ·   Q/E SWITCH   ·   P PAUSE',
    640, 710, 13, PALETTE.muted, 'center', '600');
}

/** A largeGOAL! or HALF TIME flash on the pitch itself. */
function drawPhaseBanner(ctx, font, state, time) {
  if (state.phase === PHASE_GOAL) {
    const pulse = 1 + Math.sin(time * 7) * 0.05;
    ctx.save();
    ctx.translate(FIELD.cx, FIELD.cy - 40);
    ctx.scale(pulse, pulse);
    text(ctx, font, 'GOAL!', 0, 0, 86, PALETTE.accent, 'center', '800');
    const name = state.goalTeam === 0 ? TEAMS[0].name : TEAMS[1].name;
    text(ctx, font, name.toUpperCase(), 0, 62, 26, PALETTE.text, 'center', '700');
    ctx.restore();
  } else if (state.phase === PHASE_HALFTIME) {
    panel(ctx, FIELD.cx - 200, FIELD.cy - 56, 400, 112);
    text(ctx, font, 'HALF TIME', FIELD.cx, FIELD.cy - 14, 44, PALETTE.text, 'center', '800');
    text(ctx, font, `${TEAMS[0].short} ${state.score[0]}  -  ${state.score[1]} ${TEAMS[1].short}`, FIELD.cx, FIELD.cy + 30, 22, PALETTE.accent, 'center', '700');
  }
}

/** Title, pause and full-time dialogs. */
function drawScreenPanel(ctx, font, screen, state) {
  if (screen === 'play') return;
  if (screen === 'title') {
    panel(ctx, 330, 176, 620, 366);
    text(ctx, font, 'HARBOR CUP', 640, 240, 62, PALETTE.text, 'center', '800');
    text(ctx, font, 'FIVE-A-SIDE CHAMPIONSHIP', 640, 290, 20, PALETTE.accent, 'center', '700');
    text(ctx, font, `${TEAMS[0].name}   vs   ${TEAMS[1].name}`, 640, 344, 24, PALETTE.text, 'center', '600');
    text(ctx, font, 'Move with WASD or the arrow keys. Aim with the mouse.', 640, 396, 17, PALETTE.muted, 'center');
    text(ctx, font, 'Space shoots, K passes, Shift sprints, Q/E switch player.', 640, 424, 17, PALETTE.muted, 'center');
    text(ctx, font, 'Press Space or click to kick off', 640, 493, 24, PALETTE.accent, 'center', '700');
  } else if (screen === 'paused') {
    panel(ctx, 440, 270, 400, 176);
    text(ctx, font, 'PAUSED', 640, 324, 48, PALETTE.text, 'center', '800');
    text(ctx, font, 'Press P to resume', 640, 390, 22, PALETTE.accent, 'center', '700');
  } else if (screen === 'fulltime') {
    const winner = state.score[0] > state.score[1] ? TEAMS[0].name
      : state.score[1] > state.score[0] ? TEAMS[1].name : 'A draw';
    panel(ctx, 360, 190, 560, 338);
    text(ctx, font, 'FULL TIME', 640, 252, 56, PALETTE.text, 'center', '800');
    text(ctx, font, `${TEAMS[0].name}  ${state.score[0]}  -  ${state.score[1]}  ${TEAMS[1].name}`, 640, 324, 24, PALETTE.text, 'center', '700');
    text(ctx, font, winner === 'A draw' ? 'The points are shared.' : `${winner} take the cup.`, 640, 376, 24, PALETTE.accent, 'center', '700');
    text(ctx, font, 'Press Space or click to play again', 640, 464, 22, PALETTE.muted, 'center', '600');
  }
}

/** Paint every overlay for one frame. */
export function drawUI(ctx, font, state, screen, time) {
  drawScoreboard(ctx, font, state);
  drawHud(ctx, font, state);
  drawPhaseBanner(ctx, font, state, time);
  drawScreenPanel(ctx, font, screen, state);
}
