# Daftar Periksa Paritas Informasi & Interaksi (`index.html` Pra-Rombak)

Dokumen ini adalah inventaris **lengkap** seluruh potong informasi, rumus perhitungan, ambang visual, dan interaksi antarmuka dari `git show HEAD:index.html` (571 baris), dilengkapi rujukan struktur data server (`server.ts`, `claude.ts`, `limits.ts`, `lang.ts`). Gunakan daftar ini setelah perombakan UI untuk memastikan **tidak ada satu pun data atau perilaku yang hilang**.

## Ringkasan Cakupan

| Bagian | Rentang ID | Jumlah Butir |
|---|---|---:|
| 1. Sidebar & Navigasi Global (`#side`) | `S-01` – `S-06` | 6 |
| 2. Header Filter & Kontrol Pantau (`header`) | `H-01` – `H-09` | 9 |
| 3. Tab Pantau (`#v-pantau` & Kuota Penyedia) | `P-01` – `P-25` | 25 |
| 4. Tab Leaderboard (`#v-leaderboard`) | `L-01` – `L-08` | 8 |
| 5. Tab Kelola (`#v-kelola`) | `K-01` – `K-14` | 14 |
| 6. Tab Claude (`#v-claude`) | `C-01` – `C-15` | 15 |
| 7. Drawer Run (`#drawer`) | `D-01` – `D-14` | 14 |
| 8. Perilaku, Persistensi, Ambang & Format | `B-01` – `B-14` | 14 |
| **Total** | | **105** |

---

## 1. Sidebar & Navigasi Global (`#side`)

- [ ] **1. [S-01] Identitas Brand Aplikasi (`.brand`)**
  - **Sumber kode:** `HEAD:index.html` baris 46, 53, 69, 89.
  - **Isi data & rumus:** Ikon SVG grafik batang 4 balok berwarna aksen (`var(--acc)`) diikuti teks `.lbl` `"Worker Dashboard"`. Label teks disembunyikan saat sidebar diciutkan (`body.collapsed`) atau pada layar sempit (`<= 820px`).
  - **Interaksi:** Tidak ada (elemen identitas baca-saja).
  - **Cara memeriksa:** Pastikan pojok kiri atas sidebar menampilkan ikon grafik batang dan judul `"Worker Dashboard"`, serta hanya menyisakan ikon saat sidebar diciutkan.

- [ ] **2. [S-02] Menu Navigasi 4 Tab (`nav#tabs`)**
  - **Sumber kode:** `HEAD:index.html` baris 47–50, 90–95, 476–477 (`setTab`, listener `#tabs`), 570.
  - **Isi data & rumus:** Empat tombol tab vertikal masing-masing dengan ikon SVG, teks `.lbl`, dan atribut `title`:
    1. `data-tab="pantau"` — `"Pantau"` (EN: `"Monitor"`)
    2. `data-tab="leaderboard"` — `"Leaderboard"` (EN: `"Leaderboard"`)
    3. `data-tab="kelola"` — `"Kelola"` (EN: `"Manage"`)
    4. `data-tab="claude"` — `"Claude"` (EN: `"Claude"`)
    Tombol tab aktif memiliki class `.on` (warna aksen) dan atribut `aria-current="page"`.
  - **Interaksi:** Klik tombol memanggil `setTab(t)`: mengubah `document.body.dataset.tab`, menyembunyikan tiga `<main>` lainnya (`hidden`), menutup `#drawer`, mengganti hash URL melalui `history.replaceState(null, "", "#" + t)`, memicu `loadChain()` saat masuk `kelola`, `loadClaude()` saat masuk `claude`, dan `scheduleRender()` untuk selain `kelola`.
  - **Cara memeriksa:** Klik keempat tab secara bergantian; pastikan tampilan utama berpindah, indikator aktif (`aria-current="page"`) berpindah, drawer tertutup otomatis, dan URL hash berubah ke `#pantau`, `#leaderboard`, `#kelola`, atau `#claude`.

- [ ] **3. [S-03] Indikator Status Koneksi Realtime (`#rt`)**
  - **Sumber kode:** `HEAD:index.html` baris 55, 97, 364 (`setRt`), 379–380 (`connect`), 384 (`disconnect`).
  - **Isi data & rumus:** Titik bulat (`<i>`: hijau `var(--ok)` bila class `.on`, merah `var(--bad)` bila tidak) dan label `.lbl` dengan tiga status: `"Realtime"` (SSE `EventSource` tersambung), `"Dijeda"` (EN: `"Paused"`, saat `!on && paused`), atau `"Terputus"` (EN: `"Disconnected"`, kondisi awal atau saat SSE putus/error tanpa jeda). Atribut `title="Koneksi realtime ke server"`.
  - **Interaksi:** Hover menampilkan tooltip `title`; nilai berubah otomatis mengikuti siklus SSE dan tombol jeda.
  - **Cara memeriksa:** Saat halaman aktif tersambung ke server, pastikan titik berwarna hijau bertuliskan `"Realtime"`; klik tombol jeda dan pastikan titik menjadi merah bertuliskan `"Dijeda"`.

- [ ] **4. [S-04] Lencana Worker Sedang Berjalan (`#liveb`, `#livet`)**
  - **Sumber kode:** `HEAD:index.html` baris 17–18, 51, 98, 221 (`liveOk`), 258 (`render`).
  - **Isi data & rumus:** Kapsul `.live-badge` (`title="Worker yang sedang berjalan"`) berisi titik `.dot` (menjadi `.dot.on` hijau berkedip `1.3s` bila jumlah `> 0`, abu-abu bila `0`) dan teks `#livet.lbl` `"<N> aktif"` (EN: `"<N> active"`), dengan rumus `N = D.live.filter(liveOk).length` (mengikuti filter workspace `S.project` dan model `S.model` yang aktif).
  - **Interaksi:** Hover menampilkan `title`; angka dan animasi titik diperbarui otomatis setiap data `live` atau filter workspace/model berubah.
  - **Cara memeriksa:** Bandingkan angka `"<N> aktif"` di kaki sidebar dengan jumlah baris di tabel `"Sedang berjalan"` pada tab Pantau (baik tanpa filter maupun saat filter workspace/model dipilih).

- [ ] **5. [S-05] Tombol Alih Bahasa ID / EN (`button#lang`)**
  - **Sumber kode:** `HEAD:index.html` baris 2, 99, 515; `lang.ts` baris 1–176 (`PAIRS`, `wantsEn`, `translatePage`, `translateError`); `server.ts` baris 438, 456.
  - **Isi data & rumus:** Tombol kecil (`title="Bahasa / Language"`) menampilkan teks `"EN"` saat dokumen berbahasa Indonesia (`<html lang="id">`) dan `"ID"` saat dokumen berbahasa Inggris (`<html lang="en">`).
  - **Interaksi:** Klik menyimpan cookie `wdlang=en` atau `wdlang=id` (`path=/;max-age=31536000;samesite=strict`) lalu menjalankan `location.reload()`. Server mengganti seluruh label UI, satuan angka (`rb/jt/M` ↔ `K/M/B`), satuan durasi (`j/m/d` ↔ `h/m/s`), locale tanggal/angka (`id-ID` ↔ `en-GB`), dan pesan galat API tanpa mengubah hash route maupun ID elemen.
  - **Cara memeriksa:** Klik tombol `"EN"`, pastikan halaman memuat ulang dalam bahasa Inggris dengan label tombol berubah menjadi `"ID"`, lalu klik `"ID"` untuk kembali ke bahasa Indonesia.

- [ ] **6. [S-06] Tombol Ciutkan Sidebar (`button#collapse`)**
  - **Sumber kode:** `HEAD:index.html` baris 52–54, 68–69, 100, 514, 516.
  - **Isi data & rumus:** Tombol ikon panah chevron kiri (`title="Ciutkan sidebar"`, `aria-label="Ciutkan sidebar"`). Saat `body.collapsed` aktif, lebar `#side` menyempit dari `208px` menjadi `60px`, seluruh elemen `.lbl` disembunyikan, `.side-foot` tersusun vertikal, dan SVG panah berputar `180deg`. Disembunyikan pada layar `<= 820px`.
  - **Interaksi:** Klik men-toggle class `collapsed` pada `document.body` dan menyimpan `"1"` atau `"0"` ke `localStorage` kunci `"wd-side"`.
  - **Cara memeriksa:** Klik tombol panah di kaki sidebar, pastikan sidebar menciut ke mode ikon saja, muat ulang halaman dan pastikan posisi ciut tetap bertahan.

---

## 2. Header Filter & Kontrol Pantau (`header`)

> Catatan cakupan kode (`HEAD:index.html` baris 43, 65, 67): `<header>` lengket (`position: sticky; top: 0`) **hanya ditampilkan pada tab Pantau** (`body[data-tab=pantau]`) dan disembunyikan pada tab Leaderboard, Kelola, serta Claude.

- [ ] **1. [H-01] Chip Pemilih Rentang Waktu Pantau (`#rng`)**
  - **Sumber kode:** `HEAD:index.html` baris 105, 211, 223 (`filt`), 319 (`render`), 345 (listener klik).
  - **Isi data & rumus:** Empat tombol chip bersebelahan:
    - `data-d="1"`: `"Hari ini"` (batas `cut` = pukul `00:00:00` hari ini waktu lokal)
    - `data-d="7"`: `"7 hari"` (default `S.days = 7`, `cut` = `00:00:00` hari ini dikurangi `6 * 86400` dtk)
    - `data-d="30"`: `"30 hari"` (`cut` = `00:00:00` hari ini dikurangi `29 * 86400` dtk)
    - `data-d="3650"`: `"Semua"` (`cut = 0`, seluruh riwayat)
    Menyaring run dengan syarat `r.end >= cut`. Chip aktif diberi class `.on`.
  - **Interaksi:** Klik chip mengubah `S.days`, mereset filter tanggal tunggal `S.day = ""`, menyimpan ke `localStorage("wd")`, dan merender ulang Pantau.
  - **Cara memeriksa:** Klik `"Hari ini"`, `"7 hari"`, `"30 hari"`, dan `"Semua"`; pastikan angka KPI `(rentang)`, grafik, dan tabel `"Semua run"` berubah sesuai jendela waktu serta filter tanggal tunggal (`S.day`) terhapus.

- [ ] **2. [H-02] Dropdown Filter Workspace (`select#fp`)**
  - **Sumber kode:** `HEAD:index.html` baris 106, 221 (`liveOk`), 225 (`filt`), 323–326 (`fillSelects`), 357 (`onchange`).
  - **Isi data & rumus:** Opsi pertama `value=""` bertuliskan `"Semua workspace"`, diikuti semua nama `r.project` unik dari `D.runs` yang diurutkan menurun berdasarkan jumlah total token (`cnt("project")`). Pembaruan opsi dijaga oleh tanda tangan `selSig` agar tidak mereset pilihan tanpa perubahan daftar.
  - **Interaksi:** Memilih workspace mengubah `S.project`, menyimpan ke `localStorage("wd")`, memunculkan chip di `#chipsel`, serta menyaring run selesai (`filt`), worker aktif (`liveOk`), dan KPI `"Token hari ini"`.
  - **Cara memeriksa:** Pilih salah satu workspace dari dropdown, pastikan chip workspace muncul di bawah header dan seluruh kartu/tabel Pantau hanya menampilkan data workspace tersebut.

- [ ] **3. [H-03] Dropdown Filter Model (`select#fm`)**
  - **Sumber kode:** `HEAD:index.html` baris 107, 207–208 (`CODE`, `mname`), 221, 225, 323–327 (`fillSelects`), 357 (`onchange`).
  - **Isi data & rumus:** Opsi pertama `value=""` (`"Semua model"`), diikuti semua `r.model` unik dari `D.runs` yang diurutkan menurun berdasarkan total token (`cnt("model")`). Teks opsi menampilkan nama sandi `mname(v)` (mis. `"Forge · DeepSeek"`), sedangkan `value` berisi ID model asli.
  - **Interaksi:** Memilih model mengubah `S.model`, menyimpan ke `localStorage("wd")`, memunculkan chip `mname(S.model)` di `#chipsel`, dan menyaring run selesai (`filt`), worker aktif (`liveOk`), serta KPI `"Token hari ini"`.
  - **Cara memeriksa:** Pilih sebuah model di dropdown; pastikan label memakai nama sandi, chip filter muncul, dan seluruh tabel/grafik Pantau tersaring ke model tersebut.

- [ ] **4. [H-04] Dropdown Filter Status (`select#fs`)**
  - **Sumber kode:** `HEAD:index.html` baris 108, 225 (`filt`), 326 (`fillSelects`), 357 (`onchange`).
  - **Isi data & rumus:** Opsi pertama `value=""` (`"Semua status"`), diikuti nilai `r.status` unik dari `D.runs` yang diurutkan alfabetis (`sts.sort()`, mis. `ERROR`, `FAILED`, `SUCCESS`, `TIMEOUT`).
  - **Interaksi:** Memilih status mengubah `S.status`, menyimpan ke `localStorage("wd")`, memunculkan chip status di `#chipsel`, dan menyaring `D.runs` di `filt()` (tidak memfilter `D.live`).
  - **Cara memeriksa:** Pilih status `"SUCCESS"` atau `"FAILED"`, pastikan tabel `"Semua run"` hanya memuat run dengan status tersebut sementara tabel `"Sedang berjalan"` tetap utuh.

- [ ] **5. [H-05] Kotak Pencarian Task (`input#fq`)**
  - **Sumber kode:** `HEAD:index.html` baris 109, 224–225 (`filt`), 358 (`oninput`), 390.
  - **Isi data & rumus:** `<input type="search" placeholder="Cari task…">` (EN: `"Search tasks…"`), nilai awal dipulihkan dari `S.q`. Pencocokan dilakukan case-insensitive terhadap gabungan string `(r.task + r.project + r.model).toLowerCase().includes(q)`.
  - **Interaksi:** Mengetik (`oninput`) langsung memperbarui `S.q`, menyimpan ke `localStorage("wd")`, memunculkan chip kata kunci di `#chipsel`, dan merender ulang Pantau secara instan.
  - **Cara memeriksa:** Ketik potongan nama task, workspace, atau ID model di kotak pencarian; pastikan hasil langsung tersaring per ketukan tombol dan chip pencarian muncul.

- [ ] **6. [H-06] Label Waktu Pembaruan (`span#upd`)**
  - **Sumber kode:** `HEAD:index.html` baris 111, 321 (`render`), 362 (`load`).
  - **Isi data & rumus:** Menampilkan `"Diperbarui <HH.MM.SS>"` (`new Date().toLocaleTimeString("id-ID")`, EN: `"Updated <HH:MM:SS>"`) setiap selesai `render()`, atau `"Gagal memuat data"` (EN: `"Failed to load data"`) apabila pengambilan `/api/data` gagal.
  - **Interaksi:** Tidak ada (teks status baca-saja).
  - **Cara memeriksa:** Pastikan di sebelah kiri tombol jeda tampil jam pembaruan terakhir dan nilainya ikut berganti saat data baru masuk atau filter diubah.

