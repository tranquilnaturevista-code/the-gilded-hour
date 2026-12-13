[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/tranquilnaturevista-code/the-gilded-hour/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/tranquilnaturevista-code/the-gilded-hour/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

# The Gilded Hour — one day on Mirror Lake

Dawn to dusk, one rod, and a market stall that wants its coins. You are
the angler on the old dock: pick a spot, charge the cast, strike the
instant the bobber plunges, then work the tension meter — reel hard,
ease off when the fish surges, and never let the strain find your
line's limit. Every catch is weighed, priced and written into the
ledger beside the lake, and the day's earnings buy better rods, stronger
lines and bait the legendary fish cannot refuse.

**Entry for the [make.fun bounty "Make the best fishing game"](https://make.fun/bounty/best-fishing-game-20261213-1200)** ($100, 50 places, closes 2026-12-14 12:00 UTC).

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080). No network, no install, no build step.

- **Aim & cast:** mouse position or A/D aims; hold **SPACE** or the mouse
  to charge the power meter, release to cast. Far casts reach deeper,
  rarer water — the NEAR / MID / FAR zones are marked on the lake.
- **Strike:** nibbles dip the bobber, but wait for the plunge and the
  flashing **!** with its shrinking ring. Strike inside the window —
  the middle of it is a *perfect hook*.
- **The fight:** hold to reel in, release to let the tension fall. The
  meter runs green → gold → red; deep in the red, line strain builds
  until the line snaps. A **!** over the fish telegraphs a surge: let
  it run or pay for it. Fish leap, thrash and take line back.
- **Three spots (keys 1–3):** Reed Shallows (quick small fish), Old Dock
  (a bit of everything), Deep Channel (slow bites, serious fish).
- **The day:** 06:00–20:00, and the lake re-lights itself as it runs —
  dawn mist, midday blue, the golden hour, dusk lantern-light. Species
  keep their own hours: trout at dawn, bass at golden hour, walleye and
  the Moon Carp only as the light dies.
- **12 species**, common bluegill to the legendary Golden Koi, each with
  its own colours, pattern, weight, market price and fight. Trophy
  specimens (★) pay half again.
- **Bait (Q/E):** garden worm, sweet corn, brass spinner, glow lure —
  each tempts a different crowd, and corn/glow are spent per cast.
- **Tackle shop (B):** spend the day's earnings on four rods (farther
  casts, stronger reels, more luck), four lines (more tension before
  the snap) and bait. Beat the market target in the ledger before dusk,
  take your grade (S–D), then fish the next day against a higher target
  with your gear kept.
- **H** help, **M** sound. All art is drawn in code and every sound is
  synthesised with WebAudio — no assets, no network requests.

## Source layout

Plain ES modules under `game/src/`, no library:

- `config-palette-and-tuning.js` — lake geometry, the day clock, keyframed dawn-to-dusk palettes
- `fish-species-and-spots.js` — 12 species, 3 spots, bait/rod/line tables, the catch roll
- `lake-state-and-day.js` — game state, purse, catch log, shop, day grading
- `cast-hook-and-tension.js` — charge/cast/wait/strike, the tension-and-surge fight
- `render-lake-and-angler.js` — sky, hills, water, dock, angler, bending rod, fish painter
- `render-hud-panels.js` — ledger panel, tension meter, title/catch/shop/dusk overlays
- `input-mouse-and-keys.js`, `sound-synth.js`, `seeded-random.js`, `screenshot-scenes.js`, `main-boot.js`

`main.ts` (Node 22) hands the entry in: it copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored
`vendor/makefun-game.ts`, unchanged from the kit. Screenshots are real
renders of the game's own `?shot=` scenes in headless Chromium.

MIT licensed — see `LICENSE`.
