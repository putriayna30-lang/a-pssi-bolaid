import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, CheckCircle2, ClipboardCheck, Download, Flag, MapPin, Send, ShieldCheck, XCircle } from "lucide-react";
import { PageHeader, Panel, StatusBadge } from "@/components/boladid/ui-bits";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { refereeMatch, type RefereeAppointmentItem } from "@/lib/boladid-data";
import { fetchRefereeAppointmentsData, updateRefereeAppointment } from "@/lib/data-adapter";

const meta = "Digital match sheet, konfirmasi surat tugas Asprov, check-in stadion GPS, dan pencatatan insiden laga resmi.";

export const Route = createFileRoute("/app/referee")({
  head: () => ({ meta: [{ title: "Operasional Pertandingan & Penugasan Wasit | A-PSSI BoladID" }, { name: "description", content: meta }, { property: "og:title", content: "Operasional Pertandingan & Penugasan Wasit | A-PSSI BoladID" }, { property: "og:description", content: meta }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

const quickIncidents = ["Gol", "Kartu Kuning", "Kartu Merah", "Pergantian Pemain"];

function distanceMeters(latitude: number, longitude: number, targetLatitude: number, targetLongitude: number) {
  const earthRadius = 6371000;
  const latitudeDelta = (targetLatitude - latitude) * Math.PI / 180;
  const longitudeDelta = (targetLongitude - longitude) * Math.PI / 180;
  const startLatitude = latitude * Math.PI / 180;
  const targetLatRadians = targetLatitude * Math.PI / 180;
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(startLatitude) * Math.cos(targetLatRadians) * Math.sin(longitudeDelta / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(haversine));
}

function Page() {
  const [appointments, setAppointments] = useState<RefereeAppointmentItem[]>([]);
  const [photoChecks, setPhotoChecks] = useState<Record<string, boolean>>({});
  const [incidents, setIncidents] = useState<Array<{ minute: number; description: string }>>([]);
  const [closed, setClosed] = useState(false);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [signatureName, setSignatureName] = useState("");
  const [declineDialogOpen, setDeclineDialogOpen] = useState(false);
  const [decliningAptId, setDecliningAptId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const match = refereeMatch;

  useEffect(() => {
    void fetchRefereeAppointmentsData().then((res) => setAppointments(res.appointments));
  }, []);

  const handleAcceptAppointment = async (id: string) => {
    try {
      await updateRefereeAppointment(id, { status: "accepted" });
      setAppointments((current) => current.map((appointment) => appointment.id === id ? { ...appointment, status: "accepted" as const } : appointment));
      toast.success("Penugasan diterima", { description: "Kesiapan fisik dan netralitas memimpin laga telah dikonfirmasi." });
    } catch (error) {
      toast.error("Penugasan belum dapat diterima", { description: error instanceof Error ? error.message : "Coba kembali." });
    }
  };

  const handleOpenDecline = (id: string) => {
    setDecliningAptId(id);
    setDeclineReason("");
    setDeclineDialogOpen(true);
  };

  const submitDecline = async () => {
    if (!decliningAptId || !declineReason.trim()) return;
    try {
      await updateRefereeAppointment(decliningAptId, { status: "declined", declineReason: declineReason.trim() });
      setAppointments((current) => current.map((appointment) => appointment.id === decliningAptId ? { ...appointment, status: "declined" as const, declineReason: declineReason.trim() } : appointment));
      setDeclineDialogOpen(false);
      toast.error("Penugasan ditolak", { description: "Penolakan dan alasan diteruskan kepada Komite Wasit Asprov." });
    } catch (error) {
      toast.error("Penolakan belum tersimpan", { description: error instanceof Error ? error.message : "Coba kembali." });
    }
  };

  const handleGeofenceCheckin = (id: string) => {
    if (!navigator.geolocation) {
      toast.error("GPS tidak tersedia pada perangkat ini");
      return;
    }
    navigator.geolocation.getCurrentPosition(async (position) => {
      const appointment = appointments.find((item) => item.id === id);
      const venueLatitude = appointment?.venueLatitude;
      const venueLongitude = appointment?.venueLongitude;
      if (venueLatitude == null || venueLongitude == null) {
        toast.error("Koordinat venue belum tersedia", { description: "Check-in geofence belum dapat divalidasi untuk pertandingan ini." });
        return;
      }
      const distance = distanceMeters(position.coords.latitude, position.coords.longitude, venueLatitude, venueLongitude);
      if (distance > 50) {
        toast.error("Check-in di luar radius stadion", { description: `Anda berada sekitar ${Math.round(distance)} meter dari venue.` });
        return;
      }
      const now = new Date();
      const checkedInAt = now.toISOString();
      const timeLabel = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      try {
        await updateRefereeAppointment(id, {
          checkedInAt,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
        });
        setAppointments((current) => current.map((appointment) => appointment.id === id ? { ...appointment, checkedIn: true, checkedInAt: `${timeLabel} WIB (GPS Valid)` } : appointment));
        toast.success("Check-in stadion berhasil", { description: `Lokasi GPS tercatat dengan akurasi ±${Math.round(position.coords.accuracy)} meter.` });
      } catch (error) {
        toast.error("Check-in belum tersimpan", { description: error instanceof Error ? error.message : "Coba kembali." });
      }
    }, () => toast.error("Lokasi tidak dapat diperoleh", { description: "Aktifkan izin lokasi lalu coba kembali." }), { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  };

  const recordIncident = (incident: string) => {
    setIncidents((current) => [{ minute: match.minute, description: incident }, ...current]);
    toast.success(`${incident} tercatat`, { description: "Insiden ditambahkan pada berita acara pertandingan." });
  };

  const signReport = () => {
    if (!signatureName.trim()) return;
    setClosed(true);
    setSignatureOpen(false);
    toast.success("Berita acara ditandatangani", { description: `Disahkan oleh ${signatureName.trim()} · ${incidents.length} insiden tercatat.` });
  };

  const handleExportC01Form = () => {
    const content = `BERITA ACARA PERTANDINGAN (FORMULIR C-01)\nKOMITE WASIT PSSI\nNomor ST: ${appointments[0]?.letterNumber ?? "ST-WASIT/088"}\nLaga: ${match.home} vs ${match.away}\nSkor Akhir: ${match.homeScore} - ${match.awayScore}\nWasit Utama: ${match.referee}\nTotal Insiden: ${incidents.length}\nStatus: Sah Ditandatangani Secara Digital`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `Formulir_C01_${match.home}_vs_${match.away}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    toast.success("Salinan Formulir C-01 resmi berhasil diunduh");
  };

  return <>
    <PageHeader title="Operasional Wasit & Perangkat Laga" subtitle="Konfirmasi surat tugas Asprov, geofence stadion, digital match sheet, dan screening DSP." />
    <Tabs defaultValue="live-match" className="space-y-6"><TabsList className="grid w-full max-w-md grid-cols-2"><TabsTrigger value="live-match">Laga Aktif & DSP</TabsTrigger><TabsTrigger value="appointments">Surat Tugas & Kehadiran</TabsTrigger></TabsList>

      <TabsContent value="live-match" className="space-y-6"><Panel className="overflow-hidden border-primary/30 bg-primary/5"><div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-sm font-semibold text-accent"><span className="h-2 w-2 rounded-full bg-accent" />Laga sedang berlangsung</div><h2 className="mt-3 font-display text-xl font-extrabold">{match.home} <span className="text-muted-foreground">{match.homeScore} - {match.awayScore}</span> {match.away}</h2><p className="mt-1 text-sm text-muted-foreground">{match.venue} · Kickoff {match.kickoff} · Wasit Utama: {match.referee}</p></div><div className="rounded-lg border bg-card px-4 py-3 text-right"><div className="text-xs font-medium uppercase text-muted-foreground">Status laga</div><div className="mt-1 font-semibold">{match.period} — Menit {match.minute}&apos;</div></div></div></Panel>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]"><Panel title="Pencatatan Insiden Lapangan Cepat" action={<Flag className="h-4 w-4 text-muted-foreground" />}><div className="grid grid-cols-2 gap-3">{quickIncidents.map((incident) => <button key={incident} disabled={closed} onClick={() => recordIncident(incident)} className="flex min-h-20 items-center justify-center gap-2 rounded-lg border bg-background px-3 py-4 text-sm font-semibold transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"><span className="text-lg font-bold text-accent">+</span>{incident}</button>)}</div><p className="mt-3 text-xs text-muted-foreground">Setiap kejadian dicatat pada menit pertandingan aktif.</p></Panel>

          <Panel title="Screening Daftar Susunan Pemain (DSP)"><Tabs defaultValue="team-0"><TabsList className="grid w-full grid-cols-2"><TabsTrigger value="team-0">{match.lineups[0]?.team ?? "Tim Kandang"}</TabsTrigger><TabsTrigger value="team-1">{match.lineups[1]?.team ?? "Tim Tamu"}</TabsTrigger></TabsList>{match.lineups.map((lineup, index) => <TabsContent key={lineup.team} value={`team-${index}`}><div className="overflow-x-auto"><table className="w-full min-w-[500px] text-left text-xs"><thead className="border-b uppercase text-muted-foreground"><tr><th className="py-2 pr-2">No.</th><th className="py-2 pr-2">Pemain</th><th className="py-2 pr-2">Status</th><th className="py-2 pr-2">Wajah</th><th className="py-2">Football ID</th></tr></thead><tbody className="divide-y">{lineup.players.map((player) => { const key = `${lineup.team}-${player.number}`; const photoValid = photoChecks[key] ?? player.photoVerified; return <tr key={key}><td className="py-2.5 pr-2 font-bold">{player.number}</td><td className="py-2.5 pr-2"><div className="font-semibold">{player.name}</div><div className="text-muted-foreground">{player.position}</div></td><td className="py-2.5 pr-2">{player.starter ? "Inti" : "Cadangan"}</td><td className="py-2.5 pr-2"><button type="button" onClick={() => setPhotoChecks((current) => ({ ...current, [key]: !photoValid }))} className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] ${photoValid ? "border-success/30 bg-success/10 text-success" : "text-muted-foreground hover:bg-secondary"}`}><Check className="h-3 w-3" />{photoValid ? "Cocok" : "Periksa"}</button></td><td className="py-2.5">{player.idValid ? <StatusBadge status="verified" /> : <StatusBadge status="revision" />}</td></tr>; })}</tbody></table></div></TabsContent>)}</Tabs></Panel>

          <Panel title="Riwayat Log Insiden Pertandingan" className="lg:col-span-2" action={<ClipboardCheck className="h-4 w-4 text-muted-foreground" />}>{incidents.length ? <ol className="divide-y">{incidents.map((incident, index) => <li key={`${incident.description}-${index}`} className="flex gap-3 py-2.5 text-sm"><span className="shrink-0 font-semibold text-accent">{incident.minute}&apos;</span><span>{incident.description}</span></li>)}</ol> : <p className="py-3 text-sm text-muted-foreground">Belum ada insiden tercatat.</p>}<div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><span className="text-xs text-muted-foreground">{incidents.length} insiden tercatat · {closed ? `Disahkan ${signatureName}` : "Belum ditutup"}</span><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={handleExportC01Form} className="gap-2"><Download className="h-4 w-4" /> Unduh Formulir C-01 (BAP)</Button><Button disabled={closed} onClick={() => setSignatureOpen(true)}>{closed ? "Berita Acara Ditutup & Sah" : "Tutup Berita Acara Pertandingan (BAP)"}</Button></div></div></Panel>
        </div>
      </TabsContent>

      <TabsContent value="appointments" className="space-y-4"><div className="grid gap-4">{appointments.map((appointment) => <Panel key={appointment.id} className="border-l-4 border-l-primary"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="space-y-1.5"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-bold text-primary">{appointment.letterNumber}</span><Badge variant="outline">{appointment.role}</Badge>{appointment.status === "accepted" && <Badge className="bg-success/15 text-success">Diterima</Badge>}{appointment.status === "pending" && <Badge variant="secondary">Menunggu Konfirmasi</Badge>}{appointment.status === "declined" && <Badge variant="destructive">Ditolak</Badge>}</div><h3 className="font-display text-lg font-bold">{appointment.match}</h3><p className="text-sm text-muted-foreground">{appointment.competition}</p><div className="grid gap-2 pt-2 text-xs text-muted-foreground sm:grid-cols-3"><div><strong className="text-foreground">Jadwal:</strong> {appointment.date}</div><div><strong className="text-foreground">Kickoff:</strong> {appointment.kickoff}</div><div><strong className="text-foreground">Honor:</strong> {appointment.matchFee}</div><div className="sm:col-span-3"><strong className="text-foreground">Venue:</strong> {appointment.venue}</div></div>{appointment.status === "declined" && appointment.declineReason && <div className="mt-2 rounded bg-destructive/10 p-2.5 text-xs text-destructive"><strong>Alasan penolakan:</strong> {appointment.declineReason}</div>}</div>
          <div className="flex shrink-0 flex-col gap-2 sm:items-end">{appointment.status === "pending" && <div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => handleOpenDecline(appointment.id)} className="border-destructive/30 text-destructive hover:bg-destructive/10"><XCircle className="mr-1 h-4 w-4" />Tolak</Button><Button size="sm" onClick={() => handleAcceptAppointment(appointment.id)}><CheckCircle2 className="mr-1 h-4 w-4" />Terima Penugasan</Button></div>}{appointment.status === "accepted" && <div className="space-y-2 text-right">{appointment.checkedIn ? <div className="flex items-center gap-1.5 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs font-medium text-success"><MapPin className="h-4 w-4" />Check-in: {appointment.checkedInAt}</div> : <Button onClick={() => handleGeofenceCheckin(appointment.id)} className="gap-1.5"><MapPin className="h-4 w-4" />Check-in Lokasi Stadion (Geofence)</Button>}<p className="text-[10px] text-muted-foreground">Validasi radius kurang dari 50 meter dari ruang ganti.</p></div>}</div></div></Panel>)}</div></TabsContent>
    </Tabs>

    <Dialog open={signatureOpen} onOpenChange={setSignatureOpen}><DialogContent><DialogHeader><DialogTitle>Tanda Tangan Digital Berita Acara (BAP)</DialogTitle><DialogDescription>Pastikan data pertandingan, screening DSP, dan {incidents.length} catatan insiden telah lengkap.</DialogDescription></DialogHeader><label htmlFor="referee-signature" className="grid gap-2 text-sm font-medium">Nama Lengkap Wasit Utama<Input id="referee-signature" value={signatureName} onChange={(event) => setSignatureName(event.target.value)} placeholder={match.referee} /></label><DialogFooter><Button variant="outline" onClick={() => setSignatureOpen(false)}>Kembali</Button><Button onClick={signReport} disabled={!signatureName.trim()}><ShieldCheck className="mr-1.5 h-4 w-4" />Tandatangani & Tutup BAP</Button></DialogFooter></DialogContent></Dialog>

    <Dialog open={declineDialogOpen} onOpenChange={setDeclineDialogOpen}><DialogContent><DialogHeader><div className="flex items-center gap-2 text-destructive"><AlertTriangle className="h-5 w-5" /><DialogTitle>Tolak Penugasan Perangkat Laga</DialogTitle></div><DialogDescription>Penolakan tugas wajib menyertakan alasan sah, seperti cedera, dinas kedinasan, atau benturan jadwal.</DialogDescription></DialogHeader><div className="space-y-3"><label className="text-xs font-semibold">Alasan Penolakan Resmi</label><Textarea rows={3} value={declineReason} onChange={(event) => setDeclineReason(event.target.value)} placeholder="Contoh: Mengalami cedera otot saat latihan internal, surat dokter terlampir." /></div><DialogFooter><Button variant="outline" onClick={() => setDeclineDialogOpen(false)}>Batal</Button><Button variant="destructive" disabled={!declineReason.trim()} onClick={submitDecline} className="gap-1.5"><Send className="h-4 w-4" />Kirim Penolakan ke Asprov</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
