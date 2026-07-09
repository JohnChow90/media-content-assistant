import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Mail, Lock, Sparkles, Share2, BarChart3, CalendarCheck } from "lucide-react";
import { Button } from "../components/ui/primitives";

const FEATURES = [
  { icon: Sparkles, label: "AI智能选题" },
  { icon: Share2, label: "多平台分发" },
  { icon: BarChart3, label: "数据分析" },
  { icon: CalendarCheck, label: "排期管理" },
];

export default function Login() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      navigate("/dashboard");
    }, 600);
  }

  return (
    <main className="min-h-screen flex items-center justify-center" style={{ background: "var(--background)" }}>
      <div className="flex w-full max-w-6xl min-h-[600px] overflow-hidden">
        {/* 左：品牌面板 */}
        <div
          className="hidden lg:flex lg:w-1/2 flex-col justify-between p-10 relative"
          style={{ background: "var(--card)", border: "1px solid var(--border)" }}
        >
          <div
            className="absolute inset-0 opacity-5 pointer-events-none grid-texture"
          />
          <div className="relative z-10 flex items-center gap-3 mb-12">
            <div className="w-10 h-10 flex items-center justify-center" style={{ background: "var(--primary)" }}>
              <span className="text-lg font-bold font-heading" style={{ color: "var(--primary-foreground)" }}>
                C
              </span>
            </div>
            <span className="font-heading text-sm font-semibold tracking-widest uppercase">
              Content AI
            </span>
          </div>
          <div className="relative z-10 flex flex-col gap-6">
            <h1 className="font-heading text-3xl font-bold tracking-wider uppercase" style={{ textWrap: "balance" }}>
              内容创作助手
            </h1>
            <p className="text-base text-muted-foreground">智能创作 · 高效运营</p>
            <ul className="flex flex-col gap-4 mt-6">
              {FEATURES.map((f) => (
                <li key={f.label} className="flex items-center gap-3">
                  <span className="w-8 h-8 flex items-center justify-center shrink-0 bg-muted">
                    <f.icon className="w-4 h-4 text-primary" />
                  </span>
                  <span className="text-sm">{f.label}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative z-10">
            <p className="font-heading text-xs text-muted-foreground" style={{ letterSpacing: "0.08em", textTransform: "uppercase" }}>
              © 2026 Content AI. All rights reserved.
            </p>
          </div>
        </div>

        {/* 右：登录表单 */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 lg:p-12" style={{ background: "var(--background)" }}>
          <div className="w-full max-w-sm flex flex-col gap-8 animate-fade-up">
            <div className="flex flex-col gap-2">
              <h2 className="font-heading text-2xl font-bold tracking-wider uppercase">欢迎回来</h2>
              <p className="text-sm text-muted-foreground">登录以继续使用内容创作助手</p>
            </div>
            <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
              <label className="flex flex-col gap-1.5">
                <span className="font-heading text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                  邮箱
                </span>
                <span className="flex items-center gap-2 px-3 py-2.5 bg-input border border-border focus-within:border-ring focus-within:outline focus-within:outline-2 focus-within:outline-ring focus-within:outline-offset-1" style={{ borderRadius: "var(--radius)" }}>
                  <Mail className="w-4 h-4 shrink-0 text-muted-foreground" />
                  <input
                    type="email"
                    required
                    placeholder="your@email.com"
                    className="w-full bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
                    aria-label="邮箱"
                  />
                </span>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-heading text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                  密码
                </span>
                <span className="flex items-center gap-2 px-3 py-2.5 bg-input border border-border focus-within:border-ring focus-within:outline focus-within:outline-2 focus-within:outline-ring focus-within:outline-offset-1" style={{ borderRadius: "var(--radius)" }}>
                  <Lock className="w-4 h-4 shrink-0 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    className="w-full bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
                    aria-label="密码"
                  />
                </span>
              </label>
              <Button type="submit" variant="primary" size="lg" className="w-full">
                {loading ? "登录中…" : "登录"}
              </Button>
            </form>
            <p className="text-center text-xs text-muted-foreground">
              还没有账号？
              <Link to="/register" className="font-semibold text-primary ml-1">
                注册账号
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
