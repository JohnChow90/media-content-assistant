'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PRIORITY_LABELS, PRIORITY_COLORS, Priority } from '@/lib/constants/status';

const PRIORITY_OPTIONS: Priority[] = [
  Priority.Low,
  Priority.Medium,
  Priority.High,
  Priority.Urgent,
];

interface TopicPrioritySelectProps {
  value: string;
  onValueChange: (value: string | null) => void;
  placeholder?: string;
}

export function TopicPrioritySelect({
  value,
  onValueChange,
  placeholder = '选择优先级',
}: TopicPrioritySelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder}>
          {value ? (
            <span className="flex items-center gap-2">
              <span
                className="inline-block size-2.5 rounded-full"
                style={{ backgroundColor: PRIORITY_COLORS[value as Priority] }}
              />
              {PRIORITY_LABELS[value as Priority]}
            </span>
          ) : null}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {PRIORITY_OPTIONS.map((priority) => (
          <SelectItem key={priority} value={priority}>
            <span className="flex items-center gap-2">
              <span
                className="inline-block size-2.5 rounded-full"
                style={{ backgroundColor: PRIORITY_COLORS[priority] }}
              />
              {PRIORITY_LABELS[priority]}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
