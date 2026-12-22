import { mockCall } from './mockDatabase';

const TOKEN_STORAGE_KEY = 'ppg_sso_session_token';
const cacheResetListeners = new Set();
let activeViewPeriodId = '';

export function registerCacheResetListener(fn) {
  if (typeof fn === 'function') cacheResetListeners.add(fn);
}

export function getSelectedPeriodId() {
  return activeViewPeriodId;
}

export function setSelectedPeriodId(periodId) {
  activeViewPeriodId = String(periodId || '').trim();
}

/**
 * Mode data:
 * - 'mock' (default saat development lokal jika VITE_DATA_MODE belum diset ke 'gas')
 * - 'gas'  (menghubungi Cloudflare Worker /api/gas yang meneruskan ke GAS tertanam)
 */
export const DATA_MODE = import.meta.env.VITE_DATA_MODE === 'gas' ? 'gas' : 'mock';

export function getStoredToken() {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    activeViewPeriodId = '';
    cacheResetListeners.forEach((fn) => fn());
  }
}

export async function callApi(action, payload = {}) {
  const token = getStoredToken();
  const isPublicOrAuth = action.startsWith('public.') || action.startsWith('auth.login');
  const forwardedPayload =
    activeViewPeriodId && !isPublicOrAuth && !payload._periodId
      ? { ...payload, _periodId: activeViewPeriodId }
      : payload;

  if (DATA_MODE === 'mock') {
    return mockCall(action, forwardedPayload, token);
  }

  const res = await fetch('/api/gas', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ action, payload: forwardedPayload }),
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Respons server bukan JSON valid (HTTP ${res.status}). Pastikan endpoint /api/gas aktif.`);
    }
  }
  if (!data) {
    throw new Error(`Respons kosong dari /api/gas (HTTP ${res.status}). Pastikan Pages Functions / Worker API aktif.`);
  }
  if (!res.ok && !data?.message) {
    throw new Error(`HTTP ${res.status}`);
  }
  return data;
}
