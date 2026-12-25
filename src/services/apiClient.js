import { mockCall } from './mockDatabase';

const TOKEN_STORAGE_KEY = 'ppg_sso_session_token';
const cacheResetListeners = new Set();
const loadingListeners = new Set();
const inflightRequests = new Map();
let reqSeq = 0;
let activeViewPeriodId = '';

const ACTION_LABELS = {
  'admin.getMonitoring': 'Sedang mengambil & menyinkronkan data peserta dari database...',
  'verifikasi.list': 'Memuat & mengevaluasi data Verifikasi Linieritas...',
  'laporDiri.submit': 'Mengirim formulir & mengunggah berkas Lapor Diri...',
  'laporDiri.get': 'Memuat data formulir Lapor Diri...',
  'kelas.getResume': 'Memuat rekap & status Pembagian Kelas...',
  'induksi.getResume': 'Memuat data Kelas Induksi peserta aktif...',
  'verifIdentitas.getMhs': 'Memuat data Verifikasi Identitas Serdik...',
  'verifIdentitas.submit': 'Menyimpan & mengunci Verifikasi Identitas Serdik...',
  'verifIdentitas.listAdmin': 'Memuat monitoring Verifikasi Identitas Serdik...',
  'skl.getMhs': 'Memuat data SKL peserta...',
  'skl.generate': 'Memproses Mail Merge & Barcode SKL...',
  'skl.scanTemplate': 'Memindai placeholder {{...}} dari Template SKL...',
  'skl.uploadTemplate': 'Mengunggah Template SKL ke Google Drive...',
  'skl.listAdmin': 'Memuat monitoring Generate SKL...',
  'serdik.listAdmin': 'Memuat data Sertifikat Pendidik...',
  'distribusi.listAdmin': 'Memuat data Distribusi Sertifikat Pendidik...',
  'rpl.listForAssessor': 'Memuat daftar penilaian RPL...',
};

function notifyLoadingListeners() {
  const list = Array.from(inflightRequests.values());
  const snapshot = {
    count: list.length,
    label: list.length ? list[list.length - 1].label : '',
  };
  loadingListeners.forEach((fn) => fn(snapshot));
}

export function subscribeApiLoading(fn) {
  if (typeof fn !== 'function') return () => {};
  loadingListeners.add(fn);
  fn({
    count: inflightRequests.size,
    label: inflightRequests.size
      ? Array.from(inflightRequests.values())[inflightRequests.size - 1].label
      : '',
  });
  return () => loadingListeners.delete(fn);
}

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

export async function callApi(action, payload = {}, options = {}) {
  const token = getStoredToken();
  const isPublicOrAuth = action.startsWith('public.') || action.startsWith('auth.login');
  const forwardedPayload =
    activeViewPeriodId && !isPublicOrAuth && !payload._periodId
      ? { ...payload, _periodId: activeViewPeriodId }
      : payload;

  const silent = Boolean(options && options.silent);
  const reqId = ++reqSeq;
  if (!silent) {
    const label =
      ACTION_LABELS[action] ||
      (action.includes('import')
        ? 'Sedang memproses impor massal ke database...'
        : 'Sedang memproses data dengan server...');
    inflightRequests.set(reqId, { action, label, startedAt: Date.now() });
    notifyLoadingListeners();
  }

  try {
    if (DATA_MODE === 'mock') {
      return await mockCall(action, forwardedPayload, token);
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
  } finally {
    if (!silent) {
      inflightRequests.delete(reqId);
      notifyLoadingListeners();
    }
  }
}
