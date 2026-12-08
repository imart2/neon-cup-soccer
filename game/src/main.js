// Neon Cup — main.js
// One job: run the match — loop, human control, goals, clock, HUD, overlays.

import { MATCH_SECONDS, PITCH, PLAYER, BALL } from './config.js';
import { createWorld, resetKickoff, addEvent } from './world.js';
import { createInput, moveIntent } from './input.js';
import { updateAI, ballOwnerTeam } from './ai.js';
import { stepPlayers, stepBall, checkGoal, kickBall } from './physics.js';
import { drawWorld } from './render.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const world = createWorld();
const input = createInput(canvas);
const audio = createAudio();

const $ = (id) => document.getElementById(id);
const els = {
  scoreCyan: $('score-cyan'), scorePink: $('score-pink'),
  clock: $('clock'), stamina: $('stamina-fill'),
  events: $('events'), banner: $('goal-banner'), bannerText: $('goal-banner-text'),
  overlay: $('overlay'), overlayTitle: $('overlay-title'),
  overlayText: $('overlay-text'), overlayBtn: $('overlay-btn'),
  possession: $('possession'), shots: $('shots'),
};

function fmtClock(s) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function updateHUD() {
  els.scoreCyan.textContent = world.score.cyan;
  els.scorePink.textContent = world.score.pink;
  els.clock.textContent = fmtClock(Math.max(0, world.clock));
  const me = world.players[world.controlledIndex];
  els.stamina.style.width = `${Math.round(me.stamina)}%`;
  els.stamina.style.background = me.stamina > 30 ? '#4ade80' : '#f87171';
  els.events.innerHTML = world.events.map((e) => `<li>${e}</li>`).join('');
  const owner = ballOwnerTeam(world);
  els.possession.textContent = owner ? (owner === 'cyan' ? '● CYAN ball' : '● MAGENTA ball') : '○ Loose ball';
  els.possession.style.color = owner === 'cyan' ? '#22d3ee' : owner === 'pink' ? '#f472b6' : '#94a3b8';
  els.shots.textContent = `SHOTS ${world.shotCount.cyan}–${world.shotCount.pink}`;
}

function showOverlay(title, text, btn) {
  els.overlayTitle.textContent = title;
  els.overlayText.textContent = text;
  els.overlayBtn.textContent = btn;
  els.overlay.classList.remove('hidden');
}
function hideOverlay() { els.overlay.classList.add('hidden'); }

function startMatch() {
  audio.unlock(); audio.click();
  hideOverlay();
  world.state = 'play';
  addEvent(world, 'Kickoff — CYAN to start');
}

function endMatch() {
  world.state = 'ended';
  audio.whistle();
  const { cyan, pink } = world.score;
  const result = cyan > pink ? 'CYAN WINS THE NEON CUP!' : pink > cyan ? 'MAGENTA WINS THE NEON CUP!' : 'IT ENDS ALL SQUARE!';
  addEvent(world, `Full time — CYAN ${cyan}–${pink} MAGENTA`);
  showOverlay('FULL TIME', `${result}  Final score CYAN ${cyan} – ${pink} MAGENTA. Shots: CYAN ${world.shotCount.cyan}, MAGENTA ${world.shotCount.pink}.`, 'Play again');
}

function onGoal(scorer) {
  world.score[scorer]++;
  world.goalScorer = scorer;
  world.state = 'goal';
  world.goalTimer = 2.6;
  world.crowdExcite = 1;
  audio.goal();
  const s = world.score;
  addEvent(world, `GOAL! ${scorer === 'cyan' ? 'CYAN' : 'MAGENTA'} scores — ${s.cyan}–${s.pink}`);
  els.bannerText.textContent = `GOAL! ${scorer === 'cyan' ? 'CYAN' : 'MAGENTA'} ${s.cyan}–${s.pink}`;
  els.banner.classList.remove('hidden');
}

