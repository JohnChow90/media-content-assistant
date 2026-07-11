import { useState } from "react";
import {
  Send,
  Clock,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  FileText,
  AlertCircle,
} from "lucide-react";
import { PageHeader, Card, Badge, Button, EmptyState } from "../components/ui/primitives";

/* ── 类型定义 ────────────────────────────────────────── */
interface SourceArticle {
  id: number;
  title: string;
  summary: string;
  source: "微信草稿箱" | "知识库";
  wordCount: number;
  updatedAt: string;
}

interface Platform {
  id: string;
  name: string;
  initial: string;
  iconBg: string;
  iconColor: string;
  adapted: boolean;
  wordLimit: string;
  formatHint: string;
  previewTitle: string;
  previewBody: string;
}

/* ── 数据 ───────────────────────────────────────────── */
// 源文章列表：暂未接入真实数据，由草稿箱/知识库 API 提供
const sourceArticles: SourceArticle[] = [];

// 平台配置（系统配置项，非业务数据）
const platforms: Platform[] = [
  {
    id: "wechat",
    name: "微信公众号",
    initial: "W",
    iconBg: "var(--success-50)",
    iconColor: "var(--success-500)",
    adapted: false,
    wordLimit: "建议 800-2000 字",
    formatHint: "支持图文混排",
    previewTitle: "",
    previewBody: "",
  },
  {
    id: "zhihu",
    name: "知乎",
    initial: "Z",
    iconBg: "var(--brand-100)",
    iconColor: "var(--brand-700)",
    adapted: false,
    wordLimit: "建议 1000-3000 字",
    formatHint: "问答/专栏格式",
    previewTitle: "",
    previewBody: "",
  },
  {
    id: "toutiao",
    name: "头条号",
    initial: "T",
    iconBg: "var(--error-50)",
    iconColor: "var(--error-500)",
    adapted: false,
    wordLimit: "建议 1000-2500 字",
    formatHint: "支持富文本",
    previewTitle: "",
    previewBody: "",
  },
  {
    id: "xiaohongshu",
    name: "小红书",
    initial: "X",
    iconBg: "var(--error-100)",
    iconColor: "var(--error-400)",
    adapted: false,
    wordLimit: "建议 300-500 字",
    formatHint: "需拆分为图文卡片",
    previewTitle: "",
    previewBody: "",
  },
  {
    id: "baijiahao",
    name: "百家号",
    initial: "B",
    iconBg: "var(--brand-50)",
    iconColor: "var(--primary)",
    adapted: false,
    wordLimit: "建议 800-2000 字",
    formatHint: "需手动调整格式",
    previewTitle: "",
    previewBody: "",
  },
];

