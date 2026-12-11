import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/boladid/app-shell";
import { RouteAccessGuard } from "@/components/boladid/route-guard";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app")({
  component: AuthenticatedApp,
});

function AuthenticatedApp() {
  const navigate = useNavigate();
  const [hasSession, setHasSession] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;

    void supabase.auth.getSession()
      .then(({ data }) => {
        if (!active) return;
        if (!data.session) {
          toast.error("Akses Ditolak", { description: "Silakan masuk terlebih dahulu." });
          void navigate({ to: "/masuk" });
          setHasSession(false);
          return;
        }
        setHasSession(true);
      })
      .catch(() => {
        if (!active) return;
        toast.error("Akses Ditolak", { description: "Silakan masuk terlebih dahulu." });
        void navigate({ to: "/masuk" });
        setHasSession(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  if (!hasSession) return null;

  return (
    <AppShell>
      <RouteAccessGuard>
        <Outlet />
      </RouteAccessGuard>
    </AppShell>
  );
}
