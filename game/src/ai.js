// Neon Cup — ai.js
// One job: move every player the human is not controlling —
// pressing, support runs, goalkeeping, and simple shooting decisions.

import { PITCH, AI } from './config.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }

// Where an outfield player should stand when their team does not have the ball.
function defensiveSpot(p, ball, teamAttackX) {
  const { x, y, w, h } = PITCH;
  const f = teamAttackX === 'right' ? 1 : -1;
  const hx = p.homeX, hy = p.homeY;
  const pull = 0.35;
  return {
    x: clamp(hx + (ball.x - (x + w / 2)) * pull * 0.4, x + 30, x + w - 30),
    y: clamp(hy + (ball.y - (y + h / 2)) * pull * 0.45, y + 30, y + h - 30),
  };
}

// Where a teammate should stand to offer a pass.
function supportSpot(p, ball) {
  const ahead = p.team === 'cyan' ? 1 : -1;
  return {
    x: clamp(ball.x + ahead * AI.supportOffset, PITCH.x + 40, PITCH.x + PITCH.w - 40),
    y: clamp(p.homeY * 0.6 + ball.y * 0.4, PITCH.y + 40, PITCH.y + PITCH.h - 40),
  };
}

// Move a player toward a target at walk speed. Returns nothing; mutates velocity.
export function steerToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  p.vx += (dx / d) * 2600 * dt;
  p.vy += (dy / d) * 2600 * dt;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > speed) { p.vx = (p.vx / sp) * speed; p.vy = (p.vy / sp) * speed; }
}

export function updateAI(world, dt, onShoot, onPass) {
  const { ball, players } = world;
  const ballTeam = ballOwnerTeam(world);
  players.forEach((p, i) => {
    if (i === world.controlledIndex) return; // human's player
    if (p.role === 'GK') return updateGoalkeeper(world, p, dt);
    const hasBall = ballTeam === p.team;
    if (hasBall && nearestToBall(world, p.team) === p) {
      // Ball carrier: dribble toward the enemy goal, shoot when close,
      // or slip a pass to an open teammate when pressed.
      const goalX = p.team === 'cyan' ? PITCH.x + PITCH.w : PITCH.x;
      const goalY = PITCH.y + PITCH.h / 2;
      const dGoal = dist(p.x, p.y, goalX, goalY);
      if (p.kickCooldown <= 0) {
        if (dGoal < AI.shootRange) {
          onShoot(p, goalX, goalY + (Math.random() - 0.5) * 60);
          return;
        }
        const target = aiPassDecision(world, p);
        if (target) {
          onPass(p, target);
          return;
        }
      }
      steerToward(p, goalX, goalY + (p.y - goalY) * 0.3, 225, dt);
    } else if (ballTeam === p.team) {
      const s = supportSpot(p, ball);
      steerToward(p, s.x, s.y, 200, dt);
    } else {
      // Pressing: nearest two chase the ball, the rest hold shape.
      const dBall = dist(p.x, p.y, ball.x, ball.y);
      const rank = pressRank(world, p);
      if (rank < 2 && dBall < 420) {
        steerToward(p, ball.x, ball.y, 235, dt);
      } else {
        const s = defensiveSpot(p, ball, p.team === 'cyan' ? 'right' : 'left');
        steerToward(p, s.x, s.y, 190, dt);
      }
    }
  });
}

// The ball carrier passes when an opponent is closing in and a teammate
// is open further up the pitch; otherwise it keeps dribbling.
export function aiPassDecision(world, carrier) {
  if (nearestOpponentDistance(world, carrier) > 65) return null;
  return openTeammateAhead(world, carrier);
}

function nearestOpponentDistance(world, p) {
  let best = Infinity;
  for (const q of world.players) {
    if (q.team === p.team) continue;
    best = Math.min(best, dist(p.x, p.y, q.x, q.y));
  }
  return best;
}

// Best-placed teammate ahead of the carrier: open (no opponent within 80)
// and furthest up the pitch, so the pass moves the attack forward.
function openTeammateAhead(world, carrier) {
  const ahead = carrier.team === 'cyan' ? 1 : -1;
  let best = null, bestScore = -Infinity;
  for (const p of world.players) {
    if (p.team !== carrier.team || p === carrier || p.role === 'GK') continue;
    if ((p.x - carrier.x) * ahead < 40) continue; // must be ahead
    let oppD = Infinity;
    for (const q of world.players) {
      if (q.team === carrier.team) continue;
      oppD = Math.min(oppD, dist(p.x, p.y, q.x, q.y));
    }
    if (oppD < 80) continue; // marked, not open
    const score = (p.x - carrier.x) * ahead - Math.abs(p.y - (PITCH.y + PITCH.h / 2)) * 0.1;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

function updateGoalkeeper(world, gk, dt) {
  const { ball } = world;
  const goalX = gk.team === 'cyan' ? PITCH.x + 6 : PITCH.x + PITCH.w - 6;
  const cy = PITCH.y + PITCH.h / 2;
  const targetY = clamp(cy + (ball.y - cy) * AI.gkReaction, cy - 70, cy + 70);
  const targetX = goalX + (gk.team === 'cyan' ? 10 : -10);
  steerToward(gk, targetX, targetY, 260, dt);
  // Dive at a close, fast ball.
  const d = dist(gk.x, gk.y, ball.x, ball.y);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  if (d < 70 && ballSpeed > 420) {
    gk.vx += (ball.x - gk.x) * 6 * dt * 60;
    gk.vy += (ball.y - gk.y) * 6 * dt * 60;
  }
}

export function ballOwnerTeam(world) {
  const { ball, players } = world;
  let best = null, bestD = 34;
  for (const p of players) {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best ? best.team : null;
}

function nearestToBall(world, team) {
  let best = null, bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== team || p.role === 'GK') continue;
    const d = dist(p.x, p.y, world.ball.x, world.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function pressRank(world, me) {
  const mates = world.players
    .filter((p) => p.team === me.team && p.role !== 'GK')
    .map((p) => ({ p, d: dist(p.x, p.y, world.ball.x, world.ball.y) }))
    .sort((a, b) => a.d - b.d);
  return mates.findIndex((m) => m.p === me);
}
