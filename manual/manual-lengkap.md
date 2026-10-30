# Manual lengkap

## 1. Gambaran umum
Dasbor membaca catatan yang ditinggalkan `worker.sh` dan menampilkannya sebagai satu halaman web. Tidak ada database, tidak ada akun, dan tidak ada data yang keluar dari komputermu: server hanya mendengarkan `127.0.0.1`.

```
worker.sh ──(tiap link rantai: start/end)──> ~/.claude/worker-state/ledger.jsonl ─┐
Arsip Obsidian  Claude Sessions/Workers/<proyek>/*.md ───────────────────────────┼─> server.ts ─> index.html
<workdir>/.agy/results/<task>.{raw.json,summary.json,chain.log} ─────────────────┘
```

Stack: **Bun** (runtime) + satu berkas server + satu berkas HTML. Tanpa dependensi dan tanpa langkah build.

## 2. Istilah
| Istilah | Arti |
|---|---|
| **Run** | Satu eksekusi satu model pada satu task. Kalau rantai berpindah model, tiap model dihitung sebagai run sendiri. |
| **Token** | Total token yang dilaporkan worker: input + output. Token *thinking* sudah termasuk di output. |
| **Cache dibaca** | Token yang dibaca dari cache model. **Tidak** masuk ke angka total token. |
| **Uptime** | Lama waktu ada minimal satu worker aktif. Worker paralel dihitung **sekali**. |
| **Waktu kerja** | Jumlah durasi semua worker. Kalau tiga worker jalan bersamaan 10 menit, uptime 10 menit, waktu kerja 30 menit. |
| **Laju** | Token per menit waktu kerja. |
| **Fallback** | Langkah rantai yang gagal lalu dilanjutkan model berikutnya (dihitung dari `chain.log`). |
| **Sukses** | Persentase run berstatus `SUCCESS`. |

Nama kode model: Forge = DeepSeek, Warden = GLM, Pixel = MiMo, Iris/Oracle = Nemotron, Vanguard = Sonnet, Ember = Gemini.

## 2b. Sidebar
Navigasi ada di sidebar kiri: **Pantau** (grafik dan tabel pemakaian), **Leaderboard** (peringkat, bagian 4c), **Kelola** (atur rantai worker, lihat bagian 4b), dan **Claude** (token Claude Code sendiri, bagian 4d). Di bagian bawah ada lencana **N aktif** (jumlah worker yang sedang berjalan) dan tombol ‹ untuk menciutkan sidebar jadi ikon saja; pilihanmu diingat browser. Alamat `#pantau` / `#leaderboard` / `#kelola` membuka tab langsung. Di layar sempit (di bawah 820 px) sidebar berubah menjadi bilah di atas halaman.

## 2c. Realtime
Halaman tidak lagi menarik data tiap beberapa detik. Server memeriksa perubahan tiap **1 detik** dan mendorong hasilnya lewat Server-Sent Events (`/api/stream`), jadi angka berubah hampir seketika:
- **`live`**: daftar worker yang sedang berjalan (kecil, ikut berubah tiap worker bergerak).
- **`runs`**: riwayat run; hanya dikirim saat ada run baru atau selesai.
- **`chain`**: rantai dan status model untuk tab Kelola.

Untuk worker yang sedang berjalan, dasbor membaca berkas hasilnya langsung:
- **Token sementara, rincian input/output/cache, dan jumlah langkah**: tersedia untuk model opencode (log kejadiannya ditulis selama bekerja). Untuk model Antigravity (agy) angka token baru diketahui saat run selesai, jadi kolomnya "-".
- **Aktivitas**: kapan berkas hasil worker terakhir berubah. Kuning bila tenang lebih dari 5 menit, merah lebih dari 10 menit (kemungkinan macet; opencode dimatikan otomatis di 10 menit tanpa aktivitas).
- Kartu "Token hari ini" ikut menambahkan token yang masih berjalan (`+N berjalan`).
- Panel detail run yang sedang berjalan diperbarui tiap 3 detik.

Indikator di sidebar menunjukkan status: **Realtime** (hijau), **Terputus** (merah; halaman otomatis mencoba sambung lagi dan sementara memakai pengambilan tiap 5 detik), atau **Dijeda** (tombol ⏸). Tab yang tersembunyi memutus aliran, jadi tidak menahan server tetap hidup; saat tab dibuka lagi, aliran tersambung kembali dan data langsung segar.

