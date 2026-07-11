import { useLocation } from "react-router-dom";
import { Search, Menu, ChevronRight } from "lucide-react";
import { breadcrumbMap } from "../../lib/nav";
import { useSidebar } from "./sidebar-context";

export function TopBar() {
  const { pathname } = useLocation();
  const { setOpen } = useSidebar();
  // 取一级 path 段，例如 /knowledge/12 -> knowledge
  const seg = pathname.split("/").filter(Boolean)[0] ?? "dashboard";
  const currentLabel = breadcrumbMap[seg] ?? "仪表盘";

  return (
    <header
      className="flex items-center justify-between shrink-0 sticky top-0 z-10 px-4 sm:px-6 py-3"
      style={{
        background: "var(--background)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <nav className="flex items-center gap-2 min-w-0" aria-label="Breadcrumb">
        <button
          onClick={() => setOpen(true)}
          className="md:hidden inline-flex items-center justify-center shrink-0 mr-1"
          style={{ color: "var(--foreground)" }}
          aria-label="打开菜单"
        >
          <Menu size={20} strokeWidth={1.75} />
        </button>
        <a
          href="/dashboard"
          className="truncate"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 13,
            color: "var(--muted-foreground)",
            textDecoration: "none",
          }}
        >
          首页
        </a>
        <ChevronRight
          className="shrink-0"
          size={14}
          strokeWidth={1.75}
          style={{ color: "var(--muted-foreground)", opacity: 0.5 }}
        />
        <span
          className="truncate"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 13,
            color: "var(--foreground)",
            fontWeight: 500,
          }}
        >
          {currentLabel}
        </span>
      </nav>
      <div className="flex items-center gap-4 shrink-0">
        <div className="relative hidden sm:block">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 shrink-0"
            size={16}
            strokeWidth={1.75}
            style={{ color: "var(--muted-foreground)" }}
          />
          <input
            type="text"
            placeholder="搜索..."
            className="pl-9 pr-3 py-2 outline-none transition-colors duration-150"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              width: 220,
              borderRadius: "var(--radius-sm)",
              background: "var(--card)",
              color: "var(--foreground)",
              border: "1px solid transparent",
            }}
          />
        </div>
        <div
          className="flex items-center justify-center shrink-0 cursor-pointer"
          style={{
            width: 32,
            height: 32,
            borderRadius: "var(--radius-full)",
            background: "var(--primary)",
            color: "var(--primary-foreground)",
            fontFamily: "var(--font-sans)",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          P
        </div>
      </div>
    </header>
  );
}
