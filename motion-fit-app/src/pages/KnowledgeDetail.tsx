import { Link } from "react-router-dom";
import { ChevronRight, User, Calendar as CalIcon, Eye } from "lucide-react";

const SECTIONS = [
  {
    h: "一、数字标题法：用具体数字抓住注意力",
    p: "在公众号运营中，标题是决定打开率的第一个关键因素。经过大量实践，我发现带有具体数字的标题，打开率普遍比普通标题高出30%以上。数字能让读者瞬间感知到内容的「含金量」，比如「5个方法」「3步搞定」。但要注意数字的合理性，超过15反而会让人觉得信息过载。",
  },
  {
    h: "二、反差对比法：制造认知冲突",
    p: "人脑天生对「反差」和「冲突」信息更加敏感。比如「月薪3千的我，用AI做到了月入过万」这种反差，会让人忍不住想点进去看个究竟。但反差不能是虚假的，标题党骗进来留不住读者，取关就是分分钟的事。",
  },
  {
    h: "三、场景代入法：让读者看到自己",
    p: "最好的标题，是让读者一眼就觉得自己就是文章的主角。比如「每天写周报写到崩溃的你，一定要看这篇」这种场景化表达。用「你」这个字，加上具体痛点场景，让读者觉得「这就是在说我」。",
  },
];

const RELATED = [
  { t: "公众号开头3种写法对比", r: "2,156 次阅读" },
  { t: "如何用AI辅助选题策划", r: "1,893 次阅读" },
  { t: "公众号排版避坑指南", r: "1,567 次阅读" },
];

const TAGS = ["写作技巧", "标题优化", "公众号运营", "内容创作", "数据增长"];

export default function KnowledgeDetail() {
  return (
    <>
      <div className="px-4 md:px-6 pt-5">
        {/* 面包屑 */}
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground flex-wrap">
          <Link to="/knowledge" className="hover:text-foreground transition-colors">运营宝典</Link>
          <ChevronRight style={{ width: 14, height: 14 }} />
          <span>写作技巧</span>
          <ChevronRight style={{ width: 14, height: 14 }} />
          <span className="text-foreground">微信公众号标题写作技巧10则</span>
        </nav>
      </div>

      <section className="grid gap-4 p-4 md:p-6 lg:grid-cols-[minmax(0,1fr)_240px]">
        {/* 文章正文 */}
        <article className="border border-border bg-card p-6 md:p-8" style={{ borderRadius: "var(--radius)" }}>
          <h1 className="font-heading text-2xl font-bold leading-tight mb-4">微信公众号标题写作技巧10则</h1>
          <div
            className="flex items-center gap-4 flex-wrap pb-4 mb-6 text-xs text-muted-foreground"
            style={{ borderBottom: "1px solid var(--border)" }}
          >
            <span className="inline-flex items-center gap-1.5">
              <User style={{ width: 14, height: 14 }} />
              平野先生
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalIcon style={{ width: 14, height: 14 }} />
              2026-06-28
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Eye style={{ width: 14, height: 14 }} />
              3,842 次阅读
            </span>
          </div>
          <div className="grid gap-6">
            {SECTIONS.map((s) => (
              <div key={s.h} className="grid gap-3">
                <h2 className="font-heading text-lg leading-snug">{s.h}</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.p}</p>
              </div>
            ))}
          </div>
        </article>

        {/* 右侧栏 */}
        <aside className="grid gap-4">
          <div className="border border-border bg-card p-4" style={{ borderRadius: "var(--radius)" }}>
            <div className="eyebrow pb-3" style={{ borderBottom: "1px solid var(--border)" }}>相关文章</div>
            <div className="grid gap-2 mt-3">
              {RELATED.map((r) => (
                <Link key={r.t} to="#" className="grid gap-1 p-2 border border-border hover:bg-accent transition-colors" style={{ borderRadius: "var(--radius)" }}>
                  <span className="text-[13px] leading-snug">{r.t}</span>
                  <span className="text-[11px] text-muted-foreground">{r.r}</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="border border-border bg-card p-4" style={{ borderRadius: "var(--radius)" }}>
            <div className="eyebrow pb-3" style={{ borderBottom: "1px solid var(--border)" }}>分类标签</div>
            <div className="flex items-center gap-2 flex-wrap mt-3">
              {TAGS.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center min-h-7 px-2.5 bg-input border border-border text-[11px]"
                  style={{ borderRadius: "var(--radius)" }}
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </>
  );
}
