import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, Building2, CalendarDays, Search, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { searchEcosystem, type SearchEntry } from "@/lib/ecosystem-search";
const Context = createContext<(() => void) | null>(null);
export function GlobalSearchTrigger({ compact = false }: { compact?: boolean }) {
  const open = useContext(Context);
  return <Button variant="outline" size={compact ? "icon" : "sm"} onClick={() => open?.()} aria-label="Cari di BoladID" title="Cari di BoladID (Cmd+K / Ctrl+K)" className={compact ? "shrink-0" : "gap-2 text-muted-foreground"}><Search />{!compact && <><span className="hidden lg:inline">Cari di BoladID</span><kbd className="hidden rounded border px-1 text-[10px] md:inline">⌘ / Ctrl K</kbd></>}</Button>;
}
const icons = { "Pemain": UserRound, "SSB & Akademi": Building2, "Kompetisi": CalendarDays, "Pelatih & KTA": ShieldCheck, "Jadwal Laga": CalendarDays, "Dokumen Regulasi": BookOpen };
export function GlobalSearchProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<SearchEntry | null>(null);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const workspace = pathname === "/app" || pathname.startsWith("/app/");
  const launch = () => { setSelected(null); setQuery(""); setOpen(true); };
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !event.repeat) {
        event.preventDefault(); setSelected(null); setQuery(""); setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, []);
  useEffect(() => { setOpen(false); setSelected(null); }, [pathname]);
  const entries = searchEcosystem(query, workspace);
  const groups = [...new Set(entries.map((item) => item.group))];
  return <Context.Provider value={launch}>{children}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-xl overflow-hidden p-0">
      <DialogHeader className="px-4 pt-4 pr-12"><DialogTitle>Pencarian BoladID</DialogTitle><DialogDescription>{workspace ? "Pemain, SSB, pelatih, KTA, laga & regulasi · data contoh" : "Direktori publik SSB, kompetisi, pelatih & KTA · data contoh"}</DialogDescription></DialogHeader>
      <Command shouldFilter={false}><CommandInput aria-label="Pencarian ekosistem" placeholder="Nama, nomor KTA, Football ID, wilayah…" value={query} onValueChange={(value) => { setQuery(value); setSelected(null); }} /><CommandList className="max-h-[45dvh]"><CommandEmpty>Tidak ada hasil. Coba nama, wilayah, atau nomor KTA lain.</CommandEmpty>{groups.map((group) => <CommandGroup key={group} heading={group}>{entries.filter((item) => item.group === group).map((item) => {
        const Icon = icons[group as keyof typeof icons] ?? Search;
        return <CommandItem key={item.id} value={item.id} onSelect={() => setSelected(item)} className="items-start px-4 py-3"><Icon className="mt-0.5" /><div className="min-w-0"><div className="break-words font-medium">{item.title}</div><div className="mt-0.5 break-words text-xs opacity-75">{item.detail}</div></div><ArrowUpRight className="ml-auto shrink-0" /></CommandItem>;
      })}</CommandGroup>)}</CommandList></Command>
      {selected && <div className="space-y-2 border-t bg-secondary/40 p-4" aria-live="polite"><div className="text-xs text-muted-foreground">{selected.group}</div><h2 className="break-words font-semibold">{selected.title}</h2><p className="break-words text-sm text-muted-foreground">{selected.detail}</p><Button asChild size="sm"><Link to={selected.to} onClick={() => setOpen(false)}>Buka {selected.group === "Pemain" ? "ruang kerja pemain" : selected.group === "Jadwal Laga" ? "jadwal kompetisi" : selected.group === "Dokumen Regulasi" ? "repositori regulasi" : "direktori"}<ArrowUpRight /></Link></Button></div>}
    </DialogContent></Dialog>
  </Context.Provider>;
}
