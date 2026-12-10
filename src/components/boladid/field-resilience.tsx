import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { CloudCheck, CloudUpload, Loader2, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { FIELD_QUEUE_KEY, addFieldAction, acknowledgeFieldActions, readFieldQueue, type FieldAction } from "@/lib/field-queue";
import { syncFieldAttendanceBatch } from "@/lib/data-adapter";

type FieldContext = {
  online: boolean; ready: boolean; queue: FieldAction[]; syncing: boolean; error: string;
  record: (input: Pick<FieldAction, "sessionId" | "personId" | "kind" | "label" | "attendanceStatus">) => boolean;
  sync: () => Promise<void>;
};
const Context = createContext<FieldContext | null>(null);
export function useFieldResilience() {
  const value = useContext(Context);
  if (!value) throw new Error("FieldResilienceProvider missing");
  return value;
}
export function FieldResilienceProvider({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState(true);
  const [ready, setReady] = useState(false);
  const [queue, setQueue] = useState<FieldAction[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const current = useRef<FieldAction[]>([]);
  const busy = useRef(false);
  useEffect(() => {
    setOnline(navigator.onLine);
    try { current.current = readFieldQueue(localStorage.getItem(FIELD_QUEUE_KEY)); setQueue(current.current); }
    catch { setError("Penyimpanan lokal tidak tersedia. Aktivitas belum tersimpan."); }
    setReady(true);
    const connected = () => setOnline(true);
    const disconnected = () => setOnline(false);
    window.addEventListener("online", connected);
    window.addEventListener("offline", disconnected);
    return () => { window.removeEventListener("online", connected); window.removeEventListener("offline", disconnected); };
  }, []);
  const save = (next: FieldAction[]) => {
    try {
      localStorage.setItem(FIELD_QUEUE_KEY, JSON.stringify(next));
      current.current = next; setQueue(next); setError(""); return true;
    } catch { setError("Penyimpanan lokal penuh atau tidak tersedia. Aktivitas belum tersimpan."); return false; }
  };
  const record: FieldContext["record"] = (input) => {
    if (!ready) return false;
    const action: FieldAction = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString(), status: "pending" };
    return save(addFieldAction(current.current, action));
  };
  const sync = async () => {
    if (busy.current || !navigator.onLine) return;
    const pending = current.current.filter((item) => item.status === "pending");
    if (!pending.length) return;
    busy.current = true; setSyncing(true);
    try {
      const payload = pending.map((item) => ({
        sessionId: item.sessionId,
        personId: item.personId,
        kind: item.kind,
        label: item.label,
        timestamp: new Date(item.createdAt).getTime(),
        ...(item.attendanceStatus ? { attendanceStatus: item.attendanceStatus } : {}),
      }));
      const result = await syncFieldAttendanceBatch(payload);
      if (!result.success || result.count !== pending.length) throw new Error("Incomplete synchronization");
      const ids = pending.map((item) => item.id);
      if (save(acknowledgeFieldActions(current.current, ids, navigator.onLine))) {
        toast.success("Antrean Lapangan Tersinkronisasi", {
          description: `${pending.length} aktivitas presensi berhasil dikirim ke server PSSI.`,
        });
      }
    } catch {
      toast.error("Gagal sinkronisasi data lapangan.");
    } finally { busy.current = false; setSyncing(false); }
  };
  return <Context.Provider value={{ online, ready, queue, syncing, error, record, sync }}>{children}</Context.Provider>;
}

export function FieldConnectionBar() {
  const { online, ready, queue, syncing, error, sync } = useFieldResilience();
  const [open, setOpen] = useState(false);
  const pending = queue.filter((item) => item.status === "pending").length;
  return <>
    <div role="status" className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs md:px-8 ${!online || error ? "bg-warning/15 text-gold-foreground" : "bg-secondary/50 text-muted-foreground"}`}>
      <div className="flex min-w-0 items-center gap-2">{online ? <Wifi className="h-4 w-4 shrink-0 text-success" /> : <WifiOff className="h-4 w-4 shrink-0" />}<span>{!ready ? "Memeriksa koneksi…" : !online ? "Offline · aktivitas disimpan di perangkat" : pending ? "Koneksi pulih · antrean siap disinkronkan" : "Terhubung"}{pending > 0 && ` · ${pending} menunggu`}</span></div>
      <div className="flex items-center gap-2"><Button size="sm" variant="ghost" onClick={() => setOpen(true)} className="h-8 text-xs"><CloudUpload />Antrean lokal{queue.length > 0 && ` (${queue.length})`}</Button>{pending > 0 && <Button size="sm" disabled={!online || syncing} onClick={() => void sync()}>{syncing ? <Loader2 className="motion-safe:animate-spin" /> : <CloudUpload />}{syncing ? "Menyinkronkan…" : "Sync Now"}</Button>}</div>
      {error && <p className="w-full text-destructive">{error}</p>}
    </div>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Antrean aktivitas lapangan</DialogTitle><DialogDescription>Aktivitas hanya ditandai selesai setelah tersimpan di Supabase. Isi surat medis tidak disimpan di antrean.</DialogDescription></DialogHeader>
      {queue.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Belum ada aktivitas tersimpan.</p> : <ul className="divide-y">{[...queue].reverse().map((item) => <li key={item.id} className="flex items-start gap-3 py-3">{item.status === "pending" ? <CloudUpload className="mt-1 h-4 w-4 shrink-0 text-gold-foreground" /> : <CloudCheck className="mt-1 h-4 w-4 shrink-0 text-success" />}<div className="min-w-0 flex-1"><div className="break-words text-sm font-medium">{item.label}</div><div className="mt-1 text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString("id-ID")} · {item.status === "pending" ? "Menunggu koneksi / Sync Now" : "Tersimpan di Supabase"}</div></div></li>)}</ul>}
      <Button disabled={!online || !pending || syncing} onClick={() => void sync()}>{syncing ? <Loader2 className="motion-safe:animate-spin" /> : <CloudUpload />}Sync Now{pending > 0 && ` (${pending})`}</Button>
    </DialogContent></Dialog>
  </>;
}
