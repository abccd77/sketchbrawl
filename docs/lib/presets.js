/** Quick doodle presets so a first-time player can battle immediately. */

function line(points, color = "#1d3f99", width = 3.2, tool = "pen") {
  return { color, width, tool, points };
}

function circle(cx, cy, r, steps = 22, color = "#1d3f99", width = 3.2) {
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    points.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return line(points, color, width);
}

function fillBlob(cx, cy, r, color = "#1d3f99") {
  const strokes = [circle(cx, cy, r, 26, color, 4)];
  for (let i = 0; i < 7; i += 1) {
    const rr = r * (0.25 + i * 0.1);
    strokes.push(circle(cx, cy, rr, 18, color, 3.4));
  }
  return strokes;
}

export const PRESETS = [
  {
    id: "stick-knight",
    name: { en: "Stick Knight", zh: "火柴骑士" },
    doodle: {
      width: 640,
      height: 480,
      strokes: [
        circle(320, 118, 28, 20, "#1d3f99", 3.4),
        line(
          [
            { x: 320, y: 146 },
            { x: 320, y: 280 },
          ],
          "#1d3f99",
          3.6,
        ),
        line(
          [
            { x: 250, y: 190 },
            { x: 320, y: 176 },
            { x: 392, y: 198 },
          ],
          "#1d3f99",
          3.4,
        ),
        line(
          [
            { x: 320, y: 280 },
            { x: 286, y: 360 },
          ],
          "#1d3f99",
          3.4,
        ),
        line(
          [
            { x: 320, y: 280 },
            { x: 356, y: 360 },
          ],
          "#1d3f99",
          3.4,
        ),
        line(
          [
            { x: 392, y: 198 },
            { x: 430, y: 120 },
            { x: 438, y: 96 },
          ],
          "#b91c1c",
          3.2,
        ),
        line(
          [
            { x: 300, y: 112 },
            { x: 312, y: 112 },
          ],
          "#111827",
          3,
        ),
        line(
          [
            { x: 330, y: 112 },
            { x: 342, y: 112 },
          ],
          "#111827",
          3,
        ),
      ],
    },
  },
  {
    id: "chubby-slime",
    name: { en: "Chubby Slime", zh: "圆滚史莱姆" },
    doodle: {
      width: 640,
      height: 480,
      strokes: [
        ...fillBlob(320, 250, 92, "#1d3f99"),
        circle(292, 232, 8, 12, "#111827", 3),
        circle(348, 232, 8, 12, "#111827", 3),
        line(
          [
            { x: 292, y: 278 },
            { x: 320, y: 292 },
            { x: 350, y: 276 },
          ],
          "#b91c1c",
          3.2,
        ),
      ],
    },
  },
  {
    id: "long-neck-archer",
    name: { en: "Long-Neck Archer", zh: "长颈射手" },
    doodle: {
      width: 640,
      height: 480,
      strokes: [
        circle(328, 70, 18, 16, "#1d3f99", 3),
        line(
          [
            { x: 328, y: 88 },
            { x: 322, y: 250 },
            { x: 318, y: 360 },
          ],
          "#1d3f99",
          3.2,
        ),
        line(
          [
            { x: 322, y: 200 },
            { x: 250, y: 230 },
          ],
          "#1d3f99",
          3,
        ),
        line(
          [
            { x: 322, y: 200 },
            { x: 400, y: 168 },
            { x: 470, y: 150 },
          ],
          "#1d3f99",
          3,
        ),
        line(
          [
            { x: 470, y: 150 },
            { x: 500, y: 146 },
          ],
          "#b91c1c",
          2.6,
        ),
        line(
          [
            { x: 318, y: 360 },
            { x: 292, y: 430 },
          ],
          "#1d3f99",
          3,
        ),
        line(
          [
            { x: 318, y: 360 },
            { x: 348, y: 430 },
          ],
          "#1d3f99",
          3,
        ),
      ],
    },
  },
  {
    id: "spiky-tank",
    name: { en: "Spiky Tank", zh: "尖刺坦克" },
    doodle: {
      width: 640,
      height: 480,
      strokes: [
        ...fillBlob(320, 260, 78, "#111827"),
        line(
          [
            { x: 250, y: 200 },
            { x: 230, y: 150 },
            { x: 268, y: 188 },
          ],
          "#b91c1c",
          3.4,
        ),
        line(
          [
            { x: 320, y: 180 },
            { x: 320, y: 128 },
            { x: 338, y: 182 },
          ],
          "#b91c1c",
          3.4,
        ),
        line(
          [
            { x: 390, y: 200 },
            { x: 418, y: 148 },
            { x: 372, y: 190 },
          ],
          "#b91c1c",
          3.4,
        ),
        line(
          [
            { x: 292, y: 250 },
            { x: 304, y: 250 },
          ],
          "#f8fafc",
          3,
        ),
        line(
          [
            { x: 340, y: 250 },
            { x: 352, y: 250 },
          ],
          "#f8fafc",
          3,
        ),
      ],
    },
  },
  {
    id: "paper-dragon",
    name: { en: "Paper Dragon", zh: "纸龙" },
    doodle: {
      width: 640,
      height: 480,
      strokes: [
        line(
          [
            { x: 140, y: 280 },
            { x: 210, y: 240 },
            { x: 290, y: 250 },
            { x: 360, y: 220 },
            { x: 430, y: 250 },
            { x: 500, y: 210 },
          ],
          "#1d3f99",
          4.2,
        ),
        line(
          [
            { x: 210, y: 240 },
            { x: 190, y: 180 },
            { x: 250, y: 210 },
          ],
          "#1d3f99",
          3.2,
        ),
        line(
          [
            { x: 360, y: 220 },
            { x: 350, y: 150 },
            { x: 400, y: 200 },
          ],
          "#1d3f99",
          3.2,
        ),
        circle(512, 198, 22, 16, "#b91c1c", 3.2),
        line(
          [
            { x: 528, y: 198 },
            { x: 560, y: 188 },
            { x: 548, y: 214 },
          ],
          "#b91c1c",
          3,
        ),
        line(
          [
            { x: 140, y: 280 },
            { x: 110, y: 320 },
            { x: 150, y: 310 },
          ],
          "#1d3f99",
          3.2,
        ),
        line(
          [
            { x: 290, y: 250 },
            { x: 280, y: 310 },
          ],
          "#111827",
          3,
        ),
        line(
          [
            { x: 360, y: 230 },
            { x: 370, y: 300 },
          ],
          "#111827",
          3,
        ),
      ],
    },
  },
];

