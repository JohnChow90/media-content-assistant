"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorBoundaryProps {
  children: ReactNode;
  /** 可选的降级 UI 标题 */
  title?: string;
  /** 可选的降级 UI 描述 */
  description?: string;
  /** 是否在错误后尝试重新渲染 */
  resetOnRetry?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * 全局错误边界组件
 *
 * 捕获子组件树中的渲染错误，防止白屏崩溃，
 * 显示友好的错误提示和重试按钮。
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("[ErrorBoundary] 捕获渲染错误:", error);
    console.error("[ErrorBoundary] 组件栈:", errorInfo.componentStack);
    // C30: 未来对接错误监控服务（如 Sentry）时在此处上报 error + errorInfo。
    // 当前仅 console.error，生产环境可考虑接入 Sentry/Datadog 等。
  }

  private handleRetry = (): void => {
    if (this.props.resetOnRetry !== false) {
      this.setState({ hasError: false, error: null });
    }
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-4 p-8 text-center">
          <div className="size-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="size-6 text-destructive" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {this.props.title || "页面出现异常"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground max-w-md">
              {this.props.description ||
                "渲染过程中发生了意外错误，请尝试刷新。如果问题持续存在，请联系管理员。"}
            </p>
          </div>
          {this.state.error && (
            <details className="w-full max-w-md">
              <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                错误详情
              </summary>
              <pre className="mt-2 text-xs text-destructive bg-destructive/5 rounded p-3 overflow-x-auto text-left whitespace-pre-wrap break-all">
                {this.state.error.message}
                {this.state.error.stack && `\n\n${this.state.error.stack}`}
              </pre>
            </details>
          )}
          <div className="flex gap-3 mt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={this.handleRetry}
            >
              <RefreshCw className="size-3.5 mr-1.5" />
              重试
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
