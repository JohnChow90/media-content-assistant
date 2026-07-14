'use client';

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
  const platformColor = platform?.color ?? 'var(--primary)';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: platformColor }}
          />
          <span
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 12,
              color: 'var(--muted-foreground)',
            }}
          >
            {platform?.name ?? rule.platform}
          </span>
          <Badge variant="outline" className="text-xs">
            {rule.category}
          </Badge>
        </div>
        <span
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 11,
            color: 'var(--muted-foreground)',
          }}
        >
          更新于 {new Date(rule.updatedAt).toLocaleString('zh-CN')}
        </span>
      </div>

      <div
        className="rounded-xl p-4"
        style={{
          background: 'var(--background)',
          border: '1px solid var(--border)',
        }}
      >
        <div
          className="whitespace-pre-wrap font-serif"
          style={{
            fontSize: 14,
            lineHeight: 1.7,
            color: 'var(--card-foreground)',
          }}
        >
          {rule.content}
        </div>
      </div>
    </div>
  );
}
