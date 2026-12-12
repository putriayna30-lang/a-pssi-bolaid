import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import type { RoleKey } from "@/lib/boladid-data";
import { supabase } from "@/integrations/supabase/client";
import { activeAssignedRoles, canSelectRole } from "@/lib/role-access";

interface RoleContextType {
  role: RoleKey;
  setRole: (r: RoleKey) => void;
  refreshRoles: (preferredRole?: RoleKey) => Promise<void>;
  assignedRoles: RoleKey[];
  isLoadingRoles: boolean;
  userEmail: string | null;
  userName: string | null;
  userInitials: string;
  logout: () => Promise<void>;
}

export function extractInitials(name: string | null | undefined): string {
  if (!name || !name.trim()) return "ID";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? "ID").toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

function nameFromSession(session: Session): string | null {
  const metadata = session.user.user_metadata ?? {};
  const metadataName = typeof metadata["full_name"] === "string" ? metadata["full_name"].trim() : "";
  const organizationName = typeof metadata["org_name"] === "string" ? metadata["org_name"].trim() : "";
  return metadataName || organizationName || session.user.email?.split("@")[0] || null;
}

const Ctx = createContext<RoleContextType>({
  role: "player",
  setRole: () => {},
  refreshRoles: async () => {},
  assignedRoles: [],
  isLoadingRoles: true,
  userEmail: null,
  userName: null,
  userInitials: "ID",
  logout: async () => {},
});

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<RoleKey>("player");
  const [assignedRoles, setAssignedRoles] = useState<RoleKey[]>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userInitials, setUserInitials] = useState("ID");
  const rolesRequestId = useRef(0);

  useEffect(() => {
    let active = true;

    const syncSession = async (session: Session | null) => {
      const currentRequestId = ++rolesRequestId.current;
      setUserEmail(session?.user.email ?? null);

      if (!session) {
        setAssignedRoles([]);
        setRoleState("player");
        setUserName(null);
        setUserInitials("ID");
        setIsLoadingRoles(false);
        return;
      }

      setIsLoadingRoles(true);
      let rolesFromDb: RoleKey[] = [];
      let resolvedName = nameFromSession(session);
      try {
        const [
          { data: rolesData, error: rolesError },
          { data: profileData },
        ] = await Promise.all([
          supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", session.user.id)
            .eq("is_active", true),
          supabase
            .from("profiles")
            .select("full_name")
            .eq("user_id", session.user.id)
            .maybeSingle(),
        ]);
        if (!rolesError && rolesData) rolesFromDb = rolesData.map((row) => row.role as RoleKey);
        if (typeof profileData?.full_name === "string" && profileData.full_name.trim()) {
          resolvedName = profileData.full_name.trim();
        }
      } catch {
        rolesFromDb = [];
      }

      if (!active || currentRequestId !== rolesRequestId.current) return;

      const nextRoles = activeAssignedRoles(rolesFromDb);
      setAssignedRoles(nextRoles);
      setUserName(resolvedName);
      setUserInitials(extractInitials(resolvedName || session.user.email));
      if (nextRoles.length > 0) {
        const defaultRole = nextRoles[0];
        setRoleState((currentRole) =>
          nextRoles.includes(currentRole) ? currentRole : defaultRole ?? "player",
        );
      } else {
        setRoleState("player");
      }
      setIsLoadingRoles(false);
    };

    void supabase.auth.getSession()
      .then(({ data }) => syncSession(data.session))
      .catch(() => syncSession(null));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncSession(session);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const refreshRoles = async (preferredRole?: RoleKey) => {
    const currentRequestId = ++rolesRequestId.current;
    setIsLoadingRoles(true);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData.session;
      const email = session?.user.email ?? null;
      setUserEmail(email);

      if (!session) {
        setAssignedRoles([]);
        setRoleState("player");
        setUserName(null);
        setUserInitials("ID");
        return;
      }

      let resolvedName = nameFromSession(session);
      const [
        { data: rolesData, error: rolesError },
        { data: profileData },
      ] = await Promise.all([
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .eq("is_active", true),
        supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", session.user.id)
          .maybeSingle(),
      ]);

      if (currentRequestId !== rolesRequestId.current) return;

      if (typeof profileData?.full_name === "string" && profileData.full_name.trim()) {
        resolvedName = profileData.full_name.trim();
      }
      const rolesFromDb = activeAssignedRoles(rolesError ? [] : (rolesData ?? []).map((row) => row.role as RoleKey));
      setAssignedRoles(rolesFromDb);
      setUserName(resolvedName);
      setUserInitials(extractInitials(resolvedName || email));
      setRoleState((currentRole) => {
        if (preferredRole && rolesFromDb.includes(preferredRole)) return preferredRole;
        if (rolesFromDb.includes(currentRole)) return currentRole;
        return rolesFromDb[0] ?? "player";
      });
    } catch {
      if (currentRequestId !== rolesRequestId.current) return;
      setAssignedRoles([]);
      setRoleState("player");
      setUserName(null);
      setUserInitials("ID");
    } finally {
      if (currentRequestId === rolesRequestId.current) setIsLoadingRoles(false);
    }
  };

  const setRole = (r: RoleKey) => {
    if (!canSelectRole(assignedRoles, r)) return;
    setRoleState(r);
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUserEmail(null);
    setUserName(null);
    setUserInitials("ID");
    setAssignedRoles([]);
    setRoleState("player");
  };

  return (
    <Ctx.Provider
      value={{ role, setRole, refreshRoles, assignedRoles, isLoadingRoles, userEmail, userName, userInitials, logout }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useRole = () => useContext(Ctx);
