/**
 * Pure-frontend procedural morphology & trait analyzer.
 * Deterministic: identical strokes always yield identical stats.
 */

import { clamp, createRng, hashString } from "./rng.js";

export const STAT_BOUNDS = {
  hp: { min: 48, max: 220 },
  atk: { min: 8, max: 42 },
  spd: { min: 0.55, max: 2.4 },
  range: { min: 36, max: 190 },
  crit: { min: 0.04, max: 0.48 },
  knockback: { min: 4, max: 32 },
};

export const ARCHETYPES = {
  "heavy-tank": { id: "heavy-tank", en: "Heavy Tank", zh: "重装纸盾" },
  "swift-assassin": { id: "swift-assassin", en: "Swift Assassin", zh: "涂鸦刺客" },
  "long-range-archer": { id: "long-range-archer", en: "Long-Range Archer", zh: "线条射手" },
  "berserk-spiker": { id: "berserk-spiker", en: "Berserk Spiker", zh: "狂暴草稿怪" },
  "balanced-brawler": { id: "balanced-brawler", en: "Balanced Brawler", zh: "全能小人" },
  "giant-boss": { id: "giant-boss", en: "Giant Boss", zh: "巨型涂鸦王" },
};

const TITLE_BITS = {
  en: {
    adj: ["Margin", "Recess", "Ballpoint", "Graph", "Eraser", "Highlighter", "Looseleaf", "Spiral", "Draft", "Inkblot"],
    noun: ["Knight", "Menace", "Scribble", "Doodle", "Sketch", "Blot", "Warden", "Rascal", "Golem", "Ace"],
  },
  zh: {
    adj: ["页边", "课间", "圆珠", "方格", "橡皮", "荧光", "活页", "线圈", "草稿", "墨团"],
    noun: ["骑士", "祸星", "涂鸦", "小人", "草图", "墨斑", "守卫", "淘气包", "纸偶", "王牌"],
  },
};

const INK_WEIGHT = {
  pen: 1,
  highlighter: 0.42,
  eraser: 0,
};

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function strokeInkWeight(stroke) {
  const tool = stroke.tool || "pen";
  return INK_WEIGHT[tool] ?? 1;
}

function collectPoints(strokes) {
  const pts = [];
  for (const stroke of strokes) {
    if (strokeInkWeight(stroke) <= 0) continue;
    for (const p of stroke.points || []) {
      if (Number.isFinite(p.x) && Number.isFinite(p.y)) pts.push(p);
    }
  }
  return pts;
}

