import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthLayout, inputCls } from "@/components/boladid/auth-layout";
import { Button } from "@/components/ui/button";
import { useRole } from "@/components/boladid/role-context";
import { registerPlayer } from "@/lib/data-adapter";

export const Route = createFileRoute("/daftar")({
  head: () => ({ meta: [
    { title: "Daftar Pemain — A-PSSI BoladID" },
    { name: "description", content: "Daftarkan akun pemain dan Football ID pribadi di A-PSSI BoladID." },
    { property: "og:title", content: "Daftar Pemain — A-PSSI BoladID" },
    { property: "og:description", content: "Pendaftaran pemain dengan identitas pribadi dan pemeriksaan dokumen." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Page,
});

function Page() {
  const navigate = useNavigate();
  const { refreshRoles } = useRole();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ fullName: "", email: "", password: "", phone: "", nik: "", nisn: "", birthDate: "", birthPlace: "", gender: "L" });
  const field = (key: keyof typeof values, label: string, type = "text", required = true) => <label className="block text-sm font-medium">{label}<input className={inputCls + " mt-1.5"} type={type} required={required} value={values[key]} onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))} {...(key === "password" ? { minLength: 8, autoComplete: "new-password" } : {})} {...(key === "nik" ? { pattern: "[0-9]{16}", maxLength: 16, inputMode: "numeric" as const } : {})} {...(key === "nisn" ? { pattern: "[0-9]{10}", maxLength: 10, inputMode: "numeric" as const } : {})} /></label>;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (step === 0) { setStep(1); return; }
    setBusy(true); setError("");
    try {
      const result = await registerPlayer(values);
      if (result.session) {
        await refreshRoles("player");
        toast.success("Akun pemain berhasil dibuat. Identitas menunggu pemeriksaan.");
        await navigate({ to: "/app" });
      } else {
        toast.success("Periksa email untuk mengonfirmasi akun sebelum masuk.");
        await navigate({ to: "/masuk" });
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Pendaftaran belum berhasil. Coba kembali."); }
    finally { setBusy(false); }
  };
  return <AuthLayout title="Daftar Pemain" subtitle="Satu akun, satu Football ID pribadi.">
    <ol className="mb-6 flex gap-4 text-sm"><li className={step === 0 ? "font-semibold text-primary" : "text-muted-foreground"}>1. Akun</li><li className={step === 1 ? "font-semibold text-primary" : "text-muted-foreground"}>2. Identitas pemain</li></ol>
    <form onSubmit={submit} className="space-y-4">
      {step === 0 ? <>{field("fullName", "Nama lengkap sesuai dokumen")}{field("email", "Email", "email")}{field("password", "Kata sandi", "password")}{field("phone", "Nomor telepon", "tel")}</> : <>
        {field("nik", "NIK (16 digit)")}{field("nisn", "NISN (opsional)", "text", false)}
        <div className="grid gap-4 sm:grid-cols-2">{field("birthDate", "Tanggal lahir", "date")}{field("birthPlace", "Tempat lahir")}</div>
        <label className="block text-sm font-medium">Jenis kelamin<select className={inputCls + " mt-1.5"} value={values.gender} onChange={(event) => setValues((current) => ({ ...current, gender: event.target.value }))}><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></label>
        <p className="text-xs text-muted-foreground">Identitas menunggu pemeriksaan dokumen. Klaim identitas lama dan akses staf harus melalui pengelola.</p>
      </>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-3">{step === 1 && <Button type="button" variant="outline" disabled={busy} onClick={() => setStep(0)}>Kembali</Button>}<Button type="submit" className="min-h-11 flex-1" disabled={busy}>{busy ? "Mendaftarkan…" : step === 0 ? "Lanjut" : "Daftar Akun Pemain"}</Button></div>
    </form><p className="mt-6 text-center text-sm text-muted-foreground">Sudah punya akun? <Link to="/masuk" className="font-semibold text-primary">Masuk</Link></p>
  </AuthLayout>;
}
