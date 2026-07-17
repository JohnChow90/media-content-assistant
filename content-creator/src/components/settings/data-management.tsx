'use client';

import { useState, useEffect, useRef } from 'react';
import {
  exportAllData,
  importFromFile,
  getStorageInfo,
  getTotalStorageUsage,
  clearAllData,
  clearModuleData,
  cleanupInvalidData,
  type StorageInfo,
} from '@/lib/store/data-manager';
import { getAnalyticsData } from '@/lib/store/analytics';
import {
  MODULE_EXPECTED_COLUMNS,
  type ImportModule,
} from '@/lib/utils/file-import';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Download,
  Upload,
  Trash2,
  HardDrive,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  X,
  BarChart3,
  Lightbulb,
  Calendar,
  BookOpen,
} from 'lucide-react';

// 模块选择对话框的配置
const MODULE_OPTIONS: Array<{
  value: ImportModule;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  expected: string[];
}> = [
  {
    value: 'analytics',
    label: '运营数据',
    description: '公众号后台导出的阅读/点赞/粉丝等数据，导入后更新仪表盘',
    icon: BarChart3,
    expected: MODULE_EXPECTED_COLUMNS.analytics,
  },
  {
    value: 'topics',
    label: '选题规划',
    description: '批量导入选题列表',
    icon: Lightbulb,
    expected: MODULE_EXPECTED_COLUMNS.topics,
  },
  {
    value: 'schedules',
    label: '排期日历',
    description: '批量导入发布排期',
    icon: Calendar,
    expected: MODULE_EXPECTED_COLUMNS.schedules,
  },
  {
    value: 'knowledge',
    label: '运营宝典',
    description: '导入文章/教程/资料到知识库',
    icon: BookOpen,
    expected: MODULE_EXPECTED_COLUMNS.knowledge,
  },
];