## 3. Bar atas
- **Rentang**: Hari ini, 7 hari, 30 hari, Semua. "7 hari" berarti hari ini ditambah 6 hari ke belakang, dihitung dari tengah malam.
- **Dropdown** workspace, model, status, dan kotak **Cari task** (mencari di nama task, workspace, dan model).
- **Chip filter aktif** muncul di bawahnya; klik untuk menghapus satu filter.
- **⏸ / ▶** menjeda atau melanjutkan pembaruan otomatis (tiap 5 detik).
- **CSV** mengunduh semua run (tanpa filter) untuk dibuka di spreadsheet.
- Lencana **N aktif** menunjukkan jumlah worker yang sedang berjalan.
- Filter dan pilihan metrik tersimpan di browser dan dipakai lagi saat halaman dibuka ulang.

## 4. Panel

> **Bahasa.** Tombol `EN`/`ID` di sidebar mengganti antarmuka antara Indonesia dan Inggris (pilihan diingat lewat cookie `wdlang`). Manual ini memakai istilah Indonesia.

### Kartu ringkasan
Token dan uptime hari ini, token dan uptime pada rentang (dengan rata-rata per hari), waktu kerja, jumlah run dan yang gagal, persen sukses, laju, durasi rata-rata (dan terlama), serta jumlah fallback. Sparkline di beberapa kartu menunjukkan tren per hari. Semua kartu ikut filter, kecuali kartu "hari ini" yang hanya ikut filter workspace dan model.

### Sedang berjalan
Worker yang sudah tercatat mulai tetapi belum selesai: workspace, slot (mis. FE2), task, model, peran, jam mulai, dan stopwatch yang berjalan tiap detik. Catatan "mulai" tanpa "selesai" yang lebih tua dari 3 jam dianggap mati dan tidak ditampilkan.

### Per hari
Grafik batang per hari. Tombol **Token / Uptime / Run** mengganti ukurannya. Token dan Run dipecah per model; klik nama model di legenda untuk menyembunyikannya. Arahkan kursor ke batang untuk angka rinci. Klik batang untuk memfilter ke hari itu; klik lagi untuk melepas.

Token dihitung pada hari **selesainya** run.

### Aktivitas per jam
Baris = tanggal (14 hari terakhir yang ada datanya), kolom = jam 0 sampai 23. Makin pekat biru, makin banyak menit aktif pada jam itu. Angka di kanan adalah uptime hari itu. Klik tanggal untuk memfilter hari tersebut.

### Timeline
Pilih tanggal di kanan atas. Tiap run adalah satu batang pada sumbu jam; run yang tumpang tindih dipecah ke baris berbeda. Warna = model. Batang pucat = run tidak sukses. Batang bergaris = masih berjalan. Klik batang untuk membuka detail.

### Komposisi token
Proporsi input, output, thinking, dan cache dibaca untuk run yang tersaring. Hanya run yang punya rincian token yang dihitung; jumlahnya ditulis di bawah panel.

### Masalah dan fallback
Dua belas run terbaru yang tidak berstatus SUCCESS atau pernah memicu fallback. Kuning = sukses tetapi ada fallback; merah = gagal.

### Per workspace dan Per model
Token, rincian input/output, uptime, jumlah run, persen sukses, dan rata-rata token per run. Klik judul kolom untuk mengurutkan; klik baris untuk memfilter ke workspace atau model itu.

### Semua run
Tabel run (40 baris awal; tombol "Tampilkan lebih banyak" menambah). Kolom: waktu selesai, workspace, task, model, status, token, input, output, durasi, token per menit, jumlah fallback. Semua kolom bisa diurutkan.

### Panel detail run
Klik run mana saja. Isinya: metrik lengkap (waktu mulai/selesai, durasi, token, rincian, laju, fallback, folder kerja, sumber data) dan, bila ada di folder hasil worker, **rantai worker** (`chain.log`), log model, ringkasan *Done*, berkas yang diubah, verifikasi, skill yang dipakai, dan masalah/asumsi. Tutup dengan tombol ✕ atau `Esc`.

## 4b. Tab Kelola (rantai worker)
Tab **Kelola** di sidebar mengatur model mana yang masuk ke rantai tiap peran, dan menunjukkan kondisi serta pemakaian tiap model.

