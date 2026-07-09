import { useState } from "react";
import { Plus, Plug, MessageCircle, Newspaper, Globe, HelpCircle, RefreshCw, Link2 } from "lucide-react";
import { PageHeading, Button } from "../components/ui/primitives";
import type { LucideIcon } from "lucide-react";

type Platform = {
  icon: LucideIcon;
  iconColor: string;
  name: string;
  id: string;
  connected: boolean;
  articles: number;
};

const INITIAL: Platform[] = [
  { icon: MessageCircle, iconColor: "var(--chart-1)", name: "微信公众号", id: "wechat", connected: true, articles: 24 },
  { icon: Newspaper, iconColor: "var(--chart-3)", name: "今日头条", id: "toutiao", connected: true, articles: 18 },
  { icon: Globe, iconColor: "var(--chart-2)", name: "百家号", id: "baijiahao", connected: false, articles: 0 },
  { icon: HelpCircle, iconColor: "var(--chart-4)", name: "知乎", id: "zhihu", connected: true, articles: 12 },
];

export default function Distribution() {
  const [platforms, setPlatforms] = useState(INITIAL);

  function toggle(id: string) {
    setPlatforms((prev) =>
      prev.map((p) => (p.id === id ? { ...p, connected: !p.connected, articles: !p.connected ? 0 : p.articles } : p))
    );
  }

  return (
    <>
      <PageHeading eyebrow="内容分发" title="多平台分发" />

      <section className="grid gap-4 p-4 md:p-6">
        {/* 连接新平台卡片 */}
        <article className="border border-border bg-card p-4" style={{ borderRadius: "var(--radius)" }}>
          <div className="grid gap-4 items-center" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 flex items-center justify-center bg-muted shrink-0">
                <Plug className="text-primary" style={{ width: 20, height: 20 }} />
              </div>
              <div className="grid gap-1">
                <h2 className="font-heading text-lg leading-tight">连接新平台</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  通过OAuth授权连接你的自媒体平台账号，实现一键分发和管理。
                </p>
              </div>
            </div>
            <Button variant="primary" size="md">
              <Plus style={{ width: 16, height: 16 }} />
              <span>添加平台</span>
            </Button>
          </div>
        </article>

        {/* 平台卡片栅格 */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {platforms.map((p) => (
            <article
              key={p.id}
              className="border border-border bg-card p-4 grid gap-3 animate-fade-up"
              style={{ borderRadius: "var(--radius)" }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center bg-muted">
                    <p.icon style={{ width: 20, height: 20, color: p.iconColor }} />
                  </div>
                  <div>
                    <h3 className="text-sm font-heading">{p.name}</h3>
                    <span className="text-[11px] text-muted-foreground">{p.id}</span>
                  </div>
                </div>
                <span
                  className="inline-flex items-center min-h-6 px-2 border text-[10px] uppercase"
                  style={{
                    borderRadius: "var(--radius)",
                    borderColor: p.connected ? "var(--primary)" : "var(--border)",
                    color: p.connected ? "var(--primary)" : "var(--muted-foreground)",
                    background: p.connected ? "rgba(0,255,133,0.1)" : "var(--muted)",
                  }}
                >
                  {p.connected ? "已连接" : "未连接"}
                </span>
              </div>
              <div className="pt-3" style={{ borderTop: "1px solid var(--border)" }}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="eyebrow">已分发文章</span>
                    <span className="font-heading text-xl">{p.articles}</span>
                  </div>
                  {p.connected ? (
                    <Button variant="outline" size="sm" onClick={() => toggle(p.id)}>
                      <RefreshCw style={{ width: 12, height: 12 }} />
                      <span>同步</span>
                    </Button>
                  ) : (
                    <Button variant="primary" size="sm" onClick={() => toggle(p.id)}>
                      <Link2 style={{ width: 12, height: 12 }} />
                      <span>连接</span>
                    </Button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
