import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/boladid/ui-bits";
import { inbox } from "@/lib/boladid-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/inbox")({
  head: () => ({ meta: [{ title: "Inbox — A-PSSI BoladID" }, { name: "description", content: "Notifikasi, undangan, permintaan, dan persetujuan." }, { property: "og:title", content: "Inbox — A-PSSI BoladID" }, { property: "og:description", content: "Notifikasi, undangan, permintaan, dan persetujuan." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

const tabs = ["Semua", "Undangan", "Persetujuan", "Notifikasi", "Pembayaran"];

function Page() {
  const [tab, setTab] = useState("Semua");
  const [done, setDone] = useState<string[]>([]);
  const items = inbox.filter((i) => tab === "Semua" || i.kind === tab);
  return (
    <>
      <PageHeader title="Inbox" subtitle="Semua yang membutuhkan perhatian Anda." />
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {tabs.map((t) => (<button key={t} onClick={() => setTab(t)} className={cn("shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium", tab === t ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{t}</button>))}
      </div>
      <ul className="space-y-3">
        {items.map((i) => (
          <li key={i.title} className="rounded-xl border bg-card p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <div className="min-w-0"><div className="text-xs font-semibold uppercase tracking-wide text-accent">{i.kind}</div><div className="font-semibold">{i.title}</div><div className="text-xs text-muted-foreground">{i.from} · {i.time}</div></div>
            </div>
            {i.action && (done.includes(i.title) ? <div className="mt-3 text-sm font-semibold text-success">Tanggapan terkirim</div> : (
              <div className="mt-3 flex gap-2">
                <button onClick={() => { setDone([...done, i.title]); toast.success("Disetujui"); }} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Setujui</button>
                <button onClick={() => { setDone([...done, i.title]); toast("Ditolak"); }} className="rounded-lg border px-4 py-2 text-sm font-semibold">Tolak</button>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}
