// Ashen Banner — turn-based tactics. Click a hero, move on cyan tiles,
// hover a red-ringed foe to preview damage, click to strike. End turn and
// the raider AI answers. Win all three missions to raise the banner.
import { CLASSES, makeUnit, HERO_NAMES, FOE_NAMES } from "./units.js";
import { MISSIONS, COLS, ROWS } from "./maps.js";
import { reachableTiles, shotPreview, attackRange, unitAt, dist, key } from "./combat.js";
import { planEnemyAction, enemyThinkMs } from "./ai.js";
import { TILE, OX, OY, drawBoard, drawUnit, drawPanel, drawHeader, drawBanner } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
let rngState = Number(params.get("seed") || 7) >>> 0 || 7;
function rand() { rngState = (rngState * 1664525 + 1013904223) >>> 0; return rngState / 4294967296; }

const state = {
  missionIndex: 0, mission: MISSIONS[0], units: [], selected: null,
  moveTiles: null, hover: null, preview: null, phase: "player",
  round: 1, log: [], abilityMode: false, banner: null, particles: [],
  turnOrder: [], busy: false, wins: 0,
};

function log(line) {
  state.log.push(line);
  if (state.log.length > 30) state.log.shift();
  statusEl.textContent = line;
}

function startMission(index) {
  state.missionIndex = index;
  state.mission = MISSIONS[index];
  state.units = [];
  state.round = 1;
  state.phase = "player";
  state.abilityMode = false;
  state.banner = null;
  for (const [cls, x, y] of state.mission.heroes)
    state.units.push(makeUnit(cls, "hero", x, y, HERO_NAMES[cls]));
  state.mission.foes.forEach(([cls, x, y], i) =>
    state.units.push(makeUnit(cls, "foe", x, y, FOE_NAMES[i % FOE_NAMES.length])));
  state.turnOrder = [...state.units];
  log(`${state.mission.name}: defeat ${state.mission.foes.length} enemies.`);
  selectUnit(state.units.find((u) => u.side === "hero"));
}

function selectUnit(u) {
  state.selected = u;
  state.preview = null;
  state.moveTiles = u && !u.acted && state.phase === "player"
    ? reachableTiles(state.mission, state.units, u, state.abilityMode && u.cls === "blade" ? 3 : 0)
    : null;
}

function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++)
    state.particles.push({
      x: OX + x * TILE + TILE / 2, y: OY + y * TILE + TILE / 2,
      vx: (rand() - 0.5) * 5, vy: -rand() * 4 - 1, life: 34 + rand() * 20, color,
    });
}

function damage(target, amount, source) {
  target.hp -= amount;
  target.flash = 8;
  burst(target.x, target.y, "#ffb347", 18);
  if (target.hp <= 0) {
    target.dead = true;
    burst(target.x, target.y, target.side === "hero" ? "#59e07a" : "#ff5e4d", 30);
    log(`${target.name} falls${source ? " to " + source : ""}!`);
  }
}

function strike(attacker, defender, ability = false) {
  const p = shotPreview(state.mission, attacker, defender, ability);
  const roll = Math.floor(rand() * 100) + 1;
  if (roll <= p.hit) {
    log(`${attacker.name} hits ${defender.name} for ${p.dmg} (${p.hit}%${p.reasons.length ? ", " + p.reasons.join(", ") : ""}).`);
    damage(defender, p.dmg, attacker.name);
    if (ability && attacker.cls === "mage") {
      for (const u of state.units.filter((v) => !v.dead && v.side !== attacker.side && v !== defender && dist(v, defender) === 1)) {
        log(`Ember Nova splashes ${u.name} for 4.`);
        damage(u, 4, "Ember Nova");
      }
    }
    if (attacker.cls === "warlock") defender.burn = 2;
  } else {
    log(`${attacker.name} MISSES ${defender.name} — rolled ${roll} vs ${p.hit}%${p.reasons.length ? " (" + p.reasons.join(", ") + ")" : ""}.`);
    burst(defender.x, defender.y, "#cccccc", 6);
  }
  attacker.acted = true;
  checkEnd();
}

function checkEnd() {
  const heroes = state.units.some((u) => u.side === "hero" && !u.dead);
  const foes = state.units.some((u) => u.side === "foe" && !u.dead);
  if (!foes) {
    state.wins++;
    state.banner = state.missionIndex >= MISSIONS.length - 1
      ? ["⚑ THE BANNER RISES", "All three missions won. Press R to play again."]
      : ["VICTORY", `${state.mission.name} cleared in ${state.round} rounds — click for the next mission.`];
    state.phase = "over";
    log(state.banner[0]);
  } else if (!heroes) {
    state.banner = ["THE BANNER FALLS", "Your heroes are down. Click to retry this mission."];
    state.phase = "over";
    log("Defeat.");
  }
}

