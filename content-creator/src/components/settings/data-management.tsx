'use client';

import { useState, useEffect } from 'react';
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
} from 'lucide-react';

export function DataManagement() {
  const [storageInfo, setStorageInfo] = useState<StorageInfo[]>([]);
  const [totalUsage, setTotalUsage] = useState({ used: 0, usedFormatted: '', available: 0, availableFormatted: '', percentage: 0 });
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    refreshInfo();
  }, []);

  function refreshInfo() {
    setStorageInfo(getStorageInfo());
    setTotalUsage(getTotalStorageUsage());
    setResult(null);
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setResult(null);

    const res = await importFromFile(file);
    
    setImporting(false);
    
    if (res.success) {
      const summary = Object.entries(res.imported)
        .map(([k, v]) => `${k}: ${v}条`)
        .join(', ');
      setResult({
        type: 'success',
        message: `导入成功！${summary}`,
      });
    } else {
      setResult({
        type: 'error',
        message: `导入失败：${res.errors.join('; ')}`,
      });
    }

    refreshInfo();
    // 重置 input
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

  function handleClearAll() {
    if (window.confirm('确定要清空所有数据吗？此操作不可恢复！建议先导出备份。')) {
      clearAllData();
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

            <label className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground cursor-pointer disabled:pointer-events-none disabled:opacity-50">
              <Upload className="h-4 w-4" />
              {importing ? '导入中...' : '导入数据'}
              <input
                type="file"
                accept=".json,.csv,.md,.markdown,.txt,.docx,.xlsx,.xls"
                onChange={handleImport}
                className="hidden"
                disabled={importing}
              />
            </label>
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
            <li><strong>导入数据：</strong>支持 JSON、CSV、Markdown、TXT、Word、Excel 等格式
              <ul className="mt-1 ml-4 space-y-0.5">
                <li>• <strong>JSON</strong> — 全量备份恢复</li>
                <li>• <strong>CSV / Excel</strong> — 自动识别数据类型导入：运营数据（含日期/阅读/粉丝列）→ 仪表盘；选题（含标题/描述列）→ 选题规划；文章（含内容列）→ 运营宝典</li>
                <li>• <strong>Markdown / TXT</strong> — 导入为知识文章</li>
                <li>• <strong>Word</strong> — 提取文本内容导入为知识文章</li>
              </ul>
            </li>
            <li><strong>清理无效数据：</strong>删除损坏或空的存储条目</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
