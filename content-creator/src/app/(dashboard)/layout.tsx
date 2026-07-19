"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { ErrorBoundary } from "@/components/shared/error-boundary";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import { PlatformOnboarding } from "@/components/onboarding/platform-onboarding";

const MobileNav = dynamic(
  () => import("@/components/layout/mobile-nav").then((m) => ({ default: m.MobileNav })),
  { ssr: false }
);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, ready, isOnboarded } = useCurrentUser();

  // 已登录但未完成 onboarding（未选主渠道）时弹窗
  const showOnboarding = ready && !!user && !isOnboarded;

  return (
    <div className="min-h-screen bg-background">
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <div
        className={cn(
          "flex flex-col min-h-screen transition-[margin] duration-300 ease-in-out",
          sidebarCollapsed ? "md:ml-[72px]" : "md:ml-56"
        )}
      >
        <header className="sticky top-0 z-10">
          <TopBar sidebarCollapsed={sidebarCollapsed} />
        </header>

        <main className="flex-1 w-full mx-auto p-6 pb-20 md:p-8 lg:p-10 max-w-[1400px]">
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </main>
      </div>

      <MobileNav />

      {/* 首次进入：选择主渠道 */}
      <PlatformOnboarding open={showOnboarding} />
    </div>
  );
}