- [ ] **7. [H-07] Tombol Jeda Pembaruan Otomatis (`button#pause`)**
  - **Sumber kode:** `HEAD:index.html` baris 112, 354, 361–364, 379.
  - **Isi data & rumus:** Tombol ber-atribut `title="Jeda pembaruan otomatis"` (EN: `"Pause live updates"`) dengan teks ikon `"⏸"` saat pembaruan berjalan (`!paused`) dan `"▶"` saat dijeda (`paused`).
  - **Interaksi:** Klik membalik state `paused`. Saat `paused = true`: ikon menjadi `"▶"`, memanggil `disconnect()` (menutup koneksi SSE dan mengubah `#rt` ke `"Dijeda"`). Saat `paused = false`: ikon kembali `"⏸"`, langsung memanggil `connect()` dan `load()`.
  - **Cara memeriksa:** Klik tombol `"⏸"`, pastikan ikon berubah ke `"▶"` dan status koneksi di sidebar menjadi `"Dijeda"`; klik lagi `"▶"` dan pastikan kembali ke `"⏸"` serta status `"Realtime"`.

- [ ] **8. [H-08] Tombol Ekspor CSV (`a#csv`)**
  - **Sumber kode:** `HEAD:index.html` baris 113; `server.ts` baris 218–222 (`csv`), 455.
  - **Isi data & rumus:** Tautan tombol bertuliskan `"CSV"` menuju `href="/api/export.csv"`. Server mengembalikan berkas unduhan `workers.csv` berisi seluruh `base().runs` dengan 15 kolom: `start,end,project,task,model,role,status,tokens,input,output,thinking,cache_read,duration_s,fallbacks,files_changed` (`start` dan `end` berformat ISO 8601).
  - **Interaksi:** Klik mengunduh berkas `workers.csv`.
  - **Cara memeriksa:** Klik tombol `"CSV"`, pastikan browser mengunduh `workers.csv` dengan baris header 15 kolom yang lengkap.

- [ ] **9. [H-09] Baris Chip Filter Aktif (`div#chipsel`)**
  - **Sumber kode:** `HEAD:index.html` baris 115, 317–318 (`render`), 348 (listener `[data-clear]`).
  - **Isi data & rumus:** Menampilkan deretan `<span class="tag btn" data-clear="<k>"><label> ✕</span>` untuk semua filter aktif yang tidak kosong dari lima kunci: `project` (`S.project`), `model` (`mname(S.model)`), `status` (`S.status`), `day` (`S.day`, format `YYYY-MM-DD`), dan `q` (`S.q`). Kosong bila kelima filter bernilai `""`.
  - **Interaksi:** Klik chip mengosongkan `S[k] = ""` (serta mengosongkan nilai `#fq` bila `k === "q"`), menyimpan ke `localStorage("wd")`, menyinkronkan dropdown (`fillSelects()`), dan merender ulang Pantau.
  - **Cara memeriksa:** Aktifkan filter workspace, model, status, klik satu tanggal di grafik, dan isi kotak cari; pastikan kelima chip `✕` tampil dan masing-masing dapat diklik untuk melepas filternya satu per satu.

---

## 3. Tab Pantau (`#v-pantau`)

- [ ] **1. [P-01] Judul Halaman Pantau (`#v-pantau > h1.pgt`)**
  - **Sumber kode:** `HEAD:index.html` baris 66, 119.
  - **Isi data & rumus:** Judul `"Pantau"` diikuti subjudul redup `"token dan uptime worker"` (EN: `"Monitor"` / `"worker tokens and uptime"`).
  - **Interaksi:** Tidak ada.
  - **Cara memeriksa:** Pastikan judul dan subjudul tampil di bagian paling atas konten tab Pantau.

- [ ] **2. [P-02] KPI `"Token hari ini"` (`#kpi` kartu 1)**
  - **Sumber kode:** `HEAD:index.html` baris 237–239 (`spark`), 247–252, 256 (`render`).
  - **Isi data & rumus:**
    - **Nilai utama:** `fn(tdA.tok + lvTok)` — jumlah `r.tokens` run selesai yang berakhir hari ini (`dk(r.end) === dk(now)`, mengikuti filter `S.project` dan `S.model`, tidak terpengaruh `S.days`/`S.status`/`S.day`/`S.q`) ditambah token sementara worker yang sedang berjalan (`lvTok = sum(l.tok.in + l.tok.out)` pada `D.live.filter(liveOk)`).
    - **Subteks:** `"<tdA.runs> run"` ditambah `" · +<fn(lvTok)> berjalan"` apabila `lvTok > 0`.
    - **Sparkline:** Polilin SVG `120×26` (`spark(dtok)`) dari deret token harian `byDay` pada rentang terfilter (muncul bila `byDay.length >= 2`).
  - **Interaksi:** Baca-saja (ikut berubah terhadap filter workspace/model dan progres live worker).
  - **Cara memeriksa:** Verifikasi kartu KPI `"Token hari ini"` menampilkan angka terformat, jumlah run hari ini (beserta tambahan `+... berjalan` jika ada worker aktif ber-token), dan grafik garis mini bila rentang memuat >= 2 hari.

- [ ] **3. [P-03] KPI `"Uptime hari ini"` (`#kpi` kartu 2)**
  - **Sumber kode:** `HEAD:index.html` baris 216–220 (`union`, `hourBuckets`), 244, 249, 252, 256.
  - **Isi data & rumus:**
    - **Nilai utama:** `fd(dayUp[td] || 0)` — total durasi gabungan non-tumpang-tindih (`union` per jam di `hourBuckets`) pada tanggal hari ini (`td = dk(now)`) dari run terfilter ditambah worker `live` terfilter.
    - **Subteks:** `"worker aktif"`.
    - **Sparkline:** `spark(dup)` tren uptime harian pada rentang terfilter.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Uptime hari ini"` menampilkan format durasi (`Xj Ym` / `Xm Yd` / `Xd`), subteks `"worker aktif"`, dan sparkline bila >= 2 hari.

- [ ] **4. [P-04] KPI `"Token (rentang)"` (`#kpi` kartu 3)**
  - **Sumber kode:** `HEAD:index.html` baris 243, 245, 249, 252, 256.
  - **Isi data & rumus:**
    - **Nilai utama:** `fn(tot.tok)` — total `r.tokens` dari seluruh run selesai yang lolos `filt()`.
    - **Subteks:** `"rata-rata <fn(tot.tok / nd)>/hari"`, dengan `nd = Math.max(1, byDay.length)` (jumlah hari yang memiliki run dalam `rs`).
    - **Sparkline:** `spark(dtok)`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Ubah chip rentang waktu (`7 hari` vs `30 hari`), pastikan total token dan rata-rata per hari ikut berubah secara proporsional.

- [ ] **5. [P-05] KPI `"Uptime (rentang)"` (`#kpi` kartu 4)**
  - **Sumber kode:** `HEAD:index.html` baris 244, 246, 249, 253, 256.
  - **Isi data & rumus:**
    - **Nilai utama:** `fd(upTot)` — penjumlahan `dayUp[d]` pada seluruh tanggal `d` yang memiliki run (`dk(r.end) === d || dk(r.start) === d`) dalam `rs` (fallback ke `tot.up = union(iv)` bila `0`).
    - **Subteks:** `"rata-rata <fd(upTot / nd)>/hari"`.
    - **Sparkline:** `spark(dup)`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan nilai `"Uptime (rentang)"` lebih kecil atau sama dengan `"Waktu kerja"` ketika terdapat worker paralel, disertai subteks rata-rata harian dan sparkline.

- [ ] **6. [P-06] KPI `"Waktu kerja"` (`#kpi` kartu 5)**
  - **Sumber kode:** `HEAD:index.html` baris 227 (`agg`), 245, 253, 256.
  - **Isi data & rumus:**
    - **Nilai utama:** `fd(tot.work)` — jumlah durasi dinding seluruh run `sum(r.end - r.start)` pada `rs` (worker paralel dijumlahkan penuh tanpa `union`).
    - **Subteks:** `"jumlah durasi tiap worker"`. Tanpa sparkline.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Waktu kerja"` tampil dengan subteks `"jumlah durasi tiap worker"` tanpa sparkline.

- [ ] **7. [P-07] KPI `"Run"` (`#kpi` kartu 6)**
  - **Sumber kode:** `HEAD:index.html` baris 249–250, 253, 256.
  - **Isi data & rumus:**
    - **Nilai utama:** `nf.format(tot.runs)` — jumlah total run selesai di `rs`.
    - **Subteks:** `"<fails> gagal/timeout"`, dengan `fails = rs.filter(r => r.status !== "SUCCESS").length`.
    - **Sparkline:** `spark(druns)` tren jumlah run harian.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan angka `"Run"` sama dengan total baris tabel `"Semua run"` (`dari <total>`) dan subteks mencantumkan jumlah gagal/timeout beserta sparkline.

- [ ] **8. [P-08] KPI `"Sukses"` (`#kpi` kartu 7)**
  - **Sumber kode:** `HEAD:index.html` baris 227, 254, 256.
  - **Isi data & rumus:**
    - **Nilai utama:** `tot.runs ? Math.round(100 * tot.ok / tot.runs) + "%" : "-"` (`tot.ok` = jumlah run berstatus `"SUCCESS"`).
    - **Subteks:** `"<tot.ok> dari <tot.runs>"`. Tanpa sparkline.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan persentase bulat sesuai rasio `<ok> dari <runs>` (dan menampilkan `"-"` jika `0` run).

- [ ] **9. [P-09] KPI `"Laju"` (`#kpi` kartu 8)**
  - **Sumber kode:** `HEAD:index.html` baris 250, 254, 256.
  - **Isi data & rumus:**
    - **Nilai utama:** `fn(tpm) + "/mnt"`, dengan rumus `tpm = tot.work > 60 ? tot.tok / (tot.work / 60) : 0` (bernilai `0/mnt` apabila total waktu kerja `<= 60` detik).
    - **Subteks:** `"token per menit kerja"`. Tanpa sparkline.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Laju"` menampilkan satuan `"/mnt"` (EN: `"/min"`) dan subteks `"token per menit kerja"`.

- [ ] **10. [P-10] KPI `"Durasi rata-rata"` (`#kpi` kartu 9)**
  - **Sumber kode:** `HEAD:index.html` baris 255–256.
  - **Isi data & rumus:**
    - **Nilai utama:** `fd(tot.runs ? tot.work / tot.runs : 0)`.
    - **Subteks:** `"terlama <fd(Math.max(0, ...rs.map(r => r.end - r.start)))>"`. Tanpa sparkline.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu menampilkan rata-rata durasi run dan durasi run terlama pada subteks.

- [ ] **11. [P-11] KPI `"Fallback"` (`#kpi` kartu 10)**
  - **Sumber kode:** `HEAD:index.html` baris 227, 255–256; `server.ts` baris 55–57 (`fallbacks`).
  - **Isi data & rumus:**
    - **Nilai utama:** `nf.format(tot.fb)` — jumlah baris gagal/fallback (`failed|falling back|exhausted`) di `<task>.chain.log` seluruh run terfilter.
    - **Subteks:** `"langkah rantai gagal"`. Tanpa sparkline.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu ke-10 menampilkan jumlah `"Fallback"` dengan subteks `"langkah rantai gagal"`.

- [ ] **12. [P-12] Header Panel `"Kuota penyedia"` & Tombol `"Perbarui"` (`#limits`, `#limref`)**
  - **Sumber kode:** `HEAD:index.html` baris 122, 370, 378 (`renderLimits`, klik `#limref`); `limits.ts` baris 46–57; `server.ts` baris 309, 451.
  - **Isi data & rumus:** Kartu berjudul `"Kuota penyedia"` (EN: `"Provider quota"`) dengan tombol `"Perbarui"` (EN: `"Refresh"`) di kanan judul. Bila `LIM === null`, menampilkan `<div class="empty">Memuat…</div>`.
  - **Interaksi:** Klik `#limref` menonaktifkan tombol sementara (`disabled = true`), memanggil `GET /api/limits?refresh=1`, memperbarui objek `LIM`, merender ulang `#limits` dan tab aktif (`scheduleRender()`), lalu mengaktifkan tombol kembali.
  - **Cara memeriksa:** Klik tombol `"Perbarui"` di panel Kuota penyedia; pastikan tombol terkunci selama proses ambil data dan ketiga kartu penyedia diperbarui setelah selesai.

- [ ] **13. [P-13] Kartu Kuota `"Claude Code"` (`#limits .pv` ke-1)**
  - **Sumber kode:** `HEAD:index.html` baris 369–372, 375 (`limBar`, `renderLimits`); `limits.ts` baris 10, 36–44 (`parseClaude`).
  - **Isi data & rumus:** Sub-kartu berjudul `"Claude Code"`. Untuk setiap bucket di `LIM.claude.buckets`, nama diterjemahkan (`"Current session"` → `"Sesi ini (5 jam)"`, `"Current week (all models)"` → `"Minggu ini (semua model)"`, `"Current week"` → `"Minggu ini"`), sisa kuota dihitung `left = 1 - b.used / 100` (`p = clamp(0, 100, round(left * 100))`), ditampilkan dengan label `"<p>% sisa"`, batang progres lebar `p%` (hijau `>= 20%`, kuning `< 20%`, merah `<= 0%`), dan waktu reset `"pulih <b.reset>"`. Empty state: `"Belum terbaca."`. Galat CLI: `"Gagal membaca: <err>"` berwarna merah. Catatan kaki: `"Dari claude -p /usage (tanpa token)."`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Periksa kartu `"Claude Code"` di panel Kuota penyedia; pastikan label bucket, persentase `% sisa` beserta batang warna, teks `pulih ...` (atau pesan gagal/belum terbaca), dan keterangan `claude -p /usage` tampil.

- [ ] **14. [P-14] Kartu Kuota `"Antigravity"` (`#limits .pv` ke-2)**
  - **Sumber kode:** `HEAD:index.html` baris 369, 371, 373, 376 (`limBar`, `renderLimits`); `limits.ts` baris 9, 27–34 (`parseAgy`).
  - **Isi data & rumus:** Sub-kartu berjudul `"Antigravity"`. Bucket dikelompokkan berdasarkan `b.group` dengan subjudul `.gh` (mis. `"Gemini 4 Argon"`, `"Gemini Models"`, `"Claude and GPT models"`). Tiap bucket menampilkan jendela `"5 jam"` (`window === "5h"`), `"Mingguan"` (`window === "weekly"`), atau `b.name`; persentase `round(b.left * 100)% sisa` beserta batang warna ambang; dan waktu pulih `"pulih <MM-DD HH:MM>"` (`ft(Date.parse(b.reset)/1000)`). Empty state `"Belum terbaca."`, galat `"Gagal membaca: <err>"`, catatan kaki `"Dari agy -p /usage (tanpa token)."`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Periksa kartu `"Antigravity"`, pastikan pengelompokan model, batang `5 jam`/`Mingguan`, persentase sisa, waktu pulih, dan catatan `agy -p /usage` tampil lengkap.

