# makefun-gardening-game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/lacolavietnam/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/lacolavietnam/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpatch Garden** — a complete 2D gardening game for the make.fun "Make the best gardening game" bounty. Till 24 garden beds, sow five crops (tomato, carrot, pumpkin, sunflower, strawberry), keep them watered through four seasons, pull weeds, chase off pests, fill orders and harvest for coins. A season lasts 7 days and a full year is 28 days, from Spring to Winter — pumpkins love Autumn, tomatoes love Summer, and every crop grows faster in its favourite season.

How it plays: pick a tool (Hoe, Plant, Water, Harvest, Weed), walk the gardener with WASD or the arrow keys, or just click a bed. Crops only grow while their soil stays moist, so the watering can earns its keep. Ripe crops glow gold. The seed shop sells more seeds, the order board pays bonuses for bulk harvests, and every day ends with a clean summary before the next dawn — weeds and pests included.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no dependencies, no network: the game is plain static files under `game/` and plays offline in desktop Chrome. Keyboard (1–5 tools, Q cycle seed, B shop, Space use tool, P pause, M mute, R restart) and mouse both work.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game running in headless Chromium, staged deterministically from seed 7 (`shots.json`): the title over a fresh planted garden, mid-day watering with crops at several growth stages, a harvest with a full basket, and an Autumn evening with the seed shop open.

## Layout

- `game/index.html` — the page; `game/src/` is split by job: `config.js` (constants, crops, seasons), `world.js` (rules and state), `crops.js` (plant art), `render.js` (canvas drawing), `input.js` (keyboard + mouse), `audio.js` (synthesised WebAudio sounds), `shots.js` (deterministic screenshot scenes), `main.js` (loop and screens).
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (run it with `MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `serve.ts` — tiny dev static server for `game/`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
