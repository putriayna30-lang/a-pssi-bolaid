import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { AuthLayout, inputCls } from "@/components/boladid/auth-layout";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/masuk")({
  head: () => ({
    meta: [
      { title: "Masuk — A-PSSI BoladID" },
      { name: "description", content: "Masuk ke akun A-PSSI BoladID Anda." },
      { property: "og:title", content: "Masuk — A-PSSI BoladID" },
      { property: "og:description", content: "Masuk ke akun A-PSSI BoladID Anda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingForgot, setIsLoadingForgot] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<"request" | "otp" | "reset">("request");
  const [forgotContact, setForgotContact] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const resetForgotFlow = () => {
    setIsForgotOpen(false);
    setForgotStep("request");
    setForgotContact("");
    setForgotOtp("");
    setNewPassword("");
    setConfirmPassword("");
  };

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsForgotOpen(true);
        setForgotStep("reset");
      }
    });

    if (new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery") {
      setIsForgotOpen(true);
      setForgotStep("reset");
    }

    return () => data.subscription.unsubscribe();
  }, []);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!identifier.trim() || !password) {
      toast.error("Harap isi email atau nomor ponsel dan kata sandi.");
      return;
    }

    setIsLoading(true);

    try {
      const credentials = identifier.includes("@")
        ? { email: identifier.trim(), password }
        : { phone: identifier.trim(), password };
      const { data, error } = await supabase.auth.signInWithPassword(credentials);

      if (error) {
        toast.error("Gagal Masuk", {
          description: error.message || "Email atau kata sandi tidak sesuai.",
        });
        return;
      }

      if (!data.session) {
        toast.error("Gagal Masuk", {
          description: "Sesi masuk tidak dapat dikonfirmasi. Silakan coba lagi.",
        });
        return;
      }

      toast.success("Berhasil masuk akun Supabase", {
        description: `Selamat datang kembali, ${data.user.email ?? identifier.trim()}!`,
      });
      void navigate({ to: "/app" });
    } catch (error) {
      toast.error("Gagal Masuk", {
        description:
          error instanceof Error ? error.message : "Tidak dapat terhubung ke layanan masuk.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetComplete = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsLoadingForgot(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        toast.error("Gagal Memperbarui Kata Sandi", { description: error.message });
        return;
      }

      toast.success("Kata sandi berhasil diperbarui. Silakan masuk.");
      resetForgotFlow();
    } catch (error) {
      toast.error("Gagal Memperbarui Kata Sandi", {
        description: error instanceof Error ? error.message : "Terjadi kesalahan jaringan.",
      });
    } finally {
      setIsLoadingForgot(false);
    }
  };

  const handleForgotRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!forgotContact.trim() || !forgotContact.includes("@")) {
      toast.error("Harap masukkan alamat email yang valid.");
      return;
    }

    setIsLoadingForgot(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(forgotContact.trim(), {
        redirectTo: `${window.location.origin}/masuk`,
      });

      if (error) {
        toast.error("Gagal Mengirim Tautan", {
          description: error.message || "Email tidak ditemukan atau terjadi kendala sistem.",
        });
        return;
      }

      toast.success("Tautan Pemulihan Terkirim!", {
        description: `Instruksi pembaruan kata sandi telah dikirim ke ${forgotContact.trim()}. Periksa kotak masuk atau spam Anda.`,
      });
      resetForgotFlow();
    } catch {
      toast.error("Terjadi kendala saat mengirim email pemulihan.");
    } finally {
      setIsLoadingForgot(false);
    }
  };

  return (
    <AuthLayout title="Masuk" subtitle="Gunakan nomor ponsel atau email terdaftar.">
      <form className="space-y-4" onSubmit={handleLogin}>
        <label className="block text-sm font-medium">
          Email atau nomor ponsel
          <input
            required
            autoComplete="username"
            className={inputCls + " mt-1.5"}
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="nama@email.com atau 08123456789"
          />
        </label>
        <div>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="login-password" className="block text-sm font-medium">
              Kata sandi
            </label>
            <button
              type="button"
              onClick={() => {
                setForgotStep("request");
                setIsForgotOpen(true);
              }}
              className="text-xs font-semibold text-accent hover:underline"
            >
              Lupa kata sandi?
            </button>
          </div>
          <div className="relative mt-1.5">
            <input
              id="login-password"
              required
              autoComplete="current-password"
              type={showPassword ? "text" : "password"}
              className={inputCls + " pr-11"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Masukkan kata sandi"
            />
            <button
              type="button"
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            className="size-4 rounded border-input accent-primary focus:ring-primary"
          />
          Ingat saya di perangkat ini
        </label>
        <button
          disabled={isLoading}
          className="w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "Memproses..." : "Masuk ke Ruang Kerja"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link to="/daftar" className="font-semibold text-accent hover:underline">
          Daftar Football ID
        </Link>
      </p>

      <Dialog
        open={isForgotOpen}
        onOpenChange={(open) => {
          if (!open) resetForgotFlow();
          else setIsForgotOpen(true);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-accent" />
              Pemulihan Akun &amp; Reset Kata Sandi
            </DialogTitle>
            <DialogDescription>
              {forgotStep === "request" &&
                "Masukkan email terdaftar untuk menerima tautan pemulihan kata sandi."}
              {forgotStep === "otp" &&
                `Masukkan kode OTP 6 digit yang dikirimkan ke ${forgotContact}.`}
              {forgotStep === "reset" &&
                "Buat kata sandi baru minimal 8 karakter untuk mengamankan akun."}
            </DialogDescription>
          </DialogHeader>
          {forgotStep === "request" && (
            <form onSubmit={handleForgotRequest} className="space-y-3">
              <label htmlFor="reset-contact" className="block text-sm font-medium">
                Email terdaftar
              </label>
              <input
                id="reset-contact"
                type="email"
                required
                autoComplete="email"
                autoFocus
                className={inputCls}
                value={forgotContact}
                onChange={(event) => setForgotContact(event.target.value)}
                placeholder="email@domain.com"
              />
              <DialogFooter>
                <button
                  type="submit"
                  disabled={isLoadingForgot}
                  className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoadingForgot ? "Mengirim tautan..." : "Kirim Tautan Pemulihan"}
                </button>
              </DialogFooter>
            </form>
          )}
          {forgotStep === "otp" && (
            <div className="space-y-3">
              <label htmlFor="reset-otp" className="block text-sm font-medium">
                Kode OTP 6 digit
              </label>
              <input
                id="reset-otp"
                autoFocus
                inputMode="numeric"
                maxLength={6}
                value={forgotOtp}
                onChange={(event) =>
                  setForgotOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className={inputCls + " text-center font-mono text-2xl tracking-[0.5em]"}
                placeholder="000000"
              />
              <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                <span>Tidak menerima kode?</span>
                <button
                  type="button"
                  onClick={() => toast.success("Kode OTP baru telah dikirimkan ulang.")}
                  className="font-semibold text-accent hover:underline"
                >
                  Kirim Ulang OTP
                </button>
              </div>
              <DialogFooter>
                <button
                  type="button"
                  disabled={forgotOtp.length !== 6}
                  onClick={() => setForgotStep("reset")}
                  className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Verifikasi OTP
                </button>
              </DialogFooter>
            </div>
          )}
          {forgotStep === "reset" && (
            <form onSubmit={handleResetComplete} className="space-y-3">
              <label className="block text-sm font-medium">
                Kata Sandi Baru
                <input
                  required
                  minLength={8}
                  autoComplete="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className={inputCls + " mt-1.5"}
                  placeholder="Minimal 8 karakter"
                />
              </label>
              <label className="block text-sm font-medium">
                Konfirmasi Sandi Baru
                <input
                  required
                  minLength={8}
                  autoComplete="new-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className={inputCls + " mt-1.5"}
                  placeholder="Ulangi kata sandi baru"
                />
              </label>
              <DialogFooter>
                <button
                  type="submit"
                  disabled={isLoadingForgot}
                  className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground"
                >
                  {isLoadingForgot ? "Menyimpan..." : "Simpan Kata Sandi"}
                </button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AuthLayout>
  );
}