- [ ] **15. [P-15] Kartu Kuota `"opencode"` (`#limits .pv` ke-3)**
  - **Sumber kode:** `HEAD:index.html` baris 374, 377 (`renderLimits`); `server.ts` baris 297–303 (`ocLimit`).
  - **Isi data & rumus:** Sub-kartu berjudul `"opencode"` diikuti lencana status:
    - Bila `oc.limited` (`qAt > lastOk` dan umur event kuota `< 12 jam`): lencana merah `"Sedang limit"` + teks `"Error limit terakhir <MM-DD HH:MM>. Status kembali normal saat ada run opencode yang sukses."`
    - Bila normal: lencana hijau `"Normal"` + teks `"Tidak ada error limit sejak run opencode sukses terakhir."`
    Diikuti baris pemakaian token opencode: `"Token terpakai (dari catatan worker): hari ini <fn(tokToday)> · 7 hari <fn(tok7)> · total <fn(tokens)>"`, serta catatan `"Sisa kuota tidak tersedia: opencode tidak membukanya. Status ini ditebak dari error worker."`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Periksa kartu `"opencode"`, pastikan lencana `Normal`/`Sedang limit`, tiga angka token (`hari ini`, `7 hari`, `total`), dan teks penjelasan inferensi muncul.

- [ ] **16. [P-16] Tabel `"Sedang berjalan"` (`#live`)**
  - **Sumber kode:** `HEAD:index.html` baris 124, 258–259, 352, 366–368 (`modelLimited`, `limTag`), 392; `server.ts` baris 166–195 (`liveInfo`).
  - **Isi data & rumus:** Menyaring `D.live` dengan `liveOk` (`S.project` & `S.model`). Bila kosong: `"Tidak ada worker yang berjalan."`. Bila ada, tabel **10 kolom**:
    1. `Workspace`: titik hijau berkedip `.dot.on` + `l.project`
    2. `Slot`: `l.slot`
    3. `Task`: `l.task`
    4. `Model`: kotak warna `.sw` + `mname(l.model)` + lencana merah `"Sedang limit"` (`limTag`) bila `modelLimited(l.model)`
    5. `Peran`: `l.role`
    6. `Mulai`: `hm(l.start)` (`HH:MM`)
    7. `Berjalan` (rata kanan, `data-el`): `fd(now - l.start)`, berdetak tiap 1 detik
    8. `Token` (rata kanan): `fn(l.tok.in + l.tok.out)` atau `"-"`
    9. `Langkah` (rata kanan): `l.tok.steps` atau `"-"`
    10. `Aktivitas` (rata kanan, `data-lact`): `ago(now - l.act)`, berdetak tiap 1 detik; warna kuning `.warn` bila `> 300` dtk dan merah `.bad` bila `> 600` dtk.
  - **Interaksi:**
    - Klik baris (`tr[data-id]`) membuka Drawer Run (`openRun(l.id)`).
    - Hover sel `Token` memunculkan tooltip `#tip`: `"Input <fn>\nOutput <fn>\nCache <fn>"` (atau `"Belum ada rincian token"`).
    - Hover sel `Aktivitas` memunculkan tooltip: status laporan awal (`"Laporan awal sudah ditulis"` / `"Laporan awal belum ditulis"`) + `"Terakhir ada berkas hasil berubah: <HH:MM>"`.
    - Hover lencana `"Sedang limit"` menampilkan tooltip penyebab limit.
  - **Cara memeriksa:** Saat ada worker berjalan, pastikan ke-10 kolom muncul, waktu `Berjalan` & `Aktivitas` bergerak tiap detik, hover `Token` dan `Aktivitas` menampilkan tooltip, dan klik baris membuka drawer; saat tidak ada worker, pastikan pesan kosong tampil.

- [ ] **17. [P-17] Grafik Batang `"Per hari"` & Pemilih Metrik (`#days`, `#metric`)**
  - **Sumber kode:** `HEAD:index.html` baris 127, 261–275 (`render`), 320, 346, 350.
  - **Isi data & rumus:** Kartu `"Per hari"` dengan 3 chip metrik `#metric`:
    - `data-m="tokens"` (`"Token"`, default): batang bertumpuk per model (yang tidak ada di `S.hide`), sumbu Y diformat `fn`
    - `data-m="up"` (`"Uptime"`): batang tunggal warna `var(--acc)` per hari dari `dayUp[d.k]`, sumbu Y diformat `fd`
    - `data-m="runs"` (`"Run"`): batang bertumpuk jumlah run per model, sumbu Y diformat `nf.format`
    SVG memuat 5 garis bantu horizontal (`0%..100%`), label sumbu X `MM-DD`, dan bingkai putus-putus biru (`stroke-dasharray="3 2"`) pada tanggal `S.day` yang sedang difilter. Empty state: `"Tidak ada data pada rentang ini."`.
  - **Interaksi:**
    - Klik chip `#metric` mengganti `S.metric` (tersimpan di `localStorage("wd")`).
    - Hover batang menampilkan tooltip `#tip` (mode `Uptime`: tanggal, Token, Uptime, Run + OK, Waktu kerja; mode `Token`/`Run`: tanggal, nama model, jumlah token/run).
    - Klik batang (`[data-day]`) men-toggle filter tanggal `S.day` (klik ulang melepas filter).
  - **Cara memeriksa:** Ganti metrik antara `Token`, `Uptime`, dan `Run`; arahkan kursor ke batang untuk melihat tooltip; klik salah satu hari untuk memfilter halaman dan pastikan bingkai putus-putus serta chip tanggal muncul.

- [ ] **18. [P-18] Legenda Model Interaktif Grafik Per Hari (`#dleg`)**
  - **Sumber kode:** `HEAD:index.html` baris 32, 127, 262–265, 347 (listener `[data-hide]`).
  - **Isi data & rumus:** Daftar seluruh model unik dalam `rs` berupa kotak warna `.sw` + `mname(m)`. Model yang masuk `S.hide` diberi class `.off` (`opacity: .35; text-decoration: line-through`).
  - **Interaksi:** Klik item legenda men-toggle model di `S.hide` (tersimpan di `localStorage("wd")`), menyembunyikan/menampilkan segmen model tersebut pada grafik `#days` (mode `Token` dan `Run`) serta menyesuaikan ulang skala maksimum sumbu Y.
  - **Cara memeriksa:** Klik salah satu nama model di bawah grafik `"Per hari"`; pastikan teksnya tercoret redup dan segmen warnanya hilang dari grafik batang, lalu klik kembali untuk memulihkannya.

- [ ] **19. [P-19] Heatmap `"Aktivitas per jam (menit aktif)"` (`#heat`)**
  - **Sumber kode:** `HEAD:index.html` baris 128, 217–220 (`hourBuckets`), 276–281, 350.
  - **Isi data & rumus:** Matriks maksimal **14 hari terakhir** (terbaru di baris paling atas) × **24 jam** (`0..23`, label kolom dicetak tiap 3 jam: `0, 3, 6, 9, 12, 15, 18, 21`) ditambah kolom kanan `Total` (`fd(dayUp[d])`). Menit aktif tiap sel `m = union(hb[d][h]) / 60` (mencakup run + worker `live` terfilter); latar sel `rgba(var(--heat), a)` dengan `a = Math.min(1, 0.15 + (m / 60) * 0.85)` bila `m > 0`, atau `var(--hi)` bila kosong. Empty state: `"Belum ada data."`.
  - **Interaksi:**
    - Hover sel aktif (`m > 0`) menampilkan tooltip `#tip`: `"<YYYY-MM-DD> <HH>:00\n<m bulat> menit aktif"`.
    - Klik label tanggal `MM-DD` di kolom kiri (`td[data-day]`) men-toggle filter hari `S.day`.
  - **Cara memeriksa:** Arahkan kursor ke kotak berwarna pada heatmap untuk memeriksa tooltip jam & menit aktif, serta klik label tanggal `MM-DD` di sisi kiri untuk memfilter hari tersebut.

- [ ] **20. [P-20] Grafik Gantt `"Timeline"` & Dropdown Tanggal (`#gantt`, `select#gday`)**
  - **Sumber kode:** `HEAD:index.html` baris 35, 131, 282–295, 352, 358 (`#gday.onchange`).
  - **Isi data & rumus:** Dropdown `#gday` memuat daftar tanggal gabungan run terfilter + worker `live` terfilter (terbaru dulu; default memilih `S.day`, atau hari ini `td`, atau tanggal terbaru). SVG Gantt (`GW = 1180`) menata semua run yang mulai/berakhir pada tanggal terpilih beserta worker `live` ke dalam lajur non-tumpang-tindih (`lanes`). Rentang jam dibulatkan ke kelipatan 30 menit (±10 mnt), garis waktu tiap 1 jam (bila rentang `> 6` jam) atau 30 menit. Balok berwarna sesuai model (`opacity: 1` untuk `SUCCESS`/live, `0.5` untuk gagal), diberi animasi garis miring `.stripe` untuk worker `live`, dan memuat potongan teks `r.task` bila lebar balok `w > 70` px. Empty state: `"Tidak ada run."`.
  - **Interaksi:**
    - Memilih tanggal di `#gday` mengubah `S.day`, menyimpan ke `localStorage("wd")`, dan merender ulang Pantau.
    - Hover balok memunculkan tooltip `#tip`: `"<project> · <task>\n<mname>[ · <role>]\n<mulai> → <sekarang|selesai> (<durasi>)\n<sedang berjalan | token · status>"`.
    - Klik balok (`g.bar[data-id]`) membuka Drawer Run (`openRun(r.id)`).
  - **Cara memeriksa:** Pilih tanggal di kanan kartu Timeline, hover sebuah balok run untuk melihat tooltip lengkap, dan klik balok untuk memastikan Drawer Run terbuka.

- [ ] **21. [P-21] Panel `"Komposisi token"` (`#comp`)**
  - **Sumber kode:** `HEAD:index.html` baris 134, 297–300.
  - **Isi data & rumus:** Bila `tot.in + tot.out > 0` (`cm = tot.in + tot.out`), menampilkan:
    - Batang proporsi horizontal (tinggi 14px) antara `Input` (`#3b82f6`) dan `Output` (`#10b981`).
    - Tiga baris nilai `fn(v)` dan persentase `(100 * v / cm).toFixed(0)%`:
      1. `Input` (`#3b82f6`): `tot.in`
      2. `Output` (`#10b981`): `tot.out`
      3. `  ↳ thinking (bagian output)` (`#8b5cf6`): `tot.think`
    - Satu baris terpisah `Cache dibaca (tidak dihitung di total)` (`#a3a3a3`): `fn(tot.cache)` tanpa persentase.
    - Catatan kaki cakupan: `"Dari <ber_usage> dari <total_rs> run yang punya rincian token (sisanya hanya total)."`.
    Empty state: `"Belum ada rincian token."`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Periksa kartu `"Komposisi token"`, pastikan batang proporsi, keempat baris kategori token (termasuk `thinking` dan `Cache dibaca`), serta kalimat jumlah run ber-rincian tampil akurat.

- [ ] **22. [P-22] Tabel `"Masalah & fallback"` (`#issues`)**
  - **Sumber kode:** `HEAD:index.html` baris 135, 301–302, 352.
  - **Isi data & rumus:** Menyaring `rs` dengan syarat `r.status !== "SUCCESS" || r.fb > 0`, diurutkan terbaru (`b.end - a.end`), dipotong maksimal **12 baris**. Tabel 5 kolom tanpa header:
    1. Waktu selesai (`MM-DD HH:MM`)
    2. `r.task`
    3. `mname(r.model)`
    4. `r.status` (kelas kuning `.warn` bila `"SUCCESS"` dengan fallback, merah `.bad` bila gagal/timeout)
    5. `"<r.fb> fallback"` rata kanan (kosong bila `r.fb === 0`).
    Empty state: `"Tidak ada masalah pada rentang ini."`.
  - **Interaksi:** Klik baris (`tr[data-id]`) membuka Drawer Run (`openRun(r.id)`).
  - **Cara memeriksa:** Pastikan run gagal atau run sukses yang mengalami fallback muncul maksimal 12 entri terbaru dengan warna status kuning/merah yang tepat, dan klik baris membuka drawer.

- [ ] **23. [P-23] Tabel `"Per workspace"` (`#tproj`)**
  - **Sumber kode:** `HEAD:index.html` baris 27, 139, 211, 304–309 (`mk`, `comp`), 349, 351.
  - **Isi data & rumus:** Agregasi `agg(rs, r => r.project)` dengan **7 kolom**:
    1. `Workspace` (sort key `k`)
    2. `Token` (`tok`, rata kanan, default sort `["tok", -1]`): `fn(o.tok)`
    3. `Rincian` (`in`): batang mini proporsi Input (`#3b82f6`) & Output (`#10b981`)
    4. `Uptime` (`up`, rata kanan): `fd(o.up)` (`union` interval workspace)
    5. `Run` (`runs`, rata kanan): `o.runs`
    6. `OK` (`ok`, rata kanan): `Math.round(100 * o.ok / o.runs) + "%"` (diurutkan menurut nilai `o.ok`)
    7. `Rata²/run` (`avg`, rata kanan): `fn(o.tok / o.runs)`
  - **Interaksi:**
    - Klik header kolom (`th[data-s="proj:<key>"]`) mengurutkan naik/turun (`▴`/`▾`), disimpan di `S.sort.proj`.
    - Hover batang `Rincian` menampilkan tooltip `"Input <fn>\nOutput <fn>\nCache <fn>"`.
    - Klik baris (`tr[data-f="proj:<workspace>"]`) men-toggle filter `S.project`.
  - **Cara memeriksa:** Klik beberapa header kolom di `"Per workspace"` untuk memverifikasi pengurutan, hover batang mini `Rincian`, lalu klik salah satu baris untuk memfilter Pantau ke workspace tersebut.

- [ ] **24. [P-24] Tabel `"Per model"` (`#tmod`)**
  - **Sumber kode:** `HEAD:index.html` baris 140, 211, 304–308, 310, 349, 351.
  - **Isi data & rumus:** Agregasi `agg(rs, r => r.model)` dengan **7 kolom** identik (`Model` dengan kotak warna `.sw` + `mname(o.k)`, `Token` default sort menurun, `Rincian`, `Uptime`, `Run`, `OK`, `Rata²/run`).
  - **Interaksi:**
    - Klik header kolom (`th[data-s="mod:<key>"]`) mengurutkan tabel (tersimpan di `S.sort.mod`).
    - Hover batang `Rincian` menampilkan tooltip Input/Output/Cache.
    - Klik baris (`tr[data-f="mod:<id_model>"]`) men-toggle filter `S.model`.
  - **Cara memeriksa:** Klik header kolom untuk mengurutkan, hover batang `Rincian`, dan klik sebuah baris model untuk memastikan filter model aktif/nonaktif.

