"use client";

import { useState, useCallback, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Zap, Loader2, FileText, AlertCircle, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { SourceSelector } from "@/components/distribution/source-selector";
import { PlatformCard } from "@/components/distribution/platform-card";
import { ExportActions } from "@/components/distribution/export-actions";
import { UpgradeDialog } from "@/components/distribution/upgrade-dialog";
import { generateAll } from "@/lib/distribution/content-generator";
import { generatePlatformCover } from "@/lib/distribution/cover-generator";
import {
  DISTRIBUTION_PLATFORMS,
  type DistributionResult,
  type PlatformType,
  type PlatformContent,
  type PlatformStatus,
} from "@/lib/distribution/types";
import { saveDistribution, generateDistributionId } from "@/lib/store/distributions";
import { stripHtml } from "@/lib/utils/html";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import { isPlatformFree } from "@/lib/store/user-store";
import { getPlatformMeta } from "@/lib/store/user-store";

export default function DistributionPage() {
  const router = useRouter();
  const { user, isPro, ready } = useCurrentUser();
  const [sourceTitle, setSourceTitle] = useState("");
  const [sourceContent, setSourceContent] = useState("");
  const [selected, setSelected] = useState(false);
  const [platforms, setPlatforms] = useState<PlatformContent[]>([]);
  const [generating, setGenerating] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // 用户主渠道（PlatformCode 形式，可能是 wechat，但 wechat 不在 PlatformType 里）
  const primaryPlatformCode = user?.primaryPlatform;

  // 判断每个渠道是否被锁（非主渠道 + 非 Pro）
  const platformLocked = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const p of DISTRIBUTION_PLATFORMS) {
      // 主渠道免费 + Pro 全免费
      // 注意：用户的主渠道可能是 wechat，wechat 不在分发目标里
      // 所以如果用户主渠道是 wechat，所有 5 个分发目标都是 Pro 锁
      map[p.code] = !isPlatformFree(p.code, user);
    }
    return map;
  }, [user]);

  const handleSelectArticle = useCallback((title: string, content: string) => {
    setSourceTitle(title);
    setSourceContent(stripHtml(content));
    setSelected(true);
    // 重置平台状态
    setPlatforms(
      DISTRIBUTION_PLATFORMS.map((p) => ({
        platform: p.code,
        platformLabel: p.label,
        content: "",
        status: "pending" as PlatformStatus,
        wordCount: 0,
        maxLength: p.maxLength,
        prompt: p.systemPrompt,
        coverStatus: p.supportsCoverImage ? 'pending' : 'skipped',
      })),
    );
  }, []);

  const handleContentChange = useCallback((platform: PlatformType, content: string) => {
    setPlatforms((prev) =>
      prev.map((p) =>
        p.platform === platform ? { ...p, content, wordCount: content.length } : p,
      ),
    );
  }, []);

  // 生成单个平台的封面图（小红书/头条号）
  const handleGenerateCover = useCallback(
    async (platform: PlatformType) => {
      const config = DISTRIBUTION_PLATFORMS.find((p) => p.code === platform);
      if (!config?.supportsCoverImage) return;

      // 找到当前平台的文案内容
      const targetPlatform = platforms.find((p) => p.platform === platform);
      if (!targetPlatform?.content) return;

      // 标记为生成中
      setPlatforms((prev) =>
        prev.map((p) =>
          p.platform === platform ? { ...p, coverStatus: 'generating' } : p,
        ),
      );

      const result = await generatePlatformCover(
        platform,
        sourceTitle,
        targetPlatform.content.slice(0, 200),
      );

      setPlatforms((prev) =>
        prev.map((p) =>
          p.platform === platform
            ? {
                ...p,
                coverImage: result.url || undefined,
                coverStatus: result.url ? 'done' : 'error',
              }
            : p,
        ),
      );
    },
    [platforms, sourceTitle],
  );

  // 文案全部生成完后，自动为支持封面图的平台生成封面
  const autoGenerateCovers = useCallback(
    async (completedPlatforms: PlatformContent[]) => {
      const coverPlatforms = completedPlatforms.filter(
        (p) =>
          p.status === 'done' &&
          DISTRIBUTION_PLATFORMS.find((cfg) => cfg.code === p.platform)?.supportsCoverImage,
      );

      // 并发生成封面图
      await Promise.allSettled(
        coverPlatforms.map((p) => handleGenerateCover(p.platform)),
      );
    },
    [handleGenerateCover],
  );

  const handleGenerateAll = useCallback(async () => {
    if (!sourceContent.trim() || generating) return;

    setGenerating(true);
    const controller = new AbortController();
    abortRef.current = controller;

    // 只生成未锁定的平台
    const allowedPlatforms = DISTRIBUTION_PLATFORMS
      .filter((p) => !platformLocked[p.code])
      .map((p) => p.code);

    // 初始化为生成中状态（只有未锁定的）
    setPlatforms((prev) =>
      prev.map((p) => ({
        ...p,
        status: platformLocked[p.platform] ? 'pending' : ('generating' as PlatformStatus),
      })),
    );

    const results = await generateAll(
      sourceTitle,
      sourceContent,
      allowedPlatforms,
      (platform, status, content) => {
        setPlatforms((prev) =>
          prev.map((p) =>
            p.platform === platform
              ? { ...p, status: status as PlatformStatus, content: content || p.content, wordCount: content?.length || p.wordCount }
              : p,
          ),
        );
      },
      controller.signal,
    );

    // 把结果合并回完整列表
    setPlatforms((prev) =>
      prev.map((p) => {
        const result = results.find((r) => r.platform === p.platform);
        return result || p;
      }),
    );

    setGenerating(false);
    abortRef.current = null;

    // 保存到历史记录
    const result: DistributionResult = {
      id: generateDistributionId(),
      sourceTitle,
      sourceContent,
      platforms: results,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveDistribution(result);

    // 文案生成完后，自动为小红书/头条号生成封面图（失败不阻塞）
    autoGenerateCovers(results);
  }, [sourceTitle, sourceContent, generating, platformLocked, autoGenerateCovers]);

  const handleRegenerate = useCallback(
    async (platform: PlatformType) => {
      if (!sourceContent.trim() || generating) return;
      const { generateForPlatform } = await import('@/lib/distribution/content-generator');
      setPlatforms((prev) =>
        prev.map((p) =>
          p.platform === platform ? { ...p, status: 'generating' as PlatformStatus } : p,
        ),
      );
      const result = await generateForPlatform(sourceTitle, sourceContent, platform);
      setPlatforms((prev) =>
        prev.map((p) => (p.platform === platform ? result : p)),
      );
    },
    [sourceTitle, sourceContent, generating],
  );

  const doneCount = platforms.filter((p) => p.status === 'done').length;
  const allowedCount = Object.values(platformLocked).filter((v) => !v).length;

  // 等待用户状态加载
  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // 未登录：引导注册本地账号
  if (!user) {
    return (
      <div className="flex flex-col gap-6 animate-fade-up">
        <PageHeader
          title="多渠道分发"
          description="将公众号文章一键改写为小红书、知乎、视频号、抖音、头条号风格"
        />
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center rounded-2xl border border-border bg-card">
          <div className="flex size-14 items-center justify-center rounded-xl bg-primary/10 mb-4">
            <Crown className="size-6 text-primary" />
          </div>
          <h3 className="text-base font-semibold text-foreground mb-1">
            登录后开始使用
          </h3>
          <p className="text-sm text-muted-foreground mb-4 max-w-xs">
            选择 1 个主渠道免费使用，其他渠道升级 Pro 解锁
          </p>
          <div className="flex items-center gap-2">
            <Button onClick={() => router.push('/login')}>
              登录
            </Button>
            <Button variant="outline" onClick={() => router.push('/register')}>
              注册新账号
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-up">
      <PageHeader
        title="多渠道分发"
        description="将公众号文章一键改写为小红书、知乎、视频号、抖音、头条号风格"
      />

      {/* Pro 状态提示条 */}
      {user && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-muted/30">
          {isPro ? (
            <>
              <Crown className="size-4 text-primary" />
              <span className="text-sm text-foreground">
                Pro 用户 · 全部 {DISTRIBUTION_PLATFORMS.length} 个渠道可用
              </span>
            </>
          ) : (
            <>
              <FileText className="size-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                主渠道：
                <strong className="text-foreground">
                  {primaryPlatformCode ? getPlatformMeta(primaryPlatformCode)?.label : '未设置'}
                </strong>
                （免费）· 其他 {DISTRIBUTION_PLATFORMS.length - 1} 个渠道需升级 Pro
              </span>
              <Button
                variant="outline"
                size="xs"
                className="ml-auto btn-press"
                onClick={() => setShowUpgrade(true)}
              >
                <Crown className="size-3 mr-1" />
                升级 Pro
              </Button>
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5">
        {/* 左侧：文章来源选择 */}
        <aside>
          <SourceSelector onSelect={handleSelectArticle} selected={selected} />
        </aside>

        {/* 右侧：生成与预览 */}
        <div className="flex flex-col gap-4 min-w-0">
          {/* 已选文章 + 操作按钮 */}
          {selected ? (
            <>
              {/* 当前源内容卡片 */}
              <div
                className="flex items-center gap-3 p-4 rounded-2xl"
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                }}
              >
                <div
                  className="flex items-center justify-center shrink-0"
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--brand-50)',
                    color: 'var(--primary)',
                  }}
                >
                  <FileText size={16} strokeWidth={1.75} />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate"
                    style={{
                      fontFamily: 'var(--font-sans)',
                      fontSize: 14,
                      fontWeight: 600,
                      color: 'var(--foreground)',
                    }}
                  >
                    {sourceTitle}
                  </p>
                  <p
                    className="mt-0.5"
                    style={{
                      fontFamily: 'var(--font-sans)',
                      fontSize: 12,
                      color: 'var(--muted-foreground)',
                    }}
                  >
                    {sourceContent.length} 字符 · 来源文章
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    className="btn-press"
                    onClick={handleGenerateAll}
                    disabled={generating || allowedCount === 0}
                  >
                    {generating ? (
                      <Loader2 className="size-3.5 mr-1 animate-spin" />
                    ) : (
                      <Zap className="size-3.5 mr-1" />
                    )}
                    {generating ? '生成中...' : `生成 ${allowedCount} 个渠道`}
                  </Button>
                  <ExportActions sourceTitle={sourceTitle} platforms={platforms} disabled={generating} />
                </div>
              </div>

              {/* 进度提示条 */}
              {generating && (
                <div
                  className="flex items-center gap-2 p-3 rounded-xl animate-fade-up"
                  style={{
                    background: 'var(--brand-50)',
                    color: 'var(--primary)',
                  }}
                >
                  <Loader2 size={14} strokeWidth={1.75} className="animate-spin" />
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12 }}>
                    正在并行生成多平台文案，已完成 {doneCount}/{allowedCount}
                  </span>
                </div>
              )}

              {/* 平台卡片网格 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {platforms.map((p) => (
                  <PlatformCard
                    key={p.platform}
                    platform={p.platform}
                    content={p}
                    onContentChange={(content) => handleContentChange(p.platform, content)}
                    onRegenerate={() => handleRegenerate(p.platform)}
                    onRegenerateCover={() => handleGenerateCover(p.platform)}
                    isLocked={platformLocked[p.platform]}
                    onLockedClick={() => setShowUpgrade(true)}
                  />
                ))}
              </div>
            </>
          ) : (
            /* 未选择文章时的引导 */
            <div
              className="flex flex-col items-center justify-center min-h-[400px] text-center rounded-2xl"
              style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
              }}
            >
              <div
                className="flex items-center justify-center mb-4"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--brand-50)',
                  color: 'var(--primary)',
                }}
              >
                <AlertCircle size={24} strokeWidth={1.75} />
              </div>
              <p
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'var(--foreground)',
                }}
              >
                请从左侧选择一篇文章
              </p>
              <p
                className="mt-1"
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 13,
                  color: 'var(--muted-foreground)',
                }}
              >
                可以从微信草稿箱读取，或手动粘贴内容
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 升级引导弹窗 */}
      <UpgradeDialog open={showUpgrade} onOpenChange={setShowUpgrade} />
    </div>
  );
}
