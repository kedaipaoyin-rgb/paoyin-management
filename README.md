# PAOYIN MANAGEMENT
Website operasional awal PAOYIN. Database baru dimulai kosong, tanpa transaksi/menu/stok demo.

## Modul awal
Dashboard; kasir dasar; produk/menu; bahan baku; stok masuk/pembelian; stok keluar; pengeluaran uang; modal & sumber dana; daftar orang/supplier; kas/rekening; ringkasan; backup JSON; pengaturan Google Sheets.

## Penting
- Sebelum Google Sheets dihubungkan, data tersimpan di localStorage browser ini saja.
- Tombol sinkronisasi mengirim snapshot browser ke tab PAOYIN_DATA. Belum ada sinkronisasi dua arah atau penggabungan perubahan multi-perangkat.
- Apps Script menggunakan API key. Karena website publik, key yang diketik di browser tidak bisa dianggap rahasia kuat. Pilot terbatas saja; produksi butuh autentikasi server-side.
- Belum final: resep/HPP otomatis, pemotongan stok saat kasir, supplier payable, rekonsiliasi kas/QRIS, retur/refund, tutup kasir, stok opname, audit log, role/login, laporan akuntansi tervalidasi.

## Setup Google Sheets
1. Buat Google Spreadsheet baru, buka Extensions > Apps Script.
2. Ganti Code.gs dengan isi google-apps-script/Code.gs.
3. Project Settings > Script Properties, tambahkan PAOYIN_API_KEY berisi string acak panjang.
4. Deploy > New deployment > Web app; Execute as Me; Who has access Anyone. Salin URL /exec.
5. Di web PAOYIN, buka Pengaturan & Sinkronisasi, isi URL dan key, Tes koneksi, lalu Simpan & sinkronkan.

GitHub Pages: branch main, root folder.