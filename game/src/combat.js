// Movement ranges (Dijkstra over terrain costs), hit maths and damage preview.
import { CLASSES } from "./units.js";
import { COLS, ROWS, terrainAt } from "./maps.js";

export const key = (x, y) => x + "," + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function unitAt(units, x, y) {
  return units.find((u) => !u.dead && u.x === x && u.y === y) || null;
}

// Tiles a unit can reach with its move points, with the path cost of each.
export function reachableTiles(mission, units, unit, bonus = 0) {
  const budget = CLASSES[unit.cls].move + bonus;
  const cost = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [[unit.x, unit.y, 0]];
  while (queue.length) {
    queue.sort((a, b) => a[2] - b[2]);
    const [x, y, c] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const t = terrainAt(mission, nx, ny);
      if (t.blocked) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.side !== unit.side) continue; // cannot pass through foes
      const nc = c + t.moveCost;
      if (nc > budget) continue;
      if (cost.has(key(nx, ny)) && cost.get(key(nx, ny)) <= nc) continue;
      cost.set(key(nx, ny), nc);
      queue.push([nx, ny, nc]);
    }
  }
  // Occupied tiles are not landing spots.
  for (const u of units) if (!u.dead && u !== unit) cost.delete(key(u.x, u.y));
  return cost;
}

// Why a shot lands or misses: base hit, cover, high ground, flank, range.
export function shotPreview(mission, attacker, defender, ability = false) {
  const ac = CLASSES[attacker.cls];
  const cover = terrainAt(mission, defender.x, defender.y).cover;
  const high = terrainAt(mission, attacker.x, attacker.y).high ? 10 : 0;
  const flank = attacker.cls === "raider" && attacker.y === defender.y ? 10 : 0;
  const ignoreCover = ability && attacker.cls === "archer";
  let hit = ac.hit - (ignoreCover ? 0 : cover) + high + flank;
  hit = Math.max(25, Math.min(98, hit));
  let dmg = ac.dmg + (ability && attacker.cls === "blade" ? 3 : 0) + (flank ? 3 : 0);
  const reasons = [];
  if (cover && !ignoreCover) reasons.push(`cover −${cover}%`);
  if (ignoreCover && cover) reasons.push("cover ignored");
  if (high) reasons.push("high ground +10%");
  if (flank) reasons.push("flank +10%");
  return { hit, dmg, reasons, lethal: dmg >= defender.hp };
}

export function attackRange(unit, ability = false) {
  return CLASSES[unit.cls].range + (ability && unit.cls === "archer" ? 2 : 0);
}
