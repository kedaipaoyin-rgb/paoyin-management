# PAOYIN MANAGEMENT
Website operasional awal PAOYIN. Database baru dimulai kosong, tanpa transaksi/menu/stok demo.

## Modul awal
Dashboard; kasir dasar; produk/menu; bahan baku; resep & pemakaian bahan; stok masuk/pembelian; stok keluar; pengeluaran uang; modal & sumber dana; daftar orang/supplier; kas/rekening dengan saldo tercatat dan riwayat transaksi; ringkasan; backup JSON; pengaturan Google Sheets.

## Penting
- Sebelum Google Sheets dihubungkan, data tersimpan di localStorage browser ini saja.
- Tombol sinkronisasi mengirim snapshot browser ke tab PAOYIN_DATA. Belum ada sinkronisasi dua arah atau penggabungan perubahan multi-perangkat.
- Apps Script menggunakan API key. Karena website publik, key yang diketik di browser tidak bisa dianggap rahasia kuat. Pilot terbatas saja; produksi butuh autentikasi server-side.
- Resep per menu dapat diatur per bahan dan jumlah untuk satu porsi. Saat penjualan disimpan, sistem memvalidasi ketersediaan stok dan otomatis mengurangi bahan sesuai resep.
- Pastikan satuan konsisten (misalnya resep memakai gram maka stok bahan juga harus dicatat dalam gram). Jika bahan baku sudah terdaftar, setiap menu yang dijual harus memiliki resep.
- Saldo tercatat akun dihitung dari saldo awal ditambah penjualan yang masuk dan dikurangi pembelian/pengeluaran yang dibayar dari uang usaha. Transaksi yang dibayar pribadi atau belum dibayar tidak mengurangi saldo akun usaha.
- Saldo ini adalah catatan aplikasi, belum rekonsiliasi dengan uang fisik, mutasi bank, atau settlement QRIS. Pastikan akun penerimaan di kasir dan akun pembayaran pada formulir sesuai sumber transaksi.
- Belum final: HPP otomatis dan valuasi persediaan, supplier payable, rekonsiliasi kas/QRIS, retur/refund, tutup kasir, stok opname, audit log, role/login, laporan akuntansi tervalidasi.

## Setup Google Sheets
1. Buat Google Spreadsheet baru, buka Extensions > Apps Script.
2. Ganti Code.gs dengan isi google-apps-script/Code.gs.
3. Project Settings > Script Properties, tambahkan PAOYIN_API_KEY berisi string acak panjang.
4. Deploy > New deployment > Web app; Execute as Me; Who has access Anyone. Salin URL /exec.
5. Di web PAOYIN, buka Pengaturan & Sinkronisasi, isi URL dan key, Tes koneksi, lalu Simpan & sinkronkan.

GitHub Pages: branch main, root folder.