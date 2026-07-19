import { NavLink } from "react-router-dom";
import { X } from "lucide-react";
import { navItems } from "../../lib/nav";
import { useSidebar } from "./sidebar-context";

export function MobileNav() {
  const { open, setOpen } = useSidebar();
  return (
    <>
      {/* 遮罩 */}
      <div
        onClick={() => setOpen(false)}
        className={`md:hidden fixed inset-0 z-40 sidebar-overlay transition-opacity duration-200 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!open}
      />
      {/* 抽屉 */}
      <aside
        className={`md:hidden fixed left-0 top-0 z-50 h-screen flex flex-col transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          width: 260,
          background: "var(--sidebar)",
          borderRight: "1px solid var(--sidebar-border)",
        }}
      >
        <div className="flex items-center justify-between px-5 py-5 shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center shrink-0"
              style={{
                width: 36,
                height: 36,
                borderRadius: "var(--radius)",
                background: "var(--primary)",
                color: "var(--primary-foreground)",
                fontFamily: "var(--font-display)",
                fontWeight: 500,
                fontSize: 18,
              }}
            >
              C
            </div>
            <span
              style={{
                fontFamily: "var(--font-sans)",
                fontWeight: 600,
                fontSize: 14,
                letterSpacing: "0.06em",
                color: "var(--sidebar-foreground)",
              }}
            >
              CONTENT AI
            </span>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="inline-flex items-center justify-center"
            style={{ color: "var(--sidebar-foreground)" }}
            aria-label="关闭菜单"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key}>
                  <NavLink
                    to={item.path}
                    onClick={() => setOpen(false)}
                    className="group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-150 btn-press"
                    style={({ isActive }) => ({
                      color: isActive ? "var(--primary)" : "var(--muted-foreground)",
                      background: isActive ? "var(--brand-50)" : "transparent",
                    })}
                  >
                    <Icon className="shrink-0" size={20} strokeWidth={1.75} />
                    <span
                      className="truncate"
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 14,
                        fontWeight: 500,
                      }}
                    >
                      {item.label}
                    </span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </>
  );
}
