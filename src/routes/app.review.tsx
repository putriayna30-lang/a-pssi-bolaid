import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel, StatusBadge } from "@/components/boladid/ui-bits";
import { useRole } from "@/components/boladid/role-context";
import { applications, orgQueue, type Application, type Status } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/review")({
  head: () => ({ meta: [{ title: "Antrian Review — A-PSSI BoladID" }, { name: "description", content: "Tinjau permohonan keanggotaan, afiliasi, dan verifikasi organisasi." }, { property: "og:title", content: "Antrian Review — A-PSSI BoladID" }, { property: "og:description", content: "Tinjau permohonan keanggotaan, afiliasi, dan verifikasi organisasi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const { role } = useRole();
  const source = role === "apssi" ? applications : orgQueue;
  const [items, setItems] = useState<Application[]>(source);
  const [selId, setSelId] = useState(source[0]?.id ?? "");
  const sel = items.find((i) => i.id === selId);
  const decide = (status: Status, msg: string) => {
    setItems(items.map((i) => (i.id === selId ? { ...i, status } : i)));
    toast.success(msg, { description: "Keputusan tercatat di log audit." });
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
              <button onClick={() => decide("verified", "Permohonan disetujui")} className="rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground">Setujui</button>
              <button onClick={() => decide("revision", "Diminta perbaikan")} className="rounded-lg border py-2.5 text-sm font-semibold">Minta perbaikan</button>
              <button onClick={() => decide("rejected", "Permohonan ditolak")} className="rounded-lg py-2.5 text-sm font-semibold text-destructive hover:bg-destructive/10">Tolak dengan alasan</button>
            </div>
          </Panel>
        )}
      </div>
    </>
  );
}