async function animateMove(u, to) {
  const steps = Math.max(Math.abs(to.x - u.x), Math.abs(to.y - u.y)) * 7 || 1;
  const sx = u.x, sy = u.y;
  for (let i = 1; i <= steps; i++) {
    u.px = sx + (to.x - sx) * (i / steps);
    u.py = sy + (to.y - sy) * (i / steps);
    await sleep(16);
  }
  u.x = to.x; u.y = to.y; u.px = to.x; u.py = to.y;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function enemyPhase() {
  state.phase = "enemy";
  state.selected = null; state.moveTiles = null; state.preview = null;
  log(`— Enemy turn, round ${state.round} —`);
  for (const foe of state.units.filter((u) => u.side === "foe" && !u.dead)) {
    if (state.phase === "over") return;
    state.selected = foe;
    await sleep(enemyThinkMs);
    const plan = planEnemyAction(state.mission, state.units, foe);
    if (plan && (plan.moveTo.x !== foe.x || plan.moveTo.y !== foe.y))
      await animateMove(foe, plan.moveTo);
    if (plan && plan.target && !plan.target.dead) strike(foe, plan.target);
    else foe.acted = true;
    await sleep(240);
  }
  if (state.phase === "over") return;
  state.round++;
  state.phase = "player";
  for (const u of state.units) {
    u.acted = false;
    if (!u.dead && u.burn > 0) { log(`${u.name} burns for ${u.burn}.`); damage(u, u.burn, "hex fire"); u.burn = 0; }
  }
  checkEnd();
  if (state.phase !== "over") {
    log(`— Your turn, round ${state.round} —`);
    selectUnit(state.units.find((u) => u.side === "hero" && !u.dead));
  }
}

function endTurn() {
  if (state.phase !== "player" || state.busy) return;
  state.abilityMode = false;
  enemyPhase();
}

async function heroMove(u, to) {
  state.busy = true;
  await animateMove(u, to);
  state.busy = false;
  log(`${u.name} moves to ${"ABCDEFGHIJ"[to.x]}${to.y + 1}.`);
  selectUnit(u);
}

function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (1280 / r.width);
  const y = (e.clientY - r.top) * (720 / r.height);
  return { x, y, tx: Math.floor((x - OX) / TILE), ty: Math.floor((y - OY) / TILE) };
}

canvas.addEventListener("mousemove", (e) => {
  const { tx, ty } = tileFromEvent(e);
  state.hover = tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS ? { x: tx, y: ty } : null;
  state.preview = null;
  const u = state.selected;
  if (u && state.phase === "player" && !u.acted && state.hover) {
    const target = unitAt(state.units, tx, ty);
    if (target && target.side === "foe" && dist(u, target) <= attackRange(u, state.abilityMode))
      state.preview = { attacker: u, defender: target, ...shotPreview(state.mission, u, target, state.abilityMode) };
  }
});

canvas.addEventListener("click", async (e) => {
  const { x, y, tx, ty } = tileFromEvent(e);
  if (state.phase === "over") {
    const won = state.banner && state.banner[0] !== "THE BANNER FALLS";
    startMission(won ? Math.min(state.missionIndex + 1, MISSIONS.length - 1) : state.missionIndex);
    if (won && state.missionIndex === MISSIONS.length - 1 && state.wins >= 3) { state.wins = 0; startMission(0); }
    return;
  }
  // Panel buttons
  if (x > 844 && y > 586 && y < 630) {
    if (x < 1044) toggleAbility(); else endTurn();
    return;
  }
  if (state.phase !== "player" || state.busy) return;
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return;
  const clicked = unitAt(state.units, tx, ty);
  const u = state.selected;
  if (clicked && clicked.side === "hero") { state.abilityMode = false; selectUnit(clicked); return; }
  if (!u || u.acted) return;
  if (clicked && clicked.side === "foe") {
    if (state.abilityMode && u.cls === "medic") { log("Field Mend needs an ally — click a hero."); return; }
    if (dist(u, clicked) <= attackRange(u, state.abilityMode)) {
      strike(u, clicked, state.abilityMode);
      state.abilityMode = false;
      selectUnit(nextHero() || u);
    } else log(`${clicked.name} is out of range (${dist(u, clicked)} > ${attackRange(u, state.abilityMode)}).`);
    return;
  }
  if (state.abilityMode && u.cls === "medic") return;
  if (state.moveTiles && state.moveTiles.has(key(tx, ty)) && (tx !== u.x || ty !== u.y))
    heroMove(u, { x: tx, y: ty });
});

