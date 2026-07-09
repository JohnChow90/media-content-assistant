import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Eye } from "lucide-react";
import { PageHeading, Button } from "../components/ui/primitives";

type Item = {
  title: string;
  category: string;
  summary: string;
  date: string;
  reads: string;
  id: number;
};

const ITEMS: Item[] = [
  { id: 1, title: "公众号标题写作的10个套路", category: "写作技巧", summary: "标题决定了80%的打开率。分享我在实践中总结出来的10个高频标题模板，每个都附带了实际案例和适用场景分析。", date: "2026-07-05", reads: "1,240" },
  { id: 2, title: "如何用数据指导内容选题", category: "数据分析", summary: "别再凭感觉选题了。用后台数据找出高互动内容模式，建立自己的选题数据模型，让每篇文章都有数据支撑。", date: "2026-07-03", reads: "986" },
  { id: 3, title: "多平台内容分发的差异化策略", category: "运营策略", summary: "一稿多投不等于一稿多发。不同平台有不同的用户偏好和算法逻辑，如何高效改编一篇文章适配多个平台。", date: "2026-06-28", reads: "756" },
  { id: 4, title: "公众号原创标识与版权规则详解", category: "平台规则", summary: "原创标识的申请条件、保护机制、以及侵权投诉的完整流程。避免踩坑，保护自己的内容权益。", date: "2026-06-25", reads: "1,032" },
  { id: 5, title: "公众号涨粉实操手册", category: "运营策略", summary: "从0到1300粉丝的真实路径，包含裂变活动设计、互推技巧、以及我踩过的所有坑。", date: "2026-06-20", reads: "2,158" },
  { id: 6, title: "AI辅助写作的正确姿势", category: "写作技巧", summary: "AI不是代写工具，而是效率放大器。分享我如何用AI完成选题、大纲、润色三个环节的高效工作流。", date: "2026-06-15", reads: "1,876" },
];

const TABS = ["全部", "写作技巧", "数据分析", "运营策略", "平台规则"];

export default function Knowledge() {
  const [tab, setTab] = useState("全部");
  const list = tab === "全部" ? ITEMS : ITEMS.filter((i) => i.category === tab);

  return (
    <>
      <PageHeading eyebrow="知识库" title="运营宝典">
        <Button variant="primary" size="md">
          <Plus style={{ width: 16, height: 16 }} />
          <span>新建知识</span>
        </Button>
      </PageHeading>

      <section className="grid gap-4 p-4 md:p-6">
        {/* 分类 Tabs */}
        <div className="flex items-center gap-2 flex-wrap" style={{ borderBottom: "1px solid var(--border)" }}>
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="btn-press inline-flex items-center min-h-9 px-3 text-xs uppercase tracking-wide font-heading"
              style={{
                borderRadius: "var(--radius)",
                background: tab === t ? "var(--primary)" : "transparent",
                border: tab === t ? "1px solid var(--primary)" : "1px solid var(--border)",
                color: tab === t ? "var(--primary-foreground)" : "var(--foreground)",
                marginBottom: "-1px",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* 卡片栅格 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((it, i) => (
            <Link
              key={it.id}
              to={`/knowledge/${it.id}`}
              className="border border-border bg-card p-5 grid gap-3 hover:bg-accent transition-colors animate-fade-up"
              style={{ borderRadius: "var(--radius)", animationDelay: `${i * 0.04}s` }}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-heading leading-snug">{it.title}</h3>
                <span className="inline-flex items-center min-h-6 px-2 bg-muted border border-border text-[10px] uppercase text-muted-foreground shrink-0" style={{ borderRadius: "var(--radius)" }}>
                  {it.category}
                </span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">{it.summary}</p>
              <div className="flex items-center justify-between gap-2 mt-auto pt-2" style={{ borderTop: "1px solid var(--border)" }}>
                <span className="text-[11px] text-muted-foreground">{it.date}</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Eye style={{ width: 12, height: 12 }} />
                  {it.reads}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
