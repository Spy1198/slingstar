import { LONG, WIDE, STEP, MOUTH, RING, launch, step, planetAt, starAt } from "./physics.js";
import { LEVELS, SKIES, WORLDS, PER_WORLD } from "./levels.js";
import { clouds, mix, canvas, glowPicture, planetPicture } from "./pictures.js";
import { SIZE, firstTries, nextTries } from "./learner.js";

const $ = (id) => document.getElementById(id);
const back = $("back").getContext("2d"), trail = $("trail").getContext("2d"), sky = $("sky").getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let W, H, dpr, scale, left, topEdge, tall, at = 0, level, art = [], stars = [], comet = null, drag = null, ghost = [], path = [], sparks = [], rings = [], shake = 0, shots = 0, swarm = null, wait = 0, won = {}, clock = 0, world = 0;
try { won = JSON.parse(localStorage.getItem("slingstar")) || {}; } catch {}

// On a tall screen the world is turned, so you shoot upwards.
const X = (u, v) => left + (tall ? v : u) * scale, Y = (u, v) => topEdge + (tall ? LONG - u : v) * scale;

const GLOW = { gold: glowPicture("255,196,92"), ice: glowPicture("120,215,255"), pink: glowPicture("255,110,170"), mint: glowPicture("120,255,200"), violet: glowPicture("165,120,255"), white: glowPicture("235,235,255"), dust: glowPicture("214,150,104") };
const SWARM = Array.from({ length: 12 }, (_, i) => { const t = i / 11, c = t < 0.5 ? mix([70, 220, 255], [170, 120, 255], t * 2) : mix([170, 120, 255], [255, 120, 150], t * 2 - 1); return { line: `rgba(${c.map(Math.round)},.6)`, glow: glowPicture(c.map(Math.round).join(","), 48) }; });

function paintBack() {
  const w = 300, h = Math.round((300 * H) / W), small = canvas(w, h), g = small.getContext("2d"), img = g.createImageData(w, h), [one, two] = SKIES[at], s = at * 31 + 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = (x / w) * Math.max(1, W / H) * 2.2, py = (y / w) * Math.max(1, W / H) * 2.2, bend = clouds(px + 3, py + 8, s, 4);
    const a = Math.pow(Math.max(0, clouds(px + bend * 2, py + bend * 1.4, s + 5) - 0.32) * 2, 1.7), b = Math.pow(Math.max(0, clouds(px * 1.2 + 20 - bend, py * 1.2 + bend * 2, s + 11) - 0.4) * 2.3, 2);
    const dust = 0.55 + 0.6 * clouds(px * 3, py * 3, s + 17, 4), o = (y * w + x) * 4;
    img.data[o] = 5 + (one[0] * a + two[0] * b) * dust; img.data[o + 1] = 6 + (one[1] * a + two[1] * b) * dust; img.data[o + 2] = 15 + (one[2] * a + two[2] * b) * dust; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  back.setTransform(1, 0, 0, 1, 0, 0); back.imageSmoothingQuality = "high"; back.drawImage(small, 0, 0, W * dpr, H * dpr);
  back.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (let i = 0; i < (W * H) / 900; i++) { const b = Math.random() ** 3; back.fillStyle = `rgba(255,255,255,${0.12 + b * 0.75})`; back.beginPath(); back.arc(Math.random() * W, Math.random() * H, 0.35 + b * 0.9, 0, 7); back.fill(); }
  // Space bends around the planets.
  const gap = 58, pull = (u, v) => { let x = u, y = v; for (const p of level.planets) { if (p.orbit) continue; const a = p.u - u, b = p.v - v, d = Math.hypot(a, b) + 1, g = p.g || 1, k = Math.sign(g) * Math.min(d * 0.8, (p.r * p.r * Math.abs(g) ** 0.6 * 3.2) / (d + p.r)); x += (a / d) * k; y += (b / d) * k; } return [X(x, y), Y(x, y)]; };
  back.lineWidth = 1;
  for (const along of [true, false]) for (let i = -10; i < 40; i++) {
    back.beginPath();
    for (let j = -600; j <= 2300; j += 14) { const q = along ? pull(j, i * gap - 160) : pull(i * gap, j - 600); j === -600 ? back.moveTo(...q) : back.lineTo(...q); }
    back.strokeStyle = "rgba(170,200,255,.085)"; back.stroke();
  }
  const edge = back.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) / 1.8);
  edge.addColorStop(0, "rgba(3,4,12,0)"); edge.addColorStop(1, "rgba(3,4,12,.75)"); back.fillStyle = edge; back.fillRect(0, 0, W, H);
  art = level.planets.map((p, i) => planetPicture(p, i, at, scale * dpr));
  stars = Array.from({ length: 60 }, () => [Math.random() * W, Math.random() * H, 0.5 + Math.random() * 1.1, Math.random() * 7]);
}

