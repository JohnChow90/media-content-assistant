"use client";

import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

const PATH_NAME_MAP: Record<string, string> = {
  dashboard: "仪表盘",
  "hot-topics": "热点追踪",
  topics: "选题规划",
  calendar: "排期日历",
  knowledge: "运营宝典",
  "platform-rules": "平台规则",
  settings: "系统设置",
};

interface BreadcrumbNavProps {
  pathname: string;
}

export function BreadcrumbNav({ pathname }: BreadcrumbNavProps) {
  const segments = pathname.split("/").filter(Boolean);

  return (
    <nav aria-label="面包屑导航" className="flex items-center gap-1 text-sm text-muted-foreground">
      <Link
        href="/dashboard"
        className="flex items-center hover:text-foreground transition-colors"
      >
        <Home className="size-4" />
      </Link>

      {segments.map((segment, index) => {
        const href = "/" + segments.slice(0, index + 1).join("/");
        const displayName = PATH_NAME_MAP[segment] || segment;
        const isLast = index === segments.length - 1;

        return (
          <span key={href} className="flex items-center gap-1">
            <ChevronRight className="size-3.5 text-muted-foreground/60" />
            {isLast ? (
              <span className="font-medium text-foreground">{displayName}</span>
            ) : (
              <Link
                href={href}
                className="hover:text-foreground transition-colors"
              >
                {displayName}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
