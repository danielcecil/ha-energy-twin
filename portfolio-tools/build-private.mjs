#!/usr/bin/env node
// Encrypts private/projects.private.json -> docs/private.enc.json
// Usage:  PORTFOLIO_CODE='your code' node portfolio-tools/build-private.mjs
//         (or run without the variable to be prompted)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { randomBytes, pbkdf2Sync, createCipheriv } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "private", "projects.private.json");
const out = join(root, "docs", "private.enc.json");
const ITER = 600_000; // PBKDF2-SHA256 iterations (must match what the page reads from the file)

if (!existsSync(src)) {
  console.error(`Missing ${src}\nCopy private/projects.private.example.json to that name and edit it.`);
  process.exit(1);
}
JSON.parse(readFileSync(src, "utf8")); // fail early on bad JSON

let code = process.env.PORTFOLIO_CODE;
if (!code) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  code = await rl.question("Unlock code: ");
  rl.close();
}
if (code.length < 8) {
  console.error("Use a code of at least 8 characters (a passphrase of 3-4 random words is ideal).");
  process.exit(1);
}

const salt = randomBytes(16);
const iv = randomBytes(12);
const key = pbkdf2Sync(code, salt, ITER, 32, "sha256");
const cipher = createCipheriv("aes-256-gcm", key, iv);
const ct = Buffer.concat([cipher.update(readFileSync(src)), cipher.final(), cipher.getAuthTag()]);

writeFileSync(out, JSON.stringify({
  v: 1, iter: ITER,
  salt: salt.toString("base64"), iv: iv.toString("base64"), data: ct.toString("base64"),
}) + "\n");
console.log(`Wrote ${out} (${ct.length} bytes encrypted)`);