- [ ] **25. [P-25] Tabel `"Semua run"`, Penghitung & Paginasi (`#truns`, `#cnt`, `button#more`)**
  - **Sumber kode:** `HEAD:index.html` baris 143, 211–212, 312–315, 349, 352–353.
  - **Isi data & rumus:** Kanan judul menampilkan `#cnt` `"<ditampilkan> dari <total>"` (`S.limit` awal = `40` setiap halaman dimuat). Tabel memuat **11 kolom**:
    1. `Selesai` (sort key `end`, default `["end", -1]`): `MM-DD HH:MM`
    2. `Workspace` (`project`)
    3. `Task` (`task`)
    4. `Model` (`model`): kotak warna `.sw` + `mname(r.model)`
    5. `Status` (`status`): hijau `.ok` bila `"SUCCESS"`, merah `.bad` bila gagal
    6. `Token` (`tokens`, rata kanan): `fn(r.tokens)`
    7. `In` (sort key `tokens`, rata kanan): `r.usage ? fn(r.usage.in) : ""`
    8. `Out` (sort key `tokens`, rata kanan): `r.usage ? fn(r.usage.out) : ""`
    9. `Durasi` (`dur`, rata kanan): `fd(r.end - r.start)`
    10. `Token/mnt` (sort key `tokens`, rata kanan): `r.dur > 30 ? fn(r.tokens / (r.dur / 60)) : ""`
    11. `FB` (`fb`, rata kanan): `r.fb || ""`
    Tombol `#more` `"Tampilkan lebih banyak"` hanya ditampilkan bila `rows.length > S.limit`.
  - **Interaksi:**
    - Klik header kolom (`th[data-s="runs:<key>"]`) mengurutkan tabel (disimpan di `S.sort.runs`).
    - Klik baris (`tr[data-id]`) membuka Drawer Run (`openRun(r.id)`).
    - Klik `#more` menambah `S.limit += 60` dan merender baris berikutnya.
  - **Cara memeriksa:** Verifikasi ke-11 kolom tampil beserta label `"40 dari <total>"`, uji klik sort kolom, klik `"Tampilkan lebih banyak"` untuk memuat +60 baris, dan klik salah satu baris untuk membuka Drawer Run.

---

## 4. Tab Leaderboard (`#v-leaderboard`)

- [ ] **1. [L-01] Header Leaderboard, Pemilih Rentang (`#lbrng`) & Pengelompokan (`#lbby`)**
  - **Sumber kode:** `HEAD:index.html` baris 65, 147–149, 211, 481 (`cutOf`), 492, 499, 507–510.
  - **Isi data & rumus:** `<header>` utama disembunyikan. Menampilkan judul `"Leaderboard"` + subjudul `"peringkat pekerja"`, grup 4 chip rentang waktu `#lbrng` (`Hari ini`=1, `7 hari`=7 default `S.lbDays`, `30 hari`=30, `Semua`=3650), serta grup 2 chip dimensi `#lbby` (`Model`=`model` default `S.lbBy`, `Workspace`=`project`).
  - **Interaksi:** Klik `#lbrng` mengubah `S.lbDays`; klik `#lbby` mengubah `S.lbBy`; keduanya disimpan ke `localStorage("wd")` dan merender ulang Leaderboard (`renderLb()`).
  - **Cara memeriksa:** Beralih antara `"Model"` dan `"Workspace"` serta antar-rentang waktu di Leaderboard; pastikan podium, keempat papan, dan tabel klasemen langsung berganti.

- [ ] **2. [L-02] Podium 3 Besar Juara Umum (`#lbpod`)**
  - **Sumber kode:** `HEAD:index.html` baris 56–60, 150, 480 (`MEDAL`), 495–497, 500–501, 511.
  - **Isi data & rumus:** Menampilkan maksimal 3 peserta teratas (`overall.slice(0, 3)`) berdasarkan skor gabungan:
    - **Rumus skor (`o.score`):** Untuk N peserta aktif (`runs > 0`), peringkat `r` (`1..N`) di tiap papan memberi `N - r + 1` poin; skor total adalah jumlah poin dari 4 papan (`kerja`, `uptime`, `token`, `kontribusi`). Seri skor diputus oleh peringkat `Kontribusi` (`rank.done` lebih kecil menang).
    - **Isi kartu (`.pcard`):** Lencana medali bulat `1` (`#d4a017` emas), `2` (`#9aa4ad` perak), `3` (`#b8733a` perunggu); nama peserta (`mname` untuk model) + lencana hijau berkedip `"bekerja"` bila `o.live > 0`; teks `"Skor <score> · #<r1> kerja · #<r2> uptime · #<r3> token · #<r4> kontribusi"`; serta 4 metrik `.pmet`: `<ok> tugas selesai`, `<fd(up)> uptime kerja`, `<fn(tok)> token`, dan `<files> berkas diubah`. Kosong bila tidak ada peserta.
  - **Interaksi:**
    - Hover kartu menampilkan tooltip `"Juara umum #<1|2|3>\nKlik untuk melihat di Pantau"`.
    - Klik kartu (`[data-lb]`) mengatur `S.days = S.lbDays`, `S.day = ""`, dan `S.model = k` (atau `S.project = k`), menyimpan ke `localStorage("wd")`, lalu berpindah ke tab **Pantau** yang terfilter ke peserta tersebut.
  - **Cara memeriksa:** Periksa ke-3 kartu podium beserta medali, rincian skor 4 kategori, dan 4 angka metrik; hover untuk melihat tooltip, lalu klik satu kartu podium dan pastikan berpindah ke tab Pantau dengan filter peserta terpasang.

- [ ] **3. [L-03] Papan Kategori `"Paling banyak bekerja"` (`#lbboards` papan 1)**
  - **Sumber kode:** `HEAD:index.html` baris 61–63, 151, 483, 487–490 (`lbAgg`), 500, 502–503, 511.
  - **Isi data & rumus:** Menampilkan maksimal **8 peserta teratas** (kanan judul menampilkan `"<N> peserta"` bila `N > 8`) diurutkan menurun berdasarkan total `o.runs` (run selesai + worker `live`), tie-breaker `o.ok`. Setiap baris memuat nomor medali, swatch warna, nama (+ titik hijau `.dot.on` bila `o.live > 0`), batang proporsi terhadap peringkat 1, nilai `"<runs> run"`, dan subteks `"<ok> sukses · <runs - ok - live> gagal[ · <live> berjalan]"`. Empty state (bila seluruh data kosong): `"Belum ada data pada rentang ini."`.
  - **Interaksi:** Hover baris menampilkan tooltip nama, nilai, dan subteks; klik baris membuka Pantau terfilter ke peserta tersebut.
  - **Cara memeriksa:** Pastikan papan `"Paling banyak bekerja"` mengurutkan peserta menurut jumlah run beserta rincian sukses/gagal/berjalan, menampilkan tooltip saat di-hover, dan memfilter Pantau saat diklik.

- [ ] **4. [L-04] Papan Kategori `"Uptime kerja nyata"` (`#lbboards` papan 2)**
  - **Sumber kode:** `HEAD:index.html` baris 151, 484, 487–490, 502–503, 511.
  - **Isi data & rumus:** Top 8 berdasarkan `o.up` (`union` interval hanya dari run `"SUCCESS"` dan worker `live`; durasi run gagal tidak dihitung ke `up` melainkan diakumulasi ke `o.waste`), tie-breaker `o.ok`. Nilai kanan `fd(o.up)` dan subteks `"<fd(o.waste)> terbuang di run gagal"`.
  - **Interaksi:** Hover menampilkan tooltip; klik baris membuka Pantau terfilter ke peserta tersebut.
  - **Cara memeriksa:** Pastikan papan `"Uptime kerja nyata"` menampilkan durasi kerja bersih dan mencantumkan waktu yang terbuang di run gagal pada subteks.

- [ ] **5. [L-05] Papan Kategori `"Token terpakai"` (`#lbboards` papan 3)**
  - **Sumber kode:** `HEAD:index.html` baris 151, 485, 487–490, 502–503, 511.
  - **Isi data & rumus:** Top 8 berdasarkan `o.tok` (semua token run selesai baik sukses maupun gagal + `in + out` worker `live`), tie-breaker `o.runs`. Nilai kanan `fn(o.tok)` dan subteks `"<round(100 * tokWaste / tok)>% terbuang di run gagal"` (`tokWaste` = jumlah token pada run non-`"SUCCESS"`).
  - **Interaksi:** Hover menampilkan tooltip; klik baris membuka Pantau terfilter.
  - **Cara memeriksa:** Pastikan papan `"Token terpakai"` menampilkan total token dan persentase token terbuang pada run gagal.

- [ ] **6. [L-06] Papan Kategori `"Kontribusi"` (`#lbboards` papan 4)**
  - **Sumber kode:** `HEAD:index.html` baris 151, 486–490, 493–494, 502–503, 511; `server.ts` baris 60–63 (`countFiles`).
  - **Isi data & rumus:** Top 8 berdasarkan `o.ok` (jumlah tugas selesai / run `"SUCCESS"`), tie-breaker `o.files` (jumlah butir berkas pada seksi `## Files changed` laporan worker). Nilai kanan `"<ok> tugas"` dan subteks `"<files> berkas diubah · <round(100 * ok / totDone)>% dari semua tugas"`.
  - **Interaksi:** Hover menampilkan tooltip; klik baris membuka Pantau terfilter.
  - **Cara memeriksa:** Pastikan papan `"Kontribusi"` menampilkan jumlah tugas selesai, jumlah berkas diubah, serta porsi persentase terhadap seluruh tugas selesai.

- [ ] **7. [L-07] Tabel `"Klasemen lengkap"` (`#lbtable`)**
  - **Sumber kode:** `HEAD:index.html` baris 64, 152, 500, 504–505, 511.
  - **Isi data & rumus:** Menampilkan seluruh peserta berurutan menurut `overall` (Juara umum) dalam **12 kolom**:
    1. `#` (peringkat `1..N`)
    2. `Model` atau `Workspace` (sesuai `S.lbBy`, dengan kotak warna `.sw` dan titik hijau `.dot.on` bila `o.live > 0`)
    3. `Skor` (`o.score`)
    4. `Run` (`<runs>` + sub-peringkat `#<rank.runs>`)
    5. `Uptime kerja` (`<fd(up)>` + `#<rank.up>`)
    6. `Token` (`<fn(tok)>` + `#<rank.tok>`)
    7. `Tugas selesai` (`<ok>` + `#<rank.done>`)
    8. `Berkas` (`nf.format(o.files)`)
    9. `Sukses` (`Math.round(100 * o.ok / Math.max(1, o.runs - o.live)) + "%"`)
    10. `Waktu terbuang` (`fd(o.waste)`)
    11. `Token terbuang` (`o.tok ? Math.round(100 * o.tokWaste / o.tok) + "%" : "-"`)
    12. `Token/tugas` (`o.ok ? fn(o.tok / o.ok) : "-"`)
    Kosong bila tidak ada peserta pada rentang terpilih.
  - **Interaksi:** Klik baris mana saja (`tr[data-lb]`) membuka tab Pantau yang difilter ke peserta dan rentang waktu tersebut (header kolom tidak memiliki fungsi sort).
  - **Cara memeriksa:** Periksa ke-12 kolom pada `"Klasemen lengkap"`, pastikan empat kolom utama mencantumkan label kecil `#peringkat`, dan klik sebuah baris untuk berpindah ke Pantau terfilter.

- [ ] **8. [L-08] Akordeon Penjelasan `"Cara menghitung"` (`#v-leaderboard > details`)**
  - **Sumber kode:** `HEAD:index.html` baris 85, 153–160.
  - **Isi data & rumus:** Kartu `<details>` tertutup secara default dengan judul `"Cara menghitung"`. Berisi penjelasan rumus untuk **Paling banyak bekerja**, **Uptime kerja nyata**, **Token terpakai**, **Kontribusi**, **Juara umum**, serta petunjuk klik baris untuk membuka Pantau terfilter.
  - **Interaksi:** Klik `<summary>` membuka dan menutup isi penjelasan.
  - **Cara memeriksa:** Klik `"Cara menghitung"` di bagian bawah Leaderboard dan pastikan kelima definisi metrik serta petunjuk interaksi tampil lengkap.

---

## 5. Tab Kelola (`#v-kelola`)

- [ ] **1. [K-01] Judul Halaman Kelola (`#v-kelola > h1.pgt`)**
  - **Sumber kode:** `HEAD:index.html` baris 67, 164.
  - **Isi data & rumus:** `<header>` utama disembunyikan. Menampilkan judul `"Kelola"` disertai subjudul redup `"rantai worker dan model"` (EN: `"Manage"` / `"worker chains and models"`).
  - **Interaksi:** Tidak ada.
  - **Cara memeriksa:** Pastikan judul `"Kelola"` dan subjudul `"rantai worker dan model"` tampil di atas baris kartu KPI tanpa bar filter Pantau.

- [ ] **2. [K-02] KPI `"Model di rantai"` (`#kkpi` kartu 1)**
  - **Sumber kode:** `HEAD:index.html` baris 165, 411, 413–414 (`renderKelola`).
  - **Isi data & rumus:** Nilai `inChain.size` (jumlah `link` model unik yang terdaftar di `draft.roles` lintas kelima peran), subteks `"unik di semua peran"`, tanpa sparkline.
  - **Interaksi:** Bereaksi langsung terhadap perubahan `draft` (tambah/hapus model sebelum klik Simpan).
  - **Cara memeriksa:** Tambahkan atau hapus sebuah model unik pada salah satu peran, pastikan angka `"Model di rantai"` langsung bertambah atau berkurang.

- [ ] **3. [K-03] KPI `"Aktif / siap"` (`#kkpi` kartu 2)**
  - **Sumber kode:** `HEAD:index.html` baris 411–414.
  - **Isi data & rumus:** Jumlah model di `inChain` yang tidak dimatikan global (`!off.has(l)`) dan memiliki `M[l]?.state` bernilai `"ok"` atau `"ready"`; subteks `"bisa dipakai sekarang"`.
  - **Interaksi:** Bereaksi langsung saat saklar global `Aktif` atau isi rantai diubah.
  - **Cara memeriksa:** Matikan saklar global salah satu model di rantai yang berstatus Aktif/Siap, pastikan angka KPI `"Aktif / siap"` langsung berkurang 1.

- [ ] **4. [K-04] KPI `"Sedang limit"` (`#kkpi` kartu 3)**
  - **Sumber kode:** `HEAD:index.html` baris 412–414; `server.ts` baris 330–342 (`chainView`).
  - **Isi data & rumus:** Jumlah model unik di `inChain` yang berstatus `M[l]?.state === "quota"`; subteks `"di rantai"`.
  - **Interaksi:** Baca-saja (mengikuti `draft` dan status kuota server).
  - **Cara memeriksa:** Pastikan angka KPI `"Sedang limit"` sesuai dengan jumlah model unik di dalam rantai peran yang menyandang lencana merah `"Sedang limit"`.

