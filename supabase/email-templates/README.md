# Template Email OTP A-PSSI BoladID

Template ini dirancang untuk Supabase Auth native dan tidak memerlukan MFA atau Leaked Password Protection.

## Pengaturan Dashboard

Buka **Supabase Dashboard > Authentication > Email Templates**, lalu pasang setiap template:

1. **Confirm signup**
   - Subject: `Kode validasi pendaftaran A-PSSI BoladID`
   - Body: isi dari `confirm-signup.html`

2. **Reset password**
   - Subject: `Kode pemulihan kata sandi A-PSSI BoladID`
   - Body: isi dari `reset-password.html`

3. **Magic link**
   - Subject: `Kode login OTP A-PSSI BoladID`
   - Body: isi dari `magic-link.html`

Supabase juga dapat mengirim tema Magic Link untuk Email OTP. `{{ .Token }}` menampilkan kode enam digit yang diverifikasi dengan `verifyOtp`.

## Variabel Supabase

- `{{ .Token }}`: kode OTP.
- `{{ .Email }}`: alamat penerima.
- `{{ .SiteURL }}`: URL situs project.
- `{{ .ConfirmationURL }}`: tautan konfirmasi bila template menggunakannya.

Untuk alur aplikasi saat ini, template OTP tidak perlu menampilkan `{{ .ConfirmationURL }}`. Sistem UI akan memverifikasi kode melalui API Supabase Auth.

## Pengaturan Login

Di **Authentication > Providers > Email**:

- Aktifkan Email provider.
- Aktifkan Confirm email.
- Pertahankan metode login password sebagai metode utama.
- Aktifkan Email OTP/Magic Link jika tersedia pada konfigurasi Supabase project Anda.
- Jangan aktifkan MFA.
- Jangan aktifkan Leaked Password Protection.

## Penerima SMTP

Untuk pengujian, SMTP bawaan Supabase dapat digunakan sesuai limit project. Untuk produksi, masukkan Custom SMTP pada **Authentication > SMTP Settings** dan pastikan SPF, DKIM, dan domain pengirim sudah tervalidasi.

## Pengujian

Uji satu alur per jenis template:

1. Pendaftaran: kode diterima dan `verifyOtp(..., type: "email")` berhasil.
2. Pemulihan: kode diterima dan `verifyOtp(..., type: "recovery")` berhasil.
3. Login alternatif: kode diterima dan `verifyOtp(..., type: "email")` berhasil untuk akun lama.
4. Kirim ulang: kode lama diganti, dan akun tidak dibuat apabila email belum terdaftar pada login OTP.
