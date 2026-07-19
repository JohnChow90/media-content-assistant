'use client';

import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  Search,
  Plus,
  Trash2,
  Ban,
  AlertTriangle,
  AlertCircle,
  Info,
} from 'lucide-react';
import {
  getViolationWords,
  addViolationWord,
  deleteViolationWord,
  searchViolationWords,
} from '@/lib/store/platform-rules';
import type { ViolationWord } from '@/lib/types';

interface ViolationWordsProps {
  platform?: string | null;
}

const LEVEL_CONFIG: Record<
  ViolationWord['level'],
  {
    label: string;
    variant: 'error' | 'brand' | 'info';
    icon: typeof Ban;
    dotColor: string;
    pillBg: string;
    pillColor: string;
    pillBorder: string;
  }
> = {
  forbidden: {
    label: '禁止',
    variant: 'error',
    icon: Ban,
    dotColor: 'var(--error-500)',
    pillBg: 'var(--error-50)',
    pillColor: 'var(--destructive)',
    pillBorder: 'var(--error-100)',
  },
  caution: {
    label: '注意',
    variant: 'brand',
    icon: AlertTriangle,
    dotColor: 'var(--warning)',
    pillBg: 'var(--brand-50)',
    pillColor: 'var(--primary)',
    pillBorder: 'var(--brand-100)',
  },
  warning: {
    label: '警告',
    variant: 'info',
    icon: AlertCircle,
    dotColor: 'var(--info)',
    pillBg: 'var(--info-50, #eef0fb)',
    pillColor: 'var(--info)',
    pillBorder: 'transparent',
  },
};

function getPlatformName(code: string): string {
  return code === 'wechat' ? '微信公众号' : code;
}

function getPlatformColor(code: string): string {
  return code === 'wechat' ? 'var(--success-500)' : 'var(--muted-foreground)';
}

const fieldLabelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-sans)',
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--muted-foreground)',
  letterSpacing: '0.08em',
};

