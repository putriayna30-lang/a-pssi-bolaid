# Audit Database & Data Mock BoladID

Tanggal audit: 11 Desember 2026

## Ringkasan

Skema Supabase eksternal sudah memiliki domain inti dan migration ledger yang cocok dengan 24 migrasi lokal sampai migrasi CPD. Namun, alur aplikasi belum sepenuhnya memakai data operasional: banyak halaman masih menginisialisasi UI dari fixture, beberapa adapter mengarang nilai saat kolom tidak tersedia, dan beberapa domain yang ditampilkan memang belum memiliki tabel sumber.

Ada risiko privasi serius pada Football ID. Produksi memberi `SELECT` tabel kepada `anon` dan `authenticated`; RLS hanya membatasi baris berstatus verified, bukan kolom. Kedua peran memiliki akses ke `nik_hash`, `nisn`, dan `birth_date`. Migrasi lokal baru menutup akses anon dan menggantinya dengan RPC hasil minimum, tetapi belum diterapkan ke remote dan belum menutup akses kolom sensitif bagi authenticated.

## Metode & Batas

- Memeriksa katalog, migration ledger, policy, privilege, trigger, dan advisor Supabase secara read-only.
- Query remote berjalan sebagai `supabase_read_only_user`; catalog menyatakan role tersebut `BYPASSRLS`, sehingga agregat database yang dicatat di bawah tidak tersembunyi oleh RLS. Organisasi publik juga diverifikasi melalui Data API anon (`200`, `Content-Range: */0`).
- Tidak membaca isi akun atau baris pribadi dan tidak menjalankan perubahan pada database eksternal.

## Temuan Prioritas

### Kritis: PII Football ID dapat dibaca lewat Data API

`anon` dan `authenticated` memiliki `SELECT` tabel maupun kolom `nik_hash`, `nisn`, `birth_date`, `user_id`, dan BID. Policy anon hanya mensyaratkan `status = verified`; policy authenticated mengizinkan pemilik atau semua baris verified. RLS tidak menyamarkan kolom. Jadi setiap identity verified berpotensi membuka data pribadi pemain muda kepada klien publik dan pengguna terautentikasi lain.

Perubahan lokal:
- [migrasi verifikasi Football ID](supabase/migrations/20261211125024_restrict_public_football_id_verification.sql) mencabut `SELECT` anon dan menyediakan RPC yang hanya mengembalikan BID serta status verified.
- [adapter data](src/lib/data-adapter.ts) dan [portal verifikasi](src/routes/verifikasi.tsx) tidak lagi mengambil atau menampilkan nama, tanggal lahir, atau afiliasi dari endpoint publik.

Status: belum aman di produksi. Migrasi belum diterapkan dan grant authenticated masih perlu dirancang ulang. Sebelum deploy, batasi kolom/row authenticated atau pindahkan pembacaan identitas owner/staf ke RPC ter-scope; verifikasi bahwa halaman pemain, akademi, klub, scout, dan wali tetap berfungsi di bawah RLS.

### Tinggi: Siklus akun tidak konsisten

Remote mempunyai 5 baris `auth.users`, 0 `profiles`, dan 2 `user_roles`. Dua trigger pembuatan akun aktif (`initialize_boladid_account` dan `a_pssi_on_auth_user_created`); migrasi lama juga berisi backfill profil. Jadi data akun dan profil tidak cocok. Akar penyebabnya belum dapat dipastikan dari introspeksi saja; cek histori Auth/trigger dan pulihkan profil dengan migrasi idempoten sebelum menganggap akun tersebut siap dipakai.

### Tinggi: Database operasional belum terisi

Tabel yang diperiksa, termasuk `profiles`, `football_ids`, `organizations`, `teams`, `rosters`, `training_sessions`, `competitions`, `matches`, `invoices`, `coach_licenses`, `referee_appointments`, `filanesia_assessments`, `scout_observations`, `audit_logs`, dan data CPD, masing-masing berisi 0 baris pada remote saat audit. Endpoint publik organisasi juga kosong. Artinya beranda dan direktori tidak bisa menunjukkan organisasi/kompetisi sampai data sah dimasukkan melalui alur registrasi/operator.

### Tinggi: Migrasi produksi memuat fixture staging/test

Migration ledger remote mencatat migrasi seed SSB/klub, operational staging, final production readiness, comprehensive test suite, dan seed CPD. File-file tersebut berisi organisasi, BID, invoice, pertandingan, lisensi, dan materi contoh dengan ID deterministik. Tabel yang diperiksa sekarang kosong, tetapi fixture tetap tercatat dalam histori produksi. Jangan mengedit migrasi yang sudah diterapkan; pisahkan seed untuk test lokal dan gunakan migrasi forward-only yang menghapus hanya sentinel fixture setelah identitasnya dikonfirmasi.

### Tinggi: Mock masih aktif di UI/workspace

Sumber utama fixture masih [boladid-data.ts](src/lib/boladid-data.ts), dan dipakai oleh:
- `app.index`, `app.admin`, `app.analytics`, `app.academy`, `app.club`, `app.competition`, `app.finance`, `app.referee`, `app.review`, `app.scout`, `app.team`, serta `ecosystem-search`.
- Data contoh mencakup identitas pemain, jadwal/hasil, klasemen, roster, riwayat/paspor, tagihan, audit log, aplikasi review, kursus, scout, dan role scope.

