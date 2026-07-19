import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { MobileNav } from "./MobileNav";

export function DashboardLayout() {
  return (
    <div className="flex min-h-screen">
      {/* 桌面端固定侧边栏 */}
      <div className="hidden md:block">
        <Sidebar />
      </div>
      {/* 移动端抽屉 */}
      <MobileNav />
      {/* 主区域 */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        <TopBar />
        <main
          className="flex-1 min-w-0 animate-fade-up"
          style={{ padding: "24px 16px", background: "var(--background)" }}
        >
          <div className="sm:px-4 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
