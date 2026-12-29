# best-curling-game-20261228-2125

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/aaa1112-hyl/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/aaa1112-hyl/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

# Aurora House — Curling Clash

A complete, original curling game that plays offline in a desktop browser.
You (aurora teal) face the Rival (coral red) over **4 ends, 6 stones each
per end**, on a pebbled ice sheet seen from above: hack, hog lines, guards,
the house, and a brush that leaves a polished trail on the ice.

## Features

- Full match flow: alternating deliveries, hammer (last stone) shown on the
  scoreboard, per-end scoreboard plus totals, extra ends on a tie, end
  summaries with counting stones ringed in gold, and a match result screen
  with your stats (stones thrown, draws in house, takeouts, guards, sweep time).
- Real stone physics: ice friction, spin curl that bends late, equal-mass
  collisions for takeouts, raises and freezes.
- Sweeping that matters: hold SPACE / S / mouse, wiggle the mouse, or hold
  the on-screen brush button. Sweeping reduces friction and curl, and the
  brush visibly scrubs ahead of the stone leaving a polished trail.
- An AI rival that draws to the button, guards a lead, draws around guards,
  and hits takeouts when you are counting.
- Simplified house rules, stated in-game: stones past a sideline or the back
  line are out; a delivery stopping short of the far hog line without
  touching a stone is removed; free-guard zone for the first 4 deliveries
  (remove an opponent guard and it is restored, your stone taken off).
- Synthesised WebAudio sound (slide rumble, stone clacks, brush swish,
  score chimes) with a mute toggle. No audio files, no network requests.

## How to play

- **Aim:** mouse, or ↑ / ↓. The dotted guide predicts the stone's path.
- **Curl:** ← / → sets in-turn / out-turn spin.
- **Throw:** hold SPACE or the mouse to charge power (the white tick is
  draw weight to the button), release to slide.
- **Sweep:** while the stone slides, hold SPACE / S / mouse, wiggle the
  mouse fast, or hold the HOLD TO SWEEP button.
- **Keys:** ENTER confirm/start/next end, H help, M mute, P pause,
  R restart. The whole game is playable by keyboard alone.

Scoring: only the team with the closest stone in the house scores, one
point per stone closer than the opponent's best. The team that did not
score takes the hammer next end; a blank end keeps the hammer.

## Run it

Open `game/index.html` in a desktop browser (double-click works — classic
scripts, no build step, fully offline), or serve the folder:

```sh
python3 -m http.server 8000 --directory game
# then visit http://localhost:8000/
```

Deterministic screenshot scenes: `game/index.html?shot=cover&seed=1`
(also `play`, `end`, `match` — see `shots.json`).

To build the make.fun dossier (Node 22):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json` via the vendored `vendor/makefun-game.ts`.

## Layout

- `main.ts` — dossier builder entry point (Node 22, standard library only)
- `vendor/makefun-game.ts` — make.fun game library, copied from the kit
- `game/index.html`, `game/style.css` — page shell and DOM controls
- `game/src/config.js` — sheet geometry, teams, tuning
- `game/src/random.js` — seeded RNG for reproducible scenes/AI
- `game/src/audio.js` — synthesised WebAudio sound
- `game/src/physics.js` — friction, curl, sweeping, collisions, scoring
- `game/src/ai.js` — rival shot selection (draw / guard / takeout)
- `game/src/render.js` — ice, house, stones, brush trail, HUD, panels
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — match state machine, input, render loop
- `screenshots/` — real renders of the game (cover first)

---
<sub>Entered on [make.fun](https://make.fun/?ref=fhvxzr4c&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
