import { useState } from "react";
import { Plus, LayoutGrid, List, Calendar, Inbox } from "lucide-react";
import { PageHeader, Card, Badge, Button, EmptyState } from "../components/ui/primitives";

type Status = "待规划" | "进行中" | "已完成";
type Priority = "高" | "中" | "低";
type ViewMode = "看板" | "列表";

interface Topic {
  id: number;
  title: string;
  description: string;
  priority: Priority;
  platform: string;
  assignee: string;
  dueDate: string;
  status: Status;
}

const columns: { status: Status; dot: string; badgeBg: string; badgeColor: string }[] = [
  { status: "待规划", dot: "var(--muted-foreground)", badgeBg: "var(--muted)", badgeColor: "var(--muted-foreground)" },
  { status: "进行中", dot: "var(--primary)", badgeBg: "var(--brand-100)", badgeColor: "var(--brand-700)" },
  { status: "已完成", dot: "var(--success-500)", badgeBg: "var(--success-100)", badgeColor: "var(--success-700)" },
];

const priorityStyle: Record<Priority, { bg: string; color: string }> = {
  高: { bg: "var(--error-100)", color: "var(--error-600)" },
  中: { bg: "var(--brand-100)", color: "var(--brand-700)" },
  低: { bg: "var(--success-100)", color: "var(--success-700)" },
};

// 选题数据（待接入真实 API，当前为空）
const topics: Topic[] = [];

function Assignee({ name }: { name: string }) {
  return (
    <div
      className="shrink-0 inline-flex items-center justify-center"
      style={{
        width: 24,
        height: 24,
        borderRadius: "var(--radius-full)",
        background: "var(--brand-100)",
        color: "var(--brand-700)",
        fontFamily: "var(--font-sans)",
        fontSize: 11,
        fontWeight: 600,
      }}
    >
      {name}
    </div>
  );
}

function TopicCard({ topic }: { topic: Topic }) {
  const ps = priorityStyle[topic.priority];
  return (
    <div
      className="rounded-xl p-4 cursor-pointer btn-press"
      style={{
        background: "var(--background)",
        border: "1px solid var(--border)",
      }}
    >
      <div className="flex items-center gap-2 mb-2">
        <span
          className="shrink-0 inline-flex items-center justify-center whitespace-nowrap"
          style={{
            minHeight: 24,
            padding: "0 8px",
            borderRadius: "var(--radius-sm)",
            background: ps.bg,
            color: ps.color,
            fontFamily: "var(--font-sans)",
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          {topic.priority}
        </span>
        <span
          className="shrink-0 inline-flex items-center justify-center whitespace-nowrap"
          style={{
            minHeight: 24,
            padding: "0 8px",
            borderRadius: "var(--radius-sm)",
            background: "var(--muted)",
            color: "var(--muted-foreground)",
            fontFamily: "var(--font-sans)",
            fontSize: 11,
            fontWeight: 500,
          }}
        >
          {topic.platform}
        </span>
      </div>
      <h3
        className="truncate mb-2"
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: 14,
          fontWeight: 600,
          color: "var(--foreground)",
        }}
      >
        {topic.title}
      </h3>
      <p
        className="line-clamp-2 mb-3"
        style={{
          fontFamily: "var(--font-serif)",
          fontSize: 13,
          color: "var(--muted-foreground)",
          lineHeight: 1.5,
        }}
      >
        {topic.description}
      </p>
      <div className="flex items-center justify-between">
        <Assignee name={topic.assignee} />
        <span
          className="inline-flex items-center gap-1 whitespace-nowrap"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 12,
            color: "var(--muted-foreground)",
          }}
        >
          <Calendar size={12} strokeWidth={1.75} />
          {topic.dueDate}
        </span>
      </div>
    </div>
  );
}

