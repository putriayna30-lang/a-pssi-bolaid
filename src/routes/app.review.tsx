import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/boladid/ui-bits";
import { useRole } from "@/components/boladid/role-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { RoleKey, Status } from "@/lib/boladid-data";
import { fetchPendingAuditReviewRequests, fetchPendingCompetitionReviews, getVerificationDocumentPreview, reviewCompetition, submitReviewDecision, type AuditReviewRequest, type CompetitionReviewItem } from "@/lib/data-adapter";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/review")({
  head: () => ({ meta: [{ title: "Antrian Review — A-PSSI BoladID" }, { name: "description", content: "Tinjau permohonan keanggotaan, afiliasi, dan verifikasi organisasi." }, { property: "og:title", content: "Antrian Review — A-PSSI BoladID" }, { property: "og:description", content: "Tinjau permohonan keanggotaan, afiliasi, dan verifikasi organisasi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const { role } = useRole();
  const [items, setItems] = useState<AuditReviewRequest[]>([]);
  const [competitionItems, setCompetitionItems] = useState<CompetitionReviewItem[]>([]);
  const [selId, setSelId] = useState("");
  const [category, setCategory] = useState<"ssb_legal" | "player" | "other">("ssb_legal");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReviewingCompetition, setIsReviewingCompetition] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [reviewNotes, setReviewNotes] = useState("");
  const [previewDocument, setPreviewDocument] = useState<{ name: string; url: string; contentType: string } | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const reviewerRole: Extract<RoleKey, "apssi" | "pssi" | "admin"> | null =
    role === "apssi" || role === "pssi" || role === "admin" ? role : null;
  const visibleItems = items.filter((item) => item.category === category);
  const sel = visibleItems.find((item) => item.id === selId) ?? visibleItems[0];

  useEffect(() => {
    if (!reviewerRole) {
      setItems([]);
      setIsLoading(false);
      return;
    }
    let active = true;
    setIsLoading(true);
    void Promise.all([
      fetchPendingAuditReviewRequests(reviewerRole),
      reviewerRole === "pssi" || reviewerRole === "admin" ? fetchPendingCompetitionReviews() : Promise.resolve([]),
    ])
      .then(([requests, competitions]) => {
        if (!active) return;
        setItems(requests);
        setSelId(requests[0]?.id ?? "");
        setCategory(requests[0]?.category ?? "ssb_legal");
        setCompetitionItems(competitions);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [reviewerRole]);

  const decideCompetition = async (item: CompetitionReviewItem, decision: "approved" | "revision" | "rejected") => {
    setIsReviewingCompetition(true);
    try {
      await reviewCompetition({ competitionId: item.id, decision, notes: "" });
      setCompetitionItems((current) => current.filter((competition) => competition.id !== item.id));
      toast.success(decision === "approved" ? "Kompetisi dipublikasikan" : decision === "revision" ? "Revisi kompetisi diminta" : "Kompetisi ditolak", {
        description: "Keputusan tersimpan di database dan audit_logs.",
      });
    } catch (error) {
      toast.error("Keputusan kompetisi belum tersimpan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    } finally {
      setIsReviewingCompetition(false);
    }
  };

  const decide = async (status: Status, msg: string) => {
    if (!sel || !reviewerRole || !sel.organizationId || (status !== "verified" && status !== "revision" && status !== "rejected")) return;
    setIsSubmitting(true);
    try {
      const decisionInput = {
        applicationId: sel.id,
        organizationId: sel.organizationId,
        reviewerRole,
        applicantType: "organization",
        decision: status,
        notes: reviewNotes.trim(),
      } as const;
      const result = sel.requestType
        ? await submitReviewDecision({ ...decisionInput, verificationRequestId: sel.id })
        : await submitReviewDecision({ ...decisionInput, updateOrganization: false });
      setItems((current) => current.map((item) => (item.id === sel.id ? { ...item, status } : item)));
      setReviewNotes("");
      if (result.auditLogged) {
        toast.success(msg, { description: "Keputusan tersimpan di database dan audit_logs." });
      } else {
        toast.warning(msg, { description: "Status tersimpan, tetapi audit_logs gagal ditulis." });
      }
    } catch (error) {
      toast.error("Keputusan belum tersimpan", {
        description: error instanceof Error ? error.message : "Database tidak tersedia.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDocument = async (document: NonNullable<AuditReviewRequest["documents"]>[number]) => {
    setIsPreviewLoading(true);
    try {
      const url = await getVerificationDocumentPreview(document.storagePath);
      setPreviewDocument({ name: document.name, url, contentType: document.contentType });
    } catch (error) {
      toast.error("Pratinjau berkas tidak tersedia", { description: error instanceof Error ? error.message : "Akses berkas ditolak." });
    } finally {
      setIsPreviewLoading(false);
    }
  };
  const requestPayload = sel?.requestPayload ?? {};
  const requestText = (key: string) => typeof requestPayload[key] === "string" ? requestPayload[key] as string : "—";
  const detailFields = sel?.requestType === "ssb_legal_verification_request"
    ? [
        ["Nama resmi", requestText("legal_name")],
        ["Nama populer", requestText("popular_name")],
        ["SK Kemenkumham", requestText("ahu_number")],
        ["NPWP badan", requestText("foundation_npwp")],
        ["Afiliasi Asprov", requestText("asprov_affiliation_number")],
        ["Ketua / penanggung jawab", requestText("legal_representative")],
        ["Telepon / WhatsApp", requestText("contact_phone")],
        ["Email resmi", requestText("official_email")],
        ["Homebase", requestText("homebase_address")],
      ]
    : sel?.requestType === "player_verification_request"
      ? [
          ["Nama lengkap", requestText("full_name")],
          ["NIK", requestText("nik_last4") === "—" ? "Terenkripsi sebagai hash" : `••••••••••••${requestText("nik_last4")}`],
          ["NISN", requestText("nisn")],
          ["Tempat / tanggal lahir", `${requestText("birth_place")} · ${requestText("birth_date")}`],
          ["Jenis kelamin", requestText("gender")],
          ["KU", requestText("ku")],
          ["Posisi", requestText("position")],
          ["Kaki dominan", requestText("preferred_foot")],
          ["Nomor punggung", requestText("jersey_number")],
        ]
      : [];
  const categoryCount = (value: "ssb_legal" | "player" | "other") => items.filter((item) => item.category === value).length;
  const canDecide = Boolean(sel && sel.status === "pending" && reviewerRole && sel.organizationId);
  return (
    <>
      <PageHeader title={role === "apssi" ? "Review Permohonan ASPROV" : "Verifikasi Permohonan PSSI"} subtitle="Berkas hanya tampil sesuai wilayah assignment dan hak akses reviewer." />
      {(role === "pssi" || role === "admin") && <Panel title="Review Draf Kompetisi" subtitle="Kompetisi baru hanya dibuka setelah keputusan reviewer tersimpan.">
        {isLoading ? <p className="py-3 text-sm text-muted-foreground">Memuat draf kompetisi…</p> : competitionItems.length === 0 ? <p className="py-3 text-sm text-muted-foreground">Tidak ada draf kompetisi yang menunggu review.</p> : <ul className="divide-y">
          {competitionItems.map((competition) => <li key={competition.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><div className="font-semibold">{competition.name}</div><div className="text-xs text-muted-foreground">{competition.organizerName} · {competition.ageCategory} · {competition.startDate} – {competition.endDate}</div></div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={isReviewingCompetition} onClick={() => void decideCompetition(competition, "approved")}>Setujui & Publikasikan</Button>
              <Button size="sm" variant="outline" disabled={isReviewingCompetition} onClick={() => void decideCompetition(competition, "revision")}>Minta Revisi</Button>
              <Button size="sm" variant="destructive" disabled={isReviewingCompetition} onClick={() => void decideCompetition(competition, "rejected")}>Tolak</Button>
            </div>
          </li>)}
        </ul>}
      </Panel>}
      <Tabs value={category} onValueChange={(value) => { setCategory(value as typeof category); setReviewNotes(""); }}>
        <TabsList className="grid h-auto w-full max-w-3xl grid-cols-1 sm:grid-cols-3">
          <TabsTrigger value="ssb_legal">Keabsahan SSB ({categoryCount("ssb_legal")})</TabsTrigger>
          <TabsTrigger value="player">Verifikasi Pemain ({categoryCount("player")})</TabsTrigger>
          <TabsTrigger value="other">Mutasi & Lainnya ({categoryCount("other")})</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)]">
        <Panel>
          {isLoading ? <p className="py-4 text-sm text-muted-foreground">Memuat permohonan…</p> : visibleItems.length === 0 ? <p className="py-4 text-sm text-muted-foreground">Belum ada permohonan pada kategori ini.</p> : <ul className="divide-y">
            {visibleItems.map((item) => (
              <li key={item.id}>
                <button onClick={() => { setSelId(item.id); setReviewNotes(""); }} className={cn("grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-3 text-left", item.id === sel?.id && "bg-secondary")}>
                  <div className="min-w-0"><div className="truncate font-semibold">{item.name}</div><div className="text-xs text-muted-foreground">{item.type} · {item.region} · {item.submitted}</div></div>
                  <StatusBadge status={item.status} />
                </button>
              </li>
            ))}
          </ul>}
        </Panel>
        {sel && (
          <Panel title="Detail permohonan">
            <dl className="grid grid-cols-[minmax(110px,auto)_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Pemohon</dt><dd className="break-words font-semibold">{sel.name}</dd>
              <dt className="text-muted-foreground">Jenis</dt><dd>{sel.type}</dd>
              <dt className="text-muted-foreground">Wilayah</dt><dd>{sel.region}</dd>
              <dt className="text-muted-foreground">Bukti / ID</dt><dd className="break-all">{sel.license}</dd>
              <dt className="text-muted-foreground">Diajukan</dt><dd>{sel.submitted}</dd>
              <dt className="text-muted-foreground">Status</dt><dd><StatusBadge status={sel.status} /></dd>
              {detailFields.map(([label, value]) => <div key={label} className="contents"><dt className="text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>)}
            </dl>
            {sel.documents && sel.documents.length > 0 && <div className="mt-5 space-y-2 border-t pt-4"><h3 className="text-sm font-semibold">Dokumen pendukung</h3><ul className="divide-y">{sel.documents.map((document) => <li key={document.storagePath} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"><div className="min-w-0"><div className="truncate font-medium">{document.name}</div><div className="text-muted-foreground">{document.size ? `${(document.size / (1024 * 1024)).toFixed(1)} MB` : "Ukuran tidak tercatat"} · {document.status === "pending" ? "Menunggu verifikasi" : document.status}</div></div><button type="button" disabled={isPreviewLoading} onClick={() => void openDocument(document)} className="shrink-0 rounded border px-2.5 py-1.5 font-medium disabled:opacity-50">Lihat Berkas</button></li>)}</ul></div>}
            <label className="mt-5 grid gap-1.5 border-t pt-4 text-sm font-medium">Catatan verifikator<textarea value={reviewNotes} onChange={(event) => setReviewNotes(event.target.value)} rows={3} maxLength={2000} className="rounded-md border bg-background px-3 py-2 text-sm font-normal" placeholder="Catatan untuk pemohon" /></label>
            {sel.reviewNotes && <p className="mt-2 text-xs text-muted-foreground">Catatan sebelumnya: {sel.reviewNotes}</p>}
            <div className="mt-5 grid gap-2">
              <button disabled={!canDecide || isSubmitting} onClick={() => void decide("verified", "Pengajuan disetujui dan diverifikasi resmi")} className="rounded-md bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">Setujui & Verifikasi Resmi</button>
              <button disabled={!canDecide || isSubmitting} onClick={() => void decide("revision", "Perbaikan diminta kepada pemohon")} className="rounded-md border py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50">Minta Perbaikan / Revisi</button>
              <button disabled={!canDecide || isSubmitting} onClick={() => void decide("rejected", "Pengajuan ditolak")} className="rounded-md py-2.5 text-sm font-semibold text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50">Tolak</button>
            </div>
          </Panel>
        )}
      </div>
      <Dialog open={previewDocument !== null} onOpenChange={(open) => { if (!open) setPreviewDocument(null); }}>
        <DialogContent className="max-h-[90vh] max-w-4xl">
          <DialogHeader><DialogTitle>{previewDocument?.name ?? "Pratinjau Dokumen"}</DialogTitle><DialogDescription>Pratinjau privat berlaku sementara.</DialogDescription></DialogHeader>
          {previewDocument?.contentType === "application/pdf" ? <iframe title={`Pratinjau ${previewDocument.name}`} src={previewDocument.url} className="h-[65vh] w-full rounded border" /> : previewDocument && <img src={previewDocument.url} alt={previewDocument.name} className="mx-auto max-h-[65vh] max-w-full object-contain" />}
          <DialogFooter><Button variant="outline" onClick={() => setPreviewDocument(null)}>Tutup</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
