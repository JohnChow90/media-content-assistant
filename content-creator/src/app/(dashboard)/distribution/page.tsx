"use client";

import { useState, useCallback, useRef } from "react";
import { Zap, Loader2, FileText, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { SourceSelector } from "@/components/distribution/source-selector";
import { PlatformCard } from "@/components/distribution/platform-card";
import { ExportActions } from "@/components/distribution/export-actions";
import { generateAll } from "@/lib/distribution/content-generator";
import {
  DISTRIBUTION_PLATFORMS,
  type DistributionResult,
  type PlatformType,
  type PlatformContent,
  type PlatformStatus,
} from "@/lib/distribution/types";
import { saveDistribution, generateDistributionId } from "@/lib/store/distributions";
import { stripHtml } from "@/lib/utils/html";

export default function DistributionPage() {
  const [sourceTitle, setSourceTitle] = useState("");
  const [sourceContent, setSourceContent] = useState("");
  const [selected, setSelected] = useState(false);
  const [platforms, setPlatforms] = useState<PlatformContent[]>([]);
  const [generating, setGenerating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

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
      })),
    );
  }, []);

  const handleGenerateAll = useCallback(async () => {
    if (!sourceContent.trim() || generating) return;

    setGenerating(true);
    const controller = new AbortController();
    abortRef.current = controller;

    // 初始化为生成中状态
    setPlatforms(
      DISTRIBUTION_PLATFORMS.map((p) => ({
        platform: p.code,
        platformLabel: p.label,
        content: "",
        status: "generating" as PlatformStatus,
        wordCount: 0,
        maxLength: p.maxLength,
        prompt: p.systemPrompt,
      })),
    );

    const results = await generateAll(
      sourceTitle,
      sourceContent,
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

    setPlatforms(results);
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
  }, [sourceTitle, sourceContent, generating]);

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

  const handleContentChange = useCallback((platform: PlatformType, content: string) => {
    setPlatforms((prev) =>
      prev.map((p) =>
        p.platform === platform ? { ...p, content, wordCount: content.length } : p,
      ),
    );
  }, []);

  const doneCount = platforms.filter((p) => p.status === 'done').length;

  return (
    <div className="flex flex-col gap-6 animate-fade-up">
      <PageHeader
        title="多平台分发"
        description="将微信文章一键适配为小红书、知乎、视频号、抖音的文案格式"
      />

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
                    disabled={generating}
                  >
                    {generating ? (
                      <Loader2 className="size-3.5 mr-1 animate-spin" />
                    ) : (
                      <Zap className="size-3.5 mr-1" />
                    )}
                    {generating ? '生成中...' : '开始生成'}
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
                    正在并行生成多平台文案，已完成 {doneCount}/{platforms.length}
                  </span>
                </div>
              )}

              {/* 四平台卡片 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {platforms.map((p) => (
                  <PlatformCard
                    key={p.platform}
                    platform={p.platform}
                    content={p}
                    onContentChange={(content) => handleContentChange(p.platform, content)}
                    onRegenerate={() => handleRegenerate(p.platform)}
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
    </div>
  );
}
