/**
 * Procedural wobble-gait rigging: draws the user's exact doodle
 * with squash-and-stretch, walk cycle, lunge, recoil, and FX.
 */

import { ARENA_HEIGHT, ARENA_WIDTH } from "./arena.js";

function hashJitter(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

export function drawPaper(ctx, width, height, theme = "ruled") {
  if (theme === "grid") {
    ctx.fillStyle = "#f3f6ea";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "rgba(70, 120, 90, 0.18)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
      ctx.stroke();
    }
    return;
  }
  if (theme === "draft") {
    ctx.fillStyle = "#e8d3a8";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(90, 60, 30, 0.18)";
    for (let y = 14; y < height; y += 22) {
      for (let x = 14; x < width; x += 22) {
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }
  ctx.fillStyle = "#f6edd6";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(90, 140, 190, 0.28)";
  ctx.lineWidth = 1;
  for (let y = 28; y < height; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(196, 64, 64, 0.55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(46.5, 0);
  ctx.lineTo(46.5, height);
  ctx.stroke();
}

export function drawSpiral(ctx, height) {
  ctx.save();
  for (let y = 22; y < height - 10; y += 28) {
    ctx.beginPath();
    ctx.fillStyle = "#d7c7a4";
    ctx.arc(18, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = "#8a7a58";
    ctx.lineWidth = 2;
    ctx.arc(18, y, 7, 0.2, Math.PI * 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = "#f6edd6";
    ctx.arc(18, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function strokePath(ctx, stroke, jitterSeed = 0) {
  const pts = stroke.points || [];
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) {
    const jx = (hashJitter(jitterSeed + i * 3.1) - 0.5) * 0.7;
    const jy = (hashJitter(jitterSeed + i * 5.7) - 0.5) * 0.7;
    ctx.lineTo(pts[i].x + jx, pts[i].y + jy);
  }
  ctx.stroke();
}

export function drawDoodle(ctx, doodle, options = {}) {
  const strokes = doodle?.strokes || [];
  const paper = options.paper || "#f6edd6";
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  strokes.forEach((stroke, idx) => {
    const tool = stroke.tool || "pen";
    ctx.lineWidth = stroke.width || 3;
    if (tool === "eraser") {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = paper;
      ctx.lineWidth = (stroke.width || 3) * 2.4;
    } else if (tool === "highlighter") {
      ctx.globalAlpha = 0.38;
      ctx.strokeStyle = stroke.color || "#facc15";
      ctx.lineWidth = (stroke.width || 3) * 2.1;
    } else {
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = stroke.color || "#1d3f99";
    }
    strokePath(ctx, stroke, idx * 19 + (options.jitterSeed || 0));
  });
  ctx.restore();
}

function doodleBounds(doodle) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const stroke of doodle?.strokes || []) {
    if (stroke.tool === "eraser") continue;
    for (const p of stroke.points || []) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 1, maxY: 1, cx: 0.5, cy: 0.5, w: 1, h: 1 };
  return {
    minX,
    minY,
    maxX,
    maxY,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    w: Math.max(1, maxX - minX),
    h: Math.max(1, maxY - minY),
  };
}

export function drawFighter(ctx, fighter, time) {
  const doodle = fighter.doodle || { strokes: [] };
  const box = doodleBounds(doodle);
  const targetH = 118;
  const scale = targetH / Math.max(box.h, box.w * 0.7);
  const walk = fighter.state === "walk" ? Math.sin(fighter.wobble) : Math.sin(time * 3 + fighter.index) * 0.25;
  const lunge = fighter.state === "attack" ? fighter.facing * 14 : 0;
  const recoil = fighter.hitT > 0 ? -fighter.facing * 10 : 0;
  const squashX = fighter.squash || 1;
  const squashY = 2 - squashX;
  const rot = walk * 0.08 * fighter.facing + (fighter.hitT > 0 ? -0.12 * fighter.facing : 0);

  ctx.save();
  ctx.translate(fighter.x + lunge + recoil, fighter.y);
  ctx.rotate(rot);
  ctx.scale(fighter.facing * scale * squashX, scale * squashY);
  ctx.translate(-box.cx, -box.maxY);
  if (fighter.flash > 0) {
    ctx.globalAlpha = 0.55 + Math.sin(time * 40) * 0.2;
  }
  if (fighter.hp <= 0) ctx.globalAlpha = 0.35;
  drawDoodle(ctx, doodle, { jitterSeed: fighter.seed || 1 });
  ctx.restore();

  const barW = 72;
  const ratio = Math.max(0, fighter.hp / fighter.maxHp);
  ctx.save();
  ctx.translate(fighter.x - barW / 2, fighter.y - targetH - 22);
  ctx.fillStyle = "rgba(40, 30, 20, 0.2)";
  ctx.fillRect(0, 0, barW, 10);
  ctx.fillStyle = ratio > 0.35 ? "#1d3f99" : "#b91c1c";
  ctx.fillRect(0, 0, barW * ratio, 10);
  ctx.strokeStyle = "#3f3a32";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(0, 0, barW, 10);
  ctx.restore();
}

export function drawProjectiles(ctx, projectiles) {
  for (const bolt of projectiles) {
    ctx.save();
    ctx.translate(bolt.x, bolt.y);
    ctx.rotate(bolt.vx > 0 ? 0.2 : Math.PI - 0.2);
    ctx.fillStyle = bolt.color || "#1d3f99";
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-8, 4);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0.55, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.size * 1.6, p.size * 1.15, p.vx * 0.01, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x + p.size, p.y - p.size * 0.4, p.size * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawFloaters(ctx, floaters) {
  ctx.save();
  ctx.font = "700 22px 'Comic Sans MS', 'Segoe Print', cursive";
  ctx.textAlign = "center";
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, f.life * 1.4);
    ctx.fillStyle = f.crit ? "#b91c1c" : "#1d3f99";
    ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

export function renderBattle(ctx, battle, paperTheme = "ruled") {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  drawPaper(ctx, w, h, paperTheme);
  ctx.save();
  ctx.scale(w / ARENA_WIDTH, h / ARENA_HEIGHT);
  ctx.strokeStyle = "rgba(80, 60, 40, 0.18)";
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(ARENA_WIDTH / 2, 40);
  ctx.lineTo(ARENA_WIDTH / 2, ARENA_HEIGHT - 30);
  ctx.stroke();
  ctx.setLineDash([]);

  const fighters = [...battle.left, ...battle.right].sort((a, b) => a.y - b.y);
  for (const fighter of fighters) drawFighter(ctx, fighter, battle.time);
  drawProjectiles(ctx, battle.projectiles);
  drawParticles(ctx, battle.particles);
  drawFloaters(ctx, battle.floaters);
  ctx.restore();
}

export function renderStudioCanvas(ctx, doodle, paperTheme = "ruled") {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  drawPaper(ctx, w, h, paperTheme);
  if (paperTheme === "ruled") drawSpiral(ctx, h);
  drawDoodle(ctx, doodle, { paper: paperTheme === "draft" ? "#e8d3a8" : paperTheme === "grid" ? "#f3f6ea" : "#f6edd6" });
}