export function cloneDoodle(doodle) {
  return {
    width: doodle.width || 640,
    height: doodle.height || 480,
    name: doodle.name || "",
    strokes: (doodle.strokes || []).map((stroke) => ({
      color: stroke.color,
      width: stroke.width,
      tool: stroke.tool || "pen",
      points: (stroke.points || []).map((p) => ({ x: p.x, y: p.y })),
    })),
  };
}

export function getPreset(id) {
  const found = PRESETS.find((p) => p.id === id);
  return found ? cloneDoodle(found.doodle) : cloneDoodle(PRESETS[0].doodle);
}

export function starDoodle() {
  const cx = 320;
  const cy = 240;
  const points = [];
  for (let i = 0; i <= 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 120 : 48;
    points.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return { width: 640, height: 480, strokes: [line(points, "#b91c1c", 3.4)] };
}

export function blobDoodle() {
  return { width: 640, height: 480, strokes: fillBlob(320, 240, 100, "#1d3f99") };
}

export function tallStickDoodle() {
  return {
    width: 640,
    height: 480,
    strokes: [
      circle(320, 60, 16, 14, "#1d3f99", 3),
      line(
        [
          { x: 320, y: 76 },
          { x: 320, y: 400 },
        ],
        "#1d3f99",
        3,
      ),
      line(
        [
          { x: 300, y: 180 },
          { x: 340, y: 180 },
        ],
        "#1d3f99",
        3,
      ),
    ],
  };
}
