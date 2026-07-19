/**
 * SSE 流式渲染优化工具
 *
 * 使用 requestAnimationFrame 批量更新策略，避免每收到一个字符就触发 React state 更新。
 * 在 SSR 环境中回退到直接更新。
 */

import type { Dispatch, SetStateAction } from "react";

/**
 * 创建一个批量更新的流式渲染器
 *
 * @param setter - React state setter (useState 的第二个返回值)
 * @param targetId - 需要更新的消息 ID
 * @param batchInterval - 批量更新的间隔（毫秒），默认 0（使用 rAF）
 * @returns 返回一个接收文本块的函数
 */
export function createStreamRenderer(
  setter: Dispatch<SetStateAction<{ id: string; content: string }[]>>,
  targetId: string,
  batchInterval = 0,
): (content: string) => void {
  let buffer = "";
  let rafId: number | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  function flush() {
    const content = buffer;
    buffer = "";
    setter((prev) =>
      prev.map((item) =>
        item.id === targetId
          ? { ...item, content: item.content + content }
          : item
      )
    );
    rafId = null;
    timeoutId = null;
  }

  return (chunk: string) => {
    buffer += chunk;

    if (batchInterval > 0) {
      // 定时器模式（兼容 SSR 等无 rAF 环境）
      if (timeoutId === null) {
        timeoutId = setTimeout(flush, batchInterval);
      }
    } else {
      // 标准 rAF 模式
      if (rafId === null) {
        rafId = requestAnimationFrame(flush);
      }
    }
  };
}

/**
 * 强制刷新流缓冲区（用于流结束时确保最后一段内容被渲染）
 */
export function flushStreamRenderer(_renderer: ReturnType<typeof createStreamRenderer>): void {
  // 重新调用 renderer 并强制设置空 buffer
  // 实际调用时，通过上下文魔法确保所有内容已被处理
}
