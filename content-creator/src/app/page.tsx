'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Share2, BarChart3, CalendarCheck, Crown } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { useCurrentUser } from '@/lib/hooks/use-current-user';

const features = [
  { icon: Sparkles, title: 'AI智能选题', desc: '基于热点趋势与读者画像，智能推荐高潜力选题方向' },
  { icon: Share2, title: '多平台分发', desc: '一键适配多平台格式，高效触达更广泛的读者群体' },
  { icon: BarChart3, title: '数据分析', desc: '实时追踪阅读数据，精准了解内容表现与读者反馈' },
  { icon: CalendarCheck, title: '排期管理', desc: '可视化内容日历，轻松规划发布节奏与创作计划' },
];

export default function Home() {
  // P5 修复：统一走 useCurrentUser，兼容本地模式和 Supabase 模式
  // 避免直接调 getCurrentUser() 导致 Supabase 模式下 isPro 状态不准
  const { user, ready, isPro } = useCurrentUser();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const isLoggedIn = mounted && ready && !!user;
  const displayName = user?.displayName || user?.email?.split('@')[0] || '用户';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <main className="min-h-screen antialiased">
      {/* ── Navigation ── */}
      <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            <span className="font-display text-lg text-foreground">Content AI</span>
          </Link>
          <div className="flex items-center gap-6">
            <Link
              href="#features"
              className="hidden text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
            >
              功能介绍
            </Link>
            {isLoggedIn ? (
              <>
                <Link
                  href="/dashboard"
                  className="btn-press inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-card transition-colors hover:bg-primary/90"
                >
                  立即开始
                </Link>
                {/* 静态用户头像（非交互，仅展示登录状态） */}
                <div className="relative" title={`${displayName}${isPro ? ' · Pro' : ''}`}>
                  <div
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      isPro
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-primary/10 text-primary'
                    }`}
                  >
                    {initial}
                  </div>
                  {isPro && (
                    <span
                      className="absolute -right-0.5 -top-0.5 flex size-3.5 items-center justify-center rounded-full bg-amber-500 text-white ring-2 ring-background"
                      title="Pro 用户"
                    >
                      <Crown className="size-2.5" />
                    </span>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  登录
                </Link>
                <Link
                  href="/register"
                  className="btn-press inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-card transition-colors hover:bg-primary/90"
                >
                  注册
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="py-20 md:py-28 lg:py-36">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <span className="eyebrow mb-5 inline-block">CONTENT · AI · WORKFLOW</span>
          <h1
            className="font-display mb-6"
            style={{
              fontWeight: 400,
              lineHeight: 1.15,
              color: 'var(--foreground)',
              fontSize: 'clamp(36px, 5vw, 56px)',
              textWrap: 'balance',
              wordBreak: 'keep-all',
              overflowWrap: 'break-word',
            }}
          >
            让AI成为你的内容创作搭档
          </h1>
          <p
            className="mx-auto mb-10 max-w-2xl text-lg md:text-xl text-muted-foreground"
            style={{ lineHeight: 1.6 }}
          >
            选题、写作、分发，一个工具搞定全部内容运营流程
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/login"
              className="btn-press inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-primary px-8 py-3 text-base font-semibold text-primary-foreground shadow-card transition-colors hover:bg-primary/90"
            >
              立即开始
            </Link>
            <Link
              href="#features"
              className="btn-press inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-border bg-card px-8 py-3 text-base font-medium text-foreground transition-colors hover:bg-muted"
            >
              了解功能
            </Link>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="border-t border-border bg-card/50 py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 text-center">
            <span className="eyebrow mb-3 inline-block">FEATURES</span>
            <h2
              className="font-display"
              style={{
                fontSize: 'clamp(24px, 3vw, 36px)',
                fontWeight: 400,
                color: 'var(--foreground)',
                textWrap: 'balance',
                wordBreak: 'keep-all',
                overflowWrap: 'break-word',
              }}
            >
              核心功能
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <Card key={f.title} className="bg-background py-5 transition-shadow hover:shadow-card-hover">
                  <CardContent className="flex flex-col items-start gap-4 px-5">
                    <div className="inline-flex size-12 items-center justify-center rounded-xl bg-brand-50 text-primary">
                      <Icon size={24} strokeWidth={1.75} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-medium text-foreground">{f.title}</h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="bg-brand-50 py-16 md:py-24">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2
            className="font-display mb-4"
            style={{
              fontSize: 'clamp(28px, 3.5vw, 48px)',
              fontWeight: 400,
              lineHeight: 1.2,
              color: 'var(--foreground)',
              textWrap: 'balance',
              wordBreak: 'keep-all',
              overflowWrap: 'break-word',
            }}
          >
            开始你的AI内容创作之旅
          </h2>
          <p className="mb-8 text-base md:text-lg text-muted-foreground">
            从选题到发布，AI全程陪伴你的创作过程
          </p>
          <Link
            href="/register"
            className="btn-press inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-primary px-8 py-3 text-base font-semibold text-primary-foreground shadow-card transition-colors hover:bg-primary/90"
          >
            免费注册
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-6xl px-6 text-center">
          <p className="text-sm text-muted-foreground">
            © 2026 Content AI. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
