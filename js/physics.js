// Gravity. No page code here, so the tests can run it.
// The world is 1600 long and 900 wide. "u" runs along it, "v" across it.
export const LONG = 1600, WIDE = 900, TOP_SPEED = 950, PULL = 2600, STEP = 1 / 120, LIFE = 7;

export function launch(level, angle, power) {
  return { u: level.start[0], v: level.start[1], du: Math.cos(angle) * power * TOP_SPEED, dv: Math.sin(angle) * power * TOP_SPEED, age: 0, near: 1e9, state: "fly" };
}

// One small step in time. Every planet pulls, and closer planets pull harder.
export function step(level, c) {
  let au = 0, av = 0;
  for (const p of level.planets) {
    const x = p.u - c.u, y = p.v - c.v, d2 = x * x + y * y, d = Math.sqrt(d2);
    if (d < p.r + 6) { c.state = "crash"; c.hit = p; return; }
    const a = (PULL * (p.g || 1) * p.r * p.r) / (d2 * d);
    au += a * x; av += a * y;
  }
  c.du += au * STEP; c.dv += av * STEP;
  c.u += c.du * STEP; c.v += c.dv * STEP;
  c.age += STEP;
  const s = Math.hypot(level.star[0] - c.u, level.star[1] - c.v);
  if (s < c.near) c.near = s;
  if (s < 56) c.state = "win";
  else if (c.age > LIFE || c.u < -350 || c.u > LONG + 350 || c.v < -350 || c.v > WIDE + 350) c.state = "lost";
}