**Cara kerja.** Pengaturan disimpan di `~/.claude/worker-state/chain.json`. Tiap kali `worker.sh` memulai task, ia membaca berkas itu dan memakai daftar untuk perannya. Kalau berkas hilang, rusak, atau kosong untuk peran itu, `worker.sh` memakai daftar bawaan di dalam skripnya. `WK_CHAIN` (env) tetap menang, dan `WK_AUTHOR` tetap memindahkan model penulis kode ke urutan terakhir untuk auditor. Perubahan berlaku untuk **task berikutnya**; worker yang sedang jalan tidak berubah.

**Rantai per peran** (Backend, Frontend, Design, QA, Auditor):
- Seret baris, atau pakai ▲ ▼, untuk mengubah urutan. Paling atas dicoba dulu.
- Centang/hapus centang untuk mengaktifkan model di peran itu saja.
- ✕ mengeluarkan model dari rantai. **+ Tambah model** menampilkan model yang tersedia di CLI (belum ada di peran itu); **Ketik manual** menerima `oc:<model>` atau `agy:<model>`.
- Baris "Urutan efektif" menunjukkan urutan yang benar-benar akan dipakai. Tiap peran wajib punya minimal satu model aktif, kalau tidak, tombol Simpan ditolak oleh server.
- **Simpan** menulis berkas (atomik; salinan lama masuk ke `~/.claude/worker-state/chain.history/`, 20 terakhir). **Batalkan** membuang perubahan yang belum disimpan. **Kembalikan default** memuat urutan bawaan (belum diterapkan sampai kamu klik Simpan).
- Bila berkas diubah dari tempat lain (mis. oleh Claude PM) saat kamu mengedit, Simpan ditolak dengan pesan "Muat ulang dulu" supaya tidak saling menimpa.

**Katalog model.** Daftar diambil langsung dari `agy models` dan `opencode models` (cache 30 menit dan hanya dibaca saat ada halaman terbuka; tombol **Segarkan katalog** memaksa baca ulang). Kolom: saklar **Aktif** (mematikan model di semua peran sekaligus, tanpa menghapusnya dari urutan), penyedia, status, peran yang memakainya, token total / 7 hari / hari ini, jumlah run, persen sukses, rata-rata token per run, waktu kerja, dan kapan terakhir dipakai. Semua kolom bisa diurutkan; filter "Semua / Hanya di rantai / Pernah dipakai".

**Arti status.**
| Status | Arti |
|---|---|
| Aktif | Ada run sukses dalam 7 hari terakhir |
| Siap | Ada di CLI tetapi belum ada run sukses dalam 7 hari (atau belum pernah dipakai) |
| Kuota habis | Terdeteksi pesan batas kuota **setelah** run sukses terakhir (dalam 12 jam), atau Sonnet masih berstatus habis menurut `sonnet-exhausted-until`. Ini dugaan dari pesan error, bukan angka kuota resmi |
| Tidak ada di CLI | Model ada di konfigurasi tetapi tidak muncul di daftar CLI |
| Dimatikan | Dimatikan lewat saklar Aktif di katalog |
| bekerja ×N | Ada N worker yang sedang memakai model itu |

Dasbor **tidak bisa** melihat sisa kuota sebenarnya; penyedia tidak menyediakannya lewat CLI. Deteksi "kuota habis" hanya mulai tercatat untuk run setelah fitur ini dipasang (peristiwa `quota` di ledger).

**Keamanan.** Karena tab ini menulis berkas, server menolak permintaan tulis yang bukan dari halaman dasbor sendiri (host harus `127.0.0.1`/`localhost`, header `x-wd`, tipe JSON, dan `Origin` yang cocok). Halaman web lain di browsermu tidak bisa mengubah rantai.

## 4c. Leaderboard
Tab **Leaderboard** meranking model (atau workspace, tombol di kanan atas) pada rentang waktu yang dipilih (Hari ini / 7 hari / 30 hari / Semua). Ikut realtime: peserta yang sedang bekerja diberi titik hijau berkedip dan angkanya naik selagi bekerja.

**Juara umum** (podium 3 teratas) menjumlahkan skor dari empat papan di bawahnya:
| Papan | Yang diukur | Catatan |
|---|---|---|
| Paling banyak bekerja | Jumlah run | Termasuk gagal dan yang sedang berjalan |
| Uptime kerja nyata | Gabungan waktu run **sukses** + run yang sedang berjalan | Run paralel milik peserta yang sama dihitung sekali. Waktu di run gagal/timeout/error **tidak** dihitung dan ditampilkan sebagai "terbuang" |
| Token terpakai | Total token, termasuk di run gagal | Persen terbuang di run gagal ditampilkan |
| Kontribusi | Jumlah tugas selesai (run sukses) | Pelengkap: jumlah berkas yang dilaporkan diubah (dari bagian "Files changed" di laporan worker) dan persen dari semua tugas; berkas dipakai sebagai pembeda bila seri |

