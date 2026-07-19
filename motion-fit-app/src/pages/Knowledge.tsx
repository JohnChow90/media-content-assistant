import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Plus,
  Search,
  FolderOpen,
  FileText,
  PenTool,
  BarChart3,
  TrendingUp,
  BookMarked,
  Eye,
  ChevronRight,
} from "lucide-react";
import { PageHeader, Button, Badge, EmptyState } from "../components/ui/primitives";

/* ── 分类定义 ───────────────────────────────────────── */
type CategoryKey =
  | "全部"
  | "运营基础"
  | "内容创作"
  | "数据分析"
  | "增长策略"
  | "案例库";

interface CategoryDef {
  key: CategoryKey;
  label: string;
  icon: typeof FolderOpen;
  count: number;
  tone: "brand" | "success" | "error" | "info" | "neutral";
}

const categories: CategoryDef[] = [
  { key: "全部", label: "全部文章", icon: BookOpen, count: 0, tone: "brand" },
  { key: "运营基础", label: "运营基础", icon: FolderOpen, count: 0, tone: "brand" },
  { key: "内容创作", label: "内容创作", icon: PenTool, count: 0, tone: "success" },
  { key: "数据分析", label: "数据分析", icon: BarChart3, count: 0, tone: "info" },
  { key: "增长策略", label: "增长策略", icon: TrendingUp, count: 0, tone: "error" },
  { key: "案例库", label: "案例库", icon: BookMarked, count: 0, tone: "neutral" },
];

/* ── 文章数据（接入 API 前为空） ──────────────────── */
interface Article {
  id: number;
  title: string;
  category: Exclude<CategoryKey, "全部">;
  summary: string;
  updatedAt: string;
  reads: number;
  author: string;
}

const articles: Article[] = [];

const categoryToneMap: Record<Exclude<CategoryKey, "全部">, "brand" | "success" | "error" | "info" | "neutral"> = {
  运营基础: "brand",
  内容创作: "success",
  数据分析: "info",
  增长策略: "error",
  案例库: "neutral",
};

export default function Knowledge() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState<CategoryKey>("全部");
  const [keyword, setKeyword] = useState("");

  const filteredArticles = useMemo(() => {
    return articles.filter((a) => {
      const matchCategory =
        activeCategory === "全部" || a.category === activeCategory;
      const matchKeyword =
        keyword.trim() === "" ||
        a.title.toLowerCase().includes(keyword.toLowerCase()) ||
        a.summary.toLowerCase().includes(keyword.toLowerCase());
      return matchCategory && matchKeyword;
    });
  }, [activeCategory, keyword]);

  const hasFilter = keyword.trim() !== "" || activeCategory !== "全部";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="运营宝典" description="沉淀运营经验与方法论">
        <Button variant="primary">
          <Plus size={16} strokeWidth={1.75} />
          新建文档
        </Button>
      </PageHeader>

      <div className="flex gap-6">
        {/* 左侧：分类树 */}
        <aside
          className="hidden md:block shrink-0"
          style={{ width: 220 }}
        >
          <div
            className="rounded-2xl p-4 sticky top-4"
            style={{
              background: "var(--card)",
              border: "1px solid var(--border)",
            }}
          >
            <h2
              className="mb-3 truncate"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 14,
                fontWeight: 600,
                color: "var(--foreground)",
              }}
            >
              文章分类
            </h2>
            <ul className="flex flex-col gap-1">
              {categories.map((c) => {
                const isActive = activeCategory === c.key;
                const Icon = c.icon;
                const count =
                  c.key === "全部"
                    ? articles.length
                    : articles.filter((a) => a.category === c.key).length;
                return (
                  <li key={c.key}>
                    <button
                      type="button"
                      onClick={() => setActiveCategory(c.key)}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer btn-press"
                      style={{
                        background: isActive ? "var(--brand-50)" : "transparent",
                        color: isActive
                          ? "var(--primary)"
                          : "var(--muted-foreground)",
                        fontFamily: "var(--font-sans)",
                        fontSize: 13,
                        fontWeight: 500,
                        border: "none",
                        textAlign: "left",
                      }}
                    >
                      <Icon size={16} strokeWidth={1.75} className="shrink-0" />
                      <span className="truncate flex-1">{c.label}</span>
                      <span
                        className="shrink-0"
                        style={{
                          fontSize: 11,
                          color: isActive
                            ? "var(--primary)"
                            : "var(--muted-foreground)",
                        }}
                      >
                        {count}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* 右侧：搜索 + 文章列表 */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* 搜索框 */}
          <div className="relative">
            <Search
              size={16}
              strokeWidth={1.75}
              className="absolute left-3 top-1/2 -translate-y-1/2 shrink-0"
              style={{ color: "var(--muted-foreground)" }}
            />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索文章标题或摘要……"
              className="w-full pl-9 pr-3 py-2.5 outline-none rounded-lg"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                background: "var(--card)",
                color: "var(--foreground)",
                border: "1px solid var(--border)",
              }}
            />
          </div>

          {/* 结果统计 */}
          <div
            className="flex items-center justify-between"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 12,
              color: "var(--muted-foreground)",
            }}
          >
            <span>
              共 {filteredArticles.length} 篇文章
              {activeCategory !== "全部" && (
                <span
                  className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg"
                  style={{
                    background: "var(--brand-50)",
                    color: "var(--primary)",
                    fontWeight: 500,
                  }}
                >
                  {activeCategory}
                </span>
              )}
            </span>
          </div>

          {/* 文章卡片列表 */}
          {filteredArticles.length === 0 ? (
            hasFilter ? (
              <EmptyState
                icon={<FileText size={22} strokeWidth={1.75} />}
                title="没有匹配的文章"
                description="换个关键词或分类试试"
              />
            ) : (
              <EmptyState
                icon={<BookOpen size={22} strokeWidth={1.75} />}
                title="暂无文档"
                description="新建文档后这里会显示内容"
              >
                <Button variant="primary">
                  <Plus size={16} strokeWidth={1.75} />
                  新建文档
                </Button>
              </EmptyState>
            )
          ) : (
            <div className="flex flex-col gap-3">
              {filteredArticles.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => navigate(`/knowledge/${article.id}`)}
                  className="group block w-full text-left rounded-xl p-5 cursor-pointer btn-press"
                  style={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Badge tone={categoryToneMap[article.category]}>
                      {article.category}
                    </Badge>
                    <span
                      className="shrink-0 whitespace-nowrap"
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 12,
                        color: "var(--muted-foreground)",
                      }}
                    >
                      {article.updatedAt}
                    </span>
                    <span
                      className="shrink-0 inline-flex items-center gap-1 whitespace-nowrap ml-auto"
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 12,
                        color: "var(--muted-foreground)",
                      }}
                    >
                      <Eye size={13} strokeWidth={1.75} />
                      {article.reads}
                    </span>
                  </div>
                  <h3
                    className="truncate mb-2"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 16,
                      fontWeight: 600,
                      color: "var(--foreground)",
                    }}
                  >
                    {article.title}
                  </h3>
                  <p
                    className="line-clamp-2"
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: 14,
                      color: "var(--muted-foreground)",
                      lineHeight: 1.6,
                    }}
                  >
                    {article.summary}
                  </p>
                  <div
                    className="flex items-center gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 12,
                      color: "var(--primary)",
                      fontWeight: 500,
                    }}
                  >
                    阅读全文
                    <ChevronRight size={13} strokeWidth={1.75} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
