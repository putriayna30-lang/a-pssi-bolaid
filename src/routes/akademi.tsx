import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { BadgeCheck, MapPin, CalendarClock, Search, SearchX } from "lucide-react";
import { toast } from "sonner";
import { PublicShell } from "@/components/boladid/public-shell";
import { EmptyState } from "@/components/boladid/ui-bits";
import { academies } from "@/lib/boladid-data";
import { fetchPublicAcademies } from "@/lib/data-adapter";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/akademi")({
  head: () => ({ meta: [{ title: "Akademi & Klub - A-PSSI BoladID" }, { name: "description", content: "Direktori akademi, SSB, dan klub sepakbola usia muda yang terdaftar." }, { property: "og:title", content: "Akademi & Klub - A-PSSI BoladID" }, { property: "og:description", content: "Direktori akademi, SSB, dan klub sepakbola usia muda yang terdaftar." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});

function Page() {
  const [academyList, setAcademyList] = useState(academies);
  const [searchQuery, setSearchQuery] = useState("");
  useEffect(() => { fetchPublicAcademies().then(setAcademyList); }, []);

  const filteredAcademies = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return academyList;
    return academyList.filter((academy) =>
      academy.name.toLowerCase().includes(query)
      || academy.city.toLowerCase().includes(query)
    );
  }, [academyList, searchQuery]);
  const [trialOpen, setTrialOpen] = useState(false);
  const [selectedAcademy, setSelectedAcademy] = useState("");
  const [childName, setChildName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [position, setPosition] = useState("Belum menentukan");

  const openTrial = (academyName: string) => {
    setSelectedAcademy(academyName);
    setTrialOpen(true);
  };

  const submitTrial = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!childName.trim() || !birthDate || !guardianPhone.trim()) {
      toast.error("Lengkapi seluruh kolom pendaftaran trial.");
      return;
    }
    toast.success(`Pendaftaran trial gratis untuk ${childName} dikirim kepada ${selectedAcademy}.`, { description: "Petugas akademi akan menghubungi nomor wali untuk jadwal latihan." });
    setTrialOpen(false);
    setChildName("");
    setBirthDate("");
    setGuardianPhone("");
    setPosition("Belum menentukan");
  };

  return <PublicShell><div className="mx-auto max-w-6xl px-4 py-12">
    <h1 className="font-display text-4xl font-black text-foreground">Akademi & Klub</h1>
    <p className="mt-2 text-muted-foreground">Profil publik hanya menampilkan informasi yang telah disetujui organisasi.</p>
    <div className="mt-6 flex justify-end">
      <div className="relative w-full sm:w-72">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Cari nama SSB atau kota..."
          className="pl-9 text-xs"
        />
      </div>
    </div>
    {filteredAcademies.length === 0 ? (
      <div className="mt-6">
        <EmptyState
          icon={SearchX}
          title="Akademi Tidak Ditemukan"
          description={`Tidak ada akademi atau SSB yang cocok dengan kata kunci "${searchQuery}".`}
          action={<Button variant="outline" size="sm" onClick={() => setSearchQuery("")}>Bersihkan Pencarian</Button>}
        />
      </div>
    ) : (
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {filteredAcademies.map((academy) => <div key={academy.name} className="rounded-xl border bg-card p-6"><div className="flex items-start justify-between gap-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-primary font-display font-black text-gold">{academy.name.split(" ").map((word) => word[0]).join("").slice(0, 2)}</div>{academy.verified && <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success"><BadgeCheck className="h-3.5 w-3.5" />Terverifikasi</span>}</div><div className="mt-4 font-display text-lg font-bold">{academy.name}</div><div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{academy.city} · {academy.groups} · {academy.players} pemain</div><Button variant="outline" className="mt-5 w-full gap-2" onClick={() => openTrial(academy.name)}><CalendarClock className="h-4 w-4" />Daftar Trial Gratis</Button></div>)}
      </div>
    )}

    <Dialog open={trialOpen} onOpenChange={setTrialOpen}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Pendaftaran Trial Gratis</DialogTitle><DialogDescription>Permohonan latihan percobaan bagi pemain muda di {selectedAcademy}.</DialogDescription></DialogHeader><form onSubmit={submitTrial} className="space-y-4"><div className="space-y-1.5"><Label htmlFor="trial-child">Nama Anak</Label><Input id="trial-child" value={childName} onChange={(event) => setChildName(event.target.value)} placeholder="Nama lengkap sesuai akta" /></div><div className="space-y-1.5"><Label htmlFor="trial-birth">Tanggal Lahir / Kelompok Usia</Label><Input id="trial-birth" type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} /></div><div className="space-y-1.5"><Label htmlFor="trial-phone">Nomor Kontak Wali</Label><Input id="trial-phone" inputMode="tel" value={guardianPhone} onChange={(event) => setGuardianPhone(event.target.value)} placeholder="Contoh: 0812xxxxxxx" /></div><div className="space-y-1.5"><Label>Pilihan Posisi Bermain</Label><Select value={position} onValueChange={setPosition}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Belum menentukan">Belum menentukan</SelectItem><SelectItem value="Penjaga Gawang">Penjaga Gawang</SelectItem><SelectItem value="Bek">Bek</SelectItem><SelectItem value="Gelandang">Gelandang</SelectItem><SelectItem value="Penyerang">Penyerang</SelectItem></SelectContent></Select></div><DialogFooter><Button type="button" variant="outline" onClick={() => setTrialOpen(false)}>Batal</Button><Button type="submit">Kirim Pendaftaran</Button></DialogFooter></form></DialogContent></Dialog>
  </div></PublicShell>;
}
