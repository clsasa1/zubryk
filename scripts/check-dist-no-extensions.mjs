#!/usr/bin/env node
/**
 * Fails the build if the third-party grok.com extensions script leaked into the
 * build output (client assets, server bundle, prerendered HTML). Skipped when
 * the deployer opted in with VITE_GROK_EXTENSIONS=1.
 *
 * A node-server build writes `.output`. A leftover `.vercel/output` from an
 * older Vercel artifact must not fail that build (the VPS stage copies the
 * live tree and does not delete untracked leftovers).
 */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

export const OUT_DIRS = [".vercel/output", "dist", ".output"];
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

function nitroPresetFromOutput(cwd) {
  const nitroPath = join(cwd, ".output", "nitro.json");
  if (!existsSync(nitroPath)) return "";
  try {
    const j = JSON.parse(readFileSync(nitroPath, "utf8"));
    return String(j.preset ?? j.nitroPreset ?? "");
  } catch {
    return "";
  }
}

function viteConfigLooksLikeNodeServer(cwd) {
  for (const name of ["vite.config.ts", "vite.config.mjs", "vite.config.js"]) {
    const p = join(cwd, name);
    if (!existsSync(p)) continue;
    const t = readFileSync(p, "utf8");
    if (/preset:\s*["']node-server["']/.test(t)) return true;
  }
  return false;
}

export function isNodeServerBuild(cwd = process.cwd(), env = process.env) {
  const fromEnv = String(env.NITRO_PRESET ?? "").trim();
  if (fromEnv === "node-server" || fromEnv === "node") return true;
  const fromNitro = nitroPresetFromOutput(cwd);
  if (fromNitro === "node-server" || fromNitro === "node") return true;
  return viteConfigLooksLikeNodeServer(cwd);
}

/** Directories that belong to the current build target. */
export function outputDirsToScan(cwd = process.cwd(), env = process.env) {
  const existing = OUT_DIRS.filter((d) => existsSync(join(cwd, d)));
  if (isNodeServerBuild(cwd, env) && existing.includes(".output")) {
    return existing.filter((d) => d !== ".vercel/output");
  }
  return existing;
}

export function collectLeaks(cwd = process.cwd(), env = process.env) {
  return outputDirsToScan(cwd, env).flatMap((d) => findLeaks(join(cwd, d)));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.env.VITE_GROK_EXTENSIONS?.trim() === "1") {
    console.log("[check:dist] VITE_GROK_EXTENSIONS=1, extensions script allowed — skipped");
    process.exit(0);
  }
  const dirs = outputDirsToScan();
  if (dirs.length === 0) {
    console.error("[check:dist] no build output found");
    process.exit(1);
  }
  const leaks = collectLeaks();
  if (leaks.length > 0) {
    console.error(
      "[check:dist] third-party extensions script found in build output:\n" + leaks.join("\n"),
    );
    process.exit(1);
  }
  console.log(`[check:dist] ok: no grok-app-builder reference in ${dirs.join(", ")}`);
}
