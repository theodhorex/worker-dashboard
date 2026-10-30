<h1 align="center">Worker Dashboard</h1>

<p align="center">
  See what your AI workers are doing, right now. Tokens spent, time actually worked, which model finished the task, and which one ran out of quota. Live in your browser, from the notes the workers already leave behind. Nothing leaves your machine.
</p>

<p align="center">
  <a href="https://github.com/theodhorex/worker-dashboard"><img src="https://img.shields.io/badge/SOURCE-GITHUB-000000?style=flat-square&labelColor=555555&logo=github&logoColor=white" alt="Source on GitHub" /></a>
  <img src="https://img.shields.io/badge/BUILT%20WITH-BUN-F4B728?style=flat-square&labelColor=555555" alt="Built with Bun" />
  <img src="https://img.shields.io/badge/DEPENDENCIES-ZERO-F4B728?style=flat-square&labelColor=555555" alt="Zero dependencies" />
  <img src="https://img.shields.io/badge/UPDATES-REALTIME%20SSE-627EEA?style=flat-square&labelColor=555555" alt="Realtime over SSE" />
  <img src="https://img.shields.io/badge/CHARTS-HAND%20DRAWN%20SVG-000000?style=flat-square&labelColor=555555" alt="Hand drawn SVG charts" />
  <img src="https://img.shields.io/badge/THEME-MONOCHROME%20BENTO-000000?style=flat-square&labelColor=555555" alt="Monochrome bento theme, light and dark" />
  <img src="https://img.shields.io/badge/DATA-REAL%20ONLY-16A34A?style=flat-square&labelColor=555555" alt="Real data only" />
  <img src="https://img.shields.io/badge/SCOPE-LOCALHOST%20ONLY-16A34A?style=flat-square&labelColor=555555" alt="Localhost only" />
</p>

---

Worker Dashboard is a monitor and control panel for the people who run **AI workers across several workspaces**: developers who hand tasks to a chain of models (Antigravity `agy`, opencode) and need to know what that costs and who is doing the work. It reads each worker's run records, shows **tokens, uptime, runs and fallbacks** per day, per workspace and per model, ranks the models on a **leaderboard**, and lets you **reorder the model chain** the worker script uses, without editing a shell script.

