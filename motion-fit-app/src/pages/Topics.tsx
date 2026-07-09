import { useState } from "react";
import { Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeading, Button } from "../components/ui/primitives";

type Status = "已发布" | "草稿" | "已归档";
type Priority = "高" | "中" | "低";

type TopicRow = {
  title: string;
  status: Status;
  priority: Priority;
  platforms: string[];
  date: string;
};

const ROWS: TopicRow[] = [
  { title: "AI 工具测评合集 — Cursor vs Copilot 深度对比", status: "已发布", priority: "高", platforms: ["微信", "头条"], date: "2026-07-05" },
  { title: "职场小白用 AI 写周报的实操指南", status: "草稿", priority: "高", platforms: ["微信"], date: "2026-07-04" },
  { title: "用 AI 做 PPT 不翻车的五个关键步骤", status: "已发布", priority: "中", platforms: ["微信", "知乎"], date: "2026-07-03" },
  { title: "公众号数据复盘 — 六月阅读量下降原因分析", status: "草稿", priority: "中", platforms: ["微信"], date: "2026-07-02" },
  { title: "AI 编程入门避坑实录 — 小白也能看懂", status: "已归档", priority: "低", platforms: ["微信", "知乎"], date: "2026-06-28" },
  { title: "如何用 AI 快速生成公众号封面图", status: "草稿", priority: "中", platforms: ["微信"], date: "2026-06-25" },
];

function StatusBadge({ s }: { s: Status }) {
  const map: Record<Status, string> = {
    已发布: "border-primary text-primary bg-[rgba(0,255,133,0.1)]",
    草稿: "border-border text-muted-foreground bg-muted",
    已归档: "border-border text-muted-foreground bg-muted",
  };
  return (
    <span className={`inline-flex items-center min-h-6 px-2 border text-[10px] uppercase ${map[s]}`} style={{ borderRadius: "var(--radius)" }}>
      {s}
    </span>
  );
}

function PriorityBadge({ p }: { p: Priority }) {
  const map: Record<Priority, string> = {
    高: "border-destructive text-destructive bg-[rgba(239,68,68,0.15)]",
    中: "border-ring text-ring bg-[rgba(0,255,133,0.08)]",
    低: "border-border text-muted-foreground bg-muted",
  };
  return (
    <span className={`inline-flex items-center min-h-6 px-2 border text-[10px] uppercase ${map[p]}`} style={{ borderRadius: "var(--radius)" }}>
      {p}
    </span>
  );
}

export default function Topics() {
  const [status, setStatus] = useState("全部状态");
  const [priority, setPriority] = useState("全部优先级");
  const [q, setQ] = useState("");

  const filtered = ROWS.filter(
    (r) =>
      (status === "全部状态" || r.status === status) &&
      (priority === "全部优先级" || r.priority === priority) &&
      r.title.includes(q)
  );

  return (
    <>
      <PageHeading eyebrow="内容规划" title="选题规划">
        <Button variant="primary" size="md">
          <Plus style={{ width: 16, height: 16 }} />
          <span>新建选题</span>
        </Button>
      </PageHeading>

      <section className="grid gap-4 p-4 md:p-6">
        {/* 筛选栏 */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 px-3 bg-input border border-border text-sm text-foreground outline-none"
            style={{ borderRadius: "var(--radius)" }}
          >
            <option>全部状态</option>
            <option>草稿</option>
            <option>已发布</option>
            <option>已归档</option>
          </select>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="h-10 px-3 bg-input border border-border text-sm text-foreground outline-none"
            style={{ borderRadius: "var(--radius)" }}
          >
            <option>全部优先级</option>
            <option>高</option>
            <option>中</option>
            <option>低</option>
          </select>
          <div className="flex items-center gap-2 h-10 px-3 min-w-[200px] bg-input border border-border flex-1" style={{ borderRadius: "var(--radius)" }}>
            <Search style={{ width: 16, height: 16, color: "var(--muted-foreground)" }} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜索选题..."
              className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground min-w-0"
            />
          </div>
          <span className="text-xs text-muted-foreground ml-auto">共 {filtered.length} 条选题</span>
        </div>

        {/* 表格 */}
        <div className="border border-border bg-card overflow-x-auto" style={{ borderRadius: "var(--radius)" }}>
          <table className="w-full border-collapse min-w-[760px]">
            <thead>
              <tr>
                {["标题", "状态", "优先级", "平台", "创建时间", "操作"].map((h, i) => (
                  <th key={h} className={`eyebrow p-3 border-b border-border ${i === 5 ? "text-right" : "text-left"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.title} className="row-hover transition-colors">
                  <td className="p-3 border-b border-border text-[13px]">{r.title}</td>
                  <td className="p-3 border-b border-border"><StatusBadge s={r.status} /></td>
                  <td className="p-3 border-b border-border"><PriorityBadge p={r.priority} /></td>
                  <td className="p-3 border-b border-border">
                    <div className="flex items-center gap-1 flex-wrap">
                      {r.platforms.map((p) => (
                        <span key={p} className="inline-flex items-center min-h-[22px] px-2 bg-muted border border-border text-[10px] uppercase text-muted-foreground" style={{ borderRadius: "var(--radius)" }}>
                          {p}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-3 border-b border-border text-[13px] text-muted-foreground">{r.date}</td>
                  <td className="p-3 border-b border-border text-right">
                    <div className="inline-flex items-center gap-1">
                      <button className="inline-flex w-8 h-8 items-center justify-center text-muted-foreground hover:text-foreground btn-press" aria-label="编辑">
                        <Pencil style={{ width: 14, height: 14 }} />
                      </button>
                      <button className="inline-flex w-8 h-8 items-center justify-center text-muted-foreground hover:text-destructive btn-press" aria-label="删除">
                        <Trash2 style={{ width: 14, height: 14 }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 分页 */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs text-muted-foreground">
            显示 1-{filtered.length} / 共 {filtered.length} 条
          </span>
          <div className="flex items-center gap-1">
            <button disabled className="inline-flex w-8 h-8 items-center justify-center border border-border text-muted-foreground opacity-50 cursor-not-allowed" style={{ borderRadius: "var(--radius)" }}>
              <ChevronLeft style={{ width: 14, height: 14 }} />
            </button>
            <button className="inline-flex w-8 h-8 items-center justify-center bg-primary border border-primary text-primary-foreground text-xs font-heading" style={{ borderRadius: "var(--radius)" }}>
              1
            </button>
            <button disabled className="inline-flex w-8 h-8 items-center justify-center border border-border text-muted-foreground opacity-50 cursor-not-allowed" style={{ borderRadius: "var(--radius)" }}>
              <ChevronRight style={{ width: 14, height: 14 }} />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
