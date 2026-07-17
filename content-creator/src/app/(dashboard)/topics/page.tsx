'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Plus, LayoutGrid, List } from 'lucide-react';
import { TopicKanban } from '@/components/topics/topic-kanban';
import { TopicTable } from '@/components/topics/topic-table';
import { TopicForm, type TopicFormData } from '@/components/topics/topic-form';
import { ExportButton } from '@/components/shared/export-button';
import { PageHeader } from '@/components/shared/page-header';
import { useTopics, useCreateTopic, useUpdateTopic, useDeleteTopic } from '@/lib/hooks/use-topics';
import { seedData } from '@/lib/store/seed';
import type { Topic } from '@/lib/types';
import { getTopics } from '@/lib/store/topics';
import { TOPIC_STATUS_LABELS, PRIORITY_LABELS } from '@/lib/constants/status';

type ViewMode = 'kanban' | 'table';

export default function TopicsPage() {
  const [view, setView] = useState<ViewMode>('kanban');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);

  const { topics, mutate } = useTopics();
  const { create } = useCreateTopic();
  const { update } = useUpdateTopic();
  const { remove } = useDeleteTopic();

  // C2 修复：合并两个 useEffect，去掉 setTimeout race condition，
  // 改用 await seedData() + store 事件监听自动刷新
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await seedData();
      if (cancelled) return;
      mutate();
    })();
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.store === 'topics') mutate();
    };
    window.addEventListener('cc:store-change', handler);
    return () => {
      cancelled = true;
      window.removeEventListener('cc:store-change', handler);
    };
  }, [mutate]);

  const handleCreate = useCallback(
    (data: TopicFormData) => {
      create({
        title: data.title,
        description: data.description,
        platform: data.platform,
        priority: data.priority,
        status: data.status,
        tags: data.tags,
        content: data.content,
        hotTopicId: data.hotTopicId,
        scheduledDate: data.scheduledDate,
      });
      mutate();
    },
    [create, mutate]
  );

  const handleEdit = useCallback(
    (data: TopicFormData) => {
      if (!editingTopic) return;
      update(editingTopic.id, {
        title: data.title,
        description: data.description,
        platform: data.platform,
        priority: data.priority,
        status: data.status,
        tags: data.tags,
        content: data.content,
        hotTopicId: data.hotTopicId,
        scheduledDate: data.scheduledDate,
      });
      setEditingTopic(null);
      setShowEditDialog(false);
      mutate();
    },
    [editingTopic, update, mutate]
  );

  const handleEditClick = useCallback((topic: Topic) => {
    setEditingTopic(topic);
    setShowEditDialog(true);
  }, []);

  const handleDelete = useCallback(
    (topic: Topic) => {
      if (window.confirm(`确定要删除选题「${topic.title}」吗？此操作不可撤销。`)) {
        remove(topic.id);
        mutate();
      }
    },
    [remove, mutate]
  );

  return (
    <div className="flex flex-col gap-6 animate-in-fade">
      <PageHeader title="选题规划" description="管理和追踪内容选题">
        <ExportButton<Record<string, unknown>>
          getData={() => {
            const data = getTopics();
            return data.map((t: Topic) => ({
              ...t,
              status: TOPIC_STATUS_LABELS[t.status as keyof typeof TOPIC_STATUS_LABELS] || t.status,
              priority: PRIORITY_LABELS[t.priority as keyof typeof PRIORITY_LABELS] || t.priority,
            })) as unknown as Record<string, unknown>[];
          }}
          columns={[
            { key: 'title', label: '标题' },
            { key: 'status', label: '状态' },
            { key: 'priority', label: '优先级' },
            { key: 'platform', label: '平台' },
            { key: 'description', label: '描述' },
            { key: 'scheduledDate', label: '计划日期' },
            { key: 'createdAt', label: '创建时间' },
          ]}
          filename={`选题数据_${new Date().toISOString().slice(0, 10)}`}
          label="导出"
          variant="outline"
          size="sm"
        />
        <Button onClick={() => setShowCreateDialog(true)} className="btn-press">
          <Plus className="size-4" />
          新建选题
        </Button>
      </PageHeader>

      <Tabs value={view} onValueChange={(v) => setView(v as ViewMode)}>
        <TabsList>
          <TabsTrigger value="kanban">
            <LayoutGrid className="size-4" />
            看板
          </TabsTrigger>
          <TabsTrigger value="table">
            <List className="size-4" />
            列表
          </TabsTrigger>
        </TabsList>

        <TabsContent value="kanban">
          <TopicKanban
            topics={topics}
            onEdit={handleEditClick}
            onDelete={handleDelete}
          />
        </TabsContent>

        <TabsContent value="table">
          <TopicTable
            topics={topics}
            onEdit={handleEditClick}
            onDelete={handleDelete}
          />
        </TabsContent>
      </Tabs>

      <TopicForm
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSubmit={handleCreate}
      />

      <TopicForm
        open={showEditDialog}
        onOpenChange={(open) => {
          setShowEditDialog(open);
          if (!open) setEditingTopic(null);
        }}
        topic={editingTopic}
        onSubmit={handleEdit}
      />
    </div>
  );
}
