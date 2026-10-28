# Panduan cepat

## Membuka dasbor
Buka http://127.0.0.1:8765 di browser. Dasbor biasanya sudah menyala sendiri:
- saat kamu login ke komputer, dan
- saat worker mulai atau selesai bekerja.

Kalau halaman tidak terbuka, jalankan manual:
```
cd ~/Documents/dev/worker_dashoard && ./run.sh        # port lain: ./run.sh 9000
```

## Kapan dasbor mati sendiri
Dasbor berhenti otomatis kalau **kedua** syarat ini terpenuhi:
1. tidak ada halaman dasbor yang terbuka (dan terlihat) selama 10 menit, dan
2. tidak ada worker yang sedang berjalan.

Selama ada worker aktif, dasbor tidak akan mati. Hitungan 10 menit baru mulai **sejak worker terakhir selesai** (atau sejak halaman terakhir ditutup, mana yang lebih akhir), jadi dasbor tidak langsung mati begitu worker selesai. Begitu worker berikutnya jalan, dasbor menyala lagi sendiri; kamu tinggal membuka alamatnya.

## Membaca halaman dalam 30 detik
1. **Kartu paling atas**: token dan uptime hari ini, plus total untuk rentang yang dipilih.
2. **Sedang berjalan**: worker yang aktif sekarang, lengkap dengan stopwatch.
3. **Per hari**: grafik token (atau uptime, atau jumlah run) per hari, dipecah per model.
4. **Aktivitas per jam**: kotak biru menandai jam berapa saja worker bekerja.
5. **Timeline**: run pada satu hari sebagai batang waktu.
6. **Tabel**: ringkasan per workspace, per model, dan semua run.

## Lima hal yang paling sering dipakai
| Mau apa | Caranya |
|---|---|
| Ganti rentang waktu | Tombol Hari ini / 7 hari / 30 hari / Semua di atas |
| Lihat satu workspace atau model | Pilih di dropdown atas, atau klik barisnya di tabel Per workspace / Per model |
| Lihat satu hari saja | Klik batang hari itu di grafik, atau tanggalnya di heatmap |
| Lihat detail satu run | Klik run mana saja (tabel, timeline, atau daftar aktif); panel detail terbuka di kanan, `Esc` untuk menutup |
| Hapus filter | Klik chip filter (mis. `Warden · GLM ✕`) di bawah bar atas |

## Mematikan secara permanen
```
systemctl --user disable --now worker-dashboard.path worker-dashboard.service
```
Menyalakan kembali: ganti `disable --now` dengan `enable --now`.