- [ ] **5. [K-05] KPI `"Tidak ada di CLI"` (`#kkpi` kartu 4)**
  - **Sumber kode:** `HEAD:index.html` baris 412–414; `server.ts` baris 333–334, 341.
  - **Isi data & rumus:** Jumlah model unik di `inChain` yang berstatus `M[l]?.state === "missing"` (katalog CLI penyedia sudah terbaca namun ID model tidak ditemukan); subteks `"di rantai"`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Tidak ada di CLI"` menampilkan jumlah model rantai berstatus `"Tidak ada di CLI"` dengan subteks `"di rantai"`.

- [ ] **6. [K-06] KPI `"Sedang bekerja"` (`#kkpi` kartu 5)**
  - **Sumber kode:** `HEAD:index.html` baris 412–414; `server.ts` baris 323, 342.
  - **Isi data & rumus:** `sum("busy")` — total seluruh worker yang sedang berjalan di seluruh model katalog; subteks `"worker aktif"`.
  - **Interaksi:** Baca-saja (diperbarui via SSE `chain`).
  - **Cara memeriksa:** Pastikan angka `"Sedang bekerja"` sama dengan jumlah total worker aktif tanpa filter.

- [ ] **7. [K-07] KPI `"Token hari ini"` (`#kkpi` kartu 6)**
  - **Sumber kode:** `HEAD:index.html` baris 412–414; `server.ts` baris 344.
  - **Isi data & rumus:** `fn(sum("tokToday"))` — jumlah token selesai hari ini dari seluruh model di `CH.models`; subteks `"semua model"`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Token hari ini"` tampil dengan format angka singkat (`fn`) dan subteks `"semua model"`.

- [ ] **8. [K-08] KPI `"Token 7 hari"` (`#kkpi` kartu 7)**
  - **Sumber kode:** `HEAD:index.html` baris 412–414; `server.ts` baris 319, 344.
  - **Isi data & rumus:** `fn(sum("tok7"))` — jumlah token 7×24 jam terakhir (`r.end >= now - 7 * 86400`) dari seluruh model; subteks `"semua model"`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Token 7 hari"` tampil dengan subteks `"semua model"`.

- [ ] **9. [K-09] KPI `"Token total"` (`#kkpi` kartu 8)**
  - **Sumber kode:** `HEAD:index.html` baris 412–414; `server.ts` baris 343.
  - **Isi data & rumus:** `fn(sum("tokens"))` — akumulasi seluruh token sepanjang catatan dari semua model; subteks `"sepanjang catatan"`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu ke-8 `"Token total"` tampil dengan subteks `"sepanjang catatan"`.

- [ ] **10. [K-10] Bilah Aksi Rantai Worker & Pesan Status (`#kmsg`, `#kdefault`, `#krevert`, `#ksave`)**
  - **Sumber kode:** `HEAD:index.html` baris 166–167, 400 (`KH`), 436–445 (`touch`, `loadChain`, `saveChain`), 470–472; `server.ts` baris 242–271, 443–449.
  - **Isi data & rumus:** Header kartu `"Rantai worker per peran"` memuat:
    - Teks status `#kmsg`: `"Belum disimpan"` saat `dirty` tanpa pesan khusus; `"Default dimuat; klik Simpan untuk menerapkan."` setelah klik default; `"Tersimpan <HH:MM>. Berlaku untuk task berikutnya."` setelah simpan sukses; atau pesan galat merah `.bad` (validasi gagal, konflik revisi `409`, gagal jaringan).
    - Tiga tombol: `"Kembalikan default"` (`#kdefault`, selalu aktif), `"Batalkan"` (`#krevert`, `disabled` bila `!dirty`), dan `"Simpan"` (`#ksave.pri`, `disabled` bila `!dirty`).
    - Paragraf penjelasan prioritas atas-ke-bawah, pengurutan seret/`▲▼`, berlaku untuk **task berikutnya**, dan aturan `worker.sh` untuk auditor (memindahkan model penulis kode ke urutan terakhir).
  - **Interaksi:**
    - Klik `#kdefault` menyalin `CH.defaults` ke `draft` dan menyalakan `dirty` (belum menulis ke server).
    - Klik `#krevert` memulihkan `draft` ke `CH.cfg` dan mematikan `dirty`.
    - Klik `#ksave` mengirim `PUT /api/chain` ber-header `x-wd: 1` dengan payload `{roles, disabled, rev}`.
  - **Cara memeriksa:** Pastikan tombol `"Batalkan"` dan `"Simpan"` nonaktif saat belum ada perubahan; ubah satu centang lalu pastikan muncul `"Belum disimpan"` dan kedua tombol aktif; uji `"Batalkan"`, `"Kembalikan default"`, serta `"Simpan"`.

- [ ] **11. [K-11] Lima Kartu Peran & Pengelolaan Baris Rantai (`#kroles`)**
  - **Sumber kode:** `HEAD:index.html` baris 71–79, 168, 398 (`RL`), 405–426 (`stTip`, `stTag`, `renderKelola`), 446–452 (`move`), 458–460, 465–469 (drag-and-drop).
  - **Isi data & rumus:** Menampilkan `<div class="empty">Memuat…</div>` saat `CH === null`, lalu merender **5 kartu peran**: `Backend`, `Frontend`, `Design`, `QA`, `Auditor`. Setiap kartu menampilkan:
    - Header `"<Nama Peran>"` + `"<eff.length> aktif dari <list.length>"` (`eff` = model yang `on === true` dan tidak dimatikan global).
    - Daftar baris `.lrow` (diberi class `.dim` redup bila tidak efektif):
      1. Pegangan seret `⋮⋮` (`title="Seret untuk mengurutkan"`)
      2. Nomor urut `1..N` (`.ord`)
      3. Kotak centang aktif di peran tersebut (`input[data-act="tog"]`)
      4. Nama sandi tebal `lname(x.link)` dan subteks `"<x.link> · <fn(tokens)> token · <runs> run"`
      5. Lencana status `stTag`: `"Dimatikan"` (bila global off), `"Aktif"` (hijau `.ok`), `"Siap"` (biru `.ready`), `"Sedang limit"` (merah `.bad`), atau `"Tidak ada di CLI"` (kuning `.warn`), ditambah lencana hijau berkedip `"bekerja ×<busy>"` bila `m.busy > 0`
      6. Tombol naik `▲` (`disabled` di indeks `0`), turun `▼` (`disabled` di indeks terakhir), dan hapus `✕` (`data-act="rm"`).
    - Kaki kartu `"Urutan efektif: <Model 1 → Model 2 → ...>"`.
    - Peringatan merah `.warnbox` `"⚠ Minimal satu model harus aktif agar bisa disimpan."` apabila `eff.length === 0`.
  - **Interaksi:**
    - Seret-lepas (`dragstart`/`dragover`/`drop`/`dragend`) baris di dalam peran yang sama untuk mengubah prioritas (target drop diberi garis putus-putus `.over`).
    - Klik `▲` / `▼` menggeser posisi; klik `✕` menghapus baris dari peran; klik centang menyalakan/mematikan model pada peran tersebut.
    - Hover lencana status menampilkan tooltip `#tip` (`stTip`: waktu run sukses terakhir, waktu pulih/kena kuota, alasan tidak ada di CLI, atau keterangan siap).
  - **Cara memeriksa:** Periksa kelima kartu peran; coba seret baris model dan klik `▲`/`▼` untuk melihat `"Urutan efektif"` berubah; matikan semua model pada satu peran untuk memunculkan pesan peringatan `⚠`; hover lencana status untuk melihat tooltip; lalu klik `"Batalkan"`.

- [ ] **12. [K-12] Penambahan Model ke Peran (Dropdown Katalog & Ketik Manual)**
  - **Sumber kode:** `HEAD:index.html` baris 399 (`LINK_RE`), 422, 424–425, 453–456, 462.
  - **Isi data & rumus:** Di bawah daftar baris tiap peran terdapat:
    1. `<select data-act="add">` beropsi awal `"+ Tambah model…"` dengan 2 `<optgroup>`: `"Antigravity"` dan `"opencode"`, berisi model yang ada di katalog CLI (`inCatalog`) namun belum ada di peran tersebut, diurutkan menurut `tokens` menurun, berlabel `"<mname(id)>[ (<id>)]"`.
    2. Akordeon `<details><summary>Ketik manual</summary>` berisi input teks ber-placeholder `"oc:nama-model atau agy:nama-model"` dan tombol `"Tambah"` (`data-act="manual"`).
  - **Interaksi:**
    - Memilih model dari dropdown langsung menambahkan `{link, on: true}` ke urutan terakhir peran tersebut.
    - Klik `"Tambah"` memvalidasi pola `/^(oc|agy):[A-Za-z0-9._\-\/]{1,80}$/` (galat merah di `#kmsg`: `"Format harus oc:<model> atau agy:<model>"`) serta menolak duplikat di peran yang sama (`"Model sudah ada di <Peran>"`), lalu menambahkan model ke peran bila valid.
  - **Cara memeriksa:** Uji memilih satu model dari dropdown `"+ Tambah model…"`, uji membuka `"Ketik manual"` dengan input salah (pastikan pesan galat merah muncul) dan input valid `oc:uji-model`, lalu klik `"Batalkan"`.

- [ ] **13. [K-13] Kontrol Header `"Katalog model"` (`#kcat`, `select#kshow`, `button#kcatr`)**
  - **Sumber kode:** `HEAD:index.html` baris 169–170, 396 (`KS`), 429, 435, 473–474; `server.ts` baris 281–290, 450.
  - **Isi data & rumus:** Header kartu `"Katalog model"` menampilkan:
    - Teks info CLI `#kcat`: `"Katalog CLI: <agy> Antigravity, <oc> opencode · diperbarui <HH:MM>[ · gagal membaca: <err>]"` (atau `"Memuat katalog dari CLI…"`).
    - Dropdown filter `#kshow` dengan 3 pilihan: `"Semua"` (`all`, default), `"Hanya di rantai"` (`chain`), `"Pernah dipakai"` (`used`, syarat `m.runs > 0`).
    - Tombol `"Segarkan katalog"` (`#kcatr`).
    - Paragraf keterangan fungsi saklar global **Aktif** dan definisi status `"Aktif"` (run sukses < 7 hari), `"Siap"`, serta `"Sedang limit"`.
  - **Interaksi:**
    - Mengubah `#kshow` menyaring baris tabel `#kmodels` secara instan.
    - Klik `#kcatr` menonaktifkan tombol sementara, menampilkan `"Membaca katalog dari CLI…"` di `#kmsg`, mengirim `POST /api/chain/catalog` (`x-wd: 1`), memperbarui katalog, dan menampilkan `"Katalog diperbarui"` (atau `"Gagal membaca katalog"`).
  - **Cara memeriksa:** Ubah filter dropdown antara `"Semua"`, `"Hanya di rantai"`, dan `"Pernah dipakai"`, lalu klik `"Segarkan katalog"` dan pastikan ringkasan jumlah model CLI serta jam pembaruan tampil.

- [ ] **14. [K-14] Tabel `"Katalog model"` & Saklar Global (`#kmodels`)**
  - **Sumber kode:** `HEAD:index.html` baris 171, 396–398 (`PROV`, `RS`), 428–434, 449, 461.
  - **Isi data & rumus:** Tabel **13 kolom** (seluruh kolom memiliki fitur klik sort, default `["tokens", -1]`):
    1. `Aktif` (sort key `act`): kotak centang saklar global (`input[data-act="gtog"]`, tidak tercentang bila `link` ada di `draft.disabled`)
    2. `Model` (`name`): nama sandi tebal `mname(m.id)` + subteks ID asli `m.id` dan `· <m.label>` bila tersedia dari CLI Antigravity
    3. `Penyedia` (`prov`): `"opencode"`, `"Antigravity"`, atau `"OmniRush"`
    4. `Status` (`state`): lencana `stTag` + lencana `"bekerja ×<busy>"` bila aktif bekerja
    5. `Peran` (`roles`): singkatan peran tempat model berada di `draft.roles` (`BE`, `FE`, `DES`, `QA`, `AUD` dipisah spasi, atau `"-"`)
    6. `Token total` (`tokens`, rata kanan): `fn(m.tokens)`
    7. `7 hari` (`tok7`, rata kanan): `fn(m.tok7)`
    8. `Hari ini` (`tokToday`, rata kanan): `fn(m.tokToday)`
    9. `Run` (`runs`, rata kanan): `m.runs`
    10. `Sukses` (`sukses`, rata kanan): `m.runs ? Math.round(100 * m.okRuns / m.runs) + "%" : "-"`
    11. `Rata²/run` (`avg`, rata kanan): `m.runs ? fn(m.tokens / m.runs) : "-"`
    12. `Waktu kerja` (`work`, rata kanan): `fd(m.work)`
    13. `Terakhir` (`last`, rata kanan): `ft(m.last)` (`MM-DD HH:MM` atau `"-"`)
  - **Interaksi:**
    - Klik header kolom (`th[data-ks]`) mengurutkan tabel (arah awal naik untuk `name`, `prov`, `state`, `roles`; turun untuk lainnya).
    - Klik kotak centang `Aktif` (`gtog`) memindahkan model masuk/keluar `draft.disabled`, langsung mengubah statusnya menjadi `"Dimatikan"` dan meredupkannya di seluruh kartu peran sekaligus tanpa menghapus posisinya, serta menandai `dirty`.
    - Hover lencana `Status` memunculkan tooltip `stTip`.
  - **Cara memeriksa:** Periksa ke-13 kolom tabel Katalog model, uji klik pengurutan kolom, matikan centang `Aktif` pada satu model rantai dan pastikan model tersebut otomatis berstatus `"Dimatikan"` di semua kartu peran di atas, lalu klik `"Batalkan"`.

---

## 6. Tab Claude (`#v-claude`)

- [ ] **1. [C-01] Header Tab Claude & Pemilih Rentang Waktu (`#crng`)**
  - **Sumber kode:** `HEAD:index.html` baris 67, 175–176, 522, 524, 563, 565–566.
  - **Isi data & rumus:** `<header>` utama disembunyikan. Menampilkan judul `"Claude"` + subjudul `"token sesi PM dan subagent"` serta 4 chip rentang waktu `#crng` (`Hari ini`=1, `7 hari`=7 default `S.cDays`, `30 hari`=30, `Semua`=3650). Menyaring `CL.rows` berdasarkan `r.d >= dk(cutOf(S.cDays)) || S.cDays >= 3650`.
  - **Interaksi:** Klik chip `#crng` mengubah `S.cDays`, menyimpan ke `localStorage("wd")`, dan merender ulang `renderClaude()`.
  - **Cara memeriksa:** Klik keempat chip rentang waktu di tab Claude; pastikan chip aktif berganti dan seluruh KPI, grafik, serta tabel sesi menyesuaikan rentang.

