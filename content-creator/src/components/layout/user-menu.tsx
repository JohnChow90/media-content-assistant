"use client";

/**
 * 用户菜单（Pro 升级版新增）
 *
 * 顶栏右上角的用户头像下拉菜单，提供：
 * - 显示当前用户邮箱、主渠道、Pro 状态
 * - 退出登录：清当前登录状态，跳 /login（可重新登录回来，数据保留）
 * - 注销账号：清所有本地数据 + IndexedDB 图片，跳 /register（不可恢复）
 *
 * 本地模式下"退出登录"= "切换账号"：本地只能存一个账号，
 * 退出后用另一个账号登录就是切换。
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Trash2, User as UserIcon, Crown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import { useAuth } from "@/lib/supabase/auth-context";
import { signOut as localSignOut } from "@/lib/store/user-store";
import { clearAllData } from "@/lib/store/data-manager";
import { getPlatformMeta } from "@/lib/store/user-store";

export function UserMenu() {
  const router = useRouter();
  const { user, ready, isPro } = useCurrentUser();
  const { signOut: supabaseSignOut, isConfigured } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  // 未加载或未登录：返回占位头像（不可点击）
  if (!ready || !user) {
    return (
      <div
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground text-xs font-semibold"
        title="未登录"
      >
        <UserIcon className="size-4" />
      </div>
    );
  }

  const initial = (user.displayName || user.email || "U").charAt(0).toUpperCase();
  const platformMeta = user.primaryPlatform ? getPlatformMeta(user.primaryPlatform) : null;

  /** 退出登录：清当前 session，跳 /login（数据保留） */
  const handleSignOut = () => {
    startTransition(async () => {
      try {
        if (isConfigured) {
          await supabaseSignOut();
        }
        localSignOut();
      } catch {
        // 静默失败，仍跳转登录页
      }
      router.push("/login");
    });
  };

  /** 注销账号：清所有本地数据 + IndexedDB 图片，跳 /register（不可恢复） */
  const handleDeleteAccount = () => {
    startTransition(async () => {
      try {
        if (isConfigured) {
          await supabaseSignOut();
        }
        await clearAllData();
      } catch {
        // 即使清理失败也跳转
      }
      setConfirmOpen(false);
      router.push("/register");
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          aria-label="用户菜单"
        >
          <div className="relative">
            <div
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                isPro
                  ? "bg-primary text-primary-foreground"
                  : "bg-primary/10 text-primary"
              )}
              title={user.email}
            >
              {initial}
            </div>
            {isPro && (
              <span
                className="absolute -right-0.5 -top-0.5 flex size-3.5 items-center justify-center rounded-full bg-amber-500 text-white ring-2 ring-background"
                title="Pro 用户"
              >
                <Crown className="size-2.5" />
              </span>
            )}
          </div>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" sideOffset={8} className="w-64">
          {/* 用户信息区 */}
          <DropdownMenuLabel className="py-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-foreground truncate max-w-[180px]">
                  {user.displayName || user.email}
                </span>
                {isPro && (
                  <Badge variant="secondary" className="shrink-0 text-[10px] px-1.5 py-0 gap-0.5">
                    <Crown className="size-2.5" />
                    Pro
                  </Badge>
                )}
              </div>
              <span className="text-xs text-muted-foreground truncate max-w-[220px]">
                {user.email}
              </span>
              {platformMeta && (
                <span className="text-[11px] text-muted-foreground">
                  主渠道：{platformMeta.label}
                </span>
              )}
            </div>
          </DropdownMenuLabel>

          <DropdownMenuSeparator />

          {/* 退出登录 */}
          <DropdownMenuItem
            onClick={handleSignOut}
            disabled={pending}
            className="cursor-pointer py-2"
          >
            <LogOut className="size-4 mr-2" />
            <span>退出登录</span>
          </DropdownMenuItem>

          {/* 注销账号（危险操作） */}
          <DropdownMenuItem
            onClick={() => setConfirmOpen(true)}
            disabled={pending}
            className="cursor-pointer py-2 text-destructive focus:text-destructive"
          >
            <Trash2 className="size-4 mr-2" />
            <span>注销账号</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 注销确认弹窗 */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>注销账号</DialogTitle>
            <DialogDescription>
              此操作会清空当前账号的所有本地数据，包括：
              <br />· 选题、排期、热点、知识库、平台规则
              <br />· 草稿、工作流记录、分发记录、AI 对话历史
              <br />· 用户账号、Pro 状态、平台配置、配图
              <br />
              <br />
              <strong className="text-destructive">操作不可恢复</strong>，建议先到「系统设置 → 数据管理」导出备份。
              确认要继续吗？
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={pending}
            >
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={pending}
            >
              {pending ? "正在注销..." : "确认注销"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
