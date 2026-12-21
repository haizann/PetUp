import { useEffect, useRef } from 'react';

const STREAM_URL = '/api/realtime/stream';
const CHANNEL_NAME = 'petup-realtime-sync';
const STORAGE_KEY = 'petup_realtime_sync_signal';

const listeners = new Set();
let eventSource = null;
let reconnectTimer = null;
let reconnectDelayMs = 1500;
let hasEverConnected = false;
let broadcastChannel = null;
let storageBound = false;

export function inferDomainsFromUrl(url = '') {
  const path = String(url || '').split('?')[0];
  if (!path) return [];

  if (
    path.includes('/auth/login') ||
    path.includes('/auth/logout') ||
    path.includes('/auth/google') ||
    path.includes('/auth/refresh-token') ||
    path.includes('/auth/forgot-password') ||
    path.includes('/auth/reset-password') ||
    path.includes('/chat/ai') ||
    path.includes('/upload')
  ) {
    return [];
  }

  if (path.includes('/san-pham')) return ['products', 'inventory'];
  if (path.includes('/danh-muc')) return ['categories', 'products'];
  if (path.includes('/phieu-nhap')) return ['products', 'inventory', 'suppliers'];
  if (path.includes('/nha-cung-cap')) return ['suppliers', 'inventory'];
  if (path.includes('/thu-cung')) return ['pets', 'posts'];
  if (path.includes('/bai-dang')) return ['posts', 'pets'];
  if (path.includes('/ho-so-y-te') || path.includes('/lich-su-tiem-chung') || path.includes('/vac-xin')) {
    return ['medical', 'pets', 'posts'];
  }
  if (path.includes('/cau-hoi-khao-sat')) return ['surveys'];
  if (path.includes('/ho-so-nhan-nuoi')) return ['adoptions', 'pets', 'posts', 'handovers', 'orders'];
  if (path.includes('/phieu-ban-giao')) return ['handovers', 'adoptions', 'reports', 'pets', 'posts', 'orders'];
  if (path.includes('/bao-cao')) return ['reports', 'pets', 'handovers'];
  if (path.includes('/don-hang')) return ['orders', 'products', 'cart', 'adoptions'];
  if (path.includes('/gio-hang')) return ['cart'];
  if (path.includes('/don-ung-ho')) return ['donations'];
  if (path.includes('/nguoi-dung') || path.includes('/auth/')) return ['users'];
  if (path.includes('/chat')) return ['chat'];

  return ['general'];
}

function dispatchToListeners(payload) {
  if (!payload || !Array.isArray(payload.domains) || payload.domains.length === 0) {
    return;
  }
  listeners.forEach((fn) => {
    try {
      fn(payload);
    } catch {
      // ignore individual listener errors
    }
  });
}

function ensureCrossTabChannel() {
  if (typeof window === 'undefined') return;

  if (!broadcastChannel && typeof window.BroadcastChannel !== 'undefined') {
    try {
      broadcastChannel = new window.BroadcastChannel(CHANNEL_NAME);
      broadcastChannel.onmessage = (event) => {
        if (event?.data && Array.isArray(event.data.domains)) {
          dispatchToListeners(event.data);
        }
      };
    } catch {
      broadcastChannel = null;
    }
  }

  if (!storageBound) {
    storageBound = true;
    window.addEventListener('storage', (event) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed && Array.isArray(parsed.domains)) {
          dispatchToListeners(parsed);
        }
      } catch {
        // ignore malformed storage signal
      }
    });
  }
}

