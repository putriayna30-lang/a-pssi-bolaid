import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Check, GraduationCap, Heart, ShieldCheck, Building2, User } from "lucide-react";
import { AuthLayout, inputCls } from "@/components/boladid/auth-layout";
import { useRole } from "@/components/boladid/role-context";
import type { RoleKey } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/daftar")({
  head: () => ({ meta: [{ title: "Daftar — A-PSSI BoladID" }, { name: "description", content: "Buat akun dan Football ID A-PSSI BoladID." }, { property: "og:title", content: "Daftar — A-PSSI BoladID" }, { property: "og:description", content: "Buat akun dan Football ID A-PSSI BoladID." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});

const steps = ["Akun", "Verifikasi", "Football ID", "Peran", "Selesai"];
const roleOptions: { key: RoleKey; label: string; desc: string; icon: typeof User }[] = [
  { key: "player", label: "Pemain", desc: "Usia 13+ atau dibantu wali", icon: User },
  { key: "parent", label: "Orang Tua / Wali", desc: "Kelola akun & persetujuan anak", icon: Heart },
  { key: "coach", label: "Pelatih", desc: "Ajukan keanggotaan APSSI", icon: GraduationCap },
  { key: "academy", label: "Akademi / SSB", desc: "Daftarkan organisasi", icon: Building2 },
];

function Page() {
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState<RoleKey>("player");
  const { setRole } = useRole();
  const navigate = useNavigate();
  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));

  return (
    <AuthLayout title="Buat Football ID" subtitle="Satu identitas untuk seluruh perjalanan sepakbola Anda.">
      <ol className="mb-8 grid grid-cols-5 gap-1.5">
        {steps.map((s, i) => (
          <li key={s} className="text-center">
            <div className={cn("h-1.5 rounded-full", i <= step ? "bg-accent" : "bg-muted")} />
            <span className={cn("mt-1.5 block text-[11px] font-medium", i === step ? "text-foreground" : "text-muted-foreground")}>{s}</span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); next(); }}>
          <label className="block text-sm font-medium">Nama lengkap sesuai dokumen<input required className={inputCls + " mt-1.5"} placeholder="Rizky Pratama" /></label>
          <label className="block text-sm font-medium">Nomor ponsel<input required className={inputCls + " mt-1.5"} placeholder="0812 3456 7890" /></label>
          <label className="block text-sm font-medium">Kata sandi<input required type="password" className={inputCls + " mt-1.5"} /></label>
          <button className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Lanjut</button>
        </form>
      )}
      {step === 1 && (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); next(); }}>
          <p className="text-sm text-muted-foreground">Kami mengirim kode 6 digit ke ponsel Anda.</p>
          <input aria-label="Kode verifikasi" inputMode="numeric" maxLength={6} className={inputCls + " text-center font-mono text-2xl tracking-[0.6em]"} placeholder="000000" />
          <button className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Verifikasi</button>
        </form>
      )}
      {step === 2 && (
        <div className="space-y-4">
          <div className="rounded-xl border bg-secondary p-4 text-sm">
            <div className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-success" /> Pemeriksaan identitas ganda selesai</div>
            <p className="mt-1 text-muted-foreground">Tidak ditemukan Football ID lain atas nama dan tanggal lahir ini.</p>
          </div>
          <label className="block text-sm font-medium">Tanggal lahir<input type="date" className={inputCls + " mt-1.5"} /></label>
          <label className="block text-sm font-medium">Kota domisili<input className={inputCls + " mt-1.5"} placeholder="Bandung" /></label>
          <button onClick={next} className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Buat Football ID</button>
        </div>
      )}
      {step === 3 && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Pilih peran awal. Anda dapat menambah peran lain kapan saja.</p>
          {roleOptions.map((r) => (
            <button key={r.key} onClick={() => setPick(r.key)} className={cn("flex w-full items-center gap-4 rounded-xl border bg-card p-4 text-left", pick === r.key && "border-primary ring-3 ring-primary/15")}>
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary text-gold"><r.icon className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1"><div className="font-semibold">{r.label}</div><div className="text-xs text-muted-foreground">{r.desc}</div></div>
              {pick === r.key && <Check className="h-5 w-5 text-primary" />}
            </button>
          ))}
          <button onClick={next} className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Ajukan peran</button>
        </div>
      )}
      {step === 4 && (
        <div className="text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15 text-success"><Check className="h-8 w-8" /></div>
          <h2 className="mt-4 font-display text-2xl font-black">Football ID Anda siap</h2>
          <p className="mt-1 font-mono text-sm text-muted-foreground">BID-3273-0815-2011</p>
          <p className="mt-3 text-sm text-muted-foreground">Peran yang membutuhkan bukti akan berstatus <b>Menunggu Review</b> hingga disetujui.</p>
          <button onClick={() => { setRole(pick); void navigate({ to: "/app" }); }} className="mt-6 w-full rounded-lg bg-accent py-3 font-semibold text-accent-foreground">Masuk ke workspace</button>
        </div>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">Sudah punya akun? <Link to="/masuk" className="font-semibold text-accent">Masuk</Link></p>
    </AuthLayout>
  );
}
