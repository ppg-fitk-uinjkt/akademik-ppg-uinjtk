import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Code2, Eye, EyeOff, Lock, LogIn, ShieldCheck, UserCheck, Sparkles, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { DATA_MODE } from '../../services/apiClient';
import { resetMockDatabase } from '../../services/mockDatabase';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import ClosedServiceView from '../../components/shared/ClosedServiceView';

const DEMO_ACCOUNTS = [
  { label: 'Login Admin Bawaan (Preview Lokal)', type: 'staff', user: 'admin', pass: 'admin123' },
];

export default function LoginPage() {
  const { loginPeserta, loginStaff, devPreviewMode, enableDevPreview, disableDevPreview } = useAuth();
  const { bootstrap, refreshBootstrap } = useConfig();
  const { showToast } = useToast();

  const isAdminRoute =
    typeof window !== 'undefined' &&
    (/\/admin\/?$/i.test(window.location.pathname) ||
      new URLSearchParams(window.location.search).get('admin') === '1');
  const [tab, setTab] = useState(isAdminRoute ? 'staff' : 'peserta'); // 'peserta' | 'staff'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isPortalClosed = bootstrap.dashboardStatus === 'tutup';
  const adminOnlyClosedMode = isPortalClosed && isAdminRoute && !devPreviewMode;
  const isGloballyClosed = isPortalClosed && !isAdminRoute && !devPreviewMode;
  const effectiveTab = adminOnlyClosedMode ? 'staff' : tab;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('Data login tidak boleh kosong!');
      return;
    }

    setLoading(true);
    try {
      const res = effectiveTab === 'peserta' ? await loginPeserta(username, password) : await loginStaff(username, password);
      if (!res?.ok) {
        setError(res?.message || 'Gagal login.');
      } else {
        showToast('success', `Selamat datang, ${res.data.user.nama}`);
      }
    } catch (err) {
      setError(err?.message || 'Terjadi kesalahan koneksi.');
    } finally {
      setLoading(false);
    }
  };

  const applyDemo = (item) => {
    setTab(item.type);
    setUsername(item.user);
    setPassword(item.pass);
    setError('');
  };

  if (isGloballyClosed) {
    const dashMod = (bootstrap.moduls || []).find((m) => m.moduleKey === 'dashboard');
    return (
      <ClosedServiceView
        fullScreen={true}
        title={bootstrap.settings?.globalClosedTitle || 'Akses Portal Ditutup Sementara'}
        message={dashMod?.pesanTutup || bootstrap.settings?.globalClosedMessage || bootstrap.pesanTutup}
        countdownTarget={dashMod?.countdownTarget || bootstrap.settings?.globalCountdownTarget}
        countdownLabel={bootstrap.settings?.globalCountdownLabel || 'Portal Dibuka Kembali Dalam'}
      />
    );
  }

  const bgImg = String(bootstrap.settings?.portalBgUrl || bootstrap.settings?.closedBgImage || '').trim();
  const loginBgStyle = bgImg
    ? {
        backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.55), rgba(15, 23, 42, 0.65)), url("${bgImg}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
      }
    : undefined;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 ppg-hero" style={loginBgStyle}>
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md space-y-4"
      >
        <Card className="shadow-2xl border-0" bodyClassName="p-6 sm:p-8">
          <div className="text-center mb-6">
            {bootstrap.settings?.portalLogoUrl ? (
              <img
                src={bootstrap.settings.portalLogoUrl}
                alt="Logo Portal PPG"
                className="w-16 h-16 rounded-2xl object-contain bg-white border border-slate-200 p-1.5 mx-auto mb-3 shadow-md"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl ppg-header-grad text-white font-extrabold text-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                PPG
              </div>
            )}
            <h1 className="text-xl font-extrabold text-slate-900">Portal PPG Terintegrasi</h1>
            <p className="text-xs font-medium text-slate-500 mt-1">
              LPTK UIN Syarif Hidayatullah Jakarta • {bootstrap.settings?.namaBatch}
            </p>
          </div>

          {/* Role Tab Switcher (disembunyikan saat dashboard non-aktif di /admin) */}
          {adminOnlyClosedMode ? (
            <div className="mb-5 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-center justify-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-amber-700" />
              <span>Mode Khusus Admin (Dashboard Sedang Non-Aktif)</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setTab('peserta');
                  setError('');
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  tab === 'peserta' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                Peserta PPG (SSO)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('staff');
                  setError('');
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  tab === 'staff' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Staf / Walas / Verifikator
              </button>
            </div>
          )}

          {devPreviewMode && (
            <div className="mb-4 p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-[11px] font-bold text-amber-900 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-amber-700 shrink-0" />
                Mode Dev Aktif {isPortalClosed ? '(Portal Peserta Aslinya TUTUP)' : ''}
              </span>
              <button
                type="button"
                onClick={disableDevPreview}
                className="underline text-amber-800 hover:text-amber-950 shrink-0"
              >
                Keluar Dev
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {effectiveTab === 'peserta' ? 'Username (Nomor Akun Simpeg / Emis / Siaga)' : 'Username Admin'}
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={effectiveTab === 'peserta' ? 'Masukkan Nomor Akun peserta' : 'Masukkan username admin'}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {effectiveTab === 'peserta' ? 'Password (NIK)' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={effectiveTab === 'peserta' ? 'Masukkan NIK' : 'Masukkan password'}
                    className="w-full rounded-xl border border-slate-300 pl-3.5 pr-10 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label="Lihat password"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 text-center">
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" loading={loading} icon={LogIn} className="w-full">
                LOGIN KE PORTAL
              </Button>
            </form>
        </Card>

        {DATA_MODE === 'mock' && (
          <Card className="bg-white/95 border-0 shadow-xl" bodyClassName="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700">
                <Sparkles className="w-4 h-4" />
                <span>Quick Fill — Preview Lokal</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetMockDatabase();
                  refreshBootstrap();
                  showToast('info', 'Data simulasi lokal direset ke awal.');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="w-3 h-3" /> Reset Demo
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.user}
                  type="button"
                  onClick={() => applyDemo(acc)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-[11px] font-semibold text-slate-700 transition border border-slate-200"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </Card>
        )}
      </motion.div>
    </div>
  );
}
