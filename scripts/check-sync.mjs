import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

export function collectDrift() {
  const pairs = [
    ["src/index.html", "docs/index.html"],
    ["src/styles.css", "docs/styles.css"],
    ["src/app.js", "docs/app.js"],
    ["src/favicon.svg", "docs/favicon.svg"],
  ];
  for (const folder of ["lib", "themes"]) {
    for (const file of walk(join(root, "src", folder))) {
      const rel = relative(join(root, "src"), file);
      pairs.push([join("src", rel), join("docs", rel)]);
    }
  }
  const drift = [];
  for (const [a, b] of pairs) {
    const left = readFileSync(join(root, a));
    let right;
    try {
      right = readFileSync(join(root, b));
    } catch {
      drift.push(`${b} missing`);
      continue;
    }
    if (!left.equals(right)) drift.push(`${a} != ${b}`);
  }
  return drift;
}

const invokedDirectly = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invokedDirectly) {
  const drift = collectDrift();
  if (drift.length) {
    console.error(drift.join("\n"));
    process.exit(1);
  }
  console.log("src/ and docs/ are in sync");
}
