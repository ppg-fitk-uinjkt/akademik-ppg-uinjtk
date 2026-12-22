import { mockCall } from './mockDatabase';

const TOKEN_STORAGE_KEY = 'ppg_sso_session_token';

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
  }
}

export async function callApi(action, payload = {}) {
  const token = getStoredToken();

  if (DATA_MODE === 'mock') {
    return mockCall(action, payload, token);
  }

  const res = await fetch('/api/gas', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ action, payload }),
  });

  const data = await res.json();
  if (!res.ok && !data?.message) {
    throw new Error(`HTTP ${res.status}`);
  }
  return data;
}
