import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyzeDoodle, STAT_BOUNDS, statsWithinBounds } from "../src/lib/analyzer.js";
import { blobDoodle, starDoodle, tallStickDoodle } from "../src/lib/presets.js";

describe("analyzer", () => {
  it("is deterministic for the same strokes", () => {
    const doodle = blobDoodle();
    const a = analyzeDoodle(doodle, { lang: "en" });
    const b = analyzeDoodle(doodle, { lang: "en" });
    assert.deepEqual(a.stats, b.stats);
    assert.equal(a.archetype, b.archetype);
    assert.equal(a.title, b.title);
    assert.equal(a.fingerprint, b.fingerprint);
  });

  it("keeps stats inside documented bounds", () => {
    for (const doodle of [blobDoodle(), starDoodle(), tallStickDoodle()]) {
      const result = analyzeDoodle(doodle);
      assert.equal(statsWithinBounds(result.stats), true);
      for (const [key, bound] of Object.entries(STAT_BOUNDS)) {
        assert.ok(result.stats[key] >= bound.min && result.stats[key] <= bound.max);
      }
    }
  });

  it("assigns distinct archetypes to distinct silhouettes", () => {
    const blob = analyzeDoodle(blobDoodle());
    const star = analyzeDoodle(starDoodle());
    const stick = analyzeDoodle(tallStickDoodle());
    const set = new Set([blob.archetype, star.archetype, stick.archetype]);
    assert.equal(set.size, 3, `expected 3 archetypes, got ${[...set].join(", ")}`);
    assert.equal(star.archetype, "berserk-spiker");
    assert.equal(stick.archetype, "long-range-archer");
    assert.ok(["heavy-tank", "giant-boss"].includes(blob.archetype));
  });

  it("explains morphology in the X-Ray reasons", () => {
    const result = analyzeDoodle(starDoodle(), { lang: "zh" });
    assert.ok(result.reasons.length >= 4);
    assert.ok(result.reasons.every((r) => r.text && r.zh && r.en));
    assert.match(result.reasons[0].zh, /生命|墨水/);
  });
});
