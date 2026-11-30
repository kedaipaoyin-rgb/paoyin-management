# PAOYIN MANAGEMENT

Website manajemen kedai kopi PAOYIN. Proyek masih tahap starter/prototipe dan menggunakan data demo.

## Identitas usaha
- Nama: PAOYIN
- Alamat: Jalan Raya Satelit Indah.6 JN, RW.11, Tanjungsari, Kec. Sukomanunggal, Surabaya, Jawa Timur 60187
- Status: Persiapan, belum buka
- Bahasa: Indonesia
- Mata uang: IDR
- Zona waktu: Asia/Jakarta

## Teknologi tahap awal
- Frontend: HTML, CSS, JavaScript
- Demo: penyimpanan browser (localStorage)
- Integrasi berikutnya: Google Sheets melalui Google Apps Script
- Supabase: tidak diwajibkan pada tahap awal

## Menjalankan
Buka `index.html` di browser. Untuk pengembangan lokal, jalankan server statis sederhana dari folder proyek.

## Status fitur
- [x] Dashboard demo
- [x] Navigasi modul
- [x] Kasir demo dan keranjang
- [x] Simpan transaksi demo di browser
- [x] Daftar produk dan stok contoh
- [x] Ekspor transaksi CSV yang dapat diimpor ke Google Sheets
- [ ] Login dan hak akses
- [ ] Backend Google Sheets yang diamankan
- [ ] Sinkronisasi transaksi multi-perangkat
- [ ] Manajemen resep dan stok otomatis
- [ ] Akuntansi double-entry dan laporan keuangan tervalidasi
- [ ] Backup dan pemulihan

## Penting
Transaksi demo hanya tersimpan di browser/perangkat yang digunakan. Jangan gunakan untuk operasional atau data keuangan sungguhan sebelum backend, autentikasi, validasi, pencadangan, dan pengujian selesai. Google Sheets memiliki batas kuota dan bukan database transaksi multi-kasir berkonkurensi tinggi.

## Struktur
- `index.html` - halaman aplikasi
- `styles.css` - desain responsif kuning/hitam/putih
- `app.js` - interaksi demo
- `google-apps-script/Code.gs` - starter endpoint Google Apps Script (belum dikonfigurasi)
