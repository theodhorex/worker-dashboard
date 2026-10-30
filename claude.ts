// Token usage of Claude Code itself (the PM session and its subagents), read from the transcripts Claude Code keeps in
// ~/.claude/projects/**.jsonl. Only numbers are kept: tokens, model, timestamp, project folder name and the session title.
// Message text is never stored or sent. Files are read incrementally (only the bytes appended since the last scan).
import { readdirSync, statSync, openSync, readSync, closeSync, readFileSync, writeFileSync, renameSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";

const ROOT = process.env.WD_CLAUDE ?? join(homedir(), ".claude/projects");
type Msg = { t: number; s: string; p: string; m: string; i: number; cc: number; cr: number; o: number; th: number; sub: boolean };
const msgs = new Map<string, Msg>(); // by message id: streamed copies of one reply share an id, the last one is complete
const offs = new Map<string, number>();
const titles = new Map<string, string>(), projOf = new Map<string, string>();
const A = Buffer.from('"type":"assistant"'), U = Buffer.from('"usage"'), TT = Buffer.from('"type":"ai-title"');
let scanned = 0, version = 0, readBytes = 0;


// Parsed state is persisted (a few hundred KB) so a restart does not re-parse hundreds of MB of transcripts: only the bytes
// appended since the last save are read. Deleted transcripts therefore keep their numbers (history is not lost).
const CACHE = process.env.WD_CLAUDE_CACHE ?? join(homedir(), ".claude/worker-state/claude-cache.json");
let loaded = false, savedVersion = 0, savedAt = 0;
function loadCache() {
  loaded = true;
  try {
    const c = JSON.parse(readFileSync(CACHE, "utf8"));
    if (c.v !== 1) return;
    for (const [path, off] of Object.entries<number>(c.offs)) offs.set(path, off);
    for (const [id, t, s, p, m, i, cc, cr, o, th, sub] of c.msgs) msgs.set(id, { t, s, p, m, i, cc, cr, o, th, sub: !!sub });
    for (const [k, v] of Object.entries<string>(c.titles)) titles.set(k, v);
    for (const [k, v] of Object.entries<string>(c.projOf)) projOf.set(k, v);
    version++;
  } catch {}
}
export function saveClaudeCache(force = false) {
  if (version === savedVersion || (!force && Date.now() - savedAt < 30_000)) return;
  savedVersion = version; savedAt = Date.now();
  try {
    mkdirSync(dirname(CACHE), { recursive: true });
    const tmp = `${CACHE}.tmp`;
    writeFileSync(tmp, JSON.stringify({ v: 1, offs: Object.fromEntries(offs), msgs: [...msgs].map(([id, x]) => [id, x.t, x.s, x.p, x.m, x.i, x.cc, x.cr, x.o, x.th, x.sub ? 1 : 0]), titles: Object.fromEntries(titles), projOf: Object.fromEntries(projOf) }));
    renameSync(tmp, CACHE);
  } catch {}
}

function listFiles(): { path: string; sub: boolean }[] {
  const out: { path: string; sub: boolean }[] = [];
  let dirs: string[] = []; try { dirs = readdirSync(ROOT); } catch { return out; }
  for (const d of dirs) {
    let ents: import("node:fs").Dirent[] = []; try { ents = readdirSync(join(ROOT, d), { withFileTypes: true }); } catch { continue; }
    for (const e of ents) {
      if (e.isFile() && e.name.endsWith(".jsonl")) out.push({ path: join(ROOT, d, e.name), sub: false });
      else if (e.isDirectory()) {
        const sp = join(ROOT, d, e.name, "subagents");
        try { for (const f of readdirSync(sp)) if (f.endsWith(".jsonl")) out.push({ path: join(sp, f), sub: true }); } catch {}
      }
    }
  }
  return out;
}

function handle(raw: Buffer, path: string, sub: boolean) {
  // Lines are tested as raw bytes first: transcripts are mostly huge request blobs we never need to decode.
  if (raw.includes(A) && raw.includes(U)) {
    try {
      const d = JSON.parse(raw.toString("utf8")), m = d.message, u = m?.usage;
      if (!u || !m.id || m.model === "<synthetic>") return;
      const t = Date.parse(d.timestamp) / 1000; if (!t) return;
      const sess = d.sessionId ?? basename(path, ".jsonl"), proj = d.cwd ? basename(d.cwd) || "/" : "?";
      const msg: Msg = { t, s: sess, p: proj, m: m.model, i: u.input_tokens ?? 0, cc: u.cache_creation_input_tokens ?? 0, cr: u.cache_read_input_tokens ?? 0, o: u.output_tokens ?? 0, th: u.output_tokens_details?.thinking_tokens ?? 0, sub };
      const old = msgs.get(m.id);
      if (!old || msg.o >= old.o) { msgs.set(m.id, msg); version++; }
      if (!sub) projOf.set(sess, proj);
    } catch {}
  } else if (raw.includes(TT)) {
    try { const d = JSON.parse(raw.toString("utf8")); if (d.sessionId && d.aiTitle) { titles.set(d.sessionId, d.aiTitle); version++; } } catch {}
  }
}

// Reads only the bytes appended since the last scan, in 1 MiB chunks, so a 30 MB transcript never becomes a 30 MB buffer.
// A line longer than MAX_LINE (a giant tool result) is skipped instead of buffered.
const CHUNK = 1 << 20, MAX_LINE = 8 << 20, chunk = Buffer.allocUnsafe(CHUNK);
function ingest(path: string, sub: boolean, size: number) {
  let off = offs.get(path) ?? 0;
  if (size < off) off = 0;           // file was rewritten: read it again
  if (size === off) return;
  readBytes += size - off;
  const fd = openSync(path, "r");
  let carry: Buffer[] = [], carryLen = 0, skipping = false, pos = off, consumed = off;
  try {
    while (pos < size) {
      const n = readSync(fd, chunk, 0, Math.min(CHUNK, size - pos), pos); if (n <= 0) break;
      let from = 0;
      for (;;) {
        const nl = chunk.indexOf(10, from);
        if (nl < 0 || nl >= n) {
          if (!skipping) { carry.push(Buffer.from(chunk.subarray(from, n))); carryLen += n - from; if (carryLen > MAX_LINE) { skipping = true; carry = []; carryLen = 0; } }
          break;
        }
        if (!skipping) {
          carry.push(chunk.subarray(from, nl));
          handle(carry.length === 1 ? carry[0] : Buffer.concat(carry), path, sub);
        }
        carry = []; carryLen = 0; skipping = false; from = nl + 1;
        consumed = pos + nl + 1;      // everything up to here is a whole line; a half-written last line is read next time
      }
      pos += n;
    }
  } finally { closeSync(fd); }
  offs.set(path, consumed);
}

const day = (ts: number) => new Date(ts * 1000).toLocaleDateString("sv-SE");
// Only files that grew recently ("hot") are stat-ed on every scan; the other ~hundreds are checked once a minute, and the
// directory tree is re-listed every 30 s (a new session shows up within that). Scans themselves run at most every 2 s.
type F = { path: string; sub: boolean; size: number; grew: number; checked: number };
const files = new Map<string, F>();
let listedAt = 0;
function scan() {
  if (!loaded) loadCache();
  const now = Date.now();
  if (now - scanned < 1900) return;
  scanned = now;
  if (now - listedAt > 30_000) {
    listedAt = now;
    for (const f of listFiles()) if (!files.has(f.path)) files.set(f.path, { ...f, size: -1, grew: 0, checked: 0 });
  }
  for (const f of files.values()) {
    const hot = now - f.grew < 10 * 60_000;
    if (f.size >= 0 && !hot && now - f.checked < 60_000) continue;
    f.checked = now;
    let size = 0; try { size = statSync(f.path).size; } catch { files.delete(f.path); continue; }
    if (size !== f.size) { if (f.size >= 0) f.grew = now; f.size = size; ingest(f.path, f.sub, size); }
  }
  if (readBytes > (4 << 20)) { Bun.gc(true); } // a big first scan leaves megabytes of parse garbage; give it back now
  readBytes = 0;
  saveClaudeCache();
}

let cache: { v: number; str: string } | null = null;
// Rows are grouped by day / session / model / main-or-subagent, so the page can filter and sum without raw messages.
// No "now" inside: the payload only changes when tokens or titles change; the page works out which sessions are live.
export function claudeStr(): string {
  scan();
  if (cache && cache.v === version) return cache.str;
  const rows = new Map<string, any>(), ses = new Map<string, any>();
  for (const x of msgs.values()) {
    const k = `${day(x.t)}|${x.s}|${x.m}|${x.sub ? 1 : 0}`;
    let r = rows.get(k); if (!r) { r = { d: day(x.t), s: x.s, m: x.m, sub: x.sub ? 1 : 0, n: 0, i: 0, cc: 0, cr: 0, o: 0, th: 0 }; rows.set(k, r); }
    r.n++; r.i += x.i; r.cc += x.cc; r.cr += x.cr; r.o += x.o; r.th += x.th;
    let s = ses.get(x.s); if (!s) { s = { id: x.s, p: projOf.get(x.s) ?? x.p, a: x.t, z: x.t }; ses.set(x.s, s); }
    if (x.t < s.a) s.a = x.t; if (x.t > s.z) s.z = x.t;
    s.t = titles.get(x.s) ?? "";
  }
  const sessions = [...ses.values()].sort((a, b) => b.z - a.z);
  const str = JSON.stringify({ rows: [...rows.values()].sort((a, b) => a.d.localeCompare(b.d) || a.s.localeCompare(b.s)), sessions });
  cache = { v: version, str };
  return str;
}
