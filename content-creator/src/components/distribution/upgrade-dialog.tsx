"use client";

/**
 * Pro 升级引导弹窗
 *
 * 当前阶段是"软升级"：点击激活 Pro 后立即生效（不接支付）。
 * 未来接支付后替换 activatePro 为真实支付流程。
 */

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Crown, Check, Zap, Share2, FolderOpen } from "lucide-react";
import { activatePro } from "@/lib/store/user-store";
import { useAuth } from "@/lib/supabase/auth-context";
import { useRouter } from "next/navigation";

interface UpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PRO_FEATURES = [
  { icon: Share2, title: "多渠道分发", desc: "一键改写到小红书、知乎、视频号、抖音、头条号" },
  { icon: Zap, title: "自动化工作流", desc: "热点→选题→文章→配图→去AI味→草稿→排期，7步自动化" },
  { icon: FolderOpen, title: "内部草稿箱", desc: "Markdown 编辑、导出、发布提醒" },
  { icon: Crown, title: "全渠道可用", desc: "6 个渠道全部解锁，不限主渠道" },
];

export function UpgradeDialog({ open, onOpenChange }: UpgradeDialogProps) {
  const router = useRouter();
  const { user: authUser, refreshProStatus } = useAuth();

  const handleActivate = async () => {
    // Supabase 模式下传入 authUserId，同时更新 localStorage + profiles 表
    await activatePro(authUser?.id);
    // 刷新 auth context 中的 isPro
    await refreshProStatus();
    onOpenChange(false);
    // 刷新当前页面让 Pro 状态生效
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
              <Crown className="size-4 text-primary" />
            </div>
            <DialogTitle>升级 Pro</DialogTitle>
            <Badge variant="brand" className="ml-1">Pro</Badge>
          </div>
          <DialogDescription>
            解锁全部 6 个渠道分发、自动化工作流等高级功能
          </DialogDescription>
        </DialogHeader>

        {/* 功能列表 */}
        <div className="space-y-2.5 py-2">
          {PRO_FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="flex items-start gap-3">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted mt-0.5">
                  <Icon className="size-3.5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-foreground">{f.title}</span>
                    <Check className="size-3 text-success" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{f.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* 价格占位 */}
        <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-center">
          <span className="text-2xl font-bold text-foreground">¥29</span>
          <span className="text-sm text-muted-foreground">/月</span>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            内测期体验价 · 随时取消
          </p>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            稍后再说
          </Button>
          <Button onClick={handleActivate}>
            <Crown className="size-3.5 mr-1" />
            立即激活 Pro
          </Button>
        </DialogFooter>

        <p className="text-[10px] text-center text-muted-foreground">
          内测阶段，点击「立即激活」即可免费体验全部 Pro 功能
        </p>
      </DialogContent>
    </Dialog>
  );
}
