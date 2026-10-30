# Laporan Audit Paritas & Kualitas (`docs/parity-audit.md`)

Audit komparatif antara `index.html` lama (`git show 0983d5f:index.html`, 571 baris) dengan `index.html` working tree (847 baris) dan `lang.ts` (342 baris) terhadap 105 butir di `docs/parity-checklist.md`.

---

## 1. Ringkasan Eksekutif

| Kategori Status | Jumlah Butir | Keterangan |
|---|---:|---|
| **ADA** | 82 | Fungsi, interaksi, dan rumus perhitungan identik |
| **ADA-BERUBAH** | 23 | Informasi & fitur ada, namun tata letak, komponen UI, atau fungsionalitasnya diperluas/diubah |
| **HILANG** | 0 | **Tidak ada informasi atau fitur dari versi lama yang hilang** |
| **Total Butir** | **105** | Cakupan 100% dari `docs/parity-checklist.md` |

---

## 2. Temuan Kritis & Daftar Perubahan Berisiko (Urut Keparahan)

### 1. [CRITICAL] Unhandled TypeError / Crash saat Klik Sort Tabel Sesi Claude (`C-14`)
- **Lokasi:** `index.html` baris 565 dan 832.
- **Mekanisme:** Kolom tabel `#csess` dirender menggunakan `thSort("sess", S.cSort, ...)` sehingga atributnya adalah `data-s="sess:<kolom>"`. Ketika pengguna mengklik header tabel sesi, event bubbling mencapai listener global di `document` (baris 565). Listener global mengevaluasi `S.sort[k]`. Karena `k === "sess"` dan `S.sort` hanya memiliki properti `runs`, `proj`, dan `mod`, maka `s = S.sort["sess"]` bernilai `undefined`. Baris berikutnya `s[0] === c` langsung melempar `TypeError: undefined is not an object (evaluating 's[0]')` yang menghentikan script JavaScript halaman secara fatal.
- **Dampak:** Tab Claude macet / tidak responsif saat pengguna mencoba mengurutkan sesi.

### 2. [HIGH] State Leakage Antar-Tab pada Pengurutan Tabel Claude (`C-12`, `C-13`)
- **Lokasi:** `index.html` baris 565 dan 822, 827.
- **Mekanisme:** Saat header tabel `#cmod` (`data-s="mod:..."`) atau `#cproj` (`data-s="proj:..."`) diklik, event bubbling ke `document` mengeksekusi `S.sort["mod"] = [c, ...]` dan `S.sort["proj"] = [c, ...]`. Ini menimpa state pengurutan tabel Pantau (`#tmod` dan `#tproj`) dengan kunci kolom milik Claude.
- **Dampak:** Pilihan sorting di tab Pantau rusak atau berubah tanpa disengaja setelah pengguna berinteraksi di tab Claude.

### 3. [HIGH] Potensi DOM XSS via `data-tip` ke `tip.innerHTML` (`B-12`, `P-16`, `P-20`, `P-25`)
- **Lokasi:** `index.html` baris 329 (`showTip`), baris 337 (`T`), dan baris 368, 403, 466.
- **Mekanisme:** Teks dari server seperti `r.task`, `r.project`, dan `r.model` di-escape oleh `esc()` saat dimasukkan ke atribut HTML `data-tip="${T(...)}"`. Namun, parser HTML DOM peramban secara otomatis men-decode entitas HTML (`&lt;` kembali menjadi `<`) saat properti `element.dataset.tip` dibaca. Ketika `showTip()` memindahkan nilai tersebut langsung ke `tip.innerHTML = t.dataset.tip`, entitas yang telah ter-decode di-parse ulang sebagai tag HTML aktif di tooltip.
- **Dampak:** Injeksi tag HTML atau script berbahaya (DOM XSS) jika nama task, workspace, atau model memuat payload HTML.

