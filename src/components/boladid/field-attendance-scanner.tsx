import { useState } from "react";
import { toast } from "sonner";
import { Barcode, CheckCircle2, Users, Volume2, RotateCcw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { roster } from "@/lib/boladid-data";

interface AttendanceScannerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionTitle: string;
  onAttendanceSync?: (records: Record<string, "hadir" | "izin" | "absen">) => void;
}

function playScannerBeep() {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(1200, context.currentTime);
    gain.gain.setValueAtTime(0.15, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.12);
    if ("vibrate" in navigator) navigator.vibrate?.(60);
  } catch {
    // Ignore browser audio policy restrictions.
  }
}

export function FieldAttendanceScannerModal({
  open,
  onOpenChange,
  sessionTitle,
  onAttendanceSync,
}: AttendanceScannerProps) {
  const [scannedNames, setScannedNames] = useState<string[]>(["Rizky Pratama"]);
  const [recentScanned, setRecentScanned] = useState<string | null>("Rizky Pratama");

  const handleScanStudent = (name: string) => {
    playScannerBeep();
    if (scannedNames.includes(name)) {
      toast.info(`${name} sudah tercatat hadir.`);
      return;
    }
    const updated = [...scannedNames, name];
    setScannedNames(updated);
    setRecentScanned(name);
    toast.success(`BEEP! ${name} tervalidasi`, {
      description: "Kartu Football ID CR80 cocok dengan roster.",
    });

    if (onAttendanceSync) {
      const records: Record<string, "hadir" | "izin" | "absen"> = {};
      roster.forEach((player) => {
        records[player.name] = updated.includes(player.name) ? "hadir" : "absen";
      });
      onAttendanceSync(records);
    }
  };

  const handleMarkAllPresent = () => {
    playScannerBeep();
    const allNames = roster.map((player) => player.name);
    setScannedNames(allNames);
    setRecentScanned(null);
    toast.success(`Seluruh ${allNames.length} pemain ditandai Hadir.`);

    if (onAttendanceSync) {
      const records: Record<string, "hadir" | "izin" | "absen"> = {};
      allNames.forEach((name) => {
        records[name] = "hadir";
      });
      onAttendanceSync(records);
    }
  };

  const handleReset = () => {
    setScannedNames([]);
    setRecentScanned(null);
    if (onAttendanceSync) {
      const records: Record<string, "hadir" | "izin" | "absen"> = {};
      roster.forEach((player) => {
        records[player.name] = "absen";
      });
      onAttendanceSync(records);
    }
    toast.info("Presensi sesi ini direset.");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary">
            <Barcode className="h-5 w-5" />
            <DialogTitle>Kiosk Scanner Barcode / QR Presensi Lapangan</DialogTitle>
          </div>
          <DialogDescription>
            Pindai Barcode / QR pada Kartu Fisik CR80 siswa untuk verifikasi instan di pinggir lapangan.
          </DialogDescription>
        </DialogHeader>

        <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-500/50 bg-slate-950 p-6 text-center text-white shadow-2xl">
          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-slate-900/90 px-3 py-1 text-[11px] font-semibold text-emerald-400">
            <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
            SENSOR KAMERA AKTIF
          </div>
          <div className="absolute right-3 top-3 flex items-center gap-1 text-[11px] text-slate-400">
            <Volume2 className="h-3.5 w-3.5 text-emerald-400" /> Beep Audio ON
          </div>

          <div className="relative mx-auto my-6 flex h-48 w-64 flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-500/60 bg-emerald-950/20">
            <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/80 shadow-[0_0_12px_#ef4444]" />
            <Barcode className="h-16 w-16 animate-pulse text-emerald-400/80" />
            <span className="mt-3 text-xs font-medium text-slate-300">Arahkan Barcode Kartu Siswa ke Garis Ini</span>
          </div>

          {recentScanned && (
            <div className="mx-auto max-w-sm rounded-lg border border-emerald-500/60 bg-emerald-950/80 p-3 text-emerald-200">
              <div className="flex items-center justify-center gap-2 text-sm font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {recentScanned} (Terverifikasi Hadir)
              </div>
              <div className="text-[11px] text-emerald-400/80">Sesi: {sessionTitle}</div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
            <div>
              <div className="text-xs font-bold uppercase text-muted-foreground">Status Kehadiran Hari Ini</div>
              <div className="text-lg font-bold text-primary">{scannedNames.length} / {roster.length} Siswa Terabsen</div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={handleReset} className="gap-1 text-xs">
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </Button>
              <Button size="sm" onClick={handleMarkAllPresent} className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700">
                <Users className="h-4 w-4" /> Tandai Semua Hadir
              </Button>
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Ketuk Kartu Siswa untuk Memindai (Simulasi Beep Lapangan):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {roster.map((player) => {
                const isScanned = scannedNames.includes(player.name);
                return (
                  <button
                    key={player.name}
                    type="button"
                    onClick={() => handleScanStudent(player.name)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${isScanned ? "border-success/40 bg-success/15 text-success" : "border-border bg-card text-foreground hover:bg-secondary"}`}
                  >
                    {isScanned ? <CheckCircle2 className="h-3.5 w-3.5 text-success" /> : <Barcode className="h-3.5 w-3.5 opacity-60" />}
                    {player.name.split(" ")[0]} ({player.pos})
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
