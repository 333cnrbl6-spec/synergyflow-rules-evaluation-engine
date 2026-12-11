import { createContext, useContext, useEffect, useState } from "react";
import { ROLES } from "@/lib/workbench";

const RoleContext = createContext(null);
const STORAGE_KEY = "sf-spine-002-demo-role";

export function RoleProvider({ children }) {
  const [role, setRoleState] = useState("reviewer");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored && ROLES[stored]) setRoleState(stored);
    } catch {
      /* storage unavailable in this environment */
    }
  }, []);

  const setRole = (next) => {
    if (!ROLES[next]) return;
    setRoleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  };

  return (
    <RoleContext.Provider value={{ role, setRole, meta: ROLES[role] }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used within RoleProvider");
  return ctx;
}