### 4. [MEDIUM] Logika Negasi Terbalik pada Filter Pencarian Task `status:!xxx` (`H-05`)
- **Lokasi:** `index.html` baris 315 di dalam `filt()`.
- **Mekanisme:** `if(st.startsWith("!") ? !r.status.toLowerCase().includes(st.slice(1)) : !r.status.toLowerCase().includes(st)) return false;`. Untuk pencarian `status:!success`, `st.startsWith("!")` bernilai `true`. Jika status run adalah `FAILED`, `!r.status.includes("success")` bernilai `true` sehingga fungsi melakukan `return false` (membuang `FAILED`). Sebaliknya, jika status run adalah `SUCCESS`, ekspresi bernilai `false` (run `SUCCESS` dipertahankan).
- **Dampak:** Filter `status:!success` justru hanya menampilkan run sukses dan menyembunyikan run gagal.

### 5. [LOW] Regresi Aksesibilitas: Ketiadaan `aria-sort` pada Tabel Tab Pantau (`P-23`, `P-24`, `P-25`)
- **Lokasi:** `index.html` baris 415 (`mk`), baris 466 (`#truns`).
- **Mekanisme:** Header kolom tabel `#tproj`, `#tmod`, dan `#truns` mendukung pengurutan interaktif, namun tidak menyertakan atribut `aria-sort="ascending|descending|none"` (berbeda dengan `#kmodels` dan `#cmod`/`#csess` yang sudah memiliki `aria-sort`).
- **Dampak:** Pengguna pembaca layar (screen reader) tidak mendapatkan pengumuman status dan arah pengurutan tabel di tab Pantau.

### 6. [LOW] Timer Live-Tick 1 Detik Tetap Berjalan saat Tab Background (`B-09`)
- **Lokasi:** `index.html` baris 643.
- **Mekanisme:** `setInterval` 1 detik untuk memperbarui durasi live (`[data-el]`, `[data-lact]`) tidak memeriksa `document.hidden`.
- **Dampak:** Konsumsi CPU minor saat tab browser tidak sedang dilihat pengguna.

---

## 3. Tinjauan Kualitas Kode Sesuai Checklist T6

| Aspek Pemeriksaan | Hasil Tinjauan |
|---|---|
| **Event Listener Leak** | **AMAN:** Tidak ada penumpukan event listener pada fungsi render (`render`, `renderLb`, `renderKelola`, `renderClaude`). Seluruh listener utama didelegasikan di tingkat dokumen atau diinisialisasi satu kali di tingkat root script. Penutupan SSE (`disconnect`) membersihkan instance `EventSource`. |
| **Interval Leaks** | **AMAN / TERKENDALI:** Tiga interval yang ada berumur sama dengan halaman dasbor (SPA). `load()` dan polling cadangan 5 detik mematuhi `paused` dan `document.hidden`. Timer 1s live-tick tetap berjalan di background namun tidak memicu render DOM berat saat tab hidden. |
| **Penyimpanan `localStorage`** | **AMAN:** Seluruh akses baca dan tulis `localStorage` (`"wd"`, `"wd-side"`, `"wd-fold"`) telah dibungkus blok `try/catch` secara sempurna (6 dari 6 titik panggilan). |
| **Escape HTML & Keamanan XSS** | **PERLU PERBAIKAN:** Sebagian besar rendering teks (`esc(r.task)`, `esc(r.project)`, dll.) aman. Namun terdapat celah injeksi melalui `tip.innerHTML = t.dataset.tip` akibat auto-decoding atribut DOM. |
| **State Leak Antar Tab** | **DITEMUKAN BUG:** Klik sort kolom di tab Claude bocor dan merusak `S.sort.mod` / `S.sort.proj` milik tab Pantau, serta crash pada `sess`. |
| **Kunci Sort & Logika `filt()`** | **DITEMUKAN BUG:** `parseQuery` untuk negasi `status:!xxx` terbalik di baris 315. |
| **Aksesibilitas (`aria-*`)** | **SECARA UMUM BAIK:** Seluruh tombol, dialog modal, tab (`aria-current="page"`), live region (`aria-live="polite"`), dan input memiliki `aria-label`/`aria-controls`. Kurang `aria-sort` pada header tabel Pantau (`#tproj`, `#tmod`, `#truns`). |

---

## 4. Hasil Verifikasi Tooling

1. `bun tools/check-html.ts`
   ```text
   OK  75 ids, script parses (74512 chars)
   ```
2. `bun tools/check-en.ts 8781`
   ```text
   Audited: http://127.0.0.1:8781/ (cookie: wdlang=en)
   Inspected 2136 targets (132 text nodes, 89 attributes, 1915 script literals)
   OK: 0 Indonesian words detected.
   ```
