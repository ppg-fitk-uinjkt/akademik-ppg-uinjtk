import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LogOut,
  Menu,
  X,
  User,
  ExternalLink,
  Eye,
  ArrowLeftCircle,
  ShieldCheck,
  Users,
  Sliders,
  History,
  Settings,
  LayoutDashboard,
  GraduationCap,
  BadgeCheck,
  UsersRound,
  FileCheck2,
  BookOpenCheck,
  Video,
  Code2,
  BarChart3,
  FileSpreadsheet,
  ClipboardCheck,
  ChevronDown,
  ChevronRight,
  DatabaseBackup,
  CalendarRange,
  BookMarked,
  Award,
  PackageCheck,
  Loader2,
  UserCheck,
  FileText,
  Globe,
} from 'lucide-react';
import { subscribeApiLoading } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import { clearMonitoringCache } from '../../services/monitoringStore';
import { resolveIcon } from '../../utils/iconResolver';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

export default function AppShell({ activeRoute, isNavigating = false, onNavigate, children }) {
  const {
    role,
    user,
    activePeserta,
    isBypassMode,
    devPreviewMode,
    disableDevPreview,
    exitBypassPreview,
    logout,
  } = useAuth();
  const {
    bootstrap,
    periodState,
    selectedPeriodId,
    selectedPeriodMeta,
    isViewingArchivedPeriod,
    refreshPeriods,
    selectPeriod,
  } = useConfig();

  useEffect(() => {
    if (role === 'admin' && !isBypassMode) {
      refreshPeriods();
    }
  }, [role, isBypassMode, refreshPeriods]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [apiBusy, setApiBusy] = useState(false);
  const [apiBusyLabel, setApiBusyLabel] = useState('');

  useEffect(() => {
    let delayTimer = null;
    const unsub = subscribeApiLoading(({ count, label }) => {
      if (delayTimer) {
        clearTimeout(delayTimer);
        delayTimer = null;
      }
      if (count > 0) {
        delayTimer = setTimeout(() => {
          setApiBusy(true);
          setApiBusyLabel(label || 'Sedang memproses pengambilan data...');
        }, 250);
      } else {
        setApiBusy(false);
        setApiBusyLabel('');
      }
    });
    return () => {
      if (delayTimer) clearTimeout(delayTimer);
      unsub();
    };
  }, []);
  const [openGroups, setOpenGroups] = useState({
    'lapor-diri': true,
    verifikasi: true,
    rpl: true,
    'pra-ukin': true,
    kelas: true,
    induksi: true,
    'verif-identitas': true,
    'generate-skl': true,
    serdik: true,
    distribusi: true,
  });

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const visibleModuls = (bootstrap.moduls || []).filter(
    (m) =>
      m.moduleKey !== 'dashboard' &&
      (m.targetRole || 'peserta') === 'peserta' &&
      m.visibilitas !== 'Sembunyikan'
  );

  const staffModuleMatchesUser = (mod) => {
    const tr = (mod.targetRole || 'peserta').toLowerCase();
    if (tr === 'peserta') return false;
    if (tr === 'staff_all') return true;
    if (tr === 'verifikator') return userPerms.includes('verifikasi_lapor_diri');
    if (tr === 'penilai') {
      return userPerms.includes('penilaian_rpl') || userPerms.includes('verifikasi_pra_ukin');
    }
    if (tr === 'dosen') {
      return userPerms.includes('kelola_grup_walas') || userPerms.includes('lihat_monitoring');
    }
    if (tr === 'petugas') return userPerms.includes('isi_distribusi_serdik');
    return false;
  };

  const CORE_STAFF_KEYS = [
    'staff-data-umum',
    'staff-data-kelas',
    'staff-kelas-induksi',
    'staff-penilai-rpl',
    'staff-verif-ukin',
    'staff-walas-grup',
    'staff-verif-linieritas',
    'staff-distribusi-serdik',
  ];

  const getStaffModulStatus = (moduleKey) =>
    (bootstrap.moduls || []).find((m) => m.moduleKey === moduleKey);

  const isStaffCoreVisible = (moduleKey) => {
    const mod = getStaffModulStatus(moduleKey);
    return !mod || mod.visibilitas !== 'Sembunyikan';
  };

  const dynamicCustomStaffModuls = (bootstrap.moduls || []).filter(
    (m) =>
      !CORE_STAFF_KEYS.includes(m.moduleKey) &&
      m.visibilitas !== 'Sembunyikan' &&
      staffModuleMatchesUser(m)
  );

  const isParticipantView = role === 'user' || isBypassMode;

  const userPerms = Array.isArray(user?.permissions) ? user.permissions : [];

  const staffMenuItems =
    role === 'admin'
      ? [
          { type: 'section', label: 'Ringkasan & Analitik' },
          { key: '/admin', label: 'Semua Proses', icon: LayoutDashboard },
          { key: '/admin/peserta', label: 'Data Peserta', icon: Users },
          { key: '/admin/progres-lapor-diri', label: 'Progres Lapor Diri', icon: FileSpreadsheet },
          { key: '/admin/analisis-mahasiswa', label: 'Analisis Mahasiswa', icon: BarChart3 },
          { type: 'section', label: 'Layanan Individu' },
          {
            type: 'group',
            id: 'lapor-diri',
            key: '/admin/lapor-diri',
            label: 'Lapor Diri',
            icon: FileCheck2,
            children: [
              { key: '/admin/lapor-diri/monitoring', label: 'Monitoring Lapor Diri', icon: BarChart3 },
              { key: '/admin/lapor-diri/sementara', label: 'Hasil Lapor Diri Sementara', icon: ClipboardCheck },
              { key: '/admin/lapor-diri/live', label: 'Live Form Peserta', icon: Eye },
              { key: '/admin/lapor-diri/pengaturan', label: 'Pengaturan Lapor Diri', icon: Settings },
            ],
          },
          {
            type: 'group',
            id: 'verifikasi',
            key: '/admin/verifikasi-lapor-diri',
            label: 'Verifikasi Linieritas',
            icon: BadgeCheck,
            children: [
              { key: '/admin/verifikasi-lapor-diri', label: 'Data Verifikasi Linieritas', icon: ClipboardCheck },
              { key: '/admin/verifikasi-lapor-diri/live', label: 'Live Verifikasi Linieritas Peserta', icon: Eye },
              { key: '/admin/verifikasi-lapor-diri/pengaturan', label: 'Pengaturan Linieritas', icon: Settings },
            ],
          },
          {
            type: 'group',
            id: 'rpl',
            key: '/admin/rpl',
            label: 'RPL',
            icon: BookOpenCheck,
            children: [
              { key: '/admin/rpl/monitoring', label: 'Monitoring RPL', icon: BarChart3 },
              { key: '/admin/rpl/plotting', label: 'Data & Plotting RPL', icon: UsersRound },
              { key: '/admin/rpl/rubrik', label: 'Rubrik & Redaksi Nilai (LPTK)', icon: Sliders },
              { key: '/admin/rpl/rubrik-pusat', label: 'Rubrik & Redaksi Nilai (Pusat)', icon: Sliders },
              { key: '/admin/rpl/input-massal', label: 'Input Massal Nilai RPL (LPTK)', icon: FileSpreadsheet },
              { key: '/admin/rpl/input-massal-pusat', label: 'Input Massal Nilai RPL (Pusat)', icon: FileSpreadsheet },
              { key: '/admin/rpl/live', label: 'Live Penilaian RPL', icon: ClipboardCheck },
              { key: '/admin/rpl/live-form', label: 'Live Form RPL', icon: Eye },
              { key: '/admin/rpl/pengaturan', label: 'Pengaturan RPL', icon: Settings },
            ],
          },
          {
            type: 'group',
            id: 'pra-ukin',
            key: '/admin/pra-ukin',
            label: 'Pra UKIN',
            icon: Video,
            children: [
              { key: '/admin/pra-ukin/monitoring', label: 'Monitoring Pra UKIN', icon: BarChart3 },
              { key: '/admin/pra-ukin/plotting', label: 'Data & Plotting Pra UKIN', icon: UsersRound },
              { key: '/admin/pra-ukin/live', label: 'Live Verifikasi Pra UKIN', icon: ClipboardCheck },
              { key: '/admin/pra-ukin/live-form', label: 'Live Form Pra UKIN', icon: Eye },
              { key: '/admin/pra-ukin/pengaturan', label: 'Pengaturan Pra UKIN', icon: Settings },
            ],
          },
          {
            type: 'group',
            id: 'kelas',
            key: '/admin/pembagian-kelas',
            label: 'Pembagian Kelas',
            icon: UsersRound,
            children: [
              { key: '/admin/pembagian-kelas/monitoring', label: 'Monitoring Kelas', icon: BarChart3 },
              { key: '/admin/pembagian-kelas/plotting', label: 'Data & Plotting Kelas', icon: FileSpreadsheet },
              { key: '/admin/pembagian-kelas/konfirmasi', label: 'Data Konfirmasi Walas', icon: ClipboardCheck },
              { key: '/admin/pembagian-kelas/live', label: 'Live Konfirmasi Walas', icon: GraduationCap },
              { key: '/admin/pembagian-kelas/live-peserta', label: 'Live Kelas Peserta', icon: Eye },
              { key: '/admin/pembagian-kelas/pengaturan', label: 'Pengaturan Pembagian Kelas', icon: Settings },
            ],
          },
          {
            type: 'group',
            id: 'induksi',
            key: '/admin/kelas-induksi',
            label: 'Kelas Induksi',
            icon: BookMarked,
            children: [
              { key: '/admin/kelas-induksi/monitoring', label: 'Monitoring Kelas Induksi', icon: BarChart3 },
              { key: '/admin/kelas-induksi/plotting', label: 'Data & Plotting Kelas Induksi', icon: FileSpreadsheet },
              { key: '/admin/kelas-induksi/live', label: 'Live Kelas Induksi Peserta', icon: Eye },
              { key: '/admin/kelas-induksi/pengaturan', label: 'Pengaturan Kelas Induksi', icon: Settings },
            ],
          },
          {
            type: 'group',
            id: 'verif-identitas',
            key: '/admin/verifikasi-identitas',
            label: 'Verifikasi Identitas Serdik',
            icon: UserCheck,
            children: [
              { key: '/admin/verifikasi-identitas/monitoring', label: 'Monitoring Verifikasi Identitas', icon: BarChart3 },
              { key: '/admin/verifikasi-identitas/live', label: 'Live Form Verifikasi', icon: Eye },
              { key: '/admin/verifikasi-identitas/pengaturan', label: 'Pengaturan Verifikasi Identitas', icon: Settings },
            ],
          },
          {
            type: 'group',
            id: 'generate-skl',
            key: '/admin/generate-skl',
            label: 'Generate SKL',
            icon: FileText,
            children: [
              { key: '/admin/generate-skl/monitoring', label: 'Monitoring SKL', icon: BarChart3 },
              { key: '/admin/generate-skl/live', label: 'Live Form SKL', icon: Eye },
              { key: '/admin/generate-skl/pengaturan', label: 'Pengaturan SKL', icon: Settings },
            ],
          },
          {
            type: 'group',
            id: 'serdik',
            key: '/admin/sertifikat-pendidik',
            label: 'Sertifikat Pendidik',
            icon: Award,
            children: [
              { key: '/admin/sertifikat-pendidik/data', label: 'Data & Import Serdik', icon: FileSpreadsheet },
              { key: '/admin/sertifikat-pendidik/live', label: 'Live Sertifikat Peserta', icon: Eye },
              { key: '/admin/sertifikat-pendidik/pengaturan', label: 'Pengaturan Serdik', icon: Settings },
            ],
          },
          {
            type: 'group',
            id: 'distribusi',
            key: '/admin/distribusi-serdik',
            label: 'Distribusi Serdik',
            icon: PackageCheck,
            children: [
              { key: '/admin/distribusi-serdik/monitoring', label: 'Monitoring Distribusi', icon: BarChart3 },
              { key: '/admin/distribusi-serdik/konfirmasi', label: 'Live Form Konfirmasi Distribusi', icon: Eye },
              { key: '/admin/distribusi-serdik/isi', label: 'Isi Distribusi Serdik', icon: ClipboardCheck },
              { key: '/admin/distribusi-serdik/pengaturan', label: 'Pengaturan Distribusi', icon: Settings },
            ],
          },
          { type: 'section', label: 'Sistem' },
          { key: '/admin/moduls', label: 'Kelola Menu', icon: Sliders },
          { key: '/admin/staff', label: 'Akun & Petugas', icon: ShieldCheck },
          { key: '/admin/settings', label: 'Pengaturan & Tema', icon: Settings },
          { key: '/admin/web-services', label: 'Web Of Services', icon: Globe },
          { key: '/admin/backup', label: 'Backup & Reset', icon: DatabaseBackup },
          { key: '/admin/logs', label: 'Log Update', icon: History },
        ]
      : role === 'wali_kelas'
      ? [
          { type: 'section', label: 'Layanan Dosen / Wali Kelas' },
          ...[
            ...(userPerms.includes('lihat_data_umum') && isStaffCoreVisible('staff-data-umum')
              ? [{
                  key: '/staf/data-umum',
                  label: getStaffModulStatus('staff-data-umum')?.namaMenu || 'Data Peserta Umum',
                  icon: resolveIcon(getStaffModulStatus('staff-data-umum')?.iconName || 'Users'),
                  _order: Number(getStaffModulStatus('staff-data-umum')?.urutan ?? 1),
                }]
              : []),
            ...((userPerms.includes('lihat_data_kelas') || userPerms.includes('lihat_monitoring')) && isStaffCoreVisible('staff-data-kelas')
              ? [{
                  key: '/staf/data-kelas',
                  label: getStaffModulStatus('staff-data-kelas')?.namaMenu || 'Data Per Kelas',
                  icon: resolveIcon(getStaffModulStatus('staff-data-kelas')?.iconName || 'GraduationCap'),
                  _order: Number(getStaffModulStatus('staff-data-kelas')?.urutan ?? 1),
                }]
              : []),
            ...(userPerms.includes('lihat_kelas_induksi') && isStaffCoreVisible('staff-kelas-induksi')
              ? [{
                  key: '/staf/kelas-induksi',
                  label: getStaffModulStatus('staff-kelas-induksi')?.namaMenu || 'Data Kelas Induksi',
                  icon: resolveIcon(getStaffModulStatus('staff-kelas-induksi')?.iconName || 'BookMarked'),
                  _order: Number(getStaffModulStatus('staff-kelas-induksi')?.urutan ?? 5),
                }]
              : []),
            ...(userPerms.includes('penilaian_rpl') && isStaffCoreVisible('staff-penilai-rpl')
              ? [{
                  key: '/wali-kelas/penilaian-rpl',
                  label: getStaffModulStatus('staff-penilai-rpl')?.namaMenu || 'Penilaian RPL',
                  icon: resolveIcon(getStaffModulStatus('staff-penilai-rpl')?.iconName || 'BookOpenCheck'),
                  _order: Number(getStaffModulStatus('staff-penilai-rpl')?.urutan ?? 21),
                }]
              : []),
            ...(userPerms.includes('verifikasi_pra_ukin') && isStaffCoreVisible('staff-verif-ukin')
              ? [{
                  key: '/wali-kelas/pra-ukin',
                  label: getStaffModulStatus('staff-verif-ukin')?.namaMenu || 'Verifikasi Pra UKIN',
                  icon: resolveIcon(getStaffModulStatus('staff-verif-ukin')?.iconName || 'Video'),
                  _order: Number(getStaffModulStatus('staff-verif-ukin')?.urutan ?? 22),
                }]
              : []),
            ...(userPerms.includes('kelola_grup_walas') && isStaffCoreVisible('staff-walas-grup')
              ? [{
                  key: '/wali-kelas/grup',
                  label: getStaffModulStatus('staff-walas-grup')?.namaMenu || 'Konfirmasi Mahasiswa',
                  icon: resolveIcon(getStaffModulStatus('staff-walas-grup')?.iconName || 'UsersRound'),
                  _order: Number(getStaffModulStatus('staff-walas-grup')?.urutan ?? 2),
                }]
              : []),
            ...(userPerms.includes('verifikasi_lapor_diri') && isStaffCoreVisible('staff-verif-linieritas')
              ? [{
                  key: '/wali-kelas/linieritas',
                  label: getStaffModulStatus('staff-verif-linieritas')?.namaMenu || 'Verifikasi Linieritas',
                  icon: resolveIcon(getStaffModulStatus('staff-verif-linieritas')?.iconName || 'BadgeCheck'),
                  _order: Number(getStaffModulStatus('staff-verif-linieritas')?.urutan ?? 20),
                }]
              : []),
            ...(userPerms.includes('isi_distribusi_serdik') && isStaffCoreVisible('staff-distribusi-serdik')
              ? [
                  {
                    key: '/admin/distribusi-serdik/isi',
                    label: getStaffModulStatus('staff-distribusi-serdik')?.namaMenu || 'Isi Distribusi Serdik',
                    icon: resolveIcon(getStaffModulStatus('staff-distribusi-serdik')?.iconName || 'PackageCheck'),
                    _order: Number(getStaffModulStatus('staff-distribusi-serdik')?.urutan ?? 23),
                  },
                  {
                    key: '/admin/distribusi-serdik/monitoring',
                    label: 'Monitoring Distribusi',
                    icon: BarChart3,
                    _order: Number(getStaffModulStatus('staff-distribusi-serdik')?.urutan ?? 23) + 0.1,
                  },
                ]
              : []),
          ].sort((a, b) => a._order - b._order),
          ...(dynamicCustomStaffModuls.length > 0
            ? [
                { type: 'section', label: 'Menu Dinamis Dosen / Staf' },
                ...dynamicCustomStaffModuls.map((m) => ({
                  key:
                    m.tipe === 'internal' || m.targetUrl?.startsWith('/')
                      ? m.targetUrl || `/${m.moduleKey}`
                      : `/embed/${m.moduleKey}`,
                  label: m.namaMenu,
                  icon: resolveIcon(m.iconName),
                  mod: m,
                  closed: m.statusLayanan === 'Tutup',
                })),
              ]
            : []),
        ]
      : role === 'verifikator' || role === 'petugas'
      ? [
          { type: 'section', label: 'Layanan Petugas / Verifikator' },
          ...[
            ...(userPerms.includes('lihat_data_umum') && isStaffCoreVisible('staff-data-umum')
              ? [{
                  key: '/staf/data-umum',
                  label: getStaffModulStatus('staff-data-umum')?.namaMenu || 'Data Peserta Umum',
                  icon: resolveIcon(getStaffModulStatus('staff-data-umum')?.iconName || 'Users'),
                  _order: Number(getStaffModulStatus('staff-data-umum')?.urutan ?? 1),
                }]
              : []),
            ...((userPerms.includes('lihat_data_kelas') || userPerms.includes('lihat_monitoring')) && isStaffCoreVisible('staff-data-kelas')
              ? [{
                  key: '/staf/data-kelas',
                  label: getStaffModulStatus('staff-data-kelas')?.namaMenu || 'Data Per Kelas',
                  icon: resolveIcon(getStaffModulStatus('staff-data-kelas')?.iconName || 'GraduationCap'),
                  _order: Number(getStaffModulStatus('staff-data-kelas')?.urutan ?? 1),
                }]
              : []),
            ...(userPerms.includes('lihat_kelas_induksi') && isStaffCoreVisible('staff-kelas-induksi')
              ? [{
                  key: '/staf/kelas-induksi',
                  label: getStaffModulStatus('staff-kelas-induksi')?.namaMenu || 'Data Kelas Induksi',
                  icon: resolveIcon(getStaffModulStatus('staff-kelas-induksi')?.iconName || 'BookMarked'),
                  _order: Number(getStaffModulStatus('staff-kelas-induksi')?.urutan ?? 5),
                }]
              : []),
            ...(userPerms.includes('penilaian_rpl') && isStaffCoreVisible('staff-penilai-rpl')
              ? [{
                  key: '/verifikator/rpl',
                  label: getStaffModulStatus('staff-penilai-rpl')?.namaMenu || 'Penilaian RPL',
                  icon: resolveIcon(getStaffModulStatus('staff-penilai-rpl')?.iconName || 'BookOpenCheck'),
                  _order: Number(getStaffModulStatus('staff-penilai-rpl')?.urutan ?? 21),
                }]
              : []),
            ...(userPerms.includes('verifikasi_pra_ukin') && isStaffCoreVisible('staff-verif-ukin')
              ? [{
                  key: '/verifikator/pra-ukin',
                  label: getStaffModulStatus('staff-verif-ukin')?.namaMenu || 'Verifikasi Pra UKIN',
                  icon: resolveIcon(getStaffModulStatus('staff-verif-ukin')?.iconName || 'Video'),
                  _order: Number(getStaffModulStatus('staff-verif-ukin')?.urutan ?? 22),
                }]
              : []),
            ...(userPerms.includes('kelola_grup_walas') && isStaffCoreVisible('staff-walas-grup')
              ? [{
                  key: '/wali-kelas/grup',
                  label: getStaffModulStatus('staff-walas-grup')?.namaMenu || 'Konfirmasi Mahasiswa',
                  icon: resolveIcon(getStaffModulStatus('staff-walas-grup')?.iconName || 'UsersRound'),
                  _order: Number(getStaffModulStatus('staff-walas-grup')?.urutan ?? 2),
                }]
              : []),
            ...(userPerms.includes('verifikasi_lapor_diri') && isStaffCoreVisible('staff-verif-linieritas')
              ? [{
                  key: '/verifikator',
                  label: getStaffModulStatus('staff-verif-linieritas')?.namaMenu || 'Verifikasi Linieritas',
                  icon: resolveIcon(getStaffModulStatus('staff-verif-linieritas')?.iconName || 'BadgeCheck'),
                  _order: Number(getStaffModulStatus('staff-verif-linieritas')?.urutan ?? 20),
                }]
              : []),
            ...(userPerms.includes('isi_distribusi_serdik') && isStaffCoreVisible('staff-distribusi-serdik')
              ? [
                  {
                    key: '/petugas/distribusi/isi',
                    label: getStaffModulStatus('staff-distribusi-serdik')?.namaMenu || 'Isi Distribusi Serdik',
                    icon: resolveIcon(getStaffModulStatus('staff-distribusi-serdik')?.iconName || 'PackageCheck'),
                    _order: Number(getStaffModulStatus('staff-distribusi-serdik')?.urutan ?? 23),
                  },
                  {
                    key: '/petugas/distribusi/monitoring',
                    label: 'Monitoring Distribusi',
                    icon: BarChart3,
                    _order: Number(getStaffModulStatus('staff-distribusi-serdik')?.urutan ?? 23) + 0.1,
                  },
                ]
              : []),
          ].sort((a, b) => a._order - b._order),
          ...(dynamicCustomStaffModuls.length > 0
            ? [
                { type: 'section', label: 'Menu Dinamis Verifikator / Penilai' },
                ...dynamicCustomStaffModuls.map((m) => ({
                  key:
                    m.tipe === 'internal' || m.targetUrl?.startsWith('/')
                      ? m.targetUrl || `/${m.moduleKey}`
                      : `/embed/${m.moduleKey}`,
                  label: m.namaMenu,
                  icon: resolveIcon(m.iconName),
                  mod: m,
                  closed: m.statusLayanan === 'Tutup',
                })),
              ]
            : []),
        ]
      : [];

  const handleNavClick = (route, mod = null) => {
    setSidebarOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
    if (mod?.tipe === 'tab' && mod?.targetUrl) {
      window.open(mod.targetUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    onNavigate(route, mod);
  };

  const sidebarBody = (
    <div className="flex flex-col h-full py-4">
      <div className="px-5 pr-12 lg:pr-5 pb-3 border-b border-white/15">
        <p className="text-[11px] font-bold uppercase tracking-widest text-blue-100/80">
          {isBypassMode
            ? 'Mode Bypass Peserta'
            : isParticipantView
              ? 'Menu Peserta'
              : role === 'admin'
                ? 'Portal Admin'
                : role === 'verifikator'
                  ? 'Portal Verifikator'
                  : role === 'petugas'
                    ? 'Portal Petugas Serdik'
                    : 'Portal Wali Kelas'}
        </p>
        {role === 'admin' && !isBypassMode && periodState?.activePeriod && (
          <div className="mt-2.5">
            <label className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-blue-100/80 mb-1">
              <CalendarRange className="w-3 h-3 shrink-0" />
              Periode Data
            </label>
            <select
              value={selectedPeriodId || periodState.activePeriod.periodId}
              onChange={(e) => {
                clearMonitoringCache();
                selectPeriod(e.target.value);
              }}
              className="w-full rounded-xl bg-white/15 hover:bg-white/20 border border-white/25 text-white text-xs font-bold px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-white/40 cursor-pointer"
            >
              <option value={periodState.activePeriod.periodId} className="text-slate-900 bg-white">
                [Aktif] {periodState.activePeriod.namaPeriode}
              </option>
              {(periodState.periods || []).map((per) => (
                <option key={per.periodId} value={per.periodId} className="text-slate-900 bg-white">
                  [Arsip] {per.namaPeriode} ({per.tahun})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {isParticipantView ? (
          <>
            <button
              type="button"
              onClick={() => handleNavClick('/dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                activeRoute === '/dashboard'
                  ? 'bg-blue-900/80 text-white shadow-sm'
                  : 'text-white/90 hover:bg-white/15'
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              <span className="truncate">Profil Saya</span>
            </button>

            <div className="my-2 border-t border-white/15" />
            <p className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-widest text-blue-100/75">
              Layanan Individu
            </p>

            {visibleModuls.map((mod) => {
              const Icon = resolveIcon(mod.iconName);
              const route =
                mod.tipe === 'internal' || mod.targetUrl?.startsWith('/')
                  ? mod.targetUrl || `/${mod.moduleKey}`
                  : `/embed/${mod.moduleKey}`;
              const isActive = activeRoute === route;
              return (
                <button
                  key={mod.moduleKey}
                  type="button"
                  onClick={() => handleNavClick(route, mod)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    isActive ? 'bg-black/25 text-white shadow-sm ring-1 ring-white/20' : 'text-white/90 hover:bg-white/15'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-left leading-snug line-clamp-2 break-words">{mod.namaMenu}</span>
                  </span>
                  {mod.tipe === 'tab' && (
                    <span className="flex items-center gap-1 shrink-0">
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </span>
                  )}
                </button>
              );
            })}
          </>
        ) : (
          staffMenuItems.map((item, idx) => {
            if (item.type === 'section') {
              return (
                <div key={`sec-${item.label}`} className={idx > 0 ? 'pt-2.5' : ''}>
                  {idx > 0 && <div className="mb-2 border-t border-white/15" />}
                  <p className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white/70">
                    {item.label}
                  </p>
                </div>
              );
            }
            if (item.type === 'group') {
              const Icon = item.icon;
              const groupActive = activeRoute.startsWith(item.key);
              const isExpanded = Boolean(openGroups[item.id || item.key]);
              return (
                <div key={item.key} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.id || item.key)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                      groupActive ? 'bg-black/20 text-white' : 'text-white/90 hover:bg-white/15'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {isExpanded ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
                  </button>
                  {isExpanded && (
                    <div className="pl-4 space-y-1 border-l border-white/20 ml-5">
                      {item.children.map((sub) => {
                        const SubIcon = sub.icon;
                        const subActive = activeRoute === sub.key;
                        return (
                          <button
                            key={sub.key}
                            type="button"
                            onClick={() => handleNavClick(sub.key)}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                              subActive
                                ? 'bg-black/25 text-white shadow-sm ring-1 ring-white/20'
                                : 'text-white/85 hover:bg-white/15'
                            }`}
                          >
                            <SubIcon className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-left leading-snug">{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
            const Icon = item.icon;
            const isActive = activeRoute === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key, item.mod)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  isActive ? 'bg-black/25 text-white shadow-sm ring-1 ring-white/20' : 'text-white/90 hover:bg-white/15'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="text-left leading-snug line-clamp-2 break-words">{item.label}</span>
                </span>
                {item.mod?.tipe === 'tab' && (
                  <span className="flex items-center gap-1 shrink-0">
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </span>
                )}
              </button>
            );
          })
        )}
      </nav>

      <div className="px-4 pt-3 border-t border-white/15 text-[11px] text-blue-100/85 space-y-1">
        <p className="font-semibold truncate">{bootstrap.settings?.namaBatch}</p>
      </div>
    </div>
  );

  const portalBgUrl = String(bootstrap.settings?.portalBgUrl || '').trim();
  const shellBgStyle = portalBgUrl
    ? {
        backgroundImage: `linear-gradient(rgba(241, 245, 249, 0.88), rgba(241, 245, 249, 0.92)), url("${portalBgUrl}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundAttachment: 'fixed',
      }
    : { backgroundColor: 'var(--ppg-surface)' };

  return (
    <div className="min-h-screen flex flex-col" style={shellBgStyle}>
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 ppg-header-grad text-white shadow-md">
        <div className="px-3 sm:px-6 min-h-[64px] py-2 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white/15 hover:bg-white/25 transition"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            {bootstrap.settings?.portalLogoUrl ? (
              <img
                src={bootstrap.settings.portalLogoUrl}
                alt="Logo Portal"
                className="w-9 h-9 rounded-xl object-contain bg-white p-0.5 shrink-0 shadow-sm"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-white ppg-text-primary font-extrabold flex items-center justify-center shrink-0 shadow-sm text-sm">
                PPG
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold truncate">
                Portal PPG Terintegrasi — UIN Jakarta
              </h1>
              <p className="text-xs text-blue-100 truncate">
                Halo, {user?.nama || 'Pengguna'}{' '}
                {role !== 'user' &&
                  `(${
                    role === 'admin'
                      ? 'Admin'
                      : role === 'verifikator'
                        ? `Verifikator: ${user?.scopeBidang || 'ALL'}`
                        : role === 'petugas'
                          ? 'Petugas Distribusi Serdik'
                          : `Wali Kelas ${user?.kelasBinaan}`
                  })`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isBypassMode && (
              <Button
                variant="orange"
                size="sm"
                icon={ArrowLeftCircle}
                onClick={() => {
                  exitBypassPreview();
                  onNavigate(role === 'admin' ? '/admin' : '/wali-kelas');
                }}
              >
                <span className="hidden sm:inline">Keluar Bypass</span>
              </Button>
            )}
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white text-blue-800 hover:bg-blue-50 text-xs sm:text-sm font-bold shadow-sm transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Mode Dev / Staging Preview Banner */}
        {devPreviewMode && (
          <div className="bg-slate-900 text-amber-300 px-4 sm:px-6 py-1.5 flex items-center justify-between gap-2 text-xs font-semibold border-t border-slate-700">
            <span className="flex items-center gap-2">
              <Code2 className="w-4 h-4 shrink-0" />
              MODE DEV / STAGING AKTIF — Layanan berstatus &ldquo;Tutup&rdquo; tetap dapat dilihat &amp; diuji sebelum rilis ke peserta.
            </span>
            <button
              type="button"
              onClick={disableDevPreview}
              className="underline text-white hover:text-amber-200 shrink-0"
            >
              Keluar Mode Dev
            </button>
          </div>
        )}

        {/* Archive Period Indicator Bar (Admin Only) */}
        {role === 'admin' && !isBypassMode && isViewingArchivedPeriod && (
          <div className="bg-indigo-950 text-indigo-100 px-4 sm:px-6 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-semibold border-t border-indigo-700">
            <div className="flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                <strong>MODE ARSIP PERIODE (LIHAT SAJA):</strong> Sedang menampilkan data periode{' '}
                <span className="underline text-white">{selectedPeriodMeta?.namaPeriode}</span> ({selectedPeriodMeta?.tahun})
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                clearMonitoringCache();
                selectPeriod('');
              }}
              className="px-3 py-1 rounded-lg bg-white text-indigo-950 hover:bg-indigo-50 text-xs font-extrabold shrink-0 self-start sm:self-auto"
            >
              Kembali ke Periode Aktif
            </button>
          </div>
        )}

        {/* Bypass Indicator Bar */}
        {isBypassMode && activePeserta && (
          <div className="bg-amber-400 text-slate-950 px-4 sm:px-6 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm font-semibold border-t border-amber-500">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 shrink-0" />
              <span>
                <strong>MODE BYPASS PREVIEW:</strong> Memantau proses peserta{' '}
                <span className="underline">{activePeserta.nama}</span> ({activePeserta.noAkun}) • Kelas{' '}
                {activePeserta.kelas}
              </span>
              <Badge tone={activePeserta.statusAktif === 'Aktif' ? 'success' : 'danger'}>
                {activePeserta.statusAktif}
              </Badge>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wide opacity-80">
              Read-Only Inspection
            </span>
          </div>
        )}
      </header>

      {/* Floating Bottom-Right Process Indicator (tidak menghalangi modal z-50 maupun header atas) */}
      {(apiBusy || isNavigating) && (
        <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:bottom-4 sm:right-4 z-30 sm:max-w-sm rounded-2xl bg-slate-900/95 text-white px-4 py-3 shadow-2xl border border-slate-700/80 flex items-center gap-3 backdrop-blur-sm">
          <Loader2 className="w-5 h-5 animate-spin text-amber-300 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-200">
              {apiBusy ? 'Proses Pengambilan Data' : 'Membuka Halaman'}
            </p>
            <p className="text-[11px] text-slate-200 truncate">
              {apiBusy ? apiBusyLabel : 'Menyiapkan tampilan modul...'}
            </p>
          </div>
        </div>
      )}

      <div className="flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 ppg-sidebar-bg text-white shadow-inner">
          {sidebarBody}
        </aside>

        {/* Mobile Drawer Sidebar */}
        <AnimatePresence>
          {sidebarOpen && (
            <div className="fixed inset-0 z-40 lg:hidden flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSidebarOpen(false)}
                className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
              />
              <motion.aside
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                transition={{ type: 'tween', duration: 0.2 }}
                className="relative z-10 w-72 max-w-[84vw] ppg-sidebar-bg text-white h-full shadow-2xl overflow-y-auto"
              >
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Tutup menu"
                  className="absolute top-3.5 right-3 z-20 p-1.5 rounded-xl bg-white/15 hover:bg-white/25"
                >
                  <X className="w-4 h-4" />
                </button>
                {sidebarBody}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-3 sm:p-5 lg:p-6 overflow-y-auto overflow-x-hidden">
          <div className="max-w-shell mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
