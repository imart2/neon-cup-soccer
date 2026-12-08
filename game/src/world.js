// Neon Cup — world.js
// One job: the match state — teams, players, ball, score, clock, events.

import { MATCH_SECONDS, PITCH, GOAL, PLAYER } from './config.js';

export function makePlayer(team, role, homeX, homeY, number) {
  return {
    team, role, number,
    x: homeX, y: homeY, homeX, homeY,
    vx: 0, vy: 0,
    stamina: PLAYER.staminaMax,
    hasBall: false,
    kickCooldown: 0,
  };
}

// Formation spots are fractions of the pitch, from the team's own left.
// Cyan attacks to the right, Magenta attacks to the left.
function formationSpots(team) {
  const { x, y, w, h } = PITCH;
  const dir = team === 'cyan' ? 1 : -1;
  const fx = (f) => x + (team === 'cyan' ? f : 1 - f) * w;
  const fy = (f) => y + f * h;
  return [
    { role: 'GK', x: fx(0.03), y: fy(0.5) },
    { role: 'DEF', x: fx(0.24), y: fy(0.24) },
    { role: 'DEF', x: fx(0.24), y: fy(0.76) },
    { role: 'MID', x: fx(0.48), y: fy(0.38) },
    { role: 'FWD', x: fx(0.62), y: fy(0.62) },
  ].map((s, i) => makePlayer(team, s.role, s.x, s.y, i + 1));
}

export function createWorld() {
  return {
    state: 'ready', // ready | play | goal | ended
    clock: MATCH_SECONDS,
    score: { cyan: 0, pink: 0 },
    players: [...formationSpots('cyan'), ...formationSpots('pink')],
    ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0, z: 0, vz: 0 },
    controlledIndex: 3, // nearest cyan outfield player to the ball
    goalTimer: 0,
    goalScorer: null,
    crowdExcite: 0,
    events: ['Kickoff — CYAN to start'],
    shotCount: { cyan: 0, pink: 0 },
    passCount: { cyan: 0, pink: 0 },
    passFlash: null, // {x, y, t} — fading ring where the last pass is headed
    aimX: null, aimY: null, // pointer position, for the shot aim guide
    aimHold: 0, // seconds the aim line lingers after a shot
  };
}

export function resetKickoff(world, concedingTeam) {
  const spots = [...formationSpots('cyan'), ...formationSpots('pink')];
  world.players.forEach((p, i) => {
    p.x = spots[i].x; p.y = spots[i].y;
    p.homeX = spots[i].homeX; p.homeY = spots[i].homeY;
    p.vx = 0; p.vy = 0; p.hasBall = false; p.kickCooldown = 0;
  });
  world.ball.x = PITCH.x + PITCH.w / 2;
  world.ball.y = PITCH.y + PITCH.h / 2;
  world.ball.vx = 0; world.ball.vy = 0; world.ball.z = 0; world.ball.vz = 0;
  world.goalTimer = 0;
  world.goalScorer = null;
  // The team that conceded kicks off.
  world.controlledIndex = concedingTeam === 'pink' ? 3 : 3;
  world.state = 'play';
}

export function addEvent(world, text) {
  world.events.unshift(text);
  if (world.events.length > 3) world.events.length = 3;
}

export function goalMouthY() {
  const cy = PITCH.y + PITCH.h / 2;
  return { top: cy - GOAL.halfHeight, bottom: cy + GOAL.halfHeight, cy };
}
