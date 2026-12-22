import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { callApi, setSelectedPeriodId as setApiSelectedPeriodId } from '../services/apiClient';

export const THEME_PRESETS = [
  {
    id: 'royal-blue',
    name: 'Royal Blue (Default)',
    primary: '#1d4ed8',
    primaryHover: '#1e40af',
    sidebar: '#1e3a8a',
    headerFrom: '#1e3a8a',
    headerTo: '#2563eb',
    accent: '#0f766e',
    surface: '#f1f5f9',
  },
  {
    id: 'uin-emerald',
    name: 'Emerald UIN Jakarta',
    primary: '#047857',
    primaryHover: '#065f46',
    sidebar: '#064e3b',
    headerFrom: '#064e3b',
    headerTo: '#059669',
    accent: '#0e7490',
    surface: '#f0fdf4',
  },
  {
    id: 'teal-nusantara',
    name: 'Teal Nusantara',
    primary: '#0f766e',
    primaryHover: '#115e59',
    sidebar: '#134e4a',
    headerFrom: '#134e4a',
    headerTo: '#0d9488',
    accent: '#0369a1',
    surface: '#f0fdfa',
  },
  {
    id: 'indigo-scholar',
    name: 'Indigo Akademik',
    primary: '#4338ca',
    primaryHover: '#3730a3',
    sidebar: '#312e81',
    headerFrom: '#312e81',
    headerTo: '#4f46e5',
    accent: '#0f766e',
    surface: '#eef2ff',
  },
  {
    id: 'slate-executive',
    name: 'Slate Eksekutif',
    primary: '#334155',
    primaryHover: '#1e293b',
    sidebar: '#0f172a',
    headerFrom: '#0f172a',
    headerTo: '#334155',
    accent: '#0284c7',
    surface: '#f8fafc',
  },
  {
    id: 'maroon-gold',
    name: 'Maroon & Gold',
    primary: '#881337',
    primaryHover: '#6b0f2b',
    sidebar: '#4c0519',
    headerFrom: '#4c0519',
    headerTo: '#9f1239',
    accent: '#b45309',
    surface: '#fff1f2',
  },
];

const ConfigContext = createContext(null);

export function applyThemeCssVars(settings = {}) {
  if (typeof document === 'undefined') return;
  const preset = THEME_PRESETS.find((t) => t.id === settings.themePreset) || THEME_PRESETS[0];
  const root = document.documentElement.style;
  root.setProperty('--ppg-primary', settings.themePrimary || preset.primary);
  root.setProperty('--ppg-primary-hover', settings.themePrimaryHover || preset.primaryHover);
  root.setProperty('--ppg-sidebar', settings.themeSidebar || preset.sidebar);
  root.setProperty('--ppg-header-from', settings.themeHeaderFrom || preset.headerFrom);
  root.setProperty('--ppg-header-to', settings.themeHeaderTo || preset.headerTo);
  root.setProperty('--ppg-accent', settings.themeAccent || preset.accent);
  root.setProperty('--ppg-surface', settings.themeSurface || preset.surface);
}

