'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { MessageSquare, Trash2, ChevronRight, Calendar, Bot, MessageCircle } from 'lucide-react';
import { getSessions, deleteSession } from '@/lib/store/chat-history';

function subscribeToStore(callback: () => void) {
  window.addEventListener('cc:store-change', callback);
  return () => window.removeEventListener('cc:store-change', callback);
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
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">对话记录</h1>
        <p className="mt-1 text-sm text-muted-foreground">查看和管理历史对话</p>
      </div>

      {sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
          <div className="size-14 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
            <MessageCircle className="size-7 text-muted-foreground/40" />
          </div>
          <p className="text-sm text-muted-foreground">暂无对话记录</p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => router.push('/chat')}
          >
            开始新对话
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {sessions.map((session) => (
            <div
              key={session.id}
              onClick={() => handleOpen(session.id)}
              className="group flex items-center gap-4 rounded-xl border border-border/50 p-4 transition-all duration-200 hover:border-border hover:shadow-sm cursor-pointer"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/8">
                <MessageSquare className="size-5 text-primary/70" />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium truncate">
                  {session.title}
                </h3>
                <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MessageCircle className="size-3" />
                    {session.messageCount} 条消息
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="size-3" />
                    {formatDate(session.updatedAt)}
                  </span>
                  {session.model && (
                    <span className="flex items-center gap-1">
                      <Bot className="size-3" />
                      {session.model}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={(e) => handleDelete(e, session.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                  aria-label="删除"
                >
                  <Trash2 className="size-4" />
                </Button>
                <ChevronRight className="size-4 text-muted-foreground/40" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
