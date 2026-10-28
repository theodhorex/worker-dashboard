# Integrasi

Dasbor tidak menjalankan worker; ia hanya membaca catatan yang ditinggalkan skrip worker.

## Ledger (`~/.claude/worker-state/ledger.jsonl`)
Satu baris JSON per peristiwa, ditulis oleh `worker.sh` untuk tiap link rantai, dan oleh `opencode-worker.sh` / `agy-worker.sh` bila dijalankan langsung (tanpa `worker.sh`; `worker.sh` mengekspor `WK_VIA_CHAIN=1` agar tidak tercatat dua kali, pembungkusnya ada di `~/.claude/scripts/ledger-lib.sh`). `agy-worker.sh` memakai `--output-format stream-json` dan menyimpan `<task>.stream.jsonl` agar token live terbaca per langkah:
```
{"ev":"start","run":"<pid>-<n>","ts":<epoch>,"project":"","task":"","model":"","role":"","slot":"","workdir":""}
{"ev":"end","run":"<pid>-<n>","ts":<epoch>,"project":"","task":"","model":"","role":"","slot":"","workdir":"","status":"SUCCESS","tokens":0,"duration_s":0,"usage":{"input_tokens":0,"output_tokens":0,"thinking_tokens":0,"cache_read_tokens":0,"total_tokens":0}}
{"ev":"quota","run":"<pid>-<n>","ts":<epoch>,"model":""}
```
Skrip worker yang tidak menulis ledger tidak muncul di dasbor dan tidak memicu penyalaan otomatis.

## Konfigurasi rantai (`~/.claude/worker-state/chain.json`)
Ditulis oleh tab Kelola dan dibaca `worker.sh` di awal tiap task: `roles.<peran>` berisi daftar `{"link":"oc:<model>"|"agy:<model>","on":true}` berurutan, dan `disabled` berisi link yang dimatikan di semua peran.

## Riwayat (opsional)
Folder arsip catatan worker (`*/*.md` dengan frontmatter `project, task, model, status, duration_s, worker_tokens, date, workdir`) dibaca bila ada. Atur lokasinya dengan variabel lingkungan `WD_ARCHIVE`.

## systemd (opsional: nyala otomatis dan mati saat idle)
```
mkdir -p ~/.config/systemd/user
cp systemd/worker-dashboard.* ~/.config/systemd/user/   # sesuaikan ExecStart ke lokasi repo
systemctl --user daemon-reload
systemctl --user enable --now worker-dashboard.service worker-dashboard.path
```
