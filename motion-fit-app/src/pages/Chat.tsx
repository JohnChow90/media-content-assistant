import { useState, useRef, useEffect } from "react";
import { Bot, Send, Plus, History, Sparkles, FileText, Type } from "lucide-react";
import { Button, LinkButton, EmptyState } from "../components/ui/primitives";

interface Message {
  role: "user" | "ai";
  content: string;
}

const MODELS = ["Claude 3.5", "GPT-4o", "通义千问", "DeepSeek"];

const QUICK_QUESTIONS = [
  { icon: Sparkles, text: "帮我写个选题" },
  { icon: FileText, text: "分析这篇文章" },
  { icon: Type, text: "生成标题" },
];

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [model, setModel] = useState(MODELS[0]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 未接入真实 AI 服务；在设置页配置 API Key 后将改为 true
  const aiConnected = false;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const autoGrow = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  };

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !aiConnected) return;
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const newChat = () => {
    setMessages([]);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  return (
    <div className="flex flex-col" style={{ minHeight: "calc(100vh - 120px)" }}>
      {/* 顶部对话栏 */}
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div
            className="flex items-center justify-center shrink-0"
            style={{
              width: 32,
              height: 32,
              borderRadius: "var(--radius)",
              background: "var(--brand-50)",
              color: "var(--primary)",
            }}
          >
            <Bot size={18} strokeWidth={1.75} />
          </div>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="px-3 py-2 rounded-lg outline-none transition-colors duration-150 cursor-pointer"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              background: "var(--card)",
              color: "var(--foreground)",
              border: "1px solid var(--border)",
            }}
          >
            {MODELS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <LinkButton to="/chat-history" variant="outline" size="sm">
            <History size={16} strokeWidth={1.75} />
            对话历史
          </LinkButton>
          <Button variant="primary" size="sm" type="button" onClick={newChat}>
            <Plus size={16} strokeWidth={1.75} />
            新对话
          </Button>
        </div>
      </div>

      {/* 消息区 / 空状态 */}
      <div
        className="flex-1 overflow-y-auto rounded-2xl p-4 sm:p-6"
        style={{ background: "var(--card)", border: "1px solid var(--border)" }}
      >
        {messages.length === 0 ? (
          <EmptyState
            icon={<Bot size={24} strokeWidth={1.75} />}
            title="开始对话"
            description="输入消息开始与 AI 助手对话"
          >
            <div className="flex flex-col gap-2 w-full max-w-xs">
              {QUICK_QUESTIONS.map((q) => {
                const Icon = q.icon;
                return (
                  <button
                    key={q.text}
                    type="button"
                    onClick={() => {
                      setInput(q.text);
                      textareaRef.current?.focus();
                    }}
                    className="inline-flex items-center gap-2 px-3 py-2.5 rounded-lg transition-colors duration-150 cursor-pointer text-left btn-press"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 13,
                      fontWeight: 500,
                      background: "var(--background)",
                      color: "var(--foreground)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <Icon size={16} strokeWidth={1.75} style={{ color: "var(--primary)" }} />
                    {q.text}
                  </button>
                );
              })}
            </div>
          </EmptyState>
        ) : (
          <div className="max-w-2xl mx-auto flex flex-col gap-6">
            {messages.map((m, i) =>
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
                      Claude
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

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* 底部输入区 */}
      <div
        className="shrink-0 mt-4 pt-4"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        {!aiConnected && (
          <div
            className="max-w-2xl mx-auto mb-2 flex items-center justify-between gap-3 px-3 py-2 rounded-lg"
            style={{
              background: "var(--brand-50)",
              border: "1px solid var(--brand-200)",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 12,
                color: "var(--primary)",
              }}
            >
              AI 服务未连接，请前往设置页配置
            </span>
            <LinkButton to="/settings" variant="outline" size="sm">
              前往设置
            </LinkButton>
          </div>
        )}
        <div className="max-w-2xl mx-auto flex items-end gap-3">
          <textarea
            ref={textareaRef}
            value={input}
            rows={1}
            placeholder="输入你的问题，回车发送…"
            onChange={(e) => {
              setInput(e.target.value);
              autoGrow(e.target);
            }}
            onKeyDown={handleKeyDown}
            className="flex-1 min-w-0 px-4 py-3 rounded-lg outline-none transition-colors duration-150 resize-none"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 14,
              lineHeight: 1.6,
              background: "var(--card)",
              color: "var(--foreground)",
              border: "1px solid var(--border)",
              maxHeight: 160,
            }}
          />
          <Button
            variant="primary"
            size="md"
            type="button"
            onClick={() => sendMessage(input)}
            disabled={!aiConnected || !input.trim()}
            style={{ padding: "12px 16px" }}
          >
            <Send size={18} strokeWidth={1.75} />
            发送
          </Button>
        </div>
      </div>
    </div>
  );
}
