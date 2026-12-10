import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { BarChart3, Bell, BookOpen, Building2, Calendar, Check, ChevronsUpDown, Compass, CreditCard, Home, IdCard, Inbox, LogOut, Route as RouteIcon, Settings, ShieldCheck, Sparkles, Trophy, Users, ClipboardCheck } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { roles, type RoleKey } from "@/lib/boladid-data";
import { BrandMark } from "./brand";
import { useRole } from "./role-context";
import { GlobalSearchTrigger } from "./global-search";
import { FieldConnectionBar } from "./field-resilience";

type NavItem = { to: "/app" | "/app/football-id" | "/app/journey" | "/app/discover" | "/app/inbox" | "/app/review" | "/app/team" | "/app/referee" | "/app/competition" | "/app/scout" | "/app/passport" | "/app/education" | "/app/admin" | "/app/finance" | "/app/club" | "/app/academy" | "/app/analytics" | "/app/settings"; label: string; icon: LucideIcon };

const navByRole: Record<RoleKey, NavItem[]> = {
  player: [
    { to: "/app", label: "Beranda", icon: Home },
    { to: "/app/football-id", label: "Football ID", icon: IdCard },
    { to: "/app/journey", label: "Journey", icon: RouteIcon },
    { to: "/app/passport", label: "Paspor Pemain", icon: ShieldCheck },
    { to: "/app/discover", label: "Jelajah", icon: Compass },
    { to: "/app/inbox", label: "Inbox", icon: Inbox },
    { to: "/app/finance", label: "Tagihan Saya", icon: CreditCard },
  ],
  parent: [
    { to: "/app", label: "Beranda", icon: Home },
    { to: "/app/journey", label: "Anak Saya", icon: Users },
    { to: "/app/inbox", label: "Persetujuan", icon: ShieldCheck },
    { to: "/app/discover", label: "Jelajah", icon: Compass },
    { to: "/app/football-id", label: "Football ID", icon: IdCard },
    { to: "/app/finance", label: "Iuran & Tagihan", icon: CreditCard },
  ],
  coach: [
    { to: "/app", label: "Dasbor", icon: Home },
    { to: "/app/team", label: "Tim & Absensi", icon: Users },
    { to: "/app/analytics", label: "Analitik & AI", icon: BarChart3 },
    { to: "/app/football-id", label: "KTA & Lisensi", icon: IdCard },
    { to: "/app/education", label: "Edukasi & Lisensi", icon: BookOpen },
    { to: "/app/discover", label: "Jelajah", icon: Compass },
    { to: "/app/inbox", label: "Inbox", icon: Inbox },
    { to: "/app/finance", label: "KTA & Keuangan", icon: CreditCard },
  ],
  academy: [
    { to: "/app/academy", label: "Pusat SSB & Legalitas", icon: Building2 },
    { to: "/app/analytics", label: "Analitik & AI", icon: BarChart3 },
    { to: "/app", label: "Dasbor", icon: Home },
    { to: "/app/team", label: "Pemain & Tim", icon: Users },
    { to: "/app/review", label: "Permintaan", icon: ClipboardCheck },
    { to: "/app/discover", label: "Kompetisi", icon: Compass },
    { to: "/app/inbox", label: "Inbox", icon: Inbox },
    { to: "/app/finance", label: "Keuangan & Iuran", icon: CreditCard },
  ],
  apssi: [
    { to: "/app", label: "Dasbor", icon: Home },
    { to: "/app/analytics", label: "Analitik & AI", icon: BarChart3 },
    { to: "/app/education", label: "Direktori & Regulasi", icon: BookOpen },
    { to: "/app/review", label: "Review Anggota", icon: ClipboardCheck },
    { to: "/app/football-id", label: "Registry KTA", icon: IdCard },
    { to: "/app/inbox", label: "Inbox", icon: Inbox },
  ],
  pssi: [
    { to: "/app", label: "Dasbor", icon: Home },
    { to: "/app/analytics", label: "Analitik & AI", icon: BarChart3 },
    { to: "/app/education", label: "Direktori & Regulasi", icon: BookOpen },
    { to: "/app/review", label: "Verifikasi Organisasi", icon: ClipboardCheck },
    { to: "/app/discover", label: "Kompetisi", icon: Compass },
    { to: "/app/inbox", label: "Inbox", icon: Inbox },
  ],
  referee: [
    { to: "/app/referee", label: "Laga & DSP", icon: ClipboardCheck },
    { to: "/app", label: "Dasbor Wasit", icon: Home },
    { to: "/app/football-id", label: "Lisensi Wasit", icon: IdCard },
    { to: "/app/inbox", label: "Penugasan", icon: Inbox },
  ],
  competition: [
    { to: "/app/competition", label: "Pusat Turnamen", icon: Trophy },
    { to: "/app/review", label: "Screening Tim", icon: ClipboardCheck },
    { to: "/app", label: "Dasbor", icon: Home },
    { to: "/app/inbox", label: "Inbox", icon: Inbox },
    { to: "/app/finance", label: "Biaya Pendaftaran", icon: CreditCard },
  ],
  scout: [
    { to: "/app/scout", label: "Talent Radar", icon: Compass },
    { to: "/app/analytics", label: "Analitik Komparasi", icon: BarChart3 },
    { to: "/app", label: "Watchlist", icon: Users },
    { to: "/app/discover", label: "Agenda Scouting", icon: Calendar },
    { to: "/app/inbox", label: "Inbox", icon: Inbox },
  ],
  club: [
    { to: "/app/club", label: "Pusat Klub & EPA", icon: Trophy },
    { to: "/app", label: "Dasbor Klub", icon: Home },
    { to: "/app/team", label: "Skuad & Latihan", icon: Users },
    { to: "/app/football-id", label: "Registrasi Pemain", icon: IdCard },
    { to: "/app/finance", label: "Keuangan & Transfer", icon: Compass },
    { to: "/app/inbox", label: "Inbox", icon: Inbox },
  ],
  admin: [
    { to: "/app/admin", label: "Konsol Admin", icon: ShieldCheck },
    { to: "/app/analytics", label: "Analitik & AI", icon: BarChart3 },
    { to: "/app/review", label: "Audit Berkas", icon: ClipboardCheck },
    { to: "/app", label: "Sistem Metrik", icon: Home },
    { to: "/app/inbox", label: "Log Sistem", icon: Inbox },
    { to: "/app/finance", label: "Audit Transaksi", icon: CreditCard },
  ],
};