3. `bun tools/check-en.ts 8799`
   ```text
   Audited: http://127.0.0.1:8799/ (cookie: wdlang=en)
   Inspected 2136 targets (132 text nodes, 89 attributes, 1915 script literals)
   OK: 0 Indonesian words detected.
   ```

---

## 5. Tabel Audit Paritas 105 Butir

| ID | Bagian & Nama Butir | Status | Bukti Baris / Fungsi | Keterangan & Perubahan |
|---|---|:---:|---|---|
| `S-01` | Identitas Brand Aplikasi (`.brand`) | `ADA` | `index.html:135` | Ikon batang SVG dan teks Worker Dashboard utuh; menciut sesuai media query / status collapsed |
| `S-02` | Menu Navigasi 4 Tab (`nav#tabs`) | `ADA` | `index.html:136-141, 728-729` | 4 tab (pantau, leaderboard, kelola, claude), `aria-current="page"`, hash sync |
| `S-03` | Indikator Status Koneksi Realtime (`#rt`) | `ADA` | `index.html:143, 615, 630` | 3 status: Realtime, Dijeda, Terputus; warna titik hijau/merah |
| `S-04` | Lencana Worker Berjalan (`#liveb`, `#livet`) | `ADA` | `index.html:144, 291, 364` | Hitungan `<N> aktif`, filter liveOk, animasi pulse dot hijau saat > 0 |
| `S-05` | Tombol Alih Bahasa ID / EN (`button#lang`) | `ADA` | `index.html:145, 776; lang.ts:1-342` | Toggle cookie `wdlang` dan reload halaman |
| `S-06` | Tombol Ciutkan Sidebar (`button#collapse`) | `ADA` | `index.html:147, 775, 777` | Menyimpan `localStorage("wd-side")`, animasi rotasi chevron |
| `H-01` | Chip Pemilih Rentang Pantau (`#rng`) | `ADA` | `index.html:152, 306, 549` | 4 chip (1, 7, 30, 3650), reset `S.day`, simpan state `S.days` |
| `H-02` | Dropdown Filter Workspace (`select#fp`) | `ADA` | `index.html:153, 310, 483, 573` | Urutan token terbanyak, filter `filt()`, `liveOk()`, chip filter |
| `H-03` | Dropdown Filter Model (`select#fm`) | `ADA` | `index.html:154, 277, 311, 483` | Label nama sandi via `mname()`, filter model aktif |
| `H-04` | Dropdown Filter Status (`select#fs`) | `ADA` | `index.html:155, 312, 483, 573` | Daftar status unik alfabetis, filter pada run selesai |
| `H-05` | Kotak Pencarian Task (`input#fq`) | `ADA-BERUBAH` | `index.html:156, 292-304, 307-320` | Diperluas dengan parser kunci (`model:`, `status:`, dll); bug logika pada `status:!xxx` |
| `H-06` | Label Waktu Pembaruan (`span#upd`) | `ADA` | `index.html:158, 477, 613` | Format waktu lokal id-ID / en-GB dan fallback pesan galat |
| `H-07` | Tombol Jeda Pembaruan (`button#pause`) | `ADA` | `index.html:159, 570, 613, 630` | Memutus SSE, mengubah status ke Dijeda, menonaktifkan polling |
| `H-08` | Tombol Ekspor CSV (`a#csv`) | `ADA` | `index.html:160; server.ts:218` | Unduh 15 kolom CSV dari `/api/export.csv` |
| `H-09` | Baris Chip Filter Aktif (`div#chipsel`) | `ADA-BERUBAH` | `index.html:163, 470-474, 553` | Diperluas: token filter query `q:key` dapat dihapus per komponen |
| `P-01` | Judul Halaman Pantau (`#v-pantau > h1.pgt`) | `ADA-BERUBAH` | `index.html:167` | Menggunakan struktur `.pghead` dengan `h1.pgt` dan deskripsi `.pgsub` |
| `P-02` | KPI `"Token hari ini"` (`#kpi` 1) | `ADA` | `index.html:358, 362` | `fn(tdA.tok + lvTok)`, rincian berjalan, sparkline harian |
| `P-03` | KPI `"Uptime hari ini"` (`#kpi` 2) | `ADA` | `index.html:358, 362` | `fd(dayUp[td])` hasil union interval run hari ini |
| `P-04` | KPI `"Token (rentang)"` (`#kpi` 3) | `ADA` | `index.html:358, 362` | `fn(tot.tok)`, rata-rata harian, sparkline |
| `P-05` | KPI `"Uptime (rentang)"` (`#kpi` 4) | `ADA` | `index.html:359, 362` | `fd(upTot)`, rata-rata harian, sparkline |
| `P-06` | KPI `"Waktu kerja"` (`#kpi` 5) | `ADA` | `index.html:359, 362` | `fd(tot.work)` akumulasi durasi dinding seluruh worker |
| `P-07` | KPI `"Run"` (`#kpi` 6) | `ADA-BERUBAH` | `index.html:359, 362, 550` | Kini interaktif: klik berfungsi menyaring run bukan SUCCESS |
| `P-08` | KPI `"Sukses"` (`#kpi` 7) | `ADA-BERUBAH` | `index.html:360, 362, 550` | Kini interaktif: klik berfungsi menyaring run SUCCESS |
| `P-09` | KPI `"Laju"` (`#kpi` 8) | `ADA` | `index.html:360, 362` | Token per menit kerja saat durasi > 60 dtk |
| `P-10` | KPI `"Durasi rata-rata"` (`#kpi` 9) | `ADA` | `index.html:361, 362` | Durasi rata-rata dan durasi run terlama |
| `P-11` | KPI `"Fallback"` (`#kpi` 10) | `ADA` | `index.html:361, 362` | Jumlah total langkah fallback yang gagal |
| `P-12` | Header Panel Kuota & Tombol Perbarui | `ADA` | `index.html:171, 621-629` | Tombol perbarui memanggil `/api/limits?refresh=1` |
| `P-13` | Kartu Kuota `"Claude Code"` | `ADA` | `index.html:623, 626` | Batang sesi 5 jam dan mingguan dari `/usage` |
| `P-14` | Kartu Kuota `"Antigravity"` | `ADA` | `index.html:624, 627` | Pengelompokan grup model, persentase sisa, estimasi waktu pulih |
| `P-15` | Kartu Kuota `"opencode"` | `ADA` | `index.html:625, 628` | Lencana status limit, waktu error terakhir, token terpakai |
| `P-16` | Tabel `"Sedang berjalan"` (`#live`) | `ADA` | `index.html:173, 368` | 10 kolom lengkap, klik baris membuka Drawer Run |
| `P-17` | Grafik Batang `"Per hari"` (`#days`, `#metric`) | `ADA` | `index.html:176, 370-384` | 3 metrik (Token, Uptime, Run), stacked bar, klik tanggal untuk filter |
| `P-18` | Legenda Model Interaktif (`#dleg`) | `ADA` | `index.html:176, 372, 552` | Klik legenda men-toggle visibilitas model di grafik (`S.hide`) |
| `P-19` | Heatmap Aktivitas per Jam (`#heat`) | `ADA` | `index.html:177, 385-390` | Matriks 24 jam x 14 hari, intensitas warna heat, tooltip menit aktif |
| `P-20` | Grafik Gantt Timeline (`#gantt`, `#gday`) | `ADA` | `index.html:180, 391-404, 574` | Baris lane worker paralel, stripe animasi live, tooltip lengkap |
| `P-21` | Panel `"Komposisi token"` (`#comp`) | `ADA` | `index.html:183, 406-409` | Proporsi Input/Output/Thinking, Cache dibaca, rasio run ber-rincian |
| `P-22` | Tabel `"Masalah & fallback"` (`#issues`) | `ADA` | `index.html:184, 410-411` | Maks. 12 baris run bermasalah, pill status warn/bad |
| `P-23` | Tabel `"Per workspace"` (`#tproj`) | `ADA` | `index.html:188, 414-419` | 7 kolom agregasi, sort kolom, klik baris filter workspace |
| `P-24` | Tabel `"Per model"` (`#tmod`) | `ADA` | `index.html:189, 414-420` | 7 kolom agregasi, swatch warna konsisten, klik baris filter model |
| `P-25` | Tabel `"Semua run"`, Counter & Paginasi | `ADA-BERUBAH` | `index.html:192, 422-468` | Ditambahkan preset kolom Ringkas (6) / Lengkap (16); tombol +60 baris |
| `L-01` | Header Leaderboard, Rentang & GroupBy | `ADA` | `index.html:197-198, 751` | Pilihan rentang `#lbrng` dan pengelompokan `#lbby` (Model/Workspace) |
| `L-02` | Podium 3 Besar Juara Umum (`#lbpod`) | `ADA` | `index.html:199, 748-753` | Medali emas/perak/perunggu, rumus Borda, 4 metrik, klik filter Pantau |
| `L-03` | Papan Kategori `"Paling banyak bekerja"` | `ADA` | `index.html:735, 754-756` | Top 8 berdasarkan volume run (sukses+gagal+live), tie-breaker ok |
| `L-04` | Papan Kategori `"Uptime kerja nyata"` | `ADA` | `index.html:736, 754-756` | Top 8 waktu kerja sukses+live, subteks waktu terbuang |
| `L-05` | Papan Kategori `"Token terpakai"` | `ADA` | `index.html:737, 754-756` | Top 8 total token, subteks persentase token gagal terbuang |
| `L-06` | Papan Kategori `"Kontribusi"` | `ADA` | `index.html:738, 754-756` | Top 8 tugas selesai, berkas diubah, porsi persentase |
| `L-07` | Tabel `"Klasemen lengkap"` (`#lbtable`) | `ADA` | `index.html:201, 758-759` | 12 kolom peringkat umum dan sub-peringkat kategori |
| `L-08` | Akordeon `"Cara menghitung"` Leaderboard | `ADA` | `index.html:202-209` | Kartu details penjelasan rumus Borda dan definisi papan |
| `K-01` | Judul Halaman Kelola (`#v-kelola > h1`) | `ADA-BERUBAH` | `index.html:213` | Penyesuaian ke komponen `.pghead` dan subjudul `.pgsub` |
| `K-02` | KPI `"Model di rantai"` (`#kkpi` 1) | `ADA` | `index.html:663-664` | Hitungan model unik di semua peran |
| `K-03` | KPI `"Aktif / siap"` (`#kkpi` 2) | `ADA` | `index.html:663-664` | Model rantai berstatus ok/ready dan tidak dimatikan global |
| `K-04` | KPI `"Sedang limit"` (`#kkpi` 3) | `ADA` | `index.html:663-664` | Model rantai yang terkena kuota habis |
| `K-05` | KPI `"Tidak ada di CLI"` (`#kkpi` 4) | `ADA` | `index.html:663-664` | Model rantai yang hilang dari katalog CLI |
| `K-06` | KPI `"Sedang bekerja"` (`#kkpi` 5) | `ADA` | `index.html:663-664` | Total worker sibuk saat ini |
| `K-07` | KPI `"Token hari ini"` (`#kkpi` 6) | `ADA` | `index.html:663-664` | Total token seluruh model hari ini |
| `K-08` | KPI `"Token 7 hari"` (`#kkpi` 7) | `ADA` | `index.html:663-664` | Total token seluruh model 7 hari terakhir |
| `K-09` | KPI `"Token total"` (`#kkpi` 8) | `ADA` | `index.html:663-664` | Akumulasi token sepanjang catatan |
| `K-10` | Bilah Aksi Rantai Worker (`#kmsg`, dll) | `ADA-BERUBAH` | `index.html:215, 686-690, 694` | Bar aksi menjadi sticky di viewport atas saat ada perubahan `dirty` |
| `K-11` | 5 Kartu Peran & Pengelolaan Baris Rantai | `ADA` | `index.html:217, 665-676, 702` | Drag-and-drop urutan, tombol ▲▼, toggle aktif peran, tombol hapus |
| `K-12` | Penambahan Model (Katalog & Manual) | `ADA` | `index.html:674-675, 705-708` | Dropdown katalog CLI dan input manual ber-regex validasi |
| `K-13` | Kontrol Header `"Katalog model"` | `ADA` | `index.html:218-219, 685, 725` | Ringkasan katalog CLI, filter `#kshow`, tombol segarkan katalog |
| `K-14` | Tabel `"Katalog model"` & Saklar Global | `ADA` | `index.html:220, 680-684, 713` | 13 kolom sortable, checkbox `gtog` menonaktifkan model global |
| `C-01` | Header Tab Claude & Pemilih Rentang | `ADA` | `index.html:224-225, 837` | 4 chip rentang waktu (1, 7, 30, 3650) |
| `C-02` | KPI `"Token hari ini"` (`#ckpi` 1) | `ADA` | `index.html:791, 794` | Rumus `ctok = i + cc + o`, sparkline balasan |
| `C-03` | KPI `"Token (rentang)"` (`#ckpi` 2) | `ADA` | `index.html:791, 794` | Total token rentang dan rata-rata harian |
| `C-04` | KPI `"Output"` (`#ckpi` 3) | `ADA` | `index.html:792, 794` | Token output dan rincian thinking |
| `C-05` | KPI `"Cache dibaca"` (`#ckpi` 4) | `ADA` | `index.html:792, 794` | Token cache read dan persentase terhadap input total |
| `C-06` | KPI `"Balasan"` (`#ckpi` 5) | `ADA` | `index.html:793, 794` | Jumlah pesan deduplikasi per message ID |
| `C-07` | KPI `"Sesi"` (`#ckpi` 6) | `ADA` | `index.html:793, 794` | Jumlah sesi unik dan sesi aktif 15 menit |
| `C-08` | KPI `"Subagent"` (`#ckpi` 7) | `ADA` | `index.html:793, 794` | Porsi dan jumlah token dari transkrip subagent |
| `C-09` | Tabel `"Sedang aktif"` (`#clive`) | `ADA` | `index.html:228, 796` | Sesi membalas < 15 menit, indikator dot hijau |
| `C-10` | Panel Komparasi `"Claude vs worker"` | `ADA` | `index.html:229, 798-802` | Batang dua warna proporsi pemakaian token Claude vs worker |
| `C-11` | Grafik Batang Claude & Legenda | `ADA` | `index.html:231, 804-815` | Stacked bar, metrik Token/Output/Pesan, toggle filter legenda |
| `C-12` | Tabel `"Per model"` (`#cmod`) | `ADA-BERUBAH` | `index.html:233, 817-822, 843` | Ditambahkan sort kolom; memiliki bug bubbling mencemari `S.sort.mod` |
| `C-13` | Tabel `"Per proyek"` (`#cproj`) | `ADA-BERUBAH` | `index.html:234, 823-827, 843` | Ditambahkan sort kolom; memiliki bug bubbling mencemari `S.sort.proj` |
| `C-14` | Tabel `"Sesi"` Claude (`#csess`, `#cmore`) | `ADA-BERUBAH` | `index.html:236, 828-836, 843` | Ditambahkan sort kolom; klik sort memicu unhandled TypeError / crash |
| `C-15` | Akordeon `"Cara menghitung"` Claude | `ADA` | `index.html:237-242` | Definisi pembacaan lokal ~/.claude/projects dan deduplikasi pesan |
| `D-01` | Panel Drawer Geser & Tombol Tutup | `ADA` | `index.html:245, 489-516` | Panel kanan, tombol ✕ `#dx`, penutupan via Esc dan tab switch |
| `D-02` | Baris KV Identitas Run | `ADA-BERUBAH` | `index.html:502, 507` | Dibungkus accordion "Identitas", ditambahkan ID run + tombol salin 📋 |
| `D-03` | Baris KV Waktu & Durasi | `ADA-BERUBAH` | `index.html:503, 508` | Dibungkus accordion "Waktu" |
| `D-04` | Baris KV Rincian Token & Laju | `ADA-BERUBAH` | `index.html:504, 509` | Dibungkus accordion "Token", nilai presisi penuh `nf.format` |
| `D-05` | Baris KV Khusus Worker Berjalan | `ADA` | `index.html:504` | 3 baris kondisional: Langkah, Aktivitas terakhir, Laporan awal |
| `D-06` | Baris KV Fallback, Sumber & Folder | `ADA-BERUBAH` | `index.html:502` | Ditempatkan di accordion Identitas, tombol salin folder path 📋 |
| `D-07` | Seksi `"Rantai worker"` (`#dd` 1) | `ADA-BERUBAH` | `index.html:513-514` | Dibungkus komponen `<details class="ddet">` |
| `D-08` | Seksi `"Log model"` (`#dd` 2) | `ADA-BERUBAH` | `index.html:514` | Dibungkus komponen `<details class="ddet">` |
| `D-09` | Seksi `"Selesai (Done)"` (`#dd` 3) | `ADA-BERUBAH` | `index.html:514` | Dibungkus komponen `<details class="ddet" open>` |
| `D-10` | Seksi `"Berkas diubah"` (`#dd` 4) | `ADA-BERUBAH` | `index.html:514` | Dibungkus komponen `<details class="ddet" open>` |
| `D-11` | Seksi `"Verifikasi"` (`#dd` 5) | `ADA-BERUBAH` | `index.html:514` | Dibungkus komponen `<details class="ddet">` |
| `D-12` | Seksi `"Skill dipakai"` (`#dd` 6) | `ADA-BERUBAH` | `index.html:514` | Dibungkus komponen `<details class="ddet">` |
| `D-13` | Seksi `"Masalah / asumsi"` (`#dd` 7) | `ADA-BERUBAH` | `index.html:510-515` | Dibungkus komponen `<details class="ddet">`, penanganan state kosong/galat |
| `D-14` | Penyegaran Otomatis Drawer (`refreshDrawer`) | `ADA` | `index.html:638-640` | Refresh setiap 3s saat live, mempertahankan scroll, refresh saat selesai |
| `B-01` | Persistensi Preferensi (`localStorage["wd"]`) | `ADA` | `index.html:281-283` | State filter, metrik, sort tersimpan dan dipulihkan; dibungkus try/catch |
| `B-02` | Persistensi Ciutkan Sidebar (`"wd-side"`) | `ADA` | `index.html:775, 777` | Kunci terpisah `"wd-side"`, memulihkan class `collapsed` |
| `B-03` | Hash Routing Antar-Tab | `ADA` | `index.html:728, 846` | Route hash `#pantau`, `#leaderboard`, `#kelola`, `#claude` |
| `B-04` | Aliran Realtime Server-Sent Events | `ADA` | `index.html:630-634` | Penanganan 5 event SSE: runs, live, chain, limits, claude |
| `B-05` | Perilaku Jeda Pembaruan (`paused`) | `ADA` | `index.html:570, 613, 630` | Memutus koneksi stream, status Dijeda, pemulihan instan saat dilepas |
| `B-06` | Fallback Polling 5 Detik saat Terputus | `ADA` | `index.html:641, 774` | Polling aktif hanya saat `!rtOn && !document.hidden && !paused` |
| `B-07` | Pemutusan Stream Tab Tersembunyi | `ADA` | `index.html:642` | Listener `visibilitychange` memutus SSE untuk menghemat sumber daya |
| `B-08` | Proteksi `beforeunload` Tab Kelola | `ADA` | `index.html:727` | Peringatan reload jika `dirty === true` |
| `B-09` | Detak Jam Lokal 1 Detik untuk Elemen Live | `ADA` | `index.html:643` | Perhitungan selisih detik di client tanpa request jaringan |
| `B-10` | Pewarnaan Ambang (Threshold Coloring) | `ADA` | `index.html:43, 100-106, 368` | Warna ok/warn/bad pada status, waktu idle, dan sisa kuota |
| `B-11` | Logika & Label `"Sedang limit"` | `ADA` | `index.html:617-619, 655-658` | Deteksi kuota agy (bucket) dan opencode (error run terakhir) |
| `B-12` | Sistem Tooltip Mengambang (`#tip`, `data-tip`) | `ADA-BERUBAH` | `index.html:245, 328-336` | Posisi `#tip` diperbaiki ke luar `#drawer`; temuan celah keamanan DOM XSS |
| `B-13` | Pemformatan Angka, Durasi, Waktu, `CODE`, `PAL` | `ADA` | `index.html:270-280` | `fn()`, `fd()`, `ago()`, peta nama sandi `CODE`, palet warna konsisten |
| `B-14` | Scroll Horizontal, Tema Gelap & Mobile | `ADA` | `index.html:5-6, 120-130, 637` | `renderKeep()` melestarikan scrollLeft; tema gelap OS; layout responsive |
