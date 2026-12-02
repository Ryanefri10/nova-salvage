# Nova Salvage

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Ryanefri10/nova-salvage/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Ryanefri10/nova-salvage/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A wave-based arcade salvage shooter for the [make.fun bounty "Make the best arcade game"](https://make.fun/bounty/best-arcade-game-20261201-2000) (best-arcade-game-20261201-2000).

Steer the salvage skiff through the void swarm. Harvest falling star-cores,
blast motes, weavers and bulwarks, and build a combo up to x5 — but every hit
resets it, and every core that slips past does too. Waves escalate in count and
speed; bulwarks shoot back. Three lives, then the run ends on a game-over
screen with your final score.

## How to play

- **← → / A D** — steer, or move the **mouse** and the skiff follows
- **Space / click (hold)** — fire salvage bolts
- **P** — pause, **M** — sound on/off, **Enter** — launch / fly again

The HUD shows the score across the top, the wave number top-left, and your
lives as ship icons in the top-right corner. Pickups: gold cores pay 250,
blue cells raise a shield, orange cells trigger 8 seconds of overdrive
(double fire).

## Run it

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

The game is plain static files under `game/` with no network request and no
build step. Sounds are synthesised with WebAudio; nothing is downloaded.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library.

## License

MIT — see [LICENSE](LICENSE).
