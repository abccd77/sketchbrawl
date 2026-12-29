import { cpSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");
const docs = join(root, "docs");

function copyDir(from, to) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    const a = join(from, name);
    const b = join(to, name);
    if (statSync(a).isDirectory()) copyDir(a, b);
    else cpSync(a, b);
  }
}

mkdirSync(docs, { recursive: true });
for (const file of ["index.html", "styles.css", "app.js", "favicon.svg"]) {
  cpSync(join(src, file), join(docs, file));
}
copyDir(join(src, "lib"), join(docs, "lib"));
copyDir(join(src, "themes"), join(docs, "themes"));
writeFileSync(join(docs, ".nojekyll"), "");
console.log("Synced src/ -> docs/");
