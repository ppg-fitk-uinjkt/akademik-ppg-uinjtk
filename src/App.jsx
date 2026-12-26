import React, { useEffect, useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConfigProvider, useConfig } from './context/ConfigContext';
import { ToastProvider } from './context/ToastContext';
import AppShell from './components/layout/AppShell';
import LoginPage from './pages/auth/LoginPage';
import PublicVerifySklPage from './pages/public/PublicVerifySklPage';
import ErrorBoundary from './components/shared/ErrorBoundary';
import ProfilePage from './pages/dashboard/ProfilePage';
import EmbeddedModuleView from './pages/dashboard/EmbeddedModuleView';
import LaporDiriPage from './pages/modules/lapor-diri/LaporDiriPage';
import RplPage from './pages/modules/rpl/RplPage';
import PraUkinPage from './pages/modules/pra-ukin/PraUkinPage';
import HasilVerifikasiPage from './pages/modules/verifikasi/HasilVerifikasiPage';
import PembagianKelasPage from './pages/modules/kelas/PembagianKelasPage';
import KelasInduksiPage from './pages/modules/kelas-induksi/KelasInduksiPage';
import VerifikasiIdentitasPage from './pages/modules/verifikasi-identitas/VerifikasiIdentitasPage';
import GenerateSklPage from './pages/modules/skl/GenerateSklPage';
import SertifikatPendidikPage from './pages/modules/serdik/SertifikatPendidikPage';
import DistribusiSerdikPage from './pages/modules/distribusi/DistribusiSerdikPage';
import AdminLiveParticipantFrame from './components/shared/AdminLiveParticipantFrame';
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import PesertaManagementPage from './pages/admin/PesertaManagementPage';
import MonitoringProgresLaporDiriPage from './pages/admin/MonitoringProgresLaporDiriPage';
import AnalisisMahasiswaPage from './pages/admin/AnalisisMahasiswaPage';
import AdminLaporDiriPage from './pages/admin/AdminLaporDiriPage';
import AdminRplPage from './pages/admin/AdminRplPage';
import AdminPraUkinPage from './pages/admin/AdminPraUkinPage';
import VerifikasiLaporDiriAdminPage from './pages/admin/VerifikasiLaporDiriAdminPage';
import PembagianKelasAdminPage from './pages/admin/PembagianKelasAdminPage';
import KelasInduksiAdminPage from './pages/admin/KelasInduksiAdminPage';
import AdminVerifikasiIdentitasPage from './pages/admin/AdminVerifikasiIdentitasPage';
import AdminSklPage from './pages/admin/AdminSklPage';
import AdminSerdikPage from './pages/admin/AdminSerdikPage';
import AdminDistribusiSerdikPage from './pages/admin/AdminDistribusiSerdikPage';
import ModuleConfigPage from './pages/admin/ModuleConfigPage';
import StaffManagementPage from './pages/admin/StaffManagementPage';
import SystemSettingsPage from './pages/admin/SystemSettingsPage';
import BackupRestorePage from './pages/admin/BackupRestorePage';
import AuditLogPage from './pages/admin/AuditLogPage';
import WebOfServicesPage from './pages/admin/WebOfServicesPage';
import ClosedServiceView from './components/shared/ClosedServiceView';
import StatusBanner from './components/ui/StatusBanner';
import WaliKelasDashboardPage from './pages/wali-kelas/WaliKelasDashboardPage';
import PembagianKelasDosenPage from './pages/wali-kelas/PembagianKelasDosenPage';
import PenilaianRplPage from './pages/penilai/PenilaianRplPage';
import StaffPesertaDataPage from './pages/staff/StaffPesertaDataPage';
import StaffKelasInduksiPage from './pages/staff/StaffKelasInduksiPage';

