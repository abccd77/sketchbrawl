---
name: sketchbrawl-theme-workshop
description: Design, validate, and bundle custom SketchBrawl theme packs, boss rosters, and wave enemies for the notebook doodle auto-battler.
---

# SketchBrawl Theme Workshop

Use this skill when asked to create or revise a SketchBrawl theme pack. SketchBrawl is a zero-backend notebook doodle auto-battler. Theme packs are plain ES modules. They must stay offline-friendly: no remote images, no API keys, no CDN fonts.

## Pack location

Add a new file next to the shipped packs:

- `src/themes/<pack-id>.js`
- register it in `src/themes/index.js` inside `THEME_PACKS`
- run `npm run sync` so `docs/themes/` matches `src/themes/`
- run `npm test`

Do not put pack logic in `docs/` by hand. `src/` is the source of truth.

## Required schema

Every pack is a single exported object:

```js
export const myPack = {
  id: "kebab-case-id",
  version: 1,
  name: { en: "English Name", zh: "中文名" },
  description: { en: "Short English blurb.", zh: "一句中文介绍。" },
  paperDefault: "ruled", // ruled | grid | draft
  palette: {
    paper: "#f6edd6",
    rule: "rgba(90,140,190,0.28)",
    margin: "rgba(196,64,64,0.55)",
    ink: ["#1d3f99", "#111827", "#b91c1c"],
  },
  titles: {
    en: ["At least", "four", "flavor", "titles"],
    zh: ["至少", "四个", "趣味", "称号"],
  },
  bosses: [fighter, fighter],
  waveRoster: [fighter, fighter],
};
```

Each fighter needs:

```js
{
  id: "unique-id",
  name: { en: "Boss Name", zh: "头目名" },
  flavor: { en: "One-line taunt.", zh: "一句吐槽。" },
  doodle: {
    width: 640,
    height: 480,
    strokes: [
      { color: "#1d3f99", width: 3.2, tool: "pen", points: [{ x: 10, y: 10 }, { x: 40, y: 40 }] },
    ],
  },
}
```

Rules:

- `id` matches `^[a-z0-9-]+$`
- `bosses.length >= 2` and `waveRoster.length >= 2`
- every stroke has a color and at least one finite `{x,y}` point
- keep doodles inside the 640×480 notebook canvas
- bilingual strings are mandatory for names, flavor, titles, and descriptions

Validate with:

```js
import { validateThemePack } from "./src/themes/schema.js";
validateThemePack(pack); // { ok, errors }
```

## Drawing opponent doodles

Build bosses from polylines, not bitmaps. Prefer 4–12 strokes. Use the same ink colors as the studio pens (`#1d3f99`, `#111827`, `#b91c1c`) plus optional highlighter `#facc15`.

Give each boss a readable silhouette:

- tank: dense filled blob or rectangle
- archer: tall thin reach
- spiker: sharp star or triangle turns
- assassin: sparse thin strokes

The morphology analyzer in `src/lib/analyzer.js` scores those shapes automatically. Do not hardcode combat stats on bosses unless a later engine version adds an explicit override field.

## Flavor titles

`titles.en` and `titles.zh` feed procedural fighter titles. Keep them notebook-flavored: margins, recess, ballpoint, graph paper, ink, spiral. Avoid real personal names, place names, school names, handles, or local filesystem paths.

## Bundle checklist

1. Pack validates with `validateThemePack`.
2. `THEME_PACKS` exports the new pack.
3. `npm run sync` updates `docs/`.
4. `npm test` passes, including `tests/themes.test.js` and `tests/privacy.test.js`.
5. Open `docs/index.html`, switch the theme pack, start a 1v1 against a new boss, and confirm the doodle renders on the battlefield.

## Do not

- Fetch remote assets
- Add a backend or analytics
- Store secrets
- Write files outside the SketchBrawl project root
- Break `#brawl=` share links or the docs/GitHub Pages layout