function boundingBox(points) {
  if (!points.length) {
    return { minX: 0, minY: 0, maxX: 1, maxY: 1, width: 1, height: 1 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

function rasterize(strokes, box, grid = 64) {
  const cells = new Float32Array(grid * grid);
  const colorCells = new Array(grid * grid);
  const pad = 2;
  const sx = (grid - pad * 2) / box.width;
  const sy = (grid - pad * 2) / box.height;

  const stamp = (gx, gy, amount, color) => {
    const x = Math.round(gx);
    const y = Math.round(gy);
    if (x < 0 || y < 0 || x >= grid || y >= grid) return;
    const i = y * grid + x;
    cells[i] = Math.min(1.8, cells[i] + amount);
    if (color) colorCells[i] = color;
  };

  for (const stroke of strokes) {
    const weight = strokeInkWeight(stroke);
    if (weight <= 0) continue;
    const pts = stroke.points || [];
    const radius = Math.max(0.7, ((stroke.width || 3) * weight) / 3.2);
    const color = stroke.color || "#1d3f99";
    if (pts.length === 1) {
      const gx = pad + (pts[0].x - box.minX) * sx;
      const gy = pad + (pts[0].y - box.minY) * sy;
      stamp(gx, gy, 0.9 * weight, color);
      continue;
    }
    for (let i = 1; i < pts.length; i += 1) {
      const a = pts[i - 1];
      const b = pts[i];
      const steps = Math.max(1, Math.ceil(dist(a, b) * Math.max(sx, sy)));
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        const gx = pad + (x - box.minX) * sx;
        const gy = pad + (y - box.minY) * sy;
        for (let oy = -radius; oy <= radius; oy += 1) {
          for (let ox = -radius; ox <= radius; ox += 1) {
            if (ox * ox + oy * oy <= radius * radius + 0.2) {
              stamp(gx + ox, gy + oy, 0.55 * weight, color);
            }
          }
        }
      }
    }
  }

  return { cells, colorCells, grid };
}

function inkCoverage(raster) {
  let ink = 0;
  for (let i = 0; i < raster.cells.length; i += 1) {
    if (raster.cells[i] > 0.18) ink += 1;
  }
  return ink / raster.cells.length;
}

function connectedComponents(raster) {
  const { cells, grid } = raster;
  const seen = new Uint8Array(cells.length);
  let count = 0;
  const stack = [];
  for (let i = 0; i < cells.length; i += 1) {
    if (cells[i] <= 0.18 || seen[i]) continue;
    count += 1;
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const cur = stack.pop();
      const x = cur % grid;
      const y = (cur / grid) | 0;
      const neigh = [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ];
      for (const [nx, ny] of neigh) {
        if (nx < 0 || ny < 0 || nx >= grid || ny >= grid) continue;
        const ni = ny * grid + nx;
        if (seen[ni] || cells[ni] <= 0.18) continue;
        seen[ni] = 1;
        stack.push(ni);
      }
    }
  }
  return count;
}

function symmetryScore(raster) {
  const { cells, grid } = raster;
  let match = 0;
  let total = 0;
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid / 2; x += 1) {
      const a = cells[y * grid + x] > 0.18 ? 1 : 0;
      const b = cells[y * grid + (grid - 1 - x)] > 0.18 ? 1 : 0;
      total += 1;
      if (a === b) match += 1;
    }
  }
  return total ? match / total : 1;
}

function angularityMetrics(strokes) {
  let turns = 0;
  let sharp = 0;
  let angleSum = 0;
  for (const stroke of strokes) {
    if (strokeInkWeight(stroke) <= 0) continue;
    const pts = stroke.points || [];
    for (let i = 2; i < pts.length; i += 1) {
      const a = pts[i - 2];
      const b = pts[i - 1];
      const c = pts[i];
      const v1x = b.x - a.x;
      const v1y = b.y - a.y;
      const v2x = c.x - b.x;
      const v2y = c.y - b.y;
      const n1 = Math.hypot(v1x, v1y);
      const n2 = Math.hypot(v2x, v2y);
      if (n1 < 0.8 || n2 < 0.8) continue;
      const dot = clamp((v1x * v2x + v1y * v2y) / (n1 * n2), -1, 1);
      const angle = Math.acos(dot);
      turns += 1;
      angleSum += angle;
      if (angle > 0.85) sharp += 1;
    }
  }
  const meanAngle = turns ? angleSum / turns : 0;
  const sharpRatio = turns ? sharp / turns : 0;
  const angularity = clamp(sharpRatio * 0.72 + (meanAngle / Math.PI) * 0.55, 0, 1);
  return { turns, sharp, meanAngle, sharpRatio, angularity };
}

function colorMix(strokes, raster) {
  const lengths = new Map();
  let total = 0;
  for (const stroke of strokes) {
    const weight = strokeInkWeight(stroke);
    if (weight <= 0) continue;
    const color = (stroke.color || "#1d3f99").toLowerCase();
    let len = 0;
    const pts = stroke.points || [];
    for (let i = 1; i < pts.length; i += 1) len += dist(pts[i - 1], pts[i]);
    if (pts.length === 1) len = 1;
    lengths.set(color, (lengths.get(color) || 0) + len * weight);
    total += len * weight;
  }
  let maxShare = 0;
  for (const value of lengths.values()) {
    maxShare = Math.max(maxShare, total ? value / total : 0);
  }
  const unique = lengths.size;
  const mix = unique <= 1 ? 0 : clamp(1 - maxShare + (unique - 1) * 0.08, 0, 1);

  let red = 0;
  let blue = 0;
  let black = 0;
  let neon = 0;
  for (const [color, value] of lengths.entries()) {
    const share = total ? value / total : 0;
    if (isRed(color)) red += share;
    else if (isBlue(color)) blue += share;
    else if (isNeon(color)) neon += share;
    else black += share;
  }

  let rasterColors = 0;
  const seen = new Set();
  for (const c of raster.colorCells) {
    if (c && !seen.has(c)) {
      seen.add(c);
      rasterColors += 1;
    }
  }

  return { unique, mix, red, blue, black, neon, rasterColors, lengths: Object.fromEntries(lengths) };
}

