import { Plus, Search, Bell } from "lucide-react";
import { PageHeading, Button } from "../components/ui/primitives";

const KPIS = [
  { label: "总阅读量", value: "12,580", delta: "+12.5%", period: "近7日" },
  { label: "新增粉丝", value: "386", delta: "+8.3%", period: "近7日" },
  { label: "发布文章", value: "24", delta: "+5.2%", period: "近7日" },
  { label: "互动总量", value: "1,024", delta: "+15.7%", period: "近7日" },
];

const DAYS = [
  { day: "周一", a: 65, b: 45, c: 30 },
  { day: "周二", a: 78, b: 55, c: 40 },
  { day: "周三", a: 52, b: 40, c: 28 },
  { day: "周四", a: 92, b: 60, c: 48 },
  { day: "周五", a: 85, b: 68, c: 35 },
  { day: "周六", a: 70, b: 50, c: 55 },
  { day: "周日", a: 58, b: 42, c: 22 },
];

const HOT_TOPICS = [
  { title: "AI写作工具测评", heat: 98, meta: "昨日搜索量 2.3K，相关文章互动率 15.2%" },
  { title: "职场效率提升", heat: 87, meta: "昨日搜索量 1.8K，相关文章互动率 12.8%" },
  { title: "公众号运营技巧", heat: 76, meta: "昨日搜索量 1.2K，相关文章互动率 10.5%" },
  { title: "自媒体变现方法", heat: 72, meta: "昨日搜索量 960，相关文章互动率 9.1%" },
];

const PLATFORMS = [
  { name: "微信公众号", reads: "8,240", fans: "2,847", status: "活跃", tone: "primary" as const },
  { name: "今日头条", reads: "3,120", fans: "1,256", status: "活跃", tone: "primary" as const },
  { name: "知乎", reads: "1,220", fans: "486", status: "增长中", tone: "chart1" as const },
  { name: "小红书", reads: "960", fans: "312", status: "待更新", tone: "muted" as const },
];

const ARTICLES = [
  { title: "AI写作工具横评：五款主流工具实测", meta: "微信公众号 · 2小时前 · 阅读 1,240" },
  { title: "用AI做周报：职场人必备的效率技巧", meta: "今日头条 · 5小时前 · 阅读 876" },
  { title: "公众号涨粉实录：从0到1000的踩坑之路", meta: "知乎 · 1天前 · 阅读 654" },
  { title: "深度测评：Claude vs GPT-4o 实际体验对比", meta: "微信公众号 · 2天前 · 阅读 2,180" },
];

function TopActions() {
  return (
    <div className="flex items-center gap-3">
      <div
        className="hidden lg:flex items-center gap-2 h-10 px-3 min-w-[240px] border border-border bg-input"
        style={{ borderRadius: "var(--radius)" }}
      >
        <Search style={{ width: 16, height: 16, color: "var(--muted-foreground)" }} />
        <input
          type="text"
          placeholder="搜索文章、话题或平台..."
          className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground min-w-0"
        />
      </div>
      <button
        className="inline-flex w-10 h-10 items-center justify-center bg-muted border border-transparent text-foreground btn-press"
        style={{ borderRadius: "var(--radius)" }}
        aria-label="通知"
      >
        <Bell style={{ width: 18, height: 18 }} />
      </button>
      <Button variant="primary" size="md">
        <Plus style={{ width: 16, height: 16 }} />
        <span>新建文章</span>
      </Button>
    </div>
  );
}

