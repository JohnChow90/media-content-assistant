'use client';

/**
 * 图片生成 API 配置组件（Pro 升级版新增）
 *
 * 配置 Agnes / OpenAI DALL-E 3 等文生图服务的接入参数。
 * 配置后可用于：
 * - 多渠道分发的封面图自动生成（小红书、头条号）
 * - 工作流的配图生成（Step 3）
 *
 * 默认使用 Agnes Image 2.1 Flash（国内直连、当前免费期）。
 */

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { getAISettings, updateAISettings } from '@/lib/store/ai-settings';
import { useMounted } from '@/lib/hooks/use-mounted';
import { ImageIcon, Check, Loader2, AlertCircle } from 'lucide-react';

// 预设 Provider
const PRESETS = [
  {
    id: 'agnes',
    label: 'Agnes Image 2.1 Flash',
    description: '国内直连，当前免费期，推荐',
    endpoint: 'https://apihub.agnes-ai.com/v1/images/generations',
    model: 'agnes-image-2.1-flash',
    badge: '推荐',
  },
  {
    id: 'openai',
    label: 'OpenAI DALL-E 3',
    description: '需要外网，约 $0.04-0.12/张',
    endpoint: 'https://api.openai.com/v1/images/generations',
    model: 'dall-e-3',
  },
  {
    id: 'tongyi',
    label: '通义万相（阿里云）',
    description: '国内直连，约 ¥0.08/张',
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/images/generations',
    model: 'wanx-v1',
  },
];

export function ImageApiConfig() {
  const mounted = useMounted();
  const [apiKey, setApiKey] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [model, setModel] = useState('');
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'idle' | 'success' | 'error'>('idle');
  const [testError, setTestError] = useState('');

  // 加载现有配置
  // B19: SSR-safe 客户端配置初始化，加 eslint-disable 规避 react-hooks/set-state-in-effect
  useEffect(() => {
    if (!mounted) return;
    const settings = getAISettings();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApiKey(settings.imageApiKey || '');
    setEndpoint(settings.imageEndpoint || PRESETS[0].endpoint);
    setModel(settings.imageModel || PRESETS[0].model);
  }, [mounted]);

  const handleSave = () => {
    updateAISettings({ imageApiKey: apiKey, imageEndpoint: endpoint, imageModel: model });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handlePreset = (preset: typeof PRESETS[0]) => {
    setEndpoint(preset.endpoint);
    setModel(preset.model);
  };

  // 测试图片生成
  const handleTest = async () => {
    if (!apiKey) return;
    setTesting(true);
    setTestResult('idle');
    setTestError('');
    try {
      const response = await fetch('/api/image/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'A simple red apple on a white background, minimal style',
          size: 'square',
          apiKey,
          endpoint,
          model,
        }),
      });
      const data = await response.json();
      if (data.success && data.imageUrl) {
        setTestResult('success');
      } else {
        setTestResult('error');
        setTestError(data.error || '生成失败');
      }
    } catch (error) {
      setTestResult('error');
      setTestError((error as Error)?.message || '请求失败');
    } finally {
      setTesting(false);
    }
  };

  if (!mounted) return null;

  return (
    <div className="space-y-5">
      {/* 预设 Provider */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ImageIcon className="size-4 text-primary" />
            图片生成服务
          </CardTitle>
          <CardDescription>
            选择一个文生图服务，用于多渠道分发的封面图和工作流配图生成
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {PRESETS.map((preset) => {
            const isActive = endpoint === preset.endpoint && model === preset.model;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePreset(preset)}
                className={`w-full flex items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                  isActive
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                    : 'border-border hover:border-primary/40 hover:bg-muted/30'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {preset.label}
                    </span>
                    {preset.badge && (
                      <Badge variant="brand" className="text-[9px] px-1.5 py-0">
                        {preset.badge}
                      </Badge>
                    )}
                    {isActive && <Check className="size-3.5 text-primary" />}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {preset.description}
                  </p>
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* 配置表单 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">API 配置</CardTitle>
          <CardDescription>填写文生图服务的接入参数</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* API Key */}
          <div className="space-y-1.5">
            <Label htmlFor="img-api-key">API Key</Label>
            <Input
              id="img-api-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-xxxxxxxxxxxxxxxxxxxx"
              className="font-mono text-xs"
            />
            <p className="text-[11px] text-muted-foreground">
              在对应服务商的控制台获取
            </p>
          </div>

          {/* Endpoint */}
          <div className="space-y-1.5">
            <Label htmlFor="img-endpoint">API 端点</Label>
            <Input
              id="img-endpoint"
              type="text"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder="https://apihub.agnes-ai.com/v1/images/generations"
              className="font-mono text-xs"
            />
          </div>

          {/* Model */}
          <div className="space-y-1.5">
            <Label htmlFor="img-model">模型名</Label>
            <Input
              id="img-model"
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="agnes-image-2.1-flash"
              className="font-mono text-xs"
            />
            <p className="text-[11px] text-muted-foreground">
              Agnes 用 agnes-image-2.1-flash，OpenAI 用 dall-e-3
            </p>
          </div>

          {/* 按钮组 */}
          <div className="flex items-center gap-2 pt-2">
            <Button onClick={handleSave} disabled={!apiKey || !endpoint || !model}>
              {saved ? (
                <>
                  <Check className="size-3.5 mr-1" />
                  已保存
                </>
              ) : (
                '保存配置'
              )}
            </Button>
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={!apiKey || testing}
            >
              {testing ? (
                <>
                  <Loader2 className="size-3.5 mr-1 animate-spin" />
                  测试中...
                </>
              ) : (
                '测试生成'
              )}
            </Button>
          </div>

          {/* 测试结果 */}
          {testResult === 'success' && (
            <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
              <Check className="size-3.5" />
              图片生成测试成功，API 配置正确
            </div>
          )}
          {testResult === 'error' && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">测试失败</div>
                <div className="mt-0.5">{testError}</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 使用说明 */}
      <Card className="bg-muted/30">
        <CardContent className="pt-4 text-xs text-muted-foreground space-y-1.5">
          <p className="font-semibold text-foreground">使用说明</p>
          <p>• 配置后，「多渠道分发」会自动为小红书、头条号生成封面图</p>
          <p>• 「自动化工作流」的配图生成步骤也会使用此配置</p>
          <p>• Agnes 当前免费期，推荐使用</p>
          {/* C13 修复：文案过时，A6 修复后图片已迁移到 IndexedDB（idb:// 引用），不再存 localStorage */}
          <p>• 图片存于 IndexedDB，localStorage 只存 idb:// 引用，不占用配额</p>
        </CardContent>
      </Card>
    </div>
  );
}
