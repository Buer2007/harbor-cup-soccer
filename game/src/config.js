// Harbor Cup Soccer - all dimensions, rules, timings and colours in one place.
// The logical pitch is 1280x720; the renderer scales it to any desktop window.

export const FIELD = {
  left: 74,
  top: 104,
  right: 1206,
  bottom: 662,
  get width() { return this.right - this.left; },
  get height() { return this.bottom - this.top; },
  get cx() { return (this.left + this.right) / 2; },
  get cy() { return (this.top + this.bottom) / 2; },
  goalHalf: 62,      // half the width of a goal mouth
  goalDepth: 30,     // how far the net extends behind the goal line
};

export const STEP = 1 / 60;

// A match lasts three real minutes, shown as a conventional ninety-minute clock.
export const MATCH_SECONDS = 180;
export const CLOCK_SCALE = (90 * 60) / MATCH_SECONDS;
export const HALFTIME_GAME_SECONDS = 45 * 60;

export const TEAMS = [
  {
    id: 0,
    name: 'Azure Anchors',
    short: 'AZU',
    kit: '#2f7fd1',
    trim: '#e6f2ff',
    shorts: '#163a5e',
    keeper: '#f4c44b',
  },
  {
    id: 1,
    name: 'Crimson Pilots',
    short: 'CRP',
    kit: '#cf4b52',
    trim: '#ffe6e6',
    shorts: '#5e2026',
    keeper: '#5ad3a0',
  },
];

export const ROLES = ['keeper', 'defender', 'defender', 'forward', 'forward'];

export const PLAYER = {
  radius: 13,
  walkSpeed: 174,
  sprintSpeed: 252,
  acceleration: 1050,
  staminaMax: 100,
  sprintDrain: 24,
  staminaRecover: 13,
  kickCooldown: 0.32,
  dribbleReach: 24,
  keeperReach: 30,
};

export const BALL = {
  radius: 7,
  groundFriction: 0.986,
  airFriction: 0.996,
  restitution: 0.52,
  maxSpeed: 860,
  passSpeed: 330,
  shotSpeed: 610,
  liftSpeed: 210,
  gravity: 760,
  goalLineGrace: 6,
};

export const PALETTE = {
  backdrop: '#0c1a14',
  stand: '#16251d',
  grass: '#2f7d4f',
  stripeLight: '#34875a',
  stripeDark: '#2b7147',
  chalk: '#f3f8f3',
  chalkSoft: 'rgba(243,248,243,0.55)',
  panel: 'rgba(9, 22, 16, 0.88)',
  panelEdge: 'rgba(243,248,243,0.22)',
  text: '#f4f8f4',
  muted: '#a9beb0',
  accent: '#f4c95c',
  crowdA: '#e8c04a',
  crowdB: '#d95d5d',
  crowdC: '#5aa9e6',
  crowdD: '#edecea',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const GOAL_CELEBRATION_SECONDS = 2.4;
export const HALFTIME_PAUSE_SECONDS = 2.6;
export const MAX_FRAME = 0.25;
