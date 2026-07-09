import { Menu, Plus, Search, Bell } from "lucide-react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { useSidebar } from "./sidebar-context";

/* 仅移动端顶栏（含汉堡菜单） */
function MobileBar() {
  const { openSidebar } = useSidebar();
  return (
    <div className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 h-14 border-b border-border bg-[rgba(3,3,3,0.92)] backdrop-blur-md">
      <button
        onClick={openSidebar}
        className="inline-flex w-10 h-10 items-center justify-center bg-muted text-foreground"
        style={{ borderRadius: "var(--radius)" }}
        aria-label="打开菜单"
      >
        <Menu style={{ width: 18, height: 18 }} />
      </button>
      <span className="font-heading text-sm uppercase tracking-[0.18em]">
        Motion Fit
      </span>
      <button
        className="inline-flex w-10 h-10 items-center justify-center bg-primary text-primary-foreground"
        style={{ borderRadius: "var(--radius)" }}
        aria-label="新建"
      >
        <Plus style={{ width: 18, height: 18 }} />
      </button>
    </div>
  );
}

export function DashboardLayout() {
  return (
    <div className="grid min-h-screen md:grid-cols-[260px_minmax(0,1fr)]">
      <Sidebar />
      <div className="flex flex-col min-w-0">
        <MobileBar />
        <Outlet />
      </div>
    </div>
  );
}

/* 通用顶部操作条（搜索 + 通知 + 新建）— 桌面端 */
export function TopActions() {
  return (
    <div className="flex items-center gap-3">
      <div
        className="hidden lg:flex items-center gap-2 h-10 px-3 min-w-[240px] border border-border bg-input"
        style={{ borderRadius: "var(--radius)" }}
      >
        <Search style={{ width: 16, height: 16, color: "var(--muted-foreground)" }} />
        <input
          type="text"
          placeholder="搜索文章、话题或平台..."
          className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground min-w-0"
        />
      </div>
      <button
        className="inline-flex w-10 h-10 items-center justify-center bg-muted border border-transparent text-foreground btn-press"
        style={{ borderRadius: "var(--radius)" }}
        aria-label="通知"
      >
        <Bell style={{ width: 18, height: 18 }} />
      </button>
      <button
        className="inline-flex items-center justify-center gap-2 min-h-10 px-4 bg-primary border border-primary text-primary-foreground btn-press uppercase tracking-[0.08em] text-xs font-heading"
        style={{ borderRadius: "var(--radius)" }}
      >
        <Plus style={{ width: 16, height: 16 }} />
        <span>新建文章</span>
      </button>
    </div>
  );
}
