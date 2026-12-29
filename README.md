# SketchBrawl

English | [中文](./README.zh-CN.md)

**Draw any stick figure or monster on notebook paper in your browser, watch it get battle stats from the shape you drew, and send it straight into an auto-battle.** Everything runs 100% locally in your browser with zero backend, no API keys, and no external CDN — export a Fighter Card PNG or share a `#brawl=` challenge link with friends.

- Repository: [https://github.com/abccd77/sketchbrawl](https://github.com/abccd77/sketchbrawl)
- Play online (GitHub Pages): [https://abccd77.github.io/sketchbrawl/](https://abccd77.github.io/sketchbrawl/)

## Play

1. Pick a paper: Ruled Notebook, Math Grid, or Draft Sheet.
2. Draw with ballpoint pens, a highlighter, or the eraser — or tap a Quick Doodle preset.
3. Inspect the stat breakdown: HP, ATK, SPD, Range, Crit, Knockback, and why your drawing got those numbers.
4. Fight a 1v1 duel, a 3v3 squad brawl, or Endless Paper Wave.
5. Export a Fighter Card PNG, or copy a `#brawl=` challenge link for a friend.

Language toggles between English and 简体中文.

## Theme packs

Two built-in packs live under `src/themes/`:

- Classic Classroom Draft
- Mythic Sketchbook 2027

`SKILL.md` explains how an agent can author, validate, and bundle a new pack.

## Run locally & develop

Play directly via GitHub Pages above, or start a local server (ES modules require HTTP rather than opening `file://` directly):

```bash
npm test
npm run sync
npm start
```

`npm run sync` copies `src/` into `docs/` so GitHub Pages never drifts. `npm test` uses Node's built-in test runner with zero dependencies.

## License

MIT