function ContextSwitcher({ dark = false }: { dark?: boolean }) {
  const { role, setRole } = useRole();
  const navigate = useNavigate();
  const groups = ["Personal", "Organisasi", "Tata Kelola"];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={
          dark
            ? "flex w-full items-center gap-3 rounded-lg bg-sidebar-accent px-3 py-2.5 text-left text-sidebar-accent-foreground"
            : "flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-left text-sm"
        }
      >
        <div className="min-w-0 flex-1">
          <div className={dark ? "text-[10px] font-semibold uppercase tracking-wider text-sidebar-primary" : "text-[10px] font-semibold uppercase tracking-wider text-accent"}>Konteks aktif</div>
          <div className="truncate text-sm font-semibold">{roles[role].label}</div>
        </div>
        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-70" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-72" align="start">
        {groups.map((g) => (
          <div key={g}>
            <DropdownMenuLabel className="text-xs text-muted-foreground">{g}</DropdownMenuLabel>
            {(Object.keys(roles) as RoleKey[])
              .filter((k) => roles[k].group === g)
              .map((k) => (
                <DropdownMenuItem
                  key={k}
                  onClick={() => {
                    setRole(k);
                    void navigate({ to: "/app" });
                  }}
                  className="flex items-start gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{roles[k].label}</div>
                    <div className="truncate text-xs text-muted-foreground">{roles[k].scope}</div>
                  </div>
                  {k === role && <Check className="mt-0.5 h-4 w-4 text-success" />}
                </DropdownMenuItem>
              ))}
            <DropdownMenuSeparator />
          </div>
        ))}
        <DropdownMenuItem asChild>
          <Link to="/app/settings" className="flex items-center gap-2"><Settings className="h-4 w-4" /> Pengaturan &amp; Keamanan</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/"><LogOut className="h-4 w-4" /> Keluar</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { role } = useRole();
  const nav = navByRole[role];
  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-sidebar p-4 text-sidebar-foreground md:flex">
        <Link to="/" className="mb-6 px-1"><BrandMark light /></Link>
        <ContextSwitcher dark />
        <nav className="mt-6 flex flex-col gap-1">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/app" }}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground"
            >
              <n.icon className="h-4 w-4" /> {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-lg border border-sidebar-border p-3 text-xs text-sidebar-foreground/70">
          <div className="font-semibold text-sidebar-foreground">{roles[role].scope}</div>
          Satu Football ID · banyak peran. Akses mengikuti izin & cakupan.
        </div>
      </aside>

      <div className="min-w-0 pb-24 md:pb-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur md:px-8">
          <div className="md:hidden"><BrandMark /></div>
          <div className="hidden text-sm text-muted-foreground md:block">Selamat datang kembali, <span className="font-semibold text-foreground">Rizky</span></div>
          <div className="flex items-center gap-2">
            <GlobalSearchTrigger />
            <div className="md:hidden"><ContextSwitcher /></div>
            <Link to="/app/inbox" aria-label="Notifikasi" className="relative rounded-full border bg-card p-2">
              <Bell className="h-4 w-4" />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-accent" />
            </Link>
            <div className="hidden h-9 w-9 place-items-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground md:grid">RP</div>
          </div>
        </header>
        <FieldConnectionBar />
        <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid border-t bg-card md:hidden" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}>
        {nav.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            activeOptions={{ exact: n.to === "/app" }}
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground data-[status=active]:text-primary"
          >
            <n.icon className="h-5 w-5" /> <span className="truncate">{n.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