Skor gabungan: peringkat 1 di satu papan mendapat poin sebanyak jumlah peserta, peringkat berikutnya berkurang satu, lalu keempat papan dijumlahkan. Di bawah papan ada **Klasemen lengkap** (semua metrik, dengan peringkat di tiap kolom, token per tugas, persen sukses, serta waktu dan token terbuang). Klik peserta mana saja untuk membuka Pantau yang sudah difilter ke peserta itu.

Keterbatasan: jumlah berkas adalah apa yang dilaporkan worker, bukan hasil `git diff`, jadi sekadar perkiraan seberapa besar pekerjaannya. Token run Antigravity yang sedang berjalan baru terhitung saat run selesai.

## 4d. Tab Claude (token Claude Code sendiri)
Menampilkan pemakaian token sesi Claude Code (sesi PM dan subagent seperti `worker-relay`), dibaca dari catatan sesi di `~/.claude/projects` (folder lain: variabel `WD_CLAUDE`). Hanya angka yang dibaca: token, model, waktu, nama folder proyek, dan judul sesi; isi percakapan tidak disimpan maupun dikirim.
- **Kartu**: token hari ini dan rentang, output (termasuk thinking), cache dibaca, jumlah balasan, jumlah sesi, porsi subagent.
- **Sedang aktif**: sesi yang menulis balasan dalam 15 menit terakhir (titik hijau berkedip bila kurang dari semenit).
- **Claude vs worker**: perbandingan token Claude dengan token worker pada rentang yang sama.
- **Per hari** (per model; klik legenda untuk menyembunyikan), tabel **Per model**, **Per proyek**, dan **Sesi** (judul sesi, mulai, terakhir, token, subagent).
- **Token** = input baru + input yang ditulis ke cache + output. Cache dibaca dihitung terpisah (sebagian besar konteks dibaca ulang dari cache tiap balasan). Satu balasan dihitung sekali per ID pesan.
- Ini hitungan token, bukan biaya dan bukan sisa jatah paket.
- Data masuk realtime lewat event `claude` (hanya byte baru yang dibaca tiap detik).