- [ ] **2. [C-02] KPI `"Token hari ini"` (`#ckpi` kartu 1)**
  - **Sumber kode:** `HEAD:index.html` baris 521 (`ctok`), 525, 527, 530, 533; `claude.ts` baris 68, 146–148.
  - **Isi data & rumus:** Rumus token Claude `ctok(r) = r.i + r.cc + r.o` (input baru + input tertulis ke cache + output). Nilai utama `fn(sum(tdRows, ctok))` dari baris bertanggal hari ini (`r.d === dk(now)`, tidak terpengaruh `S.cDays`); subteks `"<nf.format(balasan_hari_ini)> balasan"`; dilengkapi sparkline `dsum(ctok)` pada rentang terpilih.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu pertama menampilkan total token Claude hari ini, jumlah balasan hari ini pada subteks, dan grafik sparkline.

- [ ] **3. [C-03] KPI `"Token (rentang)"` (`#ckpi` kartu 2)**
  - **Sumber kode:** `HEAD:index.html` baris 526–528, 530, 533.
  - **Isi data & rumus:** Nilai `fn(tot)` (`tot = sum(rows, ctok)` pada rentang `S.cDays`), subteks `"rata-rata <fn(tot / nd)>/hari"` (`nd = Math.max(1, byDay.length)`), dilengkapi sparkline `dsum(ctok)`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Token (rentang)"` menampilkan total token rentang aktif beserta rata-rata per hari dan sparkline.

- [ ] **4. [C-04] KPI `"Output"` (`#ckpi` kartu 3)**
  - **Sumber kode:** `HEAD:index.html` baris 528, 531, 533.
  - **Isi data & rumus:** Nilai `fn(out)` (`sum(rows, r => r.o)`), subteks `"termasuk thinking <fn(th)>"` (`th = sum(rows, r => r.th)`), dilengkapi sparkline `dsum(r => r.o)`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Output"` mencantumkan nilai token output, subteks jumlah token thinking, dan sparkline.

- [ ] **5. [C-05] KPI `"Cache dibaca"` (`#ckpi` kartu 4)**
  - **Sumber kode:** `HEAD:index.html` baris 528, 531, 533.
  - **Isi data & rumus:** Nilai `fn(cr)` (`sum(rows, r => r.cr)`), subteks `"<cr + inp ? Math.round(100 * cr / (cr + inp)) : 0>% dari input dibaca dari cache"` dengan `inp = sum(rows, r => r.i + r.cc)`, dilengkapi sparkline `dsum(r => r.cr)`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Cache dibaca"` menampilkan angka cache read dan persentase rasio cache terhadap total input (`cr + i + cc`).

- [ ] **6. [C-06] KPI `"Balasan"` (`#ckpi` kartu 5)**
  - **Sumber kode:** `HEAD:index.html` baris 528, 532–533; `claude.ts` baris 10, 69–70.
  - **Isi data & rumus:** Nilai `nf.format(msgs)` (`sum(rows, r => r.n)`, jumlah pesan asisten unik yang telah dideduplikasi per `message.id`), subteks `"rata-rata <fn(msgs ? tot / msgs : 0)> token"`, dilengkapi sparkline `dsum(r => r.n)`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Balasan"` menampilkan jumlah balasan terformat ribuan, rata-rata token per balasan, dan sparkline.

- [ ] **7. [C-07] KPI `"Sesi"` (`#ckpi` kartu 6)**
  - **Sumber kode:** `HEAD:index.html` baris 529, 532–533.
  - **Isi data & rumus:** Nilai `nf.format(inRange.size)` (jumlah sesi unik pada `rows`), subteks `"<live.length> aktif sekarang"` (`live` = sesi dengan pesan terakhir `now - s.z < 900` detik / 15 menit), tanpa sparkline.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan angka `"Sesi"` cocok dengan total sesi pada tabel `"Sesi"` (`dari <total>`) dan subteksnya cocok dengan jumlah baris di tabel `"Sedang aktif"`.

- [ ] **8. [C-08] KPI `"Subagent"` (`#ckpi` kartu 7)**
  - **Sumber kode:** `HEAD:index.html` baris 528, 532–533; `claude.ts` baris 51–54.
  - **Isi data & rumus:** Nilai `tot ? Math.round(100 * subTok / tot) + "%" : "-"` (`subTok` = jumlah `ctok` baris dari berkas `subagents/*.jsonl`), subteks `"<fn(subTok)> token dari subagent"`, tanpa sparkline.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Subagent"` menampilkan persentase porsi subagent (atau `"-"`) beserta jumlah token subagent di subteks.

- [ ] **9. [C-09] Tabel `"Sedang aktif"` (`#clive`)**
  - **Sumber kode:** `HEAD:index.html` baris 179, 392, 529, 535.
  - **Isi data & rumus:** Menyaring `CL.sessions` dengan syarat `now - s.z < 900` detik (aktif dalam 15 menit terakhir). Bila kosong: `"Tidak ada sesi Claude yang aktif."`. Bila ada, tabel **4 kolom**:
    1. `Sesi`: titik `.dot` (menjadi `.dot.on` hijau berkedip bila `now - s.z < 60` detik, abu-abu bila `60..899` detik) + judul sesi `s.t` (fallback 8 karakter awal `s.id`)
    2. `Proyek`: nama folder proyek `s.p`
    3. `Token` (rata kanan): `fn(st)` — total token keseluruhan sesi tersebut
    4. `Aktivitas` (rata kanan, `data-lact`): `ago(now - s.z)`, diperbarui otomatis tiap 1 detik.
  - **Interaksi:** Baca-saja (`cursor: default`).
  - **Cara memeriksa:** Periksa kartu `"Sedang aktif"` di tab Claude; pastikan sesi yang baru membalas dalam 15 menit tampil dengan 4 kolom dan waktu `Aktivitas` berdetak tiap detik (atau pesan kosong bila tidak ada sesi aktif).

- [ ] **10. [C-10] Panel Perbandingan `"Claude vs worker"` (`#ccmp`)**
  - **Sumber kode:** `HEAD:index.html` baris 180, 537–541.
  - **Isi data & rumus:** Membandingkan pemakaian token pada jendela waktu `S.cDays` yang sama (`all = Math.max(1, wk + tot)`):
    - Batang proporsi horizontal (tinggi 14px) berwarna terakota `#d97757` (Claude) dan biru `#3b82f6` (Worker).
    - Baris 1: `"Claude (PM dan subagent)"` — `fn(tot)` beserta `(<(100 * tot / all).toFixed(0)>%)`.
    - Baris 2: `"Worker (opencode dan Antigravity)"` — `fn(wk)` beserta `(<(100 * wk / all).toFixed(0)>%)`, dengan `wk` = jumlah `r.tokens` run selesai dalam rentang `cut` + jumlah `in + out` seluruh `D.live`.
    - Catatan kaki: `"Rentang yang sama. Token worker dihitung input + output, token Claude input baru + cache tertulis + output."`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan kartu `"Claude vs worker"` menampilkan batang dua warna, angka & persentase masing-masing pihak yang berjumlah ~100%, serta catatan kaki perbedaan rumus perhitungan.

- [ ] **11. [C-11] Grafik Batang `"Per hari"`, Pemilih Metrik & Legenda (`#cdays`, `#cmetric`, `#cleg`)**
  - **Sumber kode:** `HEAD:index.html` baris 182, 520 (`cname`), 522, 543–554, 563, 566–567.
  - **Isi data & rumus:** Kartu `"Per hari"` memiliki 3 chip `#cmetric`:
    - `data-m="tok"`: `"Token"` (default `S.cMetric`, menghitung `ctok(r)`)
    - `data-m="out"`: `"Output"` (`r.o`)
    - `data-m="msg"`: `"Pesan"` (`r.n` jumlah balasan)
    Grafik SVG batang bertumpuk per model Claude (nama diformat rapi oleh `cname(m)`, mis. `claude-sonnet-4-5` → `"Sonnet 4.5"`), 5 garis grid sumbu Y (`fn`), label `MM-DD` di sumbu X. Legenda `#cleg` menampilkan daftar model dengan swatch warna (class `.off` tercoret redup bila masuk `S.cHide`). Empty state: `"Tidak ada data pada rentang ini."`.
  - **Interaksi:**
    - Klik chip `#cmetric` mengubah `S.cMetric` (tersimpan di `localStorage("wd")`).
    - Klik item legenda (`[data-chide]`) men-toggle model di `S.cHide` (tersimpan di `localStorage("wd")`), menyembunyikan/menampilkan model pada grafik.
    - Hover segmen batang menampilkan tooltip `"<YYYY-MM-DD>\n<cname(m)>\n<v balasan | fn(v) token>"`.
  - **Cara memeriksa:** Ubah chip antara `Token`, `Output`, dan `Pesan`; hover batang untuk melihat tooltip; klik salah satu model di legenda untuk menyembunyikan dan memunculkannya kembali.

- [ ] **12. [C-12] Tabel `"Per model"` (`#cmod`)**
  - **Sumber kode:** `HEAD:index.html` baris 184, 556–558.
  - **Isi data & rumus:** Mengelompokkan `rows` per model Claude `r.m`, diurutkan menurun menurut `Token`, dalam **6 kolom**:
    1. `Model`: kotak warna `.sw` + `cname(o.k)`
    2. `Token` (rata kanan): `fn(o.tok)`
    3. `Output` (rata kanan): `fn(o.out)`
    4. `Cache dibaca` (rata kanan): `fn(o.cr)`
    5. `Balasan` (rata kanan): `nf.format(o.n)`
    6. `Rata²/balasan` (rata kanan): `fn(o.tok / o.n)`
    Empty state: `"Belum ada data."`.
  - **Interaksi:** Baca-saja (tanpa klik sort/filter).
  - **Cara memeriksa:** Pastikan tabel `"Per model"` di tab Claude menampilkan ke-6 kolom terurut dari pemakai token terbesar.

- [ ] **13. [C-13] Tabel `"Per proyek"` (`#cproj`)**
  - **Sumber kode:** `HEAD:index.html` baris 185, 556–557, 559.
  - **Isi data & rumus:** Mengelompokkan `rows` menurut folder proyek sesi (`sess.get(r.s)?.p ?? "?"`), diurutkan menurun menurut `Token`, dalam **6 kolom**: `Proyek`, `Token`, `Output`, `Cache dibaca`, `Balasan`, `Rata²/balasan`. Empty state: `"Belum ada data."`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan tabel `"Per proyek"` menampilkan nama folder proyek beserta 5 kolom metrik angka di kanannya.

- [ ] **14. [C-14] Tabel `"Sesi"`, Penghitung & Paginasi (`#csess`, `#ccnt`, `button#cmore`)**
  - **Sumber kode:** `HEAD:index.html` baris 187, 522, 560–562, 568.
  - **Isi data & rumus:** Kanan judul menampilkan `#ccnt` `"<ditampilkan> dari <total>"` (`S.cLimit` awal = `12` setiap muat halaman). Baris diurutkan menurut aktivitas terakhir terbaru (`b.s.z - a.s.z`) dalam **9 kolom**:
    1. `Sesi`: titik hijau berkedip `.dot.on` bila `now - s.z < 900` dtk + judul `s.t` (fallback 8 karakter awal `s.id`)
    2. `Proyek`: `s.p`
    3. `Mulai`: `MM-DD HH:MM` (`s.a`)
    4. `Terakhir`: `MM-DD HH:MM` (`s.z`)
    5. `Balasan` (rata kanan): `nf.format(o.n)` pada rentang
    6. `Token` (rata kanan): `fn(o.tok)` pada rentang
    7. `Output` (rata kanan): `fn(o.out)`
    8. `Cache dibaca` (rata kanan): `fn(o.cr)`
    9. `Subagent` (rata kanan): `o.tok ? Math.round(100 * o.sub / o.tok) + "%" : "-"`
    Empty state: `"Belum ada sesi."`. Tombol `#cmore` `"Tampilkan lebih banyak"` hanya tampil bila `sr.length > S.cLimit`.
  - **Interaksi:** Klik `#cmore` menambah `S.cLimit += 20` dan merender ulang daftar sesi.
  - **Cara memeriksa:** Periksa ke-9 kolom tabel `"Sesi"` dan penghitung `"12 dari <total>"`; bila sesi > 12, klik `"Tampilkan lebih banyak"` dan pastikan baris bertambah +20.

- [ ] **15. [C-15] Akordeon Penjelasan `"Cara menghitung"` (`#v-claude > details`)**
  - **Sumber kode:** `HEAD:index.html` baris 188–193.
  - **Isi data & rumus:** `<details class="card">` tertutup secara default berjudul `"Cara menghitung"`. Menjelaskan pembacaan `~/.claude/projects` (privasi tanpa menyimpan isi percakapan), rumus **Token** (`input baru + cache tertulis + output`) vs **Cache dibaca**, deduplikasi per ID pesan, definisi `"Sedang aktif"` (15 menit terakhir), dan catatan bukan tagihan biaya.
  - **Interaksi:** Klik `<summary>` membuka/menutup penjelasan.
  - **Cara memeriksa:** Klik `"Cara menghitung"` di bagian bawah tab Claude dan pastikan keempat paragraf penjelasan muncul lengkap.

---

## 7. Drawer Run (`#drawer`)

- [ ] **1. [D-01] Kerangka Panel Geser, Header Task & Kontrol Tutup (`#drawer`, `button#dx`)**
  - **Sumber kode:** `HEAD:index.html` baris 37–38, 196, 330–336 (`openRun`), 352, 359, 476.
  - **Isi data & rumus:** Panel geser sisi kanan (`width: min(560px, 100%)`), muncul saat diberi class `.open`. Bagian paling atas menampilkan nama `r.task` tebal (`15px`) di kiri dan tombol tutup `✕` (`#dx`) di kanan.
  - **Interaksi:**
    - Terbuka saat pengguna mengklik elemen `[data-id]` pada tabel `"Sedang berjalan"` (`#live`), `"Masalah & fallback"` (`#issues`), `"Semua run"` (`#truns`), atau balok Gantt `"Timeline"` (`#gantt`).
    - Tertutup saat mengklik tombol `✕` (`#dx`), menekan tombol keyboard `Escape`, atau berpindah tab (`setTab`).
  - **Cara memeriksa:** Klik salah satu run di tabel/Gantt untuk membuka drawer, pastikan judul task tampil di atas, lalu uji menutupnya dengan tombol `✕`, tombol `Escape`, dan pindah tab.

- [ ] **2. [D-02] Baris KV Identitas Run (5 Baris Pertama `.kv`)**
  - **Sumber kode:** `HEAD:index.html` baris 40, 331, 334–335 (`openRun`).
  - **Isi data & rumus:** Lima pasangan kunci-nilai pertama pada grid `.kv`:
    1. `Workspace`: `r.project`
    2. `Task`: `r.task`
    3. `Model`: `"<mname(r.model)> (<r.model>)"` (nama sandi diikuti ID model asli di dalam tanda kurung)
    4. `Peran / slot`: `"<r.role || '-'> / <r.slot || '-'>"`
    5. `Status`: `"RUNNING"` apabila worker masih `live` (`!r.end`), atau `r.status` bila sudah selesai.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Buka drawer pada satu run selesai dan satu run sedang berjalan; pastikan kelima baris (`Workspace`, `Task`, `Model` dengan ID dalam kurung, `Peran / slot`, `Status`) tampil sesuai.

