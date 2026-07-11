import { useState } from "react";
import { useNavigate } from "react-router-dom";

interface TextFieldProps {
  label: string;
  type: string;
  placeholder?: string;
  autoComplete?: string;
}

function TextField({ label, type, placeholder, autoComplete }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label
        className="text-xs font-medium"
        style={{ fontFamily: "var(--font-sans)", color: "var(--text-500)" }}
      >
        {label}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="w-full h-11 px-4 text-sm outline-none transition-colors"
        style={{
          fontFamily: "var(--font-sans)",
          background: "var(--card)",
          border: `1px solid ${focused ? "var(--ring)" : "var(--border)"}`,
          borderRadius: "var(--radius-md)",
          color: "var(--foreground)",
          boxShadow: focused ? "var(--shadow-sm)" : "none",
        }}
      />
    </div>
  );
}

const bullets = [
  "AI智能选题 — 基于热点趋势和受众画像，自动推荐高潜力选题方向",
  "多平台分发 — 一键适配公众号、头条、知乎等多个平台的格式要求",
  "数据分析 — 阅读量、粉丝增长、互动率等核心指标一目了然",
  "排期管理 — 内容日历视图，轻松规划发布节奏和选题储备",
];

export default function Login() {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-screen font-sans antialiased">
      {/* Left Panel — Brand Showcase */}
      <div
        className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-center px-12 xl:px-20"
        style={{ background: "var(--card)" }}
      >
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: "radial-gradient(var(--brand-500) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <span
              className="flex items-center justify-center w-10 h-10 rounded-full text-white font-bold text-lg"
              style={{ background: "var(--brand-500)", fontFamily: "var(--font-sans)" }}
            >
              C
            </span>
            <span
              className="font-semibold tracking-[0.2em] uppercase text-sm"
              style={{ color: "var(--brand-500)", fontFamily: "var(--font-sans)" }}
            >
              CONTENT AI
            </span>
          </div>

          <h1
            className="mb-8"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(32px, 4vw, 52px)",
              fontWeight: 400,
              lineHeight: 1.15,
              color: "var(--foreground)",
              textWrap: "balance",
              wordBreak: "keep-all",
              overflowWrap: "break-word",
            }}
          >
            欢迎回来
          </h1>

          <ul className="flex flex-col gap-5">
            {bullets.map((t) => (
              <li key={t} className="flex items-start gap-3">
                <span
                  className="flex-shrink-0 w-2 h-2 rounded-full mt-2"
                  style={{ background: "var(--brand-500)" }}
                />
                <span
                  className="text-sm"
                  style={{ fontFamily: "var(--font-serif)", color: "var(--text-600)", lineHeight: 1.6 }}
                >
                  {t}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="absolute bottom-0 left-0 right-0 h-32 opacity-40"
          style={{ background: "linear-gradient(to top, var(--bg-200), transparent)" }}
        />
      </div>

      {/* Right Panel — Login Form */}
      <div
        className="flex w-full lg:w-1/2 flex-col items-center justify-center px-6 sm:px-12 py-12"
        style={{ background: "var(--background)" }}
      >
        <div className="w-full max-w-sm">
          {/* Mobile-only brand */}
          <div className="flex lg:hidden items-center justify-center gap-2 mb-10">
            <span
              className="flex items-center justify-center w-9 h-9 rounded-full text-white font-bold text-base"
              style={{ background: "var(--brand-500)", fontFamily: "var(--font-sans)" }}
            >
              C
            </span>
            <span
              className="font-semibold tracking-[0.18em] uppercase text-xs"
              style={{ color: "var(--brand-500)", fontFamily: "var(--font-sans)" }}
            >
              CONTENT AI
            </span>
          </div>

          {/* Form Card */}
          <div
            className="p-8 sm:p-10 rounded-2xl"
            style={{ background: "var(--background)", boxShadow: "var(--shadow-sm)" }}
          >
            <h2
              className="mb-8 text-center"
              style={{ fontFamily: "var(--font-sans)", fontSize: 22, fontWeight: 600, color: "var(--foreground)" }}
            >
              登录
            </h2>

            <form
              className="flex flex-col gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                navigate("/dashboard");
              }}
            >
              <TextField label="邮箱地址" type="email" placeholder="your@email.com" autoComplete="email" />
              <TextField label="密码" type="password" placeholder="输入密码" autoComplete="current-password" />

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded"
                    style={{ accentColor: "var(--brand-500)" }}
                  />
                  <span className="text-xs" style={{ fontFamily: "var(--font-sans)", color: "var(--text-500)" }}>
                    记住我
                  </span>
                </label>
                <a
                  href="#"
                  className="text-xs transition-colors hover:underline"
                  style={{ fontFamily: "var(--font-sans)", color: "var(--brand-500)" }}
                >
                  忘记密码?
                </a>
              </div>

              <button
                type="submit"
                className="w-full h-11 text-sm font-semibold text-white transition-all btn-press"
                style={{
                  fontFamily: "var(--font-sans)",
                  background: "var(--brand-500)",
                  border: "none",
                  borderRadius: "var(--radius-sm)",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                登录
              </button>
            </form>

            <p
              className="mt-6 text-center text-sm"
              style={{ fontFamily: "var(--font-sans)", color: "var(--text-500)" }}
            >
              还没有账号？
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="font-medium transition-colors hover:underline ml-1"
                style={{ color: "var(--brand-500)" }}
              >
                注册
              </button>
            </p>
          </div>

          <p
            className="mt-8 text-center text-xs"
            style={{ fontFamily: "var(--font-sans)", color: "var(--text-400)" }}
          >
            © 2026 Content AI. All rights reserved.
          </p>
        </div>
      </div>
    </main>
  );
}
