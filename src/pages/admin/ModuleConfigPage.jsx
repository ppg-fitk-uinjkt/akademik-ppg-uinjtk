import React, { useState } from 'react';
import { Edit2, Plus, Power, RotateCcw, Trash2 } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { AVAILABLE_ICON_NAMES, resolveIcon } from '../../utils/iconResolver';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import { FormField, Input, Select, Textarea } from '../../components/ui/Input';

const CORE_KEYS = [
  'dashboard',
  'lapor-diri',
  'verifikasi-lapor-diri',
  'rpl',
  'pra-ukin',
  'pembagian-kelas',
  'kelas-induksi',
  'verifikasi-identitas',
  'generate-skl',
  'sertifikat-pendidik',
  'distribusi-serdik',
  'staff-data-umum',
  'staff-data-kelas',
  'staff-kelas-induksi',
  'staff-verif-linieritas',
  'staff-penilai-rpl',
  'staff-verif-ukin',
  'staff-walas-grup',
  'staff-distribusi-serdik',
];

const TARGET_ROLE_OPTIONS = [
  { value: 'peserta', label: 'Peserta PPG' },
  { value: 'verifikator', label: 'Verifikator Linieritas' },
  { value: 'penilai', label: 'Penilai RPL / Pra UKIN' },
  { value: 'dosen', label: 'Dosen / Wali Kelas' },
  { value: 'petugas', label: 'Petugas Distribusi Serdik' },
  { value: 'staff_all', label: 'Semua Petugas / Verifikator / Penilai / Dosen' },
];

const TARGET_ROLE_BADGE = {
  peserta: { label: 'Menu Peserta', tone: 'info' },
  verifikator: { label: 'Verifikator', tone: 'success' },
  penilai: { label: 'Penilai (RPL/UKIN)', tone: 'purple' },
  dosen: { label: 'Dosen / Walas', tone: 'warning' },
  petugas: { label: 'Petugas Serdik', tone: 'emerald' },
  staff_all: { label: 'Semua Staf/Dosen', tone: 'neutral' },
};

