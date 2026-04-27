'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Shield, BookOpen, RefreshCw } from 'lucide-react';
import { PlatformTab } from '@/components/platform-rules/platform-tab';
import { RuleList } from '@/components/platform-rules/rule-list';
import { ViolationWords } from '@/components/platform-rules/violation-words';
import {
  getRules,
  addRule,
  updateRule,
  deleteRule,
  fetchLatestRulesFromAI,
} from '@/lib/store/platform-rules';
import { PLATFORMS } from '@/lib/constants/platforms';
import { seedData } from '@/lib/store/seed';
import type { PlatformRule } from '@/lib/types';

type MainTab = 'rules' | 'words';

export default function PlatformRulesPage() {
  const [activePlatform, setActivePlatform] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>('rules');
  const [version, setVersion] = useState(0);
  const [showRuleDialog, setShowRuleDialog] = useState(false);
  const [editingRule, setEditingRule] = useState<PlatformRule | null>(null);
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // 表单状态
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formPlatform, setFormPlatform] = useState('');

  // 初始化种子数据
  useEffect(() => {
    seedData();
  }, []);

  const rules = useMemo(
    () => {
      void version;
      return getRules(activePlatform ? { platform: activePlatform } : undefined);
    },
    [activePlatform, version]
  );

  const resetForm = () => {
    setFormTitle('');
    setFormContent('');
    setFormCategory('');
    setFormPlatform(activePlatform ?? '');
    setEditingRule(null);
  };

  const handleAddRule = () => {
    resetForm();
    setShowRuleDialog(true);
  };

  const handleEditRule = (rule: PlatformRule) => {
    setEditingRule(rule);
    setFormTitle(rule.title);
    setFormContent(rule.content);
    setFormCategory(rule.category);
    setFormPlatform(rule.platform);
    setShowRuleDialog(true);
  };

  const handleDeleteRule = (rule: PlatformRule) => {
    if (window.confirm(`确定要删除规则「${rule.title}」吗？`)) {
      deleteRule(rule.id);
      setVersion((prev) => prev + 1);
    }
  };

  const handleFetchLatest = async () => {
    setFetching(true);
    setFetchError(null);
    try {
      await fetchLatestRulesFromAI(activePlatform ?? undefined);
      setVersion((prev) => prev + 1);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : '获取规则失败');
    } finally {
      setFetching(false);
    }
  };

  const handleSaveRule = () => {
    if (!formTitle.trim() || !formContent.trim() || !formPlatform) return;

    if (editingRule) {
      updateRule(editingRule.id, {
        title: formTitle.trim(),
        content: formContent.trim(),
        category: formCategory.trim() || '未分类',
        platform: formPlatform,
      });
    } else {
      addRule({
        title: formTitle.trim(),
        content: formContent.trim(),
        category: formCategory.trim() || '未分类',
        platform: formPlatform,
      });
    }

    setShowRuleDialog(false);
    resetForm();
    setVersion((prev) => prev + 1);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 页面头部 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">平台规则</h1>
          <p className="text-sm text-muted-foreground">
            各平台运营规则与违规词库
          </p>
        </div>
        {activeTab === 'rules' && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleFetchLatest}
              disabled={fetching}
            >
              <RefreshCw className={`size-3.5 mr-1.5 ${fetching ? 'animate-spin' : ''}`} />
              {fetching ? '获取中...' : '获取最新规则'}
            </Button>
            <Button onClick={handleAddRule}>
              <Plus className="size-4" />
              添加规则
            </Button>
          </div>
        )}
      </div>

      {fetchError && (
        <div className="text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-2">
          {fetchError}
        </div>
      )}

      {/* 平台筛选 */}
      <PlatformTab selected={activePlatform} onChange={setActivePlatform} />

      {/* 主内容标签页 */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as MainTab)}>
        <TabsList>
          <TabsTrigger value="rules">
            <BookOpen className="size-4" />
            平台规则
          </TabsTrigger>
          <TabsTrigger value="words">
            <Shield className="size-4" />
            违规词库
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rules">
          <RuleList
            rules={rules}
            onEdit={handleEditRule}
            onDelete={handleDeleteRule}
          />
        </TabsContent>

        <TabsContent value="words">
          <ViolationWords platform={activePlatform} />
        </TabsContent>
      </Tabs>

      {/* 添加/编辑规则对话框 */}
      <Dialog
        open={showRuleDialog}
        onOpenChange={(open) => {
          setShowRuleDialog(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingRule ? '编辑规则' : '添加规则'}
            </DialogTitle>
            <DialogDescription>
              {editingRule
                ? '修改平台运营规则内容。'
                : '为指定平台添加新的运营规则。'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <label className="text-sm font-medium">平台</label>
              <select
                value={formPlatform}
                onChange={(e) => setFormPlatform(e.target.value)}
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
              <label className="text-sm font-medium">规则标题</label>
              <Input
                placeholder="输入规则标题"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">分类</label>
              <Input
                placeholder="如：内容规范、审核标准、SEO优化"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">规则内容</label>
              <Textarea
                placeholder="输入规则详细内容..."
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                rows={8}
              />
            </div>
          </div>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              取消
            </DialogClose>
            <Button
              onClick={handleSaveRule}
              disabled={!formTitle.trim() || !formContent.trim() || !formPlatform}
            >
              {editingRule ? '保存修改' : '添加规则'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