export function DataManagement() {
  const [storageInfo, setStorageInfo] = useState<StorageInfo[]>([]);
  const [totalUsage, setTotalUsage] = useState({ used: 0, usedFormatted: '', available: 0, availableFormatted: '', percentage: 0 });
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [debugLog, setDebugLog] = useState<string[]>([]);

  // 模块选择对话框状态
  const [moduleDialogOpen, setModuleDialogOpen] = useState(false);
  // 用户选定的目标模块（选完后触发文件选择）
  const [selectedModule, setSelectedModule] = useState<ImportModule | null>(null);
  // 上次导入的诊断信息（表头），用于在诊断卡片里持续显示
  const [lastHeaders, setLastHeaders] = useState<string[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    refreshInfo();
  }, []);

  function refreshInfo() {
    setStorageInfo(getStorageInfo());
    setTotalUsage(getTotalStorageUsage());
  }

  function addDebug(msg: string) {
    const time = new Date().toLocaleTimeString('zh-CN', { hour12: false });
    setDebugLog((prev) => [...prev, `[${time}] ${msg}`]);
  }

  // 点「导入数据」按钮 → 打开模块选择对话框
  function handleImportClick() {
    setModuleDialogOpen(true);
  }

  // 用户在对话框选了模块 → 关闭对话框，触发文件选择
  function handleSelectModule(mod: ImportModule) {
    setSelectedModule(mod);
    setModuleDialogOpen(false);
    // 延迟一帧，等对话框关闭后再触发文件选择，避免 Safari 兼容问题
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 50);
  }

  // 文件选择后的实际导入逻辑
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      // 用户取消选择，清理状态
      setSelectedModule(null);
      e.target.value = '';
      return;
    }

    if (!selectedModule) {
      addDebug('错误：未选择目标模块');
      e.target.value = '';
      return;
    }

    setImporting(true);
    setResult(null);
    addDebug(`开始导入：${file.name}（${(file.size / 1024).toFixed(1)}KB，类型：${file.type || '未知'}）`);
    addDebug(`目标模块：${selectedModule}`);

    let res;
    try {
      res = await importFromFile(file, selectedModule);
      addDebug(`解析表头：${res.detectedHeaders ? JSON.stringify(res.detectedHeaders) : '（无）'}`);
      addDebug(`导入结果：success=${res.success}, imported=${JSON.stringify(res.imported)}, errors=${JSON.stringify(res.errors)}`);
      // 保存表头到 state，诊断卡片会持续显示
      if (res.detectedHeaders) {
        setLastHeaders(res.detectedHeaders);
      }
    } catch (err) {
      addDebug(`importFromFile 抛异常：${err instanceof Error ? err.message : String(err)}`);
      setResult({
        type: 'error',
        message: `导入异常：${err instanceof Error ? err.message : '未知错误'}`,
      });
      setImporting(false);
      setSelectedModule(null);
      e.target.value = '';
      return;
    }

    setImporting(false);

    if (res.success) {
      const summary = Object.entries(res.imported)
        .map(([k, v]) => `${k}: ${v}条`)
        .join(', ');
      setResult({
        type: 'success',
        message: `导入成功！${summary || '（无识别到的数据）'}`,
      });
      addDebug(`✓ 导入成功：${summary || '无数据'}`);
    } else {
      setResult({
        type: 'error',
        message: `导入失败：${res.errors.join('; ')}`,
      });
      addDebug(`✗ 导入失败：${res.errors.join('; ')}`);
    }

    refreshInfo();
    setSelectedModule(null);
    e.target.value = '';
  }

  async function handleCleanup() {
    const { removed, freedBytes } = cleanupInvalidData();
    if (removed > 0) {
      setResult({
        type: 'success',
        message: `清理完成！移除 ${removed} 个无效项，释放 ${(freedBytes / 1024).toFixed(1)}KB`,
      });
    } else {
      setResult({
        type: 'success',
        message: '数据正常，无需清理',
      });
    }
    refreshInfo();
  }

  async function handleClearAll() {
    if (window.confirm('确定要清空所有数据吗？此操作不可恢复！建议先导出备份。')) {
      await clearAllData();
      setResult({ type: 'success', message: '所有数据已清空' });
      refreshInfo();
    }
  }

  return (
    <div className="space-y-6">
      {/* 存储概览 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            存储空间
          </CardTitle>
          <CardDescription>
            localStorage 本地存储使用情况（总容量约 5MB）
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>已使用</span>
              <span>{totalUsage.usedFormatted} / 5 MB ({totalUsage.percentage}%)</span>
            </div>
            <Progress value={totalUsage.percentage}
              className={totalUsage.percentage > 80 ? '[&>[role=progressbar]]:bg-destructive' : ''} />
            {totalUsage.percentage > 80 && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertTriangle className="h-4 w-4" />
                存储空间不足，建议清理或导出数据
              </p>
            )}
          </div>

          {/* 各模块详情 */}
          <div className="space-y-2 mt-4">
            {storageInfo.map((info) => (
              <div key={info.key} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                <span className="text-muted-foreground">{info.label}</span>
                <span className="font-mono text-xs">
                  {info.sizeFormatted}
                  {info.itemCount > 0 && (
                    <span className="text-muted-foreground ml-1">({info.itemCount}条)</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 操作按钮 */}
      <Card>
        <CardHeader>
          <CardTitle>数据操作</CardTitle>
          <CardDescription>
            导出、导入、清理数据
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 导入导出 */}
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={exportAllData} className="gap-2">
              <Download className="h-4 w-4" />
              导出全部数据
            </Button>

            <Button
              variant="outline"
              onClick={handleImportClick}
              disabled={importing}
              className="gap-2"
            >
              <Upload className="h-4 w-4" />
              {importing ? '导入中...' : '导入数据'}
            </Button>
            {/* 隐藏的文件输入，由对话框触发 */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,.md,.markdown,.txt,.docx,.xlsx,.xls"
              onChange={handleFileChange}
              className="hidden"
              disabled={importing}
            />
          </div>

          {/* 清理和重置 */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t">
            <Button variant="outline" onClick={handleCleanup} className="gap-2">
              <RefreshCw className="h-4 w-4" />
              清理无效数据
            </Button>

            <Button variant="destructive" onClick={handleClearAll} className="gap-2">
              <Trash2 className="h-4 w-4" />
              清空所有数据
            </Button>
          </div>

          {/* 结果提示 */}
          {result && (
            <Alert variant={result.type === 'error' ? 'destructive' : 'default'}>
              {result.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              <AlertDescription>{result.message}</AlertDescription>
            </Alert>
          )}

          {/* 诊断日志 */}
          {debugLog.length > 0 && (
            <div className="mt-3 rounded-md border border-border/60 bg-muted/30 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground">诊断日志</span>
                <button
                  onClick={() => setDebugLog([])}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  清空
                </button>
              </div>
              <pre className="text-xs font-mono whitespace-pre-wrap break-all max-h-48 overflow-y-auto">
                {debugLog.join('\n')}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 诊断：当前运营数据预览 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            仪表盘数据诊断
          </CardTitle>
          <CardDescription>
            显示 cc_analytics 当前存储的运营数据（仪表盘读的就是这里）
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* 上次导入的 Excel 表头 */}
          {lastHeaders && (
            <div className="rounded-md border border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/20 p-3">
              <div className="text-xs font-medium text-blue-700 dark:text-blue-300 mb-1">
                上次导入的 Excel 表头（共 {lastHeaders.length} 列）：
              </div>
              <div className="flex flex-wrap gap-1.5">
                {lastHeaders.map((h, i) => (
                  <span
                    key={i}
                    className="inline-block px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-xs font-mono"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(() => {
            const analytics = typeof window !== 'undefined' ? getAnalyticsData() : [];
            if (analytics.length === 0) {
              return (
                <p className="text-sm text-muted-foreground">
                  ⚠️ 当前没有运营数据。
                </p>
              );
            }
            // 检查是否全 0（列名映射失败的典型症状）
            const allZero = analytics.every(
              (a) => a.views === 0 && a.likes === 0 && a.comments === 0 && a.shares === 0 && a.followers === 0
            );
            // 统计有非 0 值的字段
            const nonZeroFields = ['views', 'likes', 'comments', 'shares', 'followers', 'publishedCount'].filter(
              (f) => analytics.some((a) => (a as unknown as Record<string, number>)[f] > 0)
            );
            // 日期范围
            const dates = analytics.map((a) => a.date).sort();
            const minDate = dates[0];
            const maxDate = dates[dates.length - 1];
            // 检查是否有今天的数据（仪表盘 TrendChart 显示近 30 天）
            const today = new Date().toISOString().slice(0, 10);
            const thirtyDaysAgo = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
            const recentData = analytics.filter((a) => a.date >= thirtyDaysAgo && a.date <= today);
            const recentViews = recentData.reduce((s, a) => s + a.views, 0);
            return (
              <div className="space-y-2">
                <p className="text-sm text-success">✓ 检测到 {analytics.length} 条运营数据</p>
                <p className="text-xs text-muted-foreground">
                  有非 0 值的字段：{nonZeroFields.length > 0 ? nonZeroFields.join('、') : '（全为 0）'}
                </p>
                <p className="text-xs text-muted-foreground">
                  日期范围：{minDate} ~ {maxDate}
                </p>
                <p className="text-xs text-muted-foreground">
                  近 30 天数据（{thirtyDaysAgo} ~ {today}）：{recentData.length} 条，总阅读 {recentViews}
                </p>
                {recentData.length === 0 && (
                  <p className="text-sm text-destructive">
                    ⚠️ 仪表盘 TrendChart 只显示近 30 天数据，但你的数据没有近 30 天的——这就是仪表盘空的原因。
                  </p>
                )}
                {allZero && (
                  <p className="text-sm text-destructive">
                    ⚠️ 所有数据字段都是 0——Excel 列名没匹配上。
                  </p>
                )}
                <pre className="text-xs font-mono whitespace-pre-wrap break-all max-h-48 overflow-y-auto bg-muted/30 rounded p-2">
                  {JSON.stringify(analytics.slice(0, 3), null, 2)}
                  {analytics.length > 3 && `\n... 共 ${analytics.length} 条`}
                </pre>
              </div>
            );
          })()}
        </CardContent>
      </Card>

      {/* 使用说明 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">使用说明</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><strong>导出数据：</strong>将所有模块数据保存为 JSON 文件，可用于备份或跨设备传输</li>
            <li><strong>导入数据：</strong>点击后先选择目标模块，再选择文件
              <ul className="mt-1 ml-4 space-y-0.5">
                <li>• <strong>JSON</strong> — 全量备份恢复（自动识别所有模块）</li>
                <li>• <strong>CSV / Excel</strong> — 按选择的模块导入：运营数据 / 选题 / 排期 / 知识文章</li>
                <li>• <strong>Markdown / TXT / Word</strong> — 导入为知识文章</li>
              </ul>
            </li>
            <li><strong>清理无效数据：</strong>删除损坏或空的存储条目</li>
          </ul>
        </CardContent>
      </Card>

      {/* 模块选择对话框 */}
      {moduleDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={() => setModuleDialogOpen(false)}
        >
          <div
            className="bg-background border rounded-lg shadow-lg w-full max-w-2xl mx-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 对话框头部 */}
            <div className="flex items-center justify-between border-b px-5 py-3 sticky top-0 bg-background">
              <h3 className="text-base font-semibold">选择导入到哪个模块</h3>
              <button
                onClick={() => setModuleDialogOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 对话框内容 */}
            <div className="p-5 space-y-3">
              <p className="text-sm text-muted-foreground">
                选择目标模块后，会弹出文件选择窗口。请根据文件内容选择对应模块——选错模块会导致数据错位。
              </p>

              {MODULE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.value}
                    onClick={() => handleSelectModule(opt.value)}
                    className="w-full flex items-start gap-3 p-4 rounded-md border border-border hover:border-primary hover:bg-accent transition-colors text-left"
                  >
                    <div className="shrink-0 mt-0.5">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm">{opt.label}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{opt.description}</div>
                      <div className="text-xs text-muted-foreground mt-1.5">
                        <span className="text-foreground/70">期望列名：</span>
                        {opt.expected.join('、')}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
