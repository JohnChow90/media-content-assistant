import { useState } from "react";
import { User, Download, Trash2 } from "lucide-react";
import { PageHeading, Button } from "../components/ui/primitives";

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="relative inline-flex h-6 w-11 items-center btn-press shrink-0"
      style={{
        borderRadius: "var(--radius)",
        background: on ? "var(--primary)" : "var(--muted)",
        border: `1px solid ${on ? "var(--primary)" : "var(--border)"}`,
      }}
      aria-pressed={on}
    >
      <span
        className="inline-block w-4 h-4 transition-transform"
        style={{
          background: on ? "var(--primary-foreground)" : "var(--foreground)",
          transform: on ? "translateX(22px)" : "translateX(2px)",
        }}
      />
    </button>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="border border-border bg-card p-5" style={{ borderRadius: "var(--radius)" }}>
      <div className="eyebrow pb-3 mb-4" style={{ borderBottom: "1px solid var(--border)" }}>
        {title}
      </div>
      {children}
    </article>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="grid gap-1.5">
      <span className="font-heading text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <input
        defaultValue={value}
        className="h-10 px-3 bg-input border border-border text-sm text-foreground outline-none focus:border-ring focus:outline focus:outline-2 focus:outline-ring"
        style={{ borderRadius: "var(--radius)" }}
      />
    </label>
  );
}

export default function Settings() {
  const [emailNotify, setEmailNotify] = useState(true);
  const [pushNotify, setPushNotify] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  return (
    <>
      <PageHeading eyebrow="系统配置" title="系统设置" />

      <section className="grid gap-4 p-4 md:p-6 max-w-2xl">
        {/* 账户信息 */}
        <Card title="账户信息">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 flex items-center justify-center bg-muted">
              <User className="text-muted-foreground" style={{ width: 24, height: 24 }} />
            </div>
            <div className="grid gap-0.5">
              <span className="text-sm font-heading">平野先生</span>
              <span className="text-xs text-muted-foreground">内容创作者</span>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="昵称" value="平野先生" />
            <Field label="邮箱" value="pingye@example.com" />
          </div>
        </Card>

        {/* 通知设置 */}
        <Card title="通知设置">
          <div className="grid gap-4">
            <div className="flex items-center justify-between gap-3">
              <div className="grid gap-0.5 min-w-0">
                <span className="text-sm">邮件通知</span>
                <span className="text-xs text-muted-foreground">接收文章发布、评论等邮件提醒</span>
              </div>
              <Toggle on={emailNotify} onClick={() => setEmailNotify((v) => !v)} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="grid gap-0.5 min-w-0">
                <span className="text-sm">推送通知</span>
                <span className="text-xs text-muted-foreground">浏览器推送热点趋势和排期提醒</span>
              </div>
              <Toggle on={pushNotify} onClick={() => setPushNotify((v) => !v)} />
            </div>
          </div>
        </Card>

        {/* 外观设置 */}
        <Card title="外观设置">
          <div className="flex items-center justify-between gap-3">
            <div className="grid gap-0.5 min-w-0">
              <span className="text-sm">主题模式</span>
              <span className="text-xs text-muted-foreground">切换浅色/深色界面</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setTheme("light")}
                className="btn-press inline-flex items-center min-h-9 px-3 text-xs uppercase font-heading"
                style={{
                  borderRadius: "var(--radius)",
                  border: theme === "light" ? "1px solid var(--primary)" : "1px solid var(--border)",
                  color: theme === "light" ? "var(--primary)" : "var(--muted-foreground)",
                  background: theme === "light" ? "rgba(0,255,133,0.1)" : "var(--muted)",
                }}
              >
                浅色
              </button>
              <button
                onClick={() => setTheme("dark")}
                className="btn-press inline-flex items-center min-h-9 px-3 text-xs uppercase font-heading"
                style={{
                  borderRadius: "var(--radius)",
                  border: theme === "dark" ? "1px solid var(--primary)" : "1px solid var(--border)",
                  color: theme === "dark" ? "var(--primary)" : "var(--muted-foreground)",
                  background: theme === "dark" ? "rgba(0,255,133,0.1)" : "var(--muted)",
                }}
              >
                深色
              </button>
            </div>
          </div>
        </Card>

        {/* 数据管理 */}
        <Card title="数据管理">
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="primary" size="md">
              <Download style={{ width: 14, height: 14 }} />
              <span>导出数据</span>
            </Button>
            <Button variant="outline" size="md">
              <Trash2 style={{ width: 14, height: 14 }} />
              <span>清除缓存</span>
            </Button>
          </div>
        </Card>

        {/* 关于 */}
        <Card title="关于">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-heading">Content OS</span>
            <span className="text-xs text-muted-foreground">v1.2.0</span>
          </div>
        </Card>
      </section>
    </>
  );
}
