// Worker dashboard (Bun, zero dependencies). Run: ./run.sh [port]  ->  http://127.0.0.1:8765
// Sources: ~/.claude/worker-state/ledger.jsonl (live, written by worker.sh)
//          Obsidian archive Claude Sessions/Workers/<project>/*.md (history)
//          <workdir>/.agy/results/<task>.{raw.json,summary.json,chain.log} (token breakdown, fallbacks)
import { readdirSync, readFileSync, statSync, existsSync, writeFileSync, renameSync, mkdirSync, copyFileSync, unlinkSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { claudeStr, saveClaudeCache } from "./claude";
import { limits, refreshLimits } from "./limits";
import { wantsEn, translatePage, translateError } from "./lang";

const HOME = homedir();
const LEDGER = join(HOME, ".claude/worker-state/ledger.jsonl");
const ARCHIVE = process.env.WD_ARCHIVE ?? join(HOME, "Documents/dev/obsidian_vault/theo_vault/Claude Sessions/Workers"); // optional history source
const STALE_RUN_S = 3 * 3600; // a start without an end older than this is treated as dead
const PORT = Number(process.argv[2] ?? process.env.PORT ?? 8765);

type Usage = { in: number; out: number; think: number; cache: number };
type Run = {
  id: string; project: string; workdir: string; task: string; model: string; role: string; slot: string;
  status: string; tokens: number; files: number; usage: Usage | null; start: number; end: number; fb: number; src: "ledger" | "archive";
};

const day = (ts: number) => new Date(ts * 1000).toLocaleDateString("sv-SE");
const read = (p: string) => { try { return readFileSync(p, "utf8"); } catch { return ""; } };

// ---- token breakdown from a workspace's result files (agy raw.json = one object; opencode raw.json = event stream)
const usageCache = new Map<string, { m: number; u: Usage | null }>();
function breakdown(workdir: string, task: string): Usage | null {
  const base = join(workdir, ".agy/results", task);
  for (const f of [`${base}.raw.json`, `${base}.summary.json`]) {
    if (!existsSync(f)) continue;
    const m = statSync(f).mtimeMs, hit = usageCache.get(f);
    if (hit && hit.m === m) { if (hit.u) return hit.u; continue; }
    let u: Usage | null = null;
    const txt = read(f);
    try {
      const d = JSON.parse(txt), x = d.usage;
      if (x?.input_tokens != null) u = { in: x.input_tokens, out: x.output_tokens ?? 0, think: x.thinking_tokens ?? 0, cache: x.cache_read_tokens ?? 0 };
    } catch {
      let i = 0, o = 0, t = 0, c = 0;
      for (const ln of txt.split("\n")) {
        if (!ln.includes("step_finish")) continue;
        try { const k = JSON.parse(ln).part?.tokens; if (k) { i += k.input ?? 0; o += k.output ?? 0; t += k.reasoning ?? 0; c += k.cache?.read ?? 0; } } catch {}
      }
      if (i + o) u = { in: i, out: o, think: t, cache: c };
    }
    usageCache.set(f, { m, u });
    if (u) return u;
  }
  return null;
}

// failed/fallback steps recorded in <task>.chain.log
function fallbacks(workdir: string, task: string): number {
  return read(join(workdir, ".agy/results", `${task}.chain.log`)).split("\n").filter((l) => /failed|falling back|exhausted/i.test(l)).length;
}

// Number of files a worker reported under "## Files changed" in its report (its contribution to the codebase).
function countFiles(txt: string): number {
  const sec = txt.match(/## Files changed[^\n]*\n([\s\S]*?)(?=\n## |$)/)?.[1] ?? "";
  return sec.split("\n").filter((l) => /^\s*[-*]\s+\S/.test(l) && !/tidak ada|none|n\/a/i.test(l)).length;
}

function loadLedger(): { runs: Run[]; live: any[]; quotas: { model: string; ts: number }[] } {
  const open = new Map<string, any>(), runs: Run[] = [], quotas: { model: string; ts: number }[] = [];
  for (const ln of read(LEDGER).split("\n")) {
    let e: any; try { e = JSON.parse(ln); } catch { continue; }
    if (e.ev === "quota") quotas.push({ model: e.model, ts: e.ts });
    else if (e.ev === "start") open.set(e.run, e);
    else if (e.ev === "end") {
      const st = open.get(e.run); open.delete(e.run);
      const u = e.usage?.input_tokens != null ? { in: e.usage.input_tokens, out: e.usage.output_tokens ?? 0, think: e.usage.thinking_tokens ?? 0, cache: e.usage.cache_read_tokens ?? 0 } : null;
      runs.push({
        id: `l:${e.run}`, project: e.project, workdir: e.workdir || st?.workdir || "", task: e.task, model: e.model, role: e.role ?? "", slot: e.slot ?? "",
        status: e.status || "?", tokens: e.tokens ?? 0, usage: u, start: st?.ts ?? e.ts - (e.duration_s ?? 0), end: e.ts, fb: 0, files: 0, src: "ledger",
      });
    }
  }
  const now = Date.now() / 1000;
  const live = [...open.values()].filter((s) => now - s.ts < STALE_RUN_S).map((s) => ({ id: `l:${s.run}`, project: s.project, workdir: s.workdir ?? "", task: s.task, model: s.model, role: s.role ?? "", slot: s.slot ?? "", start: s.ts }));
  return { runs, live, quotas };
}

function frontmatter(txt: string): Record<string, string> {
  const m = txt.match(/^---\n([\s\S]*?)\n---/); const o: Record<string, string> = {};
  if (m) for (const l of m[1].split("\n")) { const i = l.indexOf(":"); if (i > 0) o[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  return o;
}

function loadArchive(skip: Set<string>): Run[] {
  const out: Run[] = [];
  let dirs: string[] = []; try { dirs = readdirSync(ARCHIVE); } catch {}
  for (const d of dirs) {
    let files: string[] = []; try { files = readdirSync(join(ARCHIVE, d)).filter((f) => f.endsWith(".md")); } catch { continue; }
    for (const f of files) {
      const p = join(ARCHIVE, d, f), full = read(p), fm = frontmatter(full.slice(0, 1500));
      const dur = Number(fm.duration_s), tok = Number(fm.worker_tokens);
      if (!fm.date || !Number.isFinite(dur) || !Number.isFinite(tok)) continue;
      const key = `${fm.project}|${fm.task}|${fm.model}|${fm.date}`;
      if (skip.has(key)) continue;
      const mt = statSync(p).mtimeMs / 1000;
      const end = day(mt) === fm.date ? mt : new Date(fm.date + "T12:00:00").getTime() / 1000 + dur / 2;
      const wd = fm.workdir ?? "";
      out.push({
        id: `a:${d}/${f}`, project: fm.project ?? d, workdir: wd, task: fm.task ?? f, model: fm.model ?? "?", role: "", slot: "",
        status: fm.status ?? "?", tokens: tok, files: fm.status === "SUCCESS" ? countFiles(full) : 0, usage: wd ? breakdown(wd, fm.task) : null, start: end - dur, end, fb: wd ? fallbacks(wd, fm.task) : 0, src: "archive",
      });
    }
  }
  return out;
}

// Heavy part (ledger + archive + token breakdown) is recomputed only when its source files change.
const mt = (p: string) => { try { const s = statSync(p); return `${s.mtimeMs}:${s.size}`; } catch { return "-"; } };
// The archive tree is only history: re-stat it at most every 20 s, or right after the ledger changed (a finished run writes both).
let lastLedgerMt = "", archStamp = "", archAt = 0;
function fingerprint() {
  const l = mt(LEDGER), now = Date.now();
  if (l !== lastLedgerMt || now - archAt > 20_000) {
    lastLedgerMt = l; archAt = now;
    let a = mt(ARCHIVE); try { for (const d of readdirSync(ARCHIVE)) a += mt(join(ARCHIVE, d)); } catch {}
    archStamp = a;
  }
  return `${l}|${archStamp}`;
}
// Parsing the ledger/archive/transcripts leaves a lot of short-lived garbage; give it back right away (at most every 5 s).
let gcAt = 0;
export const trim = () => { const n = Date.now(); if (n - gcAt > 5000) { gcAt = n; Bun.gc(true); } };
let baseVer = 0;
let cache: { fp: string; v: { runs: Run[]; live: any[]; quotas: { model: string; ts: number }[] } } | null = null;
function base() {
  const fp = fingerprint();
  if (cache && cache.fp === fp) return cache.v;
  const { runs, live, quotas } = loadLedger();
  for (const r of runs) { if (r.workdir) { r.usage ??= breakdown(r.workdir, r.task); r.fb = fallbacks(r.workdir, r.task); if (r.status === "SUCCESS") r.files = countFiles(read(join(r.workdir, ".agy/results", `${r.task}.report.md`))); } }
  const skip = new Set(runs.map((r) => `${r.project}|${r.task}|${r.model}|${day(r.end)}`));
  const all = [...runs, ...loadArchive(skip)].sort((a, b) => a.start - b.start);
  cache = { fp, v: { runs: all, live, quotas } };
  baseVer++;
  trim();
  return cache.v;
}

// Live progress of a running worker, read straight from its result files (opencode streams events into raw.json;
// agy writes raw.json only at the end, so tokens stay unknown there but "last activity" still works).
const liveCache = new Map<string, { at: number; size: number; tok: any }>();
function streamTokens(path: string) {
  const txt = read(path); if (txt.startsWith("{") && !txt.includes("\n{")) return null; // single JSON object = finished agy output
  let i = 0, o = 0, t = 0, c = 0, steps = 0;
  for (const ln of txt.split("\n")) {
    if (!ln.includes("step_finish")) continue;
    try { const k = JSON.parse(ln).part?.tokens; if (k) { i += k.input ?? 0; o += k.output ?? 0; t += k.reasoning ?? 0; c += k.cache?.read ?? 0; steps++; } } catch {}
  }
  return steps ? { in: i, out: o, think: t, cache: c, steps } : null;
}
// Antigravity (agy -p --output-format stream-json): every finished agent_response step carries its own usage
function agyStreamTokens(path: string) {
  let i = 0, o = 0, t = 0, c = 0, steps = 0;
  for (const ln of read(path).split("\n")) {
    if (!ln.includes('"DONE"') || !ln.includes('"usage"')) continue;
    try { const u = JSON.parse(ln).step_update?.usage; if (u) { i += u.input_tokens ?? 0; o += u.output_tokens ?? 0; t += u.thinking_tokens ?? 0; c += u.cache_read_tokens ?? 0; steps++; } } catch {}
  }
  return steps ? { in: i, out: o, think: t, cache: c, steps } : null;
}
function liveInfo(l: any) {
  const out = { ...l, act: l.start as number, tok: null as any, hasReport: false };
  if (!l.workdir) return out;
  const b = join(l.workdir, ".agy/results", l.task);
  for (const x of [".raw.json", ".stream.jsonl", ".err", ".report.md", ".models.log"]) {
    try {
      const t = statSync(b + x).mtimeMs / 1000;
      if (t < l.start - 1) continue; // leftover of an earlier link/run
      if (x === ".report.md") out.hasReport = true;
      if (t > out.act) out.act = t;
    } catch {}
  }
  try {
    const rp = `${b}.raw.json`, s = statSync(rp);
    if (s.mtimeMs / 1000 >= l.start - 1) {
      let c = liveCache.get(rp);
      if (!c || (c.size !== s.size && Date.now() - c.at > 2000)) { c = { at: Date.now(), size: s.size, tok: streamTokens(rp) }; liveCache.set(rp, c); }
      out.tok = c.tok;
    }
  } catch {}
  try {
    const sp = `${b}.stream.jsonl`, s = statSync(sp);
    if (s.mtimeMs / 1000 >= l.start - 1) {
      let c = liveCache.get(sp);
      if (!c || (c.size !== s.size && Date.now() - c.at > 2000)) { c = { at: Date.now(), size: s.size, tok: agyStreamTokens(sp) }; liveCache.set(sp, c); }
      if (c.tok) out.tok = c.tok;
    }
  } catch {}
  return out;
}
function data() {
  const b = base();
  return { runs: b.runs, quotas: b.quotas, live: b.live.map(liveInfo), now: Date.now() / 1000 };
}
const baseNow = () => ({ ...base(), now: Date.now() / 1000 }); // no per-worker file stats (liveInfo)

// detail for the drawer: chain log, report/archive note excerpt
function detail(id: string) {
  const b = base(), r = b.runs.find((x: Run) => x.id === id) ?? b.live.find((x: any) => x.id === id);
  if (!r) return null;
  const res = r.workdir ? join(r.workdir, ".agy/results") : "";
  let note = "";
  if (id.startsWith("a:")) note = read(join(ARCHIVE, id.slice(2)));
  else if (res) note = read(join(res, `${r.task}.report.md`));
  const pick = (h: string) => note.match(new RegExp(`## ${h}[^\\n]*\\n([\\s\\S]*?)(?=\\n## |$)`))?.[1]?.trim().slice(0, 1800) ?? "";
  return {
    chain: res ? read(join(res, `${r.task}.chain.log`)).trim() : "",
    models: res ? read(join(res, `${r.task}.models.log`)).trim() : "",
    done: pick("Done"), files: pick("Files changed"), verification: pick("Verification"), skills: pick("Skills dipakai"), problems: pick("Problems"),
  };
}

const csv = () => {
  const rows = base().runs as Run[];
  const h = "start,end,project,task,model,role,status,tokens,input,output,thinking,cache_read,duration_s,fallbacks,files_changed";
  return [h, ...rows.map((r) => [new Date(r.start * 1000).toISOString(), new Date(r.end * 1000).toISOString(), r.project, r.task, r.model, r.role, r.status, r.tokens, r.usage?.in ?? "", r.usage?.out ?? "", r.usage?.think ?? "", r.usage?.cache ?? "", Math.round(r.end - r.start), r.fb, r.files].join(","))].join("\n");
};

// ---------------------------------------------------------------- chain management (tab "Kelola")
// Config file shared with worker.sh (it reads roles[<role>] in order, skipping on:false and anything in "disabled").
const CHAIN = join(HOME, ".claude/worker-state/chain.json");
const HIST = join(HOME, ".claude/worker-state/chain.history");
const SONNET_STATE = join(HOME, ".claude/worker-state/sonnet-exhausted-until");
const ROLES = ["backend", "frontend", "design", "qa", "auditor"];
const LINK_RE = /^((oc|agy):[A-Za-z0-9._\-\/]{1,80}|omni)$/;
const [DS, GM, GL, NM] = ["oc:deepseek-v4.1-flash-free", "agy:gemini-3.8-flash-high", "oc:glm-5.3-flash-free", "oc:nemotron-3.5-super-vl-free"];
// Mirror of the hardcoded defaults in worker.sh (used by "Kembalikan default").
const DEFAULT_ROLES: Record<string, string[]> = { backend: [DS, GM, GL, NM], frontend: [GL, GM, DS, NM], design: [GM, GL, NM, DS], qa: [GL, NM, DS, GM], auditor: [DS, GL, GM, NM] };
const toRoles = (d: Record<string, string[]>) => Object.fromEntries(Object.entries(d).map(([r, ls]) => [r, ls.map((link) => ({ link, on: true }))]));

function readChain(): { cfg: any; rev: string } {
  const txt = read(CHAIN);
  try { const cfg = JSON.parse(txt); if (cfg?.roles) return { cfg, rev: String(Bun.hash(txt)) }; } catch {}
  return { cfg: { version: 1, roles: toRoles(DEFAULT_ROLES), disabled: [] }, rev: "none" };
}

function validateChain(b: any): string | null {
  if (!b || typeof b !== "object" || typeof b.roles !== "object") return "format salah";
  const off = Array.isArray(b.disabled) ? b.disabled : [];
  if (off.some((l: any) => typeof l !== "string" || !LINK_RE.test(l))) return "daftar model yang dimatikan tidak valid";
  for (const r of ROLES) {
    const list = b.roles[r];
    if (!Array.isArray(list)) return `peran ${r} tidak ada`;
    const seen = new Set<string>();
    for (const x of list) {
      if (typeof x?.link !== "string" || !LINK_RE.test(x.link)) return `model tidak valid di ${r}: ${String(x?.link).slice(0, 40)}`;
      if (seen.has(x.link)) return `model ganda di ${r}: ${x.link}`;
      seen.add(x.link);
    }
    if (!list.some((x: any) => x.on !== false && !off.includes(x.link))) return `peran ${r} harus punya minimal satu model aktif`;
  }
  return null;
}

function writeChain(b: any) {
  const clean = { version: 1, roles: Object.fromEntries(ROLES.map((r) => [r, b.roles[r].map((x: any) => ({ link: x.link, on: x.on !== false }))])), disabled: [...new Set<string>(b.disabled ?? [])] };
  mkdirSync(HIST, { recursive: true });
  if (existsSync(CHAIN)) {
    copyFileSync(CHAIN, join(HIST, `chain-${new Date().toISOString().replace(/[:.]/g, "-")}.json`));
    const old = readdirSync(HIST).filter((f) => f.startsWith("chain-")).sort();
    for (const f of old.slice(0, Math.max(0, old.length - 20))) try { unlinkSync(join(HIST, f)); } catch {}
  }
  const tmp = `${CHAIN}.tmp`;
  writeFileSync(tmp, JSON.stringify(clean, null, 1));
  renameSync(tmp, CHAIN); // atomic: worker.sh never sees a half-written file
}

// Model catalog straight from the CLIs ("agy models", "opencode models"); cached 10 minutes.
type Catalog = { at: number; agy: { id: string; label: string }[]; oc: string[]; err: string[] };
let catalog: Catalog | null = null, catalogBusy: Promise<void> | null = null;
async function sh(cmd: string[], ms = 25_000): Promise<string> {
  const p = Bun.spawn(cmd, { stdout: "pipe", stderr: "ignore", stdin: "ignore" });
  const t = setTimeout(() => p.kill(), ms);
  try { return await new Response(p.stdout).text(); } finally { clearTimeout(t); }
}
function refreshCatalog(force = false): Promise<void> {
  if (!force && catalog && Date.now() - catalog.at < 1_800_000) return Promise.resolve();
  return (catalogBusy ??= (async () => {
    const err: string[] = []; let agy: Catalog["agy"] = [], oc: string[] = [];
    try { agy = (await sh([`${HOME}/.local/bin/agy`, "models"])).split("\n").filter((l) => l.includes("\t")).map((l) => { const [id, label] = l.split("\t"); return { id: id.trim(), label: (label ?? "").trim() }; }); } catch {}
    try { oc = (await sh([`${HOME}/.bun/bin/opencode`, "models"])).split("\n").map((l) => l.trim()).filter((l) => l.startsWith("opencode/")).map((l) => l.slice(9)); } catch {}
    if (!agy.length) err.push("agy"); if (!oc.length) err.push("opencode");
    catalog = { at: Date.now(), agy: agy.length ? agy : catalog?.agy ?? [], oc: oc.length ? oc : catalog?.oc ?? [], err };
  })().finally(() => { catalogBusy = null; }));
}

// Provider-level limit state. opencode shows no quota, so "limited" is inferred: its free models share one pool, and the
// last quota event of ANY opencode model is newer than the last opencode success (and under 12 h old). Antigravity limits
// come from the real /usage buckets (a group is limited when one of its buckets is at 0).
const isAgyModel = (id: string) => /^(gemini|claude|gpt-oss)/.test(id);
const agyGroup = (id: string) => (/^gemini-4-argon/.test(id) ? "Gemini 4 Argon" : /^gemini/.test(id) ? "Gemini Models" : "Claude and GPT models");
function ocLimit(): { limited: boolean; since: number | null; lastOk: number | null; tokToday: number; tok7: number; tokens: number } {
  const v = base(), now = Date.now() / 1000;
  const mine = (v.runs as Run[]).filter((r) => !isAgyModel(r.model)), tot = (f: (r: Run) => boolean) => mine.filter(f).reduce((a, r) => a + r.tokens, 0);
  const qAt = Math.max(0, ...(v.quotas as any[]).filter((q) => !isAgyModel(q.model)).map((q) => q.ts));
  const ok = Math.max(0, ...(v.runs as Run[]).filter((r) => r.status === "SUCCESS" && !isAgyModel(r.model)).map((r) => r.end));
  return { limited: qAt > ok && now - qAt < 12 * 3600, since: qAt || null, lastOk: ok || null, tokToday: tot((r) => day(r.end) === day(now)), tok7: tot((r) => r.end >= now - 7 * 86400), tokens: tot(() => true) };
}
function agyExhausted(id: string): number | null {
  const now = Date.now();
  const hit = (limits().agy?.buckets ?? []).filter((b) => b.group === agyGroup(id) && b.left < 0.01 && (!b.reset || Date.parse(b.reset) > now));
  return hit.length ? Math.max(...hit.map((b) => (b.reset ? Date.parse(b.reset) / 1000 : 0))) : null;
}
const limitsStr = () => JSON.stringify({ ...limits(), oc: ocLimit() });

function chainView() {
  const { cfg, rev } = readChain(), v = baseNow(), now = v.now as number;
  const cat = catalog, rs = v.runs as Run[];
  const kindOf = (id: string): "oc" | "agy" => (cat?.oc.includes(id) ? "oc" : cat?.agy.some((m) => m.id === id) ? "agy" : /-free$/.test(id) ? "oc" : "agy");
  const links = new Set<string>(Object.values<any[]>(cfg.roles).flat().map((x) => x.link));
  for (const m of cat?.agy ?? []) links.add(`agy:${m.id}`);
  for (const m of cat?.oc ?? []) links.add(`oc:${m}`);
  for (const r of rs) links.add(`${kindOf(r.model)}:${r.model}`);
  const sonnetUntil = Number(read(SONNET_STATE).trim()) || 0, day7 = now - 7 * 86400, today = day(now), oc = ocLimit();
  const models: Record<string, any> = {};
  const byModel = new Map<string, Run[]>(), liveBy = new Map<string, number>(), quotaBy = new Map<string, number>();
  for (const r of rs) { const a = byModel.get(r.model); if (a) a.push(r); else byModel.set(r.model, [r]); }
  for (const l of v.live as any[]) liveBy.set(l.model, (liveBy.get(l.model) ?? 0) + 1);
  for (const q of v.quotas as any[]) quotaBy.set(q.model, Math.max(quotaBy.get(q.model) ?? 0, q.ts));
  for (const link of links) {
    const [kind, ...rest] = link.split(":"), id = rest.join(":") || link;
    const mine = byModel.get(id) ?? [];
    const ok = mine.filter((r) => r.status === "SUCCESS");
    const qAt = quotaBy.get(id) ?? 0;
    const agyReset = isAgyModel(id) ? agyExhausted(id) : null;
    const until = id === "claude-sonnet-5-5-high" && sonnetUntil > now ? sonnetUntil : agyReset ?? 0;
    const lastOk = Math.max(0, ...ok.map((r) => r.end));
    const inCat = kind === "oc" ? cat?.oc.includes(id) : kind === "agy" ? cat?.agy.some((m) => m.id === id) : true;
    const known = kind === "oc" ? !!cat?.oc.length : kind === "agy" ? !!cat?.agy.length : false;
    const used = Object.entries<any[]>(cfg.roles).filter(([, l]) => l.some((x) => x.link === link)).map(([r]) => r);
    const ocHit = !isAgyModel(id) && oc.limited;
    const agyReal = isAgyModel(id) && !!limits().agy?.buckets.length; // real /usage numbers beat the ledger guess
    const quota = until > 0 || ocHit || (!agyReal && qAt > lastOk && now - qAt < 12 * 3600);
    models[link] = {
      link, kind, id, label: cat?.agy.find((m) => m.id === id)?.label ?? "", inCatalog: inCat ?? false,
      state: known && !inCat ? "missing" : quota ? "quota" : lastOk && now - lastOk < 7 * 86400 ? "ok" : "ready",
      busy: liveBy.get(id) ?? 0, quotaAt: (ocHit ? oc.since : qAt) || null, until: until || null, lastOk: lastOk || null,
      runs: mine.length, okRuns: ok.length, tokens: mine.reduce((a, r) => a + r.tokens, 0), work: mine.reduce((a, r) => a + (r.end - r.start), 0),
      tok7: mine.filter((r) => r.end >= day7).reduce((a, r) => a + r.tokens, 0), tokToday: mine.filter((r) => day(r.end) === today).reduce((a, r) => a + r.tokens, 0),
      last: Math.max(0, ...mine.map((r) => r.end)) || null, roles: used,
    };
  }
  return { rev, cfg, defaults: { version: 1, roles: toRoles(DEFAULT_ROLES), disabled: [] }, roleNames: ROLES, catalog: cat ? { at: cat.at, err: cat.err, agy: cat.agy.length, oc: cat.oc.length } : null, models, now };
}

// Mutating routes: only from this page (same host, custom header, JSON), never from other sites in the browser.
function guard(req: Request, host: string): string | null {
  const h = req.headers.get("host") ?? "";
  if (h !== `127.0.0.1:${PORT}` && h !== `localhost:${PORT}`) return "host tidak diizinkan";
  if (req.method === "GET") return null;
  const o = req.headers.get("origin");
  if (o && o !== `http://${h}`) return "origin tidak diizinkan";
  if (req.headers.get("x-wd") !== "1") return "header x-wd wajib";
  if (!(req.headers.get("content-type") ?? "").startsWith("application/json")) return "harus JSON";
  return null;
}

// Idle shutdown: no page request for IDLE_MIN minutes AND no worker running -> exit 0.
// The systemd path unit (worker-dashboard.path) starts us again when worker.sh writes to the ledger.
const IDLE_MS = Number(process.env.IDLE_MIN ?? 10) * 60_000;
let lastActive = Date.now();

// Realtime: Server-Sent Events, driven by ONE adaptive timer instead of fixed intervals:
//   client attached + worker running -> 1 s,  client attached only -> 2 s,  nobody watching -> idle check only (<= 30 s).
// Each tick is cheap: base() is cached until the ledger / archive stamp changes, and every payload is rebuilt only when
// the inputs it depends on changed (version counters + file stamps), never "just in case".
// A page with an open stream counts as "open" for the idle shutdown; the page closes its stream when the tab is hidden.
type Ctl = ReadableStreamDefaultController<Uint8Array>;
const clients = new Set<Ctl>(), enc = new TextEncoder();
const sse = (ev: string, d: string) => enc.encode(`event: ${ev}\ndata: ${d}\n\n`);
const runsStr = () => { const { runs, quotas } = base(); return JSON.stringify({ runs, quotas }); }; // changes only when runs finish
const liveStr = () => JSON.stringify(data().live); // small; changes as live workers progress
const chainStr = () => { const { now, ...c } = chainView() as any; return JSON.stringify(c); };
const chainKey = () => `${baseVer}|${mt(CHAIN)}|${catalog?.at ?? 0}|${limits().at}|${mt(SONNET_STATE)}|${Math.floor(Date.now() / 600_000)}`;
let lastRuns = "", lastLive = "[]", lastChain = "", lastClaude = "", lastLimits = "", seenVer = -1, seenChainKey = "", seenLimKey = "", seenQuotas = -1, pingAt = 0;
function push(b: Uint8Array) { for (const c of clients) { try { c.enqueue(b); } catch { clients.delete(c); } } }
// With nobody watching, all we need to know is "is a worker running?": parse only the small ledger, and only when it changed.
let liveStamp = "", liveN = 0;
function lightLive(): number {
  const l = mt(LEDGER);
  if (l !== liveStamp) { liveStamp = l; liveN = loadLedger().live.length; }
  return liveN;
}
function tick() {
  if (!clients.size) {
    if (lightLive() > 0) lastActive = Date.now();
    if (Date.now() - lastActive >= IDLE_MS) { console.log("idle, shutting down"); saveClaudeCache(true); process.exit(0); }
    return;
  }
  const b = base(); // cached; re-parses the ledger / archive only when their stamps changed
  lastActive = Date.now();
  if (baseVer !== seenVer) {
    seenVer = baseVer;
    const r = runsStr(); if (r !== lastRuns) { lastRuns = r; push(sse("runs", r)); }
    if (b.quotas.length > seenQuotas && seenQuotas >= 0) void refreshLimits(true); // a worker just hit a quota: look at the real numbers
    seenQuotas = b.quotas.length;
  }
  if (b.live.length || lastLive !== "[]") { const l = liveStr(); if (l !== lastLive) { lastLive = l; push(sse("live", l)); } }
  const ck = chainKey(); if (ck !== seenChainKey) { seenChainKey = ck; const c = chainStr(); if (c !== lastChain) { lastChain = c; push(sse("chain", c)); } }
  const k = claudeStr(); if (k !== lastClaude) { lastClaude = k; push(sse("claude", k)); trim(); }
  const lk = `${baseVer}|${limits().at}`; if (lk !== seenLimKey) { seenLimKey = lk; const q = limitsStr(); if (q !== lastLimits) { lastLimits = q; push(sse("limits", q)); } }
  if (Date.now() - pingAt > 10_000) { pingAt = Date.now(); push(enc.encode(": ping\n\n")); }
}
let timer: ReturnType<typeof setTimeout> | undefined;
function schedule() {
  clearTimeout(timer);
  const d = clients.size ? (base().live.length ? 1000 : 2000) : Math.min(30_000, Math.max(1000, IDLE_MS / 4));
  timer = setTimeout(() => { try { tick(); } catch (e) { console.error(e); } schedule(); }, d);
}
schedule();
function stream(): Response {
  let ctl: Ctl;
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      ctl = c; clients.add(c);
      void refreshCatalog(); void refreshLimits(); // both are cached/throttled; they only run when stale
      const b = base(); seenVer = baseVer; seenQuotas = b.quotas.length;
      lastRuns = runsStr(); lastLive = liveStr(); seenChainKey = chainKey(); lastChain = chainStr(); lastClaude = claudeStr(); seenLimKey = `${baseVer}|${limits().at}`; lastLimits = limitsStr();
      c.enqueue(enc.encode("retry: 2000\n\n")); c.enqueue(sse("runs", lastRuns)); c.enqueue(sse("live", lastLive)); c.enqueue(sse("chain", lastChain)); c.enqueue(sse("claude", lastClaude)); c.enqueue(sse("limits", lastLimits));
      schedule();
    },
    cancel() { clients.delete(ctl); schedule(); },
  });
  return new Response(body, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" } });
}

const json = (v: unknown) => new Response(JSON.stringify(v), { headers: { "content-type": "application/json" } });
Bun.serve({
  hostname: "127.0.0.1", port: PORT, idleTimeout: 0,
  async fetch(req) {
    const u = new URL(req.url);
    lastActive = Date.now();
    const en = wantsEn(req), T = (m: string) => (en ? translateError(m) : m);
    const bad = guard(req, u.host);
    if (bad) return new Response(JSON.stringify({ error: T(bad) }), { status: 403, headers: { "content-type": "application/json" } });
    if (u.pathname === "/api/stream" && req.method === "GET") return stream();
    if (u.pathname === "/api/chain" && req.method === "GET") { await refreshCatalog(); return json(chainView()); }
    if (u.pathname === "/api/chain" && req.method === "PUT") {
      let b: any; try { b = await req.json(); } catch { return json({ error: T("JSON rusak") }); }
      const err = validateChain(b); if (err) return new Response(JSON.stringify({ error: T(err) }), { status: 400, headers: { "content-type": "application/json" } });
      if (b.rev !== undefined && b.rev !== readChain().rev) return new Response(JSON.stringify({ error: T("Konfigurasi berubah di tempat lain. Muat ulang dulu.") }), { status: 409, headers: { "content-type": "application/json" } });
      writeChain(b); cache = null;
      return json(chainView());
    }
    if (u.pathname === "/api/chain/catalog" && req.method === "POST") { await refreshCatalog(true); return json(chainView()); }
    if (u.pathname === "/api/limits") { if (u.searchParams.get("refresh")) await refreshLimits(true); return new Response(limitsStr(), { headers: { "content-type": "application/json" } }); }
    if (u.pathname === "/api/claude") return new Response(claudeStr(), { headers: { "content-type": "application/json" } });
    if (u.pathname === "/api/data") return json(data());
    if (u.pathname === "/api/run") return json(detail(u.searchParams.get("id") ?? ""));
    if (u.pathname === "/api/export.csv") return new Response(csv(), { headers: { "content-type": "text/csv", "content-disposition": "attachment; filename=workers.csv" } });
    if (u.pathname === "/" || u.pathname === "/index.html") return new Response(en ? translatePage(await Bun.file(join(import.meta.dir, "index.html")).text()) : Bun.file(join(import.meta.dir, "index.html")), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    return new Response("not found", { status: 404 });
  },
});
console.log(`Worker dashboard: http://127.0.0.1:${PORT}`);