## 4e. Pintasan, pencarian, dan tampilan (rombak 30 Okt 2026)
- **Pintasan keyboard**: `g p` Pantau, `g l` Leaderboard, `g k` Kelola, `g c` Claude (dua tombol dalam 1 detik), `/` ke kotak cari, `?` daftar pintasan, `Esc` menutup panel/drawer. Tidak aktif saat mengetik di kolom isian.
- **Pencarian berkunci** di kotak cari Pantau: kata bebas (task, workspace, model) atau `kunci:nilai` (`model`, `status`, `project`, `task`, `role`), dipisah spasi, cocok sebagian tanpa peduli huruf besar. Contoh: `model:glm status:failed`. Tiap kunci muncul sebagai chip yang bisa dihapus.
- **Kartu ringkasan yang bisa diklik**: kartu Run menyaring tabel ke run yang bukan SUCCESS (chip "bukan SUCCESS"), kartu Sukses ke SUCCESS. Tiap kartu punya tooltip berisi rumusnya (arahkan kursor atau fokuskan dengan Tab).
- **Kartu bisa dilipat** (klik judul kartu atau tombol panah); keadaan lipat diingat di peramban (`wd-fold`). Semua isi tetap dirender, hanya disembunyikan.
- **Status** selalu ikon + teks: `● RUNNING`, `✓ SUCCESS`, `✕ FAILED`, `! LIMIT`, `○ READY`, `– OFF`. Baris status di atas Pantau meringkas keadaan (berjalan, limit, selesai hari ini, gagal, token hari ini) mengikuti filter workspace/model.
- **Tabel Semua run**: preset kolom **Ringkas** (6 kolom) atau **Lengkap** (16 kolom, bawaan: ditambah peran, slot, thinking, cache dibaca, berkas diubah). Tombol **CSV** mengekspor semua run, **CSV tersaring** hanya yang sesuai filter aktif.
- **Panel detail run**: ringkasan satu baris, lalu bagian Identitas / Waktu / Token (terbuka) dan rincian worker (Rantai, Log model, Done, Berkas diubah, Verifikasi, Skill, Masalah; Done dan Berkas diubah terbuka bawaan). Tombol salin untuk ID dan folder.
- **Kelola**: bar Simpan/Batalkan menempel di atas halaman selama ada perubahan yang belum disimpan.
- **Tema bento monokrom (30 Okt 2026, acuan shadcnblocks dashboard35)**: semua tab memakai sudut persegi, garis tipis 1px, font mono, kartu dengan kotak ikon + judul (+ subjudul di Pantau), sub-tile bergaris diagonal, dan warna hanya untuk data/status. Pantau: strip 10 KPI (5 kolom) dengan badge selisih, grafik Per hari mode Banding (periode sekarang hitam vs sebelumnya abu, angka total besar + selisih), Batang atau Area; Funnel run (semua run, SUCCESS, tanpa fallback); Run terbaru (klik membuka detail); donat komposisi token; kuota penyedia sebagai sub-tile. Mode terang dan gelap mengikuti sistem.
- **Tema referensi (30 Okt 2026)**: kartu putih beraksen ungu (terang) dan versi gelapnya; kartu ringkasan punya badge selisih ▲/▼ "vs kemarin" (kartu hari ini) atau "vs periode sebelumnya" (rentang sama panjang tepat sebelum rentang aktif; "tanpa pembanding" untuk Semua). Hijau/merah hanya untuk metrik yang punya arah baik/buruk (Sukses, Fallback). Grafik Per hari bisa Batang atau Area (lencana nilai di puncak dan hari terakhir). Komposisi token berupa donat dengan total di tengah. Heatmap punya legenda Low-Peak (60 mnt). Kolom OK di tabel Per workspace/Per model: ≥80% Optimal, 50-79% Stable, <50% Warning.
- **Tabel Claude** (Sesi / Model / Proyek) dan katalog model di Kelola bisa diurutkan dari header kolom.

## 4f. Performa
Dasbor dirancang ringan. Ukuran dengan `./bench.sh [detik]` (memulai instance terpisah di port 8799 dan mencatat RSS dan CPU server: tanpa halaman, satu halaman terbuka, setelah memanggil API):
- Server tanpa halaman terbuka: tidak ada timer tetap; hanya cek idle (maksimal tiap 30 detik, membaca ledger hanya bila berubah).
- Muatan hanya dihitung ulang bila sumbernya berubah (cap waktu berkas dan counter versi), tidak tiap detik.
- Transkrip Claude dibaca per potongan 1 MiB dan hasil parsingnya disimpan di `~/.claude/worker-state/claude-cache.json`; restart hanya membaca byte baru. Transkrip yang dihapus Claude Code tetap terhitung (riwayat tidak hilang). Hapus berkas cache itu untuk memaksa baca ulang dari nol.
- Kuota penyedia (`agy -p /usage`, `claude -p /usage`) dibaca paling sering tiap 15 menit, berurutan (tidak paralel), saat tombol **Perbarui** ditekan, atau ketika worker baru saja kena limit.
- Di peramban, penulisan DOM yang isinya tidak berubah dilewati dan bar live di timeline diperbarui tiap 30 detik (angka durasi/aktivitas tetap tiap detik).

## 5. Sumber data dan keakuratannya
| Sumber | Dipakai untuk | Ketepatan waktu |
|---|---|---|
| `~/.claude/worker-state/ledger.jsonl` | Run baru dan status "sedang berjalan" | Akurat sampai detik |
| Arsip Obsidian `Claude Sessions/Workers/` | Riwayat sebelum ledger ada | Hanya tanggal; jam mulai diperkirakan dari waktu berkas |
| `<workdir>/.agy/results/*` | Rincian token dan fallback | Mengikuti run terkait |
| `~/.claude/projects/**/*.jsonl` | Tab Claude (token Claude Code sendiri) | Akurat sampai detik |

Bila satu run ada di ledger dan di arsip, yang dipakai adalah ledger. Heatmap dan timeline untuk hari-hari lama karena itu hanya perkiraan; untuk run baru sudah tepat.

Token Claude Code sendiri (termasuk Haiku milik `worker-relay`) tidak ada di Pantau dan Leaderboard; itu ada di tab **Claude**.

