import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { RoleKey } from "@/lib/boladid-data";
import { supabase } from "@/integrations/supabase/client";

interface RoleContextType {
  role: RoleKey;
  setRole: (r: RoleKey) => void;
  userEmail: string | null;
  logout: () => Promise<void>;
}

const Ctx = createContext<RoleContextType>({
  role: "player",
  setRole: () => {},
  userEmail: null,
  logout: async () => {},
});

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<RoleKey>("player");
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("boladid-role");
    if (saved) setRoleState(saved as RoleKey);

    void supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user?.email ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const setRole = (r: RoleKey) => {
    setRoleState(r);
    window.localStorage.setItem("boladid-role", r);
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUserEmail(null);
  };

  return <Ctx.Provider value={{ role, setRole, userEmail, logout }}>{children}</Ctx.Provider>;
}

export const useRole = () => useContext(Ctx);
