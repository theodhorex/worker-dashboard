// Static guard for index.html: bun tools/check-html.ts
// 1. the inline <script> must parse   2. every $("#id") used by the script must exist as an id in the markup
//    (ids created at runtime are allowed only if listed in RUNTIME)   3. no duplicate ids   4. data-tab/main pairs line up
import { readFileSync } from "node:fs";
import { join } from "node:path";
const html = readFileSync(join(import.meta.dir, "..", "index.html"), "utf8");
const m = html.match(/<script>([\s\S]*)<\/script>/);
if (!m) { console.error("FAIL no <script>"); process.exit(1); }
let bad = 0;
const fail = (s: string) => { console.error("FAIL " + s); bad++; };
try { new Function(m[1]); } catch (e: any) { fail("script does not parse: " + e.message); }
const markup = html.slice(0, m.index);
const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
const seen = new Set<string>();
for (const i of ids) { if (seen.has(i)) fail("duplicate id #" + i); seen.add(i); }
const RUNTIME = new Set(["dx", "dd", "more", "cmore"]); // created inside template strings (also present in markup where noted)
for (const x of m[1].matchAll(/\$\("#([A-Za-z][\w-]*)"\)/g)) if (!seen.has(x[1]) && !RUNTIME.has(x[1]) && !m[1].includes(`id="${x[1]}"`)) fail(`script uses #${x[1]} but no element has that id`);
for (const t of ["pantau", "leaderboard", "kelola", "claude"]) {
  if (!markup.includes(`data-tab="${t}"`)) fail("missing nav button for " + t);
  if (!seen.has("v-" + t)) fail("missing <main id=v-" + t + ">");
}
console.log(bad ? `${bad} problem(s)` : `OK  ${ids.length} ids, script parses (${m[1].length} chars)`);
process.exit(bad ? 1 : 0);
