# Integrasi data pemain produksi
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
