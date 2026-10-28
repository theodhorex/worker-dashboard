# Pemecahan masalah

| Gejala | Penyebab umum | Perbaikan |
|---|---|---|
| Halaman tidak bisa dibuka | Dasbor mati karena idle | Jalankan `cd ~/Documents/dev/worker_dashoard && ./run.sh`, atau mulai satu worker (dasbor akan menyala sendiri) |
| `Address already in use` saat `./run.sh` | Service systemd sudah menjalankan dasbor di port itu | Pakai yang sudah jalan, atau `./run.sh 9000` |
| Dasbor tidak menyala saat worker mulai | Unit path mati | `systemctl --user enable --now worker-dashboard.path`, lalu cek `systemctl --user status worker-dashboard.path` |
| Dasbor mati padahal aku sedang membukanya | Tab tersembunyi tidak memuat data, jadi dihitung menganggur | Biarkan tab terlihat, atau naikkan `IDLE_MIN` (lihat manual-lengkap, bagian 6) |
| Run baru tidak muncul | Worker dijalankan dari salinan `worker.sh` lama, atau ledger tidak bisa ditulis | Cek `tail ~/.claude/worker-state/ledger.jsonl`; pastikan `worker.sh` memiliki fungsi `led()` |
| Jam mulai run lama terlihat aneh | Arsip lama hanya menyimpan tanggal | Wajar; jam diperkirakan. Run baru tercatat tepat |
| Rincian token kosong untuk sebagian run | Hanya total yang dilaporkan oleh worker atau berkas hasil sudah dihapus | Wajar; panel Komposisi hanya menghitung run yang punya rincian |
| Worker tercatat "sedang berjalan" padahal sudah mati | Worker terhenti tanpa menulis catatan selesai | Hilang sendiri setelah 3 jam; atau hapus baris `start` yatim di `ledger.jsonl` |
| Angka token berbeda dengan usage Claude Code | Dasbor hanya mencatat token model worker, bukan sesi Claude Code atau perantara Haiku | Bukan kesalahan; dua hal yang berbeda |
| Simpan di tab Kelola ditolak "harus punya minimal satu model aktif" | Semua model satu peran tidak dicentang atau dimatikan global | Aktifkan minimal satu model di peran itu |
| Simpan ditolak "Konfigurasi berubah di tempat lain" | `chain.json` diubah selain lewat halaman ini | Klik Batalkan (memuat ulang), ulangi perubahanmu, lalu Simpan |
| Katalog kosong atau "gagal membaca: agy/opencode" | CLI tidak ditemukan atau lambat | Tekan Segarkan katalog; cek `~/.local/bin/agy models` dan `~/.bun/bin/opencode models` di terminal |
| Urutan baru tidak terpakai | Worker yang sedang jalan memakai urutan lama, atau env `WK_CHAIN` menimpa | Berlaku di task berikutnya; cek baris `chain from chain.json` di `<task>.chain.log` |
| Kembali ke urutan bawaan sendiri | `chain.json` hilang/rusak | Buka tab Kelola, atur ulang, Simpan; riwayat lama ada di `~/.claude/worker-state/chain.history/` |
| Indikator sidebar "Terputus" | Server mati (idle) atau koneksi stream putus | Cukup tunggu; halaman menyambung ulang sendiri. Bila server mati, mulai worker atau jalankan `./run.sh` |
| Kolom Token di "Sedang berjalan" bertanda "-" | Worker baru mulai (belum ada langkah selesai), atau dijalankan sebelum skrip `agy-worker.sh` diperbarui ke keluaran stream | Tunggu langkah pertama selesai; kolom Aktivitas tetap berjalan |
| Aktivitas merah "lalu" untuk worker yang sedang jalan | Tidak ada berkas hasil berubah lebih dari 10 menit | Cek worker; kemungkinan macet atau model sedang berpikir lama |
| Halaman tampak membeku | Pembaruan dijeda (tombol ⏸) | Tekan ▶ |

## Memeriksa dari terminal
```
curl -s localhost:8765/api/data | head -c 400        # server hidup dan data terbaca
systemctl --user status worker-dashboard worker-dashboard.path
journalctl --user -u worker-dashboard -n 50 --no-pager
```

## Mengembalikan worker.sh ke versi sebelum ledger
```
cp ~/.claude/scripts/worker.sh.bak-ledger ~/.claude/scripts/worker.sh
```
Lakukan hanya saat tidak ada worker berjalan. Dasbor tetap bisa dibuka, tetapi hanya menampilkan data arsip.
