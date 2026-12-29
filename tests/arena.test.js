import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createBattle, simulateBattle, tickBattle } from "../src/lib/arena.js";
import { getPreset } from "../src/lib/presets.js";

function fighter(id) {
  return { doodle: getPreset(id), name: id };
}

describe("arena", () => {
  it("ticks deterministically for the same seed", () => {
    const config = {
      seed: 42,
      left: [fighter("stick-knight")],
      right: [fighter("chubby-slime")],
    };
    const a = createBattle(config);
    const b = createBattle(config);
    for (let i = 0; i < 180; i += 1) {
      tickBattle(a);
      tickBattle(b);
    }
    assert.equal(a.left[0].hp, b.left[0].hp);
    assert.equal(a.right[0].hp, b.right[0].hp);
    assert.equal(a.left[0].x, b.left[0].x);
    assert.equal(a.tick, b.tick);
  });

  it("converges a 1v1 duel with damage and a winner", () => {
    const result = simulateBattle({
      seed: 7,
      mode: "duel",
      left: [fighter("paper-dragon")],
      right: [fighter("chubby-slime")],
    });
    assert.ok(result.ticks > 10);
    assert.ok(["left", "right", "draw"].includes(result.winner));
    assert.ok(result.hpEnd.left < result.hpStart.left || result.hpEnd.right < result.hpStart.right);
    assert.ok(result.hpEnd.left <= 0 || result.hpEnd.right <= 0 || result.timedOut);
  });

  it("completes a 3v3 squad brawl", () => {
    const result = simulateBattle({
      seed: 99,
      mode: "squad",
      left: [fighter("stick-knight"), fighter("chubby-slime"), fighter("long-neck-archer")],
      right: [fighter("spiky-tank"), fighter("paper-dragon"), fighter("stick-knight")],
    });
    assert.equal(result.battle.left.length, 3);
    assert.equal(result.battle.right.length, 3);
    assert.ok(["left", "right", "draw"].includes(result.winner));
    const leftDead = result.battle.left.every((f) => f.hp <= 0);
    const rightDead = result.battle.right.every((f) => f.hp <= 0);
    assert.ok(leftDead || rightDead || result.timedOut);
  });
});
