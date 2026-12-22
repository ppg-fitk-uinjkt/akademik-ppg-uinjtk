import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConfigProvider, useConfig } from './context/ConfigContext';
import { ToastProvider } from './context/ToastContext';
import AppShell from './components/layout/AppShell';
import LoginPage from './pages/auth/LoginPage';
import ProfilePage from './pages/dashboard/ProfilePage';
import EmbeddedModuleView from './pages/dashboard/EmbeddedModuleView';
import LaporDiriPage from './pages/modules/lapor-diri/LaporDiriPage';
import RplPage from './pages/modules/rpl/RplPage';
import PraUkinPage from './pages/modules/pra-ukin/PraUkinPage';
import HasilVerifikasiPage from './pages/modules/verifikasi/HasilVerifikasiPage';
import PembagianKelasPage from './pages/modules/kelas/PembagianKelasPage';
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import PesertaManagementPage from './pages/admin/PesertaManagementPage';
import MonitoringProgresLaporDiriPage from './pages/admin/MonitoringProgresLaporDiriPage';
import AnalisisMahasiswaPage from './pages/admin/AnalisisMahasiswaPage';
import AdminLaporDiriPage from './pages/admin/AdminLaporDiriPage';
import AdminRplPage from './pages/admin/AdminRplPage';
import AdminPraUkinPage from './pages/admin/AdminPraUkinPage';
import VerifikasiLaporDiriAdminPage from './pages/admin/VerifikasiLaporDiriAdminPage';
import PembagianKelasAdminPage from './pages/admin/PembagianKelasAdminPage';
import ModuleConfigPage from './pages/admin/ModuleConfigPage';
import StaffManagementPage from './pages/admin/StaffManagementPage';
import SystemSettingsPage from './pages/admin/SystemSettingsPage';
import BackupRestorePage from './pages/admin/BackupRestorePage';
import AuditLogPage from './pages/admin/AuditLogPage';
import WaliKelasDashboardPage from './pages/wali-kelas/WaliKelasDashboardPage';
import PembagianKelasDosenPage from './pages/wali-kelas/PembagianKelasDosenPage';
import PenilaianRplPage from './pages/penilai/PenilaianRplPage';