function PortalRouter() {
  const { initializing, isAuthenticated, role, user, isBypassMode } = useAuth();
  const { selectedPeriodId, getModul } = useConfig();
  const [route, setRoute] = useState('/dashboard');
  const [isRouting, startRouting] = useTransition();

  // Halaman verifikasi publik Barcode/QR Code SKL (tanpa login!)
  const publicVerifyParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const publicVerifyCode = publicVerifyParams ? (publicVerifyParams.get('verify') || publicVerifyParams.get('verifySkl') || '') : '';
  const publicVerifyAkun = publicVerifyParams ? (publicVerifyParams.get('akun') || '') : '';

  const navigateRoute = (nextRoute) => {
    startRouting(() => {
      setRoute(nextRoute);
    });
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, [route]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (isBypassMode || role === 'user') {
      setRoute('/dashboard');
    } else if (role === 'admin') {
      setRoute('/admin');
    } else if (role === 'wali_kelas') {
      const perms = Array.isArray(user?.permissions) ? user.permissions : [];
      if (perms.includes('lihat_monitoring')) setRoute('/wali-kelas');
      else if (perms.includes('kelola_grup_walas')) setRoute('/wali-kelas/grup');
      else if (perms.includes('verifikasi_pra_ukin')) setRoute('/wali-kelas/pra-ukin');
      else if (perms.includes('penilaian_rpl')) setRoute('/wali-kelas/penilaian-rpl');
      else if (perms.includes('verifikasi_lapor_diri')) setRoute('/wali-kelas/linieritas');
      else if (perms.includes('isi_distribusi_serdik')) setRoute('/admin/distribusi-serdik/isi');
      else setRoute('/wali-kelas/grup');
    } else if (role === 'verifikator') {
      const perms = Array.isArray(user?.permissions) ? user.permissions : [];
      if (perms.includes('penilaian_rpl')) setRoute('/verifikator/rpl');
      else if (perms.includes('verifikasi_lapor_diri')) setRoute('/verifikator');
      else if (perms.includes('verifikasi_pra_ukin')) setRoute('/verifikator/pra-ukin');
      else if (perms.includes('kelola_grup_walas')) setRoute('/wali-kelas/grup');
      else if (perms.includes('isi_distribusi_serdik')) setRoute('/petugas/distribusi/isi');
      else setRoute('/verifikator/monitoring');
    } else if (role === 'petugas') {
      const perms = Array.isArray(user?.permissions) ? user.permissions : [];
      if (perms.includes('isi_distribusi_serdik')) setRoute('/petugas/distribusi/isi');
      else if (perms.includes('kelola_grup_walas')) setRoute('/wali-kelas/grup');
      else if (perms.includes('lihat_monitoring')) setRoute('/verifikator/monitoring');
      else setRoute('/petugas/distribusi/isi');
    }
  }, [isAuthenticated, role, user, isBypassMode]);

  if (publicVerifyCode) {
    return <PublicVerifySklPage code={publicVerifyCode} noAkun={publicVerifyAkun} />;
  }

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
      if (route === '/kelas-induksi') return <KelasInduksiPage onBack={goHome} />;
      if (route === '/verifikasi-identitas') return <VerifikasiIdentitasPage onBack={goHome} />;
      if (route === '/generate-skl') return <GenerateSklPage onBack={goHome} />;
      if (route === '/sertifikat-pendidik') return <SertifikatPendidikPage onBack={goHome} />;
      if (route === '/distribusi-serdik') return <DistribusiSerdikPage onBack={goHome} />;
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
      if (route === '/admin/lapor-diri/live') {
        return (
          <AdminLiveParticipantFrame title="Live Form Lapor Diri Peserta">
            <LaporDiriPage onBack={() => setRoute('/admin/lapor-diri/monitoring')} />
          </AdminLiveParticipantFrame>
        );
      }
      if (route === '/admin/rpl/monitoring' || route === '/admin/rpl') {
        return <AdminRplPage viewMode="monitoring" onNavigate={setRoute} />;
      }
      if (route === '/admin/rpl/plotting') {
        return <AdminRplPage viewMode="plotting" onNavigate={setRoute} />;
      }
      if (route === '/admin/rpl/rubrik') {
        return <AdminRplPage viewMode="rubrik" onNavigate={setRoute} />;
      }
      if (route === '/admin/rpl/rubrik-pusat') {
        return <AdminRplPage viewMode="rubrik-pusat" onNavigate={setRoute} />;
      }
      if (route === '/admin/rpl/input-massal') {
        return <AdminRplPage viewMode="input-massal" onNavigate={setRoute} />;
      }
      if (route === '/admin/rpl/input-massal-pusat') {
        return <AdminRplPage viewMode="input-massal-pusat" onNavigate={setRoute} />;
      }
      if (route === '/admin/rpl/pengaturan') {
        return <AdminRplPage viewMode="pengaturan" onNavigate={setRoute} />;
      }
      if (route === '/admin/rpl/live' || route === '/admin/penilaian-rpl') {
        return <PenilaianRplPage />;
      }
      if (route === '/admin/rpl/live-form') {
        return (
          <AdminLiveParticipantFrame title="Live Form RPL Peserta">
            <RplPage onBack={() => setRoute('/admin/rpl/monitoring')} onNavigate={setRoute} />
          </AdminLiveParticipantFrame>
        );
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
      if (route === '/admin/pra-ukin/pengaturan') {
        return <AdminPraUkinPage viewMode="pengaturan" />;
      }
      if (route === '/admin/pra-ukin/live-form') {
        return (
          <AdminLiveParticipantFrame title="Live Form Pra UKIN Peserta">
            <PraUkinPage onBack={() => setRoute('/admin/pra-ukin/monitoring')} />
          </AdminLiveParticipantFrame>
        );
      }
      if (route === '/admin/verifikasi-lapor-diri' || route === '/admin/verifikasi-lapor-diri/data') {
        return <VerifikasiLaporDiriAdminPage viewMode="verifikasi" />;
      }
      if (route === '/admin/verifikasi-lapor-diri/pengaturan') {
        return <VerifikasiLaporDiriAdminPage viewMode="pengaturan" />;
      }
      if (route === '/admin/verifikasi-lapor-diri/live') {
        return (
          <AdminLiveParticipantFrame title="Live Verifikasi Linieritas Peserta">
            <HasilVerifikasiPage onNavigate={setRoute} />
          </AdminLiveParticipantFrame>
        );
      }
      if (route === '/admin/pembagian-kelas/monitoring' || route === '/admin/pembagian-kelas') {
        return <PembagianKelasAdminPage viewMode="monitoring" />;
      }
      if (route === '/admin/pembagian-kelas/plotting') {
        return <PembagianKelasAdminPage viewMode="plotting" />;
      }
      if (route === '/admin/pembagian-kelas/konfirmasi') {
        return <PembagianKelasAdminPage viewMode="konfirmasi" />;
      }
      if (route === '/admin/pembagian-kelas/live') {
        return <PembagianKelasAdminPage viewMode="live" />;
      }
      if (route === '/admin/pembagian-kelas/live-peserta') {
        return (
          <AdminLiveParticipantFrame title="Live Pembagian Kelas Peserta">
            <PembagianKelasPage onNavigate={setRoute} />
          </AdminLiveParticipantFrame>
        );
      }
      if (route === '/admin/pembagian-kelas/pengaturan') {
        return <PembagianKelasAdminPage viewMode="pengaturan" />;
      }
      if (route === '/admin/kelas-induksi/monitoring' || route === '/admin/kelas-induksi') {
        return <KelasInduksiAdminPage forcedTab="monitoring" />;
      }
      if (route === '/admin/kelas-induksi/plotting') {
        return <KelasInduksiAdminPage forcedTab="plotting" />;
      }
      if (route === '/admin/kelas-induksi/live') {
        return <KelasInduksiAdminPage forcedTab="live" />;
      }
      if (route === '/admin/kelas-induksi/pengaturan') {
        return <KelasInduksiAdminPage forcedTab="pengaturan" />;
      }
      if (route === '/admin/verifikasi-identitas/monitoring' || route === '/admin/verifikasi-identitas') {
        return <AdminVerifikasiIdentitasPage forcedTab="monitoring" />;
      }
      if (route === '/admin/verifikasi-identitas/live') {
        return <AdminVerifikasiIdentitasPage forcedTab="live" />;
      }
      if (route === '/admin/verifikasi-identitas/pengaturan') {
        return <AdminVerifikasiIdentitasPage forcedTab="pengaturan" />;
      }
      if (route === '/admin/generate-skl/monitoring' || route === '/admin/generate-skl') {
        return <AdminSklPage forcedTab="monitoring" />;
      }
      if (route === '/admin/generate-skl/live') {
        return <AdminSklPage forcedTab="live" />;
      }
      if (route === '/admin/generate-skl/pengaturan') {
        return <AdminSklPage forcedTab="pengaturan" />;
      }
      if (route === '/admin/sertifikat-pendidik/data' || route === '/admin/sertifikat-pendidik') {
        return <AdminSerdikPage forcedTab="data" />;
      }
      if (route === '/admin/sertifikat-pendidik/live') {
        return <AdminSerdikPage forcedTab="live" />;
      }
      if (route === '/admin/sertifikat-pendidik/pengaturan') {
        return <AdminSerdikPage forcedTab="pengaturan" />;
      }
      if (route === '/admin/distribusi-serdik/konfirmasi' || route === '/admin/distribusi-serdik') {
        return <AdminDistribusiSerdikPage forcedTab="konfirmasi" />;
      }
      if (route === '/admin/distribusi-serdik/pengaturan') {
        return <AdminDistribusiSerdikPage forcedTab="pengaturan" />;
      }
      if (route === '/admin/distribusi-serdik/isi') {
        return <AdminDistribusiSerdikPage forcedTab="isi" />;
      }
      if (route === '/admin/distribusi-serdik/monitoring') {
        return <AdminDistribusiSerdikPage forcedTab="monitoring" />;
      }
      if (route === '/admin/moduls') return <ModuleConfigPage />;
      if (route === '/admin/staff') return <StaffManagementPage />;
      if (route === '/admin/settings') return <SystemSettingsPage />;
      if (route === '/admin/web-services') return <WebOfServicesPage />;
      if (route === '/admin/backup') return <BackupRestorePage />;
      if (route === '/admin/logs') return <AuditLogPage />;
      return <AdminOverviewPage onNavigate={setRoute} />;
    }

    if (role === 'wali_kelas') {
      const perms = Array.isArray(user?.permissions) ? user.permissions : [];
      const fallbackHome = perms.includes('lihat_monitoring')
        ? '/wali-kelas'
        : perms.includes('kelola_grup_walas')
        ? '/wali-kelas/grup'
        : perms.includes('verifikasi_pra_ukin')
        ? '/wali-kelas/pra-ukin'
        : '/wali-kelas/grup';
      const checkClosed = (key) => {
        const m = getModul(key);
        if (m?.statusLayanan === 'Tutup') {
          return (
            <ClosedServiceView
              title={`Mohon Maaf, ${m.namaMenu} Sedang Ditutup`}
              message={m.pesanTutup}
              countdownTarget={m.countdownTarget}
              onBack={() => setRoute(fallbackHome)}
            />
          );
        }
        return null;
      };
      if (route.startsWith('/embed/')) {
        return <EmbeddedModuleView moduleKey={route.replace('/embed/', '')} onBack={() => setRoute(fallbackHome)} />;
      }
      if (route === '/staf/data-umum' && perms.includes('lihat_data_umum')) {
        return checkClosed('staff-data-umum') || <StaffPesertaDataPage mode="umum" onNavigate={setRoute} />;
      }
      if (route === '/staf/data-kelas' && (perms.includes('lihat_data_kelas') || perms.includes('lihat_monitoring'))) {
        return checkClosed('staff-data-kelas') || <StaffPesertaDataPage mode="kelas" onNavigate={setRoute} />;
      }
      if (route === '/staf/kelas-induksi' && perms.includes('lihat_kelas_induksi')) {
        return checkClosed('staff-kelas-induksi') || <StaffKelasInduksiPage />;
      }
      if (route === '/wali-kelas/penilaian-rpl' && perms.includes('penilaian_rpl')) {
        return checkClosed('staff-penilai-rpl') || <PenilaianRplPage />;
      }
      if (route === '/wali-kelas/pra-ukin' && perms.includes('verifikasi_pra_ukin')) {
        return checkClosed('staff-verif-ukin') || <AdminPraUkinPage />;
      }
      if (route === '/wali-kelas/linieritas' && perms.includes('verifikasi_lapor_diri')) {
        return checkClosed('staff-verif-linieritas') || <VerifikasiLaporDiriAdminPage />;
      }
      if (route === '/admin/distribusi-serdik/isi' && perms.includes('isi_distribusi_serdik')) {
        return checkClosed('staff-distribusi-serdik') || <AdminDistribusiSerdikPage forcedTab="isi" />;
      }
      if (route === '/admin/distribusi-serdik/monitoring' && perms.includes('isi_distribusi_serdik')) {
        return <AdminDistribusiSerdikPage forcedTab="monitoring" />;
      }
      if (route === '/wali-kelas/grup' && perms.includes('kelola_grup_walas')) {
        return checkClosed('staff-walas-grup') || <PembagianKelasDosenPage />;
      }
      if (perms.includes('lihat_monitoring')) return <WaliKelasDashboardPage onNavigate={setRoute} />;
      if (perms.includes('kelola_grup_walas')) return checkClosed('staff-walas-grup') || <PembagianKelasDosenPage />;
      if (perms.includes('verifikasi_pra_ukin')) return checkClosed('staff-verif-ukin') || <AdminPraUkinPage />;
      if (perms.includes('penilaian_rpl')) return checkClosed('staff-penilai-rpl') || <PenilaianRplPage />;
      if (perms.includes('verifikasi_lapor_diri')) return checkClosed('staff-verif-linieritas') || <VerifikasiLaporDiriAdminPage />;
      if (perms.includes('isi_distribusi_serdik')) return checkClosed('staff-distribusi-serdik') || <AdminDistribusiSerdikPage forcedTab="isi" />;
      return (
        <div className="max-w-xl mx-auto py-12">
          <StatusBanner tone="warning" title="Belum Ada Menu Aktif untuk Akun Ini">
            Akun Anda belum memiliki hak akses menu yang dicentang oleh Admin. Silakan hubungi Admin PPG untuk mengaktifkan peran/fitur akun Anda.
          </StatusBanner>
        </div>
      );
    }

    if (role === 'verifikator' || role === 'petugas') {
      const perms = Array.isArray(user?.permissions) ? user.permissions : [];
      const fallbackStaff = role === 'petugas' ? '/petugas/distribusi/isi' : '/verifikator/monitoring';
      const checkClosed = (key) => {
        const m = getModul(key);
        if (m?.statusLayanan === 'Tutup') {
          return (
            <ClosedServiceView
              title={`Mohon Maaf, ${m.namaMenu} Sedang Ditutup`}
              message={m.pesanTutup}
              countdownTarget={m.countdownTarget}
              onBack={() => setRoute(fallbackStaff)}
            />
          );
        }
        return null;
      };
      if (route.startsWith('/embed/')) {
        return <EmbeddedModuleView moduleKey={route.replace('/embed/', '')} onBack={() => setRoute(fallbackStaff)} />;
      }
      if (route === '/staf/data-umum' && perms.includes('lihat_data_umum')) {
        return checkClosed('staff-data-umum') || <StaffPesertaDataPage mode="umum" onNavigate={setRoute} />;
      }
      if (route === '/staf/data-kelas' && (perms.includes('lihat_data_kelas') || perms.includes('lihat_monitoring'))) {
        return checkClosed('staff-data-kelas') || <StaffPesertaDataPage mode="kelas" onNavigate={setRoute} />;
      }
      if (route === '/staf/kelas-induksi' && perms.includes('lihat_kelas_induksi')) {
        return checkClosed('staff-kelas-induksi') || <StaffKelasInduksiPage />;
      }
      if (route === '/wali-kelas/grup' && perms.includes('kelola_grup_walas')) {
        return checkClosed('staff-walas-grup') || <PembagianKelasDosenPage />;
      }
      if (route === '/verifikator/rpl' && perms.includes('penilaian_rpl')) {
        return checkClosed('staff-penilai-rpl') || <PenilaianRplPage />;
      }
      if (route === '/verifikator/pra-ukin' && perms.includes('verifikasi_pra_ukin')) {
        return checkClosed('staff-verif-ukin') || <AdminPraUkinPage />;
      }
      if (route === '/petugas/distribusi/isi' && perms.includes('isi_distribusi_serdik')) {
        return checkClosed('staff-distribusi-serdik') || <AdminDistribusiSerdikPage forcedTab="isi" />;
      }
      if (route === '/petugas/distribusi/monitoring' && perms.includes('isi_distribusi_serdik')) {
        return <AdminDistribusiSerdikPage forcedTab="monitoring" />;
      }
      if (route === '/verifikator/monitoring' && perms.includes('lihat_monitoring')) {
        return <WaliKelasDashboardPage onNavigate={setRoute} />;
      }
      if (perms.includes('isi_distribusi_serdik')) return checkClosed('staff-distribusi-serdik') || <AdminDistribusiSerdikPage forcedTab="isi" />;
      if (perms.includes('penilaian_rpl')) return checkClosed('staff-penilai-rpl') || <PenilaianRplPage />;
      if (perms.includes('verifikasi_lapor_diri')) return checkClosed('staff-verif-linieritas') || <VerifikasiLaporDiriAdminPage />;
      if (perms.includes('verifikasi_pra_ukin')) return checkClosed('staff-verif-ukin') || <AdminPraUkinPage />;
      if (perms.includes('kelola_grup_walas')) return checkClosed('staff-walas-grup') || <PembagianKelasDosenPage />;
      if (perms.includes('lihat_monitoring')) return <WaliKelasDashboardPage onNavigate={setRoute} />;
      return (
        <div className="max-w-xl mx-auto py-12">
          <StatusBanner tone="warning" title="Belum Ada Menu Aktif untuk Akun Ini">
            Akun Anda belum memiliki hak akses menu yang dicentang oleh Admin. Silakan hubungi Admin PPG untuk mengaktifkan peran/fitur akun Anda.
          </StatusBanner>
        </div>
      );
    }

    return <ProfilePage />;
  };

  return (
    <AppShell activeRoute={route} isNavigating={isRouting} onNavigate={navigateRoute}>
      <React.Fragment key={role === 'admin' ? (selectedPeriodId || 'ACTIVE') : 'USER'}>
        {renderContent()}
      </React.Fragment>
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <ConfigProvider>
          <AuthProvider>
            <PortalRouter />
          </AuthProvider>
        </ConfigProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
