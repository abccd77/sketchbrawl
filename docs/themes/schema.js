const PAPER = new Set(["ruled", "grid", "draft"]);

function isLangMap(value) {
  return value && typeof value.en === "string" && typeof value.zh === "string";
}

function isStroke(stroke) {
  if (!stroke || typeof stroke !== "object") return false;
  if (typeof stroke.color !== "string") return false;
  if (!Array.isArray(stroke.points) || stroke.points.length < 1) return false;
  return stroke.points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
}

function isFighter(entry) {
  if (!entry || typeof entry.id !== "string" || !entry.id) return false;
  if (!isLangMap(entry.name) || !isLangMap(entry.flavor)) return false;
  if (!entry.doodle || !Array.isArray(entry.doodle.strokes) || entry.doodle.strokes.length < 1) {
    return false;
  }
  return entry.doodle.strokes.every(isStroke);
}

export function validateThemePack(pack) {
  const errors = [];
  if (!pack || typeof pack !== "object") return { ok: false, errors: ["pack-missing"] };
  if (typeof pack.id !== "string" || !/^[a-z0-9-]+$/.test(pack.id)) errors.push("bad-id");
  if (pack.version !== 1) errors.push("bad-version");
  if (!isLangMap(pack.name)) errors.push("bad-name");
  if (!isLangMap(pack.description)) errors.push("bad-description");
  if (!PAPER.has(pack.paperDefault)) errors.push("bad-paper");
  if (!pack.palette || typeof pack.palette.paper !== "string") errors.push("bad-palette");
  if (!pack.titles || !Array.isArray(pack.titles.en) || !Array.isArray(pack.titles.zh)) {
    errors.push("bad-titles");
  } else if (pack.titles.en.length < 4 || pack.titles.zh.length < 4) {
    errors.push("titles-too-short");
  }
  if (!Array.isArray(pack.bosses) || pack.bosses.length < 2) errors.push("need-bosses");
  else pack.bosses.forEach((boss, i) => {
    if (!isFighter(boss)) errors.push(`bad-boss-${i}`);
  });
  if (!Array.isArray(pack.waveRoster) || pack.waveRoster.length < 2) errors.push("need-wave-roster");
  else pack.waveRoster.forEach((foe, i) => {
    if (!isFighter(foe)) errors.push(`bad-wave-${i}`);
  });
  return { ok: errors.length === 0, errors };
}
