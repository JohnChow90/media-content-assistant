import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, History, Trash2, Send, TrendingUp, PenTool, Sparkles, Image as ImageIcon, Bot } from "lucide-react";
import { Button } from "../components/ui/primitives";

type Msg = {
  role: "user" | "ai";
  text: string;
  time: string;
  bullets?: string[];
  footer?: string;
};

const INITIAL: Msg[] = [
  {
    role: "user",
    text: "帮我分析一下最近公众号的阅读数据趋势",
    time: "14:32",
  },
  {
    role: "ai",
    text: "根据最近 7 天的数据分析，你的公众号阅读趋势如下：",
    time: "14:32 · GPT-4o",
    bullets: [
      "日均阅读量 1,240 次，较上周提升 12%",
      "周三和周六为流量高峰，建议重点发布",
      "分享率 3.8%，略低于行业均值 4.2%",
    ],
    footer: "建议优化文末引导语，提升分享转化。",
  },
  {
    role: "user",
    text: "有什么选题建议吗？",
    time: "14:35",
  },
  {
    role: "ai",
    text: "基于当前热点和你的账号定位，推荐以下选题方向：",
    time: "14:35 · GPT-4o",
    bullets: [
      "01「AI 工具测评系列」— 深度测评最新 AI 写作助手，实测 5 款工具",
      "02「职场效率提升」— 用 AI 自动化周报、会议纪要等高频场景",
      "03「读者问答精选」— 整理后台高频问题，做成 FAQ 系列内容",
    ],
  },
];

const CHIPS = [
  { icon: TrendingUp, label: "数据分析" },
  { icon: PenTool, label: "写文章" },
  { icon: Sparkles, label: "选题灵感" },
  { icon: ImageIcon, label: "生成配图" },
];

function nowStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>(INITIAL);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: content, time: nowStr() }]);
    setBusy(true);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: "收到你的问题。基于当前账号数据与热点，这是我的分析与建议：",
          time: `${nowStr()} · GPT-4o`,
          bullets: [
            "可以先从读者最近高频提及的痛点切入",
            "结合后台阅读峰值时段安排发布",
            "标题用「数字+场景」结构提升打开率",
          ],
          footer: "需要我帮你生成大纲或开头吗？",
        },
      ]);
      setBusy(false);
    }, 700);
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 px-4 md:px-6 h-16 border-b border-border bg-[rgba(3,3,3,0.88)] backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <h1 className="font-heading text-base font-semibold tracking-wider uppercase">AI 助手</h1>
          <button className="inline-flex items-center gap-2 h-9 px-3 border border-border bg-muted btn-press" style={{ borderRadius: "var(--radius)" }}>
            <span className="w-4 h-4 bg-primary" />
            <span className="text-xs font-heading">GPT-4o</span>
            <ChevronDown style={{ width: 14, height: 14, color: "var(--muted-foreground)" }} />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/chat-history")}>
            <History style={{ width: 14, height: 14 }} />
            <span>历史</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setMessages([])}>
            <Trash2 style={{ width: 14, height: 14 }} />
            <span>清空</span>
          </Button>
        </div>
      </header>

      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 md:px-6 py-6 grid gap-6">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
              <div className="w-12 h-12 flex items-center justify-center bg-muted">
                <Bot className="text-primary" style={{ width: 24, height: 24 }} />
              </div>
              <p className="font-heading text-sm uppercase tracking-wider text-muted-foreground">
                开始一段新对话
              </p>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}>
              {m.role === "ai" && (
                <div className="w-8 h-8 shrink-0 flex items-center justify-center bg-primary">
                  <span className="text-[10px] font-bold font-heading text-primary-foreground">AI</span>
                </div>
              )}
              <div className={`grid gap-2 max-w-[80%] ${m.role === "user" ? "items-end" : ""}`}>
                <div
                  className="p-3"
                  style={{
                    background: m.role === "user" ? "var(--primary)" : "var(--card)",
                    color: m.role === "user" ? "var(--primary-foreground)" : "var(--foreground)",
                    border: m.role === "user" ? "1px solid var(--primary)" : "1px solid var(--border)",
                    borderRadius: "var(--radius)",
                  }}
                >
                  <p className="text-sm leading-relaxed">{m.text}</p>
                  {m.bullets && (
                    <div className="grid gap-1.5 mt-2">
                      {m.bullets.map((b, j) => (
                        <span key={j} className="text-[13px] leading-relaxed flex gap-2">
                          <span className="text-primary">■</span>
                          <span>{b}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {m.footer && <p className="text-[11px] text-muted-foreground mt-2">{m.footer}</p>}
                </div>
                <span className="text-[10px] text-muted-foreground px-1">{m.time}</span>
              </div>
              {m.role === "user" && (
                <div className="w-8 h-8 shrink-0 flex items-center justify-center bg-muted">
                  <span className="text-[10px] font-bold font-heading">PY</span>
                </div>
              )}
            </div>
          ))}
          {busy && (
            <div className="flex gap-3">
              <div className="w-8 h-8 shrink-0 flex items-center justify-center bg-primary">
                <span className="text-[10px] font-bold font-heading text-primary-foreground">AI</span>
              </div>
              <div className="p-3 border border-border bg-card" style={{ borderRadius: "var(--radius)" }}>
                <span className="text-sm text-muted-foreground animate-pulse-dot">思考中…</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* 输入区 */}
      <div className="border-t border-border bg-background">
        <div className="max-w-3xl mx-auto px-4 md:px-6 py-4 grid gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {CHIPS.map((c) => (
              <button
                key={c.label}
                onClick={() => send(`帮我${c.label}`)}
                className="btn-press inline-flex items-center gap-1.5 min-h-8 px-3 border border-border bg-transparent text-xs hover:bg-accent"
                style={{ borderRadius: "var(--radius)" }}
              >
                <c.icon style={{ width: 12, height: 12 }} />
                <span>{c.label}</span>
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder="输入你的问题..."
              className="flex-1 min-h-11 px-3 py-3 bg-input border border-border outline-none text-sm text-foreground placeholder:text-muted-foreground resize-none focus:border-ring focus:outline focus:outline-2 focus:outline-ring"
              style={{ borderRadius: "var(--radius)" }}
            />
            <Button variant="primary" size="md" onClick={() => send()} disabled={busy}>
              <Send style={{ width: 16, height: 16 }} />
              <span>发送</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