function isRed(color) {
  return /#c|#d|#e|#b91c1c|#ef4444|red|crimson/i.test(color) && !isNeon(color);
}

function isBlue(color) {
  return /#1|#2|#3|#2563eb|#1d4ed8|blue|navy/i.test(color);
}

function isNeon(color) {
  return /#f|#a3e635|#facc15|#fb7185|lime|yellow|pink|highlight/i.test(color);
}

function strokeCount(strokes) {
  return strokes.filter((s) => strokeInkWeight(s) > 0 && (s.points || []).length > 0).length;
}

function totalLength(strokes) {
  let len = 0;
  for (const stroke of strokes) {
    if (strokeInkWeight(stroke) <= 0) continue;
    const pts = stroke.points || [];
    for (let i = 1; i < pts.length; i += 1) len += dist(pts[i - 1], pts[i]);
  }
  return len;
}

function classifyArchetype(m) {
  if (m.angularity >= 0.5 && m.coverage < 0.28) return "berserk-spiker";
  if (m.aspect >= 1.62 && m.coverage <= 0.2) return "long-range-archer";
  if (m.aspect <= 0.58 && m.coverage <= 0.2) return "long-range-archer";
  if (m.coverage >= 0.3 && m.bboxAreaNorm >= 0.42) return "giant-boss";
  if (m.coverage >= 0.17 && m.aspect >= 0.72 && m.aspect <= 1.38 && m.angularity < 0.42) {
    return "heavy-tank";
  }
  if (m.coverage <= 0.11 && m.aspect < 1.62 && m.angularity < 0.5) return "swift-assassin";
  if (m.angularity >= 0.42) return "berserk-spiker";
  if (m.coverage >= 0.26) return "giant-boss";
  return "balanced-brawler";
}

function mapStats(m, archetype) {
  const density = clamp(m.coverage / 0.34, 0, 1.25);
  const reach = clamp(Math.max(m.box.width, m.box.height) / Math.max(m.canvasDiag * 0.55, 1), 0, 1.3);
  const thin = clamp(1 - m.coverage / 0.22, 0, 1);
  const mass = clamp(m.coverage * 0.7 + m.bboxAreaNorm * 0.3, 0, 1.2);

  let hp = 62 + density * 118 + m.componentsClamped * 4 + m.symmetry * 10;
  let atk = 10 + m.strokeCountNorm * 12 + m.angularity * 16 + m.color.red * 4;
  let spd = 0.7 + thin * 1.15 + (1 - mass) * 0.35 + m.color.neon * 0.12;
  let range = 42 + reach * 110 + Math.max(0, m.aspect - 1) * 18 + Math.max(0, 1 - m.aspect) * 16;
  let crit = 0.06 + m.angularity * 0.34 + m.sharpNorm * 0.08;
  let knockback = 6 + mass * 16 + atk * 0.18;

  if (archetype === "heavy-tank") {
    hp += 22;
    spd -= 0.28;
    knockback += 5;
  } else if (archetype === "swift-assassin") {
    spd += 0.38;
    hp -= 14;
    crit += 0.05;
  } else if (archetype === "long-range-archer") {
    range += 28;
    atk += 3;
    hp -= 8;
  } else if (archetype === "berserk-spiker") {
    crit += 0.08;
    atk += 5;
    hp -= 6;
  } else if (archetype === "giant-boss") {
    hp += 36;
    knockback += 6;
    spd -= 0.22;
    range += 8;
  }

  hp += m.color.blue * 8;
  spd += m.color.black * 0.04;

  return {
    hp: Math.round(clamp(hp, STAT_BOUNDS.hp.min, STAT_BOUNDS.hp.max)),
    atk: Math.round(clamp(atk, STAT_BOUNDS.atk.min, STAT_BOUNDS.atk.max)),
    spd: Number(clamp(spd, STAT_BOUNDS.spd.min, STAT_BOUNDS.spd.max).toFixed(2)),
    range: Math.round(clamp(range, STAT_BOUNDS.range.min, STAT_BOUNDS.range.max)),
    crit: Number(clamp(crit, STAT_BOUNDS.crit.min, STAT_BOUNDS.crit.max).toFixed(3)),
    knockback: Math.round(clamp(knockback, STAT_BOUNDS.knockback.min, STAT_BOUNDS.knockback.max)),
  };
}

