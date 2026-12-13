// Canvas rendering: board, terrain, overlays, unit silhouettes, side panel
// with turn order, selected unit card, damage preview and battle log.
import { CLASSES } from "./units.js";
import { COLS, ROWS, terrainAt } from "./maps.js";
import { key, attackRange } from "./combat.js";

export const TILE = 76;
export const OX = 36, OY = 96;
export const tileXY = (x, y) => [OX + x * TILE, OY + y * TILE];

const TILE_COLORS = {
  ".": ["#3d4a2f", "#37452c"], F: ["#274d2c", "#22452a"], H: ["#6b5a38", "#635334"],
  R: ["#4c4438", "#453e33"], W: ["#1d4e6b", "#1a4763"], B: ["#7a5a34", "#70522f"],
};

export function drawBoard(ctx, state, t) {
  const { mission } = state;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const [px, py] = tileXY(x, y);
    const ch = mission.rows[y][x];
    ctx.fillStyle = TILE_COLORS[ch][(x + y) % 2];
    ctx.fillRect(px, py, TILE, TILE);
    drawTerrainMark(ctx, ch, px, py, x, y, t);
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  }
  // Move overlay (cyan) and attack overlay (red ring) never hide the board.
  if (state.moveTiles) {
    ctx.fillStyle = "rgba(80,220,255,0.30)";
    for (const k of state.moveTiles.keys()) {
      const [x, y] = k.split(",").map(Number);
      const [px, py] = tileXY(x, y);
      ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  if (state.selected && !state.selected.acted && state.phase === "player") {
    const u = state.selected;
    ctx.strokeStyle = "rgba(255,90,70,0.85)";
    ctx.lineWidth = 3;
    for (const foe of state.units.filter((v) => !v.dead && v.side !== u.side)) {
      const d = Math.abs(foe.x - u.x) + Math.abs(foe.y - u.y);
      if (d <= attackRange(u, state.abilityMode)) {
        const [px, py] = tileXY(foe.x, foe.y);
        ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
      }
    }
    ctx.lineWidth = 1;
  }
  if (state.hover) {
    const [px, py] = tileXY(state.hover.x, state.hover.y);
    ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.lineWidth = 1;
  }
}

function drawTerrainMark(ctx, ch, px, py, x, y, t) {
  const cx = px + TILE / 2, cy = py + TILE / 2;
  if (ch === "F") {
    ctx.fillStyle = "#173d20";
    for (const [dx, dy, s] of [[-16, 6, 15], [12, 2, 18], [-2, -14, 14]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + dy - s);
      ctx.lineTo(cx + dx - s * 0.7, cy + dy + s * 0.7);
      ctx.lineTo(cx + dx + s * 0.7, cy + dy + s * 0.7);
      ctx.closePath(); ctx.fill();
    }
  } else if (ch === "H") {
    ctx.fillStyle = "rgba(255,225,160,0.5)";
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 16); ctx.lineTo(cx, cy - 20); ctx.lineTo(cx + 22, cy + 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy - 8); ctx.lineTo(cx, cy - 20); ctx.lineTo(cx + 7, cy - 8);
    ctx.closePath(); ctx.fill();
  } else if (ch === "R") {
    ctx.fillStyle = "#8d8272";
    ctx.fillRect(cx - 24, cy + 4, 14, 18);
    ctx.fillRect(cx - 4, cy - 14, 12, 36);
    ctx.fillRect(cx + 14, cy + 8, 12, 14);
    ctx.fillStyle = "#6e6455";
    ctx.fillRect(cx - 4, cy - 14, 12, 5);
  } else if (ch === "W") {
    ctx.strokeStyle = "rgba(160,225,255,0.55)"; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const yy = py + 18 + i * 20 + Math.sin(t / 500 + x + i) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 8, yy);
      ctx.quadraticCurveTo(px + TILE / 2, yy - 6, px + TILE - 8, yy);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  } else if (ch === "B") {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 4, py + 8 + i * 17, TILE - 8, 3);
  }
}

