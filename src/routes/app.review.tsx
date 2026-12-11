import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/boladid/ui-bits";
import { useRole } from "@/components/boladid/role-context";
import { applications, orgQueue, type Application, type Status } from "@/lib/boladid-data";
import { fetchPendingAuditReviewRequests, submitReviewDecision } from "@/lib/data-adapter";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/review")({
  head: () => ({ meta: [{ title: "Antrian Review — A-PSSI BoladID" }, { name: "description", content: "Tinjau permohonan keanggotaan, afiliasi, dan verifikasi organisasi." }, { property: "og:title", content: "Antrian Review — A-PSSI BoladID" }, { property: "og:description", content: "Tinjau permohonan keanggotaan, afiliasi, dan verifikasi organisasi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const { role } = useRole();
  const source = role === "apssi" ? applications : orgQueue;
  const [items, setItems] = useState<Array<Application & { isAuditRequest?: boolean }>>(source);
  const [selId, setSelId] = useState(source[0]?.id ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const sel = items.find((i) => i.id === selId);

  useEffect(() => {
    if (role === "apssi") return;
    let active = true;
    void fetchPendingAuditReviewRequests().then((requests) => {
      if (!active || requests.length === 0) return;
      setItems((current) => {
        const requestIds = new Set(requests.map((request) => request.id));
        return [...requests, ...current.filter((item) => !requestIds.has(item.id))];
      });
    });
    return () => { active = false; };
  }, [role]);

  const decide = async (status: Status, msg: string) => {
    if (!sel || (status !== "verified" && status !== "revision" && status !== "rejected")) return;
    setIsSubmitting(true);
    try {
      const result = await submitReviewDecision({
        applicationId: sel.id,
        applicantType: sel.isAuditRequest || role !== "apssi" ? "organization" : "coach",
        decision: status,
        updateOrganization: !sel.isAuditRequest,
      });
      setItems((current) => current.map((item) => (item.id === sel.id ? { ...item, status } : item)));
      if (result.auditLogged) {
        toast.success(msg, { description: "Keputusan tersimpan di database dan audit_logs." });
      } else {
        toast.warning(msg, { description: "Status tersimpan, tetapi audit_logs gagal ditulis." });
      }
    } catch (error) {
      setItems((current) => current.map((item) => (item.id === sel.id ? { ...item, status } : item)));
      toast.error("Keputusan disimpan lokal", {
        description: error instanceof Error ? error.message : "Database tidak tersedia; perubahan hanya berlaku di tampilan ini.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <>
      <PageHeader title={role === "apssi" ? "Review Keanggotaan Pelatih" : "Verifikasi Organisasi & Kompetisi"} subtitle="Setiap keputusan tercatat dan dapat diaudit." />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Panel>
          <ul className="divide-y">
            {items.map((a) => (
              <li key={a.id}>
                <button onClick={() => setSelId(a.id)} className={cn("grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-3 text-left", a.id === selId && "bg-secondary")}>
                  <div className="min-w-0"><div className="truncate font-semibold">{a.name}</div><div className="text-xs text-muted-foreground">{a.id} · {a.type} · {a.region}</div></div>
                  <StatusBadge status={a.status} />
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        {sel && (
          <Panel title="Detail permohonan">
            <dl className="space-y-3 text-sm">
              <div><dt className="text-muted-foreground">Pemohon</dt><dd className="font-semibold">{sel.name}</dd></div>
              <div><dt className="text-muted-foreground">Jenis</dt><dd>{sel.type}</dd></div>
              <div><dt className="text-muted-foreground">Wilayah</dt><dd>{sel.region}</dd></div>
              <div><dt className="text-muted-foreground">Bukti</dt><dd>{sel.license}</dd></div>
              <div><dt className="text-muted-foreground">Diajukan</dt><dd>{sel.submitted}</dd></div>
              <div><dt className="text-muted-foreground">Status</dt><dd><StatusBadge status={sel.status} /></dd></div>
            </dl>
            <div className="mt-6 grid gap-2">
              <button disabled={isSubmitting} onClick={() => void decide("verified", "Permohonan disetujui")} className="rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">Setujui</button>
              <button disabled={isSubmitting} onClick={() => void decide("revision", "Diminta perbaikan")} className="rounded-lg border py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50">Minta perbaikan</button>
              <button disabled={isSubmitting} onClick={() => void decide("rejected", "Permohonan ditolak")} className="rounded-lg py-2.5 text-sm font-semibold text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50">Tolak dengan alasan</button>
            </div>
          </Panel>
        )}
      </div>
    </>
  );
}
