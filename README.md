# Worker Dashboard

Dasbor lokal untuk memantau dan mengelola worker (model AI yang mengerjakan task): token, uptime, run, peringkat, dan urutan rantai model. Realtime, tanpa dependensi, satu server Bun dan satu berkas HTML.

- **Pantau**: ringkasan, worker yang sedang berjalan (token sementara, langkah, aktivitas), grafik per hari, heatmap jam, timeline, tabel per workspace/model/run, detail per run, ekspor CSV.
- **Leaderboard**: peringkat model atau workspace (paling banyak bekerja, uptime kerja nyata, token, kontribusi) dan juara umum.
- **Kelola**: atur rantai model per peran, lihat status model dan pemakaiannya.

## Menjalankan
Butuh [Bun](https://bun.sh).
```
./run.sh          # http://127.0.0.1:8765 (hanya localhost)
./run.sh 9000     # port lain
```
Server mati sendiri bila tidak dibuka dan tidak ada worker selama 10 menit (`IDLE_MIN` mengubahnya).

## Data
Dasbor membaca ledger yang ditulis skrip worker; lihat [integration/README.md](integration/README.md) untuk format ledger, `chain.json`, dan unit systemd (nyala otomatis).

## Dokumentasi
[manual/](manual/README.md): panduan cepat, manual lengkap, dan pemecahan masalah.

## Struktur
```
server.ts     server Bun: pembaca data, API, aliran realtime (SSE), idle shutdown
index.html    seluruh antarmuka (HTML, CSS, JS, grafik SVG)
run.sh        peluncur
integration/  format ledger/chain.json dan unit systemd
manual/       dokumentasi pengguna
```
