'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getPlatformByCode } from '@/lib/constants/platforms';
import type { PlatformRule } from '@/lib/types';

interface RuleDetailProps {
  rule: PlatformRule;
  onClose: () => void;
}

export function RuleDetail({ rule, onClose }: RuleDetailProps) {
  void onClose;
  const platform = getPlatformByCode(rule.platform);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {platform && (
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: platform.color }}
            />
          )}
          <span className="text-xs text-muted-foreground">
            {platform?.name ?? rule.platform}
          </span>
          <Badge variant="outline" className="text-xs">
            {rule.category}
          </Badge>
        </div>
        <span className="text-xs text-muted-foreground">
          更新于 {new Date(rule.updatedAt).toLocaleString('zh-CN')}
        </span>
      </div>

      <Card size="sm">
        <CardContent>
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
            {rule.content}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
