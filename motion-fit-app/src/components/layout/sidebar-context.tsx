import { useState, createContext, useContext, useCallback } from "react";

type SidebarCtx = {
  open: boolean;
  openSidebar: () => void;
  closeSidebar: () => void;
  toggleSidebar: () => void;
};

const Ctx = createContext<SidebarCtx | null>(null);

export function useSidebar() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSidebar must be used within SidebarProvider");
  return v;
}

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const openSidebar = useCallback(() => setOpen(true), []);
  const closeSidebar = useCallback(() => setOpen(false), []);
  const toggleSidebar = useCallback(() => setOpen((o) => !o), []);
  return (
    <Ctx.Provider value={{ open, openSidebar, closeSidebar, toggleSidebar }}>
      {children}
    </Ctx.Provider>
  );
}