function explain(m, stats, lang = "en") {
  const zh = lang === "zh";
  const reasons = [];
  reasons.push({
    key: "coverage",
    metric: Number(m.coverage.toFixed(3)),
    en: `Ink coverage ${(m.coverage * 100).toFixed(1)}% feeds HP (${stats.hp}). Denser scribbles soak more hits.`,
    zh: `墨水覆盖 ${(m.coverage * 100).toFixed(1)}% 推高生命（${stats.hp}）。涂得越满越耐打。`,
  });
  reasons.push({
    key: "angularity",
    metric: Number(m.angularity.toFixed(3)),
    en: `Sharp turns / spikiness ${m.angularity.toFixed(2)} raise Crit (${Math.round(stats.crit * 100)}%) and ATK.`,
    zh: `折角锋利度 ${m.angularity.toFixed(2)} 提升暴击（${Math.round(stats.crit * 100)}%）与攻击。`,
  });
  reasons.push({
    key: "reach",
    metric: Number(m.aspect.toFixed(3)),
    en: `Bounding-box aspect ${m.aspect.toFixed(2)} (tall or wide reach) stretches Range to ${stats.range}.`,
    zh: `包围盒长宽比 ${m.aspect.toFixed(2)}（细高或横展）把射程拉到 ${stats.range}。`,
  });
  reasons.push({
    key: "mass",
    metric: Number(m.coverage.toFixed(3)),
    en: `Lower mass and thinner ink raise SPD (${stats.spd}); bulky fills trade speed for Knockback (${stats.knockback}).`,
    zh: `墨量越少、线条越瘦，速度越高（${stats.spd}）；厚重填色则换来击退（${stats.knockback}）。`,
  });
  reasons.push({
    key: "strokes",
    metric: m.strokeCount,
    en: `${m.strokeCount} ink strokes and ${m.components} connected blot${m.components === 1 ? "" : "s"} shape the overall brawl style.`,
    zh: `${m.strokeCount} 道墨线、${m.components} 个连通墨块，共同决定这张草稿的打架路数。`,
  });
  reasons.push({
    key: "symmetry",
    metric: Number(m.symmetry.toFixed(3)),
    en: `Silhouette symmetry ${m.symmetry.toFixed(2)} steadies the stance; color mix ${m.color.mix.toFixed(2)} adds a little flair.`,
    zh: `剪影对称度 ${m.symmetry.toFixed(2)} 让站姿更稳；用色混合 ${m.color.mix.toFixed(2)} 再添一点花活。`,
  });
  return reasons.map((r) => ({ ...r, text: zh ? r.zh : r.en }));
}

function makeTitle(archetype, metrics, lang, seed) {
  const rng = createRng(seed);
  const pack = TITLE_BITS[lang] || TITLE_BITS.en;
  const adj = rng.pick(pack.adj);
  const noun = rng.pick(pack.noun);
  const label = ARCHETYPES[archetype][lang] || ARCHETYPES[archetype].en;
  if (lang === "zh") return `${adj}${noun}·${label}`;
  return `${adj} ${noun}, ${label}`;
}

function fingerprint(strokes) {
  const parts = [];
  for (const stroke of strokes) {
    parts.push(stroke.tool || "pen", stroke.color || "", String(stroke.width || 0));
    for (const p of stroke.points || []) {
      parts.push(p.x.toFixed(2), p.y.toFixed(2));
    }
  }
  return hashString(parts.join("|"));
}

