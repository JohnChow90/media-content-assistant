import { useState } from "react";
import {
  User,
  Key,
  Share2,
  Database,
  Bell,
  Download,
  Trash2,
  Save,
  Plug,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { PageHeader, Badge, Button, Card } from "../components/ui/primitives";

type TabKey = "account" | "ai" | "platforms" | "data" | "notify";

const TABS: { key: TabKey; label: string; icon: typeof User }[] = [
  { key: "account", label: "账号信息", icon: User },
  { key: "ai", label: "AI模型配置", icon: Key },
  { key: "platforms", label: "平台账号", icon: Share2 },
  { key: "data", label: "数据管理", icon: Database },
  { key: "notify", label: "通知设置", icon: Bell },
];

const PROVIDERS = [
  "Anthropic (Claude)",
  "OpenAI",
  "DeepSeek",
  "Google (Gemini)",
  "通义千问",
];

interface Platform {
  name: string;
  initial: string;
  connected: boolean;
  bg: string;
  color: string;
}

const INITIAL_PLATFORMS: Platform[] = [
  { name: "微信公众号", initial: "W", connected: false, bg: "var(--success-50)", color: "var(--success)" },
  { name: "头条号", initial: "T", connected: false, bg: "var(--error-50)", color: "var(--error)" },
  { name: "百家号", initial: "B", connected: false, bg: "var(--brand-50)", color: "var(--primary)" },
  { name: "知乎", initial: "Z", connected: false, bg: "var(--brand-100)", color: "var(--brand-700)" },
];

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 relative cursor-pointer transition-colors duration-150"
      style={{
        width: 40,
        height: 22,
        borderRadius: "var(--radius-full)",
        background: on ? "var(--success)" : "var(--bg-400)",
        border: "none",
      }}
      aria-pressed={on}
    >
      <span
        className="absolute top-0.5 transition-all duration-150"
        style={{
          width: 16,
          height: 16,
          borderRadius: "var(--radius-full)",
          background: "#ffffff",
          left: on ? 22 : 2,
        }}
      />
    </button>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label
      className="block mb-2"
      style={{
        fontFamily: "var(--font-sans)",
        fontSize: 13,
        fontWeight: 500,
        color: "var(--foreground)",
      }}
    >
      {children}
    </label>
  );
}

const inputStyle: React.CSSProperties = {
  fontFamily: "var(--font-sans)",
  fontSize: 14,
  background: "var(--background)",
  color: "var(--foreground)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-sm)",
};

