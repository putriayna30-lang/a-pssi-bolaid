import pssi from "@/assets/logo_pssi_2.png.asset.json";
import apssi from "@/assets/logo_apssi.png.asset.json";
import { cn } from "@/lib/utils";

export function BrandMark({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex items-center -space-x-1.5">
        <img src={apssi.url} alt="Logo APSSI" className="h-9 w-9 rounded-full bg-card object-contain p-0.5 ring-2 ring-card" />
        <img src={pssi.url} alt="Logo PSSI" className="h-9 w-9 rounded-full bg-card object-contain p-0.5 ring-2 ring-card" />
      </div>
      <div className="leading-none">
        <div className={cn("font-display text-lg font-extrabold tracking-tight", light ? "text-primary-foreground" : "text-primary")}>
          BoladID
        </div>
        <div className={cn("text-[10px] font-semibold uppercase tracking-[0.18em]", light ? "text-gold" : "text-accent")}>A-PSSI</div>
      </div>
    </div>
  );
}

export const logos = { pssi: pssi.url, apssi: apssi.url };
