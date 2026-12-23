import { useCallback, useEffect, useState } from 'react';
import { callApi, getSelectedPeriodId, getStoredToken, registerCacheResetListener } from './apiClient';

const DEFAULT_DATA = {
  peserta: [],
  moduls: [],
  settings: {},
  staff: [],
};

const STORAGE_CACHE_KEY = 'ppg_monitoring_cache_v1';

const store = {
  data: null,
  version: '',
  lastSyncedAt: 0,
  inflight: null,
  cacheOwner: '',
  listeners: new Set(),
};

function getCacheOwnerKey() {
  const token = getStoredToken();
  const period = getSelectedPeriodId();
  return `${token.slice(-16)}::${period || 'active'}`;
}

function notify() {
  store.listeners.forEach((fn) => fn());
}

export function clearMonitoringCache() {
  store.data = null;
  store.version = '';
  store.lastSyncedAt = 0;
  store.inflight = null;
  store.cacheOwner = '';
  try {
    sessionStorage.removeItem(STORAGE_CACHE_KEY);
  } catch {
    // ignore
  }
  notify();
}

export function invalidateMonitoringCache() {
  store.version = '';
  store.lastSyncedAt = 0;
}

registerCacheResetListener(clearMonitoringCache);

export async function fetchMonitoring({ force = false, silent } = {}) {
  const owner = getCacheOwnerKey();
  if (store.cacheOwner && store.cacheOwner !== owner) {
    store.data = null;
    store.version = '';
    store.lastSyncedAt = 0;
    store.inflight = null;
  }

  if (!force && store.inflight) {
    return store.inflight;
  }

  const hasInitialData = Boolean(store.data);
  const useSilent = silent !== undefined ? Boolean(silent) : hasInitialData;
  const knownVersion = force ? '' : store.version;

  const reqPromise = (async () => {
    try {
      const res = await callApi(
        'admin.getMonitoring',
        knownVersion ? { knownVersion } : {},
        { silent: useSilent }
      );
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
        store.cacheOwner = owner;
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
 * Shared monitoring data hook:
 * - Selalu membaca kondisi terbaru database pada muat awal halaman (F5/login).
 * - Perpindahan antar-menu memakai memori aktif lalu memvalidasi sidik jari live spreadsheet secara senyap
 *   sehingga data yang dihapus langsung di Google Sheets otomatis ikut terhapus di web.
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

  const sync = useCallback(async ({ force = false, showSpinner = false, silent } = {}) => {
    if (!enabled) return;
    const isInitialLoad = !store.data;
    if (showSpinner && isInitialLoad) setLoading(true);
    else if (!isInitialLoad && force) setRefreshing(true);
    try {
      await fetchMonitoring({ force, silent: silent !== undefined ? silent : !isInitialLoad });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    if (store.data && Date.now() - store.lastSyncedAt < 5000) {
      setLoading(false);
      return;
    }
    sync({ force: false, showSpinner: !store.data, silent: Boolean(store.data) });
  }, [enabled, sync]);

  useEffect(() => {
    if (!enabled || !intervalMs) return undefined;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      sync({ force: false, showSpinner: false, silent: true });
    }, intervalMs);

    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - store.lastSyncedAt >= 5000) {
        sync({ force: false, showSpinner: false, silent: true });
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
    return sync({ force: true, showSpinner: false, silent: true });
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
    refresh: () => sync({ force: false, showSpinner: false, silent: true }),
    forceRefresh,
  };
}
