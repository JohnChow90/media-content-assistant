'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/supabase/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PenLine, Loader2, ChevronRight } from 'lucide-react';

const bullets = [
  'AI智能选题 — 基于热点趋势和受众画像，自动推荐高潜力选题方向',
  '多平台分发 — 一键适配公众号、头条、知乎等多个平台的格式要求',
  '数据分析 — 阅读量、粉丝增长、互动率等核心指标一目了然',
  '排期管理 — 内容日历视图，轻松规划发布节奏和选题储备',
];

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const { error } = await signIn(email, password);

    if (error) {
      setError(error.message === 'Invalid login credentials'
        ? '邮箱或密码错误'
        : error.message);
      setIsLoading(false);
    } else {
      router.push(redirect);
    }
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* ── Left: Brand Panel ── */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-50 p-12 lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'radial-gradient(var(--brand-500) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        {/* Top: Logo */}
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <PenLine className="size-5" />
            </div>
            <div>
              <h1 className="font-display text-lg text-foreground">内容创作助手</h1>
              <p className="text-sm text-muted-foreground">智能创作 · 高效运营</p>
            </div>
          </div>
        </div>

        {/* Center: Slogan + bullets */}
        <div className="relative space-y-8">
          <div className="space-y-3">
            <span className="eyebrow">WELCOME BACK</span>
            <h2
              className="font-display"
              style={{
                fontSize: 'clamp(32px, 4vw, 52px)',
                fontWeight: 400,
                lineHeight: 1.15,
                color: 'var(--foreground)',
                textWrap: 'balance',
                wordBreak: 'keep-all',
                overflowWrap: 'break-word',
              }}
            >
              多平台内容运营
              <br />
              一站式管理
            </h2>
            <p className="max-w-md font-serif text-base leading-relaxed text-muted-foreground">
              热点追踪、选题规划、智能写作、排期发布 ——
              让内容创作更高效，让运营数据更清晰。
            </p>
          </div>

          <ul className="space-y-3">
            {bullets.map((t) => (
              <li key={t} className="flex items-start gap-3">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                <span className="font-serif text-sm leading-relaxed text-foreground/80">{t}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom */}
        <div className="relative text-xs text-muted-foreground">© 2026 内容创作助手</div>
      </div>

      {/* ── Right: Form Panel ── */}
      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm animate-in-up">
          {/* Mobile brand (visible only on small screens) */}
          <div className="mb-8 flex flex-col items-center lg:hidden">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-card">
              <PenLine className="size-6" />
            </div>
            <h1 className="font-display text-xl text-foreground">内容创作助手</h1>
            <p className="text-sm text-muted-foreground">智能创作 · 高效运营</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-1">
              <h2 className="font-display text-2xl text-foreground" style={{ fontWeight: 400 }}>
                欢迎回来
              </h2>
              <p className="text-sm text-muted-foreground">登录以继续使用内容创作助手</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="animate-in-fade rounded-lg border border-destructive/20 bg-destructive/8 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  className="h-10"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">密码</Label>
                </div>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="h-10"
                />
              </div>

              <Button type="submit" className="btn-press h-10 w-full" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <ChevronRight className="mr-1.5 size-4" />
                )}
                登录
              </Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-3 text-muted-foreground">或者</span>
              </div>
            </div>

            <p className="text-center text-sm text-muted-foreground">
              还没有账号？{' '}
              <Link href="/register" className="font-medium text-primary transition-colors hover:text-primary/80">
                注册账号
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
