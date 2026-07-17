/// <reference lib="webworker" />

/**
 * Service Worker - 基本离线缓存
 *
 * 缓存静态资源，提供离线回退页面。
 * 仅在生产环境生效。
 */

const CACHE_NAME = 'cc-v1';
const STATIC_ASSETS = [
  '/',
  '/chat',
  '/manifest.json',
];

// @ts-expect-error — Service Worker 全局作用域
const sw = self as unknown as ServiceWorkerGlobalScope;

sw.addEventListener('install', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }),
  );
});

sw.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
    }),
  );
});

sw.addEventListener('fetch', (event: FetchEvent) => {
  // 只处理 GET 请求
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request).catch(() => {
          // 离线回退
          if (event.request.mode === 'navigate') {
            return caches.match('/');
          }
          throw new Error('offline');
        })
      );
    }),
  );
});
