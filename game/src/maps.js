// Three hand-built maps. Terrain: . plain, F forest (cover), H hill (high
// ground), R ruin (heavy cover), W water (blocked), B bridge.
export const TERRAIN = {
  ".": { name: "Plain", cover: 0,  moveCost: 1, blocked: false },
  F:   { name: "Forest", cover: 20, moveCost: 2, blocked: false },
  H:   { name: "Hill", cover: 10, moveCost: 2, blocked: false, high: true },
  R:   { name: "Ruin", cover: 35, moveCost: 2, blocked: false },
  W:   { name: "River", cover: 0, moveCost: 99, blocked: true },
  B:   { name: "Bridge", cover: 0, moveCost: 1, blocked: false },
};

export const MISSIONS = [
  {
    name: "Mission 1 — Ember Ford",
    brief: "Raiders hold the far bank. Cross the bridge, use the ruins, break them.",
    rows: [
      "..F...F...",
      ".F..WW..R.",
      "....WW.F..",
      ".H..BB....",
      "....BB..F.",
      "..F.WW....",
      ".R..WW.H..",
      "....WW..F.",
    ],
    heroes: [["blade", 1, 3], ["archer", 0, 4], ["mage", 1, 5], ["medic", 0, 2]],
    foes: [["brute", 8, 3], ["raider", 7, 4], ["slinger", 9, 2], ["raider", 8, 5]],
  },
  {
    name: "Mission 2 — Ashen Grove",
    brief: "A warlock burns the grove. Forest cover is your friend — and theirs.",
    rows: [
      ".FF....FF.",
      "F..R..R..F",
      "..F.HH.F..",
      ".F..FF..F.",
      "....FF....",
      ".H.F..F.H.",
      "..F.RR.F..",
      ".FF....FF.",
    ],
    heroes: [["blade", 1, 4], ["archer", 0, 3], ["mage", 1, 5], ["medic", 0, 5]],
    foes: [["warlock", 8, 3], ["raider", 7, 4], ["brute", 8, 5], ["slinger", 9, 4], ["raider", 7, 2]],
  },
  {
    name: "Mission 3 — The Broken Banner",
    brief: "Hold the ruin line. Their captain stands on the hill — bring him down.",
    rows: [
      "..H....H..",
      ".R..FF..R.",
      "....HH....",
      ".F.R..R.F.",
      "....FF....",
      ".R..HH..R.",
      "..F....F..",
      ".H..RR..H.",
    ],
    heroes: [["blade", 2, 6], ["archer", 1, 7], ["mage", 3, 7], ["medic", 1, 6]],
    foes: [["brute", 5, 2], ["warlock", 4, 1], ["slinger", 6, 1], ["raider", 3, 3], ["raider", 6, 3], ["brute", 5, 4]],
  },
];

export const COLS = 10;
export const ROWS = 8;
export function terrainAt(mission, x, y) {
  return TERRAIN[mission.rows[y][x]];
}
