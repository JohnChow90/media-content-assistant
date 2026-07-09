import { Plus, Pencil, Trash2 } from "lucide-react";
import { PageHeading, Button } from "../components/ui/primitives";

type Draft = {
  title: string;
  status: string;
  tone: "primary" | "chart2" | "muted";
  summary: string;
  time: string;
  words: string;
};

const DRAFTS: Draft[] = [
  {
    title: "AI写作工具横评：五款主流产品实测对比",
    status: "待发布",
    tone: "primary",
    summary: "这篇文章从选题到完成用了整整一周，实测了Cursor、Copilot、ChatGPT、Claude、Gemini五款工具的写作体验...",
    time: "2026-07-08 10:30",
    words: "3,240 字",
  },
  {
    title: "用AI做周报：职场人必备的效率技巧",
    status: "已审核",
    tone: "chart2",
    summary: "每次写周报都头疼？教你用AI快速生成结构化周报，再手动调整细节，效率提升3倍...",
    time: "2026-07-07 16:20",
    words: "2,180 字",
  },
  {
    title: "公众号涨粉实录：从0到1000的踩坑之路",
    status: "草稿",
    tone: "muted",
    summary: "记录我从零开始运营公众号的真实经历，包括选题、排版、互动、涨粉各环节的实操经验和教训...",
    time: "2026-07-06 09:15",
    words: "4,520 字",
  },
  {
    title: "深度测评：Claude vs GPT-4o 实际体验对比",
    status: "草稿",
    tone: "muted",
    summary: "两个AI巨头对比，从写作质量、代码能力、中文理解三个维度进行真实测试，结果出乎意料...",
    time: "2026-07-05 21:40",
    words: "5,680 字",
  },
];

function StatusBadge({ d }: { d: Draft }) {
  const map = {
    primary: "border-primary text-primary bg-[rgba(0,255,133,0.1)]",
    chart2: "border-chart-2 text-chart-2 bg-muted",
    muted: "border-border text-muted-foreground bg-muted",
  };
  return (
    <span className={`inline-flex items-center min-h-6 px-2 border text-[10px] uppercase ${map[d.tone]}`} style={{ borderRadius: "var(--radius)" }}>
      {d.status}
    </span>
  );
}

export default function WechatDrafts() {
  return (
    <>
      <PageHeading eyebrow="内容管理" title="微信草稿箱">
        <Button variant="primary" size="md">
          <Plus style={{ width: 16, height: 16 }} />
          <span>新建草稿</span>
        </Button>
      </PageHeading>

      <section className="grid gap-3 p-4 md:p-6">
        {DRAFTS.map((d) => (
          <article
            key={d.title}
            className="border border-border bg-card p-4 animate-fade-up"
            style={{ borderRadius: "var(--radius)" }}
          >
            <div className="grid gap-3 items-start" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
              <div className="grid gap-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[15px] leading-snug">{d.title}</h3>
                  <StatusBadge d={d} />
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">{d.summary}</p>
                <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span>最后编辑 {d.time}</span>
                  <span>·</span>
                  <span>{d.words}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="outline" size="sm">
                  <Pencil style={{ width: 12, height: 12 }} />
                  <span>编辑</span>
                </Button>
                <button
                  className="inline-flex items-center justify-center w-8 h-8 border border-border text-muted-foreground hover:text-destructive hover:border-destructive btn-press"
                  style={{ borderRadius: "var(--radius)" }}
                  aria-label="删除"
                >
                  <Trash2 style={{ width: 14, height: 14 }} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
