// Drawing only. The 1280x720 logical pitch is scaled to the window and centred;
// all game state comes in as an argument and nothing here changes the simulation.
import { BALL, FIELD, PALETTE, PLAYER, TEAMS } from './config.js';

function makeFonts() {
  const cache = new Map();
  return function font(size, weight = '400') {
    const key = `${weight} ${size}`;
    if (!cache.has(key)) cache.set(key, `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`);
    return cache.get(key);
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const font = makeFonts();
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    view.scale = Math.min(canvas.width / 1280, canvas.height / 720);
    view.x = (canvas.width - 1280 * view.scale) / 2;
    view.y = (canvas.height - 720 * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'center', weight = '400') {
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  }

  function drawStands(state, time) {
    ctx.fillStyle = PALETTE.stand;
    ctx.fillRect(0, 22, 1280, 72);
    ctx.fillRect(0, 668, 1280, 66);
    const cheer = state.crowdCheer;
    const colors = [PALETTE.crowdA, PALETTE.crowdB, PALETTE.crowdC, PALETTE.crowdD];
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 64; col += 1) {
        const seed = row * 64 + col;
        const x = 18 + col * 20 + (row % 2) * 8;
        const wave = Math.sin(time * 2.4 + seed * 0.7) * (1.2 + cheer * 5);
        const yTop = 42 + row * 17 - wave;
        const yBottom = 682 + row * 17 + wave;
        ctx.fillStyle = colors[(seed * 7 + Math.floor(time * 0.4)) % colors.length];
        ctx.globalAlpha = 0.55 + (seed % 5) * 0.08;
        ctx.beginPath();
        ctx.arc(x, yTop, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, yBottom, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawGoal(team) {
    const left = team === 1;
    const lineX = left ? FIELD.left : FIELD.right;
    const backX = left ? FIELD.left - FIELD.goalDepth : FIELD.right + FIELD.goalDepth;
    const top = FIELD.cy - FIELD.goalHalf;
    const bottom = FIELD.cy + FIELD.goalHalf;
    ctx.fillStyle = 'rgba(240,248,244,0.13)';
    ctx.fillRect(Math.min(lineX, backX), top, FIELD.goalDepth, FIELD.goalHalf * 2);
    ctx.strokeStyle = 'rgba(240,248,244,0.32)';
    ctx.lineWidth = 1;
    for (let y = top + 12; y < bottom; y += 12) {
      ctx.beginPath();
      ctx.moveTo(Math.min(lineX, backX), y);
      ctx.lineTo(Math.max(lineX, backX), y);
      ctx.stroke();
    }
    for (let x = Math.min(lineX, backX) + 10; x < Math.max(lineX, backX); x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.chalk;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lineX, top);
    ctx.lineTo(backX, top);
    ctx.lineTo(backX, bottom);
    ctx.lineTo(lineX, bottom);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  function drawPitch() {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(FIELD.left, FIELD.top, FIELD.width, FIELD.height);
    const stripes = 10;
    const stripeWidth = FIELD.width / stripes;
    ctx.fillStyle = PALETTE.stripeLight;
    for (let i = 0; i < stripes; i += 2) {
      ctx.fillRect(FIELD.left + i * stripeWidth, FIELD.top, stripeWidth, FIELD.height);
    }
    ctx.fillStyle = 'rgba(10,40,20,0.12)';
    for (let i = 0; i < stripes; i += 4) {
      ctx.fillRect(FIELD.left + i * stripeWidth, FIELD.top, stripeWidth * 0.14, FIELD.height);
    }

    ctx.strokeStyle = PALETTE.chalk;
    ctx.lineWidth = 3;
    ctx.strokeRect(FIELD.left, FIELD.top, FIELD.width, FIELD.height);
    ctx.beginPath();
    ctx.moveTo(FIELD.cx, FIELD.top);
    ctx.lineTo(FIELD.cx, FIELD.bottom);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(FIELD.cx, FIELD.cy, 84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.chalk;
    ctx.beginPath();
    ctx.arc(FIELD.cx, FIELD.cy, 4, 0, Math.PI * 2);
    ctx.fill();

    const boxH = 286;
    const boxW = 182;
    ctx.strokeRect(FIELD.left, FIELD.cy - boxH / 2, boxW, boxH);
    ctx.strokeRect(FIELD.right - boxW, FIELD.cy - boxH / 2, boxW, boxH);
    const smallH = 154;
    const smallW = 72;
    ctx.strokeRect(FIELD.left, FIELD.cy - smallH / 2, smallW, smallH);
    ctx.strokeRect(FIELD.right - smallW, FIELD.cy - smallH / 2, smallW, smallH);

    ctx.beginPath();
    ctx.arc(FIELD.left + 128, FIELD.cy, 4, 0, Math.PI * 2);
    ctx.arc(FIELD.right - 128, FIELD.cy, 4, 0, Math.PI * 2);
    ctx.fill();

    const corners = [
      [FIELD.left, FIELD.top, 0, Math.PI / 2],
      [FIELD.left, FIELD.bottom, -Math.PI / 2, 0],
      [FIELD.right, FIELD.top, Math.PI / 2, Math.PI],
      [FIELD.right, FIELD.bottom, Math.PI, Math.PI * 1.5],
    ];
    ctx.beginPath();
    for (const [x, y, a0, a1] of corners) {
      ctx.moveTo(x + Math.cos(a0) * 15, y + Math.sin(a0) * 15);
      ctx.arc(x, y, 15, a0, a1);
    }
    ctx.stroke();

    drawGoal(0);
    drawGoal(1);
  }

  function drawPlayers(state) {
    for (const player of state.players) {
      const team = TEAMS[player.team];
      const color = player.role === 'keeper' ? team.keeper : team.kit;
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.beginPath();
      ctx.ellipse(player.x + 2, player.y + 7, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = player.role === 'keeper' ? team.trim : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (Math.hypot(player.vx, player.vy) > 12) {
        const angle = Math.atan2(player.vy, player.vx);
        ctx.strokeStyle = team.trim;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(player.x + Math.cos(angle) * 5, player.y + Math.sin(angle) * 5);
        ctx.lineTo(player.x + Math.cos(angle) * 13, player.y + Math.sin(angle) * 13);
        ctx.stroke();
      }

      text(String(player.number), player.x, player.y + 0.5, 12, '#ffffff', 'center', '700');

      if (player.team === 0 && player === state.players[state.controlled]) {
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x, player.y, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = PALETTE.accent;
        ctx.beginPath();
        ctx.moveTo(player.x, player.y - 28);
        ctx.lineTo(player.x - 6, player.y - 36);
        ctx.lineTo(player.x + 6, player.y - 36);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    const lift = ball.z * 0.42;
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(ball.x + 3 + lift * 0.3, ball.y + 5 + lift * 0.2, 8 + lift * 0.1, 4 + lift * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    const y = ball.y - lift;
    ctx.fillStyle = '#fbfcfa';
    ctx.beginPath();
    ctx.arc(ball.x, y, BALL.radius + lift * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b3a31';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#2b3a31';
    ctx.beginPath();
    ctx.arc(ball.x - 2, y - 1, 2.1, 0, Math.PI * 2);
    ctx.arc(ball.x + 3, y + 2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAim(state) {
    const hero = state.players[state.controlled];
    if (state.phase !== 'play') return;
    const dx = state.aimX - hero.x;
    const dy = state.aimY - hero.y;
    const len = Math.hypot(dx, dy);
    if (len < 30) return;
    const ux = dx / len;
    const uy = dy / len;
    ctx.strokeStyle = 'rgba(244,201,92,0.42)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(hero.x + ux * 26, hero.y + uy * 26);
    ctx.lineTo(hero.x + ux * 96, hero.y + uy * 96);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /** Paint one frame: stands, pitch, players, ball and the current celebration. */
  function draw(state, time) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawStands(state, time);
    drawPitch();
    drawAim(state);
    drawPlayers(state);
    drawBall(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, font, text, ctx };
}
