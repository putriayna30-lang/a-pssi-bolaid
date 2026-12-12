import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useRole } from "./role-context";
import { roles, type RoleKey } from "@/lib/boladid-data";
import { activeAssignedRoles } from "@/lib/role-access";
import { BrandMark } from "./brand";
import {
  Home,
  IdCard,
  Route as RouteIcon,
  ShieldCheck,
  Compass,
  Inbox,
  Users,
  Flag,
  Trophy,
  Binoculars,
  GraduationCap,
  Sliders,
  CreditCard,
  Building2,
  BarChart3,
  Settings,
  LogOut,
  ChevronsUpDown,
  Check,
  Bell,
  MoreHorizontal,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { GlobalSearchTrigger } from "./global-search";
import { FieldConnectionBar } from "./field-resilience";

type NavItem = {
  to:
    | "/app"
    | "/app/football-id"
    | "/app/journey"
    | "/app/discover"
    | "/app/inbox"
    | "/app/review"
    | "/app/team"
    | "/app/referee"
    | "/app/competition"
    | "/app/scout"
    | "/app/passport"
    | "/app/education"
    | "/app/admin"
    | "/app/finance"
    | "/app/club"
    | "/app/academy"
    | "/app/analytics"
    | "/app/settings";
  label: string;
  icon: LucideIcon;
};

const navByRole: Record<RoleKey, NavItem[]> = {
  player: [
    { to: "/app", label: "Beranda", icon: Home },
    { to: "/app/football-id", label: "Football ID", icon: IdCard },
    { to: "/app/journey", label: "Journey", icon: RouteIcon },
    { to: "/app/passport", label: "Paspor Pemain", icon: ShieldCheck },
    { to: "/app/discover", label: "Eksplor", icon: Compass },
    { to: "/app/inbox", label: "Notifikasi", icon: Inbox },
    { to: "/app/finance", label: "Iuran & Tagihan", icon: CreditCard },
  ],
  parent: [
    { to: "/app", label: "Portal Wali", icon: Home },
    { to: "/app/football-id", label: "Football ID Anak", icon: IdCard },
    { to: "/app/journey", label: "Perkembangan", icon: RouteIcon },
    { to: "/app/inbox", label: "Persetujuan", icon: Inbox },
    { to: "/app/finance", label: "Iuran & Tagihan", icon: CreditCard },
  ],
  coach: [
    { to: "/app", label: "Dasbor Pelatih", icon: Home },
    { to: "/app/team", label: "Skuad & Verifikasi Tim", icon: Users },
    { to: "/app/education", label: "CPD & Lisensi", icon: GraduationCap },
    { to: "/app/analytics", label: "Analitik & AI", icon: BarChart3 },
    { to: "/app/discover", label: "Bursa Pemain", icon: Compass },
    { to: "/app/inbox", label: "Notifikasi", icon: Inbox },
    { to: "/app/finance", label: "Gaji & Klaim", icon: CreditCard },
  ],
  academy: [
    { to: "/app", label: "Dasbor SSB", icon: Home },
    { to: "/app/academy", label: "Manajemen SSB", icon: Building2 },
    { to: "/app/team", label: "Skuad & Latihan", icon: Users },
    { to: "/app/competition", label: "Pendaftaran Turnamen", icon: Trophy },
    { to: "/app/analytics", label: "Analitik SSB", icon: BarChart3 },
    { to: "/app/finance", label: "Keuangan & Iuran", icon: CreditCard },
    { to: "/app/inbox", label: "Surat & Notifikasi", icon: Inbox },
  ],
  competition: [
    { to: "/app", label: "Dasbor Turnamen", icon: Home },
    { to: "/app/competition", label: "Kompetisi & Matchday", icon: Trophy },
    { to: "/app/referee", label: "Perangkat Laga", icon: Flag },
    { to: "/app/finance", label: "Biaya & Tiket", icon: CreditCard },
    { to: "/app/inbox", label: "Disiplin & Surat", icon: Inbox },
  ],
  apssi: [
    { to: "/app", label: "Dasbor APSSI", icon: Home },
    { to: "/app/education", label: "Direktori & Regulasi", icon: GraduationCap },
    { to: "/app/analytics", label: "Benchmarking Nasional", icon: BarChart3 },
    { to: "/app/review", label: "Verifikasi Berkas & KTA", icon: ShieldCheck },
    { to: "/app/finance", label: "Keuangan & KTA", icon: CreditCard },
    { to: "/app/inbox", label: "Pengajuan Lisensi", icon: Inbox },
  ],
  pssi: [
    { to: "/app", label: "Dasbor Asprov", icon: Home },
    { to: "/app/education", label: "Rekomendasi & Regulasi", icon: GraduationCap },
    { to: "/app/competition", label: "Sanksi & Disiplin", icon: Trophy },
    { to: "/app/referee", label: "Penugasan Wasit", icon: Flag },
    { to: "/app/finance", label: "Kas Afiliasi & Izin", icon: CreditCard },
    { to: "/app/analytics", label: "Peta Pembinaan Daerah", icon: BarChart3 },
    { to: "/app/admin", label: "Audit Integritas", icon: Sliders },
  ],
  referee: [
    { to: "/app", label: "Portal Wasit", icon: Home },
    { to: "/app/referee", label: "Tugas & Match Sheet", icon: Flag },
    { to: "/app/inbox", label: "Surat Tugas", icon: Inbox },
    { to: "/app/finance", label: "Honor Laga", icon: CreditCard },
  ],
  scout: [
    { to: "/app", label: "Dasbor Scout", icon: Home },
    { to: "/app/scout", label: "Observasi & Bakat", icon: Binoculars },
    { to: "/app/analytics", label: "Komparator Filanesia", icon: BarChart3 },
    { to: "/app/discover", label: "Radar Pemain", icon: Compass },
    { to: "/app/inbox", label: "Izin Safeguarding", icon: Inbox },
  ],
  club: [
    { to: "/app", label: "Dasbor Klub", icon: Home },
    { to: "/app/club", label: "EPA & Bursa Transfer", icon: Building2 },
    { to: "/app/analytics", label: "Analitik Pemain", icon: BarChart3 },
    { to: "/app/passport", label: "Paspor Elektronik", icon: ShieldCheck },
    { to: "/app/finance", label: "Kompensasi Latihan", icon: CreditCard },
    { to: "/app/inbox", label: "Administrasi Mutasi", icon: Inbox },
  ],
  admin: [
    { to: "/app", label: "Dasbor Admin", icon: Home },
    { to: "/app/admin", label: "Audit & Hak Akses", icon: Sliders },
    { to: "/app/finance", label: "Rekonsiliasi Kas", icon: CreditCard },
    { to: "/app/inbox", label: "Sistem Log", icon: Inbox },
  ],
};

function getGroupColor(group: string) {
  switch (group) {
    case "Personal":
      return "bg-sky-500";
    case "Organisasi":
      return "bg-emerald-500";
    case "Tata Kelola":
      return "bg-amber-500";
    default:
      return "bg-primary";
  }
}

function ContextSwitcher({ dark = false }: { dark?: boolean }) {
  const { role, setRole, assignedRoles, logout } = useRole();
  const navigate = useNavigate();
  const groups = ["Personal", "Organisasi", "Tata Kelola"];
  const allowedRoleEntries = activeAssignedRoles(assignedRoles);
  const isAdminTester = assignedRoles.includes("admin") && allowedRoleEntries.length > 1;
  const currentRoleKey = roles[role].inactive ? allowedRoleEntries[0] ?? "player" : role;
  const currentRole = roles[currentRoleKey];
  const groupDotColor = getGroupColor(currentRole.group);
  const handleLogout = () => {
    void logout()
      .catch((error) => console.warn("[Auth] Logout gagal:", error))
      .finally(() => navigate({ to: "/" }));
  };

  if (allowedRoleEntries.length <= 1) {
    return (
      <div className="flex items-center gap-2">
        <div
          className={
            dark
              ? "flex min-w-0 flex-1 items-center gap-2.5 rounded-lg bg-sidebar-accent px-3 py-2 text-sidebar-accent-foreground"
              : "flex min-w-0 items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-sm"
          }
        >
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${groupDotColor}`} />
          <div className="min-w-0 flex-1">
            <div className={dark ? "text-[10px] font-semibold uppercase tracking-wider text-sidebar-primary" : "text-[10px] font-semibold uppercase tracking-wider text-primary"}>
              Peran Aktif
            </div>
            <div className="truncate text-xs font-semibold text-foreground dark:text-sidebar-accent-foreground">
              {currentRole.label} <span className="font-normal opacity-60">· {currentRole.scope}</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          aria-label="Keluar dari Ekosistem"
          title="Keluar dari Ekosistem"
          onClick={handleLogout}
          className={dark ? "rounded-lg p-2 text-sidebar-foreground hover:bg-sidebar-accent" : "rounded-lg border p-2 text-muted-foreground hover:bg-muted"}
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={
          dark
            ? "flex w-full items-center gap-2.5 rounded-lg bg-sidebar-accent px-3 py-2 text-left text-sidebar-accent-foreground transition hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-sidebar-primary"
            : "flex max-w-[200px] sm:max-w-xs items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-left text-sm shadow-xs transition hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary"
        }
      >
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${groupDotColor}`} />
        <div className="min-w-0 flex-1">
          <div className={dark ? "text-[10px] font-semibold uppercase tracking-wider text-sidebar-primary" : "text-[10px] font-semibold uppercase tracking-wider text-primary"}>
            Konteks Aktif
          </div>
          <div className="truncate text-xs sm:text-sm font-semibold text-foreground dark:text-sidebar-accent-foreground">
            {currentRole.label} <span className="opacity-60 font-normal">· {currentRole.scope}</span>
          </div>
        </div>
        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80" align="start">
        <DropdownMenuLabel className="text-xs font-bold text-muted-foreground">Pilih Lingkup Kerja & Peran</DropdownMenuLabel>
        {isAdminTester && (
          <DropdownMenuLabel className="text-xs text-primary">
            Pengujian Admin · {allowedRoleEntries.length} Peran Aktif
            <span className="mt-1 block font-normal text-muted-foreground">Izin akun admin tetap berlaku.</span>
          </DropdownMenuLabel>
        )}
        <DropdownMenuSeparator />
        {groups.map((g) => {
          const groupRoles = allowedRoleEntries.filter((key) => roles[key].group === g);
          if (groupRoles.length === 0) return null;

          return (
            <div key={g}>
              <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <span className={`h-1.5 w-1.5 rounded-full ${getGroupColor(g)}`} />
                {g}
              </div>
              {groupRoles.map((k) => (
                <DropdownMenuItem
                  key={k}
                  onClick={() => {
                    setRole(k);
                    void navigate({ to: "/app" });
                  }}
                  className="flex items-start gap-2.5 py-2 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm">{roles[k].label}</div>
                    <div className="truncate text-xs text-muted-foreground">{roles[k].scope}</div>
                  </div>
                  {k === role && <Check className="mt-1 h-4 w-4 text-emerald-600 shrink-0" />}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
            </div>
          );
        })}
        <DropdownMenuItem asChild>
          <Link to="/app/settings" className="flex items-center gap-2 py-2 cursor-pointer">
            <Settings className="h-4 w-4 text-muted-foreground" /> Pengaturan & Keamanan Akun
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link
            to="/"
            onClick={(event) => {
              event.preventDefault();
              handleLogout();
            }}
            className="flex items-center gap-2 py-2 text-destructive cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Keluar dari Ekosistem
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { role, assignedRoles, setRole, userName, userInitials } = useRole();
  const nav = roles[role].inactive ? [] : navByRole[role];
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!roles[role].inactive) return;
    const activeRole = assignedRoles.find((assignedRole) => !roles[assignedRole].inactive);
    if (activeRole) setRole(activeRole);
  }, [assignedRoles, role, setRole]);

  const isCapped = nav.length > 5;
  const primaryNav = isCapped ? nav.slice(0, 4) : nav;
  const overflowNav = isCapped ? nav.slice(4) : [];

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-sidebar p-4 text-sidebar-foreground md:flex">
        <Link to="/" className="mb-6 px-1"><BrandMark light /></Link>
        <ContextSwitcher dark />
        <nav className="mt-6 flex flex-col gap-1 overflow-y-auto pr-1">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/app" }}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground min-h-[44px]"
            >
              <n.icon className="h-4 w-4 shrink-0" /> {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-lg border border-sidebar-border p-3 text-xs text-sidebar-foreground/70">
          <div className="font-semibold text-sidebar-foreground">{roles[role].scope}</div>
          Satu Football ID · banyak peran. Akses otomatis mengikuti izin & cakupan.
        </div>
      </aside>

      <div className="min-w-0 pb-24 md:pb-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur md:px-8">
          <div className="md:hidden"><BrandMark /></div>
          <div className="hidden text-sm text-muted-foreground md:block">
            Selamat datang kembali,{" "}
            <span className="font-semibold text-foreground">{userName || roles[role].label}</span>
          </div>
          <div className="flex items-center gap-2">
            <GlobalSearchTrigger />
            <div className="md:hidden"><ContextSwitcher /></div>
            <Link to="/app/inbox" aria-label="Notifikasi & Inbox" className="relative rounded-full border bg-card p-2 min-h-[44px] min-w-[44px] flex items-center justify-center">
              <Bell className="h-4 w-4" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent animate-pulse" />
            </Link>
            <div
              title={userName || roles[role].label}
              className="hidden h-9 w-9 select-none place-items-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground md:grid"
            >
              {userInitials || "ID"}
            </div>
          </div>
        </header>
        <FieldConnectionBar />
        <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>

      <nav
        aria-label="Navigasi Utama Mobile"
        className="fixed inset-x-0 bottom-0 z-30 grid border-t bg-card/95 backdrop-blur md:hidden shadow-lg"
        style={{ gridTemplateColumns: `repeat(${isCapped ? 5 : primaryNav.length}, minmax(0, 1fr))` }}
      >
        {primaryNav.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            activeOptions={{ exact: n.to === "/app" }}
            className="flex flex-col items-center justify-center gap-1 py-1.5 min-h-[48px] text-[10px] font-medium text-muted-foreground transition data-[status=active]:text-primary data-[status=active]:font-semibold"
          >
            <n.icon className="h-5 w-5 shrink-0" />
            <span className="truncate max-w-[64px] text-center leading-tight">{n.label}</span>
          </Link>
        ))}

        {isCapped && (
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Buka Menu Lainnya"
                className="flex flex-col items-center justify-center gap-1 py-1.5 min-h-[48px] text-[10px] font-medium text-muted-foreground transition hover:text-foreground active:scale-95"
              >
                <MoreHorizontal className="h-5 w-5 shrink-0" />
                <span className="truncate max-w-[64px] text-center leading-tight">Lainnya</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-2xl px-4 pb-8 pt-6 max-h-[85vh] overflow-y-auto">
              <SheetHeader className="text-left mb-4">
                <SheetTitle className="flex items-center justify-between text-base">
                  <span>Menu Tambahan</span>
                  <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {roles[role].label}
                  </span>
                </SheetTitle>
                <SheetDescription className="text-xs">
                  Akses fitur pelengkap untuk lingkup <strong>{roles[role].scope}</strong>
                </SheetDescription>
              </SheetHeader>

              <div className="grid gap-1.5">
                {overflowNav.map((n) => (
                  <Link
                    key={n.to}
                    to={n.to}
                    activeOptions={{ exact: n.to === "/app" }}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center justify-between rounded-xl border bg-card p-3 text-sm font-medium transition hover:bg-muted/60 active:bg-muted min-h-[48px] data-[status=active]:border-primary/40 data-[status=active]:bg-primary/5 data-[status=active]:text-primary"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <n.icon className="h-5 w-5" />
                      </div>
                      <span>{n.label}</span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-2">
                <Link
                  to="/app/settings"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-lg border bg-muted/40 py-2.5 text-xs font-semibold hover:bg-muted min-h-[44px]"
                >
                  <Settings className="h-4 w-4" /> Pengaturan
                </Link>
                <Link
                  to="/app/inbox"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-lg border bg-muted/40 py-2.5 text-xs font-semibold hover:bg-muted min-h-[44px]"
                >
                  <Inbox className="h-4 w-4" /> Log & Inbox
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        )}
      </nav>
    </div>
  );
}
