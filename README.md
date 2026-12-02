# makefun-gardening-game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/lacolavietnam/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/lacolavietnam/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpatch Garden** — a complete 2D gardening game for the make.fun "Make the best gardening game" bounty, now in its sixth season. Till 24 garden beds and grow seven crops (tomato, carrot, corn, pumpkin, sunflower, strawberry, melon), each paying off on its own schedule — carrots are quick coin, melons are the slow fortune. A season lasts 7 days and a full year is 28 days, from Spring to Winter; every crop grows faster in its favourite season.

New in season six: **bigger plants, and a garden that feels lived in**. The whole planting in every bed grows larger — hero crops and their companions both — and the youngest sprouts are drawn bold, so no sown bed ever reads as an empty brown box, even when the screenshots shrink to a contact sheet. Fruit wears a dark rim to hold its edge at small sizes, corn ears are plumper with fatter kernels, and the sun now travels a road that never crosses the title. The garden gains its furniture: a climbing vine trellised along the top fence (flowering all year, bare twigs under snow in winter), a wheelbarrow parked against the bottom fence heaped with the morning's pickings, and a birdhouse on a pole beside the beds — snow on its roof in winter, a small blue bird on its perch on fair days. The seasons' colours are graded apart, too, so the four screenshots read as four different lights at a glance: fresh spring blue, rich summer blue, deep autumn amber, crisp winter white.

New in season five: **the garden, painted properly**. This pass is all about what meets the eye. Every bed is now a little planting, not a lone sprout — a hero crop at full detail flanked by younger companions of the same kind, rooted in gradient soil with furrows that have shadow *and* highlight, speckled clods, and a damp sheen when the bed is watered. The crops themselves carry more of their character: veined leaves, curling tomato tendrils, dotted corn kernels with silk at the tip, a second ring of petals inside every sunflower, strawberry runners with baby plants, a curly stem and a youngster alongside each ripe pumpkin. Around the beds there is a world now — a tree line along the horizon that blossoms in spring, gilds in autumn and stands bare and snow-capped in winter, a little farmhouse on the hill with one lit window, drifting clouds and birds in the sky band, wildflowers and grass tufts in the gaps between the beds, wood grain and nail heads on the fence, and a gardener with a smile, sun on her cheeks, and a visible arc of water droplets pouring from her can. The four screenshots have been re-staged as hero scenes to match — spring, the cover, now shows the whole growth story on one screen, from fresh sprouts to the first ripe fruit, with the basket already started.

New in season four: **the four seasons, worn on the garden's sleeve**. The year no longer just turns — it *shows*. Spring arrives in fresh greens with blossom petals on the wind and pink along the fence; summer runs lush and bright under golden light, bees and butterflies everywhere; autumn gilds the beds, thins the flower border to amber, and drops its leaves over the harvest; and winter pales the whole garden — snow drifts settle on the untouched beds, frost rims the worked soil and dusts the last crops' leaves, the fence stands bare under its snow caps, and the bees stay home in the hive. The seasons bite, too: each has its own climate, so summer's long days hurry every crop along while winter frost slows everything still in the ground to a crawl — favoured crop or not. Time the year's last plantings so the harvest beats the frost.

New in season three: **bees**. Once a crop opens its flowers, the garden's bees may pollinate it on their dawn rounds — a pollinated crop (look for the little bee hovering over its bed) grows 25% faster and sells for 25% more, and the bonus stacks with fertilizer, so a fed, bee-kissed crop is the prize of the garden. Butterflies drift over the beds on sunny days, ripe harvests burst into golden star sparkles, and the garden itself has been rebuilt prettier: a wooden post-and-rail fence with a flower border, and warm golden-hour light on sunny days.

From season two: **weather**. Every day is sunny, cloudy or rainy, and tomorrow's forecast is always on screen — rain soaks every tilled bed for free, cloud cover keeps the soil damp, so the smart gardener plants with one eye on the sky. **Fertilizer** (tool 6) makes a crop grow 50% faster and sell for 50% more; buy bags in the shop, or pull weeds onto the **compost heap** — three compost ripen into a free bag. And the gardener now climbs a rank ladder, from Seedling to Garden Master, shown on the top bar and the year's-end card.

How it plays: pick a tool (Hoe, Plant, Water, Harvest, Weed, Feed), walk the gardener with WASD or the arrow keys, or just click a bed. Crops only grow while their soil stays moist, so the watering can earns its keep — except on rainy days. Ripe crops glow gold; fed crops sparkle. The seed shop sells more seeds and fertilizer, the order board pays bonuses for bulk harvests (fill the whole board and fresh orders post at once), and every day ends with a clean summary — tomorrow's weather included.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no dependencies, no network: the game is plain static files under `game/` and plays offline in desktop Chrome. Keyboard (1–6 tools, Q cycle seed, B shop, Space use tool, P pause, M mute, R restart) and mouse both work.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game running in headless Chromium, staged deterministically from seed 7 (`shots.json`), and they tell the year as a story: **spring**, the cover — the whole growth arc on one screen, seeds to first ripe fruit, fed sparkles and bees, the basket already started, and the gardener mid-watering under drifting blossom; **summer** at full stretch — lush clustered crops at every stage, bees on the flowers, the watering can in hand in golden light; the **autumn** harvest — golden beds, ripe pumpkins and sunflowers, a working basket and star sparkles under falling leaves; and **winter** — the last crops standing frosty in the snow, the youngest beds snow-dusted in the back row, the fence and the tree line bare under the pale sky.

## Layout

- `game/index.html` — the page; `game/src/` is split by job: `config.js` (constants, crops, seasons, weather), `world.js` (rules and state), `crops.js` (plant art), `render.js` (canvas drawing), `input.js` (keyboard + mouse), `audio.js` (synthesised WebAudio sounds), `shots.js` (deterministic screenshot scenes), `main.js` (loop and screens).
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (run it with `MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `serve.ts` — tiny dev static server for `game/`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
