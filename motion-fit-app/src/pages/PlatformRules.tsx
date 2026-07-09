import { useState } from "react";
import { ChevronDown, MessageCircle, Newspaper, PenTool, HelpCircle } from "lucide-react";
import { PageHeading } from "../components/ui/primitives";
import type { LucideIcon } from "lucide-react";

type Rule = { label: string; desc: string };
type Accordion = {
  icon: LucideIcon;
  iconBg: string;
  name: string;
  count: string;
  rules: Rule[];
};

const ACCORDIONS: Accordion[] = [
  {
    icon: MessageCircle,
    iconBg: "rgba(0,255,133,0.18)",
    name: "微信公众号",
    count: "3条核心规则",
    rules: [
      { label: "标题规范", desc: "标题不得超过64个字符，严禁使用夸张、诱导性词汇如「震惊」「必看」等。" },
      { label: "原创声明", desc: "标注原创的文章必须保证内容原创度高于70%，抄袭将被封号处理。" },
      { label: "图片规范", desc: "首图建议尺寸900x383px，正文图片宽度不超过900px，GIF大小不超过2MB。" },
    ],
  },
  {
    icon: Newspaper,
    iconBg: "rgba(239,68,68,0.18)",
    name: "今日头条",
    count: "4条核心规则",
    rules: [
      { label: "内容质量", desc: "文章字数不低于800字，段落分明，排版整洁，鼓励配图。" },
      { label: "标题规范", desc: "标题需与内容高度相关，禁止标题党行为，标题中不允许使用特殊符号。" },
      { label: "发布频率", desc: "建议日更或隔日更，发布时间集中在早7-9点或晚6-8点。" },
      { label: "广告限制", desc: "软广比例不超过文章内容的20%，硬广需通过平台审核。" },
    ],
  },
  {
    icon: PenTool,
    iconBg: "rgba(59,130,246,0.18)",
    name: "百家号",
    count: "3条核心规则",
    rules: [
      { label: "指数要求", desc: "百家号指数需达到500以上方可开通原创权益，800以上可申请百家号认证。" },
      { label: "内容垂直", desc: "建议专注单一领域，垂直度越高推荐流量越大，跨领域发文会降权。" },
      { label: "配图要求", desc: "三图式文章需提供3张以上高清图片，尺寸建议宽度690px以上。" },
    ],
  },
  {
    icon: HelpCircle,
    iconBg: "rgba(138,66,255,0.18)",
    name: "知乎",
    count: "4条核心规则",
    rules: [
      { label: "回答规范", desc: "回答需直接切题，先给出结论再展开论述，推荐采用「结论+论据+总结」结构。" },
      { label: "引流限制", desc: "禁止在回答中直接放置二维码、外链或联系方式，违规将被折叠或封号。" },
      { label: "专栏文章", desc: "专栏文章字数建议2000字以上，可申请「知乎日报」收录获得额外流量。" },
      { label: "互动要求", desc: "发布后1小时内积极回复评论，提升互动率可获得更高推荐权重。" },
    ],
  },
];

export default function PlatformRules() {
  const [open, setOpen] = useState(0);

  return (
    <>
      <PageHeading eyebrow="运营规范" title="平台规则" />

      <section className="grid gap-3 p-4 md:p-6 max-w-3xl">
        {ACCORDIONS.map((acc, i) => {
          const isOpen = open === i;
          return (
            <div key={acc.name} className="border border-border bg-card" style={{ borderRadius: "var(--radius)" }}>
              <button
                onClick={() => setOpen(isOpen ? -1 : i)}
                className="btn-press w-full flex items-center gap-3 p-4 text-left"
              >
                <div className="w-10 h-10 flex items-center justify-center shrink-0" style={{ background: acc.iconBg }}>
                  <acc.icon style={{ width: 20, height: 20, color: "var(--foreground)" }} />
                </div>
                <div className="grid gap-0.5 min-w-0">
                  <span className="font-heading text-base">{acc.name}</span>
                  <span className="text-[11px] text-muted-foreground">{acc.count}</span>
                </div>
                <ChevronDown
                  className="ml-auto transition-transform"
                  style={{ width: 18, height: 18, transform: isOpen ? "rotate(180deg)" : "none", color: "var(--muted-foreground)" }}
                />
              </button>
              {isOpen && (
                <div className="grid gap-3 p-4 pt-0 animate-fade-up">
                  {acc.rules.map((r) => (
                    <div
                      key={r.label}
                      className="grid gap-2 p-3 border border-border bg-muted"
                      style={{ gridTemplateColumns: "80px minmax(0,1fr)", borderRadius: "var(--radius)" }}
                    >
                      <span className="eyebrow pt-0.5">{r.label}</span>
                      <span className="text-sm text-muted-foreground leading-relaxed">{r.desc}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </>
  );
}
