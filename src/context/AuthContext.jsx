import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { callApi, getStoredToken, setStoredToken } from '../services/apiClient';
import { useToast } from './ToastContext';

export const AuthContext = createContext(null);

const DEV_STORAGE_KEY = 'ppg_dev_preview_mode';

function detectInitialDevMode() {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('dev') === '1' || params.get('devPreview') === '1') {
      localStorage.setItem(DEV_STORAGE_KEY, '1');
      return true;
    }
    return localStorage.getItem(DEV_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function AuthProvider({ children }) {
  const { showToast } = useToast();
  const [devPreviewMode, setDevPreviewMode] = useState(detectInitialDevMode);
  const [authState, setAuthState] = useState({
    initializing: true,
    isAuthenticated: false,
    role: null, // 'user' | 'wali_kelas' | 'verifikator' | 'admin'
    user: null,
    bypassPeserta: null, // Objek peserta saat Admin / Wali Kelas masuk mode Bypass Preview
  });

  const enableDevPreview = () => {
    localStorage.setItem(DEV_STORAGE_KEY, '1');
    setDevPreviewMode(true);
  };

  const disableDevPreview = () => {
    localStorage.removeItem(DEV_STORAGE_KEY);
    setDevPreviewMode(false);
  };

  const restoreSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setAuthState((prev) => ({ ...prev, initializing: false }));
      return;
    }
    try {
      const res = await callApi('auth.me');
      if (res?.ok && res.data) {
        setAuthState({
          initializing: false,
          isAuthenticated: true,
          role: res.data.role,
          user: res.data.user,
          bypassPeserta: null,
        });
      } else {
        setStoredToken('');
        setAuthState({ initializing: false, isAuthenticated: false, role: null, user: null, bypassPeserta: null });
        if (res?.code === 'SESSION_INVALIDATED') {
          showToast('warning', res.message || 'Terdapat perubahan terbaru dari Admin. Silakan masuk kembali.');
        }
      }
    } catch {
      setStoredToken('');
      setAuthState({ initializing: false, isAuthenticated: false, role: null, user: null, bypassPeserta: null });
    }
  }, [showToast]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const loginPeserta = async (username, password) => {
    const res = await callApi('auth.loginPeserta', { username, password });
    if (res?.ok && res.data) {
      setStoredToken(res.data.token);
      setAuthState({
        initializing: false,
        isAuthenticated: true,
        role: 'user',
        user: res.data.user,
        bypassPeserta: null,
      });
    }
    return res;
  };

  const loginStaff = async (username, password) => {
    const res = await callApi('auth.loginStaff', { username, password });
    if (res?.ok && res.data) {
      setStoredToken(res.data.token);
      setAuthState({
        initializing: false,
        isAuthenticated: true,
        role: res.data.role,
        user: res.data.user,
        bypassPeserta: null,
      });
    }
    return res;
  };

  const enterBypassPreview = async (noAkun) => {
    const res = await callApi('auth.bypassInspect', { noAkun });
    if (res?.ok && res.data?.peserta) {
      setAuthState((prev) => ({
        ...prev,
        bypassPeserta: res.data.peserta,
      }));
    }
    return res;
  };

  const exitBypassPreview = () => {
    setAuthState((prev) => ({ ...prev, bypassPeserta: null }));
  };

  const logout = () => {
    setStoredToken('');
    setAuthState({
      initializing: false,
      isAuthenticated: false,
      role: null,
      user: null,
      bypassPeserta: null,
    });
  };

  // Peserta efektif: peserta login langsung ATAU peserta yang sedang di-bypass Admin/Wali Kelas
  const activePeserta = authState.bypassPeserta || (authState.role === 'user' ? authState.user : null);
  const isBypassMode = Boolean(authState.bypassPeserta);
  const isPesertaNonAktif = activePeserta?.statusAktif === 'Non-Aktif';

  const value = {
    ...authState,
    activePeserta,
    isBypassMode,
    isPesertaNonAktif,
    devPreviewMode,
    enableDevPreview,
    disableDevPreview,
    loginPeserta,
    loginStaff,
    enterBypassPreview,
    exitBypassPreview,
    refreshSession: restoreSession,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