function connectEventSource() {
  if (typeof window === 'undefined' || typeof window.EventSource === 'undefined') {
    return;
  }
  if (eventSource || listeners.size === 0) {
    return;
  }

  try {
    const es = new window.EventSource(STREAM_URL);
    eventSource = es;

    es.addEventListener('connected', () => {
      const wasReconnect = hasEverConnected;
      hasEverConnected = true;
      reconnectDelayMs = 1500;
      if (wasReconnect) {
        dispatchToListeners({
          domains: ['*'],
          source: 'sse-reconnect',
          timestamp: Date.now(),
        });
      }
    });

    es.addEventListener('sync', (event) => {
      try {
        const data = JSON.parse(event.data || '{}');
        if (Array.isArray(data.domains) && data.domains.length > 0) {
          dispatchToListeners({
            ...data,
            source: 'sse',
          });
        }
      } catch {
        // ignore malformed SSE payload
      }
    });

    es.onerror = () => {
      if (eventSource === es) {
        try {
          es.close();
        } catch {
          // ignore
        }
        eventSource = null;
      }
      if (listeners.size > 0 && !reconnectTimer) {
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null;
          reconnectDelayMs = Math.min(reconnectDelayMs * 2, 15000);
          connectEventSource();
        }, reconnectDelayMs);
      }
    };
  } catch {
    eventSource = null;
  }
}

/**
 * Phát tín hiệu đồng bộ ngay trong cùng trình duyệt (tức thì giữa các tab) sau thao tác thêm/sửa/xóa.
 */
export function notifyLocalMutation(url, method = 'POST') {
  const upperMethod = String(method || '').toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(upperMethod)) {
    return;
  }
  const domains = inferDomainsFromUrl(url);
  if (domains.length === 0) return;

  const payload = {
    domains,
    method: upperMethod,
    path: String(url || '').split('?')[0],
    source: 'local',
    timestamp: Date.now(),
  };

  ensureCrossTabChannel();

  // Thông báo cho các component khác trong cùng tab (ví dụ chuyển qua lại giữa /admin và trang người dùng)
  dispatchToListeners(payload);

  // Thông báo tức thì cho các tab khác cùng trình duyệt
  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage(payload);
    } catch {
      // ignore
    }
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...payload, nonce: Math.random() }));
  } catch {
    // ignore storage quota errors
  }
}

export function subscribeRealtimeSync(listener) {
  ensureCrossTabChannel();
  listeners.add(listener);
  connectEventSource();

  return () => {
    listeners.delete(listener);
  };
}

/**
 * Hook lắng nghe đồng bộ dữ liệu thời gian thực theo danh sách miền dữ liệu (domains).
 * Tự động gộp (debounce) các sự kiện liên tiếp để tránh gọi API dồn dập.
 *
 * @param {string[]} domains Danh sách miền cần lắng nghe, ví dụ ['products', 'categories'] hoặc ['*']
 * @param {(payload: { domains: string[], method?: string, path?: string }) => void} onSync Hàm tải lại dữ liệu âm thầm
 * @param {{ enabled?: boolean, debounceMs?: number }} options
 */
export function useRealtimeSync(domains, onSync, { enabled = true, debounceMs = 220 } = {}) {
  const callbackRef = useRef(onSync);
  callbackRef.current = onSync;

  const domainKey = Array.isArray(domains) ? domains.join('|') : '*';

  useEffect(() => {
    if (!enabled) return undefined;

    const watchedDomains = domainKey === '*' ? ['*'] : domainKey.split('|').filter(Boolean);
    const watchAll = watchedDomains.includes('*');
    let timerId = null;
    let pendingPayload = null;

    const unsubscribe = subscribeRealtimeSync((payload) => {
      const incoming = payload?.domains || [];
      const matches =
        watchAll ||
        incoming.includes('*') ||
        incoming.some((d) => watchedDomains.includes(d));

      if (!matches) return;

      pendingPayload = payload;
      if (timerId) {
        window.clearTimeout(timerId);
      }
      timerId = window.setTimeout(() => {
        timerId = null;
        const latest = pendingPayload;
        pendingPayload = null;
        callbackRef.current?.(latest);
      }, debounceMs);
    });

    return () => {
      if (timerId) {
        window.clearTimeout(timerId);
      }
      unsubscribe();
    };
  }, [domainKey, enabled, debounceMs]);
}
