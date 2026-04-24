import { Badge } from '@/components/ui/badge';
import { TOPIC_STATUS_LABELS, type TopicStatus } from '@/lib/constants/status';

const STATUS_COLORS: Record<string, string> = {
  idea: 'bg-slate-100 text-slate-700 border-slate-200',
  draft: 'bg-blue-100 text-blue-700 border-blue-200',
  in_progress: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  review: 'bg-orange-100 text-orange-700 border-orange-200',
  published: 'bg-green-100 text-green-700 border-green-200',
};

interface TopicStatusBadgeProps {
  status: string;
}

export function TopicStatusBadge({ status }: TopicStatusBadgeProps) {
  const label = TOPIC_STATUS_LABELS[status as TopicStatus] ?? status;
  const colorClass = STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-700 border-gray-200';

  return (
    <Badge variant="outline" className={colorClass}>
      {label}
    </Badge>
  );
}
