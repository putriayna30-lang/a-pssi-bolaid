import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import type { RoleKey } from "@/lib/boladid-data";
import { supabase } from "@/integrations/supabase/client";

interface RoleContextType {
  role: RoleKey;
  setRole: (r: RoleKey) => void;
  assignedRoles: RoleKey[];
  isLoadingRoles: boolean;
  userEmail: string | null;
  logout: () => Promise<void>;
}

const Ctx = createContext<RoleContextType>({
  role: "player",
  setRole: () => {},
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

  useEffect(() => {
    let active = true;
    let requestId = 0;

    const syncSession = async (session: Session | null) => {
      const currentRequestId = ++requestId;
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

      if (!active || currentRequestId !== requestId) return;

      const nextRoles: RoleKey[] = rolesFromDb.length > 0 ? rolesFromDb : ["player"];
      setAssignedRoles(nextRoles);
      if (rolesFromDb.length > 0) {
        const defaultRole = rolesFromDb[0];
        setRoleState((currentRole) =>
          rolesFromDb.includes(currentRole) ? currentRole : defaultRole ?? "player",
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

  const setRole = (r: RoleKey) => {
    if (!assignedRoles.includes(r)) return;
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
    <Ctx.Provider value={{ role, setRole, assignedRoles, isLoadingRoles, userEmail, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export const useRole = () => useContext(Ctx);
