import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Award, Building2, Scale, Trophy, User, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthLayout, inputCls } from "@/components/boladid/auth-layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useRole } from "@/components/boladid/role-context";
import { supabase } from "@/integrations/supabase/client";
import {
  academyRegistrationInput,
  coachRegistrationInput,
  competitionRegistrationInput,
  parentRegistrationInput,
  refereeRegistrationInput,
  registrationInput,
  type RegistrableRole,
} from "@/lib/player-input";
import { registerAccount } from "@/lib/data-adapter";

export const Route = createFileRoute("/daftar")({
  head: () => ({
    meta: [
      { title: "Daftar — A-PSSI BoladID" },
      { name: "description", content: "Buat akun A-PSSI BoladID untuk pemain, orang tua, pelatih, akademi, wasit, atau panitia kompetisi." },
      { property: "og:title", content: "Daftar — A-PSSI BoladID" },
      { property: "og:description", content: "Pilih peran dan buat akun A-PSSI BoladID." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const REGISTRATION_ROLES = [
  { role: "player", title: "Pemain Sepak Bola", subtitle: "Football ID, paspor digital, & jejak karir", icon: User },
  { role: "parent", title: "Orang Tua / Wali", subtitle: "Safeguarding, izin medis & pantau anak", icon: Users },
  { role: "coach", title: "Pelatih Berlisensi", subtitle: "KTA APSSI, jam CPD & ruang taktis tim", icon: Award },
  { role: "academy", title: "Akademi / SSB", subtitle: "Legalitas, kelompok usia & akreditasi", icon: Building2 },
  { role: "referee", title: "Wasit Pertandingan", subtitle: "Surat tugas laga, BAP online & honor", icon: Scale },
  { role: "competition", title: "Panitia Kompetisi", subtitle: "Turnamen, screening tim & disiplin", icon: Trophy },
] satisfies Array<{
  role: RegistrableRole;
  title: string;
  subtitle: string;
  icon: typeof User;
}>;

const registrationSchemas = {
  player: registrationInput,
  parent: parentRegistrationInput,
  coach: coachRegistrationInput,
  academy: academyRegistrationInput,
  referee: refereeRegistrationInput,
  competition: competitionRegistrationInput,
};

const ACCOUNT_FIELDS = registrationInput.pick({
  fullName: true,
  email: true,
  password: true,
  phone: true,
});

type RegistrationValues = {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  nik: string;
  nisn: string;
  birthDate: string;
  birthPlace: string;
  gender: string;
  relationship: string;
  licenseLevel: string;
  ktaNumber: string;
  dpdRegion: string;
  orgName: string;
  city: string;
  province: string;
  asprovOrigin: string;
  organizerName: string;
};

const INITIAL_VALUES: RegistrationValues = {
  fullName: "",
  email: "",
  password: "",
  phone: "",
  nik: "",
  nisn: "",
  birthDate: "",
  birthPlace: "",
  gender: "L",
  relationship: "",
  licenseLevel: "",
  ktaNumber: "",
  dpdRegion: "",
  orgName: "",
  city: "",
  province: "",
  asprovOrigin: "",
  organizerName: "",
};

function Page() {
  const navigate = useNavigate();
  const { refreshRoles } = useRole();
  const [selectedRole, setSelectedRole] = useState<RegistrableRole | null>(null);
  const [values, setValues] = useState<RegistrationValues>(INITIAL_VALUES);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [otpOpen, setOtpOpen] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const updateValue = (key: keyof RegistrationValues, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const showValidationError = (issues: Array<{ message: string }>) => {
    setError(issues[0]?.message ?? "Periksa kembali data yang dimasukkan.");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (step === 0) {
      if (!selectedRole) {
        setError("Pilih peran untuk melanjutkan.");
        return;
      }
      setStep(1);
      return;
    }

    if (step === 1) {
      const accountResult = ACCOUNT_FIELDS.safeParse(values);
      if (!accountResult.success) {
        showValidationError(accountResult.error.issues);
        return;
      }
      setStep(2);
      return;
    }

    if (!selectedRole) {
      setStep(0);
      setError("Pilih peran pendaftaran terlebih dahulu.");
      return;
    }

    const registrationResult = registrationSchemas[selectedRole].safeParse(values);
    if (!registrationResult.success) {
      showValidationError(registrationResult.error.issues);
      return;
    }

    setBusy(true);
    try {
      const result = await registerAccount(selectedRole, values);
      if (result.session) {
        await refreshRoles(selectedRole);
        const roleTitle = REGISTRATION_ROLES.find((item) => item.role === selectedRole)?.title;
        toast.success(selectedRole === "player"
          ? "Akun pemain berhasil dibuat. Identitas menunggu pemeriksaan."
          : `Akun ${roleTitle ?? "BoladID"} berhasil dibuat.`);
        await navigate({ to: "/app" });
      } else {
        setOtpCode("");
        setOtpOpen(true);
        toast.info("Kode OTP dikirim ke email Anda.", {
          description: "Masukkan kode untuk mengaktifkan akun.",
        });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pendaftaran belum berhasil. Coba kembali.");
    } finally {
      setBusy(false);
    }
  };

  const verifyRegistrationOtp = async () => {
    if (otpCode.length !== 6) return;
    setBusy(true);
    setError("");
    try {
      const { data, error: verificationError } = await supabase.auth.verifyOtp({
        email: values.email.trim(),
        token: otpCode,
        type: "signup",
      });
      if (verificationError) {
        setError(verificationError.message);
        return;
      }
      if (!data.session) {
        setError("Sesi akun belum dapat dikonfirmasi. Silakan coba lagi.");
        return;
      }
      if (selectedRole) await refreshRoles(selectedRole);
      setOtpOpen(false);
      toast.success("Email berhasil divalidasi. Akun telah aktif.");
      await navigate({ to: "/app" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Validasi OTP gagal.");
    } finally {
      setBusy(false);
    }
  };

  const resendRegistrationOtp = async () => {
    setBusy(true);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: values.email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/masuk` },
      });
      if (resendError) throw resendError;
      toast.success("Kode OTP baru telah dikirim.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "OTP tidak dapat dikirim ulang.");
    } finally {
      setBusy(false);
    }
  };

  const textField = (
    key: keyof RegistrationValues,
    label: string,
    type = "text",
    options: { required?: boolean; inputMode?: "numeric" | "text"; maxLength?: number; pattern?: string } = {},
  ) => (
    <label className="block text-sm font-medium" htmlFor={`registration-${key}`}>
      {label}
      <input
        id={`registration-${key}`}
        name={key}
        className={`${inputCls} mt-1.5 min-h-[48px]`}
        type={type}
        required={options.required ?? true}
        value={values[key]}
        onChange={(event) => updateValue(key, event.target.value)}
        inputMode={options.inputMode}
        maxLength={options.maxLength}
        pattern={options.pattern}
        autoComplete={key === "password" ? "new-password" : undefined}
        minLength={key === "password" ? 8 : undefined}
      />
    </label>
  );

  const selectField = (
    key: keyof RegistrationValues,
    label: string,
    options: Array<{ value: string; label: string }>,
  ) => (
    <label className="block text-sm font-medium" htmlFor={`registration-${key}`}>
      {label}
      <select
        id={`registration-${key}`}
        name={key}
        className={`${inputCls} mt-1.5 min-h-[48px]`}
        required
        value={values[key]}
        onChange={(event) => updateValue(key, event.target.value)}
      >
        <option value="" disabled>Pilih {label.toLowerCase()}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );

  return (
    <AuthLayout title="Buat akun BoladID" subtitle="Satu identitas, peran yang sesuai perjalanan Anda.">
      <ol aria-label="Langkah pendaftaran" className="mb-6 grid grid-cols-3 gap-2 text-xs sm:text-sm">
        {["Pilih peran", "Data akun", "Profil peran"].map((label, index) => (
          <li key={label} aria-current={step === index ? "step" : undefined} className={`border-b-2 pb-2 ${step === index ? "border-primary font-semibold text-primary" : step > index ? "border-accent text-accent" : "border-border text-muted-foreground"}`}>
            <span className="mr-1.5 inline-flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary">{index + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      <form onSubmit={submit} className="space-y-4">
        {step === 0 && (
          <>
            <fieldset>
              <legend className="mb-3 text-sm font-semibold">Saya mendaftar sebagai</legend>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {REGISTRATION_ROLES.map(({ role, title, subtitle, icon: Icon }) => {
                  const selected = selectedRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => { setSelectedRole(role); setError(""); }}
                      className={`flex min-h-32 flex-col items-start justify-between rounded-lg border-2 p-3 text-left transition-colors sm:p-4 ${selected ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/60 hover:bg-primary/5"}`}
                    >
                      <Icon aria-hidden="true" className="mb-3 size-5 text-primary" />
                      <span className="text-sm font-semibold leading-tight">{title}</span>
                      <span className="mt-1 text-xs leading-snug text-muted-foreground">{subtitle}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            {selectedRole && <p className="text-sm text-muted-foreground">Pilihan: <span className="font-semibold text-primary">{REGISTRATION_ROLES.find((item) => item.role === selectedRole)?.title}</span></p>}
          </>
        )}

        {step === 1 && (
          <>
            {textField("fullName", "Nama Lengkap")}
            {textField("email", "Email", "email")}
            {textField("password", "Kata Sandi", "password")}
            {textField("phone", "Nomor HP / WhatsApp", "tel", { inputMode: "numeric" })}
          </>
        )}

        {step === 2 && selectedRole === "player" && (
          <>
            {textField("nik", "NIK (16 digit)", "text", { inputMode: "numeric", maxLength: 16, pattern: "[0-9]{16}" })}
            {textField("nisn", "NISN (opsional)", "text", { required: false, inputMode: "numeric", maxLength: 10, pattern: "[0-9]{10}" })}
            <div className="grid gap-4 sm:grid-cols-2">
              {textField("birthDate", "Tanggal Lahir", "date")}
              {textField("birthPlace", "Tempat Lahir")}
            </div>
            {selectField("gender", "Jenis Kelamin", [
              { value: "L", label: "Laki-laki" },
              { value: "P", label: "Perempuan" },
            ])}
            <p className="text-xs text-muted-foreground">Identitas pemain menunggu pemeriksaan dokumen.</p>
          </>
        )}

        {step === 2 && selectedRole === "parent" && (
          <>
            {textField("nik", "NIK Wali (16 digit)", "text", { inputMode: "numeric", maxLength: 16, pattern: "[0-9]{16}" })}
            {selectField("relationship", "Hubungan dengan anak", [
              { value: "Ayah", label: "Ayah" },
              { value: "Ibu", label: "Ibu" },
              { value: "Wali Sah", label: "Wali Sah" },
            ])}
          </>
        )}

        {step === 2 && selectedRole === "coach" && (
          <>
            {selectField("licenseLevel", "Tingkat Lisensi", [
              { value: "Lisensi D Nasional", label: "Lisensi D Nasional" },
              { value: "Lisensi C PSSI/AFC", label: "Lisensi C PSSI/AFC" },
              { value: "Lisensi B PSSI/AFC", label: "Lisensi B PSSI/AFC" },
              { value: "Lisensi A PSSI/AFC", label: "Lisensi A PSSI/AFC" },
              { value: "AFC Pro", label: "AFC Pro" },
            ])}
            {textField("ktaNumber", "No. KTA APSSI (opsional)", "text", { required: false })}
            {textField("dpdRegion", "Wilayah DPD")}
          </>
        )}

        {step === 2 && selectedRole === "academy" && (
          <>
            {textField("orgName", "Nama Resmi SSB / Akademi")}
            {textField("city", "Kota Domisili")}
            {textField("province", "Provinsi")}
          </>
        )}

        {step === 2 && selectedRole === "referee" && (
          <>
            {selectField("licenseLevel", "Tingkat Lisensi Wasit", [
              { value: "C3 Kab/Kota", label: "C3 Kab/Kota" },
              { value: "C2 Provinsi", label: "C2 Provinsi" },
              { value: "C1 Nasional", label: "C1 Nasional" },
              { value: "FIFA", label: "FIFA" },
            ])}
            {textField("asprovOrigin", "Asal Pengcab / Asprov PSSI")}
          </>
        )}

        {step === 2 && selectedRole === "competition" && (
          <>
            {textField("organizerName", "Nama Badan / Panitia Penyelenggara")}
            {textField("city", "Kota Operasional")}
          </>
        )}

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <div className="flex gap-3">
          {step > 0 && (
            <Button type="button" variant="outline" className="min-h-[48px] flex-1" disabled={busy} onClick={() => { setError(""); setStep((current) => current - 1); }}>
              Kembali
            </Button>
          )}
          <Button type="submit" className="min-h-[48px] flex-1" disabled={busy || (step === 0 && !selectedRole)}>
            {busy ? "Mendaftarkan…" : step === 0 ? "Lanjutkan ke Data Akun" : step === 1 ? "Lanjut ke Profil Peran" : "Buat Akun"}
          </Button>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Sudah punya akun? <Link to="/masuk" className="font-semibold text-primary">Masuk</Link>
      </p>

      <Dialog open={otpOpen} onOpenChange={(open) => { if (!busy) setOtpOpen(open); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Validasi Email</DialogTitle>
            <DialogDescription>
              Masukkan kode 6 digit yang dikirim ke {values.email.trim()}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <input
              autoFocus
              inputMode="numeric"
              maxLength={6}
              value={otpCode}
              onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              className={inputCls + " text-center font-mono text-2xl tracking-[0.5em]"}
              placeholder="000000"
            />
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <button type="button" onClick={resendRegistrationOtp} disabled={busy} className="text-xs font-semibold text-accent hover:underline">
              Kirim ulang OTP
            </button>
          </div>
          <DialogFooter>
            <Button type="button" disabled={busy || otpCode.length !== 6} onClick={verifyRegistrationOtp} className="w-full">
              {busy ? "Memvalidasi..." : "Validasi Akun"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AuthLayout>
  );
}