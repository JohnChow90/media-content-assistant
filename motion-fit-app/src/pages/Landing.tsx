import { Link } from "react-router-dom";
import {
  PenTool,
  Brain,
  Send,
  BarChart3,
  Sparkles,
} from "lucide-react";
import { Button } from "../components/ui/primitives";

const FEATURES = [
  {
    icon: Brain,
    title: "AI 智能选题",
    desc: "基于热点趋势和用户画像，AI 自动推荐高潜力选题，告别灵感枯竭。支持多平台数据聚合分析，精准定位内容方向。",
  },
  {
    icon: Send,
    title: "多平台分发",
    desc: "一键同步至微信公众号、头条、小红书等多个平台，自动适配各平台格式规范，大幅提升分发效率。",
  },
  {
    icon: BarChart3,
    title: "数据分析",
    desc: "实时追踪阅读量、点赞、转发等核心指标，AI 洞察内容表现，提供运营优化建议与增长策略。",
  },
];

const STATS = [
  { value: "50万+", label: "累计生成文章" },
  { value: "98.6%", label: "用户满意度" },
  { value: "12+", label: "支持平台" },
  { value: "3秒", label: "平均响应时间" },
];

export default function Landing() {
  return (
    <main>
      {/* 顶部导航 */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary flex items-center justify-center">
              <PenTool className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold tracking-tight font-heading">
              内容创作助手
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              产品介绍
            </a>
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              功能
            </a>
            <a href="#stats" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              定价
            </a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="outline" size="md">
                登录
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="md">
                免费试用
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-16 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(var(--foreground) 1px, transparent 1px), linear-gradient(90deg, var(--foreground) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6 py-24 md:py-32 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 border border-border mb-8">
            <span className="w-2 h-2 bg-primary rounded-full animate-pulse-dot" />
            <span className="font-heading text-xs text-muted-foreground tracking-wider uppercase">
              AI 驱动内容创作
            </span>
          </div>

          <h1 className="font-heading text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-tight animate-fade-up">
            智能创作
            <br className="md:hidden" />，高效运营
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed animate-fade-up" style={{ animationDelay: "0.1s" }}>
            AI 驱动的多平台内容创作与运营管理系统
          </p>

          <div className="flex items-center justify-center gap-4 mb-16 animate-fade-up" style={{ animationDelay: "0.2s" }}>
            <Link to="/register">
              <Button variant="primary" size="lg">
                立即开始
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" size="lg">
                了解更多
              </Button>
            </a>
          </div>

          <div className="inline-flex items-center gap-4 px-8 py-6 border border-border bg-card animate-fade-up" style={{ animationDelay: "0.3s" }}>
            <span className="font-heading text-4xl md:text-5xl font-bold text-primary">
              10,000+
            </span>
            <span className="text-sm text-muted-foreground">创作者信赖</span>
          </div>
        </div>
      </section>

      {/* 功能区 */}
      <section id="features" className="border-t border-border">
        <div className="max-w-7xl mx-auto px-6 py-24">
          <div className="text-center mb-16">
            <h2 className="font-heading text-3xl md:text-4xl font-bold mb-4">
              核心功能
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              为内容创作者打造的全流程 AI 工具
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-0">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="border border-border bg-card p-8 flex flex-col hover:bg-accent transition-colors"
              >
                <div className="w-12 h-12 border border-border flex items-center justify-center mb-6">
                  <f.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-heading text-xl font-bold mb-3">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 数据条 */}
      <section id="stats" className="border-t border-border bg-card">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-border">
            {STATS.map((s) => (
              <div key={s.label} className="py-12 px-8 text-center">
                <div className="font-heading text-3xl md:text-4xl font-bold text-primary mb-2">
                  {s.value}
                </div>
                <div className="text-sm text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 页脚 */}
      <footer className="border-t border-border bg-background">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-primary flex items-center justify-center">
                <Sparkles className="w-3 h-3 text-primary-foreground" />
              </div>
              <span className="text-sm text-muted-foreground">
                © 2026 内容创作助手. All rights reserved.
              </span>
            </div>
            <div className="flex items-center gap-6">
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                隐私政策
              </a>
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                服务条款
              </a>
              <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                联系我们
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