function resize() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); tall = H > W;
  const room = tall ? 150 : 40, ww = tall ? WIDE : LONG, wh = tall ? LONG : WIDE;
  scale = Math.min(W / ww, (H - room) / wh); left = (W - ww * scale) / 2; topEdge = (H - wh * scale) / 2 - (tall ? 6 : 8);
  for (const id of ["back", "trail", "sky"]) { $(id).width = W * dpr; $(id).height = H * dpr; }
  trail.setTransform(dpr, 0, 0, dpr, 0, 0); sky.setTransform(dpr, 0, 0, dpr, 0, 0);
  trail.lineCap = "round"; if (level) paintBack();
}

// ---------- sound, only after the first pull ----------
let audio;
function tone(from, to, time, volume, type = "sine", later = 0) {
  if (!audio) return; const t = audio.currentTime + later, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time); g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + time);
}

// ---------- the game ----------
const say = (text) => { $("say").textContent = text; };
// The menu shows one world at a time.
function dots() {
  const first = world * PER_WORLD, all = Array.from({ length: PER_WORLD }, (_, k) => first + k), done = all.filter((i) => won[i]).length;
  $("world").textContent = `${WORLDS[world].name}  ${done}/${PER_WORLD}`;
  $("before").disabled = world === 0; $("after").disabled = world === WORLDS.length - 1;
  $("dots").innerHTML = all.map((i) => `<button data-i="${i}" aria-label="Level ${i + 1}${won[i] ? ", done" : ""}"${i === at ? ' aria-current="true"' : ""} class="${won[i] ? "won" : ""} ${i === at ? "now" : ""}"><i></i></button>`).join("");
}
const turnTo = (w) => { world = w; dots(); };
function open(i) {
  at = i; level = LEVELS[i]; world = Math.floor(i / PER_WORLD); comet = null; drag = null; swarm = null; ghost = []; path = []; sparks = []; rings = []; shots = 0; wait = 0;
  trail.clearRect(0, 0, W, H); paintBack(); dots(); $("learn").textContent = "Watch 200 comets learn";
  say(i === 0 ? "Pull back, let go, hit the star" : i === 1 ? "Planets pull your comet towards them" : i % PER_WORLD === 0 ? WORLDS[world].hint : level.planets.some((p) => p.hole) ? "Careful, that's a black hole" : "");
}
function aim() {
  const dx = drag.x0 - drag.x, dy = drag.y0 - drag.y, du = tall ? -dy : dx, dv = tall ? dx : dy, far = Math.hypot(du, dv);
  return { angle: Math.atan2(dv, du), power: Math.min(1, far / Math.min(230, Math.min(W, H) * 0.42)), far };
}
function burst(u, v, n, kind, speed) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = speed * (0.2 + Math.random()); sparks.push({ x: X(u, v), y: Y(u, v), dx: Math.cos(a) * s, dy: Math.sin(a) * s, life: 1, fade: 0.7 + Math.random(), kind, size: 5 + Math.random() * 14 }); } rings.push({ x: X(u, v), y: Y(u, v), r: 6, life: 1, kind }); }
const shoot = (angle, power) => { path = []; comet = launch(level, angle, power); shots++; say(""); tone(180, 620, 0.35, 0.12, "triangle"); };

