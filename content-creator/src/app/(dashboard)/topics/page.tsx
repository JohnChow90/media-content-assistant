'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Plus, LayoutGrid, List } from 'lucide-react';
import { TopicKanban } from '@/components/topics/topic-kanban';
import { TopicTable } from '@/components/topics/topic-table';
import { TopicForm, type TopicFormData } from '@/components/topics/topic-form';
import { useTopics, useCreateTopic, useUpdateTopic, useDeleteTopic } from '@/lib/hooks/use-topics';
import { seedData } from '@/lib/store/seed';
import type { Topic } from '@/lib/types';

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

  useEffect(() => {
    seedData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      mutate();
    }, 100);
    return () => clearTimeout(timer);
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">选题规划</h1>
          <p className="mt-1 text-sm text-muted-foreground">管理和追踪内容选题</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="size-4" />
          新建选题
        </Button>
      </div>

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
