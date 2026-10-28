# Worker Dashboard

Dasbor lokal untuk memantau dan mengelola **worker**: model AI yang mengerjakan task di banyak workspace lewat rantai model (Antigravity `agy` dan opencode). Dasbor menjawab pertanyaan seperti: *berapa token yang sudah terpakai hari ini, berapa lama worker benar-benar bekerja, model mana yang paling berguna, dan model mana yang sedang bisa dipakai.*

Realtime, tanpa dependensi, tanpa langkah build: satu server [Bun](https://bun.sh) dan satu berkas HTML (grafik SVG buatan sendiri). Hanya mendengarkan `127.0.0.1`, jadi data tidak keluar dari komputer.

## Daftar isi
- [Fitur](#fitur)
- [Cara kerja](#cara-kerja)
- [Persyaratan](#persyaratan)
- [Menjalankan](#menjalankan)
- [Konfigurasi](#konfigurasi)
- [Sumber data](#sumber-data)
- [Tab Pantau](#tab-pantau)
- [Tab Leaderboard](#tab-leaderboard)
- [Tab Kelola](#tab-kelola)
- [Realtime](#realtime)
- [Nyala otomatis dan mati saat idle](#nyala-otomatis-dan-mati-saat-idle)
- [API](#api)
- [Keamanan](#keamanan)
- [Batasan](#batasan)
- [Struktur proyek](#struktur-proyek)
- [Pemecahan masalah](#pemecahan-masalah)
- [Pengembangan](#pengembangan)
- [Dokumentasi lain](#dokumentasi-lain)

## Fitur

| Tab | Untuk apa |
|---|---|
| **Pantau** | Token dan uptime hari ini dan per rentang, worker yang sedang berjalan (token sementara, langkah, aktivitas), grafik per hari per model, heatmap jam aktif, timeline, komposisi token, daftar masalah dan fallback, tabel per workspace/model/run, panel detail per run, ekspor CSV |
| **Leaderboard** | Peringkat model atau workspace pada empat papan (paling banyak bekerja, uptime kerja nyata, token, kontribusi) dan juara umum |
| **Kelola** | Atur urutan dan aktif/mati model di rantai tiap peran, lihat status dan pemakaian tiap model, katalog model dari CLI |

Selain itu:
- **Realtime**: server mendorong perubahan lewat Server-Sent Events, jeda sekitar 1 detik.
- **Nyala otomatis dan mati sendiri** lewat unit systemd: tidak perlu mengingat menjalankannya.
- **Sidebar** yang bisa diciutkan, tema terang/gelap otomatis mengikuti sistem, dan tata letak yang menyesuaikan layar sempit.
- Filter (rentang, workspace, model, status, pencarian task) tersimpan di browser.

## Cara kerja

```
worker.sh ──(start/end/quota tiap link rantai)──> ledger.jsonl ─┐
arsip catatan worker (opsional, riwayat) ───────────────────────┼─> server.ts ──SSE/JSON──> index.html
<workdir>/.agy/results/* (token, chain.log, report) ────────────┘        ▲
                                                                         │ baca/tulis
chain.json  <────────────── tab Kelola ──────────────────────────────────┘
   └─ dibaca worker.sh di awal tiap task
```

Dasbor **tidak menjalankan worker**. Ia membaca catatan yang ditinggalkan skrip worker, dan (lewat tab Kelola) menulis satu berkas konfigurasi rantai yang dibaca skrip itu. Data berat (ledger, arsip, rincian token) hanya dihitung ulang bila berkas sumbernya berubah; data worker yang sedang berjalan dibaca ulang tiap detik.

## Persyaratan
- [Bun](https://bun.sh) (Linux; dikembangkan di Arch/CachyOS).
- Skrip worker yang menulis ledger (lihat [integration/README.md](integration/README.md)). Tanpa ledger, dasbor tetap jalan tetapi hanya menampilkan riwayat dari arsip bila ada.
- Opsional: CLI `agy` dan `opencode` agar katalog model di tab Kelola terisi; systemd pengguna untuk nyala otomatis.

## Menjalankan

```
git clone https://github.com/theodhorex/worker-dashboard.git
cd worker-dashboard
./run.sh            # http://127.0.0.1:8765
./run.sh 9000       # port lain
```

Buka alamat itu di browser. Alamat langsung ke tab: `#pantau`, `#leaderboard`, `#kelola`.

## Konfigurasi

| Pengaturan | Default | Keterangan |
|---|---|---|
| Argumen port (`./run.sh 9000`) atau env `PORT` | `8765` | Port server (hanya `127.0.0.1`) |
| `IDLE_MIN` | `10` | Menit tanpa halaman terbuka dan tanpa worker sebelum server mati sendiri |
| `WD_ARCHIVE` | `~/Documents/dev/obsidian_vault/theo_vault/Claude Sessions/Workers` | Folder arsip catatan worker (riwayat). Bila tidak ada, bagian riwayat kosong |

Jalur tetap (di bawah `~/.claude/worker-state/`): `ledger.jsonl`, `chain.json`, `chain.history/`, dan `sonnet-exhausted-until`. Katalog model memanggil `~/.local/bin/agy` dan `~/.bun/bin/opencode`. Ubah konstanta di awal `server.ts` bila lokasimu berbeda.

## Sumber data

| Sumber | Dipakai untuk | Ketepatan waktu |
|---|---|---|
| `~/.claude/worker-state/ledger.jsonl` | Run baru, status "sedang berjalan", peristiwa kuota | Akurat sampai detik |
| Arsip catatan worker (`WD_ARCHIVE`) | Riwayat sebelum ledger ada | Hanya tanggal; jam mulai diperkirakan dari waktu berkas |
| `<workdir>/.agy/results/*` | Rincian token (input/output/thinking/cache), `chain.log` (fallback), `report.md` (berkas diubah, ringkasan), `raw.json` (token sementara model opencode) | Mengikuti run terkait |

Bila satu run ada di ledger dan di arsip, yang dipakai adalah ledger. Format ledger dan `chain.json` ada di [integration/README.md](integration/README.md).

Yang **tidak** tercatat: token sesi Claude Code biasa dan token perantara (relay) yang memanggil worker.

## Tab Pantau

**Kartu ringkasan**: token dan uptime hari ini; token, uptime, dan rata-rata per hari pada rentang; waktu kerja; jumlah run dan yang gagal; persen sukses; laju (token per menit kerja); durasi rata-rata dan terlama; jumlah fallback. Sparkline menunjukkan tren harian.

**Sedang berjalan**: workspace, slot, task, model, peran, jam mulai, stopwatch, serta token sementara, jumlah langkah, dan waktu aktivitas terakhir (kuning bila tenang lebih dari 5 menit, merah lebih dari 10 menit).

**Per hari**: batang bertumpuk per model; ganti ukuran antara Token, Uptime, dan Run; klik legenda untuk menyembunyikan model; klik batang untuk memfilter ke hari itu.

**Aktivitas per jam**: heatmap 24 jam × 14 hari berisi menit aktif.

**Timeline**: run pada satu hari sebagai batang waktu; warna = model, pucat = tidak sukses, bergaris = masih berjalan.

**Komposisi token**: input, output, thinking, dan cache dibaca. **Masalah dan fallback**: run gagal atau yang berpindah model.

**Tabel** per workspace, per model, dan semua run (dapat diurutkan, klik baris untuk memfilter). **Panel detail run** menampilkan metrik lengkap, rantai worker (`chain.log`), berkas yang diubah, verifikasi, dan skill yang dipakai; run yang sedang berjalan diperbarui tiap 3 detik.

### Istilah
| Istilah | Arti |
|---|---|
| Run | Satu eksekusi satu model pada satu task. Bila rantai berpindah model, tiap model dihitung sebagai run sendiri |
| Token | Input + output yang dilaporkan worker (thinking sudah termasuk output). Cache dibaca **tidak** masuk total |
| Uptime | Lama waktu ada minimal satu worker aktif; worker paralel dihitung sekali |
| Waktu kerja | Jumlah durasi semua worker |
| Fallback | Langkah rantai yang gagal lalu dilanjutkan model berikutnya |

## Tab Leaderboard

Meranking **model** atau **workspace** pada rentang Hari ini / 7 hari / 30 hari / Semua. Klik peserta untuk membuka Pantau yang sudah terfilter.

| Papan | Yang diukur |
|---|---|
| Paling banyak bekerja | Jumlah run (termasuk gagal dan yang berjalan) |
| Uptime kerja nyata | Gabungan waktu run **sukses** + run yang sedang berjalan; waktu di run gagal/timeout/error ditampilkan terpisah sebagai "terbuang" |
| Token terpakai | Semua token, termasuk di run gagal (persen terbuang ditampilkan) |
| Kontribusi | Jumlah tugas selesai (run sukses); jumlah berkas yang dilaporkan diubah sebagai pelengkap dan pembeda bila seri |

**Juara umum** menjumlahkan poin keempat papan: peringkat 1 mendapat poin sebanyak jumlah peserta, lalu berkurang satu per peringkat. Jumlah berkas adalah yang dilaporkan worker (bagian "Files changed" di laporan), bukan hasil `git diff`.

## Tab Kelola

Mengatur rantai model yang dipakai `worker.sh`:

- **Rantai per peran** (Backend, Frontend, Design, QA, Auditor): seret baris atau ▲▼ untuk urutan (paling atas dicoba dulu), centang untuk mengaktifkan di peran itu, ✕ untuk mengeluarkan, **+ Tambah model** dari katalog CLI atau ketik manual `oc:<model>` / `agy:<model>`. Tiap peran wajib punya minimal satu model aktif.
- **Katalog model**: diambil dari `agy models` dan `opencode models` (cache 10 menit; tombol Segarkan). Saklar **Aktif** mematikan model di semua peran sekaligus tanpa menghapusnya dari urutan. Kolom: penyedia, status, peran, token total/7 hari/hari ini, run, sukses, rata-rata per run, waktu kerja, terakhir dipakai.
- **Simpan** menulis `chain.json` secara atomik dan menyalin versi lama ke `chain.history/` (20 terakhir). **Kembalikan default** memuat urutan bawaan. Bila berkas diubah dari tempat lain saat kamu mengedit, Simpan ditolak agar tidak saling menimpa.
- Perubahan berlaku untuk **task berikutnya**; worker yang sedang berjalan tidak berubah.

Status model:

| Status | Arti |
|---|---|
| Aktif | Ada run sukses dalam 7 hari terakhir |
| Siap | Ada di CLI tetapi belum ada run sukses baru |
| Kuota habis | Terdeteksi pesan batas kuota setelah run sukses terakhir (dalam 12 jam) atau berkas status Sonnet masih berlaku. **Dugaan** dari pesan error, bukan angka kuota resmi |
| Tidak ada di CLI | Ada di konfigurasi tetapi tidak muncul di daftar CLI |
| Dimatikan | Dimatikan lewat saklar Aktif |
| bekerja ×N | Ada N worker yang sedang memakai model itu |

## Realtime

Server memeriksa perubahan tiap 1 detik dan mendorong hanya yang berubah lewat `/api/stream` (Server-Sent Events):

| Event | Isi | Frekuensi |
|---|---|---|
| `runs` | Riwayat run dan peristiwa kuota | Hanya saat ada run baru atau selesai |
| `live` | Worker yang sedang berjalan (token sementara, aktivitas) | Kecil; berubah tiap worker bergerak |
| `chain` | Rantai dan status model (tab Kelola) | Saat konfigurasi atau status berubah |

Indikator di sidebar menunjukkan **Realtime**, **Terputus** (menyambung ulang otomatis dan sementara mengambil data tiap 5 detik), atau **Dijeda**. Tab yang tersembunyi memutus aliran.

## Nyala otomatis dan mati saat idle

Server mati sendiri bila **tidak ada halaman terbuka dan terlihat, dan tidak ada worker berjalan, selama `IDLE_MIN` menit** (hitungan dimulai dari worker terakhir selesai atau halaman terakhir ditutup). Agar ia menyala lagi sendiri, pasang unit systemd di [integration/systemd/](integration/systemd):

```
mkdir -p ~/.config/systemd/user
cp integration/systemd/worker-dashboard.* ~/.config/systemd/user/   # sesuaikan ExecStart ke lokasi repo
systemctl --user daemon-reload
systemctl --user enable --now worker-dashboard.service worker-dashboard.path
```

- `worker-dashboard.service` menjalankan server, aktif tiap login.
- `worker-dashboard.path` memantau `ledger.jsonl` dan menyalakan service bila ada worker mulai atau selesai.

Perintah berguna: `systemctl --user status worker-dashboard`, `journalctl --user -u worker-dashboard -n 50`. Matikan permanen: `systemctl --user disable --now worker-dashboard.path worker-dashboard.service`.

## API

| Endpoint | Fungsi |
|---|---|
| `GET /` | Halaman dasbor |
| `GET /api/data` | Snapshot `{runs, live, quotas, now}` |
| `GET /api/stream` | Aliran realtime (SSE): `runs`, `live`, `chain` |
| `GET /api/run?id=<id>` | Rincian satu run (rantai, log, ringkasan laporan) |
| `GET /api/export.csv` | Semua run dalam CSV (termasuk berkas diubah) |
| `GET /api/chain` | Konfigurasi rantai, katalog, status dan pemakaian tiap model |
| `PUT /api/chain` | Simpan rantai (`roles`, `disabled`, `rev`); butuh header `x-wd: 1` dan JSON |
| `POST /api/chain/catalog` | Baca ulang katalog dari `agy models` dan `opencode models` |

## Keamanan

- Server hanya mendengarkan `127.0.0.1`; permintaan dengan `Host` selain `127.0.0.1:<port>` / `localhost:<port>` ditolak (menahan DNS rebinding).
- Endpoint yang menulis (`PUT`/`POST`) hanya menerima permintaan dari halaman dasbor sendiri: `Host` cocok, header `x-wd: 1`, tipe JSON, dan `Origin` cocok bila ada. Situs lain di browser tidak bisa mengubah rantai.
- Nama model divalidasi (`oc:`/`agy:` + karakter aman) sebelum ditulis; penulisan `chain.json` atomik.
- Tidak ada autentikasi, karena hanya untuk localhost satu pengguna. Jangan membukanya ke jaringan.

## Batasan
- Dasbor hanya melihat worker yang menulis ledger (lewat `worker.sh`). Worker yang dijalankan langsung lewat skrip lain atau CLI tidak muncul dan tidak memicu nyala otomatis.
- Token model Antigravity (`agy`) yang sedang berjalan baru diketahui saat selesai; model opencode terbaca selama berjalan.
- Status "kuota habis" adalah dugaan dari pesan error; CLI tidak menyediakan sisa kuota.
- Jam mulai untuk riwayat lama (dari arsip) adalah perkiraan; heatmap dan timeline untuk hari lama ikut perkiraan.
- Jumlah berkas pada kontribusi berasal dari laporan worker, bukan `git diff`.

## Struktur proyek

```
worker-dashboard/
├── server.ts        # server Bun: pembaca data, API, SSE, idle shutdown, kelola rantai
├── index.html       # seluruh antarmuka (HTML + CSS + JS + grafik SVG)
├── run.sh           # peluncur: ./run.sh [port]
├── integration/     # format ledger/chain.json dan unit systemd
│   ├── README.md
│   └── systemd/
└── manual/          # dokumentasi pengguna
    ├── README.md
    ├── panduan-cepat.md
    ├── manual-lengkap.md
    └── pemecahan-masalah.md
```

## Pemecahan masalah

| Gejala | Perbaikan |
|---|---|
| Halaman tidak terbuka | Server mungkin mati karena idle: `./run.sh`, atau mulai satu worker (bila unit systemd terpasang) |
| `Address already in use` | Sudah ada yang berjalan di port itu (mungkin service systemd): pakai yang ada atau `./run.sh 9000` |
| Run baru tidak muncul | Pastikan worker menulis ledger: `tail ~/.claude/worker-state/ledger.jsonl` |
| Katalog model kosong | Tekan Segarkan katalog; cek `agy models` dan `opencode models` di terminal |
| Urutan baru tidak terpakai | Berlaku di task berikutnya; cek baris `chain from chain.json` di `<task>.chain.log` |
| Indikator "Terputus" | Menyambung ulang sendiri; bila server mati, jalankan ulang |

Daftar lengkap ada di [manual/pemecahan-masalah.md](manual/pemecahan-masalah.md).

## Pengembangan

- Tanpa build: ubah `index.html` lalu muat ulang halaman; ubah `server.ts` lalu mulai ulang server (`systemctl --user restart worker-dashboard` bila memakai systemd).
- Cek cepat kompilasi: `bun build server.ts --target=bun --outfile=/dev/null`.
- Menambah tab: tombol di sidebar, `<main id="v-...">`, lalu `setTab`/`scheduleRender` di `index.html`. Data baru cukup ditambahkan ke `data()` atau `chainView()` di `server.ts`; aliran realtime otomatis membawanya.
- Hati-hati saat mengedit skrip worker yang sedang dipakai proses berjalan: bash membaca skrip bertahap, jadi ganti berkas lewat berkas baru + `mv`, jangan menimpa di tempat.

## Dokumentasi lain
- [manual/](manual/README.md): panduan cepat, manual lengkap, pemecahan masalah.
- [integration/README.md](integration/README.md): format ledger, `chain.json`, dan unit systemd.