export function ViolationWords({ platform }: ViolationWordsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [newLevel, setNewLevel] = useState<ViolationWord['level']>('warning');
  const [newPlatform, setNewPlatform] = useState('wechat');
  const [newDescription, setNewDescription] = useState('');

  const [version, setVersion] = useState(0);

  const words = useMemo(() => {
    void version;
    if (searchQuery.trim()) {
      const results = searchViolationWords(searchQuery.trim());
      return platform ? results.filter((w) => w.platform === platform) : results;
    }
    return getViolationWords(platform ? { platform } : undefined);
  }, [platform, searchQuery, version]);

  const handleAdd = () => {
    if (!newWord.trim() || !newPlatform) return;
    addViolationWord({
      word: newWord.trim(),
      level: newLevel,
      platform: newPlatform,
      description: newDescription.trim() || '暂无说明',
    });
    setNewWord('');
    setNewLevel('warning');
    setNewPlatform(platform ?? '');
    setNewDescription('');
    setShowAddDialog(false);
    setVersion((prev) => prev + 1);
  };

  const handleDelete = (id: string) => {
    deleteViolationWord(id);
    setVersion((prev) => prev + 1);
  };

  // 统计各级别数量
  const stats = useMemo(() => {
    void version;
    const source = searchQuery.trim()
      ? searchViolationWords(searchQuery.trim())
      : getViolationWords(platform ? { platform } : undefined);
    return {
      total: source.length,
      forbidden: source.filter((w) => w.level === 'forbidden').length,
      caution: source.filter((w) => w.level === 'caution').length,
      warning: source.filter((w) => w.level === 'warning').length,
    };
  }, [platform, searchQuery, version]);

  return (
    <div className="flex flex-col gap-4">
      {/* 搜索栏与操作 */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm min-w-[200px]">
          <Search
            className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4"
            style={{ color: 'var(--muted-foreground)' }}
          />
          <Input
            placeholder="搜索违规词..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        <Button onClick={() => setShowAddDialog(true)} className="btn-press">
          <Plus className="size-4" />
          添加违规词
        </Button>
      </div>

      {/* 统计摘要 */}
      <div
        className="flex items-center gap-4 flex-wrap"
        style={{
          fontFamily: 'var(--font-sans)',
          fontSize: 12,
          color: 'var(--muted-foreground)',
        }}
      >
        <span className="flex items-center gap-1.5">
          <Info size={13} strokeWidth={1.75} />
          共 {stats.total} 个违规词
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="size-2 rounded-full"
            style={{ background: 'var(--error-500)' }}
          />
          禁止 {stats.forbidden}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="size-2 rounded-full"
            style={{ background: 'var(--warning)' }}
          />
          注意 {stats.caution}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="size-2 rounded-full"
            style={{ background: 'var(--info)' }}
          />
          警告 {stats.warning}
        </span>
      </div>

      {/* 表格 */}
      {words.length === 0 ? (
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
            <Ban size={22} strokeWidth={1.75} />
          </div>
          <p
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: 14,
              color: 'var(--foreground)',
              fontWeight: 500,
            }}
          >
            {searchQuery ? '未找到匹配的违规词' : '暂无违规词数据'}
          </p>
        </div>
      ) : (
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
          }}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>违规词</TableHead>
                <TableHead>级别</TableHead>
                <TableHead>平台</TableHead>
                <TableHead className="text-left">说明</TableHead>
                <TableHead className="w-16 text-center">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {words.map((item) => {
                const config = LEVEL_CONFIG[item.level];
                const LevelIcon = config.icon;
                return (
                  <TableRow key={item.id} className="row-hover">
                    <TableCell>
                      <span
                        className="inline-flex items-center px-2.5 py-1 rounded-lg whitespace-nowrap"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 13,
                          fontWeight: 500,
                          background: config.pillBg,
                          color: config.pillColor,
                        }}
                      >
                        {item.word}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={config.variant} className="gap-1">
                        <LevelIcon className="size-3" />
                        {config.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1.5">
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: getPlatformColor(item.platform) }}
                        />
                        <span style={{ fontFamily: 'var(--font-sans)', fontSize: 13 }}>
                          {getPlatformName(item.platform)}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <span
                        className="block truncate font-serif"
                        style={{
                          fontSize: 13,
                          color: 'var(--muted-foreground)',
                        }}
                      >
                        {item.description}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="btn-press"
                        onClick={() => handleDelete(item.id)}
                        aria-label="删除违规词"
                      >
                        <Trash2
                          className="size-3.5"
                          style={{ color: 'var(--destructive)' }}
                        />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* 添加违规词对话框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">添加违规词</DialogTitle>
            <DialogDescription>
              添加新的违规词到词库中，选择对应的级别和平台。
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <label style={fieldLabelStyle}>违规词</label>
              <Input
                placeholder="输入违规词"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <label style={fieldLabelStyle}>级别</label>
              <div className="flex gap-2 flex-wrap">
                {(
                  Object.entries(LEVEL_CONFIG) as [
                    ViolationWord['level'],
                    (typeof LEVEL_CONFIG)[ViolationWord['level']],
                  ][]
                ).map(([level, config]) => {
                  const Icon = config.icon;
                  const isActive = newLevel === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setNewLevel(level)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium btn-press"
                      style={{
                        background: isActive ? config.pillBg : 'var(--background)',
                        color: isActive ? config.pillColor : 'var(--muted-foreground)',
                        border: isActive
                          ? `1px solid ${config.dotColor}`
                          : '1px solid var(--border)',
                      }}
                    >
                      <Icon className="size-3.5" />
                      {config.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-2">
              <label style={fieldLabelStyle}>平台</label>
              <div
                className="h-9 flex items-center px-3 text-sm rounded-lg"
                style={{
                  background: 'var(--muted)',
                  color: 'var(--muted-foreground)',
                  border: '1px solid var(--border)',
                }}
              >
                微信公众号
              </div>
            </div>

            <div className="grid gap-2">
              <label style={fieldLabelStyle}>说明</label>
              <Textarea
                placeholder="输入违规原因或注意事项"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                rows={3}
                className="font-serif"
              />
            </div>
          </div>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              取消
            </DialogClose>
            <Button
              onClick={handleAdd}
              disabled={!newWord.trim() || !newPlatform}
              className="btn-press"
            >
              添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