$("sky").addEventListener("pointerdown", (e) => { if (swarm || comet || wait) return; audio ||= window.AudioContext && new AudioContext(); $("sky").setPointerCapture(e.pointerId); drag = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; });
$("sky").addEventListener("pointermove", (e) => { if (drag) { drag.x = e.clientX; drag.y = e.clientY; } });
$("sky").addEventListener("pointerup", () => { if (!drag) return; const a = aim(); drag = null; if (a.far > 14) shoot(a.angle, Math.max(0.15, a.power)); });
$("sky").addEventListener("pointercancel", () => { drag = null; });
$("dots").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) open(+b.dataset.i); });
$("before").addEventListener("click", () => turnTo(world - 1)); $("after").addEventListener("click", () => turnTo(world + 1));
$("learn").addEventListener("click", () => { if (swarm) return open(at); comet = null; drag = null; wait = 0; ghost = []; trail.clearRect(0, 0, W, H); swarm = { round: 0 }; $("learn").textContent = "Stop and play"; nextRound(); });

// Moons and moving stars wait until the comet flies.
const now = () => (comet ? comet.age : swarm ? swarm.time : 0);
const goal = () => starAt(level, now());

// ---------- the 200 comets ----------
function nextRound() {
  const s = swarm, tries = s.all ? nextTries(s.all, s.round) : firstTries();
  s.round++; s.hits = 0; s.rest = 0; s.time = 0; trail.clearRect(0, 0, W, H);
  s.all = tries.map((q, i) => { const c = launch(level, ...q); c.try = q; c.color = SWARM[Math.floor((i / SIZE) * 12)]; return c; });
}

function line(c, u, v, color, width) { if (c.jumped) return; trail.strokeStyle = color; trail.lineWidth = width; trail.beginPath(); trail.moveTo(X(u, v), Y(u, v)); trail.lineTo(X(c.u, c.v), Y(c.u, c.v)); trail.stroke(); }

let owed = 0, fade = 0;
function update(dt) {
  owed = Math.min(owed + dt * (swarm ? 1.9 : 1), 0.1);
  while (owed >= STEP) {
    owed -= STEP;
    if (comet?.state === "fly") {
      const { u, v } = comet; step(level, comet); path.push([comet.u, comet.v, comet.jumped]);
      if (comet.jumped) { rings.push({ x: X(u, v), y: Y(u, v), r: 6, life: 1, kind: "violet" }); burst(comet.u, comet.v, 14, "violet", 160); tone(300, 900, 0.25, 0.1); }
      if (comet.boosted) { rings.push({ x: X(u, v), y: Y(u, v), r: 6, life: 1, kind: "gold" }); burst(comet.u, comet.v, 12, "gold", 200); tone(400, 1300, 0.22, 0.09, "triangle"); }
      const fast = Math.min(1, Math.hypot(comet.du, comet.dv) / 1300);
      line(comet, u, v, `rgba(${Math.round(110 + 145 * fast)},${Math.round(215 - 60 * fast)},${Math.round(255 - 90 * fast)},.9)`, 5 * Math.max(0.6, scale * 1.4));
      if (comet.state === "win") { burst(...goal(), 90, "gold", 420); shake = calm ? 0 : 10; wait = 1.7; const first = !won[at]; won[at] = 1; try { localStorage.setItem("slingstar", JSON.stringify(won)); } catch {} say(shots === 1 ? "First try!" : `Got it in ${shots} shots`); if (first) dots(); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.5, 0.09, "sine", i * 0.08)); }
      else if (comet.state !== "fly") { if (comet.state === "crash") { burst(comet.u, comet.v, 34, comet.hit.hole ? "pink" : comet.hit.g < 0 ? "mint" : "ice", 240); shake = calm ? 0 : 5; tone(140, 40, 0.4, 0.16, "sawtooth"); } ghost = path; wait = comet.state === "crash" ? 0.5 : 0.1; say(comet.near < 130 ? "So close!" : shots === 1 && at === 0 ? "Try again, pull straight back" : ""); }
    }
    if (swarm && !swarm.rest) {
      let flying = 0; swarm.time += STEP;
      for (const c of swarm.all) { if (c.state !== "fly") continue; const { u, v } = c; step(level, c); line(c, u, v, c.color.line, 1.7); if (c.state === "fly") flying++; else if (c.state === "win") { swarm.hits++; if (swarm.hits % 6 === 1) burst(...goal(), 5, "gold", 220); } }
      say(`Try ${swarm.round}: ${swarm.hits} of ${SIZE} hit the star`);
      if (flying <= (swarm.all.some((c) => c.age > 4.5) ? 8 : 0)) swarm.rest = swarm.hits > SIZE * 0.7 || swarm.round >= 10 ? 99 : 0.7;
      if (swarm.rest === 99) { say(`Learned it in ${swarm.round} tries: ${swarm.hits} of ${SIZE} hit`); swarm.done = 3.2; }
    }
  }
  if (wait > 0 && (wait -= dt) <= 0) { wait = 0; if (comet?.state === "win") open((at + 1) % LEVELS.length); else comet = null; }
  if (swarm?.rest === 99) { if ((swarm.done -= dt) <= 0) { const n = at; open(n); say("Your turn"); } }
  else if (swarm?.rest && (swarm.rest -= dt) <= 0) nextRound();
}

