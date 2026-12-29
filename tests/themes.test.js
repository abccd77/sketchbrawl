import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { collectDrift } from "../scripts/check-sync.mjs";
import { THEME_PACKS, validateThemePack } from "../src/themes/index.js";

describe("themes", () => {
  it("ships at least two valid theme packs", () => {
    assert.ok(THEME_PACKS.length >= 2);
    for (const pack of THEME_PACKS) {
      const result = validateThemePack(pack);
      assert.equal(result.ok, true, `${pack.id}: ${result.errors.join(", ")}`);
      assert.ok(pack.bosses.length >= 2);
      assert.ok(pack.waveRoster.length >= 2);
    }
  });

  it("keeps src/ and docs/ in sync", () => {
    const drift = collectDrift();
    assert.deepEqual(drift, []);
  });
});
