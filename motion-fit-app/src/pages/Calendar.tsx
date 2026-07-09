import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { PageHeading, Button } from "../components/ui/primitives";

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

// 2026年7月：1号是周三。上月剩余 29,30；下月 1,2
type Cell = { day: number | string; thisMonth: boolean; events?: { color: string }[] };

const CELLS: Cell[] = [
  { day: 29, thisMonth: false },
  { day: 30, thisMonth: false },
  { day: 1, thisMonth: true },
  { day: 2, thisMonth: true },
  { day: 3, thisMonth: true },
  { day: 4, thisMonth: true, events: [{ color: "var(--chart-3)" }] },
  { day: 5, thisMonth: true },
  { day: 6, thisMonth: true },
  { day: 7, thisMonth: true },
  { day: 8, thisMonth: true, events: [{ color: "var(--primary)" }] },
  { day: 9, thisMonth: true },
  { day: 10, thisMonth: true },
  { day: 11, thisMonth: true, events: [{ color: "var(--chart-1)" }, { color: "var(--chart-2)" }] },
  { day: 12, thisMonth: true },
  { day: 13, thisMonth: true },
  { day: 14, thisMonth: true },
  { day: 15, thisMonth: true },
  { day: 16, thisMonth: true },
  { day: 17, thisMonth: true },
  { day: 18, thisMonth: true },
  { day: 19, thisMonth: true },
  { day: 20, thisMonth: true },
  { day: 21, thisMonth: true },
  { day: 22, thisMonth: true },
  { day: 23, thisMonth: true },
  { day: 24, thisMonth: true },
  { day: 25, thisMonth: true },
  { day: 26, thisMonth: true },
  { day: 27, thisMonth: true },
  { day: 28, thisMonth: true },
  { day: 29, thisMonth: true },
  { day: 30, thisMonth: true },
  { day: 31, thisMonth: true },
  { day: 1, thisMonth: false },
  { day: 2, thisMonth: false },
];

const UPCOMING = [
  { title: "AI工具测评：Claude vs ChatGPT深度对比", date: "7月8日", platform: "微信", color: "var(--chart-1)" },
  { title: "小白用AI写周报，领导看呆了", date: "7月10日", platform: "头条", color: "var(--chart-2)" },
  { title: "5个让你效率翻倍的AI提示词", date: "7月11日", platform: "知乎", color: "var(--chart-3)" },
  { title: "我花了三个月摸索AI工作流，这是我的总结", date: "7月15日", platform: "微信", color: "var(--chart-1)" },
];

export default function Calendar() {
  const [month, setMonth] = useState("2026年7月");

  return (
    <>
      <PageHeading eyebrow="内容排期" title="排期日历">
        <div className="flex items-center gap-1 h-10 px-2 border border-border">
          <button className="inline-flex w-8 h-8 items-center justify-center text-muted-foreground hover:text-foreground btn-press" aria-label="上月">
            <ChevronLeft style={{ width: 16, height: 16 }} />
          </button>
          <span className="font-heading text-sm px-2 min-w-[88px] text-center">{month}</span>
          <button className="inline-flex w-8 h-8 items-center justify-center text-muted-foreground hover:text-foreground btn-press" aria-label="下月">
            <ChevronRight style={{ width: 16, height: 16 }} />
          </button>
        </div>
        <Button variant="primary" size="md">
          <Plus style={{ width: 16, height: 16 }} />
          <span>新建排期</span>
        </Button>
      </PageHeading>

      <section className="grid gap-4 p-4 md:p-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        {/* 月历 */}
        <article className="border border-border bg-card p-4" style={{ borderRadius: "var(--radius)" }}>
          <div className="grid grid-cols-7 gap-px">
            {WEEKDAYS.map((w) => (
              <div key={w} className="eyebrow text-center py-2">{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-px">
            {CELLS.map((c, i) => (
              <div
                key={i}
                className="min-h-[72px] md:min-h-[88px] p-2 border border-border/60 flex flex-col"
                style={{ opacity: c.thisMonth ? 1 : 0.3, background: c.thisMonth ? "transparent" : "var(--muted)" }}
              >
                <span className={`text-sm ${c.thisMonth ? "text-foreground" : "text-muted-foreground"}`}>{c.day}</span>
                {c.events && (
                  <div className="flex gap-1 mt-auto flex-wrap">
                    {c.events.map((e, j) => (
                      <span key={j} className="w-2 h-2" style={{ background: e.color }} />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </article>

        {/* 即将发布 */}
        <aside className="border border-border bg-card p-4" style={{ borderRadius: "var(--radius)" }}>
          <div className="eyebrow pb-3" style={{ borderBottom: "1px solid var(--border)" }}>即将发布</div>
          <div className="grid gap-3 mt-3">
            {UPCOMING.map((u) => (
              <div key={u.title} className="p-3 border border-border grid gap-1">
                <span className="text-[13px] leading-snug">{u.title}</span>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">{u.date}</span>
                  <span
                    className="inline-flex items-center min-h-[20px] px-2 text-[10px] uppercase"
                    style={{ borderRadius: "var(--radius)", background: `color-mix(in srgb, ${u.color} 18%, transparent)`, color: u.color }}
                  >
                    {u.platform}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </section>
    </>
  );
}
