'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GripVertical, Edit, Trash2 } from 'lucide-react';
import { TopicStatus, TOPIC_STATUS_LABELS, PRIORITY_LABELS, PRIORITY_COLORS } from '@/lib/constants/status';
import { getPlatformByCode } from '@/lib/constants/platforms';
import type { Topic } from '@/lib/types';

const COLUMN_COLORS: Record<string, string> = {
  idea: 'bg-slate-400',
  draft: 'bg-blue-400',
  in_progress: 'bg-yellow-400',
  review: 'bg-orange-400',
  published: 'bg-green-500',
};

const STATUS_ORDER: TopicStatus[] = [
  TopicStatus.Idea,
  TopicStatus.Draft,
  TopicStatus.InProgress,
  TopicStatus.Review,
  TopicStatus.Published,
];

interface TopicKanbanProps {
  topics: Topic[];
  onEdit: (topic: Topic) => void;
  onDelete: (topic: Topic) => void;
}

export function TopicKanban({ topics, onEdit, onDelete }: TopicKanbanProps) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {STATUS_ORDER.map((status) => {
        const columnTopics = topics.filter((t) => t.status === status);
        const label = TOPIC_STATUS_LABELS[status];
        const colorClass = COLUMN_COLORS[status];

        return (
          <div key={status} className="flex min-w-[280px] max-w-[320px] flex-1 flex-col">
            {/* 列头 */}
            <div className="mb-3 flex items-center gap-2">
              <div className={`h-2.5 w-2.5 rounded-full ${colorClass}`} />
              <h3 className="text-sm font-semibold text-foreground">{label}</h3>
              <Badge variant="secondary" className="ml-auto text-xs">
                {columnTopics.length}
              </Badge>
            </div>

            {/* 列头色条 */}
            <div className={`h-1 rounded-full ${colorClass} opacity-60 mb-3`} />

            {/* 卡片列表 */}
            <div className="flex flex-col gap-2">
              {columnTopics.length === 0 && (
                <div className="flex items-center justify-center rounded-lg border border-dashed border-border py-8 text-xs text-muted-foreground">
                  暂无选题
                </div>
              )}
              {columnTopics.map((topic) => (
                <TopicCard
                  key={topic.id}
                  topic={topic}
                  onEdit={() => onEdit(topic)}
                  onDelete={() => onDelete(topic)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface TopicCardProps {
  topic: Topic;
  onEdit: () => void;
  onDelete: () => void;
}

function TopicCard({ topic, onEdit, onDelete }: TopicCardProps) {
  const platform = getPlatformByCode(topic.platform);

  return (
    <Card size="sm" className="group/card cursor-default transition-shadow hover:shadow-md">
      <CardContent className="p-3">
        {/* 顶部：拖拽手柄 + 操作按钮 */}
        <div className="mb-2 flex items-center justify-between">
          <GripVertical className="size-4 text-muted-foreground/40 cursor-grab" />
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover/card:opacity-100">
            <Button variant="ghost" size="icon-xs" onClick={onEdit} aria-label="编辑选题">
              <Edit className="size-3" />
            </Button>
            <Button variant="ghost" size="icon-xs" onClick={onDelete} aria-label="删除选题">
              <Trash2 className="size-3 text-destructive" />
            </Button>
          </div>
        </div>

        {/* 标题 */}
        <h4 className="mb-1.5 text-sm font-medium leading-snug line-clamp-2">
          {topic.title}
        </h4>

        {/* 描述 */}
        {topic.description && (
          <p className="mb-3 text-xs text-muted-foreground line-clamp-2">
            {topic.description}
          </p>
        )}

        {/* 底部信息 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {/* 平台 */}
            {platform && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: platform.color }}
                />
                {platform.name}
              </span>
            )}
          </div>

          {/* 优先级 */}
          <span className="flex items-center gap-1 text-xs">
            <span
              className="inline-block size-2 rounded-full"
              style={{ backgroundColor: PRIORITY_COLORS[topic.priority] }}
            />
            <span className="text-muted-foreground">{PRIORITY_LABELS[topic.priority]}</span>
          </span>
        </div>

        {/* 标签 */}
        {topic.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {topic.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0">
                {tag}
              </Badge>
            ))}
            {topic.tags.length > 3 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                +{topic.tags.length - 3}
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
