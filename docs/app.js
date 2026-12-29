import { analyzeDoodle } from "./lib/analyzer.js";
import { createBattle, scaleWaveEnemy, tickBattle } from "./lib/arena.js";
import { downloadDataUrl, exportFighterCardPng, renderFighterCard } from "./lib/card.js";
import { t } from "./lib/i18n.js";
import { cloneDoodle, getPreset, PRESETS } from "./lib/presets.js";
import { renderBattle, renderStudioCanvas } from "./lib/rig.js";
import { playBonk, playClick, playScratch, playShoot, setMuted } from "./lib/sfx.js";
import { buildChallengeHash, parseLocationHash } from "./lib/share.js";
import { getThemePack, THEME_PACKS } from "./themes/index.js";

const STORE = {
  lang: "sb.lang",
  sfx: "sb.sfx",
  paper: "sb.paper",
  pack: "sb.pack",
  best: "sb.bestWave",
};

const state = {
  lang: localStorage.getItem(STORE.lang) === "zh" ? "zh" : "en",
  sfx: localStorage.getItem(STORE.sfx) !== "off",
  paper: localStorage.getItem(STORE.paper) || "ruled",
  packId: localStorage.getItem(STORE.pack) || THEME_PACKS[0].id,
  tab: "you",
  mode: "duel",
  tool: "pen",
  color: "#1d3f99",
  width: 4,
  drawing: false,
  current: null,
  you: emptyDoodle(),
  opponent: emptyDoodle(),
  squad: [emptyDoodle(), emptyDoodle(), emptyDoodle()],
  squadIndex: 0,
  undo: { you: [], opponent: [], squad: [[], [], []] },
  redo: { you: [], opponent: [], squad: [[], [], []] },
  battle: null,
  battleRaf: 0,
  lastTs: 0,
  acc: 0,
  wave: 1,
  lastResult: null,
  foeKind: "eraser-golem",
};

function emptyDoodle() {
  return { width: 640, height: 480, strokes: [] };
}

function $(id) {
  return document.getElementById(id);
}

function pack() {
  return getThemePack(state.packId);
}

function activeDoodle() {
  if (state.tab === "opponent") return state.opponent;
  if (state.tab === "squad") return state.squad[state.squadIndex];
  return state.you;
}

function historyBucket() {
  if (state.tab === "squad") {
    return {
      undo: state.undo.squad[state.squadIndex],
      redo: state.redo.squad[state.squadIndex],
    };
  }
  return { undo: state.undo[state.tab], redo: state.redo[state.tab] };
}

function snapshot(doodle) {
  return cloneDoodle(doodle);
}

function pushUndo() {
  const bucket = historyBucket();
  bucket.undo.push(snapshot(activeDoodle()));
  bucket.redo.length = 0;
}

function setStatus(text) {
  $("status-line").textContent = text || "";
}

function applyI18n() {
  document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
  $("brand-title").textContent = t(state.lang, "title");
  $("brand-sub").textContent = t(state.lang, "subtitle");
  $("lang-toggle").textContent = t(state.lang, "langToggle");
  $("sfx-toggle").textContent = t(state.lang, state.sfx ? "sfxOn" : "sfxOff");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (el.tagName === "OPTION") el.textContent = t(state.lang, key);
    else if (el.childElementCount === 0) el.textContent = t(state.lang, key);
    else {
      const span = el.querySelector("span[data-i18n], span");
      if (el.matches("label.chip")) {
        const label = el.querySelector("span");
        if (label) label.textContent = t(state.lang, key);
      } else if (!span) {
        el.textContent = t(state.lang, key);
      }
    }
  });
  document.querySelectorAll("option[data-i18n]").forEach((opt) => {
    opt.textContent = t(state.lang, opt.getAttribute("data-i18n"));
  });
  fillPacks();
  fillBosses();
  fillPresets();
  renderSquadSlots();
  updateHighScore();
  refreshXray();
}

