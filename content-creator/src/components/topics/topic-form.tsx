'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TopicPrioritySelect } from '@/components/topics/topic-priority-select';
import { TagInput } from '@/components/shared/tag-input';
import { PLATFORMS } from '@/lib/constants/platforms';
import {
  TopicStatus,
  Priority,
  TOPIC_STATUS_LABELS,
} from '@/lib/constants/status';
import type { Topic } from '@/lib/types';

export interface TopicFormData {
  title: string;
  description: string;
  platform: string;
  priority: Priority;
  status: TopicStatus;
  tags: string[];
  content: string;
  hotTopicId?: string;
  scheduledDate?: string;
}

interface TopicFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  topic?: Topic | null;
  onSubmit: (data: TopicFormData) => void;
}

const DEFAULT_FORM_DATA: TopicFormData = {
  title: '',
  description: '',
  platform: '',
  priority: Priority.Medium,
  status: TopicStatus.Idea,
  tags: [],
  content: '',
};

const STATUS_OPTIONS: TopicStatus[] = [
  TopicStatus.Idea,
  TopicStatus.Draft,
  TopicStatus.InProgress,
  TopicStatus.Review,
  TopicStatus.Published,
];

function getInitialFormData(topic?: Topic | null): TopicFormData {
  if (!topic) return DEFAULT_FORM_DATA;

  return {
    title: topic.title,
    description: topic.description,
    platform: topic.platform,
    priority: topic.priority,
    status: topic.status,
    tags: [...topic.tags],
    content: topic.content,
    hotTopicId: topic.hotTopicId,
    scheduledDate: topic.scheduledDate,
  };
}

export function TopicForm({ open, onOpenChange, topic, onSubmit }: TopicFormProps) {
  const isEditing = !!topic;
  const [formData, setFormData] = useState<TopicFormData>(() => getInitialFormData(topic));

  useEffect(() => {
    setFormData(getInitialFormData(topic));
  }, [topic]);

  const updateField = <K extends keyof TopicFormData>(key: K, value: TopicFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    if (!formData.title.trim()) return;
    onSubmit(formData);
    onOpenChange(false);
  };

  const isValid = formData.title.trim().length > 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          setFormData(getInitialFormData(topic));
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? '编辑选题' : '新建选题'}</DialogTitle>
          <DialogDescription>
            {isEditing ? '修改选题信息，点击保存以应用更改。' : '填写选题信息，创建新的内容选题。'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {/* 标题 */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">
              标题 <span className="text-destructive">*</span>
            </label>
            <Input
              value={formData.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="输入选题标题"
            />
          </div>

          {/* 描述 */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">描述</label>
            <Textarea
              value={formData.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="简要描述选题内容"
              rows={3}
            />
          </div>

          {/* 平台 + 优先级 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">平台</label>
              <Select
                value={formData.platform}
                onValueChange={(value) => updateField('platform', value ?? '')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="选择平台" />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((platform) => (
                    <SelectItem key={platform.code} value={platform.code}>
                      <span className="flex items-center gap-2">
                        <span
                          className="inline-block size-2.5 rounded-full"
                          style={{ backgroundColor: platform.color }}
                        />
                        {platform.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">优先级</label>
              <TopicPrioritySelect
                value={formData.priority}
                onValueChange={(value) => updateField('priority', (value ?? 'medium') as Priority)}
              />
            </div>
          </div>

          {/* 状态（仅编辑模式） */}
          {isEditing && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">状态</label>
              <Select
                value={formData.status}
                onValueChange={(value) => updateField('status', (value ?? 'idea') as TopicStatus)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="选择状态" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((status) => (
                    <SelectItem key={status} value={status}>
                      {TOPIC_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* 标签 */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">标签</label>
            <TagInput
              tags={formData.tags}
              onChange={(tags) => updateField('tags', tags)}
              placeholder="输入标签，按回车或逗号添加"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={!isValid}>
            {isEditing ? '保存修改' : '创建选题'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