> **Worker Dashboard never runs your workers and never sees your code.** It reads the notes they leave behind and writes one small config file.
>
> - It listens on **`127.0.0.1` only**, and rejects requests from other hosts and other sites
> - It reads **local files** (a run ledger, result folders, an optional archive, and Claude Code's own session transcripts for token counts) and nothing else; no accounts, no analytics, no cookies, no outbound requests
> - The **only thing it writes** is the model chain config, atomically, with the last 20 versions kept
> - It **goes to sleep** when nobody is looking and nothing is running, and wakes up when a worker starts

<img width="1440" alt="Monitor tab: stat cards with period deltas, per-day compare chart, running workers, run funnel, token composition, latest runs, provider quota and hourly activity" src="docs/screens/monitor.jpg" />

## Documentation

The project's notes live in this repository:

| Section | Pages |
|---|---|
| User manual | [Index](manual/README.md) · [Quick start](manual/panduan-cepat.md) · [Full manual](manual/manual-lengkap.md) · [Troubleshooting](manual/pemecahan-masalah.md) (written in Indonesian) |
| Integration | [Ledger format, `chain.json`, systemd units](integration/README.md) · [`integration/systemd/`](integration/systemd) |
| Source | [`server.ts`](server.ts) (data, API, realtime, chain management) · [`claude.ts`](claude.ts) (Claude Code token usage) · [`limits.ts`](limits.ts) (provider quota probes) · [`lang.ts`](lang.ts) (English interface) · [`index.html`](index.html) (the whole interface) · [`run.sh`](run.sh) |
| Tooling | [`bench.sh`](bench.sh) (memory and CPU footprint) · [`tools/check-html.ts`](tools/check-html.ts) (page sanity) · [`tools/check-en.ts`](tools/check-en.ts) (no Indonesian left in the English view) · [`docs/parity-checklist.md`](docs/parity-checklist.md) and [`docs/parity-audit.md`](docs/parity-audit.md) (every feature of the old interface, checked against the new one) |
| Screens | [`docs/screens/`](docs/screens): Monitor, Leaderboard and Manage at 1440 px |

The interface ships in **Indonesian** and **English** (switch with the `ID`/`EN` button in the sidebar; the choice is remembered). The manual is in Indonesian; this README and the code comments are in English.

---

## What Makes Worker Dashboard Special

### Who This Is For

Meet Theo. Theo hands work to AI workers in several projects at once. Each task goes through a chain of models, ordered by role: when one model runs out of quota or fails, the next one picks up the same task and continues. It works well, and it hides everything.

One afternoon Theo asks two simple questions: *how many tokens have my workers used today, and for how long were they actually working?* The answers exist, but they are spread over result folders in every workspace, an archive of notes, and a Claude Code usage screen that only counts the small relay process, not the models doing the work. Parallel workers overlap, so adding up durations overstates the time. Failed runs burn tokens and deliver nothing. And the order of the model chain lives inside a shell script.

The problem is not missing data. It is that there is **no single place where the work becomes visible**: what ran, what it cost, what it delivered, and what is about to run out.

---

### The Problem

AI workers are cheap to start and hard to account for.

- **Usage is scattered**: tokens and durations sit in per-task result files inside each workspace, plus an archive of run notes; nothing adds them up
- **"Uptime" is easy to get wrong**: workers run in parallel, so summed durations double count; a run that failed or timed out is not work
- **Quota is invisible**: the CLIs do not report what is left; a model silently stops answering and the chain moves on
- **The chain is hard to change**: model order per role was hardcoded in the worker script, so trying a different order meant editing and re-testing a shell script
- **Nobody can tell which model earns its tokens**: a model that finishes 15 tasks on 3 million tokens and one that finishes 4 on 200 thousand look the same in a log

**How might we see what every worker is doing, and what it costs, as it happens, without adding another service that has to be started and babysat?**

---

### The Solution

Worker Dashboard answers with seven pieces, each doing a job the others cannot.

**1. A run ledger**: the worker script appends one JSON line when a model starts, when it ends (status, tokens, duration, token breakdown) and when it hits a quota message. Appending a line cannot break the worker: the write is fail-safe and the dashboard only ever reads it.

**2. A live view of what is running right now**: for every running worker, the dashboard shows its model, task, role, elapsed time, and, read straight from the worker's result files, the **tokens so far, the number of steps and the time of its last activity**. A worker that has been quiet for five minutes turns yellow, ten minutes red.

**3. Honest uptime**: uptime is the time at least one worker was active, with parallel workers counted once. A separate **time worked** adds every worker's duration. On the leaderboard, only **successful runs and runs in progress** count as real work; time and tokens in failed runs are shown on their own as *wasted*.

**4. A leaderboard that rewards results**: four boards (most work, real uptime, tokens spent, contribution) and an overall champion, for models or for workspaces. Contribution counts **finished tasks** and the files each run reported changing, so a model that burns tokens without finishing does not climb.

**5. A control panel for the chain**: reorder the models of each role by dragging, switch a model on or off for one role or for all of them, add any model the CLIs list, and see each model's status (Active, Ready, Quota exhausted, Not in CLI, Switched off) and usage next to it. The worker script reads the result at the start of the next task.

**6. Claude's own tokens next to the workers'**: a Claude tab reads Claude Code's session transcripts and shows the PM session's and its subagents' tokens per day, model, project and session, with a bar comparing them to what the workers spent. That is how you see whether delegating work is actually moving tokens off Claude.

**7. A server that sleeps**: no manual start, no process left running. It starts when you log in or when a worker writes to the ledger, and it exits after ten minutes with no open page and no running worker.

---

## Data Sources

Three sources, merged into one list of worker runs. Where a run appears in two of them, the ledger wins. A fourth, separate source feeds the Claude tab: Claude Code's own session transcripts (see below).

| | **Run ledger** | **Result folders** | **Archive notes** |
|---|---|---|---|
| **Where** | `~/.claude/worker-state/ledger.jsonl` | `<workspace>/.agy/results/` | a folder of one Markdown note per finished task (optional) |
| **Written by** | the worker script, per model in the chain | the worker process itself | the worker script, when a task ends |
| **Gives you** | runs, live status, quota events, token breakdown, workspace folder | live tokens and steps (opencode), `chain.log` (fallbacks), `report.md` (files changed, summary) | history from before the ledger existed |
| **Time precision** | to the second | file times | the day only; start time is estimated |
| **Needed?** | yes, for live data and auto-start | optional, enriches runs | optional, history only |

### The Claude tab's source

| | **Claude Code transcripts** |
|---|---|
| **Where** | `~/.claude/projects/<project>/<session>.jsonl` and `<session>/subagents/*.jsonl` (`WD_CLAUDE` overrides the folder) |
| **Written by** | Claude Code itself, one line per event |
| **Gives you** | tokens per reply (input, cache written, cache read, output, thinking), model, time, project folder, session title |
| **Not read** | message text: lines are matched as raw bytes and only the numbers are extracted |
| **Counting rule** | one reply streams as several lines with the same message ID; it is counted once, keeping the last (complete) copy |

### Why each source earns its place

The ledger is what makes the dashboard live: it is the only place a *running* worker is recorded, and the file change is what wakes the server up. Result folders hold what the ledger cannot know while a run is in progress, such as the token count of an opencode run. Archive notes are the memory from before the ledger existed.

### Decision flow of one refresh

```
every 1 s (only while a page is connected)
  ├─ fingerprint = mtime+size of ledger + archive folders
  │     ├─ changed → rebuild runs: ledger runs + archive runs
  │     │             per run: token breakdown, fallbacks (chain.log), files changed (report.md)
  │     │           → push "runs" if the result differs
  │     └─ same    → reuse the cached runs
  ├─ for each worker with a start and no end (and younger than 3 h)
  │     ├─ stat raw.json, .err, .report.md, .models.log → last activity
  │     └─ opencode: count step_finish events in raw.json → tokens so far, steps
  │   → push "live" if the result differs (about 0.6 KB)
  └─ chainView(): config + catalog + per-model status → push "chain" if it differs
```

---

## Features

<img width="1440" alt="Leaderboard: top three podium, four ranked boards and the full standings table" src="docs/screens/leaderboard.jpg" />

- **Live Workers**: every running worker with its model, task, role, elapsed time, tokens so far, steps, and a last-activity clock that warns when a worker goes quiet
- **Today And Range Cards**: tokens and uptime today, tokens and uptime over the range with a per-day average, time worked, run count and failures, success rate, tokens per minute, average and longest run, fallback count, each with a sparkline
- **Bento Monitor Layout**: a ten-card KPI strip (each card has a delta badge and a click-through filter), the per-day chart with its headline total, running workers, a run funnel, token composition and latest runs side by side, provider quota tiles beside the hourly heatmap, the timeline, issues, per-workspace and per-model tables, and the full run table
- **Per-Day Chart**: current vs previous period bars with a headline total and delta (Compare), stacked bars per model (Bars) or a single area line with value badges (Area) for tokens, uptime or runs; click the legend to hide a model, click a bar to filter to that day
- **Hourly Heatmap**: 24 hours by 14 days of active minutes, with the daily total
- **Timeline**: one day as bars on a time axis, coloured by model, faded when a run did not succeed, striped while it is still running
- **Run Funnel And Latest Runs**: all runs, successes and successes without fallback as a funnel with a success-rate delta, plus a clickable list of the most recent runs
- **Token Composition**: a donut with the total in the centre and a valued legend: input, output, thinking and cache reads, with the share wasted in failed runs
- **Issues And Fallbacks**: failed runs and runs the chain had to hand to the next model
- **Run Details**: click any run for its metrics, the chain log, the files it changed, verification and the skills it used; a running worker refreshes every 3 seconds
- **Claude Tab**: the token usage of Claude Code itself (the PM session and its subagents), read from its session transcripts: tokens today and over the range, output including thinking, cache reads, replies, sessions, subagent share, sessions active right now, a per-day chart by model, tables per model, project (paginated, 8 rows a page) and session, and a bar comparing Claude's tokens with the workers' over the same range
- **Leaderboard**: models or workspaces, over today, 7 days, 30 days or all time, with a podium, four boards and a full table that shows the rank in every column; click a row to open the Monitor filtered to it
- **Model Chain Editor**: drag or use ▲▼ to reorder, tick to enable per role, a global switch per model, add from the CLI catalog or type `oc:<model>` / `agy:<model>`, with an "effective order" line under each role
- **Model Status**: Active (a successful run in the last 7 days), Ready, Rate limited (a quota message after the last success; opencode counts as one shared pool; Antigravity uses the real `/usage` numbers), Not in CLI, Switched off, and "working ×N" while a model is in use
- **Model Catalog**: read from `agy models` and `opencode models`, cached thirty minutes and read only while a page is open, with tokens (total, 7 days, today), runs, success rate, average tokens per run and last use for every model
- **Safe Saves**: atomic writes, 20 versions kept in `chain.history/`, and a refusal to overwrite when the file changed somewhere else while you were editing
- **Realtime Over SSE**: changes arrive about a second after they happen; the sidebar shows Realtime, Reconnecting or Paused
- **Sleeps And Wakes**: with no page open the server runs no fixed timer, only an idle check (at most every 30 s, parsing the small ledger only when it changed); exits after ten idle minutes, restarts through a systemd path unit when the ledger changes
- **Lean By Design**: one adaptive timer (1 s with a page open and a worker running, 2 s with a page only, none otherwise), payloads rebuilt only when their inputs change, Claude transcripts read in 1 MiB chunks with a persisted cache, quota probes at most every 15 minutes and never in parallel. Measure it with `./bench.sh`: on the author's machine the server sits at about 41 MB resident with no page open and about 60 MB with one open (it was 52 and 66 MB before the lean rewrite), and CPU is about 0.1% idle and 0.3-0.5% with a page open (the first seconds after a page opens cost a little more while the snapshot is built; Bun's empty server alone is 32 MB).
- **Keyboard And Search**: `g p/l/k/c` switch tabs, `/` focuses search, `?` lists shortcuts; the search box takes free text or `model:glm status:failed project:x task:y role:z`; KPI cards click through to a filtered table and carry their formula in a tooltip; cards fold and remember it; the runs table has Compact/Full column presets and a filtered CSV export; the run drawer is grouped into Identity, Time, Token and worker detail sections.
- **Light And Dark**: follows the system theme; a monochrome bento look (square hairline cards, monospace type, an icon box with title and subtitle per card) with delta badges (vs yesterday or the previous period) on the summary cards, and Optimal/Stable/Warning pills for success rate in the model and workspace tables
- **Readable Tooltips**: every number carries its formula; tooltips can be hovered and dismissed with Esc, and appear on keyboard focus too
- **Collapsible Sidebar**: icon-only mode, remembered in the browser; on narrow screens it becomes a top bar
- **CSV Export**: every run with tokens, breakdown, duration, fallbacks and files changed

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | [Bun](https://bun.sh), `server.ts` (about 460 lines) plus `claude.ts`, `limits.ts` and `lang.ts`, no build step |
| Interface | One `index.html` with inline CSS and plain JavaScript, no framework; a monochrome bento theme in system monospace type, light and dark |
| Charts | Hand-drawn SVG (compare and stacked bars, area, donut, funnel, heatmap, timeline, sparklines), no chart library |
| Realtime | Server-Sent Events (`/api/stream`), with polling as a fallback |
| Data | Plain files: JSON Lines ledger, JSON chain config, Markdown notes |
| Model catalog | the `agy` and `opencode` CLIs (`models` subcommands) |
| Auto-start | systemd user units: a service and a path unit watching the ledger |
| Dependencies | none |

---

## Worker Script Integration

The dashboard does not run workers. It plugs into the worker script through three small hooks.

| Component | Where | Description |
|---|---|---|
| **Ledger writer** | `led()` in the worker script | Appends `start`, `end` and `quota` lines per model in the chain; fail-safe, so a failed write never stops a worker |
| **Chain config reader** | the worker script, before each task | Reads `roles.<role>` from `chain.json`, keeps entries with `on: true` that are not in `disabled`; falls back to the script's built-in order when the file is missing, broken or empty for that role |
| **Auto-start** | [`integration/systemd/`](integration/systemd) | `worker-dashboard.service` runs the server; `worker-dashboard.path` starts it when `ledger.jsonl` changes |

### Files it reads and writes

| File | Direction | Purpose |
|---|---|---|
| `~/.claude/worker-state/ledger.jsonl` | read | Run history and live status |
| `~/.claude/worker-state/chain.json` | read and write | Model order and on/off per role |
| `~/.claude/worker-state/chain.history/` | write | The last 20 versions of `chain.json` |
| `~/.claude/worker-state/sonnet-exhausted-until` | read | Epoch until which a model counts as out of quota |
| `~/.claude/projects/**/*.jsonl` | read | Claude Code session transcripts, including `subagents/`; only token counts, model, time, folder name and session title are kept, never message text (`WD_CLAUDE` overrides the folder) |
| `<workspace>/.agy/results/` | read | Token breakdown, live tokens, fallbacks, reports |
| `WD_ARCHIVE` folder | read | History before the ledger (optional) |

The exact ledger and `chain.json` formats are in [`integration/README.md`](integration/README.md).

---

## Architecture

### System Flow

```mermaid
sequenceDiagram
    participant Worker as worker script
    participant Ledger as ledger.jsonl
    participant Path as systemd path unit
    participant Server as Bun server
    participant Tab as Browser tab

    Worker->>Ledger: start (model, task, workspace)
    Ledger-->>Path: file changed
    Path->>Server: start the service if it is asleep
    Tab->>Server: open /api/stream
    Server-->>Tab: runs, live, chain (first push)
    loop every second
        Server->>Server: check ledger, archive and live result files
        Server-->>Tab: push only what changed
    end
    Worker->>Ledger: end (status, tokens, duration)
    Server-->>Tab: runs (the finished run joins the history)
```

### Server Lifecycle

```mermaid
graph TD
    ASLEEP["asleep (service stopped)"] -->|"login, or a worker writes to the ledger"| RUNNING["running"]
    RUNNING -->|"a page is open and visible"| RUNNING
    RUNNING -->|"a worker is running"| RUNNING
    RUNNING -->|"10 min with no page and no worker"| ASLEEP

    style ASLEEP fill:#64748b,color:#fff
    style RUNNING fill:#16a34a,color:#fff
```

A page that is hidden closes its stream, so a forgotten background tab does not keep the server alive. While a worker runs, the ten-minute countdown keeps resetting, so it starts from the moment the last worker finished.

---

## Setup

### Requirements

- [Bun](https://bun.sh) on Linux (developed on Arch)
- A worker script that writes the ledger, see [`integration/README.md`](integration/README.md)
- Optional: the `agy` and `opencode` CLIs, so the model catalog in the Manage tab fills in
- Optional: systemd user services, for auto-start

### App Setup (run it locally)

```bash
# Clone the repository
git clone https://github.com/theodhorex/worker-dashboard.git
cd worker-dashboard

# Start the server
./run.sh            # http://127.0.0.1:8765
./run.sh 9000       # another port
```

Open the address in a browser. Tabs also open directly: `#pantau` is Monitor, `#leaderboard` is the Leaderboard, `#kelola` is Manage and `#claude` is the Claude tab (the route names stay in Indonesian whichever language the interface uses).

### Auto-start with systemd

```bash
mkdir -p ~/.config/systemd/user
cp integration/systemd/worker-dashboard.* ~/.config/systemd/user/   # point ExecStart at your clone
systemctl --user daemon-reload
systemctl --user enable --now worker-dashboard.service worker-dashboard.path
```

### Configuration

| Setting | Default | Meaning |
|---|---|---|
| Port argument (`./run.sh 9000`) or `PORT` | `8765` | Server port, bound to `127.0.0.1` only |
| `IDLE_MIN` | `10` | Minutes with no open page and no worker before the server exits |
| `WD_CLAUDE` | `~/.claude/projects` | Folder of Claude Code session transcripts |
| `WD_CLAUDE_CACHE` | `~/.claude/worker-state/claude-cache.json` | Persisted token cache, so deleted transcripts keep their numbers |
| `WD_CLAUDE_BIN` · `WD_AGY` | `claude` · `agy` | CLI binaries used for the quota probes |
| `WD_ARCHIVE` | a `Claude Sessions/Workers` folder in the author's Obsidian vault | Folder of archive notes for history; if it does not exist, history is simply empty |

### Useful commands

```bash
# Is it up, and is data readable?
curl -s localhost:8765/api/data | head -c 300

# Service state and logs
systemctl --user status worker-dashboard worker-dashboard.path
journalctl --user -u worker-dashboard -n 50 --no-pager

# Compile check after editing the server
bun build server.ts --target=bun --outfile=/dev/null

# Turn auto-start off
systemctl --user disable --now worker-dashboard.path worker-dashboard.service
```

> **Two traps worth knowing.** Editing a shell script in place while a process is running it can corrupt that run, because bash reads scripts as it goes; replace the file with a new one and `mv` it over. And a worker started directly through a CLI, not through the worker script, writes no ledger line, so it will neither show up nor wake the server.

---

## How It Works

### Monitor Flow

```
page opens
  └─ GET /api/stream  → runs · live · chain
       ├─ runs   → history, token breakdown, fallbacks, files changed
       ├─ live   → running workers, tokens so far, last activity
       └─ chain  → shown only on the Manage tab
  └─ filters (range, workspace, model, status, search) are applied in the page
  └─ every second: update clocks; every five seconds while a worker runs: redraw
```

The Monitor tab, top to bottom: page title and status line, the KPI strip, the per-day chart (Compare, Bars or Area), running workers, then a row of run funnel, token composition and latest runs, provider quota beside the hourly heatmap, the timeline, issues beside per-workspace, per-model, and all runs.

### Leaderboard Flow

```
runs + live workers → group by model (or workspace)
  ├─ most work    = number of runs (failed and running included)
  ├─ real uptime  = union of the time of successful runs + running workers
  ├─ tokens       = all tokens, wasted share shown
  ├─ contribution = successful runs, then files reported changed
  └─ champion     = sum over the four boards of (players − rank + 1)
```

### Manage Flow

```
Manage tab → GET /api/chain  (config + catalog + status + usage per model)
  edit: drag / ▲▼ / tick / global switch / add / remove   (kept in the page as a draft)
  Save → PUT /api/chain {roles, disabled, rev}
         ├─ validate: names, no duplicates, at least one active model per role
         ├─ refuse if rev no longer matches the file
         ├─ copy the old file to chain.history/, keep the newest 20
         └─ write chain.json atomically (temp file + rename)
  worker script → reads chain.json at the start of the next task
```

### Quota Flow

```
a model fails in the chain
  └─ worker script checks its error output for quota or rate-limit wording
       └─ yes → appends {"ev":"quota","model":...} to the ledger
dashboard: a model is "Quota exhausted" if its last quota event is newer than
its last success and under 12 hours old (or its exhausted-until file is in the future)
```

### Provider Quota
Remaining quota is read from the vendors' own CLIs, which answer locally and spend no tokens: `agy -p "/usage" --output-format json` (weekly + 5-hour buckets per model group) and `claude -p "/usage"` (session + weekly percent used). Refreshed at most every 15 minutes while a page is open (the two CLIs run one after the other, never in parallel), or on the Refresh button. opencode exposes no quota, so its state is inferred: after a limit error (`provider.free-limit` in the worker's raw output) every opencode model shows "Rate limited" until the next successful opencode run.

The quota cards show each provider as a tile: remaining percentage, reset time and the source command.

---

## Sample Project And Data

### What a run looks like in the ledger

```json
{"ev":"start","run":"45708-1","ts":1793158449.7,"project":"personal_website","task":"10-qa","model":"glm-5.3-flash-free","role":"qa","slot":"QA1","workdir":"/path/to/workspace"}
{"ev":"end","run":"45708-1","ts":1793158686.4,"project":"personal_website","task":"10-qa","model":"glm-5.3-flash-free","role":"qa","slot":"QA1","workdir":"/path/to/workspace","status":"SUCCESS","tokens":122003,"duration_s":236.7,"usage":{"input_tokens":111000,"output_tokens":11003,"total_tokens":122003}}
```

### What the chain config looks like

```json
{
  "version": 1,
  "roles": {
    "backend":  [{"link": "oc:deepseek-v4.1-flash-free", "on": true}, {"link": "agy:gemini-3.8-flash-high", "on": true}],
    "frontend": [{"link": "oc:glm-5.3-flash-free", "on": true}, {"link": "agy:gemini-3.8-flash-high", "on": false}]
  },
  "disabled": []
}
```

`oc:` links run through opencode, `agy:` links through Antigravity. Entries are tried top to bottom.

### Key Functions

#### Server (`server.ts`)

| Function | Purpose |
|---|---|
| `fingerprint()` · `base()` | Recompute the heavy data only when the ledger or archive changed |
| `liveInfo()` · `streamTokens()` | Last activity and tokens so far for a running worker, from its result files |
| `breakdown()` · `countFiles()` | Token breakdown per run and files reported changed |
| `chainView()` | Config, catalog and per-model status and usage in one object |
| `validateChain()` · `writeChain()` | Check and atomically save the chain, keeping 20 versions |
| `refreshCatalog()` | Read the model catalog from the CLIs, cached thirty minutes and read only while a page is open |
| `guard()` | Reject foreign hosts and cross-site writes |
| `stream()` | The SSE endpoint: `runs`, `live`, `chain` and `claude` events, pushed only on change |
| `translatePage()` (`lang.ts`) | Swap Indonesian fragments for English before the page is sent |
| `claudeStr()` (`claude.ts`) | Read only the bytes appended to each transcript since the last scan, count each reply once per message ID, group by day, session, model and main/subagent |

#### Interface (`index.html`)

| Function | Purpose |
|---|---|
| `connect()` · `scheduleRender()` | Open the stream and redraw at most once per frame |
| `render()` | The Monitor tab: cards, charts, tables |
| `lbAgg()` · `renderLb()` | Group runs and build the four boards and the champion |
| `donutSvg()` · `okPill()` · `pager()` | The token donut, the Optimal/Stable/Warning pill and the 8-row pager used by long tables |
| `renderKelola()` | The Manage tab: chain editor and model catalog |
| `union()` | Merge overlapping time intervals, so parallel workers count once |
| `setTab()` | Switch tabs and keep the address hash in sync |

---

## Build Checklist

- [x] Bun server with no dependencies and no build step
- [x] Run ledger written by the worker script, fail-safe
- [x] Monitor tab: cards, per-day chart, hourly heatmap, timeline, tables, run details, CSV
- [x] Live workers with tokens so far, steps and last activity (opencode)
- [x] Realtime over Server-Sent Events, pushing only what changed
- [x] Honest uptime: parallel workers counted once, failed runs reported as wasted
- [x] Leaderboard for models and workspaces with an overall champion
- [x] Manage tab: reorder, enable per role, global switch, add from the CLI catalog
- [x] Status per model from real runs and quota events
- [x] Atomic saves with 20 versions of history and conflict detection
- [x] Localhost only, with host and origin checks on every write
- [x] Sleeps after ten idle minutes and wakes through a systemd path unit
- [x] Light and dark theme, collapsible sidebar, narrow-screen layout
- [x] User manual and integration notes
- [x] Ledger writes from every worker script: workers started directly through `opencode-worker.sh` or `agy-worker.sh` are recorded too
- [x] Live token counts for Antigravity runs, read from the per-step usage of `agy`'s stream output
- [x] Claude Code's own token usage (PM session and subagents) in a dedicated tab, compared with the workers'
- [x] English interface, switchable from the sidebar
- [x] Lean rewrite: adaptive timer, change-driven payloads, chunked transcript reads with a persisted cache, measured with `bench.sh`
- [x] Interface rebuilt with a parity checklist (105 items) and audit, so nothing was lost
- [x] Monochrome bento redesign across all four tabs: compare chart, run funnel, latest runs, donut, status pills, pagination
- [x] Page and translation checks (`tools/check-html.ts`, `tools/check-en.ts`)

**One limitation worth naming.** The Claude tab counts tokens, not money, and not your plan's remaining allowance: Claude Code does not expose either in its transcripts. Remaining quota is shown for Claude Code and Antigravity (read from their `/usage` commands); opencode exposes none, so its "Rate limited" label is an inference from error messages. Also, a worker started from a TUI or an IDE, not through the worker scripts, leaves no record. Files changed is what a worker reports in its own report, not a `git diff`.

---

## Project Info

| | |
|---|---|
| **Type** | Local developer tool |
| **Runtime** | Bun, Linux |
| **Interface language** | Indonesian and English |
| **Status** | In daily use |
| **Source** | [github.com/theodhorex/worker-dashboard](https://github.com/theodhorex/worker-dashboard) (private) |
| **Author** | theodhorex |

---

## License

No license has been chosen yet. Until one is added, all rights are reserved.

---

> A worker is only useful if you can see it work. Worker Dashboard shows you, and goes back to sleep when you stop looking.
