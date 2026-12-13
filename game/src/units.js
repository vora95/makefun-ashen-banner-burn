// Unit classes of the Ashen Banner: four heroes, four raider kinds.
// Silhouette, colour and weapon differ per class so the board reads at a glance.
export const CLASSES = {
  blade:  { name: "Blade",  hp: 26, move: 4, range: 1, dmg: 9,  hit: 90, color: "#ffb347", dark: "#8a4b12", glyph: "sword",  ability: "Dash-Strike", abilityText: "Move again, then strike for +3" },
  archer: { name: "Archer", hp: 18, move: 3, range: 4, dmg: 7,  hit: 82, color: "#7ee08a", dark: "#1f6b34", glyph: "bow",    ability: "Long Shot",   abilityText: "Range +2, ignores cover" },
  mage:   { name: "Mage",   hp: 16, move: 3, range: 3, dmg: 8,  hit: 85, color: "#c792ff", dark: "#5b2a86", glyph: "staff",  ability: "Ember Nova",  abilityText: "Hits target and neighbours" },
  medic:  { name: "Medic",  hp: 20, move: 4, range: 2, dmg: 4,  hit: 88, color: "#6fd3ff", dark: "#145a7a", glyph: "cross",  ability: "Field Mend",  abilityText: "Heal an ally for 10" },
  brute:  { name: "Brute",  hp: 30, move: 3, range: 1, dmg: 10, hit: 82, color: "#ff6b5e", dark: "#7a1f16", glyph: "axe",    ability: "Crush",       abilityText: "Heavy melee" },
  raider: { name: "Raider", hp: 20, move: 4, range: 1, dmg: 7,  hit: 86, color: "#ff8f6b", dark: "#7a3416", glyph: "dagger", ability: "Flank",       abilityText: "+3 damage from the side" },
  slinger:{ name: "Slinger",hp: 16, move: 3, range: 4, dmg: 6,  hit: 80, color: "#ffd166", dark: "#7a5a12", glyph: "sling",  ability: "Lob",         abilityText: "Arcing shot over cover" },
  warlock:{ name: "Warlock",hp: 17, move: 3, range: 3, dmg: 9,  hit: 84, color: "#ff6bd5", dark: "#7a1660", glyph: "orb",    ability: "Hex Bolt",    abilityText: "Burns for 2 next turn" },
};

let nextId = 1;
export function makeUnit(cls, side, x, y, name) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, side, x, y, name,
    hp: c.hp, maxHp: c.hp, ap: 2, acted: false, burn: 0,
    px: x, py: y, flash: 0, dead: false,
  };
}

export const HERO_NAMES = { blade: "Sera", archer: "Tovin", mage: "Ilya", medic: "Marn" };
export const FOE_NAMES = ["Ghor", "Vex", "Rudd", "Sable", "Karg", "Nyx", "Orin", "Pell"];
