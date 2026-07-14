'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Edit, Trash2, BookOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RuleDetail } from './rule-detail';
import type { PlatformRule } from '@/lib/types';

interface RuleListProps {
  rules: PlatformRule[];
  onEdit: (rule: PlatformRule) => void;
  onDelete: (rule: PlatformRule) => void;
}

export function RuleList({ rules, onEdit, onDelete }: RuleListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (rules.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 py-16 rounded-2xl"
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          color: 'var(--muted-foreground)',
        }}
      >
        <div
          className="flex items-center justify-center"
          style={{
            width: 48,
            height: 48,
            borderRadius: 'var(--radius-md)',
            background: 'var(--brand-50)',
            color: 'var(--primary)',
          }}
        >
          <BookOpen size={22} strokeWidth={1.75} />
        </div>
        <p
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 14,
            color: 'var(--foreground)',
            fontWeight: 500,
          }}
        >
          暂无规则数据
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {rules.map((rule) => {
        const isExpanded = expandedId === rule.id;
        return (
          <div
            key={rule.id}
            className="rounded-2xl"
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
            }}
          >
            <div
              className="flex items-center gap-3 px-4 py-3 cursor-pointer btn-press"
              onClick={() => setExpandedId(isExpanded ? null : rule.id)}
            >
              <span style={{ color: 'var(--muted-foreground)' }}>
                {isExpanded ? (
                  <ChevronDown className="size-4" />
                ) : (
                  <ChevronRight className="size-4" />
                )}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="font-medium truncate"
                    style={{
                      fontFamily: 'var(--font-sans)',
                      fontSize: 14,
                      color: 'var(--foreground)',
                    }}
                  >
                    {rule.title}
                  </span>
                  <Badge variant="brand" className="shrink-0 text-xs">
                    {rule.category}
                  </Badge>
                </div>
                <p
                  className="mt-0.5"
                  style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize: 11,
                    color: 'var(--muted-foreground)',
                  }}
                >
                  更新于 {new Date(rule.updatedAt).toLocaleDateString('zh-CN')}
                </p>
              </div>
              <div
                className="flex items-center gap-1 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="btn-press"
                  onClick={() => onEdit(rule)}
                >
                  <Edit className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="btn-press"
                  onClick={() => onDelete(rule)}
                >
                  <Trash2
                    className="size-3.5"
                    style={{ color: 'var(--destructive)' }}
                  />
                </Button>
              </div>
            </div>
            {isExpanded && (
              <div className="px-4 pb-4">
                <RuleDetail rule={rule} onClose={() => setExpandedId(null)} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
