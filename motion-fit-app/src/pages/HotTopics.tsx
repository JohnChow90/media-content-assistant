import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { PageHeading, Button } from "../components/ui/primitives";

type Topic = {
  title: string;
  platforms: string[];
  heat: number;
  time: string;
  tracked?: boolean;
};

const INITIAL: Topic[] = [
  { title: "AI写作工具横评：五款主流产品实测对比", platforms: ["微博", "知乎"], heat: 98, time: "2小时前" },
  { title: "职场人如何用AI提升工作效率", platforms: ["抖音", "今日头条"], heat: 92, time: "3小时前" },
  { title: "公众号涨粉实战经验分享", platforms: ["微信", "小红书"], heat: 87, time: "5小时前" },
  { title: "自媒体变现的N种靠谱方式", platforms: ["知乎", "百家号"], heat: 76, time: "8小时前" },
  { title: "Claude vs GPT-4o 深度使用体验对比", platforms: ["微信", "微博"], heat: 72, time: "12小时前" },
  { title: "新手如何从零开始做自媒体账号", platforms: ["抖音", "小红书"], heat: 65, time: "1天前" },
];

export default function HotTopics() {
  const [topics, setTopics] = useState(INITIAL);
  const [refreshing, setRefreshing] = useState(false);

  function track(i: number) {
    setTopics((prev) => prev.map((t, idx) => (idx === i ? { ...t, tracked: !t.tracked } : t)));
  }
  function refresh() {
    setRefreshing(true);
    setTimeout(() => {
      setTopics((prev) =>
        prev.map((t) => ({ ...t, heat: Math.max(40, Math.min(99, t.heat + Math.floor(Math.random() * 11) - 5)) }))
      );
      setRefreshing(false);
    }, 500);
  }

  return (
    <>
      <PageHeading eyebrow="内容发现" title="热点追踪">
        <Button variant="outline" size="md" onClick={refresh}>
          <RefreshCw className={refreshing ? "animate-spin" : ""} style={{ width: 14, height: 14 }} />
          <span>刷新数据</span>
        </Button>
      </PageHeading>

      <section className="grid gap-4 p-4 md:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {topics.map((t, i) => (
            <article
              key={t.title}
              className="border border-border bg-card p-4 grid gap-3 animate-fade-up"
              style={{ borderRadius: "var(--radius)", animationDelay: `${i * 0.05}s` }}
            >
              <h3 className="text-[15px] leading-snug">{t.title}</h3>
              <div className="flex items-center gap-2 flex-wrap">
                {t.platforms.map((p) => (
                  <span
                    key={p}
                    className="inline-flex items-center min-h-[22px] px-2 bg-muted border border-border text-[10px] uppercase text-muted-foreground"
                    style={{ borderRadius: "var(--radius)" }}
                  >
                    {p}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="eyebrow">热度</span>
                  <span className="font-heading text-xl font-bold text-chart-1">{t.heat}</span>
                </div>
                <span className="text-[11px] text-muted-foreground">{t.time}</span>
              </div>
              <Button variant={t.tracked ? "muted" : "primary"} size="sm" onClick={() => track(i)}>
                <Plus style={{ width: 12, height: 12 }} />
                <span>{t.tracked ? "已追踪" : "追踪"}</span>
              </Button>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
