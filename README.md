# makefun-ashen-banner-burn

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/vora95/makefun-ashen-banner-burn/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/vora95/makefun-ashen-banner-burn/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Ashen Banner** — turn-based tactics on a readable 10×8 grid. Four heroes
(Blade, Archer, Mage, Medic) face raider AI across three hand-built missions:
cross the Ember Ford bridge, fight through the Ashen Grove, and break the
captain on the hill. Cyan tiles show every move, red rings show who is in
range, and hovering a foe previews the exact hit chance and damage — with
the reasons (forest and ruin cover, high ground, flanks) spelled out before
you commit. Each hero has an ability that combines with positioning:
Dash-Strike, Long Shot through cover, Ember Nova splash, Field Mend. The
turn-order rail, unit cards and battle log explain every hit and every miss.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# then serve game/ with any static server and open index.html
python3 -m http.server -d game 8080
```

Controls: click a hero, click a cyan tile to move, click a red-ringed foe
to strike. **Q** ability, **Tab** next hero, **Space** end turn, **R** restart.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
