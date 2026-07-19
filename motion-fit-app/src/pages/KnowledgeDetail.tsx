import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  Edit,
  Share2,
  User,
  Calendar,
  Eye,
  List,
  BookOpen,
} from "lucide-react";
import { LinkButton, Badge, Button, EmptyState } from "../components/ui/primitives";

/* ── 章节定义 ────────────────────────────────────────── */
interface Section {
  id: string;
  title: string;
  paragraphs: string[];
  list?: string[];
}

/* ── 文档详情类型（接入 API 前无数据） ──────────────── */
interface DocDetail {
  id: number;
  title: string;
  category: string;
  author: string;
  updatedAt: string;
  reads: number;
  summary: string;
  sections: Section[];
  related: { id: number; title: string; category: string }[];
}

const categoryToneMap: Record<string, "brand" | "success" | "error" | "info" | "neutral"> = {
  运营基础: "brand",
  内容创作: "success",
  数据分析: "info",
  增长策略: "error",
  案例库: "neutral",
};

// 真实 API 未接入前，文档恒为空（接入后基于 id 获取）
function fetchDoc(_id: string | undefined): DocDetail | null {
  return null;
}

export default function KnowledgeDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const doc = fetchDoc(id);
  const [activeSection, setActiveSection] = useState<string>("");

  const handleTocClick = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // 无文档时显示空状态，不渲染假正文
  if (!doc) {
    return (
      <div className="flex flex-col gap-6 max-w-6xl mx-auto">
        <EmptyState
          icon={<BookOpen size={22} strokeWidth={1.75} />}
          title="文档不存在"
          description="该文档可能已被删除或尚未创建"
        >
          <LinkButton to="/knowledge" variant="primary">
            返回运营宝典
          </LinkButton>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto">
      {/* 面包屑 + 返回 */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <nav
          className="flex items-center gap-2 min-w-0 flex-1"
          aria-label="Breadcrumb"
        >
          <LinkButton to="/knowledge" variant="ghost" size="sm">
            <ArrowLeft size={14} strokeWidth={1.75} />
            返回
          </LinkButton>
          <ChevronRight
            size={14}
            strokeWidth={1.75}
            className="shrink-0"
            style={{ color: "var(--muted-foreground)", opacity: 0.5 }}
          />
          <span
            className="truncate"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              color: "var(--muted-foreground)",
            }}
          >
            运营宝典
          </span>
          <ChevronRight
            size={14}
            strokeWidth={1.75}
            className="shrink-0"
            style={{ color: "var(--muted-foreground)", opacity: 0.5 }}
          />
          <span
            className="truncate"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              color: "var(--foreground)",
              fontWeight: 500,
            }}
          >
            {doc.title}
          </span>
        </nav>
      </div>

      <div className="flex gap-8">
        {/* 左侧：目录 TOC（桌面端） */}
        <aside
          className="hidden lg:block shrink-0"
          style={{ width: 200 }}
        >
          <div
            className="sticky top-4 rounded-2xl p-5"
            style={{
              background: "var(--card)",
              border: "1px solid var(--border)",
            }}
          >
            <p
              className="mb-4 flex items-center gap-1.5"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--muted-foreground)",
              }}
            >
              <List size={13} strokeWidth={1.75} />
              目录
            </p>
            <ul className="flex flex-col gap-1">
              {doc.sections.map((section, idx) => {
                const isActive = activeSection === section.id;
                return (
                  <li key={section.id}>
                    <button
                      type="button"
                      onClick={() => handleTocClick(section.id)}
                      className="w-full text-left flex items-start gap-2 px-2 py-1.5 rounded-lg cursor-pointer btn-press"
                      style={{
                        background: isActive ? "var(--brand-50)" : "transparent",
                        border: "none",
                      }}
                    >
                      <span
                        className="shrink-0 mt-0.5"
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 12,
                          fontWeight: 600,
                          color: isActive
                            ? "var(--primary)"
                            : "var(--muted-foreground)",
                        }}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span
                        className="truncate"
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 13,
                          color: isActive
                            ? "var(--primary)"
                            : "var(--muted-foreground)",
                          fontWeight: isActive ? 500 : 400,
                        }}
                      >
                        {section.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* 中间：文章主体 */}
        <div className="flex-1 min-w-0">
          <article
            className="rounded-2xl p-6 sm:p-8 lg:p-10"
            style={{
              background: "var(--card)",
              border: "1px solid var(--border)",
            }}
          >
            {/* 标题 */}
            <h1
              className="mb-4"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(24px, 3vw, 32px)",
                fontWeight: 500,
                color: "var(--foreground)",
                lineHeight: 1.3,
                textWrap: "balance",
              }}
            >
              {doc.title}
            </h1>

            {/* 元信息 */}
            <div
              className="flex items-center gap-4 mb-8 pb-6 flex-wrap"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              <Badge tone={categoryToneMap[doc.category] ?? "brand"}>
                {doc.category}
              </Badge>
              <div
                className="flex items-center gap-1.5"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  color: "var(--muted-foreground)",
                }}
              >
                <User size={14} strokeWidth={1.75} />
                <span>{doc.author}</span>
              </div>
              <div
                className="flex items-center gap-1.5"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  color: "var(--muted-foreground)",
                }}
              >
                <Calendar size={14} strokeWidth={1.75} />
                <span>{doc.updatedAt}</span>
              </div>
              <div
                className="flex items-center gap-1.5"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  color: "var(--muted-foreground)",
                }}
              >
                <Eye size={14} strokeWidth={1.75} />
                <span>{doc.reads} 阅读</span>
              </div>
            </div>

            {/* 正文 */}
            <div
              className="max-w-[720px] mx-auto"
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: 16,
                lineHeight: 1.8,
                color: "var(--card-foreground)",
              }}
            >
              {doc.sections.map((section, idx) => (
                <section
                  key={section.id}
                  id={section.id}
                  className={idx === 0 ? "" : "mt-10"}
                  style={{ scrollMarginTop: 80 }}
                >
                  <h2
                    className="mb-4"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 20,
                      fontWeight: 600,
                      color: "var(--foreground)",
                    }}
                  >
                    {section.title}
                  </h2>
                  {section.paragraphs.map((p, i) => (
                    <p key={i} className="mb-6">
                      {p}
                    </p>
                  ))}
                  {section.list && (
                    <ul className="flex flex-col gap-3 mb-6">
                      {section.list.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span
                            className="shrink-0 mt-2.5"
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: "var(--radius-full)",
                              background: "var(--primary)",
                            }}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </article>
        </div>

        {/* 右侧：操作按钮 + 相关推荐 */}
        <aside
          className="hidden lg:block shrink-0"
          style={{ width: 240 }}
        >
          <div className="sticky top-4 flex flex-col gap-4">
            {/* 操作按钮 */}
            <div className="flex flex-col gap-2">
              <Button variant="primary" size="md">
                <Edit size={15} strokeWidth={1.75} />
                编辑
              </Button>
              <Button variant="outline" size="md">
                <Share2 size={15} strokeWidth={1.75} />
                分享
              </Button>
            </div>

            {/* 相关推荐 */}
            <div
              className="rounded-2xl p-5"
              style={{
                background: "var(--card)",
                border: "1px solid var(--border)",
              }}
            >
              <p
                className="mb-4 flex items-center gap-1.5"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "var(--muted-foreground)",
                }}
              >
                <BookOpen size={13} strokeWidth={1.75} />
                相关推荐
              </p>
              <ul className="flex flex-col gap-3">
                {doc.related.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => {
                        navigate(`/knowledge/${r.id}`);
                        setActiveSection("");
                      }}
                      className="w-full text-left rounded-lg p-2 cursor-pointer btn-press group"
                      style={{ border: "none", background: "transparent" }}
                    >
                      <span
                        className="block mb-1 line-clamp-2"
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 13,
                          fontWeight: 500,
                          color: "var(--foreground)",
                          lineHeight: 1.4,
                        }}
                      >
                        {r.title}
                      </span>
                      <span
                        className="inline-flex items-center gap-1"
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 11,
                          color: "var(--muted-foreground)",
                        }}
                      >
                        <ChevronRight
                          size={11}
                          strokeWidth={1.75}
                          className="shrink-0"
                        />
                        {r.category}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>

      {/* 移动端：操作按钮 + 相关推荐（堆叠到主内容下方） */}
      <div className="lg:hidden flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm">
            <Edit size={14} strokeWidth={1.75} />
            编辑
          </Button>
          <Button variant="outline" size="sm">
            <Share2 size={14} strokeWidth={1.75} />
            分享
          </Button>
        </div>
        <div
          className="rounded-2xl p-5"
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
          }}
        >
          <p
            className="mb-3"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--muted-foreground)",
            }}
          >
            相关推荐
          </p>
          <ul className="flex flex-col gap-2">
            {doc.related.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/knowledge/${r.id}`)}
                  className="w-full text-left rounded-lg p-2 cursor-pointer btn-press"
                  style={{ border: "none", background: "transparent" }}
                >
                  <span
                    className="block mb-0.5 line-clamp-2"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 13,
                      fontWeight: 500,
                      color: "var(--foreground)",
                      lineHeight: 1.4,
                    }}
                  >
                    {r.title}
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 11,
                      color: "var(--muted-foreground)",
                    }}
                  >
                    {r.category}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
