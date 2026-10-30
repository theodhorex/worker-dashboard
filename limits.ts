// Remaining quota per provider, read from the vendors' own CLIs. Both commands are answered locally and spend no tokens:
//   agy -p "/usage" --output-format json   (Antigravity: groups of weekly + 5-hour buckets, remaining fraction + reset)
//   claude -p "/usage"                     (Claude Code: "Current session: 74% used · resets ...", text only)
// opencode exposes no quota, so its state is derived from the ledger in server.ts. Refreshed only while a page is open, at most
// every 15 minutes, on demand (button) or when a worker has just hit a quota. The two CLIs run one after the other.
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

export type Bucket = { group: string; name: string; window: string; left: number; reset: string | null }; // left = 0..1 remaining
export type ClaudeBucket = { name: string; used: number; reset: string }; // used = 0..100
export type Limits = { at: number; agy: { buckets: Bucket[]; err?: string } | null; claude: { buckets: ClaudeBucket[]; err?: string } | null };

const AGY = process.env.WD_AGY ?? join(homedir(), ".local/bin/agy"), CLAUDE = process.env.WD_CLAUDE_BIN ?? Bun.which("claude") ?? "/usr/bin/claude";
const EVERY = 900_000; // 15 min; a button press or a fresh quota event forces a refresh
let cur: Limits = { at: 0, agy: null, claude: null }, last = 0, busy = false;

async function run(cmd: string[]): Promise<string> {
  const p = Bun.spawn(cmd, { cwd: tmpdir(), stdout: "pipe", stderr: "pipe", stdin: "ignore" });
  const kill = setTimeout(() => p.kill(), 45_000);
  try {
    const out = await new Response(p.stdout).text();
    await p.exited;
    return out;
  } finally { clearTimeout(kill); }
}

function parseAgy(out: string): Bucket[] {
  const j = JSON.parse(out);
  const groups = j?.command?.data?.groups ?? [];
  const b: Bucket[] = [];
  for (const g of groups) for (const k of g.buckets ?? []) b.push({ group: g.name, name: k.name, window: k.window, left: Number(k.remaining_fraction), reset: k.reset_time ?? null });
  if (!b.length) throw new Error("no buckets in /usage");
  return b;
}

function parseClaude(out: string): ClaudeBucket[] {
  const b: ClaudeBucket[] = [];
  for (const line of out.split("\n")) {
    const m = line.match(/^(Current [^:]+):\s*(\d+(?:\.\d+)?)%\s*used\s*·\s*resets\s*(.+?)\s*$/);
    if (m) b.push({ name: m[1], used: Number(m[2]), reset: m[3] });
  }
  if (!b.length) throw new Error("no limits in /usage (API key login?)");
  return b;
}

export async function refreshLimits(force = false): Promise<void> {
  if (busy || (!force && Date.now() - last < EVERY)) return;
  busy = true; last = Date.now();
  const next: Limits = { at: Date.now() / 1000, agy: cur.agy, claude: cur.claude };
  try { next.agy = { buckets: parseAgy(await run([AGY, "-p", "/usage", "--output-format", "json"])) }; }
  catch (e: any) { next.agy = { buckets: cur.agy?.buckets ?? [], err: String(e.message ?? e) }; }
  try { next.claude = { buckets: parseClaude(await run([CLAUDE, "-p", "/usage"])) }; }
  catch (e: any) { next.claude = { buckets: cur.claude?.buckets ?? [], err: String(e.message ?? e) }; }
  cur = next; busy = false;
}

export const limits = (): Limits => cur;
