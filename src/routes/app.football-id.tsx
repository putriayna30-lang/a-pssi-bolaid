import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BadgeCheck, CreditCard, Download, FileText, Lock, Printer, QrCode, Sparkles } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader, Panel, StatusBadge } from "@/components/boladid/ui-bits";
import { logos } from "@/components/boladid/brand";
import { useRole } from "@/components/boladid/role-context";
import { ktaRecords, person } from "@/lib/boladid-data";
import { fetchPlayerProfile } from "@/lib/data-adapter";

export const Route = createFileRoute("/app/football-id")({
  head: () => ({ meta: [{ title: "Football ID & KTA Digital - A-PSSI BoladID" }, { name: "description", content: "Identitas resmi, kartu digital CR80, verifikasi, dan privasi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const { role } = useRole();
  const coach = role === "coach" || role === "apssi";
  const [profile, setProfile] = useState(person);
  useEffect(() => { fetchPlayerProfile(person.footballId).then(setProfile); }, []);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const cardId = coach ? "KTA-APSSI-32-004812" : profile.footballId;
  const holderName = coach ? "Dimas Saputra" : profile.name;
  const holderSub = coach ? "Lisensi C AFC · DPD Jawa Barat" : `${profile.position} · ${profile.city}`;

  const handleDownloadCard = () => {
    const data = `A-PSSI DIGITAL CARD\nID: ${cardId}\nNama: ${holderName}\nStatus: Terverifikasi PSSI\nStandar: ISO/IEC 7810 CR80`;
    const url = URL.createObjectURL(new Blob([data], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${cardId}_Kartu_Resmi.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Berkas kartu berhasil diunduh", { description: "Berkas digital kartu fisik siap cetak." });
  };

  return <>
    <PageHeader title={coach ? "KTA Digital & Lisensi" : "Football ID Saya"} subtitle="Identitas utama lintas seluruh peran dan kompetisi." actions={<Button onClick={() => setPrintModalOpen(true)} className="min-h-11 gap-2"><Printer className="h-4 w-4" />Cetak Kartu Fisik (CR80)</Button>} />
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]"><div className="relative overflow-hidden rounded-2xl bg-idcard p-6 text-primary-foreground shadow-elegant"><div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-gold/10 blur-2xl" /><div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[0.25em] text-gold">{coach ? "KTA Resmi APSSI" : "PSSI Football ID"}</span><img src={coach ? logos.apssi : logos.pssi} alt="Logo organisasi" className="h-10 w-10 rounded-full bg-card object-contain p-0.5" /></div><div className="mt-6 font-display text-2xl font-extrabold">{holderName}</div><div className="text-sm text-primary-foreground/70">{holderSub}</div><div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3"><div><div className="font-mono text-sm tracking-wider">{cardId}</div><span className="mt-2 inline-flex items-center gap-1 rounded-full bg-success/25 px-2.5 py-1 text-xs font-semibold"><BadgeCheck className="h-3.5 w-3.5" />Terverifikasi PSSI</span></div><div className="rounded-lg bg-card p-1.5 text-primary"><QrCode className="h-16 w-16" /></div></div></div>
      <div className="space-y-6"><Panel title="Data Identitas Resmi"><dl className="grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Tanggal lahir</dt><dd className="font-semibold">{profile.dob}</dd></div><div><dt className="text-muted-foreground">Kaki dominan</dt><dd className="font-semibold">{profile.foot}</dd></div><div><dt className="text-muted-foreground">Afiliasi terdaftar</dt><dd className="font-semibold">{profile.org}</dd></div><div><dt className="text-muted-foreground">Masa berlaku</dt><dd className="font-semibold">{coach ? ktaRecords["KTA-APSSI-32-004812"]?.validUntil ?? "—" : "Seumur hidup (Aktif)"}</dd></div></dl></Panel><Panel title="Status Verifikasi Dokumen"><ul className="divide-y text-sm">{[["Akta kelahiran (Dukcapil)", "verified"], ["Kartu Keluarga (Dukcapil)", "verified"], ["Pas foto resmi latar merah", "verified"], ["Surat izin wali (UU PDP)", "verified"]].map(([label, status]) => <li key={label} className="flex items-center justify-between py-2.5"><span className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground" />{label}</span><StatusBadge status={status as "verified"} /></li>)}</ul></Panel><Panel title="Privasi & Persetujuan Publik" action={<Lock className="h-4 w-4 text-muted-foreground" />}>{[["Tampilkan profil ringkas di portal publik", true], ["Izinkan scout terverifikasi meninjau performa", true], ["Publikasi foto laga di galeri turnamen", false]].map(([label, checked]) => <label key={label as string} className="flex items-center justify-between gap-4 py-2 text-sm"><span>{label}</span><Switch defaultChecked={checked as boolean} /></label>)}<p className="mt-2 text-xs text-muted-foreground">Data pribadi sensitif dilindungi Privacy Shield A-PSSI.</p></Panel></div></div>

    <Dialog open={printModalOpen} onOpenChange={setPrintModalOpen}><DialogContent className="max-w-2xl"><DialogHeader><div className="flex items-center gap-2"><CreditCard className="h-5 w-5 text-primary" /><DialogTitle>Cetak Kartu Fisik Digital (Standar CR80)</DialogTitle></div><DialogDescription>Kartu berdimensi 85.60 × 53.98 mm untuk akreditasi turnamen.</DialogDescription></DialogHeader><div className="my-2 flex justify-center gap-2"><Button variant={!isFlipped ? "default" : "outline"} size="sm" onClick={() => setIsFlipped(false)}>Tampak Depan</Button><Button variant={isFlipped ? "default" : "outline"} size="sm" onClick={() => setIsFlipped(true)}>Tampak Belakang</Button></div><div className="flex justify-center rounded-xl bg-secondary/30 p-4">{!isFlipped ? <div className="relative flex h-[215px] w-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-white/20 bg-idcard p-5 text-primary-foreground shadow-2xl sm:h-[265px] sm:w-[420px]"><div className="flex items-start justify-between"><div className="flex items-center gap-2"><img src={coach ? logos.apssi : logos.pssi} alt="Logo" className="h-8 w-8 rounded-full bg-card object-contain p-0.5 sm:h-10 sm:w-10" /><div><span className="block text-[8px] font-bold uppercase text-gold sm:text-[10px]">{coach ? "Asosiasi Pelatih Sepakbola Indonesia" : "Persatuan Sepakbola Seluruh Indonesia"}</span><span className="block text-[7px] text-white/70 sm:text-[9px]">A-PSSI Official Smart Accreditation</span></div></div><Sparkles className="h-5 w-5 text-gold" /></div><div className="my-auto flex items-center gap-4"><div className="flex h-20 w-16 items-center justify-center rounded-lg border border-white/30 bg-card/20 text-center font-mono text-[10px] text-white/80 sm:h-24 sm:w-20">PAS FOTO RESMI</div><div><div className="font-display text-lg font-black sm:text-xl">{holderName}</div><div className="text-[11px] font-semibold text-gold sm:text-xs">{holderSub}</div><div className="mt-1 text-[10px] text-white/70 sm:text-xs">KU: U-15 · Posisi: Penyerang</div></div></div><div className="flex items-end justify-between border-t border-white/10 pt-2"><div><div className="font-mono text-xs font-bold tracking-wider sm:text-sm">{cardId}</div><div className="text-[8px] text-white/60 sm:text-[9px]">BERLAKU: AKTIF NASIONAL</div></div><div className="rounded bg-card p-1 text-primary"><QrCode className="h-10 w-10 sm:h-12 sm:w-12" /></div></div></div> : <div className="flex h-[215px] w-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl sm:h-[265px] sm:w-[420px]"><div className="-mx-5 -mt-5 flex h-8 items-center bg-black/80 px-4"><span className="font-mono text-[8px] text-slate-400">MAGNETIC / BARCODE STRIP RFID READY</span></div><div className="my-2 space-y-1 text-[8px] text-slate-300 sm:text-[9px]"><p>1. Bukti keabsahan registrasi resmi ekosistem A-PSSI BoladID.</p><p>2. Wajib ditunjukkan pada screening matchday sebelum kickoff.</p><p>3. Penyalahgunaan dikenai sanksi Komisi Disiplin PSSI.</p><p>4. Hotline Child Safeguarding: 0800-1-BOLADID.</p></div><div className="flex items-end justify-between border-t border-slate-800 pt-2"><span className="font-mono text-[8px] text-slate-400">BARCODE SCANNER COMPLIANT</span><div className="text-right"><div className="text-[9px] font-bold text-gold">ASPROV PSSI JAWA BARAT</div><div className="font-mono text-[8px] text-slate-400">DIGITALLY CERTIFIED</div></div></div></div>}</div><DialogFooter className="sm:justify-between"><span className="self-center text-xs text-muted-foreground">Resolusi cetak 300 DPI siap laminasi</span><div className="flex gap-2"><Button variant="outline" onClick={handleDownloadCard} className="gap-2"><Download className="h-4 w-4" />Unduh Kartu Digital</Button><Button onClick={() => window.print()} className="gap-2"><Printer className="h-4 w-4" />Cetak Sekarang</Button></div></DialogFooter></DialogContent></Dialog>
  </>;
}
