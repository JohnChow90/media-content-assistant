'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Edit, Trash2 } from 'lucide-react';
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
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <BookOpen className="size-10 mb-3 opacity-40" />
        <p className="text-sm">暂无规则数据</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {rules.map((rule) => {
        const isExpanded = expandedId === rule.id;
        return (
          <Card key={rule.id} size="sm">
            <div
              className="flex items-center gap-3 px-4 py-3 cursor-pointer"
              onClick={() => setExpandedId(isExpanded ? null : rule.id)}
            >
              <span className="text-muted-foreground">
                {isExpanded ? (
                  <ChevronDown className="size-4" />
                ) : (
                  <ChevronRight className="size-4" />
                )}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm truncate">
                    {rule.title}
                  </span>
                  <Badge variant="secondary" className="shrink-0 text-xs">
                    {rule.category}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  更新于 {new Date(rule.updatedAt).toLocaleDateString('zh-CN')}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onEdit(rule)}
                >
                  <Edit className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onDelete(rule)}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              </div>
            </div>
            {isExpanded && (
              <CardContent className="pt-0">
                <RuleDetail rule={rule} onClose={() => setExpandedId(null)} />
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function BookOpen(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}
