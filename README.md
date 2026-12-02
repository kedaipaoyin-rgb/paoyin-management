# PAOYIN MANAGEMENT
Website operasional PAOYIN dengan penyimpanan cloud terpusat, login akun, sinkronisasi otomatis antarperangkat, dan cadangan lokal.

## Sinkronisasi cloud
- Sistem menggunakan Supabase Auth dan database Postgres dengan Row Level Security. Kunci rahasia server tidak disimpan di browser; aplikasi hanya memakai publishable key.
- Pada perangkat pertama, buat akun pemilik menggunakan email yang dapat diakses dan kata sandi minimal 8 karakter. Jika konfirmasi email aktif, buka tautan konfirmasi dari email lalu masuk.
- Gunakan email dan kata sandi yang sama di laptop, Android, dan iPhone. Data usaha tersimpan pada satu ruang data PAOYIN yang hanya dapat dibaca/diubah oleh akun pemilik yang mengklaimnya pertama kali.
- Jika database cloud belum memiliki data, data lokal pada perangkat pertama akan menjadi data awal. Jika cloud sudah berisi data, perangkat baru akan mengambil data cloud dan membuat cadangan lokal sebelum mengganti tampilan lokal.
- Perubahan disimpan otomatis setelah jeda singkat. Perangkat lain menerima pembaruan lewat Realtime dan pemeriksaan berkala.
- Penulisan memakai nomor versi agar perubahan yang bersamaan tidak saling menimpa diam-diam. Jika terdeteksi konflik, aplikasi menahan penyimpanan dan meminta pengguna mencadangkan data lokal lalu memuat data terbaru.
- Sinkronisasi membutuhkan koneksi internet. Data lokal tetap tersimpan jika koneksi terputus; status sinkronisasi menunjukkan jika pengiriman gagal.
- Cadangan JSON dapat diunduh dari menu Pengaturan. Sebelum pemulihan manual, unduh cadangan terbaru.

## Modul operasional
Dashboard dengan peringatan stok minimum; kasir dasar dan riwayat penjualan; retur/refund transaksi penuh; pencatatan shift karyawan; stok opname; tutup kas harian; produk/menu; bahan baku; resep & pemakaian bahan; stok masuk/pembelian; stok keluar; pengeluaran uang; utang supplier dan penggantian uang pribadi; modal & sumber dana; daftar orang/supplier; kas/rekening; laporan sederhana; backup JSON dan ekspor CSV.

## Batasan yang masih perlu dikembangkan
- Login saat ini adalah satu akun pemilik bersama di perangkat-perangkat usaha. Belum ada manajemen karyawan, peran, dan izin per menu.
- Konflik versi dicegah agar tidak terjadi penimpaan diam-diam; belum ada penggabungan otomatis per transaksi. Jika dua perangkat mengubah data bersamaan, gunakan cadangan dan muat ulang data terbaru sebelum mengulang perubahan.
- Aplikasi ini masih menggunakan struktur data operasional yang ada; alur akuntansi, laporan pajak, rekonsiliasi bank/QRIS, serta audit log terpusat perlu pengujian dan pengembangan lanjutan.
- Google Sheets bridge lama tetap berada di repositori sebagai arsip, tetapi sinkronisasi utama aplikasi sekarang menggunakan Supabase.

## Modul dan aturan operasional yang sudah ada
- Resep per menu dapat diatur per bahan dan jumlah untuk satu porsi. Saat penjualan disimpan, sistem memvalidasi ketersediaan stok dan otomatis mengurangi bahan sesuai resep.
- Pastikan satuan konsisten (misalnya resep memakai gram maka stok bahan juga harus dicatat dalam gram).
- Saldo akun adalah catatan aplikasi, belum rekonsiliasi dengan uang fisik, mutasi bank, atau settlement QRIS.
- HPP menggunakan rata-rata harga pembelian per satuan bahan. Penjualan lama tidak dihitung ulang otomatis jika resep baru diubah.
- Retur/refund saat ini membatalkan satu transaksi secara penuh, bukan per item/parsial.
- Stok opname dan tutup kas membuat catatan penyesuaian; periksa transaksi sebelum menutup.
- Catatan aktivitas lama pada browser belum merupakan audit log terpusat.

GitHub Pages: branch main, root folder.