/* ── 组件 ────────────────────────────────────────────── */
export default function Distribution() {
  const [selectedArticleId, setSelectedArticleId] = useState<number | null>(null);
  const [enabledPlatforms, setEnabledPlatforms] = useState<
    Record<string, boolean>
  >({
    wechat: false,
    zhihu: false,
    toutiao: false,
    xiaohongshu: false,
    baijiahao: false,
  });
  const [expandedPlatform, setExpandedPlatform] = useState<string | null>(null);

  const selectedArticle = sourceArticles.find((a) => a.id === selectedArticleId);
  const enabledCount = Object.values(enabledPlatforms).filter(Boolean).length;
  const adaptedCount = platforms.filter((p) => p.adapted).length;
  const allSelected = platforms.every((p) => enabledPlatforms[p.id]);

  const togglePlatform = (id: string) => {
    setEnabledPlatforms((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleExpand = (id: string) => {
    setExpandedPlatform((prev) => (prev === id ? null : id));
  };

  const selectAll = () => {
    const newState: Record<string, boolean> = {};
    platforms.forEach((p) => {
      newState[p.id] = !allSelected;
    });
    setEnabledPlatforms(newState);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="多平台分发"
        description="一键将内容分发到多个平台"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 左侧：源内容选择区 */}
        <div className="lg:col-span-1">
          <Card className="p-5 h-full">
            <p
              className="eyebrow mb-3"
              style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}
            >
              选择要分发的文章
            </p>
            {sourceArticles.length === 0 ? (
              <EmptyState
                icon={<FileText size={22} strokeWidth={1.75} />}
                title="暂无待分发内容"
                description="从草稿箱或知识库选择文章后可进行分发"
              />
            ) : (
              <div className="flex flex-col gap-2">
              {sourceArticles.map((article) => {
                const isSelected = article.id === selectedArticleId;
                return (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => setSelectedArticleId(article.id)}
                    className="text-left p-3 rounded-lg cursor-pointer btn-press transition-colors"
                    style={{
                      background: isSelected
                        ? "var(--brand-50)"
                        : "var(--background)",
                      border: isSelected
                        ? "1px solid var(--primary)"
                        : "1px solid var(--border)",
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <div
                        className="shrink-0 mt-0.5"
                        style={{
                          color: isSelected
                            ? "var(--primary)"
                            : "var(--muted-foreground)",
                        }}
                      >
                        <FileText size={16} strokeWidth={1.75} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className="truncate"
                          style={{
                            fontFamily: "var(--font-sans)",
                            fontSize: 13,
                            fontWeight: 600,
                            color: "var(--foreground)",
                          }}
                        >
                          {article.title}
                        </p>
                        <p
                          className="mt-1"
                          style={{
                            fontFamily: "var(--font-sans)",
                            fontSize: 12,
                            color: "var(--muted-foreground)",
                            lineHeight: 1.5,
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical" as const,
                            overflow: "hidden",
                          }}
                        >
                          {article.summary}
                        </p>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <Badge
                            tone={
                              article.source === "微信草稿箱"
                                ? "brand"
                                : "neutral"
                            }
                          >
                            {article.source}
                          </Badge>
                          <span
                            style={{
                              fontFamily: "var(--font-sans)",
                              fontSize: 11,
                              color: "var(--muted-foreground)",
                            }}
                          >
                            {article.wordCount} 字
                          </span>
                          <span
                            style={{
                              fontFamily: "var(--font-sans)",
                              fontSize: 11,
                              color: "var(--muted-foreground)",
                            }}
                          >
                            {article.updatedAt}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
              </div>
            )}

            {/* 选中文章摘要 */}
            {selectedArticle && (
              <div
                className="mt-4 p-3 rounded-lg"
                style={{
                  background: "var(--background)",
                  border: "1px solid var(--border)",
                }}
              >
                <p
                  className="eyebrow mb-2"
                  style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}
                >
                  当前选中
                </p>
                <p
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "var(--foreground)",
                  }}
                >
                  {selectedArticle.title}
                </p>
                <p
                  className="mt-1"
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: 12,
                    color: "var(--muted-foreground)",
                    lineHeight: 1.6,
                  }}
                >
                  {selectedArticle.summary}
                </p>
              </div>
            )}
          </Card>
        </div>

        {/* 右侧：平台列表 */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          {!selectedArticle && (
            <div
              className="flex items-center gap-2 p-3 rounded-lg"
              style={{
                background: "var(--brand-50)",
                color: "var(--primary)",
              }}
            >
              <AlertCircle size={14} strokeWidth={1.75} />
              <span
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 12,
                }}
              >
                请先选择源内容
              </span>
            </div>
          )}
          {platforms.map((platform) => {
            const isEnabled = enabledPlatforms[platform.id];
            const isExpanded = expandedPlatform === platform.id;
            return (
              <Card
                key={platform.id}
                className="p-4"
                style={{ opacity: selectedArticle ? 1 : 0.5 }}
              >
                <div className="flex items-center gap-3">
                  {/* 平台图标（首字母圆角块） */}
                  <div
                    className="flex items-center justify-center shrink-0"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: "var(--radius-sm)",
                      background: platform.iconBg,
                      color: platform.iconColor,
                      fontFamily: "var(--font-sans)",
                      fontSize: 18,
                      fontWeight: 700,
                    }}
                  >
                    {platform.initial}
                  </div>
                  {/* 平台信息 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="truncate"
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 14,
                          fontWeight: 600,
                          color: "var(--foreground)",
                        }}
                      >
                        {platform.name}
                      </span>
                      <Badge tone={platform.adapted ? "success" : "neutral"}>
                        {platform.adapted ? "已适配" : "待适配"}
                      </Badge>
                    </div>
                    <p
                      className="truncate mt-0.5"
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 12,
                        color: "var(--muted-foreground)",
                      }}
                    >
                      {platform.wordLimit} · {platform.formatHint}
                    </p>
                  </div>
                  {/* 启用开关 */}
                  <button
                    type="button"
                    onClick={() => togglePlatform(platform.id)}
                    disabled={!selectedArticle}
                    className={`shrink-0 btn-press ${selectedArticle ? "cursor-pointer" : "cursor-not-allowed"}`}
                    style={{
                      width: 40,
                      height: 22,
                      borderRadius: "var(--radius-full)",
                      background: isEnabled
                        ? "var(--primary)"
                        : "var(--border)",
                      border: "none",
                      position: "relative" as const,
                      transition: "background-color 0.2s ease",
                    }}
                    aria-label={isEnabled ? "关闭" : "启用"}
                  >
                    <span
                      style={{
                        position: "absolute" as const,
                        top: 2,
                        left: isEnabled ? 20 : 2,
                        width: 18,
                        height: 18,
                        borderRadius: "50%",
                        background: "#ffffff",
                        transition: "left 0.2s ease",
                        boxShadow: "var(--shadow-xs)",
                      }}
                    />
                  </button>
                  {/* 展开按钮 */}
                  <button
                    type="button"
                    onClick={() => toggleExpand(platform.id)}
                    className="shrink-0 p-1.5 rounded-lg cursor-pointer btn-press"
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "var(--muted-foreground)",
                    }}
                    aria-label="展开预览"
                  >
                    {isExpanded ? (
                      <ChevronUp size={16} strokeWidth={1.75} />
                    ) : (
                      <ChevronDown size={16} strokeWidth={1.75} />
                    )}
                  </button>
                </div>
                {/* 展开预览 */}
                {isExpanded && (
                  <div
                    className="mt-3 p-3 rounded-lg animate-fade-up"
                    style={{
                      background: "var(--background)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    {!platform.adapted && (
                      <div
                        className="flex items-center gap-2 mb-3 p-2 rounded-lg"
                        style={{
                          background: "var(--brand-50)",
                          color: "var(--primary)",
                        }}
                      >
                        <AlertCircle size={14} strokeWidth={1.75} />
                        <span
                          style={{
                            fontFamily: "var(--font-sans)",
                            fontSize: 12,
                          }}
                        >
                          该平台尚未完成适配，分发前请手动检查格式
                        </span>
                      </div>
                    )}
                    {platform.previewTitle || platform.previewBody ? (
                      <>
                        <p
                          className="eyebrow mb-2"
                          style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}
                        >
                          标题预览
                        </p>
                        <p
                          className="mb-3"
                          style={{
                            fontFamily: "var(--font-sans)",
                            fontSize: 14,
                            fontWeight: 500,
                            color: "var(--foreground)",
                          }}
                        >
                          {platform.previewTitle}
                        </p>
                        <p
                          className="eyebrow mb-2"
                          style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}
                        >
                          正文预览
                        </p>
                        <p
                          style={{
                            fontFamily: "var(--font-serif)",
                            fontSize: 13,
                            color: "var(--secondary-foreground)",
                            lineHeight: 1.7,
                            margin: 0,
                          }}
                        >
                          {platform.previewBody}
                        </p>
                      </>
                    ) : (
                      <p
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 12,
                          color: "var(--muted-foreground)",
                        }}
                      >
                        暂无预览内容，请先选择源文章
                      </p>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* 底部分发操作栏 */}
      <div
        className="flex items-center gap-3 p-4 rounded-2xl flex-wrap"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-md)",
        }}
      >
        <Button variant="outline" size="md" onClick={selectAll}>
          {allSelected ? (
            <CheckSquare size={15} strokeWidth={1.75} />
          ) : (
            <Square size={15} strokeWidth={1.75} />
          )}
          {allSelected ? "取消全选" : "全选"}
        </Button>
        <span
          className="hidden sm:inline shrink-0"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 12,
            color: "var(--muted-foreground)",
          }}
        >
          已启用 {enabledCount}/{platforms.length} 个平台 · 已适配{" "}
          {adaptedCount}/{platforms.length}
        </span>
        <span className="flex-1 min-w-0" />
        <Button variant="secondary" size="md" disabled={!selectedArticle || enabledCount === 0}>
          <Clock size={15} strokeWidth={1.75} />
          定时分发
        </Button>
        <Button variant="primary" size="md" disabled={!selectedArticle || enabledCount === 0}>
          <Send size={15} strokeWidth={1.75} />
          立即分发
        </Button>
      </div>
    </div>
  );
}
