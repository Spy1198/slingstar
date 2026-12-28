import { PLANETS } from "./levels.js";

// Clouds, glows and planets, all made from noise. There are no image files.

const table = Float32Array.from({ length: 4096 }, (_, i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); });
export function noise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
  const r = (i, j) => table[((i * 57 + j * 131 + seed * 977) % 4096 + 4096) % 4096];
  return (r(xi, yi) * (1 - s) + r(xi + 1, yi) * s) * (1 - t) + (r(xi, yi + 1) * (1 - s) + r(xi + 1, yi + 1) * s) * t;
}
export const clouds = (x, y, seed, n = 5) => { let v = 0, k = 0.5; for (let i = 0; i < n; i++) { v += noise(x, y, seed + i) * k; x *= 2.03; y *= 2.03; k *= 0.5; } return v; };
export const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);
export const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
export function glowPicture(color, size = 128) {
  const c = canvas(size, size), g = c.getContext("2d"), r = size / 2, f = g.createRadialGradient(r, r, 0, r, r, r);
  f.addColorStop(0, `rgba(255,255,255,1)`); for (let i = 1; i <= 12; i++) { const q = i / 12; f.addColorStop(q, `rgba(${color},${0.95 * (1 - q) ** 3.2})`); }
  g.fillStyle = f; g.fillRect(0, 0, size, size); return c;
}
// scale: screen pixels for one world unit. at: the level.
export function planetPicture(p, i, at, scale) {
  const r = Math.max(4, p.r * scale), pad = r * 1.6, size = Math.ceil((r + pad) * 2), c = canvas(size, size), g = c.getContext("2d"), m = size / 2;
  if (p.hole || p.g < 0) return c;
  const [base, bright, dark] = PLANETS[(i * 2 + at) % PLANETS.length], seed = i * 13 + at * 7, bands = (i + at) % 2 === 0;
  const air = g.createRadialGradient(m, m, r * 0.9, m, m, r * 1.55);
  air.addColorStop(0, `rgba(${bright},.5)`); air.addColorStop(0.25, `rgba(${base},.2)`); air.addColorStop(1, `rgba(${base},0)`);
  g.fillStyle = air; g.fillRect(0, 0, size, size);
  const d = Math.ceil(r * 2) + 2, img = g.createImageData(d, d);
  const lx = -0.55, ly = -0.6, lz = 0.58;
  for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) {
    const nx = (x - d / 2) / r, ny = (y - d / 2) / r, q = nx * nx + ny * ny;
    if (q > 1.03) continue;
    const nz = Math.sqrt(Math.max(0, 1 - q)), sx = Math.atan2(nx, nz + 0.001), tilt = ny * 0.94 + nx * 0.34;
    let t;
    if (bands) t = 0.5 + 0.5 * Math.sin(tilt * 11 + clouds(sx * 2 + 9, tilt * 5, seed, 4) * 6);
    else t = Math.min(1, Math.max(0, (clouds(sx * 2.4 + 5, tilt * 2.6 + 5, seed) - 0.3) * 2.4));
    let col = t < 0.5 ? mix(dark, base, t * 2) : mix(base, bright, t * 2 - 1);
    const light = Math.max(0, nx * lx + ny * ly + nz * lz), rim = Math.pow(1 - nz, 3) * (0.25 + light);
    const k = 0.07 + 1.12 * light, o = (y * d + x) * 4;
    for (let j = 0; j < 3; j++) img.data[o + j] = Math.min(255, col[j] * k + bright[j] * rim * 0.9);
    img.data[o + 3] = 255 * Math.min(1, Math.max(0, (1 - Math.sqrt(q)) * r + 0.5));
  }
  const ball = canvas(d, d); ball.getContext("2d").putImageData(img, 0, 0);
  const ring = p.r > 78 && bands;
  const drawRing = (front) => { g.save(); g.translate(m, m); g.rotate(-0.35); g.beginPath(); g.rect(-size, front ? 0 : -size, size * 2, size); g.clip(); for (let k = 0; k < 16; k++) { g.beginPath(); g.ellipse(0, 0, r * (1.32 + k * 0.034), r * (1.32 + k * 0.034) * 0.26, 0, 0, 7); g.strokeStyle = `rgba(${bright},${0.12 + 0.5 * noise(k * 0.9, 3, seed)})`; g.lineWidth = r * 0.03; g.stroke(); } g.restore(); };
  if (ring) drawRing(false);
  g.drawImage(ball, m - d / 2, m - d / 2);
  if (ring) drawRing(true);
  return c;
}
