/**
 * Deterministic auto-battle simulation for 1v1, 3v3, and endless waves.
 * Rendering lives in rig.js; this module is headless-safe.
 */

import { analyzeDoodle } from "./analyzer.js";
import { clamp, createRng } from "./rng.js";

export const TICK_DT = 1 / 60;
export const ARENA_WIDTH = 920;
export const ARENA_HEIGHT = 420;
export const MAX_TICKS_DEFAULT = 60 * 90;

function living(team) {
  return team.filter((f) => f.hp > 0);
}

function nearestEnemy(fighter, enemies) {
  let best = null;
  let bestD = Infinity;
  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    const d = Math.abs(enemy.x - fighter.x);
    if (d < bestD) {
      bestD = d;
      best = enemy;
    }
  }
  return best;
}

function makeFighter(spec, side, index, seed) {
  const analysis = spec.analysis || analyzeDoodle(spec.doodle || { strokes: [] });
  const stats = { ...analysis.stats, ...(spec.statScale || {}) };
  if (spec.statScale) {
    stats.hp = Math.round(analysis.stats.hp * (spec.statScale.hp || 1));
    stats.atk = Math.round(analysis.stats.atk * (spec.statScale.atk || 1));
    stats.spd = Number((analysis.stats.spd * (spec.statScale.spd || 1)).toFixed(2));
  }
  const lane = spec.lane ?? index;
  const x = side === "left" ? 150 + lane * 18 : ARENA_WIDTH - 150 - lane * 18;
  const y = 250 + (lane - 1) * 46;
  return {
    id: spec.id || `${side}-${index}`,
    name: spec.name || analysis.title,
    side,
    index,
    x,
    y,
    homeY: y,
    vx: 0,
    hp: stats.hp,
    maxHp: stats.hp,
    stats,
    analysis,
    doodle: spec.doodle || { strokes: [], width: 640, height: 480 },
    facing: side === "left" ? 1 : -1,
    state: "idle",
    cooldown: 0.2 + index * 0.08,
    flash: 0,
    squash: 1,
    wobble: 0,
    attackT: 0,
    hitT: 0,
    seed: seed + index * 17 + (side === "left" ? 3 : 9),
    ranged: analysis.archetype === "long-range-archer" || stats.range >= 120,
  };
}

function applyDamage(target, amount, knock, fromX, events, rng) {
  const dmg = Math.max(1, Math.round(amount));
  target.hp = Math.max(0, target.hp - dmg);
  target.flash = 0.18;
  target.hitT = 0.22;
  target.state = target.hp <= 0 ? "dead" : "hit";
  const dir = target.x >= fromX ? 1 : -1;
  target.vx += dir * knock * 18;
  events.push({
    type: "hit",
    targetId: target.id,
    x: target.x,
    y: target.y - 40,
    damage: dmg,
    crit: false,
    color: rng.chance(0.5) ? "#1d3f99" : "#b91c1c",
  });
  return dmg;
}

export function createBattle(config = {}) {
  const seed = (config.seed ?? 1) >>> 0;
  const leftSpecs = config.left || [];
  const rightSpecs = config.right || [];
  const left = leftSpecs.map((spec, i) => makeFighter(spec, "left", i, seed));
  const right = rightSpecs.map((spec, i) => makeFighter(spec, "right", i, seed + 101));
  return {
    seed,
    mode: config.mode || (left.length > 1 || right.length > 1 ? "squad" : "duel"),
    tick: 0,
    time: 0,
    left,
    right,
    projectiles: [],
    particles: [],
    floaters: [],
    events: [],
    winner: null,
    log: [],
    rngState: seed,
  };
}

