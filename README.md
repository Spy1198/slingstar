# Slingstar

**[Play it here](https://spy1198.github.io/slingstar/)** on a computer or a phone. No account needed.

[![A comet swings round a black hole into a star, then 200 comets learn to do the same](docs/slingstar.gif)](https://spy1198.github.io/slingstar/)

Pull back, let go, hit the star. Planets and black holes bend your shot.

There are 81 levels in 9 worlds. Later worlds add moons, white holes that push, wormholes, stars that move, dust that slows you down, rings that speed you up, and wind.

Or press **Watch 200 comets learn**. In the first round nearly all of them miss. A few rounds later most of them curve round the planets and hit.

It is plain HTML, CSS and JavaScript. There is no framework, no library and no image files in the game apart from its icons. The planets and clouds are made from noise.

I built this project with the help of Claude Code.

## How the comets learn

It is an evolutionary algorithm, not a neural network.

1. 200 comets start with a random angle and a random power.
2. The ones that hit, or came nearest, are kept.
3. The next 200 are copies of those with small random changes. 12 stay fully random, in case the rest are stuck.
4. The changes get smaller every round. It stops when more than 70% hit, or after 10 rounds.

Nothing tells the comets where the planets are. They only find out how near they came. The code is in [`js/learner.js`](js/learner.js).

## How the levels were made

The first 9 levels came first. For the other 72, a script made random layouts and kept a level only if:

- it can be won, and gets harder through the world
- the new idea matters: without the moon, wormhole, dust or wind, most winning shots would miss
- the 200 comets can learn it from several different starts

## Run it

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly does not work, because browsers only load JavaScript modules from a web server.

Run the tests with `node --test`. One test per level checks that the comets go from under 15% hits to over 60%.

The game works offline after the first visit. After changing it, run `node scripts/update-files.js`, which writes a new file list into `sw.js`. The tests fail if you forget.

## The files

| File | What it does |
|---|---|
| `js/physics.js` | Gravity, dust, rings and wind, one small step at a time |
| `js/learner.js` | How the 200 comets learn |
| `js/levels.js` | The 81 levels, the 9 worlds and their colours |
| `js/pictures.js` | Makes the planets, clouds and glows |
| `js/main.js` | The page: aiming, drawing, sound and levels |
| `sw.js` | Keeps a copy, so the game opens without internet |

## Limits

- The gravity is made to feel good and is not real astronomy.
- Finished levels are saved in your browser, so another device starts again.

## Licence

MIT, see [LICENSE](LICENSE). The fonts are Unbounded and Outfit, under the SIL Open Font License.
