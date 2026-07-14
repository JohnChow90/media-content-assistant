'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/supabase/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PenLine, Loader2, ChevronRight, CheckCircle2 } from 'lucide-react';

const features = [
  '智能选题与大纲生成，告别灵感枯竭',
  '多平台适配，一键发布到多个内容平台',
  '数据分析与读者画像，精准了解你的受众',
  '团队协作与内容审核，高效管理创作流程',
];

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
        // 本地模式：直接跳转到仪表盘
        router.push('/dashboard');
      } else {
        setSuccess(true);
        setIsLoading(false);
      }
    }
  };

  if (success) {
    return (
      <main className="grid min-h-screen lg:grid-cols-2">
        {/* Left: Brand Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-50 p-12 lg:flex">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: 'radial-gradient(var(--brand-500) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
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
          <div className="relative space-y-8">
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
              开启你的
              <br />
              内容创作之旅
            </h2>
          </div>
          <div className="relative text-xs text-muted-foreground">© 2026 内容创作助手</div>
        </div>

        {/* Right: Success Panel */}
        <div className="flex items-center justify-center bg-background p-6">
          <div className="w-full max-w-sm animate-in-up text-center">
            <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-success/10">
              <CheckCircle2 className="size-8 text-success" />
            </div>
            <h2 className="font-display mb-2 text-2xl text-foreground" style={{ fontWeight: 400 }}>
              注册成功
            </h2>
            <p className="mb-8 text-sm leading-relaxed text-muted-foreground">
              请查收邮件并点击确认链接完成注册
            </p>
            <Button
              className="btn-press h-10 w-full"
              onClick={() => router.push('/login')}
            >
              <ChevronRight className="mr-1.5 size-4" />
              前往登录
            </Button>
          </div>
        </div>
      </main>
    );
  }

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

        <div className="relative space-y-8">
          <div className="space-y-3">
            <span className="eyebrow">GET STARTED</span>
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
              开启你的
              <br />
              内容创作之旅
            </h2>
            <p className="max-w-md font-serif text-base leading-relaxed text-muted-foreground">
              注册即可体验 AI 驱动的多平台内容创作与运营管理。
            </p>
          </div>

          <ul className="space-y-3">
            {features.map((t) => (
              <li key={t} className="flex items-start gap-3">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                <span className="font-serif text-sm leading-relaxed text-foreground/80">{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative text-xs text-muted-foreground">© 2026 内容创作助手</div>
      </div>

      {/* ── Right: Form Panel ── */}
      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm animate-in-up">
          {/* Mobile brand */}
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
                创建账号
              </h2>
              <p className="text-sm text-muted-foreground">注册以开始使用内容创作助手</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="animate-in-fade rounded-lg border border-destructive/20 bg-destructive/8 px-4 py-3 text-sm text-destructive">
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

              <Button type="submit" className="btn-press h-10 w-full" disabled={isLoading}>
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
              <Link href="/login" className="font-medium text-primary transition-colors hover:text-primary/80">
                登录
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
