/**
 * High-resolution Doodle Fighter Card PNG export.
 */

import { drawDoodle, drawPaper } from "./rig.js";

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
  if (!Number.isFinite(minX)) {
    return { cx: 320, cy: 240, w: 640, h: 480 };
  }
  return {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    w: Math.max(1, maxX - minX),
    h: Math.max(1, maxY - minY),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBar(ctx, x, y, w, label, value, max, color) {
  ctx.fillStyle = "#3f3a32";
  ctx.font = "600 22px 'Comic Sans MS', 'Segoe Print', cursive";
  ctx.fillText(label, x, y);
  ctx.fillStyle = "rgba(40,30,20,0.12)";
  roundRect(ctx, x, y + 10, w, 16, 8);
  ctx.fill();
  const ratio = Math.max(0.06, Math.min(1, value / max));
  ctx.fillStyle = color;
  roundRect(ctx, x, y + 10, w * ratio, 16, 8);
  ctx.fill();
  ctx.fillStyle = "#1d3f99";
  ctx.fillText(String(value), x + w + 12, y);
}

export function renderFighterCard(canvas, options) {
  const {
    doodle,
    analysis,
    lang = "en",
    result = null,
    paperTheme = "ruled",
    caption,
  } = options;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  drawPaper(ctx, w, h, paperTheme);

  ctx.strokeStyle = "#3f3a32";
  ctx.lineWidth = 8;
  roundRect(ctx, 28, 28, w - 56, h - 56, 18);
  ctx.stroke();
  ctx.lineWidth = 2;
  roundRect(ctx, 42, 42, w - 84, h - 84, 12);
  ctx.stroke();

  ctx.fillStyle = "#1d3f99";
  ctx.font = "700 42px 'Comic Sans MS', 'Segoe Print', cursive";
  ctx.fillText(lang === "zh" ? "纸上奇兵 · 斗士卡" : "SketchBrawl Fighter Card", 70, 100);

  ctx.fillStyle = "#3f3a32";
  ctx.font = "600 28px 'Comic Sans MS', 'Segoe Print', cursive";
  ctx.fillText(analysis.title, 70, 146);

  ctx.save();
  roundRect(ctx, 70, 170, 360, 360, 16);
  ctx.clip();
  ctx.translate(70, 170);
  drawPaper(ctx, 360, 360, paperTheme);
  const bounds = doodleBounds(doodle);
  const fit = 280 / Math.max(bounds.w, bounds.h, 1);
  ctx.translate(180, 190);
  ctx.scale(fit, fit);
  ctx.translate(-bounds.cx, -bounds.cy);
  drawDoodle(ctx, doodle);
  ctx.restore();
  ctx.strokeStyle = "#1d3f99";
  ctx.lineWidth = 3;
  roundRect(ctx, 70, 170, 360, 360, 16);
  ctx.stroke();

  ctx.fillStyle = "#b91c1c";
  ctx.font = "700 26px 'Comic Sans MS', 'Segoe Print', cursive";
  ctx.fillText(analysis.archetypeLabel, 460, 210);

  const stats = analysis.stats;
  const labels =
    lang === "zh"
      ? [
          ["生命", stats.hp, 220, "#1d3f99"],
          ["攻击", stats.atk, 42, "#b91c1c"],
          ["速度", stats.spd, 2.4, "#0f766e"],
          ["射程", stats.range, 190, "#1d3f99"],
          ["暴击", Math.round(stats.crit * 100), 48, "#b91c1c"],
          ["击退", stats.knockback, 32, "#3f3a32"],
        ]
      : [
          ["HP", stats.hp, 220, "#1d3f99"],
          ["ATK", stats.atk, 42, "#b91c1c"],
          ["SPD", stats.spd, 2.4, "#0f766e"],
          ["RNG", stats.range, 190, "#1d3f99"],
          ["CRT", Math.round(stats.crit * 100), 48, "#b91c1c"],
          ["KB", stats.knockback, 32, "#3f3a32"],
        ];
  labels.forEach((row, i) => {
    drawBar(ctx, 460, 250 + i * 48, 280, row[0], row[1], row[2], row[3]);
  });

  if (result === "win" || result === "loss") {
    ctx.save();
    ctx.translate(250, 620);
    ctx.rotate(-0.28);
    ctx.strokeStyle = result === "win" ? "#b91c1c" : "#1d3f99";
    ctx.lineWidth = 6;
    ctx.strokeRect(-90, -36, 180, 72);
    ctx.fillStyle = result === "win" ? "#b91c1c" : "#1d3f99";
    ctx.font = "800 36px 'Comic Sans MS', 'Segoe Print', cursive";
    ctx.textAlign = "center";
    const stamp =
      lang === "zh" ? (result === "win" ? "胜利" : "惜败") : result === "win" ? "WIN" : "LOSS";
    ctx.fillText(stamp, 0, 12);
    ctx.restore();
  }

  ctx.fillStyle = "#3f3a32";
  ctx.font = "500 22px 'Comic Sans MS', 'Segoe Print', cursive";
  const line =
    caption ||
    (lang === "zh"
      ? "在作业本上画出你的斗士，发给朋友来一场纸上对决。"
      : "Draw a fighter on notebook paper and challenge a friend.");
  wrapText(ctx, line, 70, h - 90, w - 140, 28);

  return canvas;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const chars = [...text];
  let line = "";
  let yy = y;
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = ch;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

export function exportFighterCardPng(options) {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1260;
  renderFighterCard(canvas, options);
  return canvas.toDataURL("image/png");
}

export function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}
