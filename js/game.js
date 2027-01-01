import { initInput, getMove, consumeJump } from './input.js';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');

const WORLD_H = 540;
const LEVEL_W = 2600;
const GRAVITY = 2200;
const MAX_FALL = 1100;
const JUMP_V = -720;
const COYOTE = 0.1;
const BUFFER = 0.12;
const STEP = 1 / 60;
const SPAWN_Y = 404;

let S = 1;
let camX = 0;
let running = false;
let levelDone = false;
let time = 0;
let acc = 0;
let last = 0;

// Level Chapter 1 (placeholder layout)
const solids = [
  { x: 0,    y: 460, w: 700, h: 80 },
  { x: 760,  y: 460, w: 300, h: 80 },
  { x: 1120, y: 460, w: 500, h: 80 },
  { x: 1680, y: 460, w: 920, h: 80 },
  { x: 560,  y: 360, w: 160, h: 24 },
  { x: 860,  y: 300, w: 160, h: 24 },
  { x: 1160, y: 240, w: 200, h: 24 },
  { x: 1480, y: 340, w: 160, h: 24 },
  { x: 1740, y: 270, w: 200, h: 24 },
  { x: 2010, y: 200, w: 220, h: 24 },
  { x: 2280, y: 330, w: 200, h: 24 },
];
const goal = { x: 2460, y: 390, w: 50, h: 50 };

let p1, p2;

function makePlayer(name, color, speed, x, key) {
  return { name, color, speed, key, x, y: SPAWN_Y, w: 40, h: 56,
           vx: 0, vy: 0, onGround: false, coyote: 0, buffer: 0, facing: 1 };
}

function resetPlayers() {
  p1 = makePlayer('Aiden', '#4da6ff', 240, 80, 'p1');
  p2 = makePlayer('Mira', '#ff7ab6', 280, 130, 'p2');
}

function respawn(p) {
  p.x = p.key === 'p1' ? 80 : 130;
  p.y = SPAWN_Y;
  p.vx = 0;
  p.vy = 0;
}

const overlap = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function moveX(p, dx) {
  p.x += dx;
  for (const s of solids) {
    if (overlap(p, s)) p.x = dx > 0 ? s.x - p.w : s.x + s.w;
  }
}

function moveY(p, dy) {
  p.y += dy;
  p.onGround = false;
  for (const s of solids) {
    if (overlap(p, s)) {
      if (dy > 0) {
        p.y = s.y - p.h;
        p.onGround = true;
      } else {
        p.y = s.y + s.h;
      }
      p.vy = 0;
    }
  }
}

function updatePlayer(p, dt) {
  const m = getMove(p.key);
  p.vx = m * p.speed;
  if (m !== 0) p.facing = m > 0 ? 1 : -1;

  p.buffer = consumeJump(p.key) ? BUFFER : Math.max(0, p.buffer - dt);
  p.coyote = p.onGround ? COYOTE : Math.max(0, p.coyote - dt);

  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = JUMP_V;
    p.buffer = 0;
    p.coyote = 0;
  }

  p.vy = Math.min(p.vy + GRAVITY * dt, MAX_FALL);
  moveX(p, p.vx * dt);
  moveY(p, p.vy * dt);
}

function update(dt) {
  updatePlayer(p1, dt);
  updatePlayer(p2, dt);

  for (const p of [p1, p2]) {
    if (p.y > WORLD_H + 120) respawn(p);
  }

  if (overlap(p1, goal) && overlap(p2, goal)) finish();
}

function updateCamera(dt) {
  const viewW = canvas.width / S;
  const mid = (p1.x + p2.x) / 2 + 20;
  let target = mid - viewW / 2;
  target = Math.max(0, Math.min(LEVEL_W - viewW, target));
  camX += (target - camX) * Math.min(1, dt * 6);
}

function drawHeart(x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-16, -2, -10, -18, 0, -6);
  ctx.bezierCurveTo(10, -18, 16, -2, 0, 8);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawPlayer(p) {
  const cx = p.x + p.w / 2;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(cx, p.y + 16, 16, 0, Math.PI * 2);   // kepala
  ctx.fill();
  ctx.fillRect(p.x + 4, p.y + 30, p.w - 8, 26); // badan

  ctx.fillStyle = '#222';                       // mata (placeholder)
  const ex = cx + p.facing * 3;
  ctx.beginPath();
  ctx.arc(ex - 4, p.y + 14, 2.5, 0, Math.PI * 2);
  ctx.arc(ex + 4, p.y + 14, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name, cx, p.y - 6);
}

function draw() {
  const W = canvas.width, H = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#8fd3ff');
  g.addColorStop(1, '#ffe3c2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // parallax (awan & bukit), pakai offset kamera manual
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = -1; i < 12; i++) {
    const x = i * 300 - ((camX * 0.15) % 300);
    ctx.beginPath();
    ctx.arc(x + 60, 80, 28, 0, Math.PI * 2);
    ctx.arc(x + 92, 66, 36, 0, Math.PI * 2);
    ctx.arc(x + 126, 82, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#a8e6a0';
  for (let i = -1; i < 10; i++) {
    const x = i * 380 - ((camX * 0.35) % 380);
    ctx.beginPath();
    ctx.ellipse(x + 150, WORLD_H + 30, 190, 140, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // dunia game (ikut kamera)
  ctx.setTransform(S, 0, 0, S, -camX * S, 0);
  for (const s of solids) {
    ctx.fillStyle = '#8b5a3c';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = '#6cc24a';
    ctx.fillRect(s.x, s.y, s.w, 10);
  }

  const bob = Math.sin(time * 3) * 4;
  drawHeart(goal.x + goal.w / 2, goal.y + goal.h / 2 + bob,
            26 + Math.sin(time * 4) * 2, '#ff2d6f');

  drawPlayer(p1);
  drawPlayer(p2);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  S = canvas.height / WORLD_H;
}

function show(id) { $(id).classList.remove('hidden'); }
function hide(id) { $(id).classList.add('hidden'); }

function startGame() {
  resetPlayers();
  camX = 0;
  levelDone = false;
  running = true;
  last = 0;
  acc = 0;
  $('hudText').textContent = 'Chapter 1: The Beginning · Aiden & Mira';
  show('hudText');
  show('jumpP1');
  show('jumpP2');
  hide('win');
  hide('menu');
  hide('tutorial');
}

function finish() {
  levelDone = true;
  running = false;
  hide('hudText');
  hide('jumpP1');
  hide('jumpP2');
  show('win');
}

function loop(ts) {
  const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
  last = ts;
  if (running && !levelDone) {
    time += dt;
    acc += dt;
    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
    updateCamera(dt);
    draw();
  }
  requestAnimationFrame(loop);
}

// Wiring menu
$('btnPlay').onclick = () => { hide('menu'); show('tutorial'); };
$('btnStart').onclick = startGame;
$('btnAgain').onclick = startGame;

initInput();
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
resetPlayers();
requestAnimationFrame(loop);
