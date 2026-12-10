import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Building2,
  Check,
  GraduationCap,
  Heart,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  User,
  type LucideIcon,
} from "lucide-react";
import { AuthLayout, inputCls } from "@/components/boladid/auth-layout";
import { useRole } from "@/components/boladid/role-context";
import { supabase } from "@/integrations/supabase/client";
import type { RoleKey } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/daftar")({
  head: () => ({
    meta: [
      { title: "Daftar Football ID — A-PSSI BoladID" },
      {
        name: "description",
        content: "Registrasi dan resolusi identitas resmi sepak bola nasional.",
      },
      { property: "og:title", content: "Daftar Football ID — A-PSSI BoladID" },
      {
        property: "og:description",
        content: "Registrasi dan resolusi identitas resmi sepak bola nasional.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const steps = ["Akun", "Verifikasi", "Resolusi ID", "Peran", "Aktivasi"];
const roleOptions: {
  key: RoleKey;
  label: string;
  desc: string;
  icon: LucideIcon;
  requirement: string;
}[] = [
  {
    key: "player",
    label: "Pemain",
    desc: "Pemain usia muda atau senior",
    icon: User,
    requirement: "Nama tim atau SSB domisili",
  },
  {
    key: "parent",
    label: "Orang Tua / Wali",
    desc: "Kelola akun dan persetujuan safeguarding anak",
    icon: Heart,
    requirement: "Nama lengkap dan NIK anak pemain",
  },
  {
    key: "coach",
    label: "Pelatih",
    desc: "Keanggotaan APSSI dan lisensi resmi",
    icon: GraduationCap,
    requirement: "Nomor sertifikat lisensi AFC/PSSI",
  },
  {
    key: "referee",
    label: "Wasit",
    desc: "Perangkat pertandingan resmi",
    icon: ShieldCheck,
    requirement: "Nomor sertifikat atau lisensi wasit C1/C2/C3",
  },
  {
    key: "competition",
    label: "Panpel Kompetisi",
    desc: "Penyelenggara turnamen dan festival usia dini",
    icon: Trophy,
    requirement: "Nama kompetisi atau nomor SK Asosiasi",
  },
  {
    key: "academy",
    label: "Akademi / SSB",
    desc: "Registrasi sekolah sepak bola",
    icon: Building2,
    requirement: "NIB atau nomor Akta Lembaga",
  },
];

function Page() {
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState<RoleKey>("player");
  const [roleExtraData, setRoleExtraData] = useState("");
  const { refreshRoles } = useRole();
  const navigate = useNavigate();
  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpChannel, setOtpChannel] = useState<"whatsapp" | "sms">("whatsapp");
  const [timer, setTimer] = useState(60);
  const [nik, setNik] = useState("3273081520110002");
  const [nisn, setNisn] = useState("0118492014");
  const [dob, setDob] = useState("2011-08-15");
  const [simulatedMatch, setSimulatedMatch] = useState<"clean" | "found">("found");
  const [claimChoice, setClaimChoice] = useState<"claim" | "create_new">("claim");

  useEffect(() => {
    if (step !== 1 || timer <= 0) return;
    const timeout = window.setTimeout(
      () => setTimer((remaining) => Math.max(0, remaining - 1)),
      1000,
    );
    return () => window.clearTimeout(timeout);
  }, [step, timer]);

  const handleAccountSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 8) {
      toast.error("Kata sandi harus terdiri atas minimal 8 karakter.");
      return;
    }
    setTimer(60);
    toast.success(
      `Kode verifikasi dikirimkan ke ${phone} via ${otpChannel === "whatsapp" ? "WhatsApp" : "SMS"}.`,
    );
    next();
  };

  const handleOtpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (otp.length !== 6) {
      toast.error("Masukkan kode OTP 6 digit.");
      return;
    }
    toast.success("Kontak berhasil diverifikasi.");
    next();
  };

  const handleIdentityContinue = () => {
    if (!/^\d{16}$/.test(nik)) {
      toast.error("NIK harus terdiri atas 16 digit angka.");
      return;
    }
    if (nisn && !/^\d{10}$/.test(nisn)) {
      toast.error("NISN harus terdiri atas 10 digit angka atau dikosongkan.");
      return;
    }
    toast.success("Resolusi identitas berhasil ditetapkan", {
      description:
        simulatedMatch === "found" && claimChoice === "claim"
          ? "Football ID yang telah terdaftar akan dihubungkan ke akun ini."
          : "Penerbitan Football ID baru akan dilanjutkan.",
    });
    next();
  };

  const handleRoleContinue = () => {
    if (!roleExtraData.trim()) {
      toast.error(
        `Lengkapi data pendukung peran ${roleOptions.find((role) => role.key === pick)?.label}.`,
      );
      return;
    }
    toast.success(
      `Peran ${roleOptions.find((role) => role.key === pick)?.label} berhasil didaftarkan.`,
    );
    next();
  };

  const handleCompleteRegistration = async () => {
    if (!email.trim() || !password) {
      toast.error("Data akun tidak lengkap. Silakan periksa kembali email dan kata sandi.");
      setStep(0);
      return;
    }

    setIsSubmitting(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            registration_role: pick,
          },
        },
      });

      if (authError) {
        toast.error("Pendaftaran Akun Gagal", {
          description: authError.message || "Terjadi kendala saat mendaftarkan akun.",
        });
        return;
      }

      const user = authData.user;
      if (user && authData.session) {
        const { error: profileError } = await supabase.from("profiles").upsert({
          user_id: user.id,
          full_name: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
        });
        if (profileError) {
          console.warn("[Register] Gagal menyimpan profil:", profileError.message);
        }

        const { error: roleError } = await supabase.from("user_roles").upsert(
          {
            user_id: user.id,
            role: pick,
            is_active: true,
          },
          { onConflict: "user_id,role" },
        );
        if (roleError) {
          console.warn("[Register] Gagal menetapkan peran:", roleError.message);
        } else if (authData.session) {
          await refreshRoles(pick);
        }
      }

      if (authData.session) {
        toast.success("Football ID & Akun Berhasil Didaftarkan!", {
          description: `Selamat datang di ruang kerja resmi A-PSSI BoladID, ${fullName}!`,
        });
        void navigate({ to: "/app" });
      } else {
        toast.success("Pendaftaran Berhasil!", {
          description: "Silakan masuk dengan email dan kata sandi yang baru Anda buat.",
        });
        void navigate({ to: "/masuk" });
      }
    } catch (err) {
      toast.error("Gagal Menyelesaikan Pendaftaran", {
        description: err instanceof Error ? err.message : "Terjadi kesalahan jaringan.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const passwordStrength = [
    password.length >= 8,
    /[A-Za-z]/.test(password),
    /\d/.test(password),
  ].filter(Boolean).length;

  return (
    <AuthLayout
      title="Pendaftaran Football ID"
      subtitle="Satu identitas terpadu untuk ekosistem sepak bola nasional."
    >
      <ol className="mb-8 grid grid-cols-5 gap-1.5">
        {steps.map((s, i) => (
          <li key={s} className="text-center">
            <div
              className={cn(
                "h-1.5 rounded-full transition-colors",
                i <= step ? "bg-accent" : "bg-muted",
              )}
            />
            <span
              className={cn(
                "mt-1.5 block text-[10px] font-medium uppercase",
                i === step ? "font-bold text-foreground" : "text-muted-foreground",
              )}
            >
              {s}
            </span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <form className="space-y-4" onSubmit={handleAccountSubmit}>
          <label className="block text-sm font-medium">
            Nama lengkap resmi sesuai KTP atau akta
            <input
              required
              autoComplete="name"
              className={inputCls + " mt-1.5"}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Contoh: Rizky Pratama"
            />
          </label>
          <label className="block text-sm font-medium">
            Alamat email aktif
            <input
              required
              type="email"
              autoComplete="email"
              className={inputCls + " mt-1.5"}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@email.com"
            />
          </label>
          <label className="block text-sm font-medium">
            Nomor WhatsApp aktif
            <input
              required
              type="tel"
              autoComplete="tel"
              className={inputCls + " mt-1.5"}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0812 3456 7890"
            />
          </label>
          <label className="block text-sm font-medium">
            Kata sandi
            <input
              required
              minLength={8}
              autoComplete="new-password"
              type="password"
              className={inputCls + " mt-1.5"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Minimal 8 karakter, huruf dan angka"
            />
          </label>
          {password.length > 0 && (
            <div aria-live="polite" className="space-y-1">
              <div
                className="flex h-1.5 gap-1"
                aria-label={`Kekuatan kata sandi ${passwordStrength} dari 3`}
              >
                {[1, 2, 3].map((level) => (
                  <span
                    key={level}
                    className={cn(
                      "flex-1 rounded-full",
                      passwordStrength >= level
                        ? passwordStrength === 3
                          ? "bg-success"
                          : "bg-warning"
                        : "bg-muted",
                    )}
                  />
                ))}
              </div>
              <p
                className={cn("text-xs", passwordStrength === 3 ? "text-success" : "text-warning")}
              >
                {passwordStrength === 3
                  ? "Kekuatan sandi: kuat"
                  : password.length < 8
                    ? "Sandi terlalu pendek (minimal 8 karakter)"
                    : "Tambahkan angka agar kata sandi lebih kuat"}
              </p>
            </div>
          )}
          <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
            Data akun digunakan untuk verifikasi identitas dalam ekosistem sepak bola resmi.
          </div>
          <button className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground hover:bg-primary/90">
            Lanjut ke Verifikasi Kontak
          </button>
        </form>
      )}
      {step === 1 && (
        <form className="space-y-4" onSubmit={handleOtpSubmit}>
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Masukkan kode OTP 6 digit yang dikirim ke:
            </p>
            <p className="mt-1 font-semibold text-foreground">{phone}</p>
          </div>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              aria-pressed={otpChannel === "whatsapp"}
              onClick={() => setOtpChannel("whatsapp")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium",
                otpChannel === "whatsapp"
                  ? "border-success bg-success/10 text-success"
                  : "border-border hover:bg-secondary",
              )}
            >
              <Phone className="h-3.5 w-3.5" />
              WhatsApp
            </button>
            <button
              type="button"
              aria-pressed={otpChannel === "sms"}
              onClick={() => setOtpChannel("sms")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium",
                otpChannel === "sms"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border hover:bg-secondary",
              )}
            >
              <Phone className="h-3.5 w-3.5" />
              SMS
            </button>
          </div>
          <input
            required
            aria-label="Kode verifikasi"
            inputMode="numeric"
            maxLength={6}
            pattern="[0-9]{6}"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
            className={inputCls + " text-center font-mono text-2xl tracking-[0.5em]"}
            placeholder="000000"
          />
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>{timer > 0 ? `Kirim ulang dalam ${timer} detik` : "Belum menerima kode?"}</span>
            <button
              type="button"
              disabled={timer > 0}
              onClick={() => {
                setTimer(60);
                toast.success(
                  `Kode baru dikirimkan via ${otpChannel === "whatsapp" ? "WhatsApp" : "SMS"}.`,
                );
              }}
              className="font-semibold text-accent hover:underline disabled:cursor-not-allowed disabled:opacity-40"
            >
              Kirim Ulang Kode
            </button>
          </div>
          <button className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground hover:bg-primary/90">
            Verifikasi Kontak
          </button>
        </form>
      )}
      {step === 2 && (
        <div className="space-y-4">
          <div className="rounded-lg border bg-card p-3 text-xs">
            <div className="font-semibold text-foreground">
              Pencarian Identitas Tunggal (Dukcapil &amp; Dapodik)
            </div>
            <p className="mt-0.5 text-muted-foreground">
              Pemeriksaan membantu mencegah duplikasi identitas pemain dalam kompetisi resmi.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold uppercase text-muted-foreground">
              NIK (16 digit)
              <input
                required
                inputMode="numeric"
                maxLength={16}
                className={inputCls + " mt-1 font-mono text-sm"}
                value={nik}
                onChange={(event) => setNik(event.target.value.replace(/\D/g, "").slice(0, 16))}
                placeholder="Masukkan 16 digit NIK"
              />
            </label>
            <label className="block text-xs font-semibold uppercase text-muted-foreground">
              NISN (10 digit, opsional)
              <input
                inputMode="numeric"
                maxLength={10}
                className={inputCls + " mt-1 font-mono text-sm"}
                value={nisn}
                onChange={(event) => setNisn(event.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="Nomor induk siswa"
              />
            </label>
          </div>
          <label className="block text-sm font-medium">
            Tanggal lahir sesuai akta
            <input
              required
              type="date"
              className={inputCls + " mt-1.5"}
              value={dob}
              onChange={(event) => setDob(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 p-2.5 text-xs">
            <span className="text-muted-foreground">Simulasi hasil pencarian identitas</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={simulatedMatch === "clean"}
                onClick={() => setSimulatedMatch("clean")}
                className={cn(
                  "rounded px-2.5 py-1.5 font-medium",
                  simulatedMatch === "clean"
                    ? "bg-primary text-primary-foreground"
                    : "bg-card hover:bg-secondary",
                )}
              >
                Identitas Bersih (Buat Baru)
              </button>
              <button
                type="button"
                aria-pressed={simulatedMatch === "found"}
                onClick={() => setSimulatedMatch("found")}
                className={cn(
                  "rounded px-2.5 py-1.5 font-medium",
                  simulatedMatch === "found"
                    ? "bg-primary text-primary-foreground"
                    : "bg-card hover:bg-secondary",
                )}
              >
                Ditemukan Rekam Jejak SSB
              </button>
            </div>
          </div>
          {simulatedMatch === "found" ? (
            <div className="rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm">
              <div className="flex items-center gap-2 font-semibold text-gold-foreground">
                <ShieldAlert className="h-5 w-5 text-warning" />
                Rekam jejak Football ID ditemukan
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Ditemukan Football ID atas nama{" "}
                <strong className="text-foreground">Rizky Pratama</strong> di{" "}
                <strong className="text-foreground">SSB Garuda Muda</strong> (U-15),
                BID-3273-0815-2011.
              </p>
              <div className="mt-3 space-y-2">
                <label className="flex cursor-pointer items-start gap-2 rounded-lg border bg-card p-2.5 text-xs">
                  <input
                    type="radio"
                    name="identity-claim"
                    checked={claimChoice === "claim"}
                    onChange={() => setClaimChoice("claim")}
                    className="mt-0.5 accent-primary"
                  />
                  <span>
                    <strong className="text-foreground">Klaim &amp; Hubungkan Akun Ini</strong>
                    <span className="mt-0.5 block text-muted-foreground">
                      Sinkronkan riwayat pertandingan dan Paspor Digital ke akun Anda.
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2 rounded-lg border bg-card p-2.5 text-xs">
                  <input
                    type="radio"
                    name="identity-claim"
                    checked={claimChoice === "create_new"}
                    onChange={() => setClaimChoice("create_new")}
                    className="mt-0.5 accent-primary"
                  />
                  <span>
                    <strong className="text-foreground">Bukan Saya (Buat Baru)</strong>
                    <span className="mt-0.5 block text-muted-foreground">
                      Penerbitan baru akan menunggu pemeriksaan manual untuk mencegah duplikasi.
                    </span>
                  </span>
                </label>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-success/40 bg-success/10 p-4 text-sm">
              <div className="flex items-center gap-2 font-semibold text-success">
                <ShieldCheck className="h-5 w-5" />
                Identitas Bersih
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Tidak ditemukan rekam jejak yang cocok. Football ID baru dapat diterbitkan setelah
                pendaftaran.
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleIdentityContinue}
            className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Lanjut ke Pemilihan Peran
          </button>
        </div>
      )}
      {step === 3 && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Pilih peran utama. Peran lain dapat ditambahkan dari ruang kerja.
          </p>
          <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
            {roleOptions.map((role) => (
              <button
                key={role.key}
                type="button"
                aria-pressed={pick === role.key}
                onClick={() => {
                  setPick(role.key);
                  setRoleExtraData("");
                }}
                className={cn(
                  "flex w-full items-start gap-3.5 rounded-xl border bg-card p-3 text-left transition-colors",
                  pick === role.key && "border-primary bg-primary/5 ring-2 ring-primary/20",
                )}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
                  <role.icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                    {role.label}
                    {pick === role.key && <Check className="h-4 w-4 shrink-0 text-primary" />}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{role.desc}</span>
                </span>
              </button>
            ))}
          </div>
          <label className="block rounded-lg border bg-muted/40 p-3 text-xs font-semibold text-foreground">
            Persyaratan Peran {roleOptions.find((role) => role.key === pick)?.label}
            <span className="mt-1 block font-normal text-muted-foreground">
              {roleOptions.find((role) => role.key === pick)?.requirement}
            </span>
            <input
              required
              className={inputCls + " mt-2 py-2 text-xs"}
              value={roleExtraData}
              onChange={(event) => setRoleExtraData(event.target.value)}
              placeholder="Isi data pendukung peran"
            />
          </label>
          <button
            type="button"
            onClick={handleRoleContinue}
            className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Aktifkan Peran &amp; Lihat Checklist
          </button>
        </div>
      )}
      {step === 4 && (
        <div className="space-y-5 text-center">
          <section className="rounded-xl border bg-card p-5 text-left shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b pb-3">
              <div>
                <span className="text-xs font-semibold uppercase text-accent">
                  Football ID Resmi
                </span>
                <div className="font-mono text-lg font-bold text-foreground">
                  BID-3273-0815-2011
                </div>
              </div>
              <span className="rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success">
                Aktif
              </span>
            </div>
            <div className="mt-3 text-xs text-muted-foreground">
              Nama: <strong className="text-foreground">{fullName}</strong>
              <span className="mx-1.5">·</span>Peran aktif:{" "}
              <strong className="text-foreground">
                {roleOptions.find((role) => role.key === pick)?.label}
              </strong>
            </div>
          </section>
          <section className="rounded-xl border bg-card p-4 text-left">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
              <span>Checklist Kesiapan Akun</span>
              <span className="text-accent">3 dari 5 selesai</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full w-3/5 bg-accent" />
            </div>
            <ul className="mt-3 divide-y text-xs">
              <li className="flex items-center justify-between gap-2 py-2 text-success">
                <span className="flex items-center gap-2">
                  <Check className="size-3.5 shrink-0" />
                  Pendaftaran akun &amp; telepon
                </span>
                <span>Selesai</span>
              </li>
              <li className="flex items-center justify-between gap-2 py-2 text-success">
                <span className="flex items-center gap-2">
                  <Check className="size-3.5 shrink-0" />
                  Football ID tersinkronisasi
                </span>
                <span>Selesai</span>
              </li>
              <li className="flex items-center justify-between gap-2 py-2 text-success">
                <span className="flex items-center gap-2">
                  <Check className="size-3.5 shrink-0" />
                  Peran utama terdaftar
                </span>
                <span>Selesai</span>
              </li>
              <li className="flex items-center justify-between gap-2 py-2 text-muted-foreground">
                <span className="flex items-center gap-2">
                  <span className="size-3.5 shrink-0 rounded-full border" />
                  Unggah foto identitas (KTP/Akta)
                </span>
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Belum selesai</span>
              </li>
              <li className="flex items-center justify-between gap-2 py-2 text-muted-foreground">
                <span className="flex items-center gap-2">
                  <span className="size-3.5 shrink-0 rounded-full border" />
                  Verifikasi dokumen pendukung peran
                </span>
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">Belum selesai</span>
              </li>
            </ul>
          </section>
          <p className="text-sm text-muted-foreground">
            Dokumen pendukung peran dapat dilengkapi dari ruang kerja Anda.
          </p>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleCompleteRegistration}
            className="w-full rounded-lg bg-accent py-3 font-semibold text-accent-foreground hover:bg-accent/90"
          >
            {isSubmitting ? "Mendaftarkan ke Database..." : "Masuk ke Ruang Kerja Saya"}
          </button>
        </div>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Sudah memiliki Football ID?{" "}
        <Link to="/masuk" className="font-semibold text-accent hover:underline">
          Masuk di sini
        </Link>
      </p>
    </AuthLayout>
  );
}
