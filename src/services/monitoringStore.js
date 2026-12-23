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

function hydrateFromSession() {
  if (store.data) return;
  try {
    const raw = sessionStorage.getItem(STORAGE_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.owner === getCacheOwnerKey() && parsed.data) {
      store.data = parsed.data;
      store.version = String(parsed.version || '');
      store.lastSyncedAt = Number(parsed.lastSyncedAt || 0);
      store.cacheOwner = parsed.owner;
    }
  } catch {
    // Abaikan jika sessionStorage tidak tersedia atau gagal parse
  }
}

function persistToSession(owner, version, data, lastSyncedAt) {
  try {
    sessionStorage.setItem(
      STORAGE_CACHE_KEY,
      JSON.stringify({ owner, version, lastSyncedAt, data })
    );
  } catch {
    // Abaikan jika melebihi kuota sessionStorage (misal >5MB untuk 5000+ peserta)
  }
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
  hydrateFromSession();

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
        persistToSession(owner, store.version, nextData, store.lastSyncedAt);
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
 * - Memuat data di awal login/buka pertama kali saja dengan indikator proses.
 * - Setelah data tersedia di memori/sessionStorage, perpindahan antar-menu instan (0ms)
 *   dan sinkronisasi lanjutan berjalan senyap di latar belakang tanpa animasi mengganggu.
 */
export function useMonitoringData({ intervalMs = 60000, enabled = true } = {}) {
  hydrateFromSession();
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
    // Jika baru disinkronkan < 30 detik lalu, pakai data cache langsung tanpa request ulang
    if (store.data && Date.now() - store.lastSyncedAt < 30000) {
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
      if (document.visibilityState === 'visible' && Date.now() - store.lastSyncedAt >= 30000) {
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
