import { useState } from "react";
import { RefreshCw, Search, Edit3, Send, FileText } from "lucide-react";
import { PageHeader, Card, Badge, Button, EmptyState } from "../components/ui/primitives";

type Status = "全部" | "草稿" | "待发布" | "已发布";

interface Draft {
  id: number;
  title: string;
  cover: string;
  updatedAt: string;
  status: Exclude<Status, "全部">;
}

const statusFilters: Status[] = ["全部", "草稿", "待发布", "已发布"];

const statusTone: Record<Exclude<Status, "全部">, "brand" | "neutral" | "success"> = {
  草稿: "brand",
  待发布: "neutral",
  已发布: "success",
};

// 草稿数据（待接入真实 API，当前为空）
const drafts: Draft[] = [];

export default function WechatDrafts() {
  const [status, setStatus] = useState<Status>("全部");
  const [query, setQuery] = useState("");

  const filtered = drafts.filter((d) => {
    const matchStatus = status === "全部" || d.status === status;
    const matchQuery =
      query.trim() === "" || d.title.toLowerCase().includes(query.toLowerCase());
    return matchStatus && matchQuery;
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="微信草稿箱" description="管理微信公众号的文章草稿和发布状态">
        <Button variant="primary">
          <RefreshCw size={16} strokeWidth={1.75} />
          同步草稿
        </Button>
      </PageHeader>

      {/* 筛选：状态 tab + 搜索框 */}
      <div className="flex items-center gap-3 flex-wrap">
        <div
          className="flex items-center gap-1 p-1 rounded-lg"
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
          }}
        >
          {statusFilters.map((s) => {
            const isActive = status === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className="px-3 py-1.5 rounded-md whitespace-nowrap cursor-pointer btn-press"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  fontWeight: 500,
                  background: isActive ? "var(--popover)" : "transparent",
                  color: isActive
                    ? "var(--foreground)"
                    : "var(--muted-foreground)",
                  border: isActive
                    ? "1px solid var(--border)"
                    : "1px solid transparent",
                  boxShadow: isActive ? "var(--shadow-xs)" : "none",
                }}
              >
                {s}
              </button>
            );
          })}
        </div>
        <div
          className="relative flex-1"
          style={{ maxWidth: 320, minWidth: 200 }}
        >
          <Search
            size={14}
            strokeWidth={1.75}
            className="absolute left-3 top-1/2 -translate-y-1/2 shrink-0"
            style={{ color: "var(--muted-foreground)" }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索标题或内容..."
            className="w-full pl-9 pr-3 py-2 outline-none"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              borderRadius: "var(--radius-sm)",
              background: "var(--card)",
              color: "var(--foreground)",
              border: "1px solid var(--border)",
            }}
          />
        </div>
      </div>

      {/* 草稿列表表格 */}
      <Card className="p-5">
        {/* 表头 */}
        <div
          className="hidden md:flex items-center gap-4 px-4 py-3"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <span
            className="shrink-0"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 12,
              fontWeight: 600,
              color: "var(--muted-foreground)",
              letterSpacing: "0.08em",
              width: 56,
            }}
          >
            封面
          </span>
          <span
            className="flex-1 min-w-0"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 12,
              fontWeight: 600,
              color: "var(--muted-foreground)",
              letterSpacing: "0.08em",
            }}
          >
            标题
          </span>
          <span
            className="shrink-0 whitespace-nowrap"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 12,
              fontWeight: 600,
              color: "var(--muted-foreground)",
              letterSpacing: "0.08em",
              width: 150,
            }}
          >
            更新时间
          </span>
          <span
            className="shrink-0 whitespace-nowrap"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 12,
              fontWeight: 600,
              color: "var(--muted-foreground)",
              letterSpacing: "0.08em",
              width: 72,
            }}
          >
            状态
          </span>
          <span
            className="shrink-0 whitespace-nowrap"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 12,
              fontWeight: 600,
              color: "var(--muted-foreground)",
              letterSpacing: "0.08em",
              width: 132,
              textAlign: "right",
            }}
          >
            操作
          </span>
        </div>

        {/* 空状态 */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={<FileText size={20} strokeWidth={1.75} />}
            title="草稿箱为空"
            description="同步微信草稿或新建文章后这里会显示"
          >
            <Button variant="primary">
              <RefreshCw size={16} strokeWidth={1.75} />
              同步草稿
            </Button>
          </EmptyState>
        ) : (
          /* 表格行 */
          filtered.map((draft) => (
            <div
              key={draft.id}
              className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4 px-4 py-3 row-hover"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              {/* 封面缩略图 */}
              <div
                className="shrink-0 flex items-center justify-center"
                style={{
                  width: 56,
                  height: 40,
                  borderRadius: "var(--radius-sm)",
                  background:
                    "linear-gradient(135deg, var(--brand-100) 0%, var(--brand-200) 100%)",
                  color: "var(--brand-700)",
                  fontFamily: "var(--font-display)",
                  fontSize: 13,
                  fontWeight: 500,
                  overflow: "hidden",
                }}
              >
                {draft.cover}
              </div>
              {/* 标题 */}
              <div className="flex-1 min-w-0">
                <p
                  className="truncate"
                  style={{
                    margin: 0,
                    fontFamily: "var(--font-sans)",
                    fontSize: 14,
                    fontWeight: 500,
                    color: "var(--foreground)",
                  }}
                >
                  {draft.title}
                </p>
                <span
                  className="md:hidden inline-block mt-1"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 12,
                    color: "var(--muted-foreground)",
                  }}
                >
                  {draft.updatedAt}
                </span>
              </div>
              {/* 更新时间 */}
              <span
                className="hidden md:block shrink-0 truncate whitespace-nowrap"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  color: "var(--muted-foreground)",
                  width: 150,
                }}
              >
                {draft.updatedAt}
              </span>
              {/* 状态 */}
              <div className="shrink-0" style={{ width: 72 }}>
                <Badge tone={statusTone[draft.status]}>{draft.status}</Badge>
              </div>
              {/* 操作 */}
              <div
                className="shrink-0 flex items-center gap-2 justify-end"
                style={{ width: "auto" }}
              >
                <Button size="sm" variant="outline">
                  <Edit3 size={14} strokeWidth={1.75} />
                  编辑
                </Button>
                {draft.status !== "已发布" && (
                  <Button size="sm" variant="primary">
                    <Send size={14} strokeWidth={1.75} />
                    发布
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
