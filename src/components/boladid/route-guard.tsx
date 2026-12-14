import type { ReactNode } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { roles } from "@/lib/boladid-data";
import { useRole } from "./role-context";
import { roleRoutePermissions, rolesForRoute } from "@/lib/role-access";

export function RouteAccessGuard({ children }: { children: ReactNode }) {
  const { role, assignedRoles, setRole, isLoadingRoles, roleContextError } = useRole();
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname.replace(/\/+$/, "") || "/";

  if (isLoadingRoles) {
    return (
      <div className="grid min-h-[50vh] place-items-center p-6 text-sm text-muted-foreground" role="status">
        Memuat konteks peran...
      </div>
    );
  }

  if (roleContextError) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-center">
        <ShieldAlert className="mb-4 h-10 w-10 text-destructive" />
        <h2 className="text-xl font-bold">Konteks Peran Tidak Dapat Diverifikasi</h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{roleContextError}</p>
        <Button className="mt-6 gap-2" onClick={() => window.location.reload()}>
          <RefreshCw className="h-4 w-4" /> Muat Ulang Sesi
        </Button>
      </div>
    );
  }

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
    const candidateRoles = rolesForRoute(assignedRoles, currentPath).filter((key) => key !== role);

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
          {candidateRoles.map((candidateRole) => (
            <Button
              key={candidateRole}
              className="gap-2 bg-primary"
              onClick={() => setRole(candidateRole)}
            >
              <RefreshCw className="h-4 w-4" /> Ganti ke Peran {roles[candidateRole]?.label}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}