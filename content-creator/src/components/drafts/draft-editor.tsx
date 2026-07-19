'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArticlePreview } from '@/components/knowledge/article-preview';
import { useDebounce } from '@/lib/hooks/use-debounce';
import { countWords } from '@/lib/store/drafts';
import type { Draft } from '@/lib/types/workflow';
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Link as LinkIcon,
  Code,
  Save,
  Image as ImageIcon,
} from 'lucide-react';

interface DraftEditorProps {
  draft: Draft;
  onSave: (updates: Partial<Draft>) => void;
}

interface ToolbarButton {
  icon: React.ReactNode;
  label: string;
  prefix: string;
  suffix: string;
  block?: boolean;
}

const TOOLBAR_BUTTONS: ToolbarButton[] = [
  { icon: <Bold className="size-4" />, label: '加粗', prefix: '**', suffix: '**' },
  { icon: <Italic className="size-4" />, label: '斜体', prefix: '*', suffix: '*' },
  { icon: <Heading1 className="size-4" />, label: '一级标题', prefix: '# ', suffix: '', block: true },
  { icon: <Heading2 className="size-4" />, label: '二级标题', prefix: '## ', suffix: '', block: true },
  { icon: <List className="size-4" />, label: '无序列表', prefix: '- ', suffix: '', block: true },
  { icon: <ListOrdered className="size-4" />, label: '有序列表', prefix: '1. ', suffix: '', block: true },
  { icon: <LinkIcon className="size-4" />, label: '链接', prefix: '[', suffix: '](url)' },
  { icon: <Code className="size-4" />, label: '代码', prefix: '`', suffix: '`' },
];

export function DraftEditor({ draft, onSave }: DraftEditorProps) {
  const [title, setTitle] = useState(draft.title);
  const [content, setContent] = useState(draft.content);
  const [saved, setSaved] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isFirstRender = useRef(true);

  // 防抖 2 秒后自动保存
  const debouncedTitle = useDebounce(title, 2000);
  const debouncedContent = useDebounce(content, 2000);

  // 自动保存
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const wordCount = countWords(debouncedContent);
    onSave({
      title: debouncedTitle,
      content: debouncedContent,
      wordCount,
      summary: debouncedContent.slice(0, 100),
    });
    setSaved(true);
  }, [debouncedTitle, debouncedContent, onSave]);

  // 草稿 ID 变化时同步本地状态（如切换到不同草稿）
  // C7 修复：原实现用 useRef 在 render 阶段缓存 draft（违反 react-hooks/refs），
  // 且依赖整个 draft 会导致 word_count 自动更新时覆盖用户正在编辑的内容。
  // 现在改为：依赖 draft.id 触发同步，用 initializedDraftId 守卫保证只同步一次。
  // effect 闭包内的 draft 即为该 id 变化时的最新 draft（React 保证 prop 在 effect 运行时是最新的）。
  const initializedDraftId = useRef<string | null>(null);
  useEffect(() => {
    if (initializedDraftId.current === draft.id) return;
    initializedDraftId.current = draft.id;
    queueMicrotask(() => {
      setTitle(draft.title);
      setContent(draft.content);
      setSaved(true);
      isFirstRender.current = true;
    });
    // 只在 draft.id 变化时同步；draft 其他字段变化不触发（守卫会提前 return）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.id]);

  const insertMarkdown = useCallback(
    (btn: ToolbarButton) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = content.substring(start, end);
      const before = content.substring(0, start);
      const after = content.substring(end);

      let newContent: string;
      let cursorPos: number;

      if (btn.block) {
        const lineStart = before.lastIndexOf('\n') + 1;
        const lineBefore = content.substring(0, lineStart);
        newContent =
          lineBefore + btn.prefix + selectedText + btn.suffix + after;
        cursorPos =
          lineStart + btn.prefix.length + selectedText.length + btn.suffix.length;
      } else {
        newContent = before + btn.prefix + selectedText + btn.suffix + after;
        cursorPos =
          start + btn.prefix.length + selectedText.length + btn.suffix.length;
      }

      setContent(newContent);
      setSaved(false);

      requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(cursorPos, cursorPos);
      });
    },
    [content],
  );

  /** 拖拽图片到编辑区 */
  const handleDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    const text = e.dataTransfer.getData('text/plain');
    if (!text) return;

    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newContent =
      content.substring(0, start) + '\n' + text + '\n' + content.substring(end);
    setContent(newContent);
    setSaved(false);

    requestAnimationFrame(() => {
      textarea.focus();
      const newPos = start + text.length + 2;
      textarea.setSelectionRange(newPos, newPos);
    });
  };

  const handleDragOver = (e: React.DragEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
  };

  /** 手动保存 */
  const handleManualSave = () => {
    const wordCount = countWords(content);
    onSave({
      title,
      content,
      wordCount,
      summary: content.slice(0, 100),
    });
    setSaved(true);
  };

  const wordCount = countWords(content);

  return (
    <div className="space-y-4">
      {/* 标题输入 */}
      <Input
        placeholder="请输入标题..."
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          setSaved(false);
        }}
        className="text-lg font-display"
      />

      {/* 保存状态 + 字数统计 */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span
          className={
            saved
              ? 'text-muted-foreground'
              : 'text-brand'
          }
        >
          {saved ? '已保存' : '编辑中...'}
        </span>
        <span>{wordCount} 字</span>
      </div>

      {/* 编辑器布局：左右分栏 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 左侧：编辑区 */}
        <div className="flex flex-col gap-2">
          {/* 工具栏 */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-muted/50 p-1.5">
            {TOOLBAR_BUTTONS.map((btn) => (
              <button
                key={btn.label}
                type="button"
                title={btn.label}
                onClick={() => insertMarkdown(btn)}
                className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
              >
                {btn.icon}
              </button>
            ))}
            <div className="flex-1" />
            <Button size="sm" variant="outline" onClick={handleManualSave}>
              <Save className="size-3.5" />
              保存
            </Button>
          </div>

          {/* 文本编辑区 */}
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setSaved(false);
            }}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            placeholder="在此输入 Markdown 内容..."
            className="min-h-[500px] w-full resize-y rounded-lg border border-input bg-transparent px-3 py-2 font-mono text-sm leading-relaxed transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>

        {/* 右侧：实时预览 */}
        <div
          className="rounded-lg border p-4 bg-background overflow-y-auto"
          style={{ maxHeight: 600 }}
        >
          {content ? (
            <ArticlePreview content={content} />
          ) : (
            <p className="text-sm text-muted-foreground">
              实时预览将在此处显示，在左侧输入内容后自动渲染。
            </p>
          )}
        </div>
      </div>

      {/* 配图区域 */}
      {draft.images.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <ImageIcon className="size-4" />
            配图（拖拽到编辑区插入）
          </div>
          <div className="flex flex-wrap gap-2">
            {draft.images.map((img) => (
              // C28: 配图是 base64 data URL，next/image 对 base64 不优化，保留 <img>
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={img.id}
                src={img.url}
                alt={img.prompt}
                className="size-20 object-cover rounded-lg border cursor-grab"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'text/plain',
                    `![${img.prompt}](${img.url})`,
                  );
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