function glow(kind, x, y, r, alpha = 1) { sky.globalAlpha = alpha; sky.drawImage(typeof kind === "string" ? GLOW[kind] : kind, x - r, y - r, r * 2, r * 2); }
function drawHole(p, x, y) {
  const r = p.r * scale; sky.save(); sky.translate(x, y); sky.globalCompositeOperation = "lighter"; glow("pink", 0, 0, r * 5.5, 0.55); sky.rotate(-0.4);
  for (let k = 0; k < 26; k++) { const q = k / 25, R = r * (1.35 + q * 2.1), a = clock * (3.2 - q * 2.2) + k * 2.4; sky.globalAlpha = 0.6 * (1 - q) + 0.12; sky.strokeStyle = `rgb(${mix([255, 240, 215], [255, 70, 120], q).map(Math.round)})`; sky.lineWidth = r * 0.1; sky.beginPath(); sky.ellipse(0, 0, R, R * 0.34, 0, a, a + 4.2); sky.stroke(); }
  sky.globalCompositeOperation = "source-over"; sky.globalAlpha = 1; sky.fillStyle = "#020208"; sky.beginPath(); sky.arc(0, 0, r, 0, 7); sky.fill();
  sky.globalCompositeOperation = "lighter"; sky.strokeStyle = "#ffe6c9"; sky.lineWidth = r * 0.09; sky.shadowColor = "#ff8a5c"; sky.shadowBlur = 14; sky.beginPath(); sky.arc(0, 0, r * 1.06, 0, 7); sky.stroke(); sky.shadowBlur = 0;
  for (let k = 0; k < 8; k++) { const R = r * (1.4 + k * 0.14); sky.globalAlpha = 0.5 - k * 0.05; sky.strokeStyle = "#ffcf9e"; sky.lineWidth = r * 0.09; sky.beginPath(); sky.ellipse(0, 0, R, R * 0.34, 0, 0.1, 3.04); sky.stroke(); }
  sky.restore();
}

