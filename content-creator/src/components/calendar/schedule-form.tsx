'use client';

import { useState } from 'react';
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
import { Button } from '@/components/ui/button';
import type { Schedule } from '@/lib/types';

export interface ScheduleFormData {
  title: string;
  platform: string;
  date: string;
  time: string;
  notes: string;
}

interface ScheduleFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule?: Schedule | null;
  defaultDate?: string;
  onSubmit: (data: ScheduleFormData) => void;
}

const DEFAULT_FORM_DATA: ScheduleFormData = {
  title: '',
  platform: 'wechat',
  date: '',
  time: '',
  notes: '',
};

function getInitialFormData(schedule?: Schedule | null, defaultDate?: string): ScheduleFormData {
  if (schedule) {
    return {
      title: schedule.title,
      platform: schedule.platform,
      date: schedule.date,
      time: schedule.time,
      notes: schedule.notes,
    };
  }

  return {
    ...DEFAULT_FORM_DATA,
    date: defaultDate ?? DEFAULT_FORM_DATA.date,
  };
}

const fieldLabelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-sans)',
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--muted-foreground)',
  letterSpacing: '0.08em',
};

export function ScheduleForm({
  open,
  onOpenChange,
  schedule,
  defaultDate,
  onSubmit,
}: ScheduleFormProps) {
  const isEditing = !!schedule;
  const [formData, setFormData] = useState<ScheduleFormData>(() =>
    getInitialFormData(schedule, defaultDate)
  );

  const updateField = <K extends keyof ScheduleFormData>(key: K, value: ScheduleFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    if (!formData.title.trim() || !formData.date) return;
    onSubmit(formData);
    onOpenChange(false);
  };

  const isValid = formData.title.trim().length > 0 && formData.date.length > 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          setFormData(getInitialFormData(schedule, defaultDate));
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">
            {isEditing ? '编辑排期' : '新建排期'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? '修改排期信息，点击保存以应用更改。'
              : '填写排期信息，创建新的内容发布排期。'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {/* 标题 */}
          <div className="flex flex-col gap-1.5">
            <label style={fieldLabelStyle}>
              标题 <span style={{ color: 'var(--destructive)' }}>*</span>
            </label>
            <Input
              value={formData.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="输入排期标题"
            />
          </div>

          {/* 日期 + 时间 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label style={fieldLabelStyle}>
                日期 <span style={{ color: 'var(--destructive)' }}>*</span>
              </label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => updateField('date', e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label style={fieldLabelStyle}>时间</label>
              <Input
                type="time"
                value={formData.time}
                onChange={(e) => updateField('time', e.target.value)}
              />
            </div>
          </div>

          {/* 备注 */}
          <div className="flex flex-col gap-1.5">
            <label style={fieldLabelStyle}>备注</label>
            <Textarea
              value={formData.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="添加备注信息"
              rows={3}
              className="font-serif"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="btn-press">
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={!isValid} className="btn-press">
            {isEditing ? '保存修改' : '创建排期'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