function fillPacks() {
  const sel = $("theme-pack");
  sel.innerHTML = "";
  THEME_PACKS.forEach((item) => {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.textContent = item.name[state.lang];
    sel.appendChild(opt);
  });
  sel.value = state.packId;
}

function fillBosses() {
  const sel = $("boss-pick");
  sel.innerHTML = "";
  const custom = document.createElement("option");
  custom.value = "custom";
  custom.textContent = t(state.lang, "customFoe");
  sel.appendChild(custom);
  pack().bosses.forEach((boss) => {
    const opt = document.createElement("option");
    opt.value = boss.id;
    opt.textContent = boss.name[state.lang];
    sel.appendChild(opt);
  });
  const ids = [...sel.options].map((o) => o.value);
  if (!ids.includes(state.foeKind)) state.foeKind = ids[1] || ids[0] || "custom";
  sel.value = state.foeKind;
}

function fillPresets() {
  const grid = $("preset-grid");
  grid.innerHTML = "";
  PRESETS.forEach((preset) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.preset = preset.id;
    btn.textContent = preset.name[state.lang];
    btn.addEventListener("click", () => {
      playClick();
      pushUndo();
      const doodle = getPreset(preset.id);
      if (state.tab === "opponent") state.opponent = doodle;
      else if (state.tab === "squad") state.squad[state.squadIndex] = doodle;
      else state.you = doodle;
      redrawStudio();
      refreshXray();
    });
    grid.appendChild(btn);
  });
}

function renderSquadSlots() {
  const wrap = $("squad-slots");
  wrap.innerHTML = "";
  state.squad.forEach((doodle, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = `${t(state.lang, "slot")} ${i + 1}${doodle.strokes.length ? " ●" : ""}`;
    if (i === state.squadIndex) btn.classList.add("primary");
    btn.addEventListener("click", () => {
      state.squadIndex = i;
      state.tab = "squad";
      syncTabs();
      redrawStudio();
      refreshXray();
      renderSquadSlots();
    });
    wrap.appendChild(btn);
  });
}

function syncTabs() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === state.tab);
  });
  $("squad-slots").classList.toggle("hidden", state.tab !== "squad" && state.mode !== "squad");
}