export default function Topics() {
  const [view, setView] = useState<ViewMode>("看板");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="选题规划" description="管理和追踪公众号选题的整个生命周期">
        <Button variant="primary">
          <Plus size={16} strokeWidth={1.75} />
          新建选题
        </Button>
      </PageHeader>

      {/* 视图切换 */}
      <div
        className="flex items-center gap-1 p-1 rounded-lg self-start"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
      >
        {(["看板", "列表"] as ViewMode[]).map((v) => {
          const isActive = view === v;
          return (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md whitespace-nowrap cursor-pointer btn-press"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                fontWeight: 500,
                background: isActive ? "var(--popover)" : "transparent",
                color: isActive
                  ? "var(--foreground)"
                  : "var(--muted-foreground)",
                border: isActive ? "1px solid var(--border)" : "1px solid transparent",
                boxShadow: isActive ? "var(--shadow-xs)" : "none",
              }}
            >
              {v === "看板" ? (
                <LayoutGrid size={14} strokeWidth={1.75} />
              ) : (
                <List size={14} strokeWidth={1.75} />
              )}
              {v}
            </button>
          );
        })}
      </div>

      {view === "看板" ? (
        /* 看板视图 */
        <div
          className="flex gap-6 overflow-x-auto pb-4"
          style={{ minHeight: 500 }}
        >
          {columns.map((col) => {
            const items = topics.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                className="shrink-0 flex-1 min-w-[280px] flex flex-col rounded-xl p-4"
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div
                      className="shrink-0"
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "var(--radius-full)",
                        background: col.dot,
                      }}
                    />
                    <h2
                      className="truncate"
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 15,
                        fontWeight: 600,
                        color: "var(--foreground)",
                      }}
                    >
                      {col.status}
                    </h2>
                    <span
                      className="shrink-0 inline-flex items-center justify-center"
                      style={{
                        minWidth: 24,
                        height: 24,
                        padding: "0 6px",
                        borderRadius: "var(--radius-full)",
                        background: col.badgeBg,
                        fontFamily: "var(--font-sans)",
                        fontSize: 12,
                        fontWeight: 600,
                        color: col.badgeColor,
                      }}
                    >
                      {items.length}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-3 flex-1">
                  {items.length === 0 ? (
                    <div
                      className="flex items-center justify-center flex-1 py-8"
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 12,
                        color: "var(--muted-foreground)",
                      }}
                    >
                      暂无选题
                    </div>
                  ) : (
                    items.map((topic) => (
                      <TopicCard key={topic.id} topic={topic} />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* 列表视图 */
        <Card className="p-5">
          <div
            className="flex items-center gap-4 px-4 py-3"
            style={{ borderBottom: "1px solid var(--border)" }}
          >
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
              选题标题
            </span>
            <span
              className="shrink-0 whitespace-nowrap"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 12,
                fontWeight: 600,
                color: "var(--muted-foreground)",
                letterSpacing: "0.08em",
                width: 56,
              }}
            >
              优先级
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
                width: 64,
              }}
            >
              负责人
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
              截止
            </span>
          </div>
          {topics.length === 0 ? (
            <EmptyState
              icon={<Inbox size={20} strokeWidth={1.75} />}
              title="暂无选题"
              description="点击新建选题开始规划"
            />
          ) : (
            topics.map((topic) => {
            const ps = priorityStyle[topic.priority];
            return (
              <div
                key={topic.id}
                className="flex items-center gap-4 px-4 py-3 row-hover"
                style={{ borderBottom: "1px solid var(--border)" }}
              >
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
                    {topic.title}
                  </p>
                </div>
                <span
                  className="shrink-0 inline-flex items-center justify-center whitespace-nowrap"
                  style={{
                    minHeight: 24,
                    padding: "0 8px",
                    borderRadius: "var(--radius-sm)",
                    background: ps.bg,
                    color: ps.color,
                    fontFamily: "var(--font-sans)",
                    fontSize: 11,
                    fontWeight: 600,
                    width: 56,
                  }}
                >
                  {topic.priority}
                </span>
                <div className="shrink-0" style={{ width: 72 }}>
                  <Badge tone={topic.status === "已完成" ? "success" : topic.status === "进行中" ? "brand" : "neutral"}>
                    {topic.status}
                  </Badge>
                </div>
                <div className="shrink-0" style={{ width: 64 }}>
                  <Assignee name={topic.assignee} />
                </div>
                <span
                  className="shrink-0 whitespace-nowrap"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 13,
                    color: "var(--muted-foreground)",
                    width: 72,
                  }}
                >
                  {topic.dueDate}
                </span>
              </div>
            );
          })
          )}
        </Card>
      )}
    </div>
  );
}