- [ ] **3. [D-03] Baris KV Waktu & Durasi (Baris KV ke-6 s.d. ke-8)**
  - **Sumber kode:** `HEAD:index.html` baris 331, 334 (`openRun`).
  - **Isi data & rumus:**
    6. `Mulai`: `new Date(r.start * 1000).toLocaleString("id-ID")` (EN: `"en-GB"`)
    7. `Selesai`: `"berjalan…"` (EN: `"running…"`) bila `live`, atau `new Date(r.end * 1000).toLocaleString("id-ID")` bila selesai
    8. `Durasi`: `fd((live ? D.now : r.end) - r.start)`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan tanggal & waktu lengkap tampil di `Mulai` dan `Selesai` (atau `"berjalan…"` untuk worker aktif) diikuti `Durasi`.

- [ ] **4. [D-04] Baris KV Rincian Token & Laju (Baris KV ke-9 s.d. ke-14)**
  - **Sumber kode:** `HEAD:index.html` baris 331, 334 (`openRun`).
  - **Isi data & rumus:** Menggunakan `u = r.usage || r.tok` dan format angka penuh `nf.format` (bukan singkatan `fn`, kecuali `Token/menit`):
    9. `Token total`: bila `live` menampilkan `"<nf.format(r.tok.in + r.tok.out)> (sementara)"` (atau `"-"` bila `r.tok` belum ada); bila selesai menampilkan `nf.format(r.tokens)`
    10. `Token/menit`: bila `!live` dan `(end - start) > 30` dtk menampilkan `fn(r.tokens / ((end - r.start) / 60))`, selain itu `"-"`
    11. `Input`: `u ? nf.format(u.in) : "-"`
    12. `Output`: `u ? nf.format(u.out) : "-"`
    13. `Thinking`: `u ? nf.format(u.think) : "-"`
    14. `Cache dibaca`: `u ? nf.format(u.cache) : "-"`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan keenam baris token menampilkan angka presisi penuh berpemisah ribuan (bukan disingkat `rb`/`jt`), label `(sementara)` untuk worker aktif, serta nilai `"-"` bila rincian tidak tersedia.

- [ ] **5. [D-05] Baris KV Khusus Worker Sedang Berjalan (3 Baris Kondisional `live`)**
  - **Sumber kode:** `HEAD:index.html` baris 334 (`openRun`); `server.ts` baris 166–195 (`liveInfo`).
  - **Isi data & rumus:** Hanya ditampilkan apabila run berstatus `live` (`!r.end`):
    15. `Langkah`: `r.tok ? r.tok.steps : "-"`
    16. `Aktivitas terakhir`: `ago(D.now - r.act)`
    17. `Laporan awal`: `"sudah ditulis"` bila `r.hasReport === true` (berkas `<task>.report.md` sudah termodifikasi sejak `start`), atau `"belum"`.
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Buka drawer pada worker yang sedang berjalan (`RUNNING`), pastikan ketiga baris `Langkah`, `Aktivitas terakhir`, dan `Laporan awal` tampil, lalu buka run selesai dan pastikan ketiganya tidak ditampilkan.

- [ ] **6. [D-06] Baris KV Metadata Fallback, Sumber & Folder (3 Baris KV Terakhir)**
  - **Sumber kode:** `HEAD:index.html` baris 334 (`openRun`); `server.ts` baris 76, 107.
  - **Isi data & rumus:** Ditampilkan pada semua run (baris ke-15..17 untuk run selesai, atau ke-18..20 untuk run `live`):
    - `Fallback`: `r.fb || 0`
    - `Sumber`: `r.src || "ledger"` (`"ledger"` atau `"archive"`)
    - `Folder`: `r.workdir || "-"` (path direktori kerja workspace).
  - **Interaksi:** Baca-saja.
  - **Cara memeriksa:** Pastikan bagian bawah daftar KV selalu mencantumkan `Fallback`, `Sumber` (`ledger`/`archive`), dan `Folder` path workspace.

- [ ] **7. [D-07] Bagian `"Rantai worker"` (`#dd` seksi 1)**
  - **Sumber kode:** `HEAD:index.html` baris 38–39, 337–339 (`openRun`); `server.ts` baris 212 (`detail`).
  - **Isi data & rumus:** Dari hasil `GET /api/run?id=<id>`, merender `<h3>Rantai worker</h3><pre>...</pre>` berisi teks `<workdir>/.agy/results/<task>.chain.log` apabila tidak kosong (disembunyikan bila string kosong). Elemen `<pre>` dapat di-scroll (`max-height: 240px; overflow: auto`).
  - **Interaksi:** Scroll vertikal pada blok `<pre>` bila log panjang.
  - **Cara memeriksa:** Buka run yang memiliki berkas `.chain.log`, pastikan seksi `"Rantai worker"` tampil dalam blok monospace yang bisa di-scroll.

- [ ] **8. [D-08] Bagian `"Log model"` (`#dd` seksi 2)**
  - **Sumber kode:** `HEAD:index.html` baris 339 (`openRun`); `server.ts` baris 213 (`detail`).
  - **Isi data & rumus:** Merender `<h3>Log model</h3><pre>...</pre>` berisi isi `<workdir>/.agy/results/<task>.models.log` apabila tidak kosong (disembunyikan bila kosong).
  - **Interaksi:** Scroll pada blok `<pre>`.
  - **Cara memeriksa:** Buka run yang memiliki `.models.log`, pastikan seksi `"Log model"` muncul di bawah `"Rantai worker"`.

- [ ] **9. [D-09] Bagian `"Selesai (Done)"` (`#dd` seksi 3)**
  - **Sumber kode:** `HEAD:index.html` baris 339; `server.ts` baris 207–210, 214 (`detail`).
  - **Isi data & rumus:** Merender `<h3>Selesai (Done)</h3><pre>...</pre>` berisi ekstrak isi di bawah heading `## Done` dari `<task>.report.md` (untuk run ledger/live) atau catatan arsip Obsidian (`a:...`), dipotong maksimal `1800` karakter. Disembunyikan bila kosong.
  - **Interaksi:** Scroll pada blok `<pre>`.
  - **Cara memeriksa:** Buka run yang memiliki laporan worker, pastikan checklist `## Done` tampil di bawah judul `"Selesai (Done)"`.

- [ ] **10. [D-10] Bagian `"Berkas diubah"` (`#dd` seksi 4)**
  - **Sumber kode:** `HEAD:index.html` baris 339; `server.ts` baris 210, 214.
  - **Isi data & rumus:** Merender `<h3>Berkas diubah</h3><pre>...</pre>` berisi ekstrak seksi `## Files changed` dari laporan/arsip (maks. `1800` karakter). Disembunyikan bila kosong.
  - **Interaksi:** Scroll pada blok `<pre>`.
  - **Cara memeriksa:** Pastikan daftar berkas dari laporan worker tampil di bawah judul `"Berkas diubah"`.

- [ ] **11. [D-11] Bagian `"Verifikasi"` (`#dd` seksi 5)**
  - **Sumber kode:** `HEAD:index.html` baris 339; `server.ts` baris 210, 214.
  - **Isi data & rumus:** Merender `<h3>Verifikasi</h3><pre>...</pre>` berisi ekstrak seksi `## Verification` dari laporan/arsip (maks. `1800` karakter). Disembunyikan bila kosong.
  - **Interaksi:** Scroll pada blok `<pre>`.
  - **Cara memeriksa:** Pastikan hasil perintah uji dari laporan worker tampil di bawah judul `"Verifikasi"`.

- [ ] **12. [D-12] Bagian `"Skill dipakai"` (`#dd` seksi 6)**
  - **Sumber kode:** `HEAD:index.html` baris 339; `server.ts` baris 210, 214.
  - **Isi data & rumus:** Merender `<h3>Skill dipakai</h3><pre>...</pre>` berisi ekstrak seksi `## Skills dipakai` dari laporan/arsip (maks. `1800` karakter). Disembunyikan bila kosong.
  - **Interaksi:** Scroll pada blok `<pre>`.
  - **Cara memeriksa:** Pastikan daftar skill yang dipakai worker tampil di bawah judul `"Skill dipakai"`.

- [ ] **13. [D-13] Bagian `"Masalah / asumsi"` & Pesan Status Rincian (`#dd` seksi 7)**
  - **Sumber kode:** `HEAD:index.html` baris 335, 337–339; `server.ts` baris 210, 214.
  - **Isi data & rumus:** Merender `<h3>Masalah / asumsi</h3><pre>...</pre>` berisi ekstrak seksi `## Problems` (mencakup `## Problems / assumptions`, maks. `1800` karakter). Selain itu menangani 3 kondisi khusus `#dd`:
    - Saat menunggu respons `/api/run`: `"Memuat rincian…"`
    - Bila ketujuh seksi (`D-07` s.d. `D-13`) seluruhnya kosong: `"Tidak ada rincian tambahan."`
    - Bila permintaan `/api/run` gagal jaringan/JSON: `"Gagal memuat rincian."`.
  - **Interaksi:** Scroll pada blok `<pre>`.
  - **Cara memeriksa:** Buka run dengan seksi `## Problems / assumptions` untuk melihat isinya, dan buka run lama tanpa berkas hasil/laporan untuk memastikan muncul `"Tidak ada rincian tambahan."`.

- [ ] **14. [D-14] Penyegaran Otomatis Drawer Saat Worker Berjalan (`refreshDrawer`)**
  - **Sumber kode:** `HEAD:index.html` baris 330, 336, 340, 387–389 (`scheduleRender`, `refreshDrawer`).
  - **Isi data & rumus:** Ketika `#drawer` sedang terbuka (`drawerId !== null`):
    - Selama run tersebut masih ada di `D.live`, memanggil `openRun(drawerId, true)` maksimal setiap `> 3000` ms (`Date.now() - drawerAt > 3000`) sambil menjaga posisi `scrollTop` (`keepTop`).
    - Tepat saat worker tersebut selesai dan berpindah dari `D.live` ke `D.runs` (`!lv && drawerLive`), segera memanggil satu kali `openRun(drawerId, true)` agar status akhir, token final, dan seluruh isi laporan muncul tanpa perlu menutup/membuka ulang drawer.
  - **Interaksi:** Otomatis di latar belakang.
  - **Cara memeriksa:** Biarkan drawer terbuka pada worker yang sedang berjalan, gulir sedikit ke bawah, dan pastikan angka token/langkah serta isi laporan awal terbarui otomatis tanpa menggulir kembali ke puncak.

---

## 8. Perilaku, Persistensi, Ambang & Format

- [ ] **1. [B-01] Persistensi Filter & Preferensi (`localStorage` kunci `"wd"`)**
  - **Sumber kode:** `HEAD:index.html` baris 211–213 (`S`, `save`), 522, 544, 565–568.
  - **Isi data & rumus:** Menyimpan dan memulihkan objek JSON pada `localStorage["wd"]` yang mencakup:
    - Pantau: `days` (default `7`), `project` (`""`), `model` (`""`), `status` (`""`), `q` (`""`), `day` (`""`), `metric` (`"tokens"`), `hide` (`[]`), `sort` (`{runs:["end",-1], proj:["tok",-1], mod:["tok",-1]}`)
    - Leaderboard: `lbDays` (`7`), `lbBy` (`"model"`)
    - Claude: `cDays` (`7`), `cMetric` (`"tok"`), `cHide` (`[]`).
    Batas baris paginasi `S.limit` (`40`) dan `S.cLimit` (`12`) selalu direset pada awal pemuatan halaman.
  - **Interaksi:** Dipanggil otomatis setiap perubahan filter, sort, metrik, atau legenda.
  - **Cara memeriksa:** Ubah rentang hari, pilih filter model, ubah urutan sort tabel, sembunyikan satu model di legenda, lalu muat ulang halaman (`F5`); pastikan seluruh pilihan tersebut tetap bertahan sementara jumlah baris tabel kembali ke batas awal (40 / 12).

- [ ] **2. [B-02] Persistensi Status Ciutkan Sidebar (`localStorage` kunci `"wd-side"`)**
  - **Sumber kode:** `HEAD:index.html` baris 514, 516.
  - **Isi data & rumus:** Menyimpan nilai `"1"` (diciutkan) atau `"0"` (dibuka) pada `localStorage["wd-side"]` secara terpisah dari kunci `"wd"`, dan memasang `document.body.classList.add("collapsed")` saat inisialisasi apabila bernilai `"1"`.
  - **Interaksi:** Klik `#collapse` memperbarui `"wd-side"`.
  - **Cara memeriksa:** Ciutkan sidebar, periksa `localStorage.getItem("wd-side") === "1"`, muat ulang halaman, dan pastikan sidebar tetap dalam keadaan ciut.

- [ ] **3. [B-03] Hash Routing Antar-Tab (`#pantau`, `#leaderboard`, `#kelola`, `#claude`)**
  - **Sumber kode:** `HEAD:index.html` baris 476 (`setTab`), 570.
  - **Isi data & rumus:** Saat pemuatan awal, `location.hash.slice(1)` diperiksa terhadap `["kelola", "leaderboard", "claude"]`; bila cocok membuka tab tersebut, bila kosong/lainnya jatuh ke `"pantau"`. Setiap perpindahan tab memperbarui URL melalui `history.replaceState(null, "", "#" + t)`.
  - **Interaksi:** Navigasi langsung lewat URL ber-hash dan klik tab sidebar.
  - **Cara memeriksa:** Buka langsung URL dengan akhiran `#leaderboard`, `#kelola`, `#claude`, dan `#pantau` (serta hash tidak dikenal seperti `#xyz` yang harus jatuh ke `#pantau`), pastikan masing-masing membuka tab yang sesuai.

- [ ] **4. [B-04] Aliran Realtime Server-Sent Events (`/api/stream`)**
  - **Sumber kode:** `HEAD:index.html` baris 363–364, 379–384 (`connect`, `disconnect`), 440 (`applyChain`); `server.ts` baris 368–430.
  - **Isi data & rumus:** Membuka satu `EventSource("/api/stream")` saat halaman terlihat dan tidak dijeda (`retry: 2000` ms). Menangani 5 nama event:
    - `runs`: memperbarui `D.runs`, `D.quotas`, `D.now`, `fillSelects()`, `scheduleRender()`
    - `live`: memperbarui `D.live`, `D.now`, `scheduleRender()`
    - `chain`: memanggil `applyChain` (hanya menyalin `cfg` ke `draft` bila `!dirty`; menunda `renderKelola()` bila pengguna sedang men-drag baris atau fokus mengetik di `INPUT`/`SELECT` non-checkbox dalam `#v-kelola`)
    - `limits`: memperbarui `LIM`, memanggil `renderLimits()` dan `scheduleRender()`
    - `claude`: memperbarui `CL`, merender ulang bila sedang di tab `"claude"`.
  - **Interaksi:** Otomatis mendorong pembaruan UI tanpa reload.
  - **Cara memeriksa:** Buka DevTools → Network → `/api/stream`, pastikan koneksi `EventStream` aktif menerima event awal (`runs`, `live`, `chain`, `claude`, `limits`) dan saat mengetik di input manual tab Kelola ketikan tidak terhapus oleh event `chain`.