function canvasPoint(event) {
  const canvas = $("draw-canvas");
  const rect = canvas.getBoundingClientRect();
  const src = event.touches ? event.touches[0] : event;
  return {
    x: ((src.clientX - rect.left) / rect.width) * canvas.width,
    y: ((src.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function redrawStudio() {
  const canvas = $("draw-canvas");
  const ctx = canvas.getContext("2d");
  $("notebook").classList.remove("paper-grid", "paper-draft");
  if (state.paper === "grid") $("notebook").classList.add("paper-grid");
  if (state.paper === "draft") $("notebook").classList.add("paper-draft");
  renderStudioCanvas(ctx, activeDoodle(), state.paper);
}

function refreshXray() {
  const analysis = analyzeDoodle(activeDoodle(), { lang: state.lang });
  $("fighter-title").textContent = analysis.title;
  $("archetype-badge").textContent = `${t(state.lang, "archetype")}: ${analysis.archetypeLabel}`;
  const stats = analysis.stats;
  const rows = [
    [t(state.lang, "hp"), stats.hp, 220],
    [t(state.lang, "atk"), stats.atk, 42],
    [t(state.lang, "spd"), stats.spd, 2.4],
    [t(state.lang, "range"), stats.range, 190],
    [t(state.lang, "crit"), `${Math.round(stats.crit * 100)}%`, 0.48, stats.crit],
    [t(state.lang, "knockback"), stats.knockback, 32],
  ];
  $("stat-list").innerHTML = rows
    .map((row) => {
      const ratio = row[3] != null ? row[3] / row[2] : Number(row[1]) / row[2];
      return `<div class="stat-row"><span>${row[0]}</span><div class="stat-bar"><span style="width:${Math.max(6, ratio * 100)}%"></span></div><span>${row[1]}</span></div>`;
    })
    .join("");
  $("reason-list").innerHTML = analysis.reasons.map((r) => `<li>${r.text}</li>`).join("");
  return analysis;
}

function updateHighScore() {
  const best = Number(localStorage.getItem(STORE.best) || 0);
  $("high-score").textContent = `${t(state.lang, "highScore")}: ${best}`;
}

function pointerDown(event) {
  event.preventDefault();
  const canvas = $("draw-canvas");
  canvas.setPointerCapture?.(event.pointerId);
  pushUndo();
  state.drawing = true;
  const pt = canvasPoint(event);
  state.current = {
    color: state.tool === "eraser" ? "#f6edd6" : state.color,
    width: state.width,
    tool: state.tool,
    points: [pt],
  };
  activeDoodle().strokes.push(state.current);
  playScratch();
  redrawStudio();
}

function pointerMove(event) {
  if (!state.drawing || !state.current) return;
  event.preventDefault();
  state.current.points.push(canvasPoint(event));
  if (state.current.points.length % 4 === 0) playScratch();
  redrawStudio();
}

function pointerUp() {
  if (!state.drawing) return;
  state.drawing = false;
  state.current = null;
  refreshXray();
}

function undo() {
  const bucket = historyBucket();
  if (!bucket.undo.length) return;
  bucket.redo.push(snapshot(activeDoodle()));
  const prev = bucket.undo.pop();
  if (state.tab === "opponent") state.opponent = prev;
  else if (state.tab === "squad") state.squad[state.squadIndex] = prev;
  else state.you = prev;
  redrawStudio();
  refreshXray();
}

function redo() {
  const bucket = historyBucket();
  if (!bucket.redo.length) return;
  bucket.undo.push(snapshot(activeDoodle()));
  const next = bucket.redo.pop();
  if (state.tab === "opponent") state.opponent = next;
  else if (state.tab === "squad") state.squad[state.squadIndex] = next;
  else state.you = next;
  redrawStudio();
  refreshXray();
}

function clearCanvas() {
  pushUndo();
  const blank = emptyDoodle();
  if (state.tab === "opponent") state.opponent = blank;
  else if (state.tab === "squad") state.squad[state.squadIndex] = blank;
  else state.you = blank;
  redrawStudio();
  refreshXray();
}

function currentBoss() {
  const id = $("boss-pick").value;
  state.foeKind = id;
  if (id === "custom") {
    return {
      id: "custom",
      name: t(state.lang, "customFoe"),
      doodle: state.opponent.strokes.length ? state.opponent : getPreset("spiky-tank"),
    };
  }
  const boss = pack().bosses.find((b) => b.id === id) || pack().bosses[0];
  return { id: boss.id, name: boss.name[state.lang], doodle: cloneDoodle(boss.doodle) };
}

function playerReady() {
  if (state.mode === "squad") return state.squad.every((d) => d.strokes.length);
  return state.you.strokes.length > 0;
}

function startBattle() {
  if (!playerReady()) {
    setStatus(t(state.lang, "needDoodle"));
    return;
  }
  playClick();
  $("studio-view").classList.add("hidden");
  $("battle-view").classList.remove("hidden");
  $("next-wave-btn").classList.add("hidden");
  state.lastResult = null;
  if (state.mode === "squad") {
    const foes = pack().bosses.slice(0, 3).map((boss, i) => ({
      id: boss.id,
      name: boss.name[state.lang],
      doodle: cloneDoodle(boss.doodle),
      lane: i,
    }));
    while (foes.length < 3) foes.push({ ...foes[0], id: `${foes[0].id}-${foes.length}`, lane: foes.length });
    state.battle = createBattle({
      seed: 2027,
      mode: "squad",
      left: state.squad.map((doodle, i) => ({ doodle, lane: i, name: analyzeDoodle(doodle, { lang: state.lang }).title })),
      right: foes,
    });
  } else if (state.mode === "endless") {
    state.wave = 1;
    spawnWave();
  } else {
    const foe = currentBoss();
    state.battle = createBattle({
      seed: 77,
      mode: "duel",
      left: [{ doodle: state.you, name: analyzeDoodle(state.you, { lang: state.lang }).title }],
      right: [{ doodle: foe.doodle, name: foe.name }],
    });
  }
  $("battle-title").textContent = t(state.lang, "title");
  $("battle-status").textContent = "";
  loopBattle(performance.now());
}

function spawnWave() {
  const roster = pack().waveRoster;
  const foe = roster[(state.wave - 1) % roster.length];
  const scaled = scaleWaveEnemy(
    { doodle: cloneDoodle(foe.doodle), name: foe.name[state.lang] },
    state.wave,
  );
  const carry = state.battle?.left?.[0];
  state.battle = createBattle({
    seed: 1000 + state.wave * 13,
    mode: "endless",
    left: [
      {
        doodle: state.you,
        name: analyzeDoodle(state.you, { lang: state.lang }).title,
        statScale: carry ? { hp: Math.max(0.45, carry.hp / carry.maxHp) } : undefined,
      },
    ],
    right: [scaled],
  });
  if (carry) {
    state.battle.left[0].hp = Math.max(1, Math.round(carry.hp));
    state.battle.left[0].maxHp = carry.maxHp;
  }
  $("battle-meta").textContent = `${t(state.lang, "wave")} ${state.wave}`;
}

function loopBattle(ts) {
  if (!state.battle) return;
  const dt = Math.min(0.05, (ts - (state.lastTs || ts)) / 1000);
  state.lastTs = ts;
  state.acc += dt;
  while (state.acc >= 1 / 60 && !state.battle.winner) {
    tickBattle(state.battle);
    for (const ev of state.battle.events) {
      if (ev.type === "hit") playBonk(ev.crit);
      if (ev.type === "shoot") playShoot();
    }
    state.acc -= 1 / 60;
  }
  const ctx = $("battle-canvas").getContext("2d");
  renderBattle(ctx, state.battle, state.paper);
  if (state.battle.winner) {
    finishBattle();
    return;
  }
  state.battleRaf = requestAnimationFrame(loopBattle);
}

function finishBattle() {
  const winner = state.battle.winner;
  const playerWon = winner === "left";
  state.lastResult = playerWon ? "win" : winner === "draw" ? "draw" : "loss";
  if (state.mode === "endless") {
    if (playerWon) {
      const best = Math.max(Number(localStorage.getItem(STORE.best) || 0), state.wave);
      localStorage.setItem(STORE.best, String(best));
      updateHighScore();
      $("battle-status").textContent = `${t(state.lang, "win")} ${t(state.lang, "wave")} ${state.wave}`;
      $("next-wave-btn").classList.remove("hidden");
    } else {
      $("battle-status").textContent = t(state.lang, "loss");
    }
  } else {
    $("battle-status").textContent =
      state.lastResult === "win" ? t(state.lang, "win") : state.lastResult === "draw" ? t(state.lang, "draw") : t(state.lang, "loss");
  }
}

function openCard() {
  const analysis = analyzeDoodle(state.you.strokes.length ? state.you : activeDoodle(), { lang: state.lang });
  const canvas = $("card-canvas");
  renderFighterCard(canvas, {
    doodle: state.you.strokes.length ? state.you : activeDoodle(),
    analysis,
    lang: state.lang,
    result: state.lastResult === "draw" ? null : state.lastResult,
    paperTheme: state.paper,
    caption: t(state.lang, "cardCaption"),
  });
  $("card-modal").classList.remove("hidden");
}

function bind() {
  const canvas = $("draw-canvas");
  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", pointerUp);

  $("ink-tools").addEventListener("click", (event) => {
    const btn = event.target.closest(".tool");
    if (!btn) return;
    playClick();
    state.tool = btn.dataset.tool;
    state.color = btn.dataset.color;
    document.querySelectorAll(".tool").forEach((el) => el.classList.toggle("active", el === btn));
  });
  $("brush-width").addEventListener("input", (event) => {
    state.width = Number(event.target.value);
  });
  $("undo-btn").addEventListener("click", undo);
  $("redo-btn").addEventListener("click", redo);
  $("clear-btn").addEventListener("click", clearCanvas);
  $("lang-toggle").addEventListener("click", () => {
    state.lang = state.lang === "en" ? "zh" : "en";
    localStorage.setItem(STORE.lang, state.lang);
    applyI18n();
    redrawStudio();
  });
  $("sfx-toggle").addEventListener("click", () => {
    state.sfx = !state.sfx;
    setMuted(!state.sfx);
    localStorage.setItem(STORE.sfx, state.sfx ? "on" : "off");
    $("sfx-toggle").textContent = t(state.lang, state.sfx ? "sfxOn" : "sfxOff");
  });
  $("paper-theme").addEventListener("change", (event) => {
    state.paper = event.target.value;
    localStorage.setItem(STORE.paper, state.paper);
    redrawStudio();
  });
  $("theme-pack").addEventListener("change", (event) => {
    state.packId = event.target.value;
    localStorage.setItem(STORE.pack, state.packId);
    const next = pack();
    state.paper = next.paperDefault;
    $("paper-theme").value = state.paper;
    state.foeKind = pack().bosses[0].id;
    fillBosses();
    redrawStudio();
  });
  $("boss-pick").addEventListener("change", (event) => {
    state.foeKind = event.target.value;
  });
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.tab = tab.dataset.tab;
      syncTabs();
      redrawStudio();
      refreshXray();
    });
  });
  document.querySelectorAll(".mode").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.mode;
      document.querySelectorAll(".mode").forEach((el) => el.classList.toggle("active", el === btn));
      if (state.mode === "squad") {
        state.tab = "squad";
        syncTabs();
        redrawStudio();
        refreshXray();
      }
    });
  });
  $("fight-btn").addEventListener("click", startBattle);
  $("card-btn").addEventListener("click", openCard);
  $("battle-card-btn").addEventListener("click", openCard);
  $("close-card").addEventListener("click", () => $("card-modal").classList.add("hidden"));
  $("download-card").addEventListener("click", () => {
    const analysis = analyzeDoodle(state.you, { lang: state.lang });
    const url = exportFighterCardPng({
      doodle: state.you,
      analysis,
      lang: state.lang,
      result: state.lastResult === "draw" ? null : state.lastResult,
      paperTheme: state.paper,
      caption: t(state.lang, "cardCaption"),
    });
    downloadDataUrl(url, "sketchbrawl-fighter-card.png");
  });
  $("share-btn").addEventListener("click", async () => {
    if (!state.you.strokes.length) {
      setStatus(t(state.lang, "needDoodle"));
      return;
    }
    const hash = buildChallengeHash(state.you);
    const url = `${location.href.split("#")[0]}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      setStatus(t(state.lang, "copied"));
    } catch {
      location.hash = hash;
      setStatus(url);
    }
  });
  $("back-btn").addEventListener("click", () => {
    cancelAnimationFrame(state.battleRaf);
    state.battle = null;
    $("battle-view").classList.add("hidden");
    $("studio-view").classList.remove("hidden");
    redrawStudio();
  });
  window.addEventListener("hashchange", importHash);
  $("next-wave-btn").addEventListener("click", () => {
    state.wave += 1;
    spawnWave();
    $("next-wave-btn").classList.add("hidden");
    $("battle-status").textContent = "";
    state.lastTs = 0;
    state.acc = 0;
    loopBattle(performance.now());
  });
}

function importHash() {
  if (!location.hash.includes("brawl=")) return;
  try {
    const doodle = parseLocationHash(location.hash);
    state.opponent = doodle;
    state.foeKind = "custom";
    state.tab = "opponent";
    setStatus(t(state.lang, "imported"));
    syncTabs();
    fillBosses();
    redrawStudio();
    refreshXray();
  } catch {
    setStatus(t(state.lang, "importFail"));
  }
}

function init() {
  setMuted(!state.sfx);
  $("paper-theme").value = state.paper;
  bind();
  importHash();
  applyI18n();
  fillBosses();
  syncTabs();
  redrawStudio();
  refreshXray();
}

init();
