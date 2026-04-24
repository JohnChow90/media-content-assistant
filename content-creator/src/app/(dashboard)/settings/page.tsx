'use client';

import { Settings, Monitor, Bot } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { PlatformConfig } from '@/components/settings/platform-config';
import { AIModelConfig } from '@/components/settings/ai-model-config';

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      {/* 页面头部 */}
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
          <Settings className="size-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">系统设置</h1>
          <p className="text-sm text-muted-foreground">
            管理平台配置和AI模型设置
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="platforms">
        <TabsList>
          <TabsTrigger value="platforms">
            <Monitor className="size-4" />
            平台管理
          </TabsTrigger>
          <TabsTrigger value="ai">
            <Bot className="size-4" />
            AI 模型
          </TabsTrigger>
        </TabsList>

        <TabsContent value="platforms">
          <PlatformConfig />
        </TabsContent>

        <TabsContent value="ai">
          <AIModelConfig />
        </TabsContent>
      </Tabs>
    </div>
  );
}