// A white hole: like a black hole, but it pushes.
function drawPusher(p, x, y) {
  const r = p.r * scale; sky.save(); sky.translate(x, y); sky.globalCompositeOperation = "lighter"; glow("mint", 0, 0, r * 5, 0.6);
  for (let k = 0; k < 4; k++) { const q = (clock * 0.45 + k / 4) % 1; sky.globalAlpha = (1 - q) * 0.7; sky.strokeStyle = "#9dffd9"; sky.lineWidth = r * 0.09 * (1 - q) + 0.6; sky.beginPath(); sky.arc(0, 0, r * (1.1 + q * 2.6), 0, 7); sky.stroke(); }
  sky.globalAlpha = 1; sky.globalCompositeOperation = "source-over"; const f = sky.createRadialGradient(-r * 0.25, -r * 0.3, 0, 0, 0, r); f.addColorStop(0, "#ffffff"); f.addColorStop(0.6, "#d9fff1"); f.addColorStop(1, "#5fe0b4"); sky.fillStyle = f; sky.beginPath(); sky.arc(0, 0, r, 0, 7); sky.fill(); sky.restore();
}
function drawWormhole(x, y, way) {
  const r = MOUTH * scale; sky.save(); sky.translate(x, y); sky.scale(way, 1); sky.globalCompositeOperation = "lighter"; glow("violet", 0, 0, r * 2.6, 0.7);
  for (let k = 0; k < 14; k++) { const q = k / 13, a = clock * (2.6 - q * 1.4) + k * 1.9; sky.globalAlpha = 0.25 + 0.6 * q; sky.strokeStyle = `rgb(${mix([255, 170, 240], [130, 110, 255], q).map(Math.round)})`; sky.lineWidth = Math.max(1, r * 0.07); sky.beginPath(); sky.arc(0, 0, r * (0.18 + q * 0.82), a, a + 3.4); sky.stroke(); }
  sky.restore();
}
// Dust: soft clouds that slow the comet.
function drawDust(d) {
  const x = X(d.u, d.v), y = Y(d.u, d.v), r = d.r * scale; sky.globalCompositeOperation = "lighter";
  for (let k = 0; k < 9; k++) { const a = k * 2.4 + clock * 0.06 * (k % 2 ? 1 : -1), far = r * 0.55 * Math.sqrt(k / 9); glow("dust", x + Math.cos(a) * far, y + Math.sin(a) * far, r * 0.95, 0.3); }
  for (let k = 0; k < 26; k++) { const a = k * 2.4 + clock * 0.1, far = r * 0.94 * Math.sqrt((k + 0.5) / 26); glow("dust", x + Math.cos(a) * far, y + Math.sin(a) * far, 5, 0.8); }
  sky.globalCompositeOperation = "source-over"; sky.globalAlpha = 0.45; sky.strokeStyle = "#e8b98c"; sky.lineWidth = 1.5; sky.setLineDash([2, 6]); sky.beginPath(); sky.arc(x, y, r, 0, 7); sky.stroke(); sky.setLineDash([]); sky.globalAlpha = 1;
}
// A ring that makes the comet faster. The arrows run outwards.
function drawRing(x, y) {
  const r = RING * scale; sky.save(); sky.translate(x, y); sky.globalCompositeOperation = "lighter"; glow("gold", 0, 0, r * 1.9, 0.4);
  sky.strokeStyle = "#ffd98a"; sky.lineWidth = Math.max(2, r * 0.12); sky.beginPath(); sky.arc(0, 0, r, 0, 7); sky.stroke(); sky.rotate(clock * 0.7); sky.lineWidth = Math.max(1.4, r * 0.08);
  for (let k = 0; k < 3; k++) { sky.rotate((Math.PI * 2) / 3); const q = (clock * 0.9) % 1, d = r * (0.1 + 0.6 * q), s = r * 0.2; sky.globalAlpha = Math.sin(q * Math.PI); sky.beginPath(); sky.moveTo(d - s, -s); sky.lineTo(d, 0); sky.lineTo(d - s, s); sky.stroke(); }
  sky.restore();
}
// Wind: streaks that drift the way it blows.
function drawWind([au, av]) {
  const power = Math.hypot(au, av), du = au / power, dv = av / power, w = LONG + 400, h = WIDE + 400;
  sky.strokeStyle = "#bfe3ff"; sky.lineCap = "round"; sky.lineWidth = 1.6;
  for (let k = 0; k < 60; k++) {
    const go = clock * power * (0.9 + (k % 5) * 0.16), u = ((((k * 0.618) % 1) * w + du * go) % w + w) % w - 200, v = ((((k * 0.7549) % 1) * h + dv * go) % h + h) % h - 200, long = 30 + power * 0.22;
    sky.globalAlpha = 0.22 + 0.08 * (k % 4); sky.beginPath(); sky.moveTo(X(u, v), Y(u, v)); sky.lineTo(X(u + du * long, v + dv * long), Y(u + du * long, v + dv * long)); sky.stroke();
  }
  sky.globalAlpha = 1;
}
function orbitLine(u, v, r) { sky.globalAlpha = 0.6; sky.strokeStyle = "#cfe0ff"; sky.lineWidth = 1.6; sky.setLineDash([4, 8]); sky.beginPath(); sky.arc(X(u, v), Y(u, v), r * scale, 0, 7); sky.stroke(); sky.setLineDash([]); }

