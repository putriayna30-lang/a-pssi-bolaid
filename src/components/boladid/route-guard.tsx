import type { ReactNode } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { roles, type RoleKey } from "@/lib/boladid-data";
import { useRole } from "./role-context";

const roleRoutePermissions: Record<RoleKey, string[]> = {
  player: ["/app", "/app/football-id", "/app/journey", "/app/passport", "/app/discover", "/app/inbox", "/app/finance", "/app/settings"],
  parent: ["/app", "/app/football-id", "/app/journey", "/app/inbox", "/app/finance", "/app/settings"],
  coach: ["/app", "/app/team", "/app/education", "/app/analytics", "/app/discover", "/app/inbox", "/app/finance", "/app/settings"],
  academy: ["/app", "/app/academy", "/app/team", "/app/competition", "/app/analytics", "/app/finance", "/app/inbox", "/app/settings"],
  competition: ["/app", "/app/competition", "/app/referee", "/app/finance", "/app/inbox", "/app/settings"],
  apssi: ["/app", "/app/review", "/app/education", "/app/analytics", "/app/finance", "/app/inbox", "/app/settings"],
  pssi: ["/app", "/app/review", "/app/education", "/app/competition", "/app/referee", "/app/analytics", "/app/admin", "/app/finance", "/app/inbox", "/app/settings"],
  referee: ["/app", "/app/referee", "/app/inbox", "/app/finance", "/app/settings"],
  scout: ["/app", "/app/scout", "/app/analytics", "/app/discover", "/app/inbox", "/app/settings"],
  club: [],
  admin: ["/app", "/app/admin", "/app/finance", "/app/inbox", "/app/settings"],
};

export function RouteAccessGuard({ children }: { children: ReactNode }) {
  const { role, assignedRoles, setRole } = useRole();
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname.replace(/\/+$/, "") || "/";

  if (currentPath === "/app/club") {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-center">
        <div className="mb-4 rounded-full bg-amber-500/10 p-4 text-amber-600">
          <ShieldAlert className="h-10 w-10" />
        </div>
        <h2 className="font-display text-xl font-bold">Konteks Klub Profesional / EPA Dinonaktifkan</h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Modul Elite Pro Academy dan bursa transfer profesional saat ini dibekukan sementara untuk memprioritaskan tata kelola akar rumput (Grassroots &amp; SSB) A-PSSI.
        </p>
        <Button className="mt-6 gap-2" onClick={() => void navigate({ to: "/app" })}>
          <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
        </Button>
      </div>
    );
  }

  const allowedRoutes = roleRoutePermissions[role];
  if (!allowedRoutes.includes(currentPath)) {
    const candidateRoles = assignedRoles.filter(
      (candidateRole) =>
        candidateRole !== role &&
        !roles[candidateRole].inactive &&
        roleRoutePermissions[candidateRole].includes(currentPath),
    );
    const candidateRole = candidateRoles[0];

    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-center">
        <div className="mb-4 rounded-full bg-destructive/10 p-4 text-destructive">
          <ShieldAlert className="h-10 w-10" />
        </div>
        <h2 className="font-display text-xl font-bold">Akses Modul Dibatasi (RBAC)</h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Peran aktif Anda (<strong className="text-foreground">{roles[role]?.label || role}</strong>) tidak memiliki wewenang untuk membuka modul{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{currentPath}</code>.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button variant="outline" className="gap-2" onClick={() => void navigate({ to: "/app" })}>
            <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda {roles[role]?.label}
          </Button>
          {candidateRole && (
            <Button
              className="gap-2 bg-primary"
              onClick={() => setRole(candidateRole)}
            >
              <RefreshCw className="h-4 w-4" /> Ganti ke Peran {roles[candidateRole]?.label}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}