export default function Settings() {
  const [tab, setTab] = useState<TabKey>("account");

  // 账号信息
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [signature, setSignature] = useState("");

  // AI 模型配置
  const [provider, setProvider] = useState(PROVIDERS[0]);
  const [apiKey, setApiKey] = useState("");
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState<number | "">("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<null | "ok" | "fail">(null);

  // 平台账号
  const [platforms, setPlatforms] = useState<Platform[]>(INITIAL_PLATFORMS);

  // 通知设置
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [notifyPush, setNotifyPush] = useState(false);
  const [notifyTopic, setNotifyTopic] = useState(false);
  const [notifyWeekly, setNotifyWeekly] = useState(false);

  const handleTest = () => {
    if (!apiKey.trim()) {
      setTestResult("fail");
      return;
    }
    setTesting(true);
    setTestResult(null);
    setTimeout(() => {
      setTesting(false);
      setTestResult("ok");
    }, 1100);
  };

  const togglePlatform = (name: string) => {
    setPlatforms((prev) =>
      prev.map((p) => (p.name === name ? { ...p, connected: !p.connected } : p))
    );
  };

  return (
    <div>
      <PageHeader title="系统设置" description="管理你的账号、模型与平台连接" />

      <div className="flex flex-col lg:flex-row gap-6">
        {/* 左侧设置导航 */}
        <nav
          className="w-full lg:w-52 shrink-0 flex lg:flex-col gap-2 overflow-x-auto no-scrollbar lg:overflow-visible pb-1 lg:pb-0"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = t.key === tab;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className="inline-flex items-center gap-2.5 px-3 py-2.5 rounded-lg transition-colors duration-150 cursor-pointer text-left whitespace-nowrap btn-press"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 14,
                  fontWeight: 500,
                  background: active ? "var(--brand-50)" : "transparent",
                  color: active ? "var(--primary)" : "var(--muted-foreground)",
                }}
              >
                <Icon size={18} strokeWidth={1.75} />
                {t.label}
              </button>
            );
          })}
        </nav>

        {/* 右侧设置面板 */}
        <div className="flex-1 min-w-0 max-w-2xl">
          {/* 账号信息 */}
          {tab === "account" && (
            <Card className="p-6 lg:p-8">
              <h2
                className="mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 20,
                  fontWeight: 500,
                  color: "var(--foreground)",
                }}
              >
                账号信息
              </h2>
              <div className="flex items-center gap-4 mb-6">
                <div
                  className="flex items-center justify-center shrink-0"
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: "var(--radius-full)",
                    background: "var(--primary)",
                    color: "var(--primary-foreground)",
                    fontFamily: "var(--font-display)",
                    fontSize: 28,
                    fontWeight: 500,
                  }}
                >
                  {nickname.trim() ? nickname.charAt(0) : <User size={28} strokeWidth={1.75} />}
                </div>
                <div>
                  <p
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 14,
                      fontWeight: 500,
                      color: "var(--foreground)",
                    }}
                  >
                    {nickname || "未设置昵称"}
                  </p>
                  <p
                    className="mt-0.5"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 12,
                      color: "var(--muted-foreground)",
                    }}
                  >
                    点击头像可更换（演示）
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-5">
                <div>
                  <FieldLabel>昵称</FieldLabel>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg outline-none transition-colors duration-150"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <FieldLabel>邮箱</FieldLabel>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg outline-none transition-colors duration-150"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <FieldLabel>个性签名</FieldLabel>
                  <textarea
                    value={signature}
                    onChange={(e) => setSignature(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-lg outline-none transition-colors duration-150 resize-none"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <Button variant="primary" size="md" type="button">
                    <Save size={16} strokeWidth={1.75} />
                    保存修改
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* AI 模型配置 */}
          {tab === "ai" && (
            <Card className="p-6 lg:p-8">
              <h2
                className="mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 20,
                  fontWeight: 500,
                  color: "var(--foreground)",
                }}
              >
                AI 模型配置
              </h2>
              <div className="flex flex-col gap-5">
                <div>
                  <FieldLabel>模型服务商</FieldLabel>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg outline-none transition-colors duration-150 cursor-pointer"
                    style={inputStyle}
                  >
                    {PROVIDERS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <FieldLabel>API Key</FieldLabel>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg outline-none transition-colors duration-150"
                    style={{ ...inputStyle, fontFamily: "var(--font-mono)" }}
                  />
                </div>
                <div>
                  <FieldLabel>温度（Temperature）</FieldLabel>
                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.1}
                      value={temperature}
                      onChange={(e) => setTemperature(Number(e.target.value))}
                      className="flex-1 cursor-pointer"
                      style={{ accentColor: "var(--primary)" }}
                    />
                    <span
                      className="shrink-0 w-12 text-right"
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 13,
                        color: "var(--foreground)",
                      }}
                    >
                      {temperature.toFixed(1)}
                    </span>
                  </div>
                  <p
                    className="mt-1.5"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 12,
                      color: "var(--muted-foreground)",
                    }}
                  >
                    数值越低回答越稳定，越高越有创意。
                  </p>
                </div>
                <div>
                  <FieldLabel>最大 Token 数</FieldLabel>
                  <input
                    type="number"
                    value={maxTokens}
                    min={256}
                    max={32768}
                    onChange={(e) =>
                      setMaxTokens(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    className="w-full px-4 py-2.5 rounded-lg outline-none transition-colors duration-150"
                    style={{ ...inputStyle, fontFamily: "var(--font-mono)" }}
                  />
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <Button
                    variant="outline"
                    size="md"
                    type="button"
                    onClick={handleTest}
                    disabled={testing}
                  >
                    <Plug size={16} strokeWidth={1.75} />
                    {testing ? "测试中…" : "测试连接"}
                  </Button>
                  <Button variant="primary" size="md" type="button">
                    <Save size={16} strokeWidth={1.75} />
                    保存
                  </Button>
                  {testResult === "ok" && (
                    <span
                      className="inline-flex items-center gap-1.5"
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 13,
                        color: "var(--success)",
                      }}
                    >
                      <CheckCircle2 size={16} strokeWidth={1.75} />
                      连接成功
                    </span>
                  )}
                  {testResult === "fail" && (
                    <span
                      className="inline-flex items-center gap-1.5"
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 13,
                        color: "var(--error)",
                      }}
                    >
                      <AlertCircle size={16} strokeWidth={1.75} />
                      请先填写 API Key
                    </span>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* 平台账号 */}
          {tab === "platforms" && (
            <Card className="p-6 lg:p-8">
              <h2
                className="mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 20,
                  fontWeight: 500,
                  color: "var(--foreground)",
                }}
              >
                平台账号
              </h2>
              <div className="flex flex-col gap-3">
                {platforms.map((p) => (
                  <div
                    key={p.name}
                    className="flex items-center justify-between p-3 rounded-lg gap-3"
                    style={{ background: "var(--background)" }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="shrink-0 flex items-center justify-center"
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: "var(--radius-sm)",
                          background: p.bg,
                          color: p.color,
                          fontFamily: "var(--font-sans)",
                          fontSize: 14,
                          fontWeight: 700,
                        }}
                      >
                        {p.initial}
                      </div>
                      <div className="min-w-0">
                        <p
                          className="truncate"
                          style={{
                            fontFamily: "var(--font-sans)",
                            fontSize: 14,
                            fontWeight: 500,
                            color: "var(--foreground)",
                          }}
                        >
                          {p.name}
                        </p>
                        <div className="mt-1">
                          {p.connected ? (
                            <Badge tone="success">已连接</Badge>
                          ) : (
                            <Badge tone="neutral">未连接</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant={p.connected ? "outline" : "primary"}
                      size="sm"
                      type="button"
                      onClick={() => togglePlatform(p.name)}
                    >
                      {p.connected ? "解绑" : "绑定"}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 数据管理 */}
          {tab === "data" && (
            <Card className="p-6 lg:p-8">
              <h2
                className="mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 20,
                  fontWeight: 500,
                  color: "var(--foreground)",
                }}
              >
                数据管理
              </h2>
              <div className="flex flex-col gap-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 13,
                        color: "var(--foreground)",
                      }}
                    >
                      存储用量
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 12,
                        color: "var(--muted-foreground)",
                      }}
                    >
                      0 MB / 1 GB
                    </span>
                  </div>
                  <div
                    className="w-full overflow-hidden"
                    style={{
                      height: 8,
                      borderRadius: "var(--radius-full)",
                      background: "var(--background)",
                    }}
                  >
                    <div
                      style={{
                        width: "0%",
                        height: "100%",
                        borderRadius: "var(--radius-full)",
                        background: "var(--primary)",
                      }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <Button variant="secondary" size="md" type="button">
                    <Download size={15} strokeWidth={1.75} />
                    导出数据
                  </Button>
                  <Button variant="secondary" size="md" type="button">
                    <Trash2 size={15} strokeWidth={1.75} />
                    清空缓存
                  </Button>
                </div>
                <div
                  className="pt-5"
                  style={{ borderTop: "1px solid var(--border)" }}
                >
                  <p
                    className="mb-3"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 13,
                      color: "var(--muted-foreground)",
                    }}
                  >
                    删除账号将清除所有数据且不可恢复，请谨慎操作。
                  </p>
                  <Button variant="destructive" size="md" type="button">
                    <Trash2 size={16} strokeWidth={1.75} />
                    删除账号
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* 通知设置 */}
          {tab === "notify" && (
            <Card className="p-6 lg:p-8">
              <h2
                className="mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 20,
                  fontWeight: 500,
                  color: "var(--foreground)",
                }}
              >
                通知设置
              </h2>
              <div className="flex flex-col">
                {[
                  {
                    label: "邮件通知",
                    desc: "重要操作与系统消息通过邮件提醒",
                    on: notifyEmail,
                    set: setNotifyEmail,
                  },
                  {
                    label: "推送通知",
                    desc: "浏览器内实时推送消息",
                    on: notifyPush,
                    set: setNotifyPush,
                  },
                  {
                    label: "选题提醒",
                    desc: "热点选题更新时及时提醒",
                    on: notifyTopic,
                    set: setNotifyTopic,
                  },
                  {
                    label: "数据周报",
                    desc: "每周一汇总上周运营数据",
                    on: notifyWeekly,
                    set: setNotifyWeekly,
                  },
                ].map((item, idx, arr) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-4 py-4"
                    style={{
                      borderBottom:
                        idx < arr.length - 1
                          ? "1px solid var(--border)"
                          : "none",
                    }}
                  >
                    <div className="min-w-0">
                      <p
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 14,
                          fontWeight: 500,
                          color: "var(--foreground)",
                        }}
                      >
                        {item.label}
                      </p>
                      <p
                        className="mt-0.5"
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 12,
                          color: "var(--muted-foreground)",
                        }}
                      >
                        {item.desc}
                      </p>
                    </div>
                    <Toggle on={item.on} onClick={() => item.set(!item.on)} />
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
