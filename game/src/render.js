// Neon Cup — render.js
// One job: draw the pitch, the crowd, the players and the ball on the canvas.

import { PITCH, GOAL, TEAMS } from './config.js';
import { goalMouthY } from './world.js';

function crowdDots(seed) {
  // Deterministic pseudo-random crowd, generated once per page load.
  const dots = [];
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const palette = ['#f472b6', '#22d3ee', '#facc15', '#a78bfa', '#34d399', '#f8fafc'];
  for (let i = 0; i < 340; i++) {
    const side = i % 4;
    let x, y;
    if (side === 0) { x = 20 + rnd() * 1240; y = 5 + rnd() * 14; }
    else if (side === 1) { x = 20 + rnd() * 1240; y = 582 + rnd() * 14; }
    else if (side === 2) { x = 8 + rnd() * 30; y = 40 + rnd() * 520; }
    else { x = 1242 + rnd() * 30; y = 40 + rnd() * 520; }
    dots.push({ x, y, c: palette[i % palette.length], ph: rnd() * Math.PI * 2 });
  }
  return dots;
}
const CROWD = crowdDots(20261207);

export function drawWorld(ctx, world, timeSec) {
  const { x, y, w, h } = PITCH;
  const cx = x + w / 2, cy = y + h / 2;
  const { top, bottom } = goalMouthY();

  // Arena background.
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, 0, 1280, 600);
  const glow = ctx.createRadialGradient(640, 300, 60, 640, 300, 560);
  glow.addColorStop(0, 'rgba(34,211,238,0.10)');
  glow.addColorStop(1, 'rgba(11,16,38,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 600);

  // Crowd, bouncing harder when the crowd is excited.
  const excite = world.crowdExcite;
  for (const d of CROWD) {
    const bounce = excite > 0 ? Math.abs(Math.sin(timeSec * 9 + d.ph)) * 7 * excite : 0;
    ctx.fillStyle = d.c;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(d.x, d.y - bounce, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Pitch with mowing stripes.
  const pitchGrad = ctx.createLinearGradient(x, y, x, y + h);
  pitchGrad.addColorStop(0, '#15803d');
  pitchGrad.addColorStop(1, '#166534');
  ctx.fillStyle = pitchGrad;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = 0; i < 12; i++) {
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x + (i * w) / 12, y, w / 12, h); }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line, centre circle and spot.
  ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes and arcs.
  ctx.strokeRect(x, cy - 130, 130, 260);
  ctx.strokeRect(x + w - 130, cy - 130, 130, 260);
  ctx.strokeRect(x, cy - 70, 52, 140);
  ctx.strokeRect(x + w - 52, cy - 70, 52, 140);
  ctx.beginPath(); ctx.arc(x + 130, cy, 60, -Math.PI / 3, Math.PI / 3); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w - 130, cy, 60, Math.PI - Math.PI / 3, Math.PI + Math.PI / 3); ctx.stroke();

  // Goals, glowing in each team's colour.
  drawGoal(ctx, x - GOAL.depth, top, GOAL.depth, bottom - top, TEAMS.cyan.color);
  drawGoal(ctx, x + w, top, GOAL.depth, bottom - top, TEAMS.pink.color);

  // Ball shadow, then players, then the ball itself.
  const b = world.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 6, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
  for (const p of world.players) drawPlayer(ctx, world, p, timeSec);
  drawBall(ctx, b, timeSec);
}

function drawGoal(ctx, gx, gy, gw, gh, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.shadowColor = color; ctx.shadowBlur = 14;
  ctx.strokeRect(gx, gy, gw, gh);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(gx, gy + (gh * i) / 4); ctx.lineTo(gx + gw, gy + (gh * i) / 4); ctx.stroke();
  }
}

function drawPlayer(ctx, world, p, timeSec) {
  const team = TEAMS[p.team];
  const isControlled = world.players[world.controlledIndex] === p;
  if (isControlled) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 22 + Math.sin(timeSec * 5) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = team.color;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Stamina ring for the controlled player.
  if (isControlled) {
    ctx.strokeStyle = p.stamina > 30 ? '#4ade80' : '#f87171';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 19, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#0b1026';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  if (p.role === 'GK') {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('GK', p.x, p.y - 24);
  }
}

function drawBall(ctx, b, timeSec) {
  const speed = Math.hypot(b.vx, b.vy);
  const lift = b.z;
  const by = b.y - lift;
  // Speed trail.
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(b.x - (b.vx / speed) * 26, by - (b.vy / speed) * 26);
    ctx.lineTo(b.x, by);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0b1026';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(b.x, by, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0b1026';
  ctx.beginPath(); ctx.arc(b.x - 3, by - 2, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 3.5, by + 2.5, 2.4, 0, Math.PI * 2); ctx.fill();
  void timeSec;
}
