import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  collectLeaks,
  findLeaks,
  isNodeServerBuild,
  outputDirsToScan,
} from "./check-dist-no-extensions.mjs";

const LEAK = '<script src="https://grok.com/grok-app-builder/extensions.js"></script>';

function tmpRoot() {
  return mkdtempSync(join(tmpdir(), "dist-scan-"));
}

test("finds the extensions script reference in build output", () => {
  const dir = mkdtempSync(join(tmpdir(), "dist-leak-"));
  mkdirSync(join(dir, "assets"));
  writeFileSync(
    join(dir, "index.html"),
    '<script src="https://grok.com/grok-app-builder/extensions.js"></script>',
  );
  writeFileSync(join(dir, "assets", "a.js"), "console.log(1)");
  const hits = findLeaks(dir);
  assert.ok(hits.length >= 1);
  assert.ok(hits.every((hit) => /index\.html/.test(hit)));
});

test("clean output has no leaks", () => {
  const dir = mkdtempSync(join(tmpdir(), "dist-clean-"));
  writeFileSync(join(dir, "index.html"), "<html></html>");
  assert.deepEqual(findLeaks(dir), []);
});

test("vercel-only build still scans .vercel/output", () => {
  const cwd = tmpRoot();
  mkdirSync(join(cwd, ".vercel", "output"), { recursive: true });
  writeFileSync(join(cwd, ".vercel", "output", "index.html"), LEAK);
  assert.equal(isNodeServerBuild(cwd, {}), false);
  assert.deepEqual(outputDirsToScan(cwd, {}), [".vercel/output"]);
  const hits = collectLeaks(cwd, {});
  assert.ok(hits.some((h) => h.includes("grok-app-builder")));
});

test("node-server build ignores a stale leaked .vercel/output", () => {
  const cwd = tmpRoot();
  mkdirSync(join(cwd, ".vercel", "output", "functions"), { recursive: true });
  writeFileSync(join(cwd, ".vercel", "output", "functions", "index.mjs"), LEAK);
  mkdirSync(join(cwd, ".output"), { recursive: true });
  writeFileSync(
    join(cwd, ".output", "nitro.json"),
    JSON.stringify({ preset: "node-server" }),
  );
  writeFileSync(join(cwd, ".output", "index.html"), "<html></html>");
  assert.equal(isNodeServerBuild(cwd, {}), true);
  assert.deepEqual(outputDirsToScan(cwd, {}), [".output"]);
  assert.deepEqual(collectLeaks(cwd, {}), []);
});

test("node-server build still fails if the leak is in .output", () => {
  const cwd = tmpRoot();
  mkdirSync(join(cwd, ".vercel", "output"), { recursive: true });
  writeFileSync(join(cwd, ".vercel", "output", "index.html"), LEAK);
  mkdirSync(join(cwd, ".output"), { recursive: true });
  writeFileSync(
    join(cwd, ".output", "nitro.json"),
    JSON.stringify({ preset: "node-server" }),
  );
  writeFileSync(join(cwd, ".output", "server.mjs"), LEAK);
  const hits = collectLeaks(cwd, {});
  assert.ok(hits.some((h) => h.includes(`${join(cwd, ".output", "server.mjs")}`)));
  assert.ok(!hits.some((h) => h.includes(".vercel")));
});

test("NITRO_PRESET=node-server with .output skips stale .vercel/output", () => {
  const cwd = tmpRoot();
  mkdirSync(join(cwd, ".vercel", "output"), { recursive: true });
  writeFileSync(join(cwd, ".vercel", "output", "index.html"), LEAK);
  mkdirSync(join(cwd, ".output"), { recursive: true });
  writeFileSync(join(cwd, ".output", "ok.js"), "export {}");
  const env = { NITRO_PRESET: "node-server" };
  assert.deepEqual(outputDirsToScan(cwd, env), [".output"]);
  assert.deepEqual(collectLeaks(cwd, env), []);
});

test("vite.config preset node-server is enough to skip stale .vercel/output when .output exists", () => {
  const cwd = tmpRoot();
  mkdirSync(join(cwd, ".vercel", "output"), { recursive: true });
  writeFileSync(join(cwd, ".vercel", "output", "index.html"), LEAK);
  mkdirSync(join(cwd, ".output"), { recursive: true });
  writeFileSync(join(cwd, ".output", "ok.js"), "export {}");
  writeFileSync(
    join(cwd, "vite.config.ts"),
    'export default { nitro: { preset: "node-server" } };\n',
  );
  assert.equal(isNodeServerBuild(cwd, {}), true);
  assert.deepEqual(outputDirsToScan(cwd, {}), [".output"]);
  assert.deepEqual(collectLeaks(cwd, {}), []);
});
