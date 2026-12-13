// Enemy AI: pick the best expected-value action — move into range and cover,
// then strike the hero it can hurt most (finishing blows first).
import { CLASSES } from "./units.js";
import { reachableTiles, shotPreview, attackRange, dist } from "./combat.js";
import { terrainAt } from "./maps.js";

export function planEnemyAction(mission, units, foe) {
  const heroes = units.filter((u) => !u.dead && u.side === "hero");
  if (!heroes.length) return null;
  const tiles = reachableTiles(mission, units, foe);
  let best = null;
  for (const [k] of tiles) {
    const [x, y] = k.split(",").map(Number);
    const ghost = { ...foe, x, y };
    for (const hero of heroes) {
      if (dist(ghost, hero) > attackRange(foe)) continue;
      const p = shotPreview(mission, ghost, hero);
      const score = p.hit * p.dmg + (p.lethal ? 900 : 0) + terrainAt(mission, x, y).cover * 4;
      if (!best || score > best.score) best = { moveTo: { x, y }, target: hero, score };
    }
  }
  if (best) return best;
  // No shot: advance toward the nearest hero, preferring cover.
  let bestTile = { x: foe.x, y: foe.y }, bestScore = -1e9;
  for (const [k] of tiles) {
    const [x, y] = k.split(",").map(Number);
    const near = Math.min(...heroes.map((h) => Math.abs(h.x - x) + Math.abs(h.y - y)));
    const score = -near * 10 + terrainAt(mission, x, y).cover;
    if (score > bestScore) { bestScore = score; bestTile = { x, y }; }
  }
  return { moveTo: bestTile, target: null, score: 0 };
}

export const enemyThinkMs = 420;
export { CLASSES };
