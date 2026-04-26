"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { TopBar } from "@/components/layout/top-bar";

const AIPanel = dynamic(
  () => import("@/components/layout/ai-panel").then((m) => ({ default: m.AIPanel })),
  { ssr: false }
);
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
  const [aiPanelOpen, setAiPanelOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <div
        className={cn(
          "flex flex-col min-h-screen transition-all duration-300",
          sidebarCollapsed ? "md:ml-[72px]" : "md:ml-56",
          aiPanelOpen && "md:mr-[380px]"
        )}
      >
        <header className="sticky top-0 z-10">
          <TopBar
            onToggleAI={() => setAiPanelOpen(!aiPanelOpen)}
            sidebarCollapsed={sidebarCollapsed}
          />
        </header>

        <main className="flex-1 max-w-[1400px] w-full mx-auto p-6 pb-20 md:p-8 lg:p-10">{children}</main>
      </div>

      <AIPanel open={aiPanelOpen} onClose={() => setAiPanelOpen(false)} />
      <MobileNav />
    </div>
  );
}
