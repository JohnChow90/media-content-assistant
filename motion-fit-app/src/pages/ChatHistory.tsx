import { useState } from "react";
import { Trash2 } from "lucide-react";
import { PageHeading, Button } from "../components/ui/primitives";

type Item = { title: string; time: string; count: string };

const ITEMS: Item[] = [
  { title: "帮我分析一下最近AI工具圈的几个热点话题", time: "2026-07-08 14:30", count: "12条" },
  { title: "我上周写的那篇关于Claude的文章数据怎么样", time: "2026-07-07 10:15", count: "8条" },
  { title: "帮我写一篇关于AI写周报的测评文章", time: "2026-07-06 16:42", count: "24条" },
  { title: "微信公众号的标题怎么写更吸引人", time: "2026-07-05 09:20", count: "15条" },
  { title: "头条号和百家号的运营有什么区别", time: "2026-07-04 11:33", count: "6条" },
  { title: "帮我整理一下这个月的选题排期表", time: "2026-07-03 15:08", count: "10条" },
  { title: "这篇文章怎么改标题才能提高打开率", time: "2026-07-02 20:55", count: "18条" },
  { title: "帮我分析一下竞品公众号最近一个月的爆款内容", time: "2026-07-01 08:40", count: "32条" },
];

export default function ChatHistory() {
  const [items, setItems] = useState(ITEMS);
  const [active, setActive] = useState(0);

  return (
    <>
      <PageHeading eyebrow="AI 对话" title="对话记录">
        <Button variant="outline" size="md" onClick={() => setItems([])}>
          <Trash2 style={{ width: 14, height: 14 }} />
          <span>清空历史</span>
        </Button>
      </PageHeading>

      <section className="grid gap-1 p-4 md:p-6 max-w-3xl">
        {items.length === 0 && (
          <div className="border border-border bg-card p-12 text-center" style={{ borderRadius: "var(--radius)" }}>
            <p className="font-heading text-sm uppercase tracking-wider text-muted-foreground">暂无对话记录</p>
          </div>
        )}
        {items.map((it, i) => (
          <div
            key={it.title}
            onClick={() => setActive(i)}
            className="grid gap-1 p-3 cursor-pointer transition-colors hover:bg-accent"
            style={{
              borderRadius: "var(--radius)",
              border: active === i ? "2px solid var(--primary)" : "1px solid var(--border)",
              background: active === i ? "var(--card)" : "transparent",
              gridTemplateColumns: "minmax(0,1fr) auto",
            }}
          >
            <div className="grid gap-1 min-w-0">
              <span className="text-[13px] leading-snug truncate">{it.title}</span>
              <span className="text-[11px] text-muted-foreground">{it.time}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className="inline-flex items-center min-h-6 px-2 text-[10px] uppercase"
                style={{
                  borderRadius: "var(--radius)",
                  background: active === i ? "rgba(0,255,133,0.18)" : "var(--muted)",
                  color: active === i ? "var(--primary)" : "var(--muted-foreground)",
                }}
              >
                {it.count}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setItems((prev) => prev.filter((_, idx) => idx !== i));
                }}
                className="inline-flex w-8 h-8 items-center justify-center text-muted-foreground hover:text-destructive btn-press"
                aria-label="删除"
              >
                <Trash2 style={{ width: 14, height: 14 }} />
              </button>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
