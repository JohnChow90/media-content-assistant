"use client";

import { useEffect } from "react";

/**
 * Service Worker 注册组件
 *
 * 在生产环境注册 Service Worker 以实现离线缓存。
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        // B20: 调试日志用 NODE_ENV 包裹，生产构建不输出
        if (process.env.NODE_ENV !== "production") {
          console.log("[SW] 注册成功:", registration.scope);
        }
      })
      .catch((error) => {
        console.error("[SW] 注册失败:", error);
      });
  }, []);

  return null;
}