function draw(dt) {
  // Fading a little every frame never reaches zero, so fade in fewer, bigger steps.
  fade += dt; if (fade > 0.066) { trail.globalCompositeOperation = "destination-out"; trail.fillStyle = `rgba(0,0,0,${1 - Math.exp(-fade * (swarm ? (swarm.rest === 99 ? 0.5 : 1.5) : 1.9))})`; trail.fillRect(0, 0, W, H); trail.globalCompositeOperation = "lighter"; fade = 0; }
  sky.setTransform(dpr, 0, 0, dpr, 0, 0); sky.clearRect(0, 0, W, H); shake *= Math.exp(-dt * 7); if (shake > 0.2) sky.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  sky.globalCompositeOperation = "lighter";
  for (const [x, y, r, p] of stars) glow("white", x, y, r * 5, 0.25 + 0.35 * Math.sin(clock * 1.7 + p) ** 2);
  sky.globalAlpha = 1; if (level.wind) drawWind(level.wind);
  level.dust?.forEach(drawDust);
  if (level.starOrbit) orbitLine(...level.star, level.starOrbit.r);
  for (const p of level.planets) if (p.orbit) orbitLine(p.u, p.v, p.orbit.r);
  // the star
  const sx = X(...goal()), sy = Y(...goal()), beat = 1 + 0.07 * Math.sin(clock * 3), gone = comet?.state === "win" ? Math.max(0, 1 - (1.7 - wait) * 3) : 1, S = Math.max(16, 44 * scale) * beat * gone;
  if (gone > 0) {
    glow("gold", sx, sy, S * 5.4, 0.9); sky.save(); sky.translate(sx, sy); sky.rotate(clock * 0.25); sky.globalAlpha = 0.5;
    for (let k = 0; k < 10; k++) { sky.rotate(Math.PI / 5); const f = sky.createLinearGradient(0, 0, S * 3.4, 0); f.addColorStop(0, "rgba(255,214,130,.5)"); f.addColorStop(1, "rgba(255,190,90,0)"); sky.fillStyle = f; sky.beginPath(); sky.moveTo(0, -S * 0.12); sky.lineTo(S * (2.4 + (k % 2)), 0); sky.lineTo(0, S * 0.12); sky.fill(); }
    sky.globalAlpha = 1; sky.globalCompositeOperation = "source-over"; sky.fillStyle = "#fff4cf"; sky.shadowColor = "#ffc15e"; sky.shadowBlur = 24; sky.lineJoin = "round"; sky.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5, R = k % 2 ? S * 0.48 : S; sky.lineTo(Math.cos(a) * R, Math.sin(a) * R); } sky.closePath(); sky.fill(); sky.strokeStyle = "#ffd36f"; sky.lineWidth = S * 0.16; sky.stroke(); sky.restore();
  }
  sky.globalAlpha = 1; sky.globalCompositeOperation = "source-over";
  level.holes?.forEach((end, i) => drawWormhole(X(...end), Y(...end), i ? -1 : 1));
  level.rings?.forEach((ring) => drawRing(X(...ring), Y(...ring)));
  level.planets.forEach((p, i) => { const spot = planetAt(p, now()), x = X(...spot), y = Y(...spot); if (p.hole) drawHole(p, x, y); else if (p.g < 0) drawPusher(p, x, y); else { const s = art[i].width / dpr; sky.drawImage(art[i], x - s / 2, y - s / 2, s, s); } });
  sky.globalCompositeOperation = "lighter";
  if (ghost.length && !swarm) { sky.globalAlpha = 0.3; sky.strokeStyle = "#bcd4ff"; sky.lineWidth = 1.5; sky.setLineDash([2, 7]); sky.beginPath(); ghost.forEach(([u, v, jumped], i) => (jumped ? sky.moveTo(X(u, v), Y(u, v)) : i % 3 || sky.lineTo(X(u, v), Y(u, v)))); sky.stroke(); sky.setLineDash([]); }
  const cx = X(...level.start), cy = Y(...level.start);
  if (drag) {
    const a = aim();
    if (a.far > 14) {
      const c = launch(level, a.angle, Math.max(0.15, a.power)); for (let i = 1; i < 62 && c.state === "fly"; i++) { step(level, c); if (i % 6 === 0) glow("ice", X(c.u, c.v), Y(c.u, c.v), 11 - i * 0.09, 1 - i / 75); }
      const long = 26 + a.power * 64, dir = Math.atan2(Y(level.start[0] + Math.cos(a.angle), level.start[1] + Math.sin(a.angle)) - cy, X(level.start[0] + Math.cos(a.angle), level.start[1] + Math.sin(a.angle)) - cx), bx = cx - Math.cos(dir) * long, by = cy - Math.sin(dir) * long;
      const f = sky.createLinearGradient(cx, cy, bx, by); f.addColorStop(0, "rgba(140,220,255,.9)"); f.addColorStop(1, "rgba(255,120,170,.0)"); sky.globalAlpha = 1; sky.strokeStyle = f; sky.lineWidth = 7; sky.lineCap = "round"; sky.beginPath(); sky.moveTo(cx, cy); sky.lineTo(bx, by); sky.stroke();
    }
  } else if (!comet && !swarm && !ghost.length && at < 2) { // a small hint: a finger pulling back
    const t = (clock * 0.55) % 1, pull = Math.min(1, t * 1.7) * 90, hx = tall ? cx : cx - pull, hy = tall ? cy + pull * 0.7 : cy; sky.globalAlpha = Math.min(1, (1 - t) * 3) * 0.85; sky.strokeStyle = "#fff"; sky.lineWidth = 2; sky.beginPath(); sky.arc(hx, hy, 13, 0, 7); sky.stroke(); sky.beginPath(); sky.moveTo(cx, cy); sky.lineTo(hx, hy); sky.globalAlpha *= 0.4; sky.stroke();
  }
  if (!swarm && (!comet || comet.state === "fly")) { const x = comet ? X(comet.u, comet.v) : cx, y = comet ? Y(comet.u, comet.v) : cy; glow("ice", x, y, 46, 0.9); glow("white", x, y, 17, 1); }
  if (swarm) for (const c of swarm.all) if (c.state === "fly") glow(c.color.glow, X(c.u, c.v), Y(c.u, c.v), 8, 1);
  sparks = sparks.filter((s) => (s.life -= dt * s.fade) > 0); for (const s of sparks) { s.x += s.dx * dt; s.y += s.dy * dt; s.dx *= 1 - dt * 1.6; s.dy *= 1 - dt * 1.6; glow(s.kind, s.x, s.y, s.size * s.life, s.life); }
  rings = rings.filter((r) => (r.life -= dt * 1.5) > 0); for (const r of rings) { r.r += dt * 330; sky.globalAlpha = r.life * 0.6; sky.strokeStyle = r.kind === "gold" ? "#ffd98a" : r.kind === "pink" ? "#ff8ab5" : "#9fdcff"; sky.lineWidth = 3 * r.life; sky.beginPath(); sky.arc(r.x, r.y, r.r, 0, 7); sky.stroke(); }
  sky.globalAlpha = 1; sky.globalCompositeOperation = "source-over";
}

const tick = (dt) => { clock += dt; update(dt); draw(dt); };
let last = 0;
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (!window.filming) tick(dt); requestAnimationFrame(frame); }
let later; addEventListener("resize", () => { clearTimeout(later); later = setTimeout(resize, 120); });
resize();
const next = LEVELS.findIndex((_, i) => !won[i]);
open(next >= 0 ? next : 0);
requestAnimationFrame(frame);
// For making the clip in docs/ and for trying things in the console.
window.slingstar = { tick, open, shoot, learn: () => $("learn").click(), state: () => ({ at, shots, comet: comet?.state, round: swarm?.round, hits: swarm?.hits, say: $("say").textContent }) };

// Offline play. Pages opened from a file have no service worker.
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