Adapter juga masih membentuk data sintetis setelah query berhasil atau kosong: profil/kelompok umur academy, pemain dan kontrak klub, identitas verifikasi, appointment/referee GPS dan fee, aktor/IP audit log, statistik analytics regional/performa, serta metadata scout. Nama, statistik, lokasi, tanggal, status, dan nilai yang tidak ada di database tidak boleh dianggap data produksi.

Perubahan lokal telah menghapus data pemain/kompetisi statis dari [beranda](src/routes/index.tsx), menghilangkan fixture daftar/detail di [direktori kompetisi](src/routes/kompetisi.tsx), dan mengamankan portal verifikasi. Workspace lain belum dibersihkan.

### Tinggi: Skema belum mendukung seluruh klaim UI

Tabel saat ini mendukung identitas/role/wali, organisasi/tim/roster, latihan/absensi, asesmen Filanesia, kompetisi/pertandingan/insiden, appointment/BAP, lisensi pelatih, invoice/asuransi, observasi scout, safeguarding, CPD, dan audit.

Belum ditemukan tabel operasional untuk klasemen/bagan/top-scorer, line-up dan statistik pertandingan pemain, gol/kartu/sanksi, paspor/riwayat prestasi, rencana latihan/drill, workflow aplikasi/review staf, mutasi klub terstruktur, kontrak dan menit bermain, agenda scout, katalog marketplace, atau settlement pembayaran. Sebagian bisa diturunkan dari hasil pertandingan/insiden setelah model domain ditetapkan; sisanya memerlukan tabel dan kebijakan akses baru. Mengisi UI tersebut dengan angka tetap bukan integrasi database.

## Security & Kualitas Database

- RLS aktif pada tabel public yang diperiksa; tidak ditemukan tabel public dengan RLS nonaktif.
- Ada policy unconditional `USING (true)` pada matches, organizations, teams, dan SSB curricula. Pastikan setiap row memang berstatus publik; bila ada draft/private, tambahkan kondisi publikasi.
- Advisor Supabase: leaked-password protection nonaktif; dua SECURITY DEFINER RPC dapat dipanggil authenticated (`batch_sync_field_attendance` dan `has_role(uuid, app_role)`); tiga tabel CPD memiliki policy SELECT permissive yang tumpang tindih.
- Fungsi attendance batch sudah memvalidasi role, batas 100 item, sesi, dan roster; warning SECURITY DEFINER bukan otomatis bug, tetapi harus tetap diuji dengan role nyata. `has_role(uuid, role)` menghalangi pemeriksaan user lain kecuali admin/service role, namun RPC publiknya tetap memperluas surface API.
- Advisor menemukan 4 foreign key CPD tanpa index penutup dan 30 index belum terpakai. Karena tabel domain kosong, jangan hapus index unused sebelum ada workload nyata; tambahkan index FK yang dibutuhkan setelah menilai query dan biaya tulis.
- Auth settings leaked-password protection perlu diaktifkan dari Supabase Dashboard.
- `.env.local` menunjuk ke `127.0.0.1:54321`, sementara `.env` menunjuk project eksternal. Pastikan target runtime yang dimaksud dipilih; file lokal yang lebih spesifik dapat membuat dev mengarah ke stack lokal.

## Validasi Perubahan Lokal

- `src/test/player-data.test.ts`: 12 tes lulus, termasuk regresi agar verifikasi publik memakai respons RPC minimum.
- Diagnostik TypeScript untuk adapter dan portal verifikasi: tidak ada error.
- Typecheck penuh masih gagal pada tiga pemanggilan `handleDownloadDoc` di `src/routes/app.education.tsx` (argumen diberikan sementara fungsi tidak menerimanya).
- Lint pada adapter masih melaporkan dua `no-explicit-any` di area academy/club yang tidak disentuh. Aturan Prettier juga memunculkan CRLF/format lama pada file terkait.
- Migrasi baru belum dijalankan pada local/remote database; skema remote dan client harus dipromosikan bersama, lalu types Supabase digenerate ulang dari skema aktif.

## Urutan Remediasi

1. Selesaikan desain akses Football ID untuk authenticated dan pemilik/staf; uji anon, player, parent, coach, academy, club, scout, dan admin dengan data uji sensitif.
2. Tinjau migrasi RPC, terapkan melalui change window, generate ulang tipe dari Supabase, lalu deploy aplikasi yang sesuai.
3. Selidiki 5 akun tanpa profil dan pulihkan profil secara idempoten; pastikan signup baru membuat profil, role yang diizinkan, dan identity hanya bila data registrasi valid.
4. Ganti fixture workspace satu per satu dengan adapter yang memiliki scope RLS; kondisi kosong/error harus tampil sebagai kosong/error, bukan nilai contoh.
5. Putuskan model dan migrasi untuk domain yang belum ada sebelum mengaktifkan UI terkait.
6. Pindahkan seed contoh keluar dari histori produksi ke seed/test lokal, lalu buat cleanup forward-only berbasis ID sentinel yang diverifikasi.
7. Setelah ada data produksi, jalankan ulang advisor dan uji end-to-end per role; jangan menyimpulkan kebijakan aman dari role admin saja.