const INTERNAL_URL_GROUPS = [
  {
    group: 'Layanan Peserta (Internal)',
    items: [
      { value: '/dashboard', label: 'Profil Saya (/dashboard)' },
      { value: '/lapor-diri', label: 'Lapor Diri — Live Form Peserta (/lapor-diri)' },
      { value: '/verifikasi-lapor-diri', label: 'Verifikasi Linieritas — Live Peserta (/verifikasi-lapor-diri)' },
      { value: '/rpl', label: 'RPL — Live Form RPL (/rpl)' },
      { value: '/pra-ukin', label: 'Pra UKIN — Live Form Pra UKIN (/pra-ukin)' },
      { value: '/pembagian-kelas', label: 'Pembagian Kelas — Live Kelas Peserta (/pembagian-kelas)' },
      { value: '/kelas-induksi', label: 'Kelas Induksi — Live Kelas Induksi Peserta (/kelas-induksi)' },
      { value: '/verifikasi-identitas', label: 'Verifikasi Identitas Serdik — Live Form Peserta (/verifikasi-identitas)' },
      { value: '/generate-skl', label: 'Generate SKL — Live Form SKL Peserta (/generate-skl)' },
      { value: '/sertifikat-pendidik', label: 'Sertifikat Pendidik — Live Peserta (/sertifikat-pendidik)' },
      { value: '/distribusi-serdik', label: 'Distribusi Serdik — Konfirmasi Distribusi (/distribusi-serdik)' },
    ],
  },
  {
    group: 'Layanan Petugas / Dosen / Verifikator',
    items: [
      { value: '/staf/data-umum', label: 'Data Peserta Umum (/staf/data-umum)' },
      { value: '/staf/data-kelas', label: 'Data Per Kelas (/staf/data-kelas)' },
      { value: '/staf/kelas-induksi', label: 'Data Kelas Induksi (/staf/kelas-induksi)' },
      { value: '/verifikator', label: 'Verifikator Linieritas (/verifikator)' },
      { value: '/verifikator/rpl', label: 'RPL — Live Penilaian RPL (/verifikator/rpl)' },
      { value: '/verifikator/pra-ukin', label: 'Pra UKIN — Live Verifikasi Pra UKIN (/verifikator/pra-ukin)' },
      { value: '/wali-kelas/grup', label: 'Pembagian Kelas — Live Konfirmasi Walas (/wali-kelas/grup)' },
      { value: '/petugas/distribusi/isi', label: 'Petugas Isi Distribusi Serdik (/petugas/distribusi/isi)' },
      { value: '/petugas/distribusi/monitoring', label: 'Monitoring Distribusi Serdik (/petugas/distribusi/monitoring)' },
    ],
  },
  {
    group: 'Sub-Menu Admin, Live Peserta & Pengaturan',
    items: [
      { value: '/admin', label: 'Semua Proses / Overview Admin (/admin)' },
      { value: '/admin/peserta', label: 'Data Peserta (/admin/peserta)' },
      { value: '/admin/progres-lapor-diri', label: 'Progres Lapor Diri (/admin/progres-lapor-diri)' },
      { value: '/admin/analisis-mahasiswa', label: 'Analisis Mahasiswa (/admin/analisis-mahasiswa)' },
      { value: '/admin/lapor-diri/monitoring', label: 'Lapor Diri — Monitoring (/admin/lapor-diri/monitoring)' },
      { value: '/admin/lapor-diri/sementara', label: 'Lapor Diri — Hasil Sementara (/admin/lapor-diri/sementara)' },
      { value: '/admin/lapor-diri/pengaturan', label: 'Lapor Diri — Pengaturan (/admin/lapor-diri/pengaturan)' },
      { value: '/admin/lapor-diri/live', label: 'Lapor Diri — Live Form Peserta (/admin/lapor-diri/live)' },
      { value: '/admin/verifikasi-lapor-diri', label: 'Verifikasi Linieritas — Data (/admin/verifikasi-lapor-diri)' },
      { value: '/admin/verifikasi-lapor-diri/live', label: 'Verifikasi Linieritas — Live Peserta (/admin/verifikasi-lapor-diri/live)' },
      { value: '/admin/verifikasi-lapor-diri/pengaturan', label: 'Verifikasi Linieritas — Pengaturan (/admin/verifikasi-lapor-diri/pengaturan)' },
      { value: '/admin/rpl/monitoring', label: 'RPL — Monitoring (/admin/rpl/monitoring)' },
      { value: '/admin/rpl/plotting', label: 'RPL — Data & Plotting (/admin/rpl/plotting)' },
      { value: '/admin/rpl/rubrik', label: 'RPL — Rubrik & Nilai (/admin/rpl/rubrik)' },
      { value: '/admin/rpl/live', label: 'RPL — Live Penilaian (/admin/rpl/live)' },
      { value: '/admin/rpl/live-form', label: 'RPL — Live Form RPL (/admin/rpl/live-form)' },
      { value: '/admin/rpl/pengaturan', label: 'RPL — Pengaturan (/admin/rpl/pengaturan)' },
      { value: '/admin/pra-ukin/monitoring', label: 'Pra UKIN — Monitoring (/admin/pra-ukin/monitoring)' },
      { value: '/admin/pra-ukin/plotting', label: 'Pra UKIN — Data & Plotting (/admin/pra-ukin/plotting)' },
      { value: '/admin/pra-ukin/live', label: 'Pra UKIN — Live Verifikasi Pra UKIN (/admin/pra-ukin/live)' },
      { value: '/admin/pra-ukin/live-form', label: 'Pra UKIN — Live Form Pra UKIN (/admin/pra-ukin/live-form)' },
      { value: '/admin/pra-ukin/pengaturan', label: 'Pra UKIN — Pengaturan (/admin/pra-ukin/pengaturan)' },
      { value: '/admin/pembagian-kelas/monitoring', label: 'Pembagian Kelas — Monitoring (/admin/pembagian-kelas/monitoring)' },
      { value: '/admin/pembagian-kelas/plotting', label: 'Pembagian Kelas — Plotting (/admin/pembagian-kelas/plotting)' },
      { value: '/admin/pembagian-kelas/konfirmasi', label: 'Pembagian Kelas — Data Konfirmasi Walas (/admin/pembagian-kelas/konfirmasi)' },
      { value: '/admin/pembagian-kelas/live', label: 'Pembagian Kelas — Live Walas (/admin/pembagian-kelas/live)' },
      { value: '/admin/pembagian-kelas/live-peserta', label: 'Pembagian Kelas — Live Peserta (/admin/pembagian-kelas/live-peserta)' },
      { value: '/admin/pembagian-kelas/pengaturan', label: 'Pembagian Kelas — Pengaturan (/admin/pembagian-kelas/pengaturan)' },
      { value: '/admin/kelas-induksi/monitoring', label: 'Kelas Induksi — Monitoring (/admin/kelas-induksi/monitoring)' },
      { value: '/admin/kelas-induksi/plotting', label: 'Kelas Induksi — Plotting (/admin/kelas-induksi/plotting)' },
      { value: '/admin/kelas-induksi/live', label: 'Kelas Induksi — Live Peserta (/admin/kelas-induksi/live)' },
      { value: '/admin/kelas-induksi/pengaturan', label: 'Kelas Induksi — Pengaturan (/admin/kelas-induksi/pengaturan)' },
      { value: '/admin/verifikasi-identitas/monitoring', label: 'Verifikasi Identitas Serdik — Monitoring (/admin/verifikasi-identitas/monitoring)' },
      { value: '/admin/verifikasi-identitas/live', label: 'Verifikasi Identitas Serdik — Live Form (/admin/verifikasi-identitas/live)' },
      { value: '/admin/verifikasi-identitas/pengaturan', label: 'Verifikasi Identitas Serdik — Pengaturan (/admin/verifikasi-identitas/pengaturan)' },
      { value: '/admin/generate-skl/monitoring', label: 'Generate SKL — Monitoring (/admin/generate-skl/monitoring)' },
      { value: '/admin/generate-skl/live', label: 'Generate SKL — Live Form SKL (/admin/generate-skl/live)' },
      { value: '/admin/generate-skl/pengaturan', label: 'Generate SKL — Pengaturan (/admin/generate-skl/pengaturan)' },
      { value: '/admin/sertifikat-pendidik/data', label: 'Sertifikat Pendidik — Data (/admin/sertifikat-pendidik/data)' },
      { value: '/admin/sertifikat-pendidik/live', label: 'Sertifikat Pendidik — Live Peserta (/admin/sertifikat-pendidik/live)' },
      { value: '/admin/sertifikat-pendidik/pengaturan', label: 'Sertifikat Pendidik — Pengaturan (/admin/sertifikat-pendidik/pengaturan)' },
      { value: '/admin/distribusi-serdik/monitoring', label: 'Distribusi Serdik — Monitoring Distribusi (/admin/distribusi-serdik/monitoring)' },
      { value: '/admin/distribusi-serdik/konfirmasi', label: 'Distribusi Serdik — Live Form Konfirmasi Distribusi (/admin/distribusi-serdik/konfirmasi)' },
      { value: '/admin/distribusi-serdik/isi', label: 'Distribusi Serdik — Isi Distribusi Serdik (/admin/distribusi-serdik/isi)' },
      { value: '/admin/distribusi-serdik/pengaturan', label: 'Distribusi Serdik — Pengaturan Distribusi (/admin/distribusi-serdik/pengaturan)' },
      { value: '/admin/moduls', label: 'Kelola Menu & Modul (/admin/moduls)' },
      { value: '/admin/staff', label: 'Akun & Petugas (/admin/staff)' },
      { value: '/admin/settings', label: 'Pengaturan, Periode & Tema (/admin/settings)' },
      { value: '/admin/backup', label: 'Backup, Restore & Reset (/admin/backup)' },
      { value: '/admin/logs', label: 'Log Update Database (/admin/logs)' },
    ],
  },
];

