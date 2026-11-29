import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { findLeaks } from "./check-dist-no-extensions.mjs";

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
