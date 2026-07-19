import { NavLink } from "react-router-dom";
import { navItems } from "../../lib/nav";
import { useSidebar } from "./sidebar-context";

export function Sidebar() {
  const { setOpen } = useSidebar();
  return (
    <aside
      className="flex flex-col shrink-0 h-screen sticky top-0"
      style={{
        width: 240,
        background: "var(--sidebar)",
        borderRight: "1px solid var(--sidebar-border)",
      }}
    >
      <div className="flex items-center gap-3 px-5 py-5 shrink-0">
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
          className="truncate"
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
      <nav className="flex-1 overflow-y-auto px-3 pb-4" style={{ scrollbarWidth: "thin" }}>
        <ul className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.key}>
                <NavLink
                  to={item.path}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-150 cursor-pointer btn-press ${
                      isActive ? "active" : ""
                    }`
                  }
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
  );
}
