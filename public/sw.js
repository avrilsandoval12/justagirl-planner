// Lets the planner open offline and receives its notifications. Data is handled by js/sync.js.
const CACHE = 'planner-v1';
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const NETWORK_WAIT = 3500;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function remember(request, response) {
  const hasQuery = request.mode === 'navigate' && new URL(request.url).search;
  const usable = (response.ok || response.type === 'opaque') && !response.redirected && !hasQuery;
  if (usable) (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

async function cacheFirst(request) {
  return (await caches.match(request)) || remember(request, await fetch(request));
}

async function networkFirst(request) {
  const network = fetch(request).then((response) => remember(request, response));
  const cached = await caches.match(request, { ignoreSearch: true });
  if (!cached) return network;
  const tooSlow = new Promise((resolve) => setTimeout(() => resolve(cached), NETWORK_WAIT));
  return Promise.race([network, tooSlow]).catch(() => cached);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (FONTS.test(request.url)) return event.respondWith(cacheFirst(request));
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (url.pathname === '/login' || url.pathname === '/widgets') return;
  event.respondWith(url.pathname.startsWith('/photo/') ? cacheFirst(request) : networkFirst(request));
});

self.addEventListener('push', (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {}
  event.waitUntil(
    self.registration.showNotification(message.title || 'My Planner', {
      body: message.body || '',
      icon: '/icon-180.png',
      data: { url: message.url || '/' }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', location.origin).href;
  const open = async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const planner = windows.find((client) => new URL(client.url).pathname === '/');
    if (!planner) return self.clients.openWindow(url);
    await planner.focus().catch(() => {});
    planner.postMessage({ url });
  };
  event.waitUntil(open());
});
