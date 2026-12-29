/**
 * Zero-backend friend challenge codec.
 * Quantizes stroke polylines into a compact URL hash payload.
 */

export const SHARE_PREFIX = "brawl=";
export const MAX_HASH_CHARS = 6000;
export const MAX_JSON_CHARS = 9000;
export const MAX_STROKES = 64;
export const MAX_POINTS_TOTAL = 2400;
export const MAX_POINTS_PER_STROKE = 400;
export const QUANT_MAX = 1000;

const ALLOWED_TOOLS = new Set(["pen", "highlighter", "eraser"]);
const FORBIDDEN_KEYS = new Set(["__proto__", "prototype", "constructor"]);

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  const b64 = btoa(bin);
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(b64) {
  if (!/^[A-Za-z0-9\-_]+$/.test(b64)) {
    throw new Error("invalid-base64");
  }
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const std = b64.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(std);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function quantize(value, size) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  const span = Math.max(1, size);
  return Math.max(0, Math.min(QUANT_MAX, Math.round((n / span) * QUANT_MAX)));
}

function dequantize(value, size) {
  return (Number(value) / QUANT_MAX) * Math.max(1, size);
}

function sanitizeColor(color) {
  const raw = String(color || "#1d3f99").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`.toLowerCase();
  }
  return "#1d3f99";
}

function compactDoodle(doodle) {
  const width = Math.max(32, Math.min(2048, Math.round(doodle.width || 640)));
  const height = Math.max(32, Math.min(2048, Math.round(doodle.height || 480)));
  const strokes = [];
  let pointsTotal = 0;
  for (const stroke of doodle.strokes || []) {
    if (strokes.length >= MAX_STROKES) break;
    const tool = ALLOWED_TOOLS.has(stroke.tool) ? stroke.tool : "pen";
    const widthN = Math.max(1, Math.min(28, Math.round(stroke.width || 3)));
    const pts = [];
    for (const p of stroke.points || []) {
      if (pts.length / 2 >= MAX_POINTS_PER_STROKE) break;
      if (pointsTotal >= MAX_POINTS_TOTAL) break;
      pts.push(quantize(p.x, width), quantize(p.y, height));
      pointsTotal += 1;
    }
    if (pts.length >= 2) {
      strokes.push({
        c: sanitizeColor(stroke.color),
        w: widthN,
        t: tool === "pen" ? 0 : tool === "highlighter" ? 1 : 2,
        p: pts,
      });
    }
  }
  return { v: 1, w: width, h: height, s: strokes };
}

function assertSafeObject(value, depth = 0) {
  if (depth > 6) throw new Error("too-deep");
  if (value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    if (value.length > MAX_POINTS_PER_STROKE * 2 + 8) throw new Error("array-too-long");
    for (const item of value) assertSafeObject(item, depth + 1);
    return;
  }
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) throw new Error("forbidden-key");
    assertSafeObject(value[key], depth + 1);
  }
}

function validatePayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("invalid-payload");
  }
  assertSafeObject(payload);
  if (payload.v !== 1) throw new Error("unsupported-version");
  const keys = Object.keys(payload);
  for (const key of keys) {
    if (!["v", "w", "h", "s", "n"].includes(key)) throw new Error("unknown-key");
  }
  const width = payload.w;
  const height = payload.h;
  if (!Number.isInteger(width) || !Number.isInteger(height)) throw new Error("bad-size");
  if (width < 32 || height < 32 || width > 2048 || height > 2048) throw new Error("bad-size");
  if (!Array.isArray(payload.s)) throw new Error("bad-strokes");
  if (payload.s.length > MAX_STROKES) throw new Error("too-many-strokes");
  if (payload.n != null) {
    if (typeof payload.n !== "string" || payload.n.length > 40) throw new Error("bad-name");
  }

  let pointsTotal = 0;
  const strokes = [];
  for (const stroke of payload.s) {
    if (!stroke || typeof stroke !== "object" || Array.isArray(stroke)) throw new Error("bad-stroke");
    assertSafeObject(stroke);
    for (const key of Object.keys(stroke)) {
      if (!["c", "w", "t", "p"].includes(key)) throw new Error("unknown-stroke-key");
    }
    if (typeof stroke.c !== "string" || !/^#[0-9a-fA-F]{6}$/.test(stroke.c)) throw new Error("bad-color");
    if (!Number.isInteger(stroke.w) || stroke.w < 1 || stroke.w > 28) throw new Error("bad-width");
    if (![0, 1, 2].includes(stroke.t)) throw new Error("bad-tool");
    if (!Array.isArray(stroke.p) || stroke.p.length < 2 || stroke.p.length % 2 !== 0) {
      throw new Error("bad-points");
    }
    if (stroke.p.length / 2 > MAX_POINTS_PER_STROKE) throw new Error("too-many-points");
    const points = [];
    for (let i = 0; i < stroke.p.length; i += 2) {
      const x = stroke.p[i];
      const y = stroke.p[i + 1];
      if (!Number.isInteger(x) || !Number.isInteger(y)) throw new Error("bad-coord");
      if (x < 0 || y < 0 || x > QUANT_MAX || y > QUANT_MAX) throw new Error("coord-range");
      points.push({ x: dequantize(x, width), y: dequantize(y, height) });
      pointsTotal += 1;
      if (pointsTotal > MAX_POINTS_TOTAL) throw new Error("too-many-points");
    }
    strokes.push({
      color: stroke.c.toLowerCase(),
      width: stroke.w,
      tool: stroke.t === 1 ? "highlighter" : stroke.t === 2 ? "eraser" : "pen",
      points,
    });
  }

  return {
    width,
    height,
    name: payload.n || "",
    strokes,
  };
}

function shrinkCompact(compact) {
  let next = compact;
  while (
    (JSON.stringify(next).length > MAX_JSON_CHARS ||
      toBase64Url(JSON.stringify(next)).length > MAX_HASH_CHARS) &&
    next.s.length
  ) {
    next = {
      ...next,
      s: next.s.map((stroke) => {
        if (stroke.p.length <= 4) return stroke;
        const pts = [];
        for (let i = 0; i < stroke.p.length; i += 4) {
          pts.push(stroke.p[i], stroke.p[i + 1]);
        }
        const lastX = stroke.p[stroke.p.length - 2];
        const lastY = stroke.p[stroke.p.length - 1];
        if (pts[pts.length - 2] !== lastX || pts[pts.length - 1] !== lastY) pts.push(lastX, lastY);
        return { ...stroke, p: pts };
      }),
    };
    if (next.s.every((stroke) => stroke.p.length <= 4)) {
      next = { ...next, s: next.s.slice(0, Math.max(1, next.s.length - 1)) };
    }
  }
  return next;
}

export function encodeChallenge(doodle) {
  let compact = compactDoodle(doodle || { strokes: [] });
  if (doodle?.name) compact.n = String(doodle.name).slice(0, 40);
  compact = shrinkCompact(compact);
  const json = JSON.stringify(compact);
  if (json.length > MAX_JSON_CHARS) throw new Error("payload-too-large");
  const encoded = toBase64Url(json);
  if (encoded.length > MAX_HASH_CHARS) throw new Error("hash-too-large");
  return encoded;
}

export function decodeChallenge(input) {
  if (typeof input !== "string") throw new Error("invalid-input");
  let raw = input.trim();
  if (raw.startsWith("#")) raw = raw.slice(1);
  if (raw.startsWith(SHARE_PREFIX)) raw = raw.slice(SHARE_PREFIX.length);
  if (!raw) throw new Error("empty-payload");
  if (raw.length > MAX_HASH_CHARS) throw new Error("hash-too-large");
  if (/[<>'"\\]|javascript:|data:/i.test(raw)) throw new Error("malicious-payload");
  let json;
  try {
    json = fromBase64Url(raw);
  } catch {
    throw new Error("invalid-base64");
  }
  if (json.length > MAX_JSON_CHARS) throw new Error("payload-too-large");
  let payload;
  try {
    payload = JSON.parse(json);
  } catch {
    throw new Error("invalid-json");
  }
  return validatePayload(payload);
}

export function buildChallengeHash(doodle) {
  return `#${SHARE_PREFIX}${encodeChallenge(doodle)}`;
}

export function parseLocationHash(hash) {
  const value = String(hash || "");
  if (!value.includes(SHARE_PREFIX)) return null;
  return decodeChallenge(value);
}

export function challengeUrl(baseUrl, doodle) {
  const url = String(baseUrl || "").split("#")[0];
  return `${url}${buildChallengeHash(doodle)}`;
}
