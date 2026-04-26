'use client';

import { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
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
import { PLATFORMS } from '@/lib/constants/platforms';
import type { ViolationWord } from '@/lib/types';

interface ViolationWordsProps {
  platform?: string | null;
}

const LEVEL_CONFIG: Record<
  ViolationWord['level'],
  { label: string; variant: 'destructive' | 'outline'; icon: typeof Ban; colorClass: string }
> = {
  forbidden: {
    label: '禁止',
    variant: 'destructive',
    icon: Ban,
    colorClass: 'text-red-600 bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800',
  },
  caution: {
    label: '注意',
    variant: 'outline',
    icon: AlertTriangle,
    colorClass: 'text-yellow-600 bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-800',
  },
  warning: {
    label: '警告',
    variant: 'outline',
    icon: AlertCircle,
    colorClass: 'text-blue-600 bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800',
  },
};

function getPlatformName(code: string): string {
  return PLATFORMS.find((p) => p.code === code)?.name ?? code;
}

function getPlatformColor(code: string): string {
  return PLATFORMS.find((p) => p.code === code)?.color ?? '#888';
}

export function ViolationWords({ platform }: ViolationWordsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [newLevel, setNewLevel] = useState<ViolationWord['level']>('warning');
  const [newPlatform, setNewPlatform] = useState('');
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
    <div className="space-y-4">
      {/* 搜索栏与操作 */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="搜索违规词..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="size-4" />
          添加违规词
        </Button>
      </div>

      {/* 统计摘要 */}
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Info className="size-3.5" />
          共 {stats.total} 个违规词
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-red-500" />
          禁止 {stats.forbidden}
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-yellow-500" />
          注意 {stats.caution}
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-blue-500" />
          警告 {stats.warning}
        </span>
      </div>

      {/* 表格 */}
      {words.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Ban className="size-10 mb-3 opacity-40" />
          <p className="text-sm">
            {searchQuery ? '未找到匹配的违规词' : '暂无违规词数据'}
          </p>
        </div>
      ) : (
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
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.word}</TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${config.colorClass}`}
                    >
                      <LevelIcon className="size-3" />
                      {config.label}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1.5">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: getPlatformColor(item.platform) }}
                      />
                      {getPlatformName(item.platform)}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-xs truncate">
                    {item.description}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleDelete(item.id)}
                      aria-label="删除违规词"
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      {/* 添加违规词对话框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加违规词</DialogTitle>
            <DialogDescription>
              添加新的违规词到词库中，选择对应的级别和平台。
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <label className="text-sm font-medium">违规词</label>
              <Input
                placeholder="输入违规词"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">级别</label>
              <div className="flex gap-2">
                {(
                  Object.entries(LEVEL_CONFIG) as [
                    ViolationWord['level'],
                    (typeof LEVEL_CONFIG)[ViolationWord['level']],
                  ][]
                ).map(([level, config]) => {
                  const Icon = config.icon;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setNewLevel(level)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium border transition-colors ${
                        newLevel === level
                          ? config.colorClass + ' ring-2 ring-offset-1 ring-current'
                          : 'border-border text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      <Icon className="size-3.5" />
                      {config.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">平台</label>
              <select
                value={newPlatform}
                onChange={(e) => setNewPlatform(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">请选择平台</option>
                {PLATFORMS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">说明</label>
              <Textarea
                placeholder="输入违规原因或注意事项"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              取消
            </DialogClose>
            <Button onClick={handleAdd} disabled={!newWord.trim() || !newPlatform}>
              添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
