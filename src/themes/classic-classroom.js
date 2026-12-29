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

export const classicClassroom = {
  id: "classic-classroom",
  version: 1,
  name: { en: "Classic Classroom Draft", zh: "经典课堂草稿" },
  description: {
    en: "Ballpoint bosses from the back of a homework notebook.",
    zh: "作业本背面走出来的圆珠头目。",
  },
  paperDefault: "ruled",
  palette: {
    paper: "#f6edd6",
    rule: "rgba(90,140,190,0.28)",
    margin: "rgba(196,64,64,0.55)",
    ink: ["#1d3f99", "#111827", "#b91c1c", "#facc15"],
  },
  titles: {
    en: ["Margin Menace", "Recess Rascal", "Ballpoint Ace", "Eraser Warden", "Looseleaf Knight", "Spiral Scribble"],
    zh: ["页边祸星", "课间淘气包", "圆珠王牌", "橡皮守卫", "活页骑士", "线圈涂鸦"],
  },
  bosses: [
    {
      id: "eraser-golem",
      name: { en: "Eraser Golem", zh: "橡皮魔像" },
      flavor: { en: "A rectangular bully that squeaks when punched.", zh: "挨打会吱呀叫的方块恶霸。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          stroke(
            [
              { x: 230, y: 160 },
              { x: 410, y: 160 },
              { x: 410, y: 340 },
              { x: 230, y: 340 },
              { x: 230, y: 160 },
            ],
            "#b91c1c",
            4.4,
          ),
          stroke(
            [
              { x: 250, y: 180 },
              { x: 390, y: 180 },
              { x: 390, y: 250 },
              { x: 250, y: 250 },
              { x: 250, y: 180 },
            ],
            "#1d3f99",
            3.2,
          ),
          oval(286, 210, 8, 8, 12, "#111827", 3),
          oval(354, 210, 8, 8, 12, "#111827", 3),
          stroke(
            [
              { x: 286, y: 300 },
              { x: 354, y: 300 },
            ],
            "#111827",
            3.4,
          ),
        ],
      },
    },
    {
      id: "compass-raptor",
      name: { en: "Compass Raptor", zh: "圆规迅猛龙" },
      flavor: { en: "Two sharp legs and a circle obsession.", zh: "两条尖腿，满脑子都是圆。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          oval(320, 150, 26, 22, 16, "#1d3f99", 3.2),
          stroke(
            [
              { x: 320, y: 172 },
              { x: 300, y: 250 },
              { x: 250, y: 360 },
            ],
            "#1d3f99",
            3.4,
          ),
          stroke(
            [
              { x: 320, y: 172 },
              { x: 350, y: 250 },
              { x: 410, y: 360 },
            ],
            "#1d3f99",
            3.4,
          ),
          stroke(
            [
              { x: 300, y: 210 },
              { x: 230, y: 190 },
            ],
            "#b91c1c",
            3,
          ),
          stroke(
            [
              { x: 340, y: 210 },
              { x: 430, y: 170 },
              { x: 470, y: 150 },
            ],
            "#b91c1c",
            3,
          ),
        ],
      },
    },
    {
      id: "ruler-knight",
      name: { en: "Ruler Knight", zh: "直尺骑士" },
      flavor: { en: "Measures twice, bonks once.", zh: "量两次，敲一次。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          oval(300, 120, 24, 24, 16, "#111827", 3.2),
          stroke(
            [
              { x: 300, y: 144 },
              { x: 300, y: 300 },
            ],
            "#111827",
            3.4,
          ),
          stroke(
            [
              { x: 250, y: 190 },
              { x: 350, y: 190 },
            ],
            "#111827",
            3.2,
          ),
          stroke(
            [
              { x: 300, y: 300 },
              { x: 270, y: 370 },
            ],
            "#111827",
            3.2,
          ),
          stroke(
            [
              { x: 300, y: 300 },
              { x: 336, y: 370 },
            ],
            "#111827",
            3.2,
          ),
          stroke(
            [
              { x: 350, y: 190 },
              { x: 470, y: 120 },
              { x: 486, y: 108 },
            ],
            "#1d3f99",
            5,
          ),
        ],
      },
    },
  ],
  waveRoster: [
    {
      id: "margin-mite",
      name: { en: "Margin Mite", zh: "页边小虫" },
      flavor: { en: "Lives in the red line.", zh: "住在红线里。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          oval(320, 250, 40, 28, 16, "#b91c1c", 3),
          stroke(
            [
              { x: 280, y: 250 },
              { x: 250, y: 230 },
            ],
            "#b91c1c",
            2.6,
          ),
          stroke(
            [
              { x: 360, y: 250 },
              { x: 392, y: 232 },
            ],
            "#b91c1c",
            2.6,
          ),
        ],
      },
    },
    {
      id: "staple-bug",
      name: { en: "Staple Bug", zh: "订书钉虫" },
      flavor: { en: "Pinches doodles that wander too close.", zh: "专夹靠近的涂鸦。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          stroke(
            [
              { x: 250, y: 220 },
              { x: 250, y: 300 },
              { x: 390, y: 300 },
              { x: 390, y: 220 },
            ],
            "#111827",
            4,
          ),
          oval(292, 250, 6, 6, 10, "#1d3f99", 2.6),
          oval(348, 250, 6, 6, 10, "#1d3f99", 2.6),
        ],
      },
    },
    {
      id: "chalk-ghost",
      name: { en: "Chalk Ghost", zh: "粉笔幽灵" },
      flavor: { en: "Fades if you stare too hard.", zh: "盯久了就会淡掉。" },
      doodle: {
        width: 640,
        height: 480,
        strokes: [
          oval(320, 230, 50, 60, 18, "#1d3f99", 3),
          stroke(
            [
              { x: 280, y: 280 },
              { x: 270, y: 340 },
            ],
            "#1d3f99",
            3,
          ),
          stroke(
            [
              { x: 360, y: 280 },
              { x: 372, y: 340 },
            ],
            "#1d3f99",
            3,
          ),
        ],
      },
    },
  ],
};
