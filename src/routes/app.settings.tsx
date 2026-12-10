import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  KeyRound,
  Laptop,
  LogOut,
  PhoneCall,
  QrCode,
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
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorModalOpen, setTwoFactorModalOpen] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [sessions, setSessions] = useState([
    { id: "s-1", device: "MacBook Pro 14 (macOS Sequoia)", ip: "182.253.14.88", location: "Bandung, Jawa Barat", current: true, time: "Aktif saat ini" },
    { id: "s-2", device: "iPhone 15 Pro (iOS 18.2)", ip: "114.122.90.14", location: "Bandung, Jawa Barat", current: false, time: "2 jam yang lalu" },
  ]);
  const [incidentCategory, setIncidentCategory] = useState("Kekerasan Verbal / Intimidasi");
  const [incidentDescription, setIncidentDescription] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const handleRevokeSession = (id: string) => {
    setSessions((current) => current.filter((session) => session.id !== id));
    toast.success("Sesi perangkat telah diakhiri secara aman");
  };

  const handleVerifyTotp = () => {
    if (totpCode.length !== 6) {
      toast.error("Kode TOTP harus terdiri dari 6 digit angka");
      return;
    }
    setTwoFactorEnabled(true);
    setTwoFactorModalOpen(false);
    setTotpCode("");
    toast.success("Autentikasi Dua Faktor (2FA) berhasil diaktifkan");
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
          <TabsTrigger value="security" className="gap-2"><KeyRound className="h-4 w-4" /> Keamanan & 2FA</TabsTrigger>
          <TabsTrigger value="safeguarding" className="gap-2 text-destructive"><ShieldAlert className="h-4 w-4" /> Safeguarding</TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2"><Smartphone className="h-4 w-4" /> Notifikasi</TabsTrigger>
        </TabsList>

        <TabsContent value="security" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Autentikasi Dua Faktor (2FA / TOTP)">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">Proteksi Sandi Tambahan</span>
                    {twoFactorEnabled ? <Badge className="bg-success/15 text-success">Aktif (Aman)</Badge> : <Badge variant="outline">Non-aktif</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">Wajibkan kode dari aplikasi otentikator saat masuk dari perangkat baru.</p>
                </div>
                <Switch checked={twoFactorEnabled} onCheckedChange={(checked) => {
                  if (checked) setTwoFactorModalOpen(true);
                  else {
                    setTwoFactorEnabled(false);
                    toast.info("Autentikasi Dua Faktor dinonaktifkan");
                  }
                }} />
              </div>
              <div className="mt-6 border-t pt-4">
                <h4 className="text-sm font-semibold">Ubah Kata Sandi Akun</h4>
                <div className="mt-3 space-y-3">
                  <Input type="password" placeholder="Kata sandi saat ini" />
                  <Input type="password" placeholder="Kata sandi baru (min. 8 karakter)" />
                  <Button size="sm" onClick={() => toast.success("Kata sandi berhasil diperbarui")}>Simpan Kata Sandi Baru</Button>
                </div>
              </div>
            </Panel>

            <Panel title="Sesi Login Aktif Perangkat">
              <ul className="divide-y">
                {sessions.map((session) => (
                  <li key={session.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      {session.device.includes("iPhone") ? <Smartphone className="h-5 w-5 text-muted-foreground" /> : <Laptop className="h-5 w-5 text-muted-foreground" />}
                      <div>
                        <div className="text-sm font-semibold">{session.device}</div>
                        <div className="text-xs text-muted-foreground">{session.ip} · {session.location} · <span className="font-medium text-foreground">{session.time}</span></div>
                      </div>
                    </div>
                    {session.current ? <Badge variant="secondary" className="text-[10px]">Sesi Ini</Badge> : (
                      <Button variant="ghost" size="sm" onClick={() => handleRevokeSession(session.id)} className="text-xs text-destructive hover:bg-destructive/10"><LogOut className="mr-1 h-3.5 w-3.5" /> Putus</Button>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t pt-3 text-[11px] text-muted-foreground">Jika melihat sesi yang tidak dikenal, segera putus sesi dan ganti kata sandi Anda.</p>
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

      <Dialog open={twoFactorModalOpen} onOpenChange={setTwoFactorModalOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Aktivasi Autentikasi Dua Faktor (TOTP)</DialogTitle><DialogDescription>Pindai kode QR lalu masukkan 6 digit token verifikasi.</DialogDescription></DialogHeader>
          <div className="my-4 flex flex-col items-center justify-center gap-3"><div className="rounded-xl border bg-card p-4 text-primary shadow-sm"><QrCode className="h-32 w-32" /></div><span className="font-mono text-xs text-muted-foreground">PSSI-BOLADID-SECURE-KEY-2026</span></div>
          <div className="space-y-2"><label className="text-xs font-semibold">Kode Verifikasi 6-Digit</label><Input type="text" maxLength={6} placeholder="000000" value={totpCode} onChange={(event) => setTotpCode(event.target.value.replace(/\D/g, ""))} className="text-center font-mono text-lg tracking-widest" /></div>
          <DialogFooter><Button variant="outline" onClick={() => setTwoFactorModalOpen(false)}>Batal</Button><Button onClick={handleVerifyTotp} disabled={totpCode.length !== 6}>Verifikasi & Aktifkan</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
