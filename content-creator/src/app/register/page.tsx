'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/supabase/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PenLine, Sparkles, Shield, Zap, Loader2, ChevronRight, CheckCircle2 } from 'lucide-react';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { signUp, isConfigured } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const { error } = await signUp(email, password, displayName);

    if (error) {
      setError(
        error.message === 'User already registered'
          ? '该邮箱已被注册'
          : error.message
      );
      setIsLoading(false);
    } else {
      if (!isConfigured) {
        // 本地模式：直接跳转到首页
        router.push('/');
      } else {
        setSuccess(true);
        setIsLoading(false);
      }
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen">
        {/* Left: Brand Panel */}
        <div className="relative hidden w-1/2 lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] p-12">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                'linear-gradient(to right, oklch(1 0 0 / 0.3) 1px, transparent 1px), linear-gradient(to bottom, oklch(1 0 0 / 0.3) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          <div className="pointer-events-none absolute -top-40 -right-40 size-[500px] rounded-full bg-primary/10 blur-[120px] animate-float" />
          <div className="pointer-events-none absolute -bottom-40 -left-40 size-[400px] rounded-full bg-chart-2/8 blur-[100px] animate-float-delayed" />
          <div className="pointer-events-none absolute top-1/4 left-1/3 size-[200px] rounded-full bg-primary/5 blur-[80px] animate-float" style={{ animationDuration: '8s' }} />
          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm shadow-glass">
                <PenLine className="size-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-white">内容创作助手</h1>
                <p className="text-sm text-white/50">智能创作 · 高效运营</p>
              </div>
            </div>
          </div>
          <div className="relative space-y-8">
            <h2 className="text-3xl font-bold tracking-tight text-white">
              开启你的
              <br />
              <span className="text-primary/80">内容创作之旅</span>
            </h2>
          </div>
          <div className="relative text-xs text-white/30">© 2026 内容创作助手</div>
        </div>

        {/* Right: Success Panel */}
        <div className="flex w-full lg:w-1/2 items-center justify-center bg-gradient-to-br from-background via-background to-muted/30 p-6">
          <div className="w-full max-w-sm text-center animate-in-up">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-success/10 mb-6">
              <CheckCircle2 className="size-8 text-success" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight mb-2">注册成功</h2>
            <p className="text-sm text-muted-foreground mb-8 leading-relaxed">
              请查收邮件并点击确认链接完成注册
            </p>
            <Button
              className="w-full h-10"
              onClick={() => router.push('/login')}
            >
              <ChevronRight className="mr-1.5 size-4" />
              前往登录
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* ── Left: Brand Panel ── */}
      <div className="relative hidden w-1/2 lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] p-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(to right, oklch(1 0 0 / 0.3) 1px, transparent 1px), linear-gradient(to bottom, oklch(1 0 0 / 0.3) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="pointer-events-none absolute -top-40 -right-40 size-[500px] rounded-full bg-primary/10 blur-[120px] animate-float" />
        <div className="pointer-events-none absolute -bottom-40 -left-40 size-[400px] rounded-full bg-chart-2/8 blur-[100px] animate-float-delayed" />
        <div className="pointer-events-none absolute top-1/3 left-1/4 size-[200px] rounded-full bg-primary/5 blur-[80px] animate-float" style={{ animationDuration: '8s' }} />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm shadow-glass">
              <PenLine className="size-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">内容创作助手</h1>
              <p className="text-sm text-white/50">智能创作 · 高效运营</p>
            </div>
          </div>
        </div>

        <div className="relative space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl font-bold tracking-tight text-white">
              开启你的
              <br />
              <span className="text-primary/80">内容创作之旅</span>
            </h2>
            <p className="max-w-md text-base leading-relaxed text-white/60">
              注册即可体验 AI 驱动的多平台内容创作与运营管理。
            </p>
          </div>

          <div className="space-y-4">
            {[
              { icon: Zap, text: 'AI 智能写作与热点分析' },
              { icon: Shield, text: '多平台统一管理与发布' },
              { icon: Sparkles, text: '数据驱动的内容策略' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.text} className="flex items-center gap-3 text-sm text-white/70">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-white/8">
                    <Icon className="size-3.5 text-primary/70" />
                  </div>
                  {item.text}
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative text-xs text-white/30">© 2026 内容创作助手</div>
      </div>

      {/* ── Right: Form Panel ── */}
      <div className="flex w-full lg:w-1/2 items-center justify-center bg-gradient-to-br from-background via-background to-muted/30 p-6">
        <div className="w-full max-w-sm animate-in-up">
          {/* Mobile brand */}
          <div className="mb-8 flex flex-col items-center lg:hidden">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary shadow-lg shadow-primary/20 mb-3">
              <PenLine className="size-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-semibold">内容创作助手</h1>
            <p className="text-sm text-muted-foreground">智能创作 · 高效运营</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold tracking-tight">创建账号</h2>
              <p className="text-sm text-muted-foreground">注册以开始使用内容创作助手</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-destructive/20 bg-destructive/8 px-4 py-3 text-sm text-destructive animate-in-fade">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="displayName">昵称</Label>
                <Input
                  id="displayName"
                  type="text"
                  placeholder="你的昵称"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={isLoading}
                  className="h-10"
                />
              </div>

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
                <Label htmlFor="password">密码</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="至少6个字符"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  disabled={isLoading}
                  className="h-10"
                />
              </div>

              <Button type="submit" className="w-full h-10" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <ChevronRight className="mr-1.5 size-4" />
                )}
                注册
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
              已有账号？{' '}
              <Link href="/login" className="font-medium text-primary hover:text-primary/80 transition-colors">
                登录
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
