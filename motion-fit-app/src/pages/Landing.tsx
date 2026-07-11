import { useNavigate } from "react-router-dom";
import { Sparkles, Share2, BarChart3, CalendarCheck } from "lucide-react";

const features = [
  { icon: Sparkles, title: "AI智能选题", desc: "基于热点趋势与读者画像，智能推荐高潜力选题方向" },
  { icon: Share2, title: "多平台分发", desc: "一键适配多平台格式，高效触达更广泛的读者群体" },
  { icon: BarChart3, title: "数据分析", desc: "实时追踪阅读数据，精准了解内容表现与读者反馈" },
  { icon: CalendarCheck, title: "排期管理", desc: "可视化内容日历，轻松规划发布节奏与创作计划" },
];

export default function Landing() {
  const navigate = useNavigate();
  const goLogin = () => navigate("/login");

  return (
    <main className="min-h-screen font-sans antialiased">
      {/* Navigation */}
      <nav
        className="sticky top-0 z-50 w-full"
        style={{ background: "var(--background)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
          <span
            className="text-lg font-semibold truncate"
            style={{ fontFamily: "var(--font-sans)", color: "var(--foreground)" }}
          >
            Content AI
          </span>
          <div className="flex items-center gap-6">
            <a
              href="#features"
              className="hidden sm:inline-flex items-center justify-center whitespace-nowrap text-sm"
              style={{ fontFamily: "var(--font-sans)", color: "var(--muted-foreground)" }}
            >
              功能介绍
            </a>
            <button
              type="button"
              onClick={goLogin}
              className="inline-flex items-center justify-center whitespace-nowrap text-sm"
              style={{ fontFamily: "var(--font-sans)", color: "var(--muted-foreground)" }}
            >
              登录
            </button>
            <button
              type="button"
              onClick={goLogin}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium btn-press"
              style={{
                fontFamily: "var(--font-sans)",
                background: "var(--primary)",
                color: "var(--primary-foreground)",
              }}
            >
              注册
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 md:py-28 lg:py-36" style={{ background: "var(--background)" }}>
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h1
            className="mb-6"
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 400,
              lineHeight: 1.15,
              color: "var(--foreground)",
              fontSize: "clamp(40px, 6vw, 68px)",
              textWrap: "balance",
              wordBreak: "keep-all",
              overflowWrap: "break-word",
            }}
          >
            让AI成为你的内容创作搭档
          </h1>
          <p
            className="mx-auto mb-10 max-w-2xl text-lg md:text-xl"
            style={{ fontFamily: "var(--font-sans)", color: "var(--muted-foreground)", lineHeight: 1.6 }}
          >
            选题、写作、分发，一个工具搞定全部内容运营流程
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              type="button"
              onClick={goLogin}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-lg px-8 py-3 text-base font-semibold btn-press"
              style={{
                fontFamily: "var(--font-sans)",
                background: "var(--primary)",
                color: "var(--primary-foreground)",
                boxShadow: "var(--shadow-md)",
              }}
            >
              立即开始
            </button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 md:py-24" style={{ background: "var(--card)" }}>
        <div className="max-w-6xl mx-auto px-6">
          <h2
            className="mb-12 text-center"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "clamp(24px, 3vw, 36px)",
              fontWeight: 600,
              color: "var(--foreground)",
              textWrap: "balance",
              wordBreak: "keep-all",
              overflowWrap: "break-word",
            }}
          >
            核心功能
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="flex flex-col items-start p-6 rounded-2xl"
                  style={{
                    background: "var(--background)",
                    border: "1px solid var(--border)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div
                    className="mb-4 inline-flex items-center justify-center w-12 h-12 rounded-xl"
                    style={{ background: "var(--brand-50)", color: "var(--primary)" }}
                  >
                    <Icon size={24} strokeWidth={1.75} />
                  </div>
                  <h3
                    className="mb-2 text-base font-semibold"
                    style={{ fontFamily: "var(--font-sans)", color: "var(--foreground)" }}
                  >
                    {f.title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ fontFamily: "var(--font-sans)", color: "var(--muted-foreground)" }}
                  >
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24" style={{ background: "var(--brand-50)" }}>
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2
            className="mb-4"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(28px, 3.5vw, 48px)",
              fontWeight: 400,
              lineHeight: 1.2,
              color: "var(--foreground)",
              textWrap: "balance",
              wordBreak: "keep-all",
              overflowWrap: "break-word",
            }}
          >
            开始你的AI内容创作之旅
          </h2>
          <p
            className="mb-8 text-base md:text-lg"
            style={{ fontFamily: "var(--font-sans)", color: "var(--muted-foreground)" }}
          >
            从选题到发布，AI全程陪伴你的创作过程
          </p>
          <button
            type="button"
            onClick={goLogin}
            className="inline-flex items-center justify-center whitespace-nowrap rounded-lg px-8 py-3 text-base font-semibold btn-press"
            style={{
              fontFamily: "var(--font-sans)",
              background: "var(--primary)",
              color: "var(--primary-foreground)",
              boxShadow: "var(--shadow-md)",
            }}
          >
            立即开始
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8" style={{ background: "var(--background)", borderTop: "1px solid var(--border)" }}>
        <div className="max-w-6xl mx-auto px-6 text-center">
          <p className="text-sm" style={{ fontFamily: "var(--font-sans)", color: "var(--muted-foreground)" }}>
            © 2026 Content AI. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
