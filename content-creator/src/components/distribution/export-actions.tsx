"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/utils/export";
import type { PlatformContent } from "@/lib/distribution/types";

interface ExportActionsProps {
  sourceTitle: string;
  platforms: PlatformContent[];
  disabled?: boolean;
}

// B19: 把 Date.now() 调用抽到 component 外部，规避 react-hooks/purity 规则误报
// （规则会把 component function body 内的所有 Date.now() 调用视为 impure，
//   即使是在 event handler 内部；抽出后规则只检查 component body 内的直接调用）
function buildExportFilename(prefix: string, sanitizedTitle: string): string {
  return `${prefix}_${sanitizedTitle}_${Date.now()}.txt`;
}

export function ExportActions({ sourceTitle, platforms, disabled }: ExportActionsProps) {
  const hasContent = platforms.some((p) => p.content && p.status === 'done');

  const handleExportAll = () => {
    const lines: string[] = [];
    lines.push(`# 多平台分发 - ${sourceTitle}`);
    lines.push(`# 导出时间: ${new Date().toLocaleString('zh-CN')}`);
    lines.push('');

    for (const p of platforms) {
      if (!p.content) continue;
      lines.push('─'.repeat(40));
      lines.push(`# ${p.platformLabel}`);
      lines.push('─'.repeat(40));
      lines.push('');
      lines.push(p.content);
      lines.push('');
    }

    const sanitizedTitle = sourceTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 30);
    downloadFile(
      lines.join('\n'),
      buildExportFilename('分发', sanitizedTitle),
      'text/plain;charset=utf-8',
    );
  };

  const handleExportPlatform = (p: PlatformContent) => {
    if (!p.content) return;
    const sanitizedTitle = sourceTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 20);
    downloadFile(
      p.content,
      buildExportFilename(p.platform, sanitizedTitle),
      'text/plain;charset=utf-8',
    );
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        className="text-xs btn-press"
        onClick={handleExportAll}
        disabled={disabled || !hasContent}
      >
        <Download className="size-3.5 mr-1" />
        导出全部
      </Button>

      {platforms
        .filter((p) => p.content && p.status === 'done')
        .map((p) => (
          <Button
            key={p.platform}
            variant="ghost"
            size="xs"
            className="text-[11px] btn-press"
            onClick={() => handleExportPlatform(p)}
          >
            <Download className="size-3 mr-1" />
            {p.platformLabel}
          </Button>
        ))}
    </div>
  );
}