function stepFighter(fighter, allies, enemies, battle, rng) {
  if (fighter.hp <= 0) {
    fighter.state = "dead";
    fighter.squash = 0.86;
    return;
  }
  fighter.flash = Math.max(0, fighter.flash - TICK_DT);
  fighter.hitT = Math.max(0, fighter.hitT - TICK_DT);
  fighter.attackT = Math.max(0, fighter.attackT - TICK_DT);
  fighter.cooldown = Math.max(0, fighter.cooldown - TICK_DT);
  fighter.wobble += TICK_DT * (6 + fighter.stats.spd * 2);
  fighter.vx *= 0.86;
  fighter.x = clamp(fighter.x + fighter.vx * TICK_DT * 8, 40, ARENA_WIDTH - 40);
  fighter.y += (fighter.homeY - fighter.y) * 0.12;

  const target = nearestEnemy(fighter, enemies);
  if (!target) return;
  fighter.facing = target.x >= fighter.x ? 1 : -1;
  const dist = Math.abs(target.x - fighter.x);
  const reach = fighter.stats.range;

  if (fighter.hitT > 0) {
    fighter.squash = 1.12;
    return;
  }

  if (dist > reach) {
    fighter.state = "walk";
    const dir = fighter.facing;
    fighter.x += dir * fighter.stats.spd * 78 * TICK_DT;
    fighter.squash = 1 + Math.sin(fighter.wobble) * 0.06;
    return;
  }

  if (fighter.cooldown > 0) {
    fighter.state = "idle";
    fighter.squash = 1 + Math.sin(fighter.wobble * 0.6) * 0.03;
    return;
  }

  fighter.state = "attack";
  fighter.attackT = 0.2;
  fighter.squash = 0.88;
  fighter.cooldown = clamp(1.05 - fighter.stats.spd * 0.18, 0.38, 1.15);

  const crit = rng.chance(fighter.stats.crit);
  let damage = fighter.stats.atk * rng.float(0.86, 1.14);
  if (crit) damage *= 1.75;

  if (fighter.ranged && dist > 70) {
    battle.projectiles.push({
      id: `p-${battle.tick}-${fighter.id}`,
      x: fighter.x + fighter.facing * 24,
      y: fighter.y - 36,
      vx: fighter.facing * (260 + fighter.stats.spd * 40),
      damage,
      crit,
      knock: fighter.stats.knockback,
      owner: fighter.side,
      color: crit ? "#b91c1c" : "#1d3f99",
      life: 1.6,
    });
    battle.events.push({ type: "shoot", x: fighter.x, y: fighter.y, side: fighter.side });
    return;
  }

  fighter.x += fighter.facing * 16;
  const dealt = applyDamage(target, damage, fighter.stats.knockback, fighter.x, battle.events, rng);
  const last = battle.events[battle.events.length - 1];
  if (last && last.type === "hit") last.crit = crit;
  battle.floaters.push({
    x: target.x,
    y: target.y - 70,
    text: crit ? `${dealt}!` : String(dealt),
    crit,
    life: 0.8,
    vy: -46,
  });
  spawnInk(battle, target.x, target.y - 30, crit ? 16 : 12, rng);
  battle.log.push(`${fighter.name} hit ${target.name} for ${dealt}`);
}

function spawnInk(battle, x, y, n, rng) {
  for (let i = 0; i < n; i += 1) {
    battle.particles.push({
      x,
      y,
      vx: rng.float(-90, 90),
      vy: rng.float(-120, -20),
      life: rng.float(0.9, 1.35),
      size: rng.float(6, 13),
      color: rng.chance(0.5) ? "#1d3f99" : "#b91c1c",
    });
  }
}

