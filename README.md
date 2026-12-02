[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/y7540590-blip/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/y7540590-blip/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# VOIDLIGHT — a neon arcade shooter

A complete arcade game built for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). It runs offline in a desktop browser from static files — no build step, no network requests, no assets to download.

## The game

You fly the last light-ship against the swarm. Steer, weave through bullet
patterns, and break the waves — a mothership drops in every fifth wave.

- **One rule to learn:** dodge, shoot, survive. Fire is automatic.
- **Risk pays:** graze enemy bullets for bonus points and build a combo
  multiplier that grows with every kill.
- **Escalation:** each wave adds faster drones, weaving hunters and armoured
  tanks; every fifth wave a mothership fires radial bullet rings.
- **Power-ups:** S spread shot, R rapid fire, H shield — dropped by kills.
- **Complete:** score at the top, lives in the corner, wave number, and a
  game-over screen with the final score. R or click restarts instantly.

## Scoring

- Drone 100, weaver 200, tank 400, mothership 5000 — each multiplied by
  `1 + combo × 0.1`, with the combo capped at 8 and a 2-second window.
- Grazing an enemy bullet (a near miss) scores 25 × the same multiplier and
  feeds the combo, so flying close to danger is the fastest way to climb.
- Clearing a wave pays a 500 × wave bonus.

## Controls

| Input | Action |
| --- | --- |
| Mouse or WASD / arrows | Steer the ship |
| Hold Shift | Focus — slower, tighter movement |
| P | Pause |
| M | Mute |
| Enter / click | Start, restart after game over |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `game/index.html` — the page; `game/src/` holds one job per file:
  `config.js` tuning, `random.js` seeded RNG, `input.js` keyboard and mouse,
  `audio.js` synthesised sound, `entities.js` factories, `world.js` rules,
  `render.js` drawing, `shots.js` screenshot scenes, `main.js` the loop.
- `screenshots/` — three real renders of the game's own code: title, mid-play
  and game over, taken at `?shot=start|play|end&seed=1`.
- `shots.json` — the shot list used to take them.
- `serve.ts` — a tiny static server for local play-testing.

## License

MIT — see `LICENSE`.
