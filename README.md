# PAOYIN MANAGEMENT
Website operasional awal PAOYIN. Database baru dimulai kosong, tanpa transaksi/menu/stok demo.

## Modul awal
Dashboard dengan peringatan stok minimum; kasir dasar dan riwayat penjualan; retur/refund transaksi penuh; pencatatan shift karyawan (buka/tutup dan penjualan tertaut); stok opname; tutup kas harian per akun; produk/menu; bahan baku; resep & pemakaian bahan; stok masuk/pembelian; stok keluar; pengeluaran uang; utang supplier dan penggantian uang pribadi (termasuk pembayaran cicilan); modal & sumber dana; daftar orang/supplier; kas/rekening dengan saldo tercatat dan riwayat transaksi; laporan laba rugi sederhana, arus kas tercatat, estimasi persediaan/HPP; backup JSON dan pemulihan backup; catatan aktivitas lokal; ekspor CSV; pengaturan Google Sheets.

## Penting
- Sebelum Google Sheets dihubungkan, data tersimpan di localStorage browser ini saja.
- Google Sheets mendukung pengiriman snapshot dari browser ke tab PAOYIN_DATA dan pemulihan snapshot dari Sheets ke browser. Ini bukan sinkronisasi otomatis atau penggabungan perubahan multi-perangkat; gunakan satu perangkat/operator untuk mengubah data pada satu waktu.
- Saat mengirim, seluruh isi tab PAOYIN_DATA diganti oleh snapshot browser. Saat mengambil data, data lokal browser diganti setelah cadangan otomatis dibuat di localStorage. Tetap unduh backup JSON secara berkala.
- Apps Script menggunakan API key. Karena website publik, key yang diketik di browser tidak bisa dianggap rahasia kuat. Pilot terbatas saja; produksi butuh autentikasi server-side.
- Resep per menu dapat diatur per bahan dan jumlah untuk satu porsi. Saat penjualan disimpan, sistem memvalidasi ketersediaan stok dan otomatis mengurangi bahan sesuai resep.
- Pastikan satuan konsisten (misalnya resep memakai gram maka stok bahan juga harus dicatat dalam gram). Jika bahan baku sudah terdaftar, setiap menu yang dijual harus memiliki resep.
- Saldo tercatat akun dihitung dari saldo awal ditambah penjualan yang masuk dan dikurangi pembelian/pengeluaran yang dibayar dari uang usaha. Transaksi yang dibayar pribadi atau belum dibayar tidak mengurangi saldo akun usaha.
- Saldo ini adalah catatan aplikasi, belum rekonsiliasi dengan uang fisik, mutasi bank, atau settlement QRIS. Pastikan akun penerimaan di kasir dan akun pembayaran pada formulir sesuai sumber transaksi.
- Laporan HPP menggunakan rata-rata harga pembelian per satuan bahan. HPP per transaksi baru tercatat jika resep sudah diatur ketika transaksi dibuat; penjualan lama tidak dihitung ulang otomatis.
- Laporan laba rugi, arus kas, dan posisi aset/kewajiban adalah laporan sederhana untuk pemantauan internal, bukan laporan akuntansi final. Perlu penyesuaian pajak, penyusutan, retur, rekonsiliasi.
- Utang supplier: pembelian dengan metode “Belum dibayar / Utang” masuk daftar kewajiban. Pembayaran bisa dicicil, mengurangi sisa utang dan saldo akun yang dipilih. Penggantian uang pribadi juga bisa dicicil.
- Setoran modal dan pinjaman yang dicatat sebagai dana masuk menambah saldo akun kas/rekening yang dipilih. Pastikan akun yang dipilih memang menerima dana tersebut.
- Stok opname mencocokkan stok fisik dengan catatan aplikasi; selisih dicatat sebagai penyesuaian persediaan.
- Tutup kas harian membandingkan saldo aktual dengan saldo tercatat per akun. Jika ada selisih, aplikasi membuat transaksi penyesuaian. Tutup harian per akun hanya dapat dicatat satu kali; periksa transaksi sebelum menutup.
- Riwayat penjualan dan laporan memiliki filter rentang tanggal. Laporan menyediakan ekspor CSV untuk penjualan, pengeluaran, pembelian stok, pergerakan stok, kas/rekening, sumber dana, utang, pembayaran, refund, shift, tutup kas, produk, bahan baku, resep, orang/supplier, dan akun. Ekspor CSV dapat dibuka di Google Sheets; backup JSON tetap disarankan untuk pemulihan lengkap.
- Retur/refund saat ini membatalkan satu transaksi secara penuh, bukan per item/parsial. Bahan yang sudah dipakai tidak otomatis dikembalikan ke stok.
- Shift karyawan menautkan penjualan baru ke shift aktif. Perkiraan tutup shift menghitung modal awal + penjualan tertaut ke akun shift; belum memperhitungkan pengeluaran kas, uang diambil/ditambah, atau settlement lain.
- Pemulihan backup JSON mengganti seluruh data lokal browser yang aktif. Unduh backup terbaru sebelum pemulihan.
- Catatan aktivitas hanya lokal pada browser dan belum merupakan audit log terpusat. Belum ada login/role yang benar-benar aman, persetujuan transaksi, atau laporan akuntansi tervalidasi. Tutup kas ini merupakan rekonsiliasi sederhana dan tidak menggantikan pemeriksaan mutasi bank/settlement QRIS.

## Setup Google Sheets
1. Buat Google Spreadsheet baru, buka Extensions > Apps Script.
2. Ganti Code.gs dengan isi google-apps-script/Code.gs.
3. Di editor Apps Script, pilih fungsi `setupPaoyin` lalu klik Run/Jalankan dan setujui izin yang diminta. Buka Execution log / Log eksekusi, lalu salin nilai `PAOYIN_API_KEY` yang muncul. Fungsi ini membuat kunci acak otomatis; jalankan ulang tidak mengganti kunci yang sudah ada.
4. Deploy > New deployment > Web app; Execute as Me; Who has access Anyone. Salin URL /exec.
5. Jika Apps Script pernah di-deploy sebelumnya, buka Deploy > Manage deployments > Edit (ikon pensil) > Version: New version > Deploy agar kode terbaru aktif.
6. Di web PAOYIN, buka Pengaturan & Sinkronisasi, isi URL dan key, lalu Tes koneksi.
7. Untuk pertama kali, pilih **Kirim data ke Sheets** jika data yang benar ada di browser ini. Pilih **Ambil data dari Sheets** jika data yang benar sudah tersimpan di spreadsheet. Kedua tindakan meminta konfirmasi sebelum mengganti data.
8. Jika menggunakan perangkat/browser baru, isi URL dan key lalu pilih **Ambil data dari Sheets**. Simpan backup JSON berkala sebagai perlindungan tambahan.

GitHub Pages: branch main, root folder.