- [ ] **5. [B-05] Perilaku Jeda Pembaruan (`paused`)**
  - **Sumber kode:** `HEAD:index.html` baris 354, 361–364, 379, 390.
  - **Isi data & rumus:** Saat `paused === true`, `disconnect()` menutup `EventSource`, `#rt` menampilkan `"Dijeda"`, dan fungsi `load()` maupun `connect()` menolak berjalan sampai `paused` dimatikan kembali (yang langsung memicu `connect()` dan `load()`).
  - **Interaksi:** Dikendalikan melalui tombol `#pause` (`⏸` / `▶`).
  - **Cara memeriksa:** Aktifkan jeda (`▶`), pastikan koneksi `/api/stream` ditutup di tab Network dan tidak ada permintaan polling `/api/data` yang keluar hingga jeda dilepas.

- [ ] **6. [B-06] Fallback Polling 5 Detik Saat SSE Terputus**
  - **Sumber kode:** `HEAD:index.html` baris 390, 513.
  - **Isi data & rumus:** Dua timer `setInterval(..., 5000)` berjalan setiap 5 detik namun hanya menembakkan `fetch` apabila `!rtOn` (SSE tidak tersambung), `!document.hidden`, dan (untuk `load()`) `!paused`:
    - Baris 390: memanggil `load()` (`GET /api/data`)
    - Baris 513: memanggil `loadChain()` (`GET /api/chain`) bila tab aktif `"kelola"`, atau `loadClaude()` (`GET /api/claude`) bila tab aktif `"claude"`.
  - **Interaksi:** Otomatis sebagai jaring pengaman ketika SSE gagal/terputus.
  - **Cara memeriksa:** Pastikan saat SSE `"Realtime"` aktif tidak ada polling `/api/data` tiap 5 detik, namun ketika koneksi SSE gagal (`!rtOn` dan tidak dijeda) halaman tetap mem-polling endpoint data tab aktif setiap 5 detik.

- [ ] **7. [B-07] Pemutusan Stream Saat Tab Browser Tersembunyi (`visibilitychange`)**
  - **Sumber kode:** `HEAD:index.html` baris 362, 379, 391; `server.ts` baris 363–372.
  - **Isi data & rumus:** Listener `document.addEventListener("visibilitychange", ...)` memanggil `disconnect()` segera saat `document.hidden === true` (agar tab latar belakang tidak menahan auto-shutdown server saat menganggur), serta memanggil `connect()` dan `load()` segera saat tab kembali terlihat.
  - **Interaksi:** Otomatis saat berpindah tab browser atau meminimalkan jendela.
  - **Cara memeriksa:** Pindah ke tab browser lain selama beberapa detik lalu kembali ke tab dasbor; pastikan stream ditutup saat tersembunyi dan langsung tersambung ulang (`Realtime` + muat data terbaru) saat kembali dibuka.

- [ ] **8. [B-08] Proteksi `beforeunload` Saat Tab Kelola Belum Disimpan**
  - **Sumber kode:** `HEAD:index.html` baris 439 (`touch`), 475 (`beforeunload`).
  - **Isi data & rumus:** Ketika `dirty === true` (`norm(draft) !== norm(CH.cfg)` di tab Kelola), event `window.beforeunload` memanggil `e.preventDefault(); e.returnValue = ""` untuk memunculkan dialog konfirmasi bawaan browser sebelum keluar/reload halaman.
  - **Interaksi:** Otomatis saat pengguna mencoba me-reload atau menutup tab ketika ada perubahan rantai/saklar model yang belum disimpan.
  - **Cara memeriksa:** Ubah urutan atau centang model di tab Kelola tanpa menekan `"Simpan"`, lalu tekan reload browser; pastikan browser menampilkan dialog konfirmasi meninggalkan halaman.

- [ ] **9. [B-09] Detak Jam Lokal 1 Detik untuk Elemen Live**
  - **Sumber kode:** `HEAD:index.html` baris 259, 392, 535.
  - **Isi data & rumus:** Timer `setInterval(..., 1000)` memperbarui `D.now = Date.now() / 1000`, memperbarui teks durasi pada seluruh elemen `[data-el]` (`fd(D.now - start)` di kolom `Berjalan` tabel `#live`) dan usia aktivitas pada seluruh `[data-lact]` (`ago(D.now - act)` di `#live` dan `#clive`), serta setiap 5 detik (`++tickN % 5 === 0`) memanggil `scheduleRender()` apabila `D.live.length > 0`.
  - **Interaksi:** Otomatis setiap detik tanpa menunggu event jaringan.
  - **Cara memeriksa:** Amati kolom `Berjalan` dan `Aktivitas` pada worker/sesi yang sedang aktif; pastikan detiknya bertambah mulus setiap 1 detik meskipun tidak ada event SSE baru.

- [ ] **10. [B-10] Pewarnaan Ambang (Threshold Coloring)**
  - **Sumber kode:** `HEAD:index.html` baris 29, 82, 259, 302, 313, 369, 535, 561.
  - **Isi data & rumus:**
    - **Usia aktivitas worker live (`#live` kolom `Aktivitas`, baris 259):** normal `<= 300` dtk; kuning `.warn` bila `now - l.act > 300` dtk (5 menit); merah `.bad` bila `now - l.act > 600` dtk (10 menit).
    - **Sisa kuota penyedia (`limBar`, baris 369):** hijau `.ok` bila `p >= 20%`; kuning `.warn`/`.w` bila `0 < p < 20%`; merah `.bad`/`.x` bila `p <= 0%`.
    - **Status run (`#truns` & `#issues`, baris 302, 313):** pada `#truns`, `"SUCCESS"` hijau `.ok`, selain itu merah `.bad`; pada `#issues`, `"SUCCESS"` (masuk karena `fb > 0`) kuning `.warn`, non-`"SUCCESS"` merah `.bad`.
    - **Titik sesi aktif Claude (`#clive` & `#csess`, baris 535, 561):** pada `#clive`, titik hijau berkedip `.dot.on` bila `now - s.z < 60` dtk dan abu-abu untuk `60..899` dtk; pada `#csess`, titik hijau berkedip `.dot.on` muncul untuk seluruh sesi dengan `now - s.z < 900` dtk.
  - **Interaksi:** Visual otomatis berdasarkan nilai data.
  - **Cara memeriksa:** Verifikasi warna teks Aktivitas worker yang diam >5 menit (kuning) dan >10 menit (merah), warna bar kuota <20% (kuning) dan 0% (merah), warna status run di tabel, serta titik hijau sesi Claude aktif.

- [ ] **11. [B-11] Logika & Label `"Sedang limit"`**
  - **Sumber kode:** `HEAD:index.html` baris 366–368 (`isAgy`, `agyGrp`, `modelLimited`, `limTag`), 377 (`renderLimits`), 405–408 (`stTip`, `stTag`); `server.ts` baris 295–346.
  - **Isi data & rumus:** Lencana merah `<span class="st bad"><i></i>Sedang limit</span>` ditampilkan di tiga lokasi dengan aturan spesifik:
    1. **Tabel `"Sedang berjalan"` Pantau (`limTag`, baris 366–368):** muncul di samping nama model bila `modelLimited(id)` bernilai `true` — untuk model Antigravity (`/^(gemini|claude|gpt-oss)/`) bila ada bucket grupnya (`Gemini 4 Argon` / `Gemini Models` / `Claude and GPT models`) di `LIM.agy.buckets` yang `left < 0.01` dan waktu reset belum lewat (tooltip: `"Kuota grup model ini habis"`); untuk model opencode bila `LIM.oc?.limited` true (tooltip: `"opencode sedang limit (dari error worker terakhir)"`).
    2. **Kartu `"opencode"` di Panel Kuota Penyedia (baris 377):** menampilkan `"Sedang limit"` bila `LIM.oc.limited` true (event kuota opencode lebih baru daripada run sukses opencode terakhir dan berumur `< 12` jam), atau `"Normal"` bila false.
    3. **Kartu Peran & Katalog Model di Tab Kelola (`stTag`, baris 405–408; `server.ts` baris 330–342):** muncul bila model tidak dimatikan global dan `m.state === "quota"` (gabungan `sonnet-exhausted-until`, bucket `/usage` Antigravity habis, `oc.limited`, atau event kuota ledger `< 12` jam), dilengkapi tooltip `stTip` waktu estimasi pulih (`until`) atau waktu terakhir terkena batas kuota (`quotaAt`).
  - **Interaksi:** Hover lencana menampilkan tooltip penyebab atau waktu pulih kuota.
  - **Cara memeriksa:** Periksa kemunculan lencana merah `"Sedang limit"` beserta isi tooltip-nya saat kuota sebuah grup Antigravity mencapai 0% atau saat opencode mengalami error kuota.

- [ ] **12. [B-12] Sistem Tooltip Mengambang (`#tip`, `[data-tip]`)**
  - **Sumber kode:** `HEAD:index.html` baris 36, 196, 231–234 (`T`, listener `mousemove`).
  - **Isi data & rumus:** Elemen `#tip` (`position: fixed; pointer-events: none; max-width: 340px`) mengikuti gerakan kursor di atas elemen mana pun yang memiliki atribut `[data-tip]`, merender baris multi-baris (`<br>`), dan menempatkan posisi di `(clientX + 14, clientY + 14)` yang dijepit oleh `Math.min(innerWidth - w - 8, ...)` serta `Math.min(innerHeight - h - 8, ...)` agar tidak meluber keluar layar.*(Catatan kode lama baris 196: `#tip` bersarang di dalam `#drawer` tanpa tag penutup `</div>`, sehingga pada UI baru `#tip` wajib berada di luar `#drawer` agar tooltip tetap berfungsi setelah drawer dibuka).*
  - **Interaksi:** Muncul saat `mousemove` di atas `[data-tip]` dan menghilang saat keluar.
  - **Cara memeriksa:** Uji hover elemen ber-tooltip di semua tab (grafik batang, heatmap, Gantt, sel Token/Aktivitas, bar Rincian, podium/baris Leaderboard, lencana status Kelola), termasuk **setelah** membuka dan menutup Drawer Run, serta pastikan tooltip di tepi kanan/bawah layar tidak terpotong.

- [ ] **13. [B-13] Pemformatan Angka, Durasi, Waktu, Nama Sandi Model (`CODE`) & Warna (`PAL`)**
  - **Sumber kode:** `HEAD:index.html` baris 201–209, 327 (`fillSelects`), 520 (`cname`); `lang.ts` baris 29–32.
  - **Isi data & rumus:**
    - `fn(n)`: `>= 1e9` → `(n/1e9).toFixed(2) + " M"` (EN: `" B"`), `>= 1e6` → `(n/1e6).toFixed(2) + " jt"` (EN: `" M"`), `>= 1e4` → `(n/1e3).toFixed(0) + " rb"` (EN: `" K"`), `< 1e4` → `Intl.NumberFormat("id-ID")` (EN: `"en-GB"`).
    - `fd(s)`: `<= 0` → `"0d"` (EN: `"0s"`), `>= 3600` → `"<h>j <m>m"` (EN: `"<h>h <m>m"`), `>= 60` → `"<m>m <s>d"` (EN: `"<m>m <s>s"`), `< 60` → `"<s>d"` (EN: `"<s>s"`).
    - `ago(s)`: `< 5` dtk → `"baru saja"` (EN: `"just now"`), `>= 5` dtk → `fd(s) + " lalu"` (EN: `fd(s) + " ago"`).
    - `CODE` (`mname`): memetakan 9 model ke nama sandi (`deepseek-v4.1-flash-free` → `"Forge · DeepSeek"`, `glm-5.3-flash-free` → `"Warden · GLM"`, `mimo-v2.6-flash-free` → `"Pixel · MiMo"`, `nemotron-3.5-super-vl-free` → `"Iris · Nemotron"`, `nemotron-3-ultra-free` → `"Oracle · Nemotron U"`, `claude-sonnet-5-5-high` → `"Vanguard · Sonnet"`, `claude-sonnet-5-5-medium` → `"Vanguard · Sonnet m"`, `gemini-3.8-flash-high` → `"Ember · Gemini"`, `gemini-3.8-flash-medium` → `"Ember · Gemini m"`), fallback ke ID model mentah bila tidak terdaftar.
    - `PAL`: palet 9 warna (`#3b82f6`, `#f59e0b`, `#10b981`, `#ef4444`, `#8b5cf6`, `#ec4899`, `#14b8a6`, `#84cc16`, `#a3a3a3`) yang dipetakan konsisten ke urutan model menurut total token menurun.
  - **Interaksi:** Diterapkan seragam di seluruh KPI, tabel, grafik, dropdown, dan drawer.
  - **Cara memeriksa:** Pastikan model yang terdaftar di `CODE` tampil dengan nama sandinya (mis. `"Forge · DeepSeek"`), warna swatch model yang sama konsisten di seluruh grafik/tabel Pantau & Leaderboard, serta satuan angka/durasi mengikuti bahasa aktif (ID/EN).

- [ ] **14. [B-14] Pelestarian Scroll Horizontal, Tema Gelap/Terang & Responsivitas Mobile**
  - **Sumber kode:** `HEAD:index.html` baris 5–6, 68–69, 386–387 (`renderKeep`, `scheduleRender`).
  - **Isi data & rumus:**
    - `renderKeep()` menyimpan dan memulihkan posisi `scrollLeft` seluruh kontainer `.scroll` di `#v-pantau` saat render ulang yang digabungkan via `requestAnimationFrame` (`scheduleRender`).
    - Mendukung tema terang dan gelap otomatis mengikuti `prefers-color-scheme: dark`.
    - Pada lebar viewport `<= 820px`, `.app` berubah menjadi susunan kolom vertikal: `#side` menjadi bar navigasi horizontal di bagian atas (dapat digulir ke samping), label `.brand .lbl` dan tombol `#collapse` disembunyikan, label tombol tab tetap tampil, dan `<header>` menjadi `position: static`.
  - **Interaksi:** Otomatis mengikuti ukuran layar, preferensi tema OS, dan posisi gulir tabel.
  - **Cara memeriksa:** Kecilkan lebar jendela ke `<= 820px` untuk memastikan sidebar berubah menjadi bar atas yang rapi, uji mode gelap/terang browser, dan gulir tabel lebar ke kanan saat ada pembaruan live untuk memastikan posisi scroll horizontal tidak ter-reset ke kiri.
