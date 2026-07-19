'use client';

/**
 * 全局错误边界
 *
 * Next.js App Router 的根错误边界，捕获 root layout 抛出的错误。
 * 与 error.tsx 不同，此文件必须包含 <html> 和 <body> 标签，
 * 因为 root layout 在出错时不会渲染。
 *
 * 注意：此组件不会捕获 root layout 自身抛出的错误，
 * 那种情况需要修复 root layout 代码本身。
 */

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // 上报错误到控制台/日志服务（这里仅 console，后续可接 Sentry 等）
    console.error('[GlobalError]', error);
  }, [error]);

  return (
    <html lang="zh-CN">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', sans-serif",
          background: '#faf9f5',
          color: '#1f1f1f',
        }}
      >
        <div style={{ maxWidth: 480, padding: '2rem', textAlign: 'center' }}>
          <h1
            style={{
              fontSize: '1.5rem',
              fontWeight: 600,
              marginBottom: '0.75rem',
            }}
          >
            应用出现严重错误
          </h1>
          <p
            style={{
              fontSize: '0.875rem',
              color: '#666',
              marginBottom: '1.5rem',
              lineHeight: 1.6,
            }}
          >
            很抱歉，应用遇到了无法恢复的错误。
            {error.digest && (
              <>
                <br />
                错误编号：<code style={{ background: '#eee', padding: '0.1em 0.4em', borderRadius: 3 }}>{error.digest}</code>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              padding: '0.5rem 1.5rem',
              fontSize: '0.875rem',
              background: '#1f1f1f',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
            }}
          >
            重新加载
          </button>
        </div>
      </body>
    </html>
  );
}
