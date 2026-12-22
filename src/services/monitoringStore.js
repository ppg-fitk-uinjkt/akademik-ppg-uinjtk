import { useCallback, useEffect, useState } from 'react';
import { callApi, registerCacheResetListener } from './apiClient';

const DEFAULT_DATA = {
  peserta: [],
  moduls: [],
  settings: {},
  staff: [],
};

const store = {
  data: null,
  version: '',
  lastSyncedAt: 0,
  inflight: null,
  listeners: new Set(),
};

function notify() {
  store.listeners.forEach((fn) => fn());
}

export function clearMonitoringCache() {
  store.data = null;
  store.version = '';
  store.lastSyncedAt = 0;
  store.inflight = null;
  notify();
}

export function invalidateMonitoringCache() {
  store.version = '';
}

registerCacheResetListener(clearMonitoringCache);

export async function fetchMonitoring({ force = false } = {}) {
  if (!force && store.inflight) {
    return store.inflight;
  }

  const knownVersion = force ? '' : store.version;
  const reqPromise = (async () => {
    try {
      const res = await callApi('admin.getMonitoring', knownVersion ? { knownVersion } : {});
      if (res?.ok && res.data) {
        if (res.data.unchanged && store.data) {
          store.lastSyncedAt = Date.now();
          notify();
          return store.data;
        }
        const nextData = {
          peserta: res.data.peserta || [],
          moduls: res.data.moduls || [],
          settings: res.data.settings || {},
          staff: res.data.staff || [],
        };
        store.data = nextData;
        store.version = String(res.data.version || Date.now());
        store.lastSyncedAt = Date.now();
        notify();
        return nextData;
      }
      return store.data || DEFAULT_DATA;
    } finally {
      store.inflight = null;
    }
  })();

  if (!force) {
    store.inflight = reqPromise;
  }
  return reqPromise;
}

/**
 * Shared monitoring data hook with instant tab switching cache + 30-second delta auto-sync.
 */
export function useMonitoringData({ intervalMs = 30000, enabled = true } = {}) {
  const [, setTick] = useState(0);
  const [loading, setLoading] = useState(() => enabled && !store.data);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    store.listeners.add(listener);
    return () => {
      store.listeners.delete(listener);
    };
  }, []);

  const sync = useCallback(async ({ force = false, showSpinner = false } = {}) => {
    if (!enabled) return;
    if (showSpinner && !store.data) setLoading(true);
    else setRefreshing(true);
    try {
      await fetchMonitoring({ force });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    sync({ force: false, showSpinner: !store.data });
  }, [enabled, sync]);

  useEffect(() => {
    if (!enabled || !intervalMs) return undefined;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      sync({ force: false, showSpinner: false });
    }, intervalMs);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        sync({ force: false, showSpinner: false });
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, intervalMs, sync]);

  const forceRefresh = useCallback(() => {
    invalidateMonitoringCache();
    return sync({ force: true, showSpinner: false });
  }, [sync]);

  return {
    data: store.data || DEFAULT_DATA,
    peserta: (store.data || DEFAULT_DATA).peserta,
    staff: (store.data || DEFAULT_DATA).staff,
    moduls: (store.data || DEFAULT_DATA).moduls,
    settings: (store.data || DEFAULT_DATA).settings,
    loading: loading && !store.data,
    refreshing,
    lastSyncedAt: store.lastSyncedAt,
    version: store.version,
    refresh: () => sync({ force: false, showSpinner: false }),
    forceRefresh,
  };
}
