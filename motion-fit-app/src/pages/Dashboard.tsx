import { FileText, Send, Clock, Eye, Flame, Inbox } from "lucide-react";
import { PageHeader, Card, EmptyState } from "../components/ui/primitives";

/* KPI 统计卡数据（待接入真实 API） */
const kpis = [
  { label: "总文章数", value: "0", Icon: FileText },
  { label: "本周发布", value: "0", Icon: Send },
  { label: "待发布", value: "0", Icon: Clock },
  { label: "阅读总量", value: "0", Icon: Eye },
];

/* 热点预览数据（待接入真实 API） */
const hotPreview: { title: string; score: number }[] = [];

/* 最近文章数据（待接入真实 API） */
const recentArticles: {
  title: string;
  status: string;
  date: string;
  bg: string;
  color: string;
}[] = [];

export default function Dashboard() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="仪表盘" />

      {/* KPI 统计卡 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, Icon }) => (
          <Card key={label} className="flex items-start gap-3 p-5">
            <div
              className="shrink-0 flex items-center justify-center"
              style={{
                width: 40,
                height: 40,
                borderRadius: "var(--radius)",
                background: "var(--brand-50)",
                color: "var(--primary)",
              }}
            >
              <Icon size={20} strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className="truncate"
                style={{
                  margin: "0 0 4px 0",
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  fontWeight: 500,
                  color: "var(--muted-foreground)",
                }}
              >
                {label}
              </p>
              <p
                className="truncate"
                style={{
                  margin: 0,
                  fontFamily: "var(--font-display)",
                  fontSize: 28,
                  fontWeight: 400,
                  color: "var(--foreground)",
                  lineHeight: 1.1,
                  whiteSpace: "nowrap",
                }}
              >
                {value}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {/* 趋势概览 + 热点预览 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 趋势概览图表 */}
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2
              className="truncate"
              style={{
                margin: 0,
                fontFamily: "var(--font-sans)",
                fontSize: 16,
                fontWeight: 600,
                color: "var(--foreground)",
              }}
            >
              趋势概览
            </h2>
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-lg whitespace-nowrap"
              style={{
                fontFamily: "var(--font-sans)",
                fontWeight: 500,
                fontSize: 12,
                background: "var(--brand-50)",
                color: "var(--primary)",
              }}
            >
              近7天
            </span>
          </div>
          <div
            className="relative flex items-center justify-center"
            style={{
              height: 200,
              borderRadius: "var(--radius)",
              overflow: "hidden",
              background:
                "linear-gradient(135deg, var(--brand-50) 0%, var(--card) 100%)",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                color: "var(--muted-foreground)",
              }}
            >
              暂无数据
            </span>
          </div>
        </Card>

        {/* 热点预览 */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2
              className="truncate"
              style={{
                margin: 0,
                fontFamily: "var(--font-sans)",
                fontSize: 16,
                fontWeight: 600,
                color: "var(--foreground)",
              }}
            >
              热点预览
            </h2>
          </div>
          {hotPreview.length === 0 ? (
            <EmptyState
              icon={<Flame size={20} strokeWidth={1.75} />}
              title="暂无热点"
              description="刷新后查看最新热点"
            />
          ) : (
            <div className="flex flex-col gap-3">
              {hotPreview.map((item) => (
                <div
                  key={item.title}
                  className="flex items-center gap-3 p-3"
                  style={{
                    background: "var(--background)",
                    borderRadius: "var(--radius)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <Flame
                    size={16}
                    strokeWidth={1.75}
                    className="shrink-0"
                    style={{ color: "var(--primary)" }}
                  />
                  <span
                    className="flex-1 min-w-0 truncate"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 14,
                      fontWeight: 500,
                      color: "var(--foreground)",
                    }}
                  >
                    {item.title}
                  </span>
                  <span
                    className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-lg whitespace-nowrap"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 11,
                      fontWeight: 600,
                      background: "var(--brand-100)",
                      color: "var(--primary)",
                    }}
                  >
                    {item.score}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* 最近文章 */}
      <Card className="p-5">
        <h2
          className="truncate"
          style={{
            margin: "0 0 16px 0",
            fontFamily: "var(--font-sans)",
            fontSize: 16,
            fontWeight: 600,
            color: "var(--foreground)",
          }}
        >
          最近文章
        </h2>
        {recentArticles.length === 0 ? (
          <EmptyState
            icon={<Inbox size={20} strokeWidth={1.75} />}
            title="暂无文章"
            description="还没有发布过文章"
          />
        ) : (
          <div className="flex flex-col" style={{ overflowX: "auto" }}>
            {recentArticles.map((article, idx) => (
              <div
                key={article.title}
                className="flex items-center gap-4 px-4 py-3 row-hover"
                style={{
                  borderBottom:
                    idx < recentArticles.length - 1
                      ? "1px solid var(--border)"
                      : "none",
                }}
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
                    {article.title}
                  </p>
                </div>
                <span
                  className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-lg whitespace-nowrap"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 11,
                    fontWeight: 600,
                    background: article.bg,
                    color: article.color,
                  }}
                >
                  {article.status}
                </span>
                <span
                  className="shrink-0 truncate whitespace-nowrap"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 13,
                    color: "var(--muted-foreground)",
                  }}
                >
                  {article.date}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
