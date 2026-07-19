import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PenLine, Check } from "lucide-react";

interface TextFieldProps {
  label: string;
  type: string;
  placeholder?: string;
}

function TextField({ label, type, placeholder }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="space-y-1.5">
      <label
        className="block text-sm font-medium"
        style={{ color: "var(--foreground)" }}
      >
        {label}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="w-full h-11 px-4 text-sm outline-none transition-colors"
        style={{
          background: "var(--card)",
          border: `1px solid ${focused ? "var(--ring)" : "var(--border)"}`,
          borderRadius: "var(--radius-md)",
          color: "var(--foreground)",
          fontFamily: "var(--font-sans)",
        }}
      />
    </div>
  );
}

const features = [
  "智能选题与大纲生成，告别灵感枯竭",
  "多平台适配，一键发布到多个内容平台",
  "数据分析与读者画像，精准了解你的受众",
  "团队协作与内容审核，高效管理创作流程",
];

export default function Register() {
  const navigate = useNavigate();

  return (
    <main
      className="w-full min-h-screen flex flex-col lg:flex-row font-sans antialiased"
      style={{ background: "var(--background)", color: "var(--foreground)" }}
    >
      {/* Left Panel — Brand Showcase */}
      <section
        className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-16"
        style={{ background: "var(--card)" }}
      >
        <div className="max-w-md space-y-10">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: "var(--primary)" }}
            >
              <PenLine size={20} strokeWidth={1.75} color="var(--primary-foreground)" />
            </div>
            <span
              className="text-lg font-semibold tracking-tight"
              style={{ fontFamily: "var(--font-sans)", color: "var(--foreground)" }}
            >
              内容创作助手
            </span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-light leading-tight"
            style={{
              fontFamily: "var(--font-display)",
              color: "var(--foreground)",
              textWrap: "balance",
              wordBreak: "keep-all",
              overflowWrap: "break-word",
            }}
          >
            创建账号
          </h1>

          <p
            className="text-base leading-relaxed"
            style={{ fontFamily: "var(--font-serif)", color: "var(--muted-foreground)" }}
          >
            开启你的AI内容创作之旅，让灵感与效率并行。
          </p>

          <ul className="space-y-4">
            {features.map((t) => (
              <li key={t} className="flex items-start gap-3">
                <span
                  className="mt-1 shrink-0 w-5 h-5 rounded-full flex items-center justify-center"
                  style={{ background: "var(--brand-100)", color: "var(--primary)" }}
                >
                  <Check size={12} strokeWidth={1.75} />
                </span>
                <span className="text-sm leading-relaxed" style={{ color: "var(--foreground)" }}>
                  {t}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Right Panel — Register Form */}
      <section className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-16">
        <div className="w-full max-w-sm space-y-8">
          <div>
            <h2
              className="text-2xl font-semibold"
              style={{ fontFamily: "var(--font-sans)", color: "var(--foreground)" }}
            >
              注册
            </h2>
            <p className="mt-2 text-sm" style={{ color: "var(--muted-foreground)" }}>
              填写以下信息创建你的账号
            </p>
          </div>

          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              navigate("/dashboard");
            }}
          >
            <TextField label="用户名" type="text" placeholder="请输入用户名" />
            <TextField label="邮箱" type="email" placeholder="请输入邮箱地址" />
            <TextField label="密码" type="password" placeholder="请设置密码" />
            <TextField label="确认密码" type="password" placeholder="请再次输入密码" />

            <div className="flex items-start gap-2.5">
              <input
                id="agreement"
                type="checkbox"
                className="mt-0.5 shrink-0 w-4 h-4 rounded"
                style={{ accentColor: "var(--primary)" }}
              />
              <label
                htmlFor="agreement"
                className="text-sm leading-relaxed"
                style={{ color: "var(--muted-foreground)" }}
              >
                我已阅读并同意服务条款
              </label>
            </div>

            <button
              type="submit"
              className="w-full h-11 text-sm font-medium rounded-lg transition-colors btn-press"
              style={{
                background: "var(--primary)",
                color: "var(--primary-foreground)",
                fontFamily: "var(--font-sans)",
                borderRadius: "var(--radius-sm)",
              }}
            >
              注册
            </button>
          </form>

          <p className="text-center text-sm" style={{ color: "var(--muted-foreground)" }}>
            已有账号？
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="font-medium underline underline-offset-4 transition-colors ml-1"
              style={{ color: "var(--primary)" }}
            >
              登录
            </button>
          </p>

          <p className="text-center text-xs" style={{ color: "var(--muted-foreground)" }}>
            © 2026 内容创作助手. All rights reserved.
          </p>
        </div>
      </section>
    </main>
  );
}
