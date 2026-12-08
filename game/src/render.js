// Neon Cup — render.js
// One job: draw the pitch, the stands, the players and the ball on the canvas.

import { PITCH, GOAL, TEAMS, BALL } from './config.js';
import { goalMouthY } from './world.js';

function crowdDots(seed) {
  // Deterministic pseudo-random crowd, seated in neat stand rows.
  const dots = [];
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const palette = ['#f472b6', '#22d3ee', '#facc15', '#a78bfa', '#34d399', '#f8fafc'];
  for (let i = 0; i < 340; i++) {
    const side = i % 4;
    let x, y;
    if (side === 0) { x = 40 + rnd() * 1200; y = 6 + (i % 2) * 9 + rnd() * 3; } // top stand, 2 rows
    else if (side === 1) { x = 40 + rnd() * 1200; y = 580 + (i % 2) * 9 + rnd() * 3; } // bottom stand, 2 rows
    else if (side === 2) { x = 10 + (i % 2) * 14 + rnd() * 4; y = 34 + rnd() * 532; } // left stand, 2 columns
    else { x = 1242 + (i % 2) * 14 + rnd() * 4; y = 34 + rnd() * 532; } // right stand, 2 columns
    dots.push({ x, y, c: palette[i % palette.length], ph: rnd() * Math.PI * 2 });
  }
  return dots;
}
const CROWD = crowdDots(20261207);
const CONFETTI_COLORS = ['#facc15', '#22d3ee', '#f472b6', '#a78bfa', '#34d399', '#f8fafc'];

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

  // Stands: dark bands framing the pitch, then the seated crowd.
  drawStands(ctx);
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
  // Faint centre watermark: the cup's name, part of the turf.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('NEON CUP', cx, cy + 108);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line, centre circle and spot.
  ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes, six-yard boxes, arcs and spots.
  ctx.strokeRect(x, cy - 130, 130, 260);
  ctx.strokeRect(x + w - 130, cy - 130, 130, 260);
  ctx.strokeRect(x, cy - 70, 52, 140);
  ctx.strokeRect(x + w - 52, cy - 70, 52, 140);
  ctx.beginPath(); ctx.arc(x + 130, cy, 60, -Math.PI / 3, Math.PI / 3); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w - 130, cy, 60, Math.PI - Math.PI / 3, Math.PI + Math.PI / 3); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 96, cy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w - 96, cy, 4, 0, Math.PI * 2); ctx.fill();
  // Corner arcs and flags.
  drawCornerArcs(ctx, x, y, w, h);
  drawCornerFlags(ctx, x, y, w, h);

  // Goals, glowing in each team's colour.
  drawGoal(ctx, x - GOAL.depth, top, GOAL.depth, bottom - top, TEAMS.cyan.color);
  drawGoal(ctx, x + w, top, GOAL.depth, bottom - top, TEAMS.pink.color);

  // Aim guide: a dashed line from the ball to the pointer while the
  // controlled player is close enough to shoot.
  drawAimGuide(ctx, world);
  // Pass target marker: a fading ring where the last pass is headed.
  drawPassMarker(ctx, world, timeSec);

  // Ball shadow, then players, then the ball itself.
  const b = world.ball;
  drawBallShadow(ctx, b);
  for (const p of world.players) drawPlayer(ctx, world, p, timeSec);
  drawBall(ctx, b, timeSec);

  // Goal confetti rains while the GOAL banner is up.
  drawGoalConfetti(ctx, world, timeSec);
}

function drawStands(ctx) {
  ctx.fillStyle = '#0d1330';
  ctx.fillRect(0, 0, 1280, 24);
  ctx.fillRect(0, 576, 1280, 24);
  ctx.fillRect(0, 0, 60, 600);
  ctx.fillRect(1220, 0, 60, 600);
  ctx.strokeStyle = 'rgba(148,163,184,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(1280, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 576); ctx.lineTo(1280, 576); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(60, 0); ctx.lineTo(60, 600); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1220, 0); ctx.lineTo(1220, 600); ctx.stroke();
}

function drawCornerArcs(ctx, x, y, w, h) {
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w, y, 14, Math.PI / 2, Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y + h, 14, -Math.PI / 2, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w, y + h, 14, Math.PI, Math.PI * 1.5); ctx.stroke();
}

function drawCornerFlags(ctx, x, y, w, h) {
  const corners = [
    { fx: x, fy: y, dir: 1 }, { fx: x + w, fy: y, dir: -1 },
    { fx: x, fy: y + h, dir: 1 }, { fx: x + w, fy: y + h, dir: -1 },
  ];
  for (const c of corners) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(c.fx, c.fy); ctx.lineTo(c.fx, c.fy - 15); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(c.fx, c.fy - 15);
    ctx.lineTo(c.fx + c.dir * 12, c.fy - 11);
    ctx.lineTo(c.fx, c.fy - 7);
    ctx.closePath(); ctx.fill();
  }
}