export function emptyAnalysis(lang = "en") {
  const stats = { hp: 48, atk: 8, spd: 1, range: 36, crit: 0.04, knockback: 4 };
  const archetype = "balanced-brawler";
  return {
    empty: true,
    fingerprint: 0,
    metrics: {
      coverage: 0,
      aspect: 1,
      strokeCount: 0,
      angularity: 0,
      symmetry: 1,
      components: 0,
      color: { unique: 0, mix: 0, red: 0, blue: 0, black: 0, neon: 0 },
    },
    stats,
    archetype,
    archetypeLabel: ARCHETYPES[archetype][lang] || ARCHETYPES[archetype].en,
    title: lang === "zh" ? "空白页练习生" : "Blank Page Rookie",
    reasons: explain(
      {
        coverage: 0,
        angularity: 0,
        aspect: 1,
        strokeCount: 0,
        components: 0,
        symmetry: 1,
        color: { mix: 0 },
      },
      stats,
      lang,
    ),
  };
}

/**
 * @param {{ strokes: Array, width?: number, height?: number }} doodle
 * @param {{ lang?: string }} [options]
 */
export function analyzeDoodle(doodle, options = {}) {
  const lang = options.lang === "zh" ? "zh" : "en";
  const strokes = Array.isArray(doodle?.strokes) ? doodle.strokes : [];
  const points = collectPoints(strokes);
  if (!points.length) return emptyAnalysis(lang);

  const canvasW = doodle.width || 640;
  const canvasH = doodle.height || 480;
  const box = boundingBox(points);
  const raster = rasterize(strokes, box, 64);
  const coverage = inkCoverage(raster);
  const components = connectedComponents(raster);
  const symmetry = symmetryScore(raster);
  const angles = angularityMetrics(strokes);
  const color = colorMix(strokes, raster);
  const count = strokeCount(strokes);
  const length = totalLength(strokes);
  const aspect = box.height / box.width;
  const canvasDiag = Math.hypot(canvasW, canvasH);
  const bboxAreaNorm = clamp((box.width * box.height) / (canvasW * canvasH), 0, 1);

  const metrics = {
    coverage,
    aspect,
    strokeCount: count,
    strokeCountNorm: clamp(count / 12, 0, 1.4),
    angularity: angles.angularity,
    sharp: angles.sharp,
    sharpNorm: clamp(angles.sharp / 18, 0, 1.3),
    turns: angles.turns,
    symmetry,
    components,
    componentsClamped: clamp(components, 0, 8),
    color,
    length,
    box,
    bboxAreaNorm,
    canvasDiag,
    pointCount: points.length,
  };

  const archetype = classifyArchetype(metrics);
  const stats = mapStats(metrics, archetype);
  const fp = fingerprint(strokes);
  const title = makeTitle(archetype, metrics, lang, fp);

  return {
    empty: false,
    fingerprint: fp,
    metrics: {
      coverage: Number(coverage.toFixed(4)),
      aspect: Number(aspect.toFixed(4)),
      strokeCount: count,
      angularity: Number(angles.angularity.toFixed(4)),
      symmetry: Number(symmetry.toFixed(4)),
      components,
      color: {
        unique: color.unique,
        mix: Number(color.mix.toFixed(4)),
        red: Number(color.red.toFixed(4)),
        blue: Number(color.blue.toFixed(4)),
        black: Number(color.black.toFixed(4)),
        neon: Number(color.neon.toFixed(4)),
      },
      length: Number(length.toFixed(2)),
      bbox: {
        width: Number(box.width.toFixed(2)),
        height: Number(box.height.toFixed(2)),
      },
      pointCount: points.length,
    },
    stats,
    archetype,
    archetypeLabel: ARCHETYPES[archetype][lang] || ARCHETYPES[archetype].en,
    title,
    reasons: explain(metrics, stats, lang),
    rasterHint: { coverage, components, symmetry },
  };
}

export function statsWithinBounds(stats) {
  return Object.entries(STAT_BOUNDS).every(([key, bound]) => {
    const value = stats[key];
    return Number.isFinite(value) && value >= bound.min && value <= bound.max;
  });
}
