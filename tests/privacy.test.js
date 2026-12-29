import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

function forbiddenNeedles() {
  const slash = "/";
  return [
    slash + "Users" + slash,
    slash + "home" + slash,
    slash + "workspace" + slash,
    "C:" + "\\" + "\\",
    "C:" + "\\\\",
  ];
}

describe("privacy", () => {
  it("contains no local paths, emails, or secret-like tokens", () => {
    const files = walk(root);
    assert.ok(files.length > 10);
    const email = new RegExp("[A-Z0-9._%+-]+" + "@" + "[A-Z0-9.-]+\\.[A-Z]{2,}", "i");
    const secret = new RegExp(
      "(api[_-]?k" + "ey|secr" + "et[_-]?k" + "ey|BEGIN (RSA |OPENSSH )?PRIV" + "ATE KEY|sk-[A-Za-z0-9]{16,})",
      "i",
    );
    const hits = [];
    for (const file of files) {
      const rel = relative(root, file);
      if (rel.endsWith(".png") || rel.endsWith(".jpg")) continue;
      const text = readFileSync(file, "utf8");
      for (const needle of forbiddenNeedles()) {
        if (text.includes(needle)) hits.push(`${rel} contains a local path pattern`);
      }
      if (email.test(text)) hits.push(`${rel} contains an email-like string`);
      if (secret.test(text)) hits.push(`${rel} contains a secret-like pattern`);
    }
    assert.deepEqual(hits, []);
  });
});
