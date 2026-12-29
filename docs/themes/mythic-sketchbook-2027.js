function stroke(points, color = "#1d3f99", width = 3.2, tool = "pen") {
  return { color, width, tool, points };
}

function oval(cx, cy, rx, ry, steps = 20, color = "#1d3f99", width = 3.2) {
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    points.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return stroke(points, color, width);
}

function star(cx, cy, rOuter, rInner, color = "#b91c1c") {
  const points = [];
  for (let i = 0; i <= 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? rOuter : rInner;
    points.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return stroke(points, color, 3.2);
}

export const mythicSketchbook2027 = {
  id: "mythic-sketchbook-2027",
  version: 1,
  name: { en: "Mythic Sketchbook 2027", zh: "神话速写本 2027" },
  description: {
    en: "Constellation beasts doodled in the margins of a future notebook.",
    zh: "未来作业本页边里的星座怪兽。",
  },
  paperDefault: "grid",
  palette: {
    paper: "#f3f6ea",
    rule: "rgba(70,120,90,0.18)",
    margin: "rgba(29,63,153,0.4)",
    ink: ["#1d3f99", "#0f766e", "#b91c1c", "#a3e635"],
  },
  titles: {
    en: ["Orbit Oracle", "Glyph Hydra", "Nova Newt", "Quill Sphinx", "Comet Cub", "Atlas Ink"],
    zh: ["轨道先知", "符文海德拉", "新星蝾螈", "羽笔斯芬克斯", "彗星幼兽", "星图墨灵"],
  },
  bosses: [
    {
      id: "ink-phoenix",
      name: { en: "Ink Phoenix", zh: "墨凰" },
      flavor: { en: "Reborn from a spilled cartridge.", zh: "从打翻的墨囊里重生。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          oval(320, 230, 36, 28, 16, "#b91c1c", 3.4),
          stroke(
            [
              { x: 284, y: 230 },
              { x: 200, y: 180 },
              { x: 160, y: 250 },
              { x: 230, y: 270 },
            ],
            "#b91c1c",
            3.2,
          ),
          stroke(
            [
              { x: 356, y: 230 },
              { x: 450, y: 170 },
              { x: 500, y: 250 },
              { x: 400, y: 276 },
            ],
            "#b91c1c",
            3.2,
          ),
          stroke(
            [
              { x: 320, y: 258 },
              { x: 300, y: 340 },
              { x: 340, y: 340 },
              { x: 320, y: 258 },
            ],
            "#1d3f99",
            3,
          ),
          star(320, 150, 22, 10, "#facc15"),
        ],
      },
    },
    {
      id: "grid-golem",
      name: { en: "Grid Golem", zh: "格子魔像" },
      flavor: { en: "Walks only on intersections.", zh: "只踩格子交点走路。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          stroke(
            [
              { x: 240, y: 150 },
              { x: 400, y: 150 },
              { x: 400, y: 330 },
              { x: 240, y: 330 },
              { x: 240, y: 150 },
            ],
            "#0f766e",
            4,
          ),
          stroke(
            [
              { x: 240, y: 210 },
              { x: 400, y: 210 },
            ],
            "#0f766e",
            2.6,
          ),
          stroke(
            [
              { x: 240, y: 270 },
              { x: 400, y: 270 },
            ],
            "#0f766e",
            2.6,
          ),
          stroke(
            [
              { x: 320, y: 150 },
              { x: 320, y: 330 },
            ],
            "#0f766e",
            2.6,
          ),
          oval(292, 186, 7, 7, 10, "#111827", 3),
          oval(348, 186, 7, 7, 10, "#111827", 3),
        ],
      },
    },
    {
      id: "margin-wyrm",
      name: { en: "Margin Wyrm", zh: "页边长虫" },
      flavor: { en: "Uncoils along the red rule.", zh: "沿着红线慢慢展开。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          stroke(
            [
              { x: 120, y: 300 },
              { x: 180, y: 240 },
              { x: 250, y: 280 },
              { x: 320, y: 220 },
              { x: 400, y: 260 },
              { x: 480, y: 200 },
              { x: 530, y: 230 },
            ],
            "#1d3f99",
            4.4,
          ),
          oval(538, 226, 16, 14, 12, "#b91c1c", 3),
          stroke(
            [
              { x: 548, y: 226 },
              { x: 572, y: 214 },
            ],
            "#b91c1c",
            2.8,
          ),
        ],
      },
    },
  ],
  waveRoster: [
    {
      id: "pixel-sprite",
      name: { en: "Pixel Sprite", zh: "像素精灵" },
      flavor: { en: "Hops one square at a time.", zh: "一次只跳一格。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          stroke(
            [
              { x: 290, y: 220 },
              { x: 350, y: 220 },
              { x: 350, y: 280 },
              { x: 290, y: 280 },
              { x: 290, y: 220 },
            ],
            "#0f766e",
            3.2,
          ),
          oval(308, 242, 4, 4, 8, "#111827", 2.4),
          oval(332, 242, 4, 4, 8, "#111827", 2.4),
        ],
      },
    },
    {
      id: "orbit-orb",
      name: { en: "Orbit Orb", zh: "轨道圆球" },
      flavor: { en: "Circles first, asks questions later.", zh: "先绕圈，再动手。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [oval(320, 240, 46, 46, 20, "#1d3f99", 3.2), oval(320, 240, 18, 18, 14, "#b91c1c", 3)],
      },
    },
    {
      id: "rune-mite",
      name: { en: "Rune Mite", zh: "符文小虫" },
      flavor: { en: "Spells tiny hexes in the gutter.", zh: "在订口写很小的咒。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          star(320, 240, 50, 22, "#b91c1c"),
          oval(320, 240, 10, 10, 10, "#1d3f99", 2.6),
        ],
      },
    },
  ],
};