function PortalRouter() {
  const { initializing, isAuthenticated, role, user, isBypassMode } = useAuth();
  const { selectedPeriodId } = useConfig();
  const [route, setRoute] = useState('/dashboard');

  useEffect(() => {
    if (!isAuthenticated) return;
    if (isBypassMode || role === 'user') {
      setRoute('/dashboard');
    } else if (role === 'admin') {
      setRoute('/admin');
    } else if (role === 'wali_kelas') {
      setRoute('/wali-kelas');
    } else if (role === 'verifikator') {
      const perms = Array.isArray(user?.permissions) ? user.permissions : [];
      if (perms.includes('penilaian_rpl')) setRoute('/verifikator/rpl');
      else if (perms.includes('verifikasi_lapor_diri')) setRoute('/verifikator');
      else if (perms.includes('verifikasi_pra_ukin')) setRoute('/verifikator/pra-ukin');
      else setRoute('/verifikator/monitoring');
    }
  }, [isAuthenticated, role, user, isBypassMode]);

  if (initializing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white text-slate-600">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-3" />
        <p className="text-sm font-bold">Memeriksa Status Sistem &amp; Sesi SSO...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const goHome = () => setRoute('/dashboard');

  const renderContent = () => {
    // Participant routes (User or Admin/Wali Kelas in Bypass Preview mode)
    if (role === 'user' || isBypassMode) {
      if (route === '/lapor-diri') return <LaporDiriPage onBack={goHome} />;
      if (route === '/rpl') return <RplPage onBack={goHome} onNavigate={setRoute} />;
      if (route === '/pra-ukin') return <PraUkinPage onBack={goHome} />;
      if (route === '/verifikasi-lapor-diri') return <HasilVerifikasiPage onNavigate={setRoute} />;
      if (route === '/pembagian-kelas') return <PembagianKelasPage onNavigate={setRoute} />;
      if (route.startsWith('/embed/')) {
        return <EmbeddedModuleView moduleKey={route.replace('/embed/', '')} onBack={goHome} />;
      }
      return <ProfilePage />;
    }

    // Admin & Wali Kelas routes
    if (role === 'admin') {
      if (route === '/admin/peserta') return <PesertaManagementPage onNavigate={setRoute} />;
      if (route === '/admin/progres-lapor-diri') return <MonitoringProgresLaporDiriPage />;
      if (route === '/admin/analisis-mahasiswa') return <AnalisisMahasiswaPage />;
      if (route === '/admin/lapor-diri/monitoring' || route === '/admin/lapor-diri') {
        return <AdminLaporDiriPage viewMode="monitoring" onNavigate={setRoute} />;
      }
      if (route === '/admin/lapor-diri/sementara') {
        return <AdminLaporDiriPage viewMode="sementara" onNavigate={setRoute} />;
      }
      if (route === '/admin/lapor-diri/pengaturan') {
        return <AdminLaporDiriPage viewMode="pengaturan" onNavigate={setRoute} />;
      }
      if (route === '/admin/rpl/monitoring' || route === '/admin/rpl') {
        return <AdminRplPage viewMode="monitoring" />;
      }
      if (route === '/admin/rpl/plotting') {
        return <AdminRplPage viewMode="plotting" />;
      }
      if (route === '/admin/rpl/rubrik') {
        return <AdminRplPage viewMode="rubrik" />;
      }
      if (route === '/admin/rpl/pengaturan') {
        return <AdminRplPage viewMode="pengaturan" />;
      }
      if (route === '/admin/rpl/live' || route === '/admin/penilaian-rpl') {
        return <PenilaianRplPage />;
      }
      if (route === '/admin/pra-ukin/monitoring' || route === '/admin/pra-ukin') {
        return <AdminPraUkinPage viewMode="monitoring" />;
      }
      if (route === '/admin/pra-ukin/plotting') {
        return <AdminPraUkinPage viewMode="plotting" />;
      }
      if (route === '/admin/pra-ukin/live') {
        return <AdminPraUkinPage viewMode="live" />;
      }
      if (route === '/admin/verifikasi-lapor-diri') return <VerifikasiLaporDiriAdminPage />;
      if (route === '/admin/pembagian-kelas/monitoring' || route === '/admin/pembagian-kelas') {
        return <PembagianKelasAdminPage viewMode="monitoring" />;
      }
      if (route === '/admin/pembagian-kelas/plotting') {
        return <PembagianKelasAdminPage viewMode="plotting" />;
      }
      if (route === '/admin/pembagian-kelas/live') {
        return <PembagianKelasAdminPage viewMode="live" />;
      }
      if (route === '/admin/moduls') return <ModuleConfigPage />;
      if (route === '/admin/staff') return <StaffManagementPage />;
      if (route === '/admin/settings') return <SystemSettingsPage />;
      if (route === '/admin/backup') return <BackupRestorePage />;
      if (route === '/admin/logs') return <AuditLogPage />;
      return <AdminOverviewPage onNavigate={setRoute} />;
    }

    if (role === 'wali_kelas') {
      const perms = Array.isArray(user?.permissions) ? user.permissions : [];
      if (route === '/wali-kelas/penilaian-rpl' && perms.includes('penilaian_rpl')) {
        return <PenilaianRplPage />;
      }
      if (route === '/wali-kelas/pra-ukin') return <AdminPraUkinPage />;
      if (route === '/wali-kelas/linieritas' && perms.includes('verifikasi_lapor_diri')) {
        return <VerifikasiLaporDiriAdminPage />;
      }
      if (route === '/wali-kelas/grup') return <PembagianKelasDosenPage />;
      if (route === '/admin/logs') return <AuditLogPage />;
      return <WaliKelasDashboardPage onNavigate={setRoute} />;
    }

    if (role === 'verifikator') {
      const perms = Array.isArray(user?.permissions) ? user.permissions : [];
      if (route === '/verifikator/rpl' && perms.includes('penilaian_rpl')) {
        return <PenilaianRplPage />;
      }
      if (route === '/verifikator/pra-ukin' && perms.includes('verifikasi_pra_ukin')) {
        return <AdminPraUkinPage />;
      }
      if (route === '/verifikator/monitoring' && perms.includes('lihat_monitoring')) {
        return <WaliKelasDashboardPage onNavigate={setRoute} />;
      }
      if (route === '/admin/logs') return <AuditLogPage />;
      if (perms.includes('penilaian_rpl')) return <PenilaianRplPage />;
      if (perms.includes('verifikasi_lapor_diri')) return <VerifikasiLaporDiriAdminPage />;
      if (perms.includes('verifikasi_pra_ukin')) return <AdminPraUkinPage />;
      return <WaliKelasDashboardPage onNavigate={setRoute} />;
    }

    return <ProfilePage />;
  };

  return (
    <AppShell activeRoute={route} onNavigate={(nextRoute) => setRoute(nextRoute)}>
      <React.Fragment key={role === 'admin' ? (selectedPeriodId || 'ACTIVE') : 'USER'}>
        {renderContent()}
      </React.Fragment>
    </AppShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ConfigProvider>
        <AuthProvider>
          <PortalRouter />
        </AuthProvider>
      </ConfigProvider>
    </ToastProvider>
  );
}
