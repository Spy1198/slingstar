// How the comets learn: an evolutionary algorithm.
//
// A try is an angle and a power. The first 200 tries are random. After every round the
// best ones are kept, and the next 200 are copies of them with small random changes.
// The changes get smaller every round. Nothing tells the comets where the planets are.

export const SIZE = 200;
const NEW_IDEAS = 12; // a few stay random, in case the others are stuck

const randomTry = (random) => [(random() - 0.5) * 2.4, 0.4 + random() * 0.6];
export const firstTries = (random = Math.random) => Array.from({ length: SIZE }, () => randomTry(random));

// comets: the last round. Each has its try, its state and how near it came to the star.
export function nextTries(comets, round, random = Math.random) {
  const distance = (c) => (c.state === "win" ? -1 : c.near);
  const hits = comets.filter((c) => c.state === "win").length;
  const best = [...comets].sort((a, b) => distance(a) - distance(b)).slice(0, Math.max(12, Math.min(hits, 40)));
  const spread = 0.22 * 0.62 ** round;
  const change = () => (random() + random() + random() - 1.5) * 1.6 * spread;
  return Array.from({ length: SIZE }, (_, i) => {
    if (i < NEW_IDEAS) return randomTry(random);
    const [angle, power] = best[Math.floor(random() * best.length)].try;
    return [angle + change(), Math.min(1, Math.max(0.35, power + change() * 0.6))];
  });
}
