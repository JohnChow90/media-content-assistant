'use client';

import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { sanitizeHtml } from '@/lib/utils/sanitize-html';
import type { Draft } from '@/lib/types/workflow';
import { Check, Copy } from 'lucide-react';

interface ExportDialogProps {
  draft: Draft;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type ExportFormat = 'wechat' | 'plaintext' | 'markdown';

const FORMAT_OPTIONS: {
  value: ExportFormat;
  label: string;
  description: string;
}[] = [
  {
    value: 'wechat',
    label: '微信公众号',
    description: '富文本格式，可直接粘贴到微信编辑器',
  },
  {
    value: 'plaintext',
    label: '纯文本',
    description: '去除 Markdown 语法',
  },
  {
    value: 'markdown',
    label: 'Markdown',
    description: '原始 Markdown 格式',
  },
];

/** 将 Markdown 转为简单 HTML，用于微信公众号富文本复制 */
function markdownToHtml(md: string): string {
  let html = md;
  // 代码块
  html = html.replace(
    /```([\s\S]*?)```/g,
    (_, code) =>
      `<pre style="margin:1em 0;padding:1em;background:#f5f5f5;border-radius:6px;overflow-x:auto;font-size:13px;line-height:1.6"><code>${code.trim()}</code></pre>`,
  );
  // 标题
  html = html.replace(
    /^### (.*$)/gim,
    '<h3 style="font-size:16px;font-weight:600;margin:1.4em 0 0.5em">$1</h3>',
  );
  html = html.replace(
    /^## (.*$)/gim,
    '<h2 style="font-size:20px;font-weight:600;margin:1.8em 0 0.6em">$1</h2>',
  );
  html = html.replace(
    /^# (.*$)/gim,
    '<h1 style="font-size:24px;font-weight:500;margin:1.5em 0 0.6em">$1</h1>',
  );
  // 图片
  html = html.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    '<img src="$2" alt="$1" style="max-width:100%;border-radius:6px;margin:1em 0" />',
  );
  // 链接
  html = html.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2" style="color:#c96442;text-decoration:underline">$1</a>',
  );
  // 加粗和斜体
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  // 行内代码
  html = html.replace(
    /`([^`]+)`/g,
    '<code style="background:#f5f5f5;padding:0.1em 0.4em;border-radius:3px;font-size:13px">$1</code>',
  );
  // 引用
  html = html.replace(
    /^> (.*$)/gim,
    '<blockquote style="margin:1em 0;padding:0.5em 1em;border-left:3px solid #c96442;background:#faf9f5;color:#666">$1</blockquote>',
  );
  // 无序列表
  html = html.replace(/^- (.*$)/gim, '<li>$1</li>');
  // 有序列表
  html = html.replace(/^\d+\. (.*$)/gim, '<li>$1</li>');
  // 段落
  html = html
    .split(/\n\n+/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return '';
      if (trimmed.match(/^<(h[1-6]|pre|blockquote|img)/)) return trimmed;
      if (trimmed.match(/^<li>/)) return `<ul style="padding-left:1.2em;margin:1em 0">${trimmed}</ul>`;
      return `<p style="font-size:16px;line-height:1.8;margin:0 0 1em">${trimmed.replace(/\n/g, '<br>')}</p>`;
    })
    .join('\n');
  return html;
}

/** 将 Markdown 转为纯文本 */
function markdownToPlainText(md: string): string {
  return md
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/^[-*]\s+/gm, '· ')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/[*`~_]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** 获取包含标题的完整内容 */
function getFullContent(draft: Draft): string {
  return draft.title
    ? `# ${draft.title}\n\n${draft.content}`
    : draft.content;
}

export function ExportDialog({
  draft,
  open,
  onOpenChange,
}: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>('wechat');
  const [copied, setCopied] = useState(false);

  const fullContent = useMemo(() => getFullContent(draft), [draft]);

  const exportContent = useMemo(() => {
    switch (format) {
      case 'wechat':
        return markdownToHtml(fullContent);
      case 'plaintext':
        return markdownToPlainText(fullContent);
      case 'markdown':
        return fullContent;
    }
  }, [fullContent, format]);

  const handleCopy = async () => {
    try {
      if (format === 'wechat' && typeof ClipboardItem !== 'undefined') {
        // 微信公众号格式：同时写入 HTML 和纯文本
        const htmlBlob = new Blob([exportContent], { type: 'text/html' });
        const textBlob = new Blob(
          [markdownToPlainText(fullContent)],
          { type: 'text/plain' },
        );
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': htmlBlob,
            'text/plain': textBlob,
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(exportContent);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 降级：直接复制纯文本
      try {
        await navigator.clipboard.writeText(exportContent);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // 忽略剪贴板权限错误
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>导出草稿</DialogTitle>
          <DialogDescription>
            选择导出格式，复制到剪贴板后粘贴到目标平台
          </DialogDescription>
        </DialogHeader>

        {/* 格式选择 */}
        <div className="flex gap-2">
          {FORMAT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFormat(opt.value)}
              className={cn(
                'flex-1 rounded-lg border p-3 text-left transition-all',
                format === opt.value
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/30',
              )}
            >
              <div className="text-sm font-medium text-foreground">
                {opt.label}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {opt.description}
              </div>
            </button>
          ))}
        </div>

        {/* 预览区 */}
        <div className="flex-1 overflow-y-auto rounded-lg border bg-background p-4 min-h-[200px] max-h-[400px]">
          {format === 'wechat' ? (
            <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(exportContent) }} />
          ) : (
            <pre className="text-sm whitespace-pre-wrap font-mono text-foreground">
              {exportContent}
            </pre>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="size-4" />
                已复制
              </>
            ) : (
              <>
                <Copy className="size-4" />
                复制到剪贴板
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