const ALL_PRESET_URL_VALUES = INTERNAL_URL_GROUPS.flatMap((g) => g.items.map((i) => i.value));

export default function ModuleConfigPage() {
  const { bootstrap, updateModulsLocal } = useConfig();
  const { showToast } = useToast();
  const [roleTab, setRoleTab] = useState('all');
  const [modal, setModal] = useState({ open: false, isNew: false, customUrlMode: false, form: {} });
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [dashForm, setDashForm] = useState({
    statusLayanan: 'Buka',
    countdownTarget: '',
    pesanTutup: '',
  });
  const [savingDash, setSavingDash] = useState(false);

  const dashMod = (bootstrap.moduls || []).find((m) => m.moduleKey === 'dashboard');
  React.useEffect(() => {
    if (dashMod) {
      setDashForm({
        statusLayanan: dashMod.statusLayanan === 'Tutup' ? 'Tutup' : 'Buka',
        countdownTarget: dashMod.countdownTarget || bootstrap.settings?.globalCountdownTarget || '',
        pesanTutup: dashMod.pesanTutup || bootstrap.settings?.globalClosedMessage || '',
      });
    }
  }, [dashMod, bootstrap.settings?.globalCountdownTarget, bootstrap.settings?.globalClosedMessage]);

  const handleSaveGlobalDashboard = async (nextStatus) => {
    setSavingDash(true);
    try {
      const targetStatus = nextStatus || dashForm.statusLayanan;
      const baseDash = dashMod || {
        moduleKey: 'dashboard',
        namaMenu: 'Portal Dashboard',
        iconName: 'LayoutDashboard',
        visibilitas: 'Sembunyikan',
        tipe: 'internal',
        targetUrl: '/dashboard',
        urutan: 0,
        targetRole: 'peserta',
      };
      const res = await callApi('admin.upsertModulConfig', {
        ...baseDash,
        statusLayanan: targetStatus,
        countdownTarget: dashForm.countdownTarget || '',
        pesanTutup: dashForm.pesanTutup || '',
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan status dashboard.');
      updateModulsLocal(res.data);
      await callApi('admin.updateSettings', {
        settings: {
          globalCountdownTarget: dashForm.countdownTarget || '',
          globalClosedMessage: dashForm.pesanTutup || '',
        },
      });
      setDashForm((p) => ({ ...p, statusLayanan: targetStatus }));
      showToast(
        'success',
        targetStatus === 'Tutup'
          ? 'Dashboard dinonaktifkan. Hanya Admin yang dapat masuk melalui /admin.'
          : 'Dashboard diaktifkan untuk seluruh pengguna.'
      );
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui status dashboard.');
    } finally {
      setSavingDash(false);
    }
  };

  const handleResetDefaultModuls = async () => {
    setResetting(true);
    try {
      const res = await callApi('admin.resetDefaultModuls', {});
      if (!res?.ok) throw new Error(res?.message || 'Gagal mereset menu default.');
      updateModulsLocal(res.data || []);
      showToast('success', 'Seluruh daftar menu berhasil dikembalikan ke pengaturan Default.');
      setResetOpen(false);
    } catch (err) {
      showToast('error', err?.message || 'Gagal mereset menu.');
    } finally {
      setResetting(false);
    }
  };

  const openNew = (defaultRole = 'peserta') => {
    setModal({
      open: true,
      isNew: true,
      customUrlMode: false,
      form: {
        moduleKey: '',
        namaMenu: '',
        iconName: 'Link2',
        statusLayanan: 'Buka',
        visibilitas: 'Muncul',
        tipe: 'inline',
        targetUrl: '',
        targetRole: defaultRole === 'staff' ? 'verifikator' : 'peserta',
        pesanTutup: 'Mohon maaf, layanan ini sedang ditutup sementara.',
        urutan: (bootstrap.moduls?.length || 0) + 1,
      },
    });
  };

  const openEdit = (mod) => {
    const isCustom = Boolean(mod.targetUrl && !ALL_PRESET_URL_VALUES.includes(mod.targetUrl));
    setModal({
      open: true,
      isNew: false,
      customUrlMode: isCustom,
      form: { targetRole: mod.targetRole || 'peserta', ...mod },
    });
  };

  const saveModule = async (payload) => {
    setSaving(true);
    try {
      const res = await callApi('admin.upsertModulConfig', payload);
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan konfigurasi modul.');
      updateModulsLocal(res.data);
      showToast('success', `Modul "${payload.namaMenu}" diperbarui & tercatat di Log_Update.`);
      setModal({ open: false, isNew: false, form: {} });
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (moduleKey) => {
    try {
      const res = await callApi('admin.deleteModulConfig', { moduleKey });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menghapus modul.');
      updateModulsLocal(res.data);
      showToast('success', 'Menu tambahan berhasil dihapus.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal menghapus.');
    }
  };

  const rawModuls = bootstrap.moduls || [];
  const allModuls = [];
  const seenKeys = new Set();
  rawModuls.forEach((m) => {
    const k = String(m?.moduleKey || '').trim();
    // Portal Dashboard sudah terpusat di kartu kontrol paling atas
    if (!k || k === 'dashboard' || seenKeys.has(k)) return;
    seenKeys.add(k);
    allModuls.push(m);
  });
  const pesertaModulsCount = allModuls.filter((m) => (m.targetRole || 'peserta') === 'peserta').length;
  const staffModulsCount = allModuls.filter((m) => (m.targetRole || 'peserta') !== 'peserta').length;
  const displayedModuls = allModuls.filter((m) => {
    const tr = m.targetRole || 'peserta';
    if (roleTab === 'peserta') return tr === 'peserta';
    if (roleTab === 'staff') return tr !== 'peserta';
    return true;
  });

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Manajemen Modul &amp; Menu Dinamis</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl gap-1">
            {[
              { id: 'all', label: `Semua (${allModuls.length})` },
              { id: 'peserta', label: `Untuk Peserta (${pesertaModulsCount})` },
              { id: 'staff', label: `Verifikator / Penilai / Dosen (${staffModulsCount})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRoleTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  roleTab === t.id ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Button variant="outline" icon={RotateCcw} onClick={() => setResetOpen(true)}>
            Reset Default Menu
          </Button>
          <Button variant="primary" icon={Plus} onClick={() => openNew(roleTab)}>
            Tambah Modul / Menu
          </Button>
        </div>
      </div>

      <Card
        title="Status Global Dashboard Portal"
        accent={dashForm.statusLayanan === 'Tutup' ? 'orange' : 'emerald'}
        headerRight={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={dashForm.statusLayanan === 'Tutup' ? 'danger' : 'success'}>
              {dashForm.statusLayanan === 'Tutup' ? 'Non-Aktif' : 'Aktif'}
            </Badge>
            <Button
              type="button"
              variant={dashForm.statusLayanan === 'Tutup' ? 'emerald' : 'danger'}
              size="sm"
              icon={Power}
              loading={savingDash}
              onClick={() => handleSaveGlobalDashboard(dashForm.statusLayanan === 'Tutup' ? 'Buka' : 'Tutup')}
            >
              {dashForm.statusLayanan === 'Tutup' ? 'Aktifkan Dashboard' : 'Non-Aktifkan Dashboard'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="Status Dashboard">
              <Select
                value={dashForm.statusLayanan}
                onChange={(e) => setDashForm((p) => ({ ...p, statusLayanan: e.target.value }))}
              >
                <option value="Buka">Aktif (Semua Pengguna Bisa Masuk)</option>
                <option value="Tutup">Non-Aktif (Ditutup Semua — Admin via /admin)</option>
              </Select>
            </FormField>
            <FormField label="Countdown Pembukaan (Opsional)">
              <Input
                type="datetime-local"
                value={dashForm.countdownTarget}
                onChange={(e) => setDashForm((p) => ({ ...p, countdownTarget: e.target.value }))}
              />
            </FormField>
          </div>
          <FormField label="Catatan">
            <Textarea
              rows={2}
              value={dashForm.pesanTutup}
              onChange={(e) => setDashForm((p) => ({ ...p, pesanTutup: e.target.value }))}
              placeholder="Catatan informasi saat dashboard ditutup..."
            />
          </FormField>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-xs text-slate-500">
              Saat <strong>Non-Aktif</strong>, peserta &amp; seluruh petugas melihat layar informasi saja (tanpa tombol). Admin tetap dapat login di <code>/admin</code>.
            </p>
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={savingDash}
              onClick={() => handleSaveGlobalDashboard(dashForm.statusLayanan)}
            >
              Simpan Status &amp; Catatan
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {displayedModuls.map((mod) => {
          const Icon = resolveIcon(mod.iconName);
          const isOpen = mod.statusLayanan === 'Buka';
          const isFormClosed = mod.statusLayanan === 'Tutup Form';
          const isCore = CORE_KEYS.includes(mod.moduleKey);
          const isFormCapable = ['lapor-diri', 'rpl', 'pra-ukin', 'verifikasi-identitas'].includes(mod.moduleKey);
          const tr = mod.targetRole || 'peserta';
          const roleMeta = TARGET_ROLE_BADGE[tr] || TARGET_ROLE_BADGE.peserta;
          return (
            <Card
              key={mod.moduleKey}
              className="flex flex-col h-full"
              bodyClassName="p-5 flex-1 flex flex-col justify-between gap-3"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-slate-900 truncate">{mod.namaMenu}</h3>
                      <p className="text-xs text-slate-500 truncate">
                        Key: <code>{mod.moduleKey}</code> • Tipe: <strong>{mod.tipe}</strong> • Urutan: {mod.urutan}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
                    <Badge tone={roleMeta.tone}>{roleMeta.label}</Badge>
                    <Badge tone={isOpen ? 'success' : isFormClosed ? 'warning' : 'danger'}>
                      {isFormClosed ? 'Tutup Form' : mod.statusLayanan}
                    </Badge>
                    <Badge tone="neutral">{mod.visibilitas}</Badge>
                  </div>
                </div>

                <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-1">
                  <span className="block"><strong>Pesan jika tutup:</strong> {mod.pesanTutup || '-'}</span>
                  {mod.countdownTarget && (
                    <span className="block text-amber-700 font-semibold">
                      Countdown buka: {mod.countdownTarget.replace('T', ' ')}
                    </span>
                  )}
                  {mod.moduleKey === 'distribusi-serdik' && (
                    <span className="block text-blue-700 font-semibold">
                      Sinkron 2 arah dengan Pengaturan Distribusi Serdik (Buka/Tutup Konfirmasi Distribusi peserta).
                    </span>
                  )}
                  {(mod.moduleKey === 'lapor-diri' ||
                    mod.moduleKey === 'rpl' ||
                    mod.moduleKey === 'pra-ukin' ||
                    mod.moduleKey === 'verifikasi-lapor-diri' ||
                    mod.moduleKey === 'pembagian-kelas' ||
                    mod.moduleKey === 'kelas-induksi' ||
                    mod.moduleKey === 'verifikasi-identitas' ||
                    mod.moduleKey === 'generate-skl' ||
                    mod.moduleKey === 'sertifikat-pendidik') && (
                    <span className="block text-blue-700 font-semibold">
                      Sinkron 2 arah dengan sub-menu Pengaturan {mod.namaMenu}.
                    </span>
                  )}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 flex-wrap">
                {isFormCapable ? (
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      variant={isOpen ? 'emerald' : 'outline'}
                      size="sm"
                      onClick={() => saveModule({ ...mod, statusLayanan: 'Buka' })}
                    >
                      Buka
                    </Button>
                    <Button
                      variant={isFormClosed ? 'orange' : 'outline'}
                      size="sm"
                      onClick={() => saveModule({ ...mod, statusLayanan: 'Tutup Form' })}
                    >
                      Tutup Form
                    </Button>
                    <Button
                      variant={mod.statusLayanan === 'Tutup' ? 'danger' : 'outline'}
                      size="sm"
                      onClick={() => saveModule({ ...mod, statusLayanan: 'Tutup' })}
                    >
                      Tutup Akses
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant={isOpen ? 'danger' : 'emerald'}
                    size="sm"
                    icon={Power}
                    onClick={() =>
                      saveModule({
                        ...mod,
                        statusLayanan: isOpen ? 'Tutup' : 'Buka',
                      })
                    }
                  >
                    {isOpen ? 'Non-Aktifkan (Tutup)' : 'Aktifkan (Buka)'}
                  </Button>
                )}
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" icon={Edit2} onClick={() => openEdit(mod)}>
                    Edit
                  </Button>
                  {!isCore && (
                    <Button variant="outline" size="sm" icon={Trash2} onClick={() => handleDelete(mod.moduleKey)}>
                      Hapus
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, isNew: false, form: {} })}
        title={modal.isNew ? 'Tambah Modul / Menu Baru' : `Edit Modul: ${modal.form.namaMenu}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setModal({ open: false, isNew: false, form: {} })}>
              Batal
            </Button>
            <Button variant="primary" loading={saving} onClick={() => saveModule(modal.form)}>
              Simpan Modul
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Module Key (unik, tanpa spasi)" required>
            <Input
              disabled={!modal.isNew}
              value={modal.form.moduleKey || ''}
              placeholder="contoh: hasil-verifikasi"
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, moduleKey: e.target.value } }))}
            />
          </FormField>
          <FormField label="Nama Menu di Sidebar" required>
            <Input
              value={modal.form.namaMenu || ''}
              placeholder="Contoh: Hasil Verifikasi"
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, namaMenu: e.target.value } }))}
            />
          </FormField>
          <FormField label="Target Peran Menu (Peserta / Petugas)" className="sm:col-span-2">
            <Select
              value={modal.form.targetRole || 'peserta'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, targetRole: e.target.value } }))}
            >
              {TARGET_ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Ikon (Lucide)">
            <Select
              value={modal.form.iconName || 'Link2'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, iconName: e.target.value } }))}
            >
              {AVAILABLE_ICON_NAMES.map((ic) => (
                <option key={ic} value={ic}>{ic}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Tipe Buka">
            <Select
              disabled={!modal.isNew && CORE_KEYS.includes(modal.form.moduleKey)}
              value={modal.form.tipe || 'inline'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, tipe: e.target.value } }))}
            >
              <option value="internal">Internal React Module</option>
              <option value="inline">Inline Frame (di Dashboard)</option>
              <option value="tab">Tab Baru Browser</option>
            </Select>
          </FormField>
          <FormField label="Status Layanan">
            <Select
              value={modal.form.statusLayanan || 'Buka'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, statusLayanan: e.target.value } }))}
            >
              <option value="Buka">Buka (Aktif)</option>
              {['lapor-diri', 'rpl', 'pra-ukin'].includes(modal.form.moduleKey) && (
                <option value="Tutup Form">Tutup Form — Tampilkan Hasil Isian Saja</option>
              )}
              <option value="Tutup">Tutup Akses (Non-Aktif Penuh)</option>
            </Select>
          </FormField>
          <FormField label="Visibilitas Sidebar">
            <Select
              value={modal.form.visibilitas || 'Muncul'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, visibilitas: e.target.value } }))}
            >
              <option value="Muncul">Muncul</option>
              <option value="Sembunyikan">Sembunyikan</option>
            </Select>
          </FormField>
          <FormField
            label="URL Tujuan (Pilih Sub-Menu Portal atau URL Eksternal)"
            className="sm:col-span-2"
            hint="Pilih salah satu sub-menu internal yang sudah tersedia, atau pilih Lainnya untuk mengetik URL kustom / link eksternal."
          >
            <div className="space-y-2">
              <Select
                value={
                  modal.customUrlMode || (modal.form.targetUrl && !ALL_PRESET_URL_VALUES.includes(modal.form.targetUrl))
                    ? '__custom__'
                    : (modal.form.targetUrl || '')
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__custom__') {
                    setModal((p) => ({
                      ...p,
                      customUrlMode: true,
                      form: {
                        ...p.form,
                        targetUrl: ALL_PRESET_URL_VALUES.includes(p.form.targetUrl) ? '' : (p.form.targetUrl || ''),
                      },
                    }));
                  } else {
                    setModal((p) => ({
                      ...p,
                      customUrlMode: false,
                      form: {
                        ...p.form,
                        targetUrl: val,
                      },
                    }));
                  }
                }}
              >
                <option value="">-- Tidak diset / Default Modul Key --</option>
                {INTERNAL_URL_GROUPS.map((grp) => (
                  <optgroup key={grp.group} label={grp.group}>
                    {grp.items.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
                <option value="__custom__">Lainnya / Input URL Eksternal Manual (https://...)</option>
              </Select>
              {(modal.customUrlMode || (modal.form.targetUrl && !ALL_PRESET_URL_VALUES.includes(modal.form.targetUrl))) && (
                <Input
                  value={modal.form.targetUrl || ''}
                  placeholder="https://... atau /rute-kustom"
                  onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, targetUrl: e.target.value } }))}
                />
              )}
            </div>
          </FormField>
          <FormField label="Urutan Tampil">
            <Input
              type="number"
              value={modal.form.urutan ?? 1}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, urutan: Number(e.target.value) } }))}
            />
          </FormField>
          <FormField label="Target Countdown Pembukaan (opsional)">
            <Input
              type="datetime-local"
              value={modal.form.countdownTarget || ''}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, countdownTarget: e.target.value } }))}
            />
          </FormField>
          <FormField label="Pesan Redaksi Jika Ditutup" className="sm:col-span-2">
            <Textarea
              value={modal.form.pesanTutup || ''}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, pesanTutup: e.target.value } }))}
            />
          </FormField>
        </div>
      </Modal>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset Daftar Menu ke Pengaturan Default?"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetOpen(false)}>Batal</Button>
            <Button variant="danger" loading={resetting} onClick={handleResetDefaultModuls}>
              Ya, Reset Default Menu
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 leading-relaxed">
          Seluruh isi sheet <strong>Modul_Config</strong> akan dikembalikan ke daftar menu bawaan sistem (10 menu Peserta + 6 menu Dosen / Wali Kelas / Verifikator / Petugas). Data peserta, Lapor Diri, RPL, Pra UKIN, Verifikasi Identitas, dan SKL <strong>tidak akan berubah</strong>.
        </p>
      </Modal>
    </PageTransition>
  );
}
