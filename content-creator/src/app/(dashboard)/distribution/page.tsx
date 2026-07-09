"use client";

import { useState, useCallback, useRef } from "react";
import { Share2, Zap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  return (
    <div className="animate-in-fade">
      {/* 页面标题 */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Share2 className="size-6" />
            多平台分发
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            将微信文章一键适配为小红书、知乎、视频号、抖音的文案格式
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        {/* 左侧：文章来源选择 */}
        <div>
          <SourceSelector onSelect={handleSelectArticle} selected={selected} />
        </div>

        {/* 右侧：生成与预览 */}
        <div className="space-y-4">
          {/* 已选文章 + 操作按钮 */}
          {selected ? (
            <>
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-medium truncate">{sourceTitle}</h3>
                  <p className="text-[11px] text-muted-foreground">
                    {sourceContent.length} 字符 · 来源文章
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="default"
                    size="sm"
                    className="text-xs h-8"
                    onClick={handleGenerateAll}
                    disabled={generating}
                  >
                    {generating ? (
                      <Loader2 className="size-3.5 animate-spin mr-1" />
                    ) : (
                      <Zap className="size-3.5 mr-1" />
                    )}
                    {generating ? '生成中...' : '开始生成'}
                  </Button>
                  <ExportActions sourceTitle={sourceTitle} platforms={platforms} disabled={generating} />
                </div>
              </div>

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
            <div className="flex flex-col items-center justify-center min-h-[400px] text-center border rounded-xl bg-muted/10">
              <Share2 className="size-12 text-muted-foreground/20 mb-4" />
              <p className="text-sm text-muted-foreground">请从左侧选择一篇文章</p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                可以从微信草稿箱读取，或手动粘贴内容
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
