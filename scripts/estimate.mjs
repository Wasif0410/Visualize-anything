#!/usr/bin/env node
/**
 * Rough time and cost of a tour, before anything runs, so the user can pick a plan.
 * Plain Node, no dependencies, nothing written: run it straight from the skill folder.
 *
 *   node <skill>/scripts/estimate.mjs <repo folder> --depth technical|overview
 *   node <skill>/scripts/estimate.mjs --general --depth technical|overview
 *
 * It counts the repo's source lines (git-tracked files when it's a git repo, skipping
 * dependencies, builds and lockfiles), scales the measured runs below by size, and prints one
 * line per plan. The numbers are estimates: say so when you show them.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

/**
 * Measured runs (API prices, technical depth, ShopFast: a small Next.js app of about BASE_LINES (100)
 * source lines). Each plan picks the planner's and the lesson writers' models; the main agent is
 * the session's model (Sonnet when the user types /visualize-anything).
 * "measured" plans come from real runs; the others are estimates from the parts' costs.
 */
const BASE_LINES = 100;
export const PLANS = [
  { id: "balanced", label: "Balanced (recommended)", planner: "opus", writers: "sonnet", cost: 6, minutes: 15, measured: true,
    note: "the most accurate lessons in our tests" },
  { id: "budget", label: "Budget", planner: "opus", writers: "haiku", cost: 3.8, minutes: 19, measured: true,
    note: "the same findings; the lessons had about twice as many factual slips" },
  { id: "no-opus", label: "No Opus", planner: "sonnet", writers: "sonnet", cost: 5, minutes: 15, measured: false,
    note: "for plans or keys without Opus; the findings may be less sharp" },
];

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", "out", ".next", ".nuxt", ".svelte-kit", "coverage", "vendor", "venv", ".venv", "env", "__pycache__", "target", ".turbo", ".cache", ".idea", ".vscode"]);
const CODE = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".vue", ".svelte", ".astro", ".py", ".rb", ".go", ".rs", ".java", ".kt", ".kts", ".scala", ".cs", ".php", ".swift", ".m", ".c", ".h", ".cc", ".cpp", ".hpp", ".ex", ".exs", ".erl", ".clj", ".dart", ".lua", ".sh", ".sql", ".prisma", ".graphql", ".tf", ".yml", ".yaml", ".toml"]);
const SKIP_FILE = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|Cargo\.lock|go\.sum|composer\.lock|Gemfile\.lock)$|\.min\.(js|css)$/;

function files(repo) {
  const git = spawnSync("git", ["ls-files"], { cwd: repo, encoding: "utf8" });
  if (git.status === 0 && git.stdout.trim()) return git.stdout.split("\n").filter(Boolean).filter((f) => !f.split("/").some((p) => SKIP_DIRS.has(p)));
  const out = [];
  (function walk(dir, rel) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !e.name.startsWith(".")) walk(join(dir, e.name), rel ? `${rel}/${e.name}` : e.name); }
      else out.push(rel ? `${rel}/${e.name}` : e.name);
    }
  })(repo, "");
  return out;
}

export function countLines(repo) {
  let lines = 0, count = 0;
  for (const f of files(repo)) {
    if (!CODE.has(extname(f).toLowerCase()) || SKIP_FILE.test(f)) continue;
    const p = join(repo, f);
    if (!existsSync(p) || statSync(p).size > 1_000_000) continue;
    lines += readFileSync(p, "utf8").split("\n").length;
    count++;
  }
  return { lines, files: count };
}

/**
 * Size factor: the plan and the evidence grow with the code, the lessons much less (a tour stays
 * around 15 lessons), so cost grows slowly. Calibrated on two measured balanced runs:
 *   ShopFast,       ~100 lines: $6.07, 14 min (1×)
 *   wasif-portfolio, 3,009 lines: $8.92, 27 min (cost 1.5×, time 1.8×)
 * Time grows faster than cost: bigger repos mean more fixing turns, which are slow but cheap
 * (cached context). Cost: 1 + log2(lines/100)/10; time: 1 + log2(lines/100)/6; both capped.
 * Overview tours have fewer, shorter lessons: about 0.6× (not measured yet).
 */
export function factor(lines, depth, kind = "cost") {
  const slope = kind === "time" ? 6 : 10;
  const size = lines ? Math.min(3, Math.max(1, 1 + Math.log2(lines / BASE_LINES) / slope)) : 1;
  return size * (depth === "overview" ? 0.6 : 1);
}

const fmt = (x) => (x < 10 ? `$${x.toFixed(0)}` : `$${Math.round(x / 5) * 5}`);
const range = (x) => `${fmt(x * 0.8)}–${fmt(x * 1.3)}`;

if (/estimate\.mjs$/.test(process.argv[1] ?? "")) {
  const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
  const depth = arg("depth", "technical");
  const general = process.argv.includes("--general");
  const repo = general ? null : resolve(process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : ".");
  const size = repo ? countLines(repo) : null;
  const f = factor(size?.lines ?? 0, depth), ft = factor(size?.lines ?? 0, depth, "time");
  console.log(size ? `size: ${size.lines.toLocaleString("en-US")} source lines in ${size.files} files (measured runs: about 100 and 3,000)` : "size: a general topic (no repo)");
  for (const p of PLANS) {
    const lo = Math.round(p.minutes * ft * 0.8), hi = Math.round(p.minutes * ft * 1.3);
    console.log(`${p.id}: ${p.label} · planner ${p.planner}, writers ${p.writers} · about ${range(p.cost * f)} at API prices, ${lo}–${hi} min · ${p.note}${p.measured ? "" : " (not measured yet)"}`);
  }
  console.log("These are estimates from two measured runs (about 100 and 3,000 source lines). On a Claude subscription a run counts toward your usage limits instead; the dollar figures show how big it is. Repos much bigger than 3,000 lines have not been measured yet.");
}
