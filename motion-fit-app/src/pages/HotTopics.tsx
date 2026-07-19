import { useMemo, useState } from "react";
import { Flame, TrendingUp, TrendingDown, Plus, RefreshCw } from "lucide-react";
import { PageHeader, Card, Badge, Button, EmptyState } from "../components/ui/primitives";

type Filter = "全部" | "今日" | "本周" | "本月";

interface Topic {
  id: number;
  title: string;
  summary: string;
  source: string;
  score: number;
  trend: number;
  keywords: string[];
  time: string;
}

const filters: Filter[] = ["全部", "今日", "本周", "本月"];

// 热点原始数据（待接入真实 API，当前为空）
const seedTopics: Topic[] = [];

export default function HotTopics() {
  const [active, setActive] = useState<Filter>("全部");
  const [refreshing, setRefreshing] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  // 基于 seed + refreshVersion 生成带扰动的数据，刷新后热度/趋势会变化
  const topics = useMemo<Topic[]>(() => {
    const jitter = (base: number, range: number) =>
      Math.max(1, base + Math.floor((Math.sin(refreshVersion * 7 + base) * range)));
    return seedTopics.map((t) => ({
      ...t,
      score: jitter(t.score, 6),
      trend: jitter(t.trend, 4) - 2,
    }));
  }, [refreshVersion]);

  const handleRefresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    // 模拟拉取最新热点
    window.setTimeout(() => {
      setRefreshVersion((v) => v + 1);
      setLastRefresh(new Date());
      setRefreshing(false);
    }, 1200);
  };

  const formatRefreshTime = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="热点追踪" description="追踪全网热点，发现内容机会">
        <div className="flex items-center gap-3">
          {lastRefresh && (
            <span
              className="hidden sm:inline whitespace-nowrap"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 12,
                color: "var(--muted-foreground)",
              }}
            >
              上次刷新 {formatRefreshTime(lastRefresh)}
            </span>
          )}
          <Button
            variant="outline"
            size="md"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw
              size={14}
              strokeWidth={1.75}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "刷新中…" : "刷新热点"}
          </Button>
        </div>
      </PageHeader>

      {/* 筛选 tab 按钮组 */}
      <div
        className="flex items-center gap-1 p-1 rounded-lg self-start"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
      >
        {filters.map((f) => {
          const isActive = active === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setActive(f)}
              className="px-3 py-1.5 rounded-md whitespace-nowrap cursor-pointer btn-press"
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
              {f}
            </button>
          );
        })}
      </div>

      {/* 热点卡片列表 */}
      {topics.length === 0 ? (
        <EmptyState
          icon={<Flame size={20} strokeWidth={1.75} />}
          title="暂无热点"
          description="点击刷新获取最新热点，或稍后再试"
        >
          <Button variant="outline" size="md" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw
              size={14}
              strokeWidth={1.75}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "刷新中…" : "刷新热点"}
          </Button>
        </EmptyState>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {topics.map((topic) => (
          <Card key={topic.id} className="p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <h3
                className="truncate min-w-0 flex-1"
                style={{
                  margin: 0,
                  fontFamily: "var(--font-sans)",
                  fontSize: 16,
                  fontWeight: 600,
                  color: "var(--foreground)",
                  lineHeight: 1.3,
                }}
              >
                {topic.title}
              </h3>
              <span
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg whitespace-nowrap"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 12,
                  fontWeight: 600,
                  background: "var(--brand-100)",
                  color: "var(--primary)",
                }}
              >
                <Flame size={12} strokeWidth={1.75} />
                {topic.score}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="neutral">{topic.source}</Badge>
              {topic.trend >= 0 ? (
                <span
                  className="inline-flex items-center gap-1 whitespace-nowrap"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 12,
                    color: "var(--primary)",
                    fontWeight: 500,
                  }}
                >
                  <TrendingUp size={14} strokeWidth={1.75} />+{topic.trend}%
                </span>
              ) : (
                <span
                  className="inline-flex items-center gap-1 whitespace-nowrap"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 12,
                    color: "var(--muted-foreground)",
                    fontWeight: 500,
                  }}
                >
                  <TrendingDown size={14} strokeWidth={1.75} />
                  {topic.trend}%
                </span>
              )}
            </div>

            <p
              className="line-clamp-2"
              style={{
                margin: 0,
                fontFamily: "var(--font-serif)",
                fontSize: 14,
                lineHeight: 1.6,
                color: "var(--muted-foreground)",
              }}
            >
              {topic.summary}
            </p>

            <div className="flex items-center gap-2 flex-wrap">
              {topic.keywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center px-2 py-0.5 rounded-lg whitespace-nowrap"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 11,
                    fontWeight: 500,
                    background: "var(--brand-50)",
                    color: "var(--primary)",
                  }}
                >
                  {kw}
                </span>
              ))}
            </div>

            <div className="flex items-center justify-between mt-auto pt-2">
              <span
                className="whitespace-nowrap"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 12,
                  color: "var(--muted-foreground)",
                }}
              >
                {topic.time}
              </span>
              <Button size="sm" variant="primary">
                <Plus size={14} strokeWidth={1.75} />
                加入选题
              </Button>
            </div>
          </Card>
        ))}
      </div>
      )}
    </div>
  );
}
