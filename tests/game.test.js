import test from "node:test";
import assert from "node:assert/strict";
import { launch, step, planetAt, starAt } from "../js/physics.js";
import { LEVELS, SKIES, WORLDS, PER_WORLD } from "../js/levels.js";
import { SIZE, firstTries, nextTries } from "../js/learner.js";

function makeRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function fly(level, angle, power) {
  const comet = launch(level, angle, power);
  while (comet.state === "fly") step(level, comet);
  comet.try = [angle, power];
  return comet;
}
const empty = { start: [170, 450], star: [1400, 450], planets: [] };

test("with no planets a comet flies straight", () => {
  const comet = fly(empty, 0, 0.8);
  assert.equal(comet.state, "win");
  assert.equal(comet.v, 450);
});

test("a planet bends the path towards itself", () => {
  const below = { ...empty, planets: [{ u: 800, v: 700, r: 80 }] };
  const comet = launch(below, 0, 0.8);
  for (let i = 0; i < 100; i++) step(below, comet);
  assert.ok(comet.v > 450);
});

test("a comet that touches a planet crashes", () => {
  assert.equal(fly({ ...empty, planets: [{ u: 800, v: 450, r: 80 }] }, 0, 0.8).state, "crash");
});

test("every flight ends", () => {
  for (const level of LEVELS) for (const [angle, power] of firstTries(makeRandom(1))) assert.notEqual(fly(level, angle, power).state, "fly");
});

test("every level has its own sky", () => assert.equal(SKIES.length, LEVELS.length));

test("every world is full", () => assert.equal(LEVELS.length, WORLDS.length * PER_WORLD));

test("a planet with a negative g pushes", () => {
  const above = { ...empty, planets: [{ u: 800, v: 700, r: 40, g: -5 }] };
  const comet = launch(above, 0, 0.8);
  for (let i = 0; i < 100; i++) step(above, comet);
  assert.ok(comet.v < 450);
});

test("a comet goes through a wormhole once and keeps its speed", () => {
  const level = { ...empty, holes: [[600, 450], [1000, 200]] };
  const comet = launch(level, 0, 0.8);
  let jumps = 0;
  while (comet.u < 1200) { step(level, comet); if (comet.jumped) jumps++; }
  assert.equal(jumps, 1);
  assert.equal(comet.v, 200);
  assert.equal(comet.du, 760);
});

test("moons and moving stars keep their distance", () => {
  const orbit = { r: 100, turn: 1.5, at: 0.4 };
  for (const time of [0, 1, 5]) {
    const [u, v] = planetAt({ u: 800, v: 450, orbit }, time), [a, b] = starAt({ star: [1300, 400], starOrbit: orbit }, time);
    assert.ok(Math.abs(Math.hypot(u - 800, v - 450) - 100) < 1e-9);
    assert.ok(Math.abs(Math.hypot(a - 1300, b - 400) - 100) < 1e-9);
  }
});

test("dust slows a comet and a ring makes it faster, once", () => {
  const speed = (c) => Math.hypot(c.du, c.dv);
  const slow = launch(empty, 0, 0.8), quick = launch(empty, 0, 0.8), start = speed(slow);
  for (let i = 0; i < 100; i++) { step({ ...empty, dust: [{ u: 500, v: 450, r: 200 }] }, slow); step({ ...empty, rings: [[500, 450]] }, quick); }
  assert.ok(speed(slow) < start);
  assert.ok(Math.abs(speed(quick) - start * 1.5) < 1e-6);
});

test("wind blows a comet along", () => {
  const level = { ...empty, wind: [0, 150] }, comet = launch(level, 0, 0.8);
  for (let i = 0; i < 100; i++) step(level, comet);
  assert.ok(comet.v > 450);
});

for (const [i, level] of LEVELS.entries()) {
  test(`level ${i + 1}: the comets learn to hit the star`, () => {
    const random = makeRandom(i + 1);
    let comets = firstTries(random).map((t) => fly(level, ...t));
    const hits = () => comets.filter((c) => c.state === "win").length;
    const first = hits();
    for (let round = 1; round < 10 && hits() <= SIZE * 0.7; round++) comets = nextTries(comets, round, random).map((t) => fly(level, ...t));
    assert.ok(first < SIZE * 0.15, `${first} hits at the start`);
    assert.ok(hits() > SIZE * 0.6, `${hits()} hits at the end`);
  });
}
