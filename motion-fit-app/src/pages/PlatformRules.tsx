import { useState } from "react";
import {
  Shield,
  AlertTriangle,
  Type,
  FileText,
  Image,
  Calendar,
  Link2,
  RefreshCw,
} from "lucide-react";
import { PageHeader, Badge, EmptyState } from "../components/ui/primitives";

/* ── 平台定义 ────────────────────────────────────────── */
type PlatformKey =
  | "微信公众号"
  | "知乎"
  | "小红书"
  | "头条"
  | "百家号";

interface RuleCard {
  icon: typeof Type;
  title: string;
  desc: string;
}

type WordCategory = "广告" | "政治" | "色情" | "医疗" | "极限" | "虚假";
type RiskLevel = "高" | "中" | "低";

interface ViolationWord {
  word: string;
  category: WordCategory;
  risk: RiskLevel;
  suggestion: string;
}

interface PlatformRulesDef {
  key: PlatformKey;
  label: string;
  rules: RuleCard[];
  words: ViolationWord[];
  updatedAt: string;
}

const platformData: PlatformRulesDef[] = [
  { key: "微信公众号", label: "微信公众号", updatedAt: "", rules: [], words: [] },
  { key: "知乎", label: "知乎", updatedAt: "", rules: [], words: [] },
  { key: "小红书", label: "小红书", updatedAt: "", words: [], rules: [] },
  { key: "头条", label: "头条号", updatedAt: "", rules: [], words: [] },
  { key: "百家号", label: "百家号", updatedAt: "", rules: [], words: [] },
];

const wordCategoryTone: Record<WordCategory, "brand" | "success" | "error" | "info" | "neutral"> = {
  广告: "error",
  政治: "error",
  色情: "error",
  医疗: "info",
  极限: "brand",
  虚假: "neutral",
};

const riskDotColor: Record<RiskLevel, string> = {
  高: "var(--error)",
  中: "var(--primary)",
  低: "var(--success)",
};

export default function PlatformRules() {
  const [activePlatform, setActivePlatform] = useState<PlatformKey>("微信公众号");
  const current =
    platformData.find((p) => p.key === activePlatform) ?? platformData[0];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="平台规则" description="各平台内容规范与违规词库" />

      {/* 平台 Tab 切换 */}
      <div
        className="flex gap-1 p-1 rounded-2xl overflow-x-auto no-scrollbar"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
      >
        {platformData.map((p) => {
          const isActive = activePlatform === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => setActivePlatform(p.key)}
              className="px-4 py-2 rounded-lg whitespace-nowrap shrink-0 cursor-pointer btn-press"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                fontWeight: 500,
                background: isActive ? "var(--primary)" : "transparent",
                color: isActive
                  ? "var(--primary-foreground)"
                  : "var(--muted-foreground)",
                border: "none",
              }}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* 当前平台内容 */}
      <div
        className="rounded-2xl p-6 lg:p-8"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
        }}
      >
        {/* 规则卡片网格 */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2
              className="flex items-center gap-2"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 20,
                fontWeight: 500,
                color: "var(--foreground)",
              }}
            >
              <Shield size={18} strokeWidth={1.75} />
              内容规范
            </h2>
            <span
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 12,
                color: "var(--muted-foreground)",
              }}
            >
              共 {current.rules.length} 条规则
            </span>
          </div>

          {current.rules.length === 0 ? (
            <EmptyState
              icon={<Shield size={22} strokeWidth={1.75} />}
              title="暂无规则数据"
              description="平台规则数据将通过 API 接入"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {current.rules.map((rule, idx) => {
                const Icon = rule.icon;
                return (
                  <div
                    key={`${current.key}-rule-${idx}`}
                    className="rounded-xl p-4 flex flex-col gap-2"
                    style={{
                      background: "var(--background)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div
                      className="inline-flex items-center justify-center shrink-0 mb-1"
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "var(--radius-sm)",
                        background: "var(--brand-50)",
                        color: "var(--primary)",
                      }}
                    >
                      <Icon size={16} strokeWidth={1.75} />
                    </div>
                    <h3
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 14,
                        fontWeight: 600,
                        color: "var(--foreground)",
                      }}
                    >
                      {rule.title}
                    </h3>
                    <p
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: 13,
                        lineHeight: 1.6,
                        color: "var(--muted-foreground)",
                      }}
                    >
                      {rule.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 违规词库表格 */}
        <div
          className="mb-6 pt-8"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h2
              className="flex items-center gap-2"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 20,
                fontWeight: 500,
                color: "var(--foreground)",
              }}
            >
              <AlertTriangle size={18} strokeWidth={1.75} />
              违规词库
            </h2>
            <span
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 12,
                color: "var(--muted-foreground)",
              }}
            >
              共 {current.words.length} 个违规词{current.updatedAt ? `，最后更新于 ${current.updatedAt}` : ""}
            </span>
          </div>

          {/* 表格 */}
          {current.words.length === 0 ? (
            <EmptyState
              icon={<AlertTriangle size={22} strokeWidth={1.75} />}
              title="暂无违规词"
              description="违规词数据将通过 API 接入"
            />
          ) : (
            <div
              className="overflow-x-auto rounded-xl"
              style={{
                border: "1px solid var(--border)",
                background: "var(--background)",
              }}
            >
              <table className="w-full" style={{ borderCollapse: "collapse" }}>
                <thead>
                  <tr
                    style={{
                      background: "var(--muted)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    {["违规词", "类别", "风险等级", "处理建议"].map((h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3"
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 12,
                          fontWeight: 600,
                          color: "var(--muted-foreground)",
                          letterSpacing: "0.04em",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {current.words.map((w, idx) => (
                    <tr
                      key={`${current.key}-word-${idx}`}
                      className="row-hover"
                      style={{
                        borderBottom:
                          idx === current.words.length - 1
                            ? "none"
                            : "1px solid var(--border)",
                      }}
                    >
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center px-2.5 py-1 rounded-lg whitespace-nowrap"
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: 13,
                            fontWeight: 500,
                            background: "var(--error-50)",
                            color: "var(--error)",
                          }}
                        >
                          {w.word}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={wordCategoryTone[w.category]}>
                          {w.category}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center gap-1.5 whitespace-nowrap"
                          style={{
                            fontFamily: "var(--font-sans)",
                            fontSize: 13,
                            fontWeight: 500,
                            color: "var(--foreground)",
                          }}
                        >
                          <span
                            className="shrink-0"
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "var(--radius-full)",
                              background: riskDotColor[w.risk],
                            }}
                          />
                          {w.risk}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          style={{
                            fontFamily: "var(--font-serif)",
                            fontSize: 13,
                            color: "var(--muted-foreground)",
                            lineHeight: 1.6,
                          }}
                        >
                          {w.suggestion}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 更新按钮 */}
        <button
          type="button"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg cursor-pointer btn-press"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 14,
            fontWeight: 500,
            background: "var(--primary)",
            color: "var(--primary-foreground)",
            border: "none",
          }}
        >
          <RefreshCw size={15} strokeWidth={1.75} />
          更新规则
        </button>
      </div>
    </div>
  );
}
