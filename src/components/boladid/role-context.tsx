import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { RoleKey } from "@/lib/boladid-data";

const Ctx = createContext<{ role: RoleKey; setRole: (r: RoleKey) => void }>({ role: "player", setRole: () => {} });

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<RoleKey>("player");
  useEffect(() => {
    const saved = window.localStorage.getItem("boladid-role");
    if (saved) setRoleState(saved as RoleKey);
  }, []);
  const setRole = (r: RoleKey) => {
    setRoleState(r);
    window.localStorage.setItem("boladid-role", r);
  };
  return <Ctx.Provider value={{ role, setRole }}>{children}</Ctx.Provider>;
}

export const useRole = () => useContext(Ctx);
