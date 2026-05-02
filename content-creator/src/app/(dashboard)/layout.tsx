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
          "flex flex-col min-h-screen transition-[margin] duration-300 ease-in-out",
          sidebarCollapsed ? "md:ml-[72px]" : "md:ml-56",
          aiPanelOpen && "md:mr-[25vw]"
        )}
      >
        <header className="sticky top-0 z-10">
          <TopBar
            onToggleAI={() => setAiPanelOpen(!aiPanelOpen)}
            sidebarCollapsed={sidebarCollapsed}
            aiPanelOpen={aiPanelOpen}
          />
        </header>

        <main
          className={cn(
            "flex-1 w-full mx-auto p-6 pb-20 md:p-8 lg:p-10 transition-[max-width] duration-300 ease-in-out min-w-0",
            aiPanelOpen ? "max-w-[75vw]" : "max-w-[1400px]"
          )}
        >
          {children}
        </main>
      </div>

      <AIPanel open={aiPanelOpen} onClose={() => setAiPanelOpen(false)} />
      <MobileNav />
    </div>
  );
}
