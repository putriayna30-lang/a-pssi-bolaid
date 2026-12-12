# Integrasi data pemain produksi
## Finance APSSI, PSSI, dan admin
- [x] Pisahkan tampilan penerimaan dari checkout dan pemesanan; hapus metrik fiktif untuk ketiga peran.
- [x] Tampilkan rincian invoice nyata dan ekspor CSV tanpa mengubah status pembayaran.
- [x] Jalankan pengujian aturan penerimaan: 43 tes lulus; build OK; tanpa sesi finance dialihkan ke halaman masuk.
- [ ] Verifikasi finance APSSI/PSSI/admin dengan sesi nyata: sesi Supabase eksternal tidak tersedia bagi agen.
- [ ] Rekonsiliasi bank nyata: menunggu sumber mutasi bank dan referensi penyetoran; tidak membuat status pembayaran palsu.
## Pengujian lintas peran admin
- [x] Berikan sepuluh peran aktif pada akun admin terverifikasi dan catat audit tanpa mengaktifkan klub/EPA.
- [x] Pertahankan guard peran aktif dan sediakan semua pilihan peran sah untuk rute yang dibatasi.
- [x] Jalankan pengujian aturan: 38 pengujian lulus; izin peran dan audit terbaca di Supabase.
- [ ] Verifikasi pergantian peran dengan sesi admin nyata: Supabase eksternal tidak menyediakan sesi login bagi agen.

- [x] Terapkan profil otomatis, identitas pemain, dan presensi dengan akses berbasis pemilik.
- [x] Hubungkan pendaftaran, dasbor, perjalanan, dan Football ID melalui adapter tanpa data pemain fiktif.
- [x] Pastikan antrean hanya diakui setelah data tersimpan di Supabase.
- [x] Uji aturan, formulir desktop/ponsel, guard tanpa sesi, dan build; simpan perubahan.
- [ ] Uji penulisan dan pembacaan melalui akun pemain aktif: sesi akun Supabase eksternal tidak tersedia untuk agen.

## Paket A — Tab dan pembersihan UI
- [x] Standarisasi bilah tab Akademi dan Kompetisi tanpa mengubah alur data.
- [x] Hapus impor tidak digunakan pada Perjalanan Pemain.
- [x] Verifikasi tata letak tab terisolasi pada 390/930/1440px; 57 tes lulus dan build OK.
- [ ] Verifikasi perpindahan tab Akademi/Kompetisi dengan sesi nyata: Supabase eksternal tidak menyediakan sesi login bagi agen.