// Distinct silhouette per class: cloak shape + weapon glyph + banner colour.
export function drawUnit(ctx, u, state, t) {
  const c = CLASSES[u.cls];
  const [px, py] = tileXY(u.px, u.py);
  const cx = px + TILE / 2, cy = py + TILE / 2 + 6;
  const bob = Math.sin(t / 420 + u.id * 1.7) * 1.6;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(cx, cy + 24, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (state.selected === u) {
    ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 26, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
  }
  const dim = u.acted && u.side === "hero";
  ctx.globalAlpha = dim ? 0.55 : 1;
  // Cloak
  ctx.fillStyle = u.flash > 0 ? "#ffffff" : c.dark;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 30 + bob);
  ctx.quadraticCurveTo(cx + 20, cy - 6 + bob, cx + 15, cy + 24);
  ctx.lineTo(cx - 15, cy + 24);
  ctx.quadraticCurveTo(cx - 20, cy - 6 + bob, cx, cy - 30 + bob);
  ctx.fill();
  // Hood + face
  ctx.fillStyle = c.color;
  ctx.beginPath(); ctx.arc(cx, cy - 22 + bob, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2b1c12";
  ctx.beginPath(); ctx.arc(cx, cy - 20 + bob, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd9b0";
  ctx.fillRect(cx - 4, cy - 23 + bob, 8, 5);
  drawGlyph(ctx, c.glyph, cx + 17, cy - 8 + bob, c.color);
  ctx.globalAlpha = 1;
  // HP bar + name
  ctx.fillStyle = "rgba(0,0,0,0.65)";
  ctx.fillRect(px + 8, py + TILE - 15, TILE - 16, 8);
  ctx.fillStyle = u.side === "hero" ? "#59e07a" : "#ff5e4d";
  ctx.fillRect(px + 9, py + TILE - 14, (TILE - 18) * Math.max(0, u.hp / u.maxHp), 6);
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.fillText(`${u.name} ${u.hp}`, cx, py + 13);
  if (u.burn > 0) { ctx.fillStyle = "#ffb347"; ctx.fillText("🔥", cx + 24, py + 14); }
}

function drawGlyph(ctx, glyph, x, y, color) {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
  ctx.beginPath();
  if (glyph === "sword" || glyph === "dagger") { ctx.moveTo(x, y + 14); ctx.lineTo(x + 8, y - 16); }
  else if (glyph === "axe") { ctx.moveTo(x, y + 14); ctx.lineTo(x + 4, y - 14); ctx.moveTo(x + 4, y - 14); ctx.lineTo(x + 14, y - 6); ctx.lineTo(x + 4, y + 2); }
  else if (glyph === "bow") { ctx.arc(x, y, 15, -1.2, 1.2); ctx.moveTo(x + 5, y - 14); ctx.lineTo(x + 5, y + 14); }
  else if (glyph === "staff" || glyph === "sling") { ctx.moveTo(x, y + 16); ctx.lineTo(x + 3, y - 12); }
  else if (glyph === "cross") { ctx.moveTo(x, y - 12); ctx.lineTo(x, y + 12); ctx.moveTo(x - 8, y - 4); ctx.lineTo(x + 8, y - 4); }
  else if (glyph === "orb") { ctx.arc(x + 3, y - 10, 7, 0, Math.PI * 2); }
  ctx.stroke(); ctx.lineWidth = 1;
  if (glyph === "staff") { ctx.beginPath(); ctx.arc(x + 3, y - 16, 5, 0, Math.PI * 2); ctx.fill(); }
}

export function drawPanel(ctx, state) {
  const X = 828;
  ctx.fillStyle = "rgba(24,18,12,0.92)";
  ctx.fillRect(X, 0, 1280 - X, 720);
  ctx.strokeStyle = "#8a6a34"; ctx.strokeRect(X + 0.5, 0.5, 1280 - X - 1, 719);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 25px Georgia, serif";
  ctx.fillText("ASHEN BANNER", X + 22, 40);
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillStyle = "#e8dcc4";
  ctx.fillText(state.mission.name, X + 22, 64);
  ctx.fillStyle = state.phase === "player" ? "#59e07a" : "#ff8f6b";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(state.phase === "player" ? `▶ Your turn — round ${state.round}` : `▶ Enemy turn — round ${state.round}`, X + 22, 90);

  // Turn order rail
  ctx.fillStyle = "#cbb98f";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("TURN ORDER", X + 22, 118);
  state.turnOrder.slice(0, 9).forEach((u, i) => {
    const y = 128 + i * 24;
    const c = CLASSES[u.cls];
    ctx.fillStyle = u.dead ? "rgba(255,255,255,0.25)" : c.color;
    ctx.beginPath(); ctx.arc(X + 34, y + 4, 7, 0, Math.PI * 2); ctx.fill();
    ctx.font = (state.selected === u ? "bold " : "") + "14px system-ui, sans-serif";
    ctx.fillStyle = u.dead ? "#777" : "#f2e8d5";
    ctx.fillText(`${u.name} · ${c.name}${u.dead ? " ✝" : u.acted ? " ✓" : ""}`, X + 50, y + 9);
    ctx.textAlign = "right";
    ctx.fillText(u.dead ? "" : `${u.hp} HP`, 1256, y + 9);
    ctx.textAlign = "left";
  });

  const u = state.selected;
  let y = 372;
  if (u) {
    const c = CLASSES[u.cls];
    ctx.fillStyle = "#2e2417";
    ctx.fillRect(X + 16, y - 22, 420, 118);
    ctx.strokeStyle = c.color; ctx.strokeRect(X + 16.5, y - 21.5, 419, 117);
    ctx.fillStyle = c.color;
    ctx.font = "bold 19px system-ui, sans-serif";
    ctx.fillText(`${u.name} — ${c.name}`, X + 30, y + 4);
    ctx.fillStyle = "#f2e8d5";
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText(`HP ${u.hp}/${u.maxHp}   Move ${c.move}   Range ${c.range}   Damage ${c.dmg}   Hit ${c.hit}%`, X + 30, y + 28);
    ctx.fillText(`Ability: ${c.ability} — ${c.abilityText}`, X + 30, y + 50);
    ctx.fillText(u.acted ? "Already acted this turn." : state.abilityMode ? "ABILITY ARMED — pick a target." : "Cyan = move · Red ring = in range", X + 30, y + 72);
    y += 112;
  }
  if (state.preview) {
    const p = state.preview;
    ctx.fillStyle = "#3a1d16";
    ctx.fillRect(X + 16, y - 8, 420, 74);
    ctx.strokeStyle = "#ff8f6b"; ctx.strokeRect(X + 16.5, y - 7.5, 419, 73);
    ctx.fillStyle = "#ffd9c9";
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.fillText(`⚔ ${p.attacker.name} → ${p.defender.name}: ${p.hit}% to hit, ${p.dmg} damage${p.lethal ? " — LETHAL" : ""}`, X + 30, y + 20);
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText(p.reasons.length ? p.reasons.join(" · ") : "clear shot, no cover", X + 30, y + 42);
    y += 82;
  }
  // Buttons
  drawButton(ctx, X + 16, 586, 200, 44, state.abilityMode ? "✦ Ability ARMED" : "✦ Ability (Q)", state.phase === "player");
  drawButton(ctx, X + 232, 586, 204, 44, "⏭ End Turn (Space)", state.phase === "player");
  ctx.fillStyle = "#a8977a";
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillText("Click unit → cyan tile to move → red-ring foe to strike.", X + 22, 656);
  ctx.fillText("Forest/ruin = cover · Hill = +10% hit · Keys: Tab next, R restart", X + 22, 676);

  // Battle log (below the preview card when one is showing)
  const logY = state.preview ? 572 : 512;
  if (!state.preview) {
    ctx.fillStyle = "#cbb98f";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.fillText("BATTLE LOG", X + 22, logY);
  }
  ctx.font = "13px system-ui, sans-serif";
  state.log.slice(state.preview ? -1 : -3).forEach((line, i) => {
    ctx.fillStyle = "#e8dcc4";
    ctx.fillText(line.slice(0, 58), X + 22, logY + (state.preview ? 0 : 22 + i * 18));
  });
}

function drawButton(ctx, x, y, w, h, label, enabled) {
  ctx.fillStyle = enabled ? "#5a3d16" : "#33291c";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = enabled ? "#ffd98a" : "#6e5c3a";
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = enabled ? "#ffe9a8" : "#8a7a5c";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x + w / 2, y + 28);
  ctx.textAlign = "left";
}

export function drawHeader(ctx, state) {
  ctx.fillStyle = "#14100d";
  ctx.fillRect(0, 0, 828, OY - 8);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("⚑ Ashen Banner", 36, 44);
  ctx.font = "15px system-ui, sans-serif";
  ctx.fillStyle = "#e8dcc4";
  ctx.fillText(state.mission.brief, 36, 70);
  const heroes = state.units.filter((u) => u.side === "hero" && !u.dead).length;
  const foes = state.units.filter((u) => u.side === "foe" && !u.dead).length;
  ctx.textAlign = "right";
  ctx.font = "bold 17px system-ui, sans-serif";
  ctx.fillStyle = "#59e07a";
  ctx.fillText(`Heroes ${heroes}`, 800, 40);
  ctx.fillStyle = "#ff8f6b";
  ctx.fillText(`Enemies ${foes}`, 800, 64);
  ctx.textAlign = "left";
}

export function drawBanner(ctx, title, sub) {
  ctx.fillStyle = "rgba(10,8,6,0.72)";
  ctx.fillRect(0, 250, 828, 190);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 54px Georgia, serif";
  ctx.fillText(title, 414, 340);
  ctx.font = "19px system-ui, sans-serif";
  ctx.fillStyle = "#f2e8d5";
  ctx.fillText(sub, 414, 380);
  ctx.textAlign = "left";
}
export { key, terrainAt };