function nextHero() {
  return state.units.find((v) => v.side === "hero" && !v.dead && !v.acted) || null;
}

function toggleAbility() {
  const u = state.selected;
  if (state.phase !== "player" || !u || u.acted) return;
  if (u.cls === "medic" && !state.abilityMode) {
    // Heal the most wounded ally in range 3, or self.
    const allies = state.units.filter((v) => v.side === "hero" && !v.dead && dist(u, v) <= 3)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    const target = allies[0] || u;
    target.hp = Math.min(target.maxHp, target.hp + 10);
    burst(target.x, target.y, "#59e07a", 20);
    log(`${u.name} mends ${target.name} for 10 (now ${target.hp} HP).`);
    u.acted = true;
    selectUnit(nextHero() || u);
    return;
  }
  state.abilityMode = !state.abilityMode;
  log(state.abilityMode ? `${CLASSES[u.cls].ability} armed — ${CLASSES[u.cls].abilityText}.` : "Ability cancelled.");
  selectUnit(u);
}

addEventListener("keydown", (e) => {
  if (e.code === "Space") { e.preventDefault(); endTurn(); }
  else if (e.key === "q" || e.key === "Q") toggleAbility();
  else if (e.key === "Tab") { e.preventDefault(); const n = nextHero(); if (n) selectUnit(n); }
  else if (e.key === "r" || e.key === "R") startMission(state.missionIndex);
});

// Screenshot staging: ?shot=cover|ability|mission2|victory renders a real
// mid-battle state through the same code paths a player uses.
function stageShot(name) {
  if (name === "cover") {
    // Heroes advanced to the bridge, archer previewing a shot at the brute.
    const [blade, archer, mage, medic] = state.units.filter((u) => u.side === "hero");
    Object.assign(blade, { x: 4, y: 3, px: 4, py: 3 });
    Object.assign(archer, { x: 3, y: 4, px: 3, py: 4 });
    Object.assign(mage, { x: 2, y: 5, px: 2, py: 5 });
    Object.assign(medic, { x: 2, y: 2, px: 2, py: 2 });
    const brute = state.units.find((u) => u.cls === "brute");
    Object.assign(brute, { x: 6, y: 3, px: 6, py: 3, hp: 21 });
    state.round = 2;
    log("Sera hits Ghor for 9 (90%).");
    log("Tovin lines up a shot across the ford…");
    selectUnit(archer);
    state.hover = { x: brute.x, y: brute.y };
    state.preview = { attacker: archer, defender: brute, ...shotPreview(state.mission, archer, brute) };
  } else if (name === "ability") {
    startMission(1);
    const mage = state.units.find((u) => u.cls === "mage");
    Object.assign(mage, { x: 5, y: 4, px: 5, py: 4 });
    const warlock = state.units.find((u) => u.cls === "warlock");
    Object.assign(warlock, { x: 7, y: 4, px: 7, py: 4, hp: 12 });
    state.abilityMode = true;
    log("Ember Nova armed — hits target and neighbours.");
    selectUnit(mage);
    state.abilityMode = true;
    state.hover = { x: warlock.x, y: warlock.y };
    state.preview = { attacker: mage, defender: warlock, ...shotPreview(state.mission, mage, warlock, true) };
  } else if (name === "mission3") {
    startMission(2);
    const blade = state.units.find((u) => u.cls === "blade");
    Object.assign(blade, { x: 4, y: 5, px: 4, py: 5 });
    state.round = 3;
    log("Hold the ruin line — captain on the hill!");
    selectUnit(blade);
  } else if (name === "victory") {
    for (const u of state.units.filter((v) => v.side === "foe")) u.dead = true;
    state.round = 4;
    checkEnd();
  }
}

function frame(t) {
  ctx.fillStyle = "#14100d";
  ctx.fillRect(0, 0, 1280, 720);
  drawHeader(ctx, state);
  drawBoard(ctx, state, t);
  for (const u of state.units.filter((v) => !v.dead).sort((a, b) => a.py - b.py)) {
    if (u.flash > 0) u.flash--;
    drawUnit(ctx, u, state, t);
  }
  for (const p of state.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.18; p.life--;
    ctx.globalAlpha = Math.max(0, p.life / 50);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 4, 4);
  }
  ctx.globalAlpha = 1;
  state.particles = state.particles.filter((p) => p.life > 0);
  drawPanel(ctx, state);
  if (state.banner) drawBanner(ctx, state.banner[0], state.banner[1]);
  requestAnimationFrame(frame);
}

startMission(0);
const shot = params.get("shot");
if (shot) stageShot(shot);
requestAnimationFrame(frame);
