'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/page-header';
import { Plus, Trash2, ChevronRight, Calendar, Bot, MessageCircle, MessageSquare } from 'lucide-react';
import { getSessions, deleteSession, type ChatSession } from '@/lib/store/chat-history';

// C3 修复：原实现监听所有 cc:store-change 事件，导致 topics/knowledge/workflows 等任意
// store 变化都会触发 chat history 重新读取 localStorage。改为只监听 chat-history 通道。
function subscribeToStore(callback: () => void) {
  const handler = (e: Event) => {
    const detail = (e as CustomEvent).detail;
    if (detail?.store === 'chat-history') callback();
  };
  window.addEventListener('cc:store-change', handler);
  return () => window.removeEventListener('cc:store-change', handler);
}

/** 从 session.messages 中提取预览文本（最后一条 AI 回复） */
function getPreview(session: ChatSession): string {
  for (let i = session.messages.length - 1; i >= 0; i--) {
    const m = session.messages[i];
    if (m.role === 'assistant' && m.content.trim()) {
      const text = m.content.replace(/[#*`>\-]/g, '').trim();
      return text.length > 80 ? text.slice(0, 80) + '…' : text;
    }
  }
  const firstUser = session.messages.find((m) => m.role === 'user');
  return firstUser ? firstUser.content.slice(0, 80) : '暂无预览';
}

export default function ChatHistoryPage() {
  const router = useRouter();
  const sessions = useSyncExternalStore(subscribeToStore, getSessions, () => []);

  const handleOpen = useCallback((sessionId: string) => {
    router.push(`/chat?session=${sessionId}`);
  }, [router]);

  const handleDelete = useCallback((e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    deleteSession(sessionId);
  }, []);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return `${days}天前`;
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="animate-in-fade">
      <PageHeader
        title="对话历史"
        description="查看和管理历史对话，点击任意一条即可回放完整内容"
      >
        <Button size="sm" onClick={() => router.push('/chat')}>
          <Plus className="size-4" />
          新对话
        </Button>
      </PageHeader>

      {sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center rounded-2xl border border-dashed border-border/60 bg-card/40">
          <div className="size-16 rounded-2xl bg-brand-50 flex items-center justify-center mb-4">
            <MessageCircle className="size-8 text-primary/60" />
          </div>
          <p className="font-display text-base text-foreground">暂无对话记录</p>
          <p className="font-serif text-sm text-muted-foreground mt-1.5 max-w-[280px]">
            开始你的第一次对话后，历史记录会出现在这里
          </p>
          <Button
            variant="outline"
            className="mt-5"
            onClick={() => router.push('/chat')}
          >
            <Plus className="size-4" />
            开始新对话
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sessions.map((session) => (
            <div
              key={session.id}
              onClick={() => handleOpen(session.id)}
              className="group row-hover flex items-start gap-4 rounded-xl border border-border/50 bg-card p-4 transition-all duration-200 hover:border-border hover:shadow-card cursor-pointer"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-50">
                <MessageSquare className="size-5 text-primary" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-medium text-sm text-foreground truncate">
                    {session.title}
                  </h3>
                  {session.model && (
                    <Badge variant="brand" className="text-[10px]">
                      <Bot className="size-2.5" />
                      {session.model}
                    </Badge>
                  )}
                </div>
                <p className="font-serif text-xs text-muted-foreground mt-1.5 line-clamp-1 leading-relaxed">
                  {getPreview(session)}
                </p>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MessageCircle className="size-3" />
                    {session.messageCount} 条消息
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="size-3" />
                    {formatDate(session.updatedAt)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0 mt-0.5">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={(e) => handleDelete(e, session.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                  aria-label="删除"
                >
                  <Trash2 className="size-4" />
                </Button>
                <ChevronRight className="size-4 text-muted-foreground/40 group-hover:text-primary/60 transition-colors" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
