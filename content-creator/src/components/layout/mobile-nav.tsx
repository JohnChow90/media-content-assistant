"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { NAV_ITEMS, PRO_NAV_ITEMS } from "@/lib/constants/navigation";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const MAIN_TABS = [NAV_ITEMS[0], NAV_ITEMS[1], NAV_ITEMS[2], NAV_ITEMS[7]];
const MORE_ITEMS = NAV_ITEMS.filter((item) => !MAIN_TABS.includes(item));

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
      <nav className="fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-border bg-background md:hidden safe-area-bottom">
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
                <span className="truncate max-w-[4rem] font-medium">{item.label}</span>
              </Link>
            );
          })}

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
                <span className="font-medium">更多</span>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-2xl">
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
                        "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors",
                        active
                          ? "bg-popover text-foreground border border-sidebar-border shadow-xs"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      <Icon className="size-5 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                {/* Pro 升级版入口 */}
                <div className="col-span-2 mt-2 pt-2 border-t border-border">
                  <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                    Pro 升级版
                  </div>
                  {PRO_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMoreOpen(false)}
                        className={cn(
                          "mt-1 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors",
                          active
                            ? "bg-primary/10 text-primary"
                            : "text-foreground hover:bg-muted"
                        )}
                      >
                        <Icon className="size-5 shrink-0" />
                        <span>{item.label}</span>
                        {item.badge && (
                          <span className="ml-auto rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </>
  );
}
