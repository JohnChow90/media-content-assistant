import { NavLink, useLocation } from "react-router-dom";
import { PanelLeftClose, X, type LucideIcon } from "lucide-react";
import { NAV_GROUPS } from "../../lib/nav";
import { useSidebar } from "./sidebar-context";

function NavButton({
  to,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  to: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className="btn-press flex items-center gap-3 w-full min-h-12 px-3 text-[13px] uppercase tracking-wide font-heading"
      style={{
        background: active ? "var(--sidebar-primary)" : "transparent",
        border: active
          ? "1px solid var(--sidebar-primary)"
          : "1px solid var(--sidebar-border)",
        color: active
          ? "var(--sidebar-primary-foreground)"
          : "var(--sidebar-foreground)",
        borderRadius: "var(--radius)",
      }}
    >
      <Icon style={{ width: 18, height: 18 }} />
      <span>{label}</span>
    </NavLink>
  );
}

export function Sidebar() {
  const { open, closeSidebar } = useSidebar();
  const { pathname } = useLocation();

  return (
    <>
      {/* 移动端遮罩 */}
      {open && (
        <div
          className="sidebar-overlay fixed inset-0 z-40 md:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside
        className={`fixed md:sticky top-0 z-50 md:z-auto h-screen md:h-screen w-[260px] shrink-0 flex flex-col p-5 transition-transform duration-200 ${
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
        style={{
          background: "var(--sidebar)",
          borderRight: "1px solid var(--sidebar-border)",
        }}
      >
        {/* Brand */}
        <div className="flex items-center justify-between gap-3">
          <div className="grid gap-0.5">
            <span className="font-heading text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              内容运营系统
            </span>
            <span className="font-heading text-xl leading-none">Motion Fit</span>
          </div>
          <button
            onClick={closeSidebar}
            className="hidden md:inline-flex w-10 h-10 items-center justify-center bg-muted border border-transparent text-foreground btn-press"
            style={{ borderRadius: "var(--radius)" }}
            aria-label="收起侧边栏"
          >
            <PanelLeftClose style={{ width: 18, height: 18 }} />
          </button>
          <button
            onClick={closeSidebar}
            className="md:hidden inline-flex w-10 h-10 items-center justify-center bg-muted text-foreground"
            style={{ borderRadius: "var(--radius)" }}
            aria-label="关闭菜单"
          >
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        {/* 导航分组 */}
        <nav className="grid gap-2 mt-5 overflow-y-auto no-scrollbar" aria-label="主导航">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="grid gap-1">
              <span className="font-heading text-[10px] uppercase tracking-[0.14em] text-muted-foreground px-3">
                {group.label}
              </span>
              {group.items.map((item) => (
                <NavButton
                  key={item.key}
                  to={item.to}
                  label={item.label}
                  icon={item.icon}
                  active={pathname.startsWith(item.to)}
                  onClick={closeSidebar}
                />
              ))}
            </div>
          ))}
        </nav>

        {/* 底部数据 */}
        <div className="mt-auto pt-4" style={{ borderTop: "1px solid var(--sidebar-border)" }}>
          <span className="font-heading text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            活跃粉丝
          </span>
          <div className="text-2xl text-primary font-heading">2,847</div>
          <span className="text-xs text-muted-foreground">较昨日 +12</span>
        </div>
      </aside>
    </>
  );
}
