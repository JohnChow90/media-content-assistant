'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { TopicStatusBadge } from '@/components/topics/topic-status-badge';
import { Edit, Trash2, ChevronRight } from 'lucide-react';
import { PRIORITY_LABELS, PRIORITY_COLORS } from '@/lib/constants/status';
import { getPlatformByCode } from '@/lib/constants/platforms';
import type { Topic } from '@/lib/types';

type SortField = 'title' | 'platform' | 'priority' | 'status' | 'createdAt';
type SortDirection = 'asc' | 'desc';

interface TopicTableProps {
  topics: Topic[];
  onEdit: (topic: Topic) => void;
  onDelete: (topic: Topic) => void;
}

interface SortableHeaderProps {
  field: SortField;
  children: React.ReactNode;
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
}

function SortableHeader({
  field,
  children,
  sortField,
  sortDirection,
  onSort,
}: SortableHeaderProps) {
  return (
    <TableHead
      className="cursor-pointer select-none hover:text-foreground"
      onClick={() => onSort(field)}
    >
      <span className="flex items-center gap-1">
        {children}
        {sortField === field && (
          <ChevronRight
            className={`size-3 text-muted-foreground transition-transform ${
              sortDirection === 'desc' ? '-rotate-90' : 'rotate-90'
            }`}
          />
        )}
      </span>
    </TableHead>
  );
}

export function TopicTable({ topics, onEdit, onDelete }: TopicTableProps) {
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const handleSort = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortField(field);
        setSortDirection('asc');
      }
    },
    [sortField]
  );

  const sortedTopics = [...topics].sort((a, b) => {
    let comparison = 0;
    switch (sortField) {
      case 'title':
        comparison = a.title.localeCompare(b.title, 'zh');
        break;
      case 'platform':
        comparison = a.platform.localeCompare(b.platform);
        break;
      case 'priority': {
        const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
        comparison = (priorityOrder[a.priority] ?? 99) - (priorityOrder[b.priority] ?? 99);
        break;
      }
      case 'status': {
        const statusOrder = { idea: 0, draft: 1, in_progress: 2, review: 3, published: 4 };
        comparison = (statusOrder[a.status] ?? 99) - (statusOrder[b.status] ?? 99);
        break;
      }
      case 'createdAt':
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        break;
    }
    return sortDirection === 'asc' ? comparison : -comparison;
  });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <SortableHeader field="title" sortField={sortField} sortDirection={sortDirection} onSort={handleSort}>标题</SortableHeader>
          <SortableHeader field="platform" sortField={sortField} sortDirection={sortDirection} onSort={handleSort}>平台</SortableHeader>
          <SortableHeader field="priority" sortField={sortField} sortDirection={sortDirection} onSort={handleSort}>优先级</SortableHeader>
          <SortableHeader field="status" sortField={sortField} sortDirection={sortDirection} onSort={handleSort}>状态</SortableHeader>
          <TableHead>标签</TableHead>
          <SortableHeader field="createdAt" sortField={sortField} sortDirection={sortDirection} onSort={handleSort}>创建时间</SortableHeader>
          <TableHead className="text-right">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortedTopics.length === 0 && (
          <TableRow>
            <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
              暂无选题数据
            </TableCell>
          </TableRow>
        )}
        {sortedTopics.map((topic) => {
          const platform = getPlatformByCode(topic.platform);
          return (
            <TableRow key={topic.id}>
              {/* 标题 */}
              <TableCell className="max-w-[300px]">
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium truncate">{topic.title}</span>
                  {topic.description && (
                    <span className="text-xs text-muted-foreground truncate">
                      {topic.description}
                    </span>
                  )}
                </div>
              </TableCell>

              {/* 平台 */}
              <TableCell>
                {platform && (
                  <span className="flex items-center gap-1.5 text-sm">
                    <span
                      className="inline-block size-2.5 rounded-full"
                      style={{ backgroundColor: platform.color }}
                    />
                    {platform.name}
                  </span>
                )}
              </TableCell>

              {/* 优先级 */}
              <TableCell>
                <span className="flex items-center gap-1.5 text-sm">
                  <span
                    className="inline-block size-2.5 rounded-full"
                    style={{ backgroundColor: PRIORITY_COLORS[topic.priority] ?? '#94A3B8' }}
                  />
                  {PRIORITY_LABELS[topic.priority] ?? topic.priority}
                </span>
              </TableCell>

              {/* 状态 */}
              <TableCell>
                <TopicStatusBadge status={topic.status} />
              </TableCell>

              {/* 标签 */}
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {topic.tags.slice(0, 2).map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                  {topic.tags.length > 2 && (
                    <Badge variant="secondary" className="text-xs">
                      +{topic.tags.length - 2}
                    </Badge>
                  )}
                </div>
              </TableCell>

              {/* 创建时间 */}
              <TableCell className="text-sm text-muted-foreground">
                {formatDate(topic.createdAt)}
              </TableCell>

              {/* 操作 */}
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="icon-sm" onClick={() => onEdit(topic)} aria-label="编辑选题">
                    <Edit className="size-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" onClick={() => onDelete(topic)} aria-label="删除选题">
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
