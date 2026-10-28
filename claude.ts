// Token usage of Claude Code itself (the PM session and its subagents), read from the transcripts Claude Code keeps in
// ~/.claude/projects/**.jsonl. Only numbers are kept: tokens, model, timestamp, project folder name and the session title.
// Message text is never stored or sent. Files are read incrementally (only the bytes appended since the last scan).
import { readdirSync, statSync, openSync, readSync, closeSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";

const ROOT = process.env.WD_CLAUDE ?? join(homedir(), ".claude/projects");
type Msg = { t: number; s: string; p: string; m: string; i: number; cc: number; cr: number; o: number; th: number; sub: boolean };
const msgs = new Map<string, Msg>(); // by message id: streamed copies of one reply share an id, the last one is complete
const offs = new Map<string, number>();
const titles = new Map<string, string>(), projOf = new Map<string, string>();
const A = Buffer.from('"type":"assistant"'), U = Buffer.from('"usage"'), TT = Buffer.from('"type":"ai-title"');
let scanned = 0, version = 0;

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

function ingest(path: string, sub: boolean) {
  let size = 0; try { size = statSync(path).size; } catch { return; }
  let off = offs.get(path) ?? 0;
  if (size < off) off = 0;           // file was rewritten: read it again
  if (size === off) return;
  const buf = Buffer.alloc(size - off);
  const fd = openSync(path, "r");
  try { readSync(fd, buf, 0, buf.length, off); } finally { closeSync(fd); }
  const end = buf.lastIndexOf(10) + 1; // only whole lines; a half-written last line is read next time
  if (!end) return;
  offs.set(path, off + end);
  // Lines are tested as raw bytes first: transcripts are mostly huge request blobs we never need to decode.
  let pos = 0;
  while (pos < end) {
    let nl = buf.indexOf(10, pos); if (nl < 0 || nl > end) nl = end;
    const raw = buf.subarray(pos, nl); pos = nl + 1;
    if (raw.includes(A) && raw.includes(U)) {
      try {
        const d = JSON.parse(raw.toString("utf8")), m = d.message, u = m?.usage;
        if (!u || !m.id || m.model === "<synthetic>") continue;
        const t = Date.parse(d.timestamp) / 1000; if (!t) continue;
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
}

const day = (ts: number) => new Date(ts * 1000).toLocaleDateString("sv-SE");
function scan() {
  if (Date.now() - scanned < 900) return; // at most once a second, however many clients ask
  scanned = Date.now();
  for (const f of listFiles()) ingest(f.path, f.sub);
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
