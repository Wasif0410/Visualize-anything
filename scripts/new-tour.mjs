#!/usr/bin/env node
/**
 * Sets up a new tour in one command, so the agent spends no turns on copying, configuring or
 * installing. Plain Node, no dependencies: run it straight from the skill folder.
 *
 *   node <skill>/scripts/new-tour.mjs <folder> --profile code|general --depth overview|technical --name "ShopFast"
 *
 * It copies the template into <folder>, sets the profile, depth and branding, deletes the samples
 * you won't use, runs `npm ci`, picks a free port for the preview, and prints what to write next.
 * Nothing is written outside <folder>. Option: --no-install.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { basename, dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATE = ["src", "content", "scripts", "test", "index.html", "package.json", "package-lock.json", "tsconfig.json", "vite.config.ts", ".env", ".env.code", ".env.overview", ".env.code-overview", ".gitignore", ".nvmrc"];

function fail(msg) { console.error(`new-tour: ${msg}`); process.exit(1); }
function arg(name, fallback) { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; }
const flag = (name) => process.argv.includes(`--${name}`);

const folder = process.argv[2];
if (!folder || folder.startsWith("--")) fail("usage: node new-tour.mjs <folder> --profile code|general --depth overview|technical --name \"Name\"");
const profile = arg("profile");
const depth = arg("depth");
const name = arg("name", basename(resolve(folder)).replace(/-tour$/, ""));
if (!["code", "general"].includes(profile)) fail("--profile must be code or general");
if (!["overview", "technical"].includes(depth)) fail("--depth must be overview or technical");
const dest = resolve(folder);
if (existsSync(dest) && readdirSync(dest).length) fail(`${dest} already exists and isn't empty; pick another folder`);

// 1. Copy the template (only the template: the skill's docs stay in the skill folder).
mkdirSync(dest, { recursive: true });
for (const item of TEMPLATE) {
  if (existsSync(join(SKILL, item))) cpSync(join(SKILL, item), join(dest, item), { recursive: true });
}

// 2. Profile and depth.
writeFileSync(join(dest, ".env"), `# Which kind of tour this is, and how deep it goes (see SKILL.md).\nVITE_PROFILE=${profile}\nVITE_DEPTH=${depth}\n`);

// 3. Keep only the sample for this profile and depth (the reference to copy until it's replaced).
const content = join(dest, "src", "content");
for (const p of ["code", "general"]) {
  if (p !== profile) { rmSync(join(content, p), { recursive: true, force: true }); continue; }
  for (const d of ["overview", "technical"]) if (d !== depth) rmSync(join(content, p, d), { recursive: true, force: true });
}

// 4. Branding.
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const cfg = join(dest, "src", "site.config.ts");
writeFileSync(cfg, readFileSync(cfg, "utf8")
  .replace(/name: ".*?",/, `name: "${esc(name)}",`)
  .replace(/accent: ".*?",/, `accent: "tour",`)
  .replace(/title: ".*?",/, `title: "${esc(name)} tour",`)
  .replace(/credit: ".*?",/, `credit: "visualize-anything",`)
  .replace(/creditMark: ".*?",/, `creditMark: "${esc(name.charAt(0).toUpperCase() || "V")}",`));
const html = join(dest, "index.html");
const htmlEsc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
writeFileSync(html, readFileSync(html, "utf8")
  .replace(/<title>.*?<\/title>/, `<title>${htmlEsc(name)} tour</title>`)
  .replace(/<meta name="description" content=".*?" \/>/, `<meta name="description" content="An interactive, step-by-step tour of ${htmlEsc(name)}." />`));

// 5. Install.
if (!flag("no-install")) {
  const r = spawnSync("npm ci --no-audit --no-fund --loglevel=error", { cwd: dest, stdio: "inherit", shell: true });
  if (r.status !== 0) fail("npm ci failed (see above)");
}

// 6. Preview port: the first free one from 4340, written into the tour's own dev scripts (nothing
//    is written outside the tour folder).
const free = (port) => new Promise((ok) => { const srv = createServer().once("error", () => ok(false)).once("listening", () => srv.close(() => ok(true))).listen(port, "127.0.0.1"); });
let port = 4340;
while (port < 4400 && !(await free(port))) port++;
const pkgFile = join(dest, "package.json");
const pkg = JSON.parse(readFileSync(pkgFile, "utf8"));
for (const k of Object.keys(pkg.scripts)) if (k.startsWith("dev")) pkg.scripts[k] = pkg.scripts[k].replace("--port 4340", `--port ${port}`);
writeFileSync(pkgFile, `${JSON.stringify(pkg, null, 2)}
`);

const rel = (p) => p.replace(dest, folder).replace(/\\/g, "/");
console.log(`
Tour ready: ${dest}  (profile ${profile}, depth ${depth})
Reference sample: ${rel(join(content, profile, depth))}
Next:
${profile === "code"
  ? `- Write src/code/model/data/app-model.json (schema: src/code/model/types.ts; replace the sample entirely).\n- Lessons: src/content/code/${depth}/{learn,errors,improve}/ with a chapters.ts each.`
  : `- Facts: content/FACTS.md (every lesson claim must be in it, with a source).\n- Lessons: src/content/general/${depth}/learn/ with chapters.ts.`}
- Check: npm run verify  (in ${folder})${profile === "code" ? `; quotes: TOUR_REPO_DIR=<repo> npm test` : ""}
- Preview: npm run dev (in ${folder}, in the background), then open http://127.0.0.1:${port}
`);