export function ConfigProvider({ children }) {
  const [bootstrap, setBootstrap] = useState({
    loading: true,
    dashboardStatus: 'buka',
    pesanTutup: '',
    settings: {
      namaBatch: 'PPG Daljab Batch 1 Tahun 2026',
      portalLogoUrl: '',
      templatePakta: '',
      contohFoto: '',
      pesanSambutan: '',
      globalClosedTitle: 'Portal PPG Sedang Ditutup Sementara',
      globalClosedMessage: 'Layanan peserta sedang dipersiapkan oleh Tim LPTK. Silakan pantau hitung mundur di bawah ini.',
      globalCountdownTarget: '',
      globalCountdownLabel: 'Portal Dibuka Kembali Dalam',
      rplRequireLaporDiri: 'Ya',
      rplLockTitle: 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu',
      rplLockMessage: 'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.',
      closedBgType: 'gradient',
      closedBgGradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 52%, #0f766e 100%)',
      closedBgColor: '#0f172a',
      closedBgImage: '',
      closedBgOverlay: 0.65,
      themePreset: 'royal-blue',
      themePrimary: '#1d4ed8',
      themePrimaryHover: '#1e40af',
      themeSidebar: '#1e3a8a',
      themeHeaderFrom: '#1e3a8a',
      themeHeaderTo: '#2563eb',
      themeAccent: '#0f766e',
      themeSurface: '#f1f5f9',
    },
    moduls: [],
  });

  useEffect(() => {
    applyThemeCssVars(bootstrap.settings);
    if (typeof document !== 'undefined') {
      const logo = String(bootstrap.settings?.portalLogoUrl || '').trim();
      let link = document.getElementById('ppg-dynamic-favicon');
      if (logo) {
        if (!link) {
          link = document.createElement('link');
          link.id = 'ppg-dynamic-favicon';
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = logo;
      } else if (link) {
        link.remove();
      }
    }
  }, [bootstrap.settings]);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await callApi('public.bootstrap');
      if (res?.ok && res.data) {
        setBootstrap((prev) => ({
          loading: false,
          ...res.data,
          settings: { ...prev.settings, ...(res.data.settings || {}) },
        }));
      } else {
        setBootstrap((prev) => ({ ...prev, loading: false }));
      }
    } catch {
      setBootstrap((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  const updateModulsLocal = useCallback((moduls) => {
    setBootstrap((prev) => ({ ...prev, moduls }));
  }, []);

  const updateSettingsLocal = useCallback((settings) => {
    setBootstrap((prev) => {
      const nextSettings = { ...prev.settings, ...settings };
      applyThemeCssVars(nextSettings);
      return { ...prev, settings: nextSettings };
    });
  }, []);

  const [periodState, setPeriodState] = useState({
    activePeriod: null,
    periods: [],
  });
  const [selectedPeriodId, setSelectedPeriodIdState] = useState('');

  const applyPeriodState = useCallback((data) => {
    if (!data) return;
    setPeriodState({
      activePeriod: data.activePeriod || null,
      periods: Array.isArray(data.periods) ? data.periods : [],
    });
  }, []);

  const refreshPeriods = useCallback(async () => {
    try {
      const res = await callApi('admin.listPeriods');
      if (res?.ok && res.data) {
        applyPeriodState(res.data);
      }
    } catch {
      // Abaikan jika bukan Admin / belum login
    }
  }, [applyPeriodState]);

  const selectPeriod = useCallback(
    (periodId) => {
      const activeId = periodState.activePeriod?.periodId || '';
      const clean = !periodId || periodId === activeId ? '' : String(periodId).trim();
      setApiSelectedPeriodId(clean);
      setSelectedPeriodIdState(clean);
    },
    [periodState.activePeriod?.periodId]
  );

  const selectedPeriodMeta =
    (selectedPeriodId && (periodState.periods || []).find((p) => p.periodId === selectedPeriodId)) ||
    periodState.activePeriod;
  const isViewingArchivedPeriod = Boolean(
    selectedPeriodId && periodState.activePeriod && selectedPeriodId !== periodState.activePeriod.periodId
  );

  const getModul = useCallback(
    (moduleKey) => (bootstrap.moduls || []).find((m) => m.moduleKey === moduleKey),
    [bootstrap.moduls]
  );

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  return (
    <ConfigContext.Provider
      value={{
        bootstrap,
        getModul,
        refreshBootstrap,
        updateModulsLocal,
        updateSettingsLocal,
        periodState,
        selectedPeriodId,
        selectedPeriodMeta,
        isViewingArchivedPeriod,
        refreshPeriods,
        applyPeriodState,
        selectPeriod,
      }}
    >
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  return useContext(ConfigContext);
}