export default function Dashboard() {
  return (
    <>
      <PageHeading eyebrow="内容运营管理" title="数据总览">
        <TopActions />
      </PageHeading>

      <section className="grid gap-6 p-4 md:p-6">
        {/* KPI 卡片 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {KPIS.map((k) => (
            <article
              key={k.label}
              className="border border-border bg-card p-4 grid gap-3 min-h-[140px]"
              style={{ borderRadius: "var(--radius)" }}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="eyebrow">{k.label}</span>
                <span className="px-2 py-1 border border-border bg-muted text-[10px] uppercase text-muted-foreground">
                  {k.period}
                </span>
              </div>
              <div className="font-heading text-4xl leading-none tabular-nums">{k.value}</div>
              <div className="flex items-center justify-between gap-2 mt-auto">
                <span className="text-primary text-xs">{k.delta}</span>
                <span className="text-xs text-muted-foreground">较上周</span>
              </div>
            </article>
          ))}
        </div>

        {/* 趋势图 + 热门话题 */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)]">
          <article className="border border-border bg-card p-4" style={{ borderRadius: "var(--radius)" }}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="eyebrow">运营趋势</span>
                <h2 className="font-heading text-lg mt-0.5">数据走势</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" size="sm">7天</Button>
                <Button variant="muted" size="sm">30天</Button>
                <Button variant="muted" size="sm">90天</Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 mt-3">
              {[
                { c: "var(--chart-1)", l: "阅读量" },
                { c: "var(--chart-2)", l: "互动数" },
                { c: "var(--chart-3)", l: "粉丝增长" },
              ].map((s) => (
                <span key={s.l} className="eyebrow inline-flex items-center">
                  <span className="inline-block w-2.5 h-2.5 mr-1.5" style={{ background: s.c }} />
                  {s.l}
                </span>
              ))}
            </div>
            {/* 柱状图 */}
            <div
              className="grid items-end mt-4 gap-3"
              style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))", height: 220, paddingTop: 16, borderBottom: "1px solid var(--border)", position: "relative" }}
            >
              <div className="absolute inset-0 grid pointer-events-none" style={{ gridTemplateRows: "repeat(4, 1fr)" }}>
                <div style={{ borderBottom: "1px solid var(--border)", opacity: 0.4 }} />
                <div style={{ borderBottom: "1px solid var(--border)", opacity: 0.4 }} />
                <div style={{ borderBottom: "1px solid var(--border)", opacity: 0.4 }} />
                <div />
              </div>
              {DAYS.map((d, i) => (
                <div key={d.day} className="grid gap-2 justify-items-center" style={{ zIndex: 1 }}>
                  <div className="w-full flex items-end" style={{ height: 184, gap: 2 }}>
                    <div className="animate-bar" style={{ width: "33%", background: "var(--chart-1)", border: "1px solid rgba(255,255,255,0.05)", height: `${d.a}%`, animationDelay: `${i * 0.05}s` }} />
                    <div className="animate-bar" style={{ width: "33%", background: "var(--chart-2)", border: "1px solid rgba(255,255,255,0.05)", height: `${d.b}%`, animationDelay: `${i * 0.05 + 0.1}s` }} />
                    <div className="animate-bar" style={{ width: "33%", background: "var(--chart-3)", border: "1px solid rgba(255,255,255,0.05)", height: `${d.c}%`, animationDelay: `${i * 0.05 + 0.2}s` }} />
                  </div>
                  <span className="eyebrow">{d.day}</span>
                </div>
              ))}
            </div>
          </article>

          {/* 热门话题 */}
          <article className="border border-border bg-card p-4" style={{ borderRadius: "var(--radius)" }}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="eyebrow">热点发现</span>
                <h2 className="font-heading text-lg mt-0.5">热门话题</h2>
              </div>
              <Button variant="outline" size="sm">更多</Button>
            </div>
            <div className="grid gap-3 mt-4">
              {HOT_TOPICS.map((t) => (
                <div key={t.title} className="p-3 border border-border bg-muted grid gap-1">
                  <div className="flex items-center justify-between">
                    <strong className="text-[13px]">{t.title}</strong>
                    <span className="text-[10px] uppercase text-chart-1">热度 {t.heat}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{t.meta}</span>
                </div>
              ))}
            </div>
          </article>
        </div>

        {/* 平台对比 + 近期文章 */}
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="border border-border bg-card p-4" style={{ borderRadius: "var(--radius)" }}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="eyebrow">平台数据</span>
                <h2 className="font-heading text-lg mt-0.5">平台对比</h2>
              </div>
              <Button variant="outline" size="sm">导出</Button>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse min-w-[420px]">
                <thead>
                  <tr>
                    {["平台", "阅读量", "粉丝", "状态"].map((h) => (
                      <th key={h} className="eyebrow text-left p-2.5 border-t border-border">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PLATFORMS.map((p) => (
                    <tr key={p.name} className="row-hover transition-colors">
                      <td className="p-2.5 border-t border-border text-[13px]">{p.name}</td>
                      <td className="p-2.5 border-t border-border text-[13px]">{p.reads}</td>
                      <td className="p-2.5 border-t border-border text-[13px]">{p.fans}</td>
                      <td className="p-2.5 border-t border-border">
                        <span
                          className="inline-flex items-center min-h-6 px-2 border text-[10px] uppercase"
                          style={{
                            borderRadius: "var(--radius)",
                            background: p.tone === "primary" ? "rgba(0,255,133,0.1)" : p.tone === "chart1" ? "rgba(214,255,10,0.08)" : "var(--muted)",
                            borderColor: p.tone === "primary" ? "var(--primary)" : p.tone === "chart1" ? "var(--chart-1)" : "var(--border)",
                            color: p.tone === "primary" ? "var(--primary)" : p.tone === "chart1" ? "var(--chart-1)" : "var(--muted-foreground)",
                          }}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article className="border border-border bg-card p-4" style={{ borderRadius: "var(--radius)" }}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="eyebrow">内容动态</span>
                <h2 className="font-heading text-lg mt-0.5">近期文章</h2>
              </div>
              <Button variant="outline" size="sm">全部</Button>
            </div>
            <div className="grid gap-3 mt-4">
              {ARTICLES.map((a) => (
                <div key={a.title} className="grid gap-3 items-center p-3 border border-border bg-muted" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
                  <div className="grid gap-1 min-w-0">
                    <strong className="text-[13px] truncate">{a.title}</strong>
                    <span className="text-[11px] text-muted-foreground truncate">{a.meta}</span>
                  </div>
                  <Button variant="outline" size="sm">查看</Button>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
