// Neon Cup — config.js
// One job: every tunable number of the match, in one place.

export const MATCH_SECONDS = 120;
export const PITCH = { x: 64, y: 24, w: 1152, h: 552 };
export const GOAL = { halfHeight: 78, depth: 26 };
export const TEAMS = {
  cyan: { name: 'CYAN', color: '#22d3ee', dark: '#0e7490', goalX: 'left' },
  pink: { name: 'MAGENTA', color: '#f472b6', dark: '#be185d', goalX: 'right' },
};
export const PLAYER = {
  radius: 15,
  walkSpeed: 245,
  sprintSpeed: 335,
  accel: 2600,
  staminaMax: 100,
  sprintDrain: 34,
  staminaRegen: 22,
};
export const BALL = {
  radius: 10,
  friction: 0.4, // per-second velocity damping factor, applied as exp decay
  maxSpeed: 920,
  dribblePush: 300,
  passSpeed: 520,
  shotSpeed: 780,
};
export const AI = {
  pressRadius: 170,
  supportOffset: 120,
  gkReaction: 0.9,
  passCooldownSec: 2.4,
  shootRange: 330,
};
