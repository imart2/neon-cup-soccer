// Neon Cup — physics.js
// One job: move the ball and the players, resolve kicks, and detect goals.

import { PITCH, GOAL, BALL, PLAYER } from './config.js';
import { goalMouthY } from './world.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function stepPlayers(world, dt) {
  for (const p of world.players) {
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    // Friction when nobody is driving this player this frame.
    p.vx *= Math.exp(-6 * dt);
    p.vy *= Math.exp(-6 * dt);
    p.x = clamp(p.x, PITCH.x - GOAL.depth, PITCH.x + PITCH.w + GOAL.depth);
    p.y = clamp(p.y, PITCH.y + 8, PITCH.y + PITCH.h - 8);
  }
}

// Dribbling: a player touching the ball nudges it along.
export function stepBall(world, dt) {
  const b = world.ball;
  for (const p of world.players) {
    const dx = b.x - p.x, dy = b.y - p.y;
    const d = Math.hypot(dx, dy);
    const touch = PLAYER.radius + BALL.radius + 2;
    if (d < touch && d > 0.01) {
      const push = BALL.dribblePush * dt;
      const ps = Math.hypot(p.vx, p.vy);
      if (ps > 40) {
        b.vx += (p.vx / ps) * push * 3;
        b.vy += (p.vy / ps) * push * 3;
      } else {
        b.vx += (dx / d) * push;
        b.vy += (dy / d) * push;
      }
    }
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const damp = Math.exp(-BALL.friction * dt);
  b.vx *= damp; b.vy *= damp;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > BALL.maxSpeed) { b.vx = (b.vx / sp) * BALL.maxSpeed; b.vy = (b.vy / sp) * BALL.maxSpeed; }
  // Ball height (shots rise, then fall back).
  if (b.z > 0 || b.vz !== 0) {
    b.z += b.vz * dt;
    b.vz -= 520 * dt;
    if (b.z <= 0) { b.z = 0; b.vz = 0; }
  }
  // Walls, except inside the goal mouths.
  const { top, bottom } = goalMouthY();
  const inMouth = b.y > top && b.y < bottom;
  if (b.y < PITCH.y + BALL.radius) { b.y = PITCH.y + BALL.radius; b.vy = Math.abs(b.vy) * 0.55; }
  if (b.y > PITCH.y + PITCH.h - BALL.radius) { b.y = PITCH.y + PITCH.h - BALL.radius; b.vy = -Math.abs(b.vy) * 0.55; }
  if (!inMouth) {
    if (b.x < PITCH.x + BALL.radius) { b.x = PITCH.x + BALL.radius; b.vx = Math.abs(b.vx) * 0.55; }
    if (b.x > PITCH.x + PITCH.w - BALL.radius) { b.x = PITCH.x + PITCH.w - BALL.radius; b.vx = -Math.abs(b.vx) * 0.55; }
  } else {
    // Inside the goal: let it travel to the back net, then stop.
    if (b.x < PITCH.x - GOAL.depth + BALL.radius) { b.x = PITCH.x - GOAL.depth + BALL.radius; b.vx = 0; }
    if (b.x > PITCH.x + PITCH.w + GOAL.depth - BALL.radius) { b.x = PITCH.x + PITCH.w + GOAL.depth - BALL.radius; b.vx = 0; }
  }
}

// Returns 'cyan' | 'pink' | null. Cyan scores in the right goal, pink in the left.
// A goal counts the moment the ball's centre crosses the goal line
// inside the mouth — the net then stops it a few pixels further in.
export function checkGoal(world) {
  const b = world.ball;
  const { top, bottom } = goalMouthY();
  if (b.y <= top || b.y >= bottom) return null;
  if (b.x <= PITCH.x) return 'pink';
  if (b.x >= PITCH.x + PITCH.w) return 'cyan';
  return null;
}

// Kick the ball from player p toward (tx, ty) with the given speed.
// lift > 0 makes the shot rise off the ground.
export function kickBall(world, p, tx, ty, speed, lift = 0) {
  const b = world.ball;
  const dx = tx - b.x, dy = ty - b.y;
  const d = Math.hypot(dx, dy) || 1;
  b.vx = (dx / d) * speed;
  b.vy = (dy / d) * speed;
  b.vz = lift;
  p.kickCooldown = 0.45;
}
