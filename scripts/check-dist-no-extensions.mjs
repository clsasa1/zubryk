#!/usr/bin/env node
/**
 * Fails the build if the third-party grok.com extensions script leaked into the
 * build output (client assets, server bundle, prerendered HTML). Skipped when
 * the deployer opted in with VITE_GROK_EXTENSIONS=1.
 */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const OUT_DIRS = [".vercel/output", "dist", ".output"];
const NEEDLES = ["grok-app-builder", "grok.com/grok-app"];

export function findLeaks(dir, needles = NEEDLES) {
  const hits = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else if (/\.(m?js|html|json|css|txt|map)$/i.test(name)) {
        const text = readFileSync(p, "utf8");
        for (const n of needles) if (text.includes(n)) hits.push(`${p}: ${n}`);
      }
    }
  };
  if (existsSync(dir)) walk(dir);
  return hits;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.env.VITE_GROK_EXTENSIONS?.trim() === "1") {
    console.log("[check:dist] VITE_GROK_EXTENSIONS=1, extensions script allowed — skipped");
    process.exit(0);
  }
  const dirs = OUT_DIRS.filter(existsSync);
  if (dirs.length === 0) {
    console.error("[check:dist] no build output found");
    process.exit(1);
  }
  const leaks = dirs.flatMap((d) => findLeaks(d));
  if (leaks.length > 0) {
    console.error(
      "[check:dist] third-party extensions script found in build output:\n" + leaks.join("\n"),
    );
    process.exit(1);
  }
  console.log(`[check:dist] ok: no grok-app-builder reference in ${dirs.join(", ")}`);
}
