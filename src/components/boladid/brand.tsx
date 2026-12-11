import { cn } from "@/lib/utils";

const pssiLogo = "/logo_pssi_2.png";
const apssiLogo = "/logo_apssi.png";

export function BrandMark({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex items-center -space-x-1.5">
        <img src={apssiLogo} alt="Logo APSSI" className="h-9 w-9 rounded-full bg-card object-contain p-0.5 ring-2 ring-card" />
        <img src={pssiLogo} alt="Logo PSSI" className="h-9 w-9 rounded-full bg-card object-contain p-0.5 ring-2 ring-card" />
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

export const logos = { pssi: pssiLogo, apssi: apssiLogo };
