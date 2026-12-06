# best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Sanderbondd/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Sanderbondd/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Farlight — Survey of the Emberline Reach.** Pilot the survey skiff *Kestrel* through a procedurally seeded star system: scan for hidden sites, survey all six — a derelict freighter, an asteroid field, a fuel cache, a data vault, a humming monolith and a wandering comet — and bring the chart home to Meridian Gate. Fuel is short, the star is hot, and the far dark pays best.

## How it plays

- **W / ↑** thrust, **A/D / ←/→** steer, **S / ↓** retro-brake. The ship drifts — thrust is a decision, not a button.
- **E** fires a scan pulse that charts every site in range. Unscanned sites are only faint dots.
- **Click the map** to set a course; the skiff steers itself there and brakes to arrive.
- Hold close to a site to survey it (2.5 s). Each discovery pays salvage and data and writes a line in the ship's log.
- **Fuel** burns on thrust and scan. Refuel at Meridian Gate or at Depot 9. Run dry far from help and you drift.
- **Hull** takes hits in the asteroid field and heat near the star Ember.
- Survey all six sites, then dock at Meridian Gate — slow and close — to file the survey and win.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files. `?seed=N` fixes the system's layout; `?shot=start|play|discovery|end` stages a screenshot scene (see `shots.json`).

## Layout

- `game/index.html` — the page, one full-window canvas.
- `game/src/config.js` — every tuning number, colour and place.
- `game/src/random.js` — the seeded random generator.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/world.js` — the rules: drift, gravity, heat, scanning, surveying, the log, win and loss.
- `game/src/render.js` — drawing only: the system, the HUD, the log, the minimap.
- `game/src/shots.js` — the staged screenshot scenes and their autopilot.
- `game/src/main.js` — boot and the one loop.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — a tiny static server for local play.

---

<sub>Entered on [make.fun](https://make.fun/?ref=z8psr1yx&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