## 6. Otomatisasi (systemd)
Tiga berkas di `~/.config/systemd/user/`:
- `worker-dashboard.service`: menjalankan `bun server.ts 8765`. Aktif tiap login. `Restart=on-failure`, jadi berhenti normal (idle) tidak dihidupkan lagi oleh systemd sendiri.
- `worker-dashboard.path`: memantau `ledger.jsonl`. Tiap kali berkas itu ditulis `worker.sh`, service dinyalakan.
- Matinya dasbor diatur di `server.ts` lewat satu timer adaptif: tanpa halaman terbuka server hanya memeriksa apakah ada worker aktif (membaca ledger yang kecil, hanya bila berkasnya berubah; paling jarang tiap 30 detik); dengan halaman terbuka tiap 1 detik (ada worker berjalan) atau 2 detik. Selama ada worker aktif atau ada halaman terbuka dan terlihat, hitungan 10 menit terus di-reset; setelah keduanya tiada selama 10 menit penuh, server keluar dengan kode 0. Hitungan itu mulai dari saat worker terakhir selesai atau halaman terakhir ditutup/disembunyikan.

Mengubah batas idle: tambahkan `Environment=IDLE_MIN=20` lewat `systemctl --user edit worker-dashboard.service`, lalu restart service. Tab dasbor yang tersembunyi berhenti memuat data sehingga tidak menahan server tetap hidup.

Perintah berguna:
```
systemctl --user status worker-dashboard          # status
systemctl --user restart worker-dashboard         # mulai ulang
journalctl --user -u worker-dashboard -n 50       # log
```

Service hanya berjalan setelah kamu login (`Linger=no`). Itu cukup, karena worker hanya bisa dipakai setelah login.

## 7. Perubahan di worker.sh
`~/.claude/scripts/worker.sh` memiliki fungsi `led()` yang menulis satu baris ke ledger saat tiap model mulai dan selesai (waktu, workspace, folder, task, model, peran, slot, status, token, durasi, rincian token) dan peristiwa `quota` bila sebuah link gagal karena batas kuota. `worker.sh` juga membaca `chain.json` (lihat bagian 4b); cadangan sebelum perubahan itu: `worker.sh.bak-config`. Fungsi ini aman-gagal: kalau penulisan ledger error, rantai worker tetap jalan. Cadangan versi sebelum perubahan: `worker.sh.bak-ledger`.

Hati-hati saat mengedit `worker.sh` ketika ada worker berjalan: bash membaca skrip sambil jalan, jadi mengubah isinya di tempat dapat merusak run yang sedang berlangsung. Gantilah berkas dengan `mv` (berkas baru), bukan menimpanya.

## 8. API (localhost saja)
| Alamat | Keluaran |
|---|---|
| `/` | Halaman dasbor |
| `/api/data` | JSON: `runs[]`, `live[]`, `quotas[]`, `now` (sekali ambil) |
| `/api/stream` | Aliran realtime (SSE): event `runs`, `live`, `chain`, `claude` |
| `/api/claude` | JSON token Claude Code: `rows[]` (per hari, sesi, model) dan `sessions[]` |
| `/api/run?id=<id>` | Rincian satu run (rantai, log, ringkasan laporan) |
| `/api/export.csv` | Semua run dalam CSV |
| `GET /api/chain` | Konfigurasi rantai, katalog, status dan pemakaian tiap model |
| `PUT /api/chain` | Simpan rantai (`roles`, `disabled`, `rev`); butuh header `x-wd: 1` dan JSON |
| `POST /api/chain/catalog` | Baca ulang katalog dari `agy models` dan `opencode models` |

## 9. Struktur proyek
```
worker_dashoard/
├── run.sh          # peluncur manual: ./run.sh [port]
├── server.ts       # server Bun: pembaca data, API, idle shutdown
├── bench.sh        # ukur RSS dan CPU server
├── tools/          # check-html.ts (cek statis index.html), check-en.ts (sisa kata Indonesia di mode EN)
├── index.html      # seluruh antarmuka (HTML + CSS + JS + grafik SVG)
└── manual/         # dokumen ini
```
Data berat (ledger, arsip, rincian token) hanya dihitung ulang bila berkas sumbernya berubah; data worker aktif dibaca ulang tiap detik.

Mengubah `index.html` langsung terlihat setelah halaman dimuat ulang. Mengubah `server.ts` butuh `systemctl --user restart worker-dashboard`.
