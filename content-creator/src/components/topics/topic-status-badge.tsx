import { Badge } from '@/components/ui/badge';
import { TOPIC_STATUS_LABELS, type TopicStatus } from '@/lib/constants/status';

const STATUS_COLORS: Record<string, string> = {
  idea: 'bg-muted text-muted-foreground border-border',
  draft: 'bg-info/10 text-info border-info/20',
  in_progress: 'bg-warning/10 text-warning border-warning/20',
  review: 'bg-chart-3/10 text-chart-3 border-chart-3/20',
  published: 'bg-success/10 text-success border-success/20',
};

interface TopicStatusBadgeProps {
  status: string;
}

export function TopicStatusBadge({ status }: TopicStatusBadgeProps) {
  const label = TOPIC_STATUS_LABELS[status as TopicStatus] ?? status;
  const colorClass = STATUS_COLORS[status] ?? 'bg-muted text-muted-foreground border-border';

  return (
    <Badge variant="outline" className={`${colorClass} font-medium`}>
      {label}
    </Badge>
  );
}
