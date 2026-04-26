"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { NAV_ITEMS } from "@/lib/constants/navigation";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

// The 4 main tabs shown in the bottom bar (excluding "更多")
const MAIN_TABS = NAV_ITEMS.slice(0, 4);

// The remaining items shown in the "更多" sheet
const MORE_ITEMS = NAV_ITEMS.slice(4);

export function MobileNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-black/[0.06] bg-white/90 backdrop-blur-xl md:hidden">
        <div className="flex items-center justify-around h-full px-2">
          {MAIN_TABS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-xs transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-5" />
                <span className="truncate max-w-[4rem]">{item.label}</span>
              </Link>
            );
          })}

          {/* 更多 button */}
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger
              render={
                <button
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-xs transition-colors",
                    MORE_ITEMS.some((item) => isActive(item.href))
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                />
              }
            >
                <MoreHorizontal className="size-5" />
                <span>更多</span>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-xl">
              <SheetHeader>
                <SheetTitle>更多功能</SheetTitle>
              </SheetHeader>
              <nav className="grid grid-cols-2 gap-2 p-4">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors",
                        active
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      <Icon className="size-5 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </>
  );
}