function stepProjectiles(battle, rng) {
  const next = [];
  for (const bolt of battle.projectiles) {
    bolt.x += bolt.vx * TICK_DT;
    bolt.life -= TICK_DT;
    const foes = bolt.owner === "left" ? battle.right : battle.left;
    let hit = null;
    for (const foe of foes) {
      if (foe.hp <= 0) continue;
      if (Math.abs(foe.x - bolt.x) < 28 && Math.abs(foe.y - 36 - bolt.y) < 50) {
        hit = foe;
        break;
      }
    }
    if (hit) {
      const dealt = applyDamage(hit, bolt.damage, bolt.knock, bolt.x, battle.events, rng);
      const last = battle.events[battle.events.length - 1];
      if (last && last.type === "hit") last.crit = bolt.crit;
      battle.floaters.push({
        x: hit.x,
        y: hit.y - 70,
        text: bolt.crit ? `${dealt}!` : String(dealt),
        crit: bolt.crit,
        life: 0.8,
        vy: -46,
      });
      spawnInk(battle, hit.x, hit.y - 30, 12, rng);
      continue;
    }
    if (bolt.life > 0 && bolt.x > 0 && bolt.x < ARENA_WIDTH) next.push(bolt);
  }
  battle.projectiles = next;
}

function stepFx(battle) {
  battle.particles = battle.particles.filter((p) => {
    p.life -= TICK_DT;
    p.x += p.vx * TICK_DT;
    p.y += p.vy * TICK_DT;
    p.vy += 240 * TICK_DT;
    return p.life > 0;
  });
  battle.floaters = battle.floaters.filter((f) => {
    f.life -= TICK_DT;
    f.y += f.vy * TICK_DT;
    return f.life > 0;
  });
}

function resolveWinner(battle) {
  const leftAlive = living(battle.left).length;
  const rightAlive = living(battle.right).length;
  if (leftAlive === 0 && rightAlive === 0) return "draw";
  if (rightAlive === 0) return "left";
  if (leftAlive === 0) return "right";
  return null;
}

export function tickBattle(battle) {
  if (battle.winner) return battle;
  const rng = createRng((battle.seed + battle.tick * 9973) >>> 0);
  battle.events = [];
  battle.tick += 1;
  battle.time += TICK_DT;

  const leftAlive = living(battle.left);
  const rightAlive = living(battle.right);
  for (const fighter of battle.left) stepFighter(fighter, leftAlive, rightAlive, battle, rng);
  for (const fighter of battle.right) stepFighter(fighter, rightAlive, leftAlive, battle, rng);
  stepProjectiles(battle, rng);
  stepFx(battle);

  const winner = resolveWinner(battle);
  if (winner) battle.winner = winner;
  return battle;
}

export function simulateBattle(config = {}, maxTicks = MAX_TICKS_DEFAULT) {
  const battle = createBattle(config);
  const hpStart = {
    left: battle.left.reduce((s, f) => s + f.hp, 0),
    right: battle.right.reduce((s, f) => s + f.hp, 0),
  };
  while (!battle.winner && battle.tick < maxTicks) tickBattle(battle);
  if (!battle.winner) {
    const leftHp = battle.left.reduce((s, f) => s + f.hp, 0);
    const rightHp = battle.right.reduce((s, f) => s + f.hp, 0);
    if (leftHp === rightHp) battle.winner = "draw";
    else battle.winner = leftHp > rightHp ? "left" : "right";
    battle.timedOut = true;
  }
  const hpEnd = {
    left: battle.left.reduce((s, f) => s + f.hp, 0),
    right: battle.right.reduce((s, f) => s + f.hp, 0),
  };
  return {
    battle,
    winner: battle.winner,
    ticks: battle.tick,
    hpStart,
    hpEnd,
    timedOut: Boolean(battle.timedOut),
  };
}

export function scaleWaveEnemy(baseSpec, wave) {
  const scale = 1 + (wave - 1) * 0.12;
  return {
    ...baseSpec,
    statScale: { hp: scale, atk: 1 + (wave - 1) * 0.08, spd: 1 + Math.min(0.4, wave * 0.02) },
    name: `${baseSpec.name || "Wave Scribble"} W${wave}`,
  };
}

export function teamHpRatio(team) {
  const max = team.reduce((s, f) => s + f.maxHp, 0) || 1;
  const hp = team.reduce((s, f) => s + Math.max(0, f.hp), 0);
  return hp / max;
}
