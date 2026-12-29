// Gravity. No page code here, so the tests can run it.
// The world is 1600 long and 900 wide. "u" runs along it, "v" across it.
export const LONG = 1600, WIDE = 900, TOP_SPEED = 950, PULL = 2600, STEP = 1 / 120, LIFE = 7;

export function launch(level, angle, power) {
  return { u: level.start[0], v: level.start[1], du: Math.cos(angle) * power * TOP_SPEED, dv: Math.sin(angle) * power * TOP_SPEED, age: 0, near: 1e9, state: "fly" };
}

// Moons and moving stars go round a point. They start when the comet starts, so the
// same shot always does the same thing. orbit: { r: how far, turn: speed, at: first angle }
const round = (u, v, o, time) => (o ? [u + Math.cos(o.at + o.turn * time) * o.r, v + Math.sin(o.at + o.turn * time) * o.r] : [u, v]);
export const planetAt = (p, time) => round(p.u, p.v, p.orbit, time);
export const starAt = (level, time) => round(...level.star, level.starOrbit, time);

// One small step in time. Every planet pulls, and closer planets pull harder.
// A planet with a negative g pushes.
export function step(level, c) {
  let [au, av] = level.wind || [0, 0];
  for (const p of level.planets) {
    const [pu, pv] = planetAt(p, c.age), x = pu - c.u, y = pv - c.v, d2 = x * x + y * y, d = Math.sqrt(d2);
    if (d < p.r + 6) { c.state = "crash"; c.hit = p; return; }
    const a = (PULL * (p.g || 1) * p.r * p.r) / (d2 * d);
    au += a * x; av += a * y;
  }
  c.du += au * STEP; c.dv += av * STEP;
  if (level.dust?.some((d) => inside(d, c))) { c.du *= SLOW; c.dv *= SLOW; }
  if (level.rings) throughRing(level.rings, c);
  c.u += c.du * STEP; c.v += c.dv * STEP;
  c.age += STEP;
  if (level.holes) throughWormhole(level.holes, c);
  const [su, sv] = starAt(level, c.age), s = Math.hypot(su - c.u, sv - c.v);
  if (s < c.near) c.near = s;
  if (s < 56) c.state = "win";
  else if (c.age > LIFE || c.u < -350 || c.u > LONG + 350 || c.v < -350 || c.v > WIDE + 350) c.state = "lost";
}

const inside = (o, c) => Math.hypot(o.u - c.u, o.v - c.v) < o.r;

// Dust takes away about 60% of the speed every second.
const SLOW = Math.exp(-0.9 * STEP);

// A ring makes the comet half as fast again. It has to leave the ring before that can happen again.
export const RING = 50, FASTER = 1.5;
function throughRing(rings, c) {
  const there = rings.some(([u, v]) => inside({ u, v, r: RING }, c));
  c.boosted = there && !c.inRing;
  c.inRing = there;
  if (c.boosted) { c.du *= FASTER; c.dv *= FASTER; }
}

// Into one end, out of the other, just as fast and in the same direction.
// A comet has to leave the second end before it can go through again.
export const MOUTH = 46;
function throughWormhole(ends, c) {
  const i = ends.findIndex(([u, v]) => Math.hypot(u - c.u, v - c.v) < MOUTH);
  c.jumped = i >= 0 && !c.inside;
  c.inside = i >= 0;
  if (!c.jumped) return;
  const from = ends[i], to = ends[1 - i];
  c.u += to[0] - from[0]; c.v += to[1] - from[1];
}
