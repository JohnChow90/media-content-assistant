import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  MessageSquare,
  ChevronRight,
  History as HistoryIcon,
  Plus,
  Trash2,
} from "lucide-react";
import { PageHeader, Badge, Button, EmptyState } from "../components/ui/primitives";

interface HistMessage {
  role: "user" | "ai";
  content: string;
}

interface Conversation {
  id: string;
  title: string;
  time: string;
  daysAgo: number;
  model: string;
  msgCount: number;
  preview: string;
  messages: HistMessage[];
}

const TIME_FILTERS = [
  { key: "today", label: "今天", maxDays: 0 },
  { key: "week", label: "本周", maxDays: 7 },
  { key: "month", label: "本月", maxDays: 30 },
] as const;

const CONVERSATIONS: Conversation[] = [];

function ModelBadge({ model }: { model: string }) {
  const tone = model.includes("Claude")
    ? "brand"
    : model.includes("GPT")
    ? "info"
    : "neutral";
  return <Badge tone={tone as "brand" | "info" | "neutral"}>{model}</Badge>;
}

export default function ChatHistory() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filterKey, setFilterKey] =
    useState<(typeof TIME_FILTERS)[number]["key"]>("week");

  const activeFilter = TIME_FILTERS.find((f) => f.key === filterKey)!;
  const filtered = CONVERSATIONS.filter((c) => {
    const matchTime = c.daysAgo <= activeFilter.maxDays;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.preview.toLowerCase().includes(q);
    return matchTime && matchQuery;
  });

  const selected = CONVERSATIONS.find((c) => c.id === selectedId) ?? null;

  return (
    <div>
      <PageHeader title="对话历史" description="查看过往对话记录">
        <Link to="/chat">
          <Button variant="primary" size="sm" type="button">
            <Plus size={16} strokeWidth={1.75} />
            新对话
          </Button>
        </Link>
      </PageHeader>

      <div className="flex flex-col lg:flex-row gap-4">
        {/* 左侧：会话列表 */}
        <div className="w-full lg:w-80 shrink-0 flex flex-col gap-3">
          {/* 搜索框 */}
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 shrink-0"
              size={18}
              strokeWidth={1.75}
              style={{ color: "var(--muted-foreground)" }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索对话内容…"
              className="w-full pl-11 pr-4 py-3 rounded-lg outline-none transition-colors duration-150"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 14,
                background: "var(--card)",
                color: "var(--foreground)",
                border: "1px solid var(--border)",
              }}
            />
          </div>

          {/* 时间筛选 */}
          <div className="flex items-center gap-2">
            {TIME_FILTERS.map((f) => {
              const active = f.key === filterKey;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilterKey(f.key)}
                  className="px-3 py-1.5 rounded-lg transition-colors duration-150 cursor-pointer btn-press"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 12,
                    fontWeight: 500,
                    background: active ? "var(--brand-50)" : "transparent",
                    color: active ? "var(--primary)" : "var(--muted-foreground)",
                    border: `1px solid ${active ? "var(--brand-200)" : "var(--border)"}`,
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* 会话列表 */}
          <div className="flex flex-col gap-3 lg:max-h-[calc(100vh-280px)] lg:overflow-y-auto lg:pr-1">
            {filtered.length === 0 ? (
              <div
                className="rounded-xl"
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                }}
              >
                <EmptyState
                  icon={<MessageSquare size={24} strokeWidth={1.75} />}
                  title="暂无对话历史"
                  description="开始对话后历史记录会出现在这里"
                />
              </div>
            ) : (
              filtered.map((c) => {
                const active = c.id === selectedId;
                return (
                  <article
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className="flex items-start gap-3 p-4 rounded-xl transition-all duration-150 cursor-pointer"
                    style={{
                      background: active ? "var(--brand-50)" : "var(--card)",
                      border: `1px solid ${
                        active ? "var(--brand-200)" : "var(--border)"
                      }`,
                    }}
                  >
                    <div
                      className="flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: "var(--radius-sm)",
                        background: active
                          ? "var(--background)"
                          : "var(--brand-50)",
                      }}
                    >
                      <MessageSquare
                        size={18}
                        strokeWidth={1.75}
                        style={{ color: "var(--primary)" }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3
                        className="truncate"
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 14,
                          fontWeight: 500,
                          color: "var(--foreground)",
                          marginBottom: 4,
                        }}
                      >
                        {c.title}
                      </h3>
                      <p
                        className="line-clamp-2"
                        style={{
                          fontFamily: "var(--font-serif)",
                          fontSize: 12,
                          lineHeight: 1.5,
                          color: "var(--muted-foreground)",
                        }}
                      >
                        {c.preview}
                      </p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span
                          style={{
                            fontFamily: "var(--font-sans)",
                            fontSize: 11,
                            color: "var(--muted-foreground)",
                          }}
                        >
                          {c.time}
                        </span>
                        <ModelBadge model={c.model} />
                        <span
                          className="inline-flex items-center"
                          style={{
                            fontFamily: "var(--font-sans)",
                            fontSize: 11,
                            color: "var(--muted-foreground)",
                          }}
                        >
                          {c.msgCount} 条消息
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      className="shrink-0 mt-2"
                      size={16}
                      strokeWidth={1.75}
                      style={{ color: "var(--muted-foreground)", opacity: 0.5 }}
                    />
                  </article>
                );
              })
            )}
          </div>

          {CONVERSATIONS.length > 0 && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg transition-colors duration-150 cursor-pointer btn-press"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 12,
                  fontWeight: 500,
                  background: "var(--card)",
                  color: "var(--destructive)",
                  border: "1px solid var(--border)",
                }}
              >
                <Trash2 size={15} strokeWidth={1.75} />
                删除全部
              </button>
            </div>
          )}
        </div>

        {/* 右侧：消息回放 */}
        <div
          className="flex-1 min-w-0 rounded-2xl overflow-hidden"
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            minHeight: "calc(100vh - 200px)",
          }}
        >
          {selected ? (
            <div className="flex flex-col h-full">
              {/* 回放头部 */}
              <div
                className="shrink-0 px-5 py-4"
                style={{ borderBottom: "1px solid var(--border)" }}
              >
                <h2
                  className="truncate"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 18,
                    fontWeight: 500,
                    color: "var(--foreground)",
                    marginBottom: 6,
                  }}
                >
                  {selected.title}
                </h2>
                <div className="flex items-center gap-3 flex-wrap">
                  <span
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 12,
                      color: "var(--muted-foreground)",
                    }}
                  >
                    {selected.time}
                  </span>
                  <ModelBadge model={selected.model} />
                  <span
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 12,
                      color: "var(--muted-foreground)",
                    }}
                  >
                    {selected.msgCount} 条消息
                  </span>
                </div>
              </div>

              {/* 回放消息 */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                <div className="max-w-2xl mx-auto flex flex-col gap-6">
                  {selected.messages.map((m, i) =>
                    m.role === "user" ? (
                      <div key={i} className="flex justify-end">
                        <div
                          className="max-w-[70%] rounded-2xl px-5 py-3.5"
                          style={{
                            background: "var(--primary)",
                            color: "var(--primary-foreground)",
                          }}
                        >
                          <span
                            className="block mb-1"
                            style={{
                              fontFamily: "var(--font-sans)",
                              fontSize: 11,
                              opacity: 0.7,
                            }}
                          >
                            你
                          </span>
                          <p
                            className="whitespace-pre-wrap"
                            style={{
                              fontFamily: "var(--font-sans)",
                              fontSize: 14,
                              lineHeight: 1.6,
                              margin: 0,
                            }}
                          >
                            {m.content}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div key={i} className="flex justify-start gap-3">
                        <div
                          className="shrink-0 flex items-center justify-center"
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: "var(--radius-full)",
                            background: "var(--primary)",
                            color: "var(--primary-foreground)",
                            fontFamily: "var(--font-display)",
                            fontSize: 14,
                            fontWeight: 500,
                          }}
                        >
                          C
                        </div>
                        <div
                          className="max-w-[70%] rounded-2xl px-5 py-3.5"
                          style={{
                            background: "var(--background)",
                            color: "var(--card-foreground)",
                            border: "1px solid var(--border)",
                          }}
                        >
                          <span
                            className="block mb-2"
                            style={{
                              fontFamily: "var(--font-sans)",
                              fontSize: 11,
                              color: "var(--muted-foreground)",
                            }}
                          >
                            {selected.model}
                          </span>
                          <p
                            className="whitespace-pre-wrap"
                            style={{
                              fontFamily: "var(--font-serif)",
                              fontSize: 14,
                              lineHeight: 1.7,
                              margin: 0,
                            }}
                          >
                            {m.content}
                          </p>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<HistoryIcon size={24} strokeWidth={1.75} />}
              title="选择一个对话查看详情"
              description="左侧列表展示历史会话，点击任意一条即可回放完整对话内容。"
            />
          )}
        </div>
      </div>
    </div>
  );
}
