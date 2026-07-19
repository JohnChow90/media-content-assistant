'use client';

import { useState } from 'react';
import { Monitor, Bot, Database, ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { PlatformConfig } from '@/components/settings/platform-config';
import { AIModelConfig } from '@/components/settings/ai-model-config';
import { DataManagement } from '@/components/settings/data-management';
import { ImageApiConfig } from '@/components/settings/image-api-config';

type SettingsTab = 'ai' | 'platforms' | 'data' | 'image';

interface TabItem {
  key: SettingsTab;
  label: string;
  description: string;
  icon: typeof Bot;
}

const TABS: TabItem[] = [
  { key: 'ai', label: 'AI 模型配置', description: '管理大模型服务商与参数', icon: Bot },
  { key: 'image', label: '图片生成', description: '配置文生图服务（Agnes/DALL-E）', icon: ImageIcon },
  { key: 'platforms', label: '平台账号', description: '配置各平台 API 接入', icon: Monitor },
  { key: 'data', label: '数据管理', description: '导入、导出、清理数据', icon: Database },
];

export default function SettingsPage() {
  const [tab, setTab] = useState<SettingsTab>('ai');
  const activeTab = TABS.find((t) => t.key === tab) ?? TABS[0];

  return (
    <div className="flex flex-col gap-6 animate-in-fade">
      <PageHeader
        title="系统设置"
        description="管理平台配置、AI 模型与本地数据"
      />

      <div className="flex flex-col lg:flex-row gap-6">
        {/* 左侧导航 */}
        <nav className="w-full lg:w-56 shrink-0">
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = t.key === tab;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={cn(
                    'inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg transition-colors duration-150 cursor-pointer text-left whitespace-nowrap btn-press text-sm font-medium',
                    active
                      ? 'bg-brand-50 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className="size-4 shrink-0" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* 右侧设置面板 */}
        <div className="flex-1 min-w-0 max-w-3xl">
          <div className="mb-5">
            <h2 className="font-display text-xl font-medium text-foreground">
              {activeTab.label}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{activeTab.description}</p>
          </div>

          {tab === 'ai' && <AIModelConfig />}
          {tab === 'image' && <ImageApiConfig />}
          {tab === 'platforms' && <PlatformConfig />}
          {tab === 'data' && <DataManagement />}
        </div>
      </div>
    </div>
  );
}
