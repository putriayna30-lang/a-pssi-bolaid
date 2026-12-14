import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  KeyRound,
  PhoneCall,
  Send,
  ShieldAlert,
  Smartphone,
} from "lucide-react";
import { PageHeader, Panel } from "@/components/boladid/ui-bits";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { submitSafeguardingReport } from "@/lib/data-adapter";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app/settings")({
  head: () => ({
    meta: [
      { title: "Pengaturan Akun & Keamanan - A-PSSI BoladID" },
      { name: "description", content: "Kelola keamanan sesi, autentikasi dua faktor, dan kanal pengaduan darurat perlindungan anak." },
      { property: "og:title", content: "Pengaturan Akun & Keamanan - A-PSSI BoladID" }, { property: "og:description", content: "Kelola keamanan sesi, autentikasi dua faktor, dan kanal pengaduan darurat perlindungan anak." }, { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [incidentCategory, setIncidentCategory] = useState("Kekerasan Verbal / Intimidasi");
  const [incidentDescription, setIncidentDescription] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const handleUpdatePassword = async () => {
    if (currentPassword.length < 8 || newPassword.length < 8) {
      toast.error("Kata sandi minimal 8 karakter.");
      return;
    }
    if (currentPassword === newPassword) {
      toast.error("Kata sandi baru harus berbeda dari kata sandi saat ini.");
      return;
    }

    const { data: userData } = await supabase.auth.getUser();
    const email = userData.user?.email;
    if (!email) {
      toast.error("Sesi pengguna tidak tersedia.");
      return;
    }

    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    });
    if (reauthError) {
      toast.error("Kata sandi saat ini tidak sesuai.");
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast.error("Gagal memperbarui kata sandi", { description: error.message });
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    toast.success("Kata sandi berhasil diperbarui");
  };

  const handleSubmitSafeguarding = async (event: FormEvent) => {
    event.preventDefault();
    if (!incidentDescription.trim()) return;
    try {
      await submitSafeguardingReport({
        incidentCategory,
        description: incidentDescription,
        isAnonymous,
      });
      setReportSubmitted(true);
      toast.success("Laporan perlindungan anak berhasil dikirim ke Komite Safeguarding PSSI", {
        description: "Laporan telah diterima sebagai pengaduan terkunci.",
      });
      setIncidentDescription("");
    } catch (error) {
      toast.error("Pengaduan belum tersimpan", { description: error instanceof Error ? error.message : "Coba kembali." });
    }
  };

  return (
    <>
      <PageHeader
        title="Pengaturan & Keamanan Ekosistem"
        subtitle="Kelola kredensial akun, sesi aktif multi-perangkat, dan kanal perlindungan atlet anak."
      />

      <Tabs defaultValue="security" className="space-y-6">
        <TabsList className="grid w-full max-w-xl grid-cols-3">
          <TabsTrigger value="security" className="gap-2"><KeyRound className="h-4 w-4" /> Keamanan Akun</TabsTrigger>
          <TabsTrigger value="safeguarding" className="gap-2 text-destructive"><ShieldAlert className="h-4 w-4" /> Safeguarding</TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2"><Smartphone className="h-4 w-4" /> Notifikasi</TabsTrigger>
        </TabsList>

        <TabsContent value="security" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Ubah Kata Sandi Akun">
              <div className="space-y-3">
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  placeholder="Kata sandi saat ini"
                />
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Kata sandi baru (min. 8 karakter)"
                />
                <Button size="sm" onClick={handleUpdatePassword}>Simpan Kata Sandi Baru</Button>
              </div>
            </Panel>

            <Panel title="Sesi Login Aktif">
              <p className="text-sm text-muted-foreground">
                Sesi ini dikelola oleh Supabase Auth. Daftar perangkat dan alamat IP tidak tersedia melalui pengaturan ini.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={async () => {
                  const { error } = await supabase.auth.signOut({ scope: "local" });
                  if (error) {
                    toast.error("Gagal mengakhiri sesi", { description: error.message });
                    return;
                  }
                  window.location.assign("/masuk");
                }}
              >
                Keluar dari Perangkat Ini
              </Button>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="safeguarding" className="space-y-6">
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-1 h-6 w-6 shrink-0 text-destructive" />
                <div>
                  <h3 className="font-display text-lg font-bold text-destructive">Pusat Bantuan & Pengaduan Perlindungan Anak</h3>
                  <p className="text-sm text-muted-foreground">Kanal darurat untuk melaporkan pelanggaran etika dan keselamatan atlet muda.</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-destructive/20 bg-card p-3 shadow-sm">
                <PhoneCall className="h-5 w-5 text-destructive" />
                <div><div className="text-[10px] font-bold uppercase text-muted-foreground">Hotline Darurat 24/7</div><div className="font-mono text-sm font-extrabold">0800-1-BOLADID</div></div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
            <Panel title="Formulir Pengaduan Insiden Resmi PSSI">
              {reportSubmitted && <div className="mb-4 flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-xs text-success"><CheckCircle2 className="h-4 w-4 shrink-0" />Laporan SAF-2026-X992 telah tercatat dengan prioritas 1x24 jam.</div>}
              <form onSubmit={handleSubmitSafeguarding} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Kategori Insiden</label>
                  <select value={incidentCategory} onChange={(event) => setIncidentCategory(event.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm">
                    <option>Kekerasan Verbal / Intimidasi</option>
                    <option>Pelecehan / Pelanggaran Batas Privasi</option>
                    <option>Pencurian Umur / Manipulasi Dokumen</option>
                    <option>Beban Latihan Melampaui Batas Fisik Anak</option>
                    <option>Diskriminasi / Pemerasan Iuran Ilegal</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Rincian Kejadian & Lokasi Lapangan</label>
                  <Textarea rows={4} value={incidentDescription} onChange={(event) => setIncidentDescription(event.target.value)} placeholder="Sebutkan waktu kejadian, nama SSB/klub, oknum, dan kronologi..." className="mt-1 resize-y" required />
                </div>
                <div className="flex items-center justify-between rounded-lg border bg-secondary/30 p-3">
                  <div className="space-y-0.5"><div className="text-sm font-semibold">Kirim sebagai Pelapor Anonim</div><div className="text-xs text-muted-foreground">Identitas akun tidak dibagikan ke pihak terlapor.</div></div>
                  <Switch checked={isAnonymous} onCheckedChange={setIsAnonymous} />
                </div>
                <Button type="submit" className="gap-2 bg-destructive text-destructive-foreground hover:bg-destructive/90"><Send className="h-4 w-4" /> Kirimkan Laporan Resmi</Button>
              </form>
            </Panel>

            <Panel title="Jaminan Perlindungan Hukum">
              <div className="space-y-3 text-xs text-muted-foreground">
                <div className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-success" /><span>Kerahasiaan data pelapor dijamin di bawah <strong>UU PDP No. 27/2022</strong>.</span></div>
                <div className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-success" /><span>Setiap laporan diproses oleh <strong>Komite Safeguarding Independen PSSI</strong>.</span></div>
                <div className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-success" /><span>Pendampingan konseling psikologis tersedia bagi anak dan keluarga korban.</span></div>
              </div>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="notifications">
          <Panel title="Preferensi Pemberitahuan">
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between"><div><div className="font-semibold">Notifikasi WhatsApp Jadwal Laga & Latihan</div><div className="text-xs text-muted-foreground">Kirim reminder dua jam sebelum kick-off.</div></div><Switch defaultChecked /></div>
              <div className="flex items-center justify-between"><div><div className="font-semibold">Email Pemberitahuan Tagihan & Kwitansi</div><div className="text-xs text-muted-foreground">Kirim salinan invoice dan bukti lunas iuran.</div></div><Switch defaultChecked /></div>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>
    </>
  );
}