function drawGoal(ctx, gx, gy, gw, gh, color) {
  // Net: faint fill plus a mesh of vertical and horizontal threads.
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(gx + (gw * i) / 4, gy); ctx.lineTo(gx + (gw * i) / 4, gy + gh); ctx.stroke();
  }
  for (let i = 1; i < 12; i++) {
    ctx.beginPath(); ctx.moveTo(gx, gy + (gh * i) / 12); ctx.lineTo(gx + gw, gy + (gh * i) / 12); ctx.stroke();
  }
  // Posts: white frame glowing in the team's colour.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.shadowColor = color; ctx.shadowBlur = 14;
  ctx.strokeRect(gx, gy, gw, gh);
  ctx.shadowBlur = 0;
}

function drawAimGuide(ctx, world) {
  if (world.state !== 'play') return;
  const me = world.players[world.controlledIndex];
  if (!me) return;
  const d = Math.hypot(me.x - world.ball.x, me.y - world.ball.y);
  // Show while the controlled player can shoot, or briefly after a shot.
  if (d > 52 && world.aimHold <= 0) return;
  const tx = world.aimX, ty = world.aimY;
  if (tx == null || ty == null) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(250,204,21,0.7)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([9, 8]);
  ctx.beginPath(); ctx.moveTo(world.ball.x, world.ball.y - world.ball.z); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(tx, ty, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.arc(tx, ty, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPassMarker(ctx, world, timeSec) {
  const m = world.passFlash;
  if (!m || m.t <= 0) return;
  const alpha = Math.min(1, m.t * 2);
  const r = 14 + Math.sin(timeSec * 6) * 3;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawBallShadow(ctx, b) {
  // The higher the ball, the smaller and fainter its shadow.
  const k = Math.max(0.3, 1 - b.z / 170);
  ctx.fillStyle = `rgba(0,0,0,${0.35 * k})`;
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 6, 12 * k + 2, 5 * k + 1, 0, 0, Math.PI * 2); ctx.fill();
}

function drawPlayer(ctx, world, p, timeSec) {
  const team = TEAMS[p.team];
  const isControlled = world.players[world.controlledIndex] === p;
  // The scoring team jumps for joy while the GOAL banner is up.
  let bounceY = 0;
  if (world.state === 'goal' && world.goalScorer === p.team) {
    bounceY = -Math.abs(Math.sin(timeSec * 8 + p.number * 1.3)) * 9;
  }
  const py = p.y + bounceY;
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 11, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Facing tick: a short line toward the player's motion.
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > 40) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + (p.vx / sp) * 15, py + (p.vy / sp) * 15);
    ctx.lineTo(p.x + (p.vx / sp) * 22, py + (p.vy / sp) * 22);
    ctx.stroke();
  }
  if (isControlled) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, py, 22 + Math.sin(timeSec * 5) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  // Kit: shaded disc, light on top, team-dark at the rim, white trim.
  const kit = ctx.createRadialGradient(p.x - 5, py - 6, 2, p.x, py, 16);
  kit.addColorStop(0, team.color);
  kit.addColorStop(1, team.dark);
  ctx.fillStyle = kit;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, py, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Stamina ring for the controlled player.
  if (isControlled) {
    ctx.strokeStyle = p.stamina > 30 ? '#4ade80' : '#f87171';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, py, 19, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#0b1026';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, py + 0.5);
  if (p.role === 'GK') {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('GK', p.x, py - 24);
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
  // Classic ball: white with a black pentagon and patches, spinning with travel.
  ctx.save();
  ctx.translate(b.x, by);
  ctx.rotate(b.x * 0.02 + timeSec * 0.15);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0b1026';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, BALL.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0b1026';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const px = Math.cos(a) * 3.6, py = Math.sin(a) * 3.6;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.5;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 7, Math.sin(a) * 7, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawGoalConfetti(ctx, world, timeSec) {
  if (world.state !== 'goal') return;
  const t = 2.6 - world.goalTimer; // seconds since the goal
  for (let i = 0; i < 56; i++) {
    const seed = i * 137.5;
    const x = (seed * 7.3) % 1280;
    const fall = (t * 170 + (seed % 90)) % 660;
    const sway = Math.sin(timeSec * 3 + i) * 14;
    ctx.fillStyle = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    ctx.fillRect(x + sway, -20 + fall, 6, 9);
  }
}
