'use client';

import { useRef, useCallback } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ArticlePreview } from '@/components/knowledge/article-preview';
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Link,
  Code,
  Quote,
} from 'lucide-react';

interface ArticleEditorProps {
  content: string;
  onChange: (content: string) => void;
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
  { icon: <Link className="size-4" />, label: '链接', prefix: '[', suffix: '](url)' },
  { icon: <Code className="size-4" />, label: '代码', prefix: '`', suffix: '`' },
  { icon: <Quote className="size-4" />, label: '引用', prefix: '> ', suffix: '', block: true },
];

export function ArticleEditor({ content, onChange }: ArticleEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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
        // 块级元素：在行首插入
        const lineStart = before.lastIndexOf('\n') + 1;
        const lineBefore = content.substring(0, lineStart);
        const lineAfter = after;
        newContent = lineBefore + btn.prefix + selectedText + btn.suffix + lineAfter;
        cursorPos = lineStart + btn.prefix.length + selectedText.length + btn.suffix.length;
      } else {
        // 行内元素：在选区插入
        newContent = before + btn.prefix + selectedText + btn.suffix + after;
        cursorPos = start + btn.prefix.length + selectedText.length + btn.suffix.length;
      }

      onChange(newContent);

      // 恢复光标位置
      requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(cursorPos, cursorPos);
      });
    },
    [content, onChange]
  );

  return (
    <Tabs defaultValue="edit" className="flex flex-col gap-2">
      <TabsList>
        <TabsTrigger value="edit">编辑</TabsTrigger>
        <TabsTrigger value="preview">预览</TabsTrigger>
      </TabsList>

      <TabsContent value="edit" className="flex flex-col gap-2">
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
        </div>

        {/* 编辑区 */}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => onChange(e.target.value)}
          placeholder="在此输入 Markdown 内容..."
          className="min-h-[400px] w-full resize-y rounded-lg border border-input bg-transparent px-3 py-2 font-mono text-sm leading-relaxed transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </TabsContent>

      <TabsContent value="preview">
        <div className="min-h-[400px] rounded-lg border p-4">
          {content ? (
            <ArticlePreview content={content} />
          ) : (
            <p className="text-sm text-muted-foreground">
              暂无内容，请在编辑标签中输入 Markdown 内容。
            </p>
          )}
        </div>
      </TabsContent>
    </Tabs>
  );
}
