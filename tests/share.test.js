import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getPreset } from "../src/lib/presets.js";
import {
  buildChallengeHash,
  decodeChallenge,
  encodeChallenge,
  MAX_HASH_CHARS,
  parseLocationHash,
} from "../src/lib/share.js";

describe("share", () => {
  it("roundtrips a doodle through the hash payload", () => {
    const doodle = getPreset("stick-knight");
    const encoded = encodeChallenge(doodle);
    const decoded = decodeChallenge(encoded);
    assert.equal(decoded.strokes.length, doodle.strokes.length);
    assert.equal(decoded.width, doodle.width);
    assert.equal(decoded.height, doodle.height);
    const a = doodle.strokes[0].points[0];
    const b = decoded.strokes[0].points[0];
    assert.ok(Math.abs(a.x - b.x) < 1.2);
    assert.ok(Math.abs(a.y - b.y) < 1.2);
    const parsed = parseLocationHash(buildChallengeHash(doodle));
    assert.equal(parsed.strokes.length, doodle.strokes.length);
  });

  it("enforces size limits", () => {
    const doodle = {
      width: 640,
      height: 480,
      strokes: Array.from({ length: 80 }, (_, s) => ({
        color: "#1d3f99",
        width: 3,
        tool: "pen",
        points: Array.from({ length: 80 }, (_, i) => ({ x: i + s, y: i * 2 })),
      })),
    };
    const encoded = encodeChallenge(doodle);
    assert.ok(encoded.length <= MAX_HASH_CHARS);
    const decoded = decodeChallenge(encoded);
    assert.ok(decoded.strokes.length <= 64);
  });

  it("rejects corrupted or malicious payloads", () => {
    assert.throws(() => decodeChallenge(""), /empty|invalid/);
    assert.throws(() => decodeChallenge("%%%not-base64%%%"), /invalid|malicious/);
    assert.throws(() => decodeChallenge("a".repeat(MAX_HASH_CHARS + 8)), /too-large/);
    const junk = Buffer.from('{"v":1,"w":640,"h":480,"s":"nope"}').toString("base64url");
    assert.throws(() => decodeChallenge(junk), /bad-strokes|invalid/);
    const proto = Buffer.from('{"v":1,"w":640,"h":480,"s":[],"__proto__":{"x":1}}').toString("base64url");
    assert.throws(() => decodeChallenge(proto), /forbidden|unknown/);
    const badCoord = Buffer.from(
      JSON.stringify({
        v: 1,
        w: 640,
        h: 480,
        s: [{ c: "#1d3f99", w: 3, t: 0, p: [0, 0, 5000, 2] }],
      }),
    ).toString("base64url");
    assert.throws(() => decodeChallenge(badCoord), /coord-range|bad-coord/);
  });
});