function nearestCyanOutfield() {
  let best = -1, bestD = Infinity;
  world.players.forEach((p, i) => {
    if (p.team !== 'cyan' || p.role === 'GK') return;
    const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

function bestPassTarget(from) {
  const dir = moveIntent(input) || { x: from.team === 'cyan' ? 1 : -1, y: 0 };
  let best = null, bestScore = -Infinity;
  for (const p of world.players) {
    if (p.team !== from.team || p === from || p.role === 'GK') continue;
    const dx = p.x - from.x, dy = p.y - from.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const align = (dx * dir.x + dy * dir.y) / d;
    const score = align * 2 - d / 400;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

function humanShoot(p, tx, ty) {
  const d = Math.hypot(tx - world.ball.x, ty - world.ball.y);
  const lift = d > 320 ? 260 : 120;
  kickBall(world, p, tx, ty, BALL.shotSpeed, lift);
  world.shotCount.cyan++;
  world.aimHold = 0.9; // the aim line lingers briefly after the shot
  audio.kick();
}

function aiShoot(p, tx, ty) {
  kickBall(world, p, tx, ty, BALL.shotSpeed * 0.92, 200);
  world.shotCount.pink++;
  world.aimHold = 0.9;
  audio.kick();
}

// The AI's pass: same kick as the human's Space pass, with a marker
// on the receiver so the pass reads on the pitch.
function aiPass(p, target) {
  kickBall(world, p, target.x, target.y, BALL.passSpeed, 0);
  world.passCount[p.team]++;
  world.passFlash = { x: target.x, y: target.y, t: 0.9 };
  audio.pass();
  addEvent(world, `Pass — ${p.team === 'cyan' ? 'CYAN' : 'MAGENTA'} ${p.number} to ${target.number}`);
}

let switchTimer = 0;
function step(dt) {
  if (world.passFlash && world.passFlash.t > 0) world.passFlash.t -= dt;
  if (world.aimHold > 0) world.aimHold -= dt;
  if (world.state === 'play') {
    world.clock -= dt;
    if (world.clock <= 0) { world.clock = 0; endMatch(); return; }
  }
  if (world.crowdExcite > 0) world.crowdExcite = Math.max(0, world.crowdExcite - dt * 0.4);

  if (world.state === 'goal') {
    world.goalTimer -= dt;
    stepBall(world, dt);
    if (world.goalTimer <= 0) {
      els.banner.classList.add('hidden');
      if (world.clock <= 0) { endMatch(); return; }
      resetKickoff(world, world.goalScorer === 'cyan' ? 'pink' : 'cyan');
      addEvent(world, 'Kickoff');
    }
    updateHUD();
    return;
  }
  if (world.state !== 'play') { updateHUD(); return; }

  // Auto-switch control to the cyan outfield player nearest the ball.
  switchTimer -= dt;
  if (switchTimer <= 0) {
    switchTimer = 0.4;
    const n = nearestCyanOutfield();
    if (n >= 0) world.controlledIndex = n;
  }

  // Human movement + stamina.
  const me = world.players[world.controlledIndex];
  const intent = moveIntent(input);
  const sprinting = input.sprint && me.stamina > 1 && intent;
  if (intent) {
    const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    me.vx += intent.x * PLAYER.accel * dt;
    me.vy += intent.y * PLAYER.accel * dt;
    const sp = Math.hypot(me.vx, me.vy);
    if (sp > speed) { me.vx = (me.vx / sp) * speed; me.vy = (me.vy / sp) * speed; }
  }
  me.stamina = Math.max(0, Math.min(PLAYER.staminaMax,
    me.stamina + (sprinting ? -PLAYER.sprintDrain : PLAYER.staminaRegen) * dt));

  // Pass on Space.
  if (input.passPressed) {
    input.passPressed = false;
    const near = Math.hypot(me.x - world.ball.x, me.y - world.ball.y) < 46;
    if (near) {
      const target = bestPassTarget(me);
      if (target) {
        kickBall(world, me, target.x, target.y, BALL.passSpeed, 0);
        world.passCount.cyan++;
        world.passFlash = { x: target.x, y: target.y, t: 0.9 };
        audio.pass();
        addEvent(world, `Pass — CYAN ${me.number} to ${target.number}`);
      }
    }
  }
  // Shoot on mouse click, toward the click point.
  if (input.shootAt) {
    const target = input.shootAt;
    input.shootAt = null;
    const near = Math.hypot(me.x - world.ball.x, me.y - world.ball.y) < 52;
    if (near) humanShoot(me, target.x, target.y);
  }

  updateAI(world, dt, aiShoot, aiPass);
  stepPlayers(world, dt);
  stepBall(world, dt);

  const scorer = checkGoal(world);
  if (scorer) onGoal(scorer);
  updateHUD();
}

// Deterministic scenes for screenshots: ?shot=kickoff|play|goal|end
function applyShotState(name) {
  const cy = PITCH.y + PITCH.h / 2;
  if (name === 'kickoff') {
    world.state = 'play'; world.clock = 120; world.score = { cyan: 0, pink: 0 };
    world.aimHold = 2.0; // aim guide visible from the kickoff
    input.pointer = { x: 1150, y: 300 }; // aim guide points at the right goal
    hideOverlay();
  } else if (name === 'play') {
    world.state = 'play'; world.clock = 83; world.score = { cyan: 1, pink: 0 };
    world.ball.x = PITCH.x + PITCH.w - 300; world.ball.y = cy - 40;
    world.ball.vx = 520; world.ball.vy = -60; world.ball.z = 14; world.ball.vz = 60;
    const fwd = world.players[4];
    fwd.x = world.ball.x - 70; fwd.y = world.ball.y + 50;
    world.controlledIndex = 4;
    world.shotCount = { cyan: 3, pink: 1 };
    world.aimHold = 2.0; // the shot was just taken: aim line still shows
    input.pointer = { x: 1150, y: 300 }; // aim guide on the shot at goal
    addEvent(world, 'Shot! CYAN 4 drives at goal');
    hideOverlay();
  } else if (name === 'goal') {
    world.state = 'goal'; world.goalTimer = 1.8; world.goalScorer = 'cyan';
    world.clock = 47; world.score = { cyan: 2, pink: 1 };
    world.shotCount = { cyan: 5, pink: 3 };
    world.ball.x = PITCH.x + PITCH.w + 12; world.ball.y = cy + 10; world.ball.vx = 0; world.ball.vy = 0;
    world.crowdExcite = 1;
    els.bannerText.textContent = 'GOAL! CYAN 2–1';
    els.banner.classList.remove('hidden');
    addEvent(world, 'GOAL! CYAN scores — 2–1');
    hideOverlay();
  } else if (name === 'end') {
    world.state = 'ended'; world.clock = 0; world.score = { cyan: 3, pink: 2 };
    world.shotCount = { cyan: 8, pink: 5 };
    addEvent(world, 'Full time — CYAN 3–2 MAGENTA');
    showOverlay('FULL TIME', 'CYAN WINS THE NEON CUP!  Final score CYAN 3 – 2 MAGENTA. Shots: CYAN 8, MAGENTA 5.', 'Play again');
  }
  updateHUD();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  world.aimX = input.pointer.x;
  world.aimY = input.pointer.y;
  step(dt);
  drawWorld(ctx, world, now / 1000);
  requestAnimationFrame(loop);
}

els.overlayBtn.addEventListener('click', () => {
  if (world.state === 'ended') {
    const fresh = createWorld();
    Object.assign(world, fresh);
    world.players = fresh.players;
    els.banner.classList.add('hidden');
    startMatch();
  } else {
    startMatch();
  }
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && world.state !== 'play') els.overlayBtn.click();
  if (e.code === 'KeyM') {
    const muted = audio.toggleMute();
    addEvent(world, muted ? 'Sound off' : 'Sound on');
  }
});
canvas.addEventListener('pointerdown', () => audio.unlock());

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShotState(shot);
else showOverlay('NEON CUP', 'CYAN vs MAGENTA — 2 minutes, 5-a-side. Move with WASD or arrows, hold Shift to sprint, Space to pass, click to shoot at the pointer. M mutes sound. First to the final whistle wins.', 'Kick off');
updateHUD();
requestAnimationFrame(loop);

// Test hooks for headless playtesting (not part of the visible game).
window.__neonCup = { world, startMatch, applyShotState, input };
