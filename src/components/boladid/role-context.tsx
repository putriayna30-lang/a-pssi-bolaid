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
  logout: () => Promise<void>;
}

const Ctx = createContext<RoleContextType>({
  role: "player",
  setRole: () => {},
  refreshRoles: async () => {},
  assignedRoles: [],
  isLoadingRoles: true,
  userEmail: null,
  logout: async () => {},
});

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<RoleKey>("player");
  const [assignedRoles, setAssignedRoles] = useState<RoleKey[]>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const rolesRequestId = useRef(0);

  useEffect(() => {
    let active = true;

    const syncSession = async (session: Session | null) => {
      const currentRequestId = ++rolesRequestId.current;
      setUserEmail(session?.user.email ?? null);

      if (!session) {
        setAssignedRoles([]);
        setRoleState("player");
        setIsLoadingRoles(false);
        return;
      }

      setIsLoadingRoles(true);
      let rolesFromDb: RoleKey[] = [];
      try {
        const { data, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .eq("is_active", true);
        if (!error) rolesFromDb = (data ?? []).map((row) => row.role as RoleKey);
      } catch {
        rolesFromDb = [];
      }

      if (!active || currentRequestId !== rolesRequestId.current) return;

      const nextRoles = activeAssignedRoles(rolesFromDb);
      setAssignedRoles(nextRoles);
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
      setUserEmail(session?.user.email ?? null);

      if (!session) {
        setAssignedRoles([]);
        setRoleState("player");
        return;
      }

      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("is_active", true);

      if (currentRequestId !== rolesRequestId.current) return;

      const rolesFromDb = activeAssignedRoles(error ? [] : (data ?? []).map((row) => row.role as RoleKey));
      setAssignedRoles(rolesFromDb);
      setRoleState((currentRole) => {
        if (preferredRole && rolesFromDb.includes(preferredRole)) return preferredRole;
        if (rolesFromDb.includes(currentRole)) return currentRole;
        return rolesFromDb[0] ?? "player";
      });
    } catch {
      if (currentRequestId !== rolesRequestId.current) return;
      setAssignedRoles([]);
      setRoleState("player");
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
    setAssignedRoles([]);
    setRoleState("player");
  };

  return (
    <Ctx.Provider
      value={{ role, setRole, refreshRoles, assignedRoles, isLoadingRoles, userEmail, logout }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useRole = () => useContext(Ctx);
