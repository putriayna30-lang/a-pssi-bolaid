import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AuthLayout, inputCls } from "@/components/boladid/auth-layout";

export const Route = createFileRoute("/masuk")({
  head: () => ({ meta: [{ title: "Masuk — A-PSSI BoladID" }, { name: "description", content: "Masuk ke akun A-PSSI BoladID Anda." }, { property: "og:title", content: "Masuk — A-PSSI BoladID" }, { property: "og:description", content: "Masuk ke akun A-PSSI BoladID Anda." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});

function Page() {
  const navigate = useNavigate();
  return (
    <AuthLayout title="Masuk" subtitle="Gunakan nomor ponsel atau email terdaftar.">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void navigate({ to: "/app" }); }}>
        <label className="block text-sm font-medium">Email atau nomor ponsel<input className={inputCls + " mt-1.5"} placeholder="nama@email.com" /></label>
        <label className="block text-sm font-medium">Kata sandi<input type="password" className={inputCls + " mt-1.5"} placeholder="••••••••" /></label>
        <button className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground">Masuk</button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">Belum punya akun? <Link to="/daftar" className="font-semibold text-accent">Daftar</Link></p>
      <p className="mt-2 text-center text-xs text-muted-foreground">Prototipe: tombol Masuk membuka workspace demo.</p>
    </AuthLayout>
  );
}
