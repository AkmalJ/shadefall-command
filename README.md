# SHADEFALL COMMAND

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/AkmalJ/shadefall-command/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/AkmalJ/shadefall-command/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Strike from the moving shadow ×2 — 96 unit forms, 96 abilities, 96 foes,
12 bosses, 24 battles, 96 relics, 16 terrains.**

v18: key-art title screen chosen from four rendered candidates (floating-island
arena, eclipse, rogue mid-strike in the shade band), painterly key-light finish
on every unit, campaign world with dawn/gloom light, seam waterfalls and
cobblestone war-road, premium zoned HUD, end ledger on the same floating isle.

A turn-based tactics campaign fought under a sliding eclipse. Every round the
shadow band moves across the rectangular tactics grid; any unit standing in
shade deals double damage with 50% crit. Plan the shadow, read the exact
forecast, watch enemy intents, and climb 3 acts to the Eclipse Throne.

## How to play

- **Enter** — begin the campaign, then enter each battle from the map.
- **Click a unit** — cyan corner ticks mark its move range, red corner
  brackets mark foes in strike range, violet cells between the two glowing
  diagonal guide lines are the moving shade band.
- **1–4** — pick an ability. The forecast panel shows exact damage, crit,
  cover, high ground, counter, and whether the target falls.
- **Enter** — unleash the selected ability. **Space** — end turn.
- **C** — war codex. **M** — mute. **R** — new run after the ledger.

## Systems

- 24 classes × 4 ranks = 96 unit forms, 4 abilities each (96), 6 schools.
- Individual initiative turn order, enemy AI that hunts shade and high ground,
  intent badges with exact incoming damage, boss phase II below half HP.
- School synergy: 2+ of one school grants +1 ATK/+1 DEF squad-wide (3+ grants
  +2 ATK), previewed on every recruit card with the win relic.
- 16 terrains (forest cover, hill high ground, fort, water, ruin, ember burn,
  shrine heal, thornfield, crystal spire, ashen mire, moon bridge, lava flow,
  frozen lake, moon grove, sun spire), poison+burn,
  slow, freeze, counterattacks, AoE, heals, buffs. Relics buff the whole squad.
  Battlefields generate as coherent, densely dressed places per act — forest
  stands, ember scars, rivers, ash mires — with a terrain legend in frame.
- Dedicated title and run-ledger scenes under a giant eclipse; the campaign
  map is a living three-biome world with landmarks, act gates and a war-road.
- 24-battle branching campaign over 3 acts, boss every 8th battle, recruit
  draft 1-of-3, relics, gold, seeded runs, scored run ledger.
- Procedural WebAudio score and per-action SFX from one chord field; mute is total.
- All art is code-drawn vector with volume shading; no generated assets, no network.

## Run locally

```sh
node serve.ts        # http://localhost:8917
node main.ts         # writes the grader dossier
```

MIT licensed. Built for the make.fun best turn-based tactics game bounty.
