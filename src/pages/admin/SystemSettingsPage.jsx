import React, { useEffect, useState } from 'react';
import { Archive, CalendarRange, CheckCircle2, Clock, Code2, Copy, Download, Eye, Image, Lock, Palette, Plus, Power, Save } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { THEME_PRESETS, useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { clearMonitoringCache } from '../../services/monitoringStore';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import PageTransition from '../../components/ui/PageTransition';
import { FormField, Input, Select, Textarea } from '../../components/ui/Input';
import ClosedServiceView from '../../components/shared/ClosedServiceView';

const BG_GRADIENTS = [
  { label: 'Navy Teal Ocean', value: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 52%, #0f766e 100%)' },
  { label: 'Emerald UIN Forest', value: 'linear-gradient(135deg, #022c22 0%, #065f46 50%, #0e7490 100%)' },
  { label: 'Midnight Indigo Gold', value: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 55%, #b45309 100%)' },
  { label: 'Deep Crimson Dusk', value: 'linear-gradient(135deg, #4c0519 0%, #881337 55%, #334155 100%)' },
];

export default function SystemSettingsPage() {
  const { devPreviewMode, enableDevPreview, disableDevPreview } = useAuth();
  const {
    bootstrap,
    updateSettingsLocal,
    updateModulsLocal,
    periodState,
    refreshPeriods,
    applyPeriodState,
    selectPeriod,
    refreshBootstrap,
  } = useConfig();
  const { showToast } = useToast();

  // Manajemen Periode Modal & Backup Checklist state
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [newPeriodForm, setNewPeriodForm] = useState({
    namaPeriode: '',
    tahun: String(new Date().getFullYear()),
    keterangan: '',
  });
  const [checkedPeriodIds, setCheckedPeriodIds] = useState([]);
  const [backupFileName, setBackupFileName] = useState('');
  const [downloadingPeriodBackup, setDownloadingPeriodBackup] = useState(false);
  const [creatingPeriod, setCreatingPeriod] = useState(false);

  const allAvailablePeriods = [
    ...(periodState?.activePeriod ? [periodState.activePeriod] : []),
    ...(periodState?.periods || []),
  ];

  const openNewPeriodModal = () => {
    setNewPeriodForm({
      namaPeriode: '',
      tahun: String(new Date().getFullYear()),
      keterangan: '',
    });
    setCheckedPeriodIds(allAvailablePeriods.map((p) => p.periodId));
    setBackupFileName('');
    setPeriodModalOpen(true);
  };

  const togglePeriodCheck = (pid) => {
    setCheckedPeriodIds((prev) =>
      prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]
    );
    setBackupFileName('');
  };

  const downloadPeriodsJson = async (targetIds, labelPrefix = 'Backup_Periode_PPG') => {
    if (!targetIds.length) {
      showToast('error', 'Pilih minimal 1 periode untuk dibackup.');
      return null;
    }
    setDownloadingPeriodBackup(true);
    try {
      const res = await callApi('admin.exportMultiPeriodBackup', { periodIds: targetIds });
      if (!res?.ok || !res.data) {
        throw new Error(res?.message || 'Gagal mengambil data backup periode.');
      }
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const fname = `${labelPrefix}_${targetIds.length}Periode_${stamp}.json`;
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('success', `Backup ${targetIds.length} periode (${fname}) berhasil diunduh.`);
      return fname;
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengunduh backup periode.');
      return null;
    } finally {
      setDownloadingPeriodBackup(false);
    }
  };

  const handleDownloadPeriodChecklist = async () => {
    const fname = await downloadPeriodsJson(checkedPeriodIds, 'Backup_MultiPeriode_PPG');
    if (fname) setBackupFileName(fname);
  };

  const handleCreateNewPeriod = async (e) => {
    e.preventDefault();
    if (!newPeriodForm.namaPeriode.trim()) {
      showToast('error', 'Nama periode baru wajib diisi.');
      return;
    }
    if (!backupFileName || !checkedPeriodIds.length) {
      showToast('error', 'Wajib mencentang & mengunduh file backup periode terlebih dahulu.');
      return;
    }
    setCreatingPeriod(true);
    try {
      const res = await callApi('admin.createPeriod', {
        namaPeriode: newPeriodForm.namaPeriode.trim(),
        tahun: newPeriodForm.tahun.trim() || String(new Date().getFullYear()),
        keterangan: newPeriodForm.keterangan.trim(),
        backupFileName,
        backedUpPeriodIds: checkedPeriodIds,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal membuat periode baru.');
      applyPeriodState(res.data);
      clearMonitoringCache();
      selectPeriod('');
      await refreshBootstrap();
      await refreshPeriods();
      setPeriodModalOpen(false);
      showToast('success', `Periode baru "${newPeriodForm.namaPeriode.trim()}" aktif! Periode sebelumnya tetap tersimpan di Arsip.`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal membuat periode baru.');
    } finally {
      setCreatingPeriod(false);
    }
  };
  const [form, setForm] = useState({
    namaBatch: '',
    portalLogoUrl: '',
    portalBgUrl: '',
    templatePakta: '',
    contohFoto: '',
    pesanSambutan: '',
    globalClosedTitle: '',
    globalClosedMessage: '',
    globalCountdownTarget: '',
    globalCountdownLabel: '',
    closedBgType: 'gradient',
    closedBgGradient: BG_GRADIENTS[0].value,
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
  });
  const [saving, setSaving] = useState(false);
  const [togglingGlobal, setTogglingGlobal] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const dashMod = (bootstrap.moduls || []).find((m) => m.moduleKey === 'dashboard');
  const isGlobalOpen = !dashMod || dashMod.statusLayanan !== 'Tutup';

  useEffect(() => {
    if (bootstrap.settings) {
      setForm({
        namaBatch: bootstrap.settings.namaBatch || '',
        portalLogoUrl: bootstrap.settings.portalLogoUrl || '',
        portalBgUrl: bootstrap.settings.portalBgUrl || '',
        templatePakta: bootstrap.settings.templatePakta || '',
        contohFoto: bootstrap.settings.contohFoto || '',
        pesanSambutan: bootstrap.settings.pesanSambutan || '',
        globalClosedTitle: bootstrap.settings.globalClosedTitle || 'Portal PPG Sedang Ditutup Sementara',
        globalClosedMessage: bootstrap.settings.globalClosedMessage || '',
        globalCountdownTarget: bootstrap.settings.globalCountdownTarget || '',
        globalCountdownLabel: bootstrap.settings.globalCountdownLabel || 'Portal Dibuka Kembali Dalam',
        closedBgType: bootstrap.settings.closedBgType || 'gradient',
        closedBgGradient: bootstrap.settings.closedBgGradient || BG_GRADIENTS[0].value,
        closedBgColor: bootstrap.settings.closedBgColor || '#0f172a',
        closedBgImage: bootstrap.settings.closedBgImage || '',
        closedBgOverlay: bootstrap.settings.closedBgOverlay ?? 0.65,
        themePreset: bootstrap.settings.themePreset || 'royal-blue',
        themePrimary: bootstrap.settings.themePrimary || '#1d4ed8',
        themePrimaryHover: bootstrap.settings.themePrimaryHover || '#1e40af',
        themeSidebar: bootstrap.settings.themeSidebar || '#1e3a8a',
        themeHeaderFrom: bootstrap.settings.themeHeaderFrom || '#1e3a8a',
        themeHeaderTo: bootstrap.settings.themeHeaderTo || '#2563eb',
        themeAccent: bootstrap.settings.themeAccent || '#0f766e',
        themeSurface: bootstrap.settings.themeSurface || '#f1f5f9',
      });
    }
  }, [bootstrap.settings]);

  const applyPreset = (preset) => {
    const patch = {
      themePreset: preset.id,
      themePrimary: preset.primary,
      themePrimaryHover: preset.primaryHover,
      themeSidebar: preset.sidebar,
      themeHeaderFrom: preset.headerFrom,
      themeHeaderTo: preset.headerTo,
      themeAccent: preset.accent,
      themeSurface: preset.surface,
    };
    setForm((p) => ({ ...p, ...patch }));
    updateSettingsLocal(patch);
  };

  const handleUploadLogo = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 1024 * 1024) {
      showToast('error', 'Ukuran file logo/favicon maksimal 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setForm((p) => ({ ...p, portalLogoUrl: dataUrl }));
      updateSettingsLocal({ portalLogoUrl: dataUrl });
      showToast('success', 'Logo & favicon diperbarui (klik Simpan Semua Pengaturan untuk menyimpan permanen).');
    };
    reader.readAsDataURL(f);
  };

  const handleUploadPortalBg = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      showToast('error', 'Ukuran gambar background maksimal 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setForm((p) => ({ ...p, portalBgUrl: dataUrl, closedBgImage: dataUrl, closedBgType: 'image' }));
      updateSettingsLocal({ portalBgUrl: dataUrl, closedBgImage: dataUrl, closedBgType: 'image' });
      showToast('success', 'Background portal diperbarui (klik Simpan Semua Pengaturan untuk menyimpan permanen).');
    };
    reader.readAsDataURL(f);
  };

  const handleUploadBgImage = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      showToast('error', 'Ukuran gambar background maksimal 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((p) => ({ ...p, closedBgType: 'image', closedBgImage: String(reader.result || '') }));
      showToast('success', 'Gambar background dimuat. Jangan lupa simpan pengaturan.');
    };
    reader.readAsDataURL(f);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await callApi('admin.updateSettings', { settings: form });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan pengaturan.');
      updateSettingsLocal(form);
      showToast('success', 'Pengaturan sistem & countdown disimpan & tercatat di Log_Update.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleGlobalPortal = async () => {
    if (!dashMod) return;
    setTogglingGlobal(true);
    try {
      const nextStatus = isGlobalOpen ? 'Tutup' : 'Buka';
      const res = await callApi('admin.upsertModulConfig', {
        ...dashMod,
        statusLayanan: nextStatus,
        pesanTutup: form.globalClosedMessage || dashMod.pesanTutup,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal mengubah status portal global.');
      updateModulsLocal(res.data);
      showToast('success', `Status Portal Utama diubah menjadi: ${nextStatus}`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengubah status portal.');
    } finally {
      setTogglingGlobal(false);
    }
  };

  const devUrl = typeof window !== 'undefined' ? `${window.location.origin}/?dev=1` : '/?dev=1';

  return (
    <PageTransition className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Pengaturan Portal, Countdown &amp; Mode Dev</h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Kelola aset publik, status buka/tutup portal global, redaksi penutupan + countdown, serta akses Mode Dev untuk programmer.
        </p>
      </div>

      <StatusBanner tone="info" title="Koneksi Backend Apps Script Tertanam di Server">
        <div className="flex items-center gap-2 text-xs mt-1">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Endpoint Google Apps Script dan Spreadsheet ID tertanam langsung di konfigurasi Cloudflare Worker &amp; Script Properties server (tidak dimasukkan lewat frontend).
          </span>
        </div>
      </StatusBanner>

      {/* Manajemen & Pengaturan Periode Akademik */}
      <Card
        title="Pengaturan Periode Akademik & Arsip Data"
        icon={CalendarRange}
        accent="blue"
        headerRight={
          <Button variant="primary" size="sm" icon={Plus} onClick={openNewPeriodModal}>
            Buat Periode Baru
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone="success">Periode Aktif Saat Ini</Badge>
                <span className="text-xs font-mono text-slate-500">{periodState?.activePeriod?.periodId || 'PER-1'}</span>
              </div>
              <h4 className="text-base font-extrabold text-slate-900 mt-1">
                {periodState?.activePeriod?.namaPeriode || form.namaBatch || 'PPG Daljab Batch 1 Tahun 2026'}
              </h4>
              <p className="text-xs text-slate-600">
                Tahun: <strong>{periodState?.activePeriod?.tahun || new Date().getFullYear()}</strong> · Total arsip periode sebelumnya:{' '}
                <strong>{periodState?.periods?.length || 0} periode</strong>
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={Download}
              loading={downloadingPeriodBackup}
              onClick={() => downloadPeriodsJson([periodState?.activePeriod?.periodId || 'PER-1'], 'Backup_Periode_Aktif')}
            >
              Backup Periode Aktif
            </Button>
          </div>

          {(periodState?.periods || []).length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Archive className="w-3.5 h-3.5 text-indigo-600" />
                Daftar Arsip Periode Sebelumnya (Tetap Dapat Dilihat di Dropdown Portal Admin):
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {periodState.periods.map((per) => (
                  <div
                    key={per.periodId}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-slate-900 truncate">{per.namaPeriode}</strong>
                        <Badge tone="neutral">Arsip {per.tahun}</Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Peserta: {per.counts?.peserta ?? '-'} · Lapor Diri: {per.counts?.laporDiri ?? '-'} · RPL: {per.counts?.rpl ?? '-'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Eye}
                        onClick={() => {
                          clearMonitoringCache();
                          selectPeriod(per.periodId);
                          showToast('info', `Menampilkan data Arsip Periode "${per.namaPeriode}". Gunakan dropdown Portal Admin untuk kembali.`);
                        }}
                      >
                        Lihat Data
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Download}
                        onClick={() => downloadPeriodsJson([per.periodId], `Backup_Arsip_${per.periodId}`)}
                      >
                        Unduh Backup
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Belum ada arsip periode sebelumnya. Saat membuat periode baru, seluruh data periode aktif saat ini otomatis diarsipkan agar tetap bisa dilihat melalui dropdown di bawah tulisan <strong>PORTAL ADMIN</strong>.
            </p>
          )}
        </div>
      </Card>

      {/* Portal Global & Mode Dev Alternatif Programmer */}
      <Card
        title="Kontrol Portal Global & Alternatif Mode Dev (Programmer)"
        icon={Code2}
        accent="orange"
        headerRight={<Badge tone={isGlobalOpen ? 'success' : 'danger'}>Portal: {isGlobalOpen ? 'BUKA' : 'TUTUP'}</Badge>}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-bold text-slate-800">1. Gerbang Portal Peserta:</p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Saat berstatus <strong>TUTUP</strong>, peserta tidak dapat login dan melihat layar <strong>Countdown &amp; Redaksi Penutupan</strong>. Admin, Wali Kelas, &amp; Verifikator tetap bisa login seperti biasa.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={isGlobalOpen ? 'danger' : 'emerald'}
                size="sm"
                icon={Power}
                loading={togglingGlobal}
                onClick={handleToggleGlobalPortal}
              >
                {isGlobalOpen ? 'Tutup Portal Peserta' : 'Buka Portal Peserta'}
              </Button>
              <Button variant="outline" size="sm" icon={Eye} onClick={() => setPreviewOpen(true)}>
                Pratinjau Countdown
              </Button>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-amber-950">2. Alternatif Mode Dev / Staging:</p>
              <Badge tone={devPreviewMode ? 'warning' : 'neutral'}>
                {devPreviewMode ? 'Mode Dev: AKTIF' : 'Mode Dev: Non-Aktif'}
              </Badge>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              Aktifkan Mode Dev agar programmer dapat menguji tampilan live (mengabaikan status <em>Tutup</em> global &amp; sub-menu) sebelum dibuka ke peserta.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={devPreviewMode ? 'secondary' : 'orange'}
                size="sm"
                icon={Code2}
                onClick={() => {
                  if (devPreviewMode) {
                    disableDevPreview();
                    showToast('info', 'Mode Dev dinonaktifkan.');
                  } else {
                    enableDevPreview();
                    showToast('success', 'Mode Dev aktif — seluruh menu Tutup dapat diuji di browser ini.');
                  }
                }}
              >
                {devPreviewMode ? 'Nonaktifkan Mode Dev' : 'Aktifkan Mode Dev'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={Copy}
                onClick={() => {
                  navigator.clipboard?.writeText(devUrl);
                  showToast('success', `Link Dev disalin: ${devUrl}`);
                }}
              >
                Salin URL ?dev=1
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Tema & Keseragaman Warna Aplikasi */}
        <Card title="Seragam Warna & Tema Aplikasi (Dinamis)" icon={Palette} bodyClassName="p-6 space-y-4">
          <p className="text-xs text-slate-600">
            Pilih preset tema atau atur warna kustom agar seluruh header, sidebar, tombol, dan modul layanan menggunakan identitas warna yang seragam.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {THEME_PRESETS.map((preset) => {
              const active = form.themePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 ${
                    active ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/15' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span className="w-7 h-7 rounded-lg shrink-0 shadow-sm" style={{ background: `linear-gradient(135deg, ${preset.headerFrom}, ${preset.accent})` }} />
                  <span className="text-xs font-bold text-slate-800 leading-tight">{preset.name}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {[
              { key: 'themePrimary', label: 'Warna Utama' },
              { key: 'themeSidebar', label: 'Warna Sidebar' },
              { key: 'themeHeaderTo', label: 'Gradasi Header' },
              { key: 'themeAccent', label: 'Warna Aksen' },
            ].map((item) => (
              <label key={item.key} className="block p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                <span className="font-bold text-slate-700 block mb-1.5">{item.label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form[item.key]}
                    onChange={(e) => {
                      const val = e.target.value;
                      const patch = { [item.key]: val, themePreset: 'custom' };
                      if (item.key === 'themePrimary') patch.themeHeaderFrom = val;
                      setForm((p) => ({ ...p, ...patch }));
                      updateSettingsLocal(patch);
                    }}
                    className="w-8 h-7 rounded border border-slate-300 cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-slate-600 uppercase">{form[item.key]}</span>
                </div>
              </label>
            ))}
          </div>
        </Card>

        <Card title="Redaksi Penutupan & Countdown Full Layar" icon={Clock} bodyClassName="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Judul Layar Penutupan Global">
              <Input
                value={form.globalClosedTitle}
                onChange={(e) => setForm((p) => ({ ...p, globalClosedTitle: e.target.value }))}
                placeholder="Portal PPG Sedang Ditutup Sementara"
              />
            </FormField>
            <FormField label="Label Hitung Mundur">
              <Input
                value={form.globalCountdownLabel}
                onChange={(e) => setForm((p) => ({ ...p, globalCountdownLabel: e.target.value }))}
                placeholder="Portal Dibuka Kembali Dalam"
              />
            </FormField>
            <FormField label="Target Waktu Pembukaan (Countdown — opsional)" className="md:col-span-2">
              <Input
                type="datetime-local"
                value={form.globalCountdownTarget}
                onChange={(e) => setForm((p) => ({ ...p, globalCountdownTarget: e.target.value }))}
              />
            </FormField>
            <FormField label="Redaksi Pesan Saat Portal Ditutup" className="md:col-span-2">
              <Textarea
                rows={3}
                value={form.globalClosedMessage}
                onChange={(e) => setForm((p) => ({ ...p, globalClosedMessage: e.target.value }))}
                placeholder="Tuliskan informasi jadwal pembukaan atau kontak layanan..."
              />
            </FormField>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Image className="w-4 h-4 text-slate-500" /> Pengaturan Background Layar Penutupan (Full Layar)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <FormField label="Jenis Background">
                <Select
                  value={form.closedBgType}
                  onChange={(e) => setForm((p) => ({ ...p, closedBgType: e.target.value }))}
                >
                  <option value="gradient">Gradasi Warna</option>
                  <option value="solid">Warna Solid</option>
                  <option value="image">Gambar / Foto (URL atau Upload)</option>
                </Select>
              </FormField>
              {form.closedBgType === 'gradient' && (
                <FormField label="Pilihan Gradasi" className="md:col-span-2">
                  <Select
                    value={form.closedBgGradient}
                    onChange={(e) => setForm((p) => ({ ...p, closedBgGradient: e.target.value }))}
                  >
                    {BG_GRADIENTS.map((g) => (
                      <option key={g.label} value={g.value}>{g.label}</option>
                    ))}
                  </Select>
                </FormField>
              )}
              {form.closedBgType === 'solid' && (
                <FormField label="Warna Solid" className="md:col-span-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.closedBgColor}
                      onChange={(e) => setForm((p) => ({ ...p, closedBgColor: e.target.value }))}
                      className="w-[42px] h-[42px] rounded-xl border border-slate-300 cursor-pointer shrink-0"
                    />
                    <Input
                      value={form.closedBgColor}
                      onChange={(e) => setForm((p) => ({ ...p, closedBgColor: e.target.value }))}
                    />
                  </div>
                </FormField>
              )}
              {form.closedBgType === 'image' && (
                <FormField label="URL Gambar atau Unggah Lokal (Maks 2MB)" className="md:col-span-2">
                  <div className="flex gap-2">
                    <Input
                      value={form.closedBgImage}
                      placeholder="https://... atau klik Unggah Gambar"
                      onChange={(e) => setForm((p) => ({ ...p, closedBgImage: e.target.value }))}
                    />
                    <label className="min-h-[42px] inline-flex items-center px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold cursor-pointer shrink-0 hover:bg-slate-50">
                      Unggah
                      <input type="file" accept="image/*" className="hidden" onChange={handleUploadBgImage} />
                    </label>
                  </div>
                </FormField>
              )}
            </div>
            <FormField label={`Kegelapan Lapisan Overlay (${Math.round(Number(form.closedBgOverlay) * 100)}%)`}>
              <input
                type="range"
                min="0.2"
                max="0.85"
                step="0.05"
                value={form.closedBgOverlay}
                onChange={(e) => setForm((p) => ({ ...p, closedBgOverlay: Number(e.target.value) }))}
                className="w-full"
              />
            </FormField>
          </div>
        </Card>

        <Card title="Konfigurasi Aset, Logo & Favicon Portal" bodyClassName="p-6 space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              {form.portalLogoUrl ? (
                <img src={form.portalLogoUrl} alt="Logo Portal" className="w-full h-full object-contain p-1" />
              ) : (
                <span className="font-extrabold text-sm ppg-text-primary">PPG</span>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <FormField label="Custom Logo & Favicon Tab Browser (URL atau Unggah PNG/SVG/ICO Maks 1MB)">
                <div className="flex flex-wrap gap-2">
                  <Input
                    value={form.portalLogoUrl}
                    placeholder="https://... atau unggah gambar"
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((p) => ({ ...p, portalLogoUrl: val }));
                      updateSettingsLocal({ portalLogoUrl: val });
                    }}
                    className="flex-1 min-w-[200px]"
                  />
                  <label className="min-h-[42px] inline-flex items-center px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold cursor-pointer hover:bg-slate-100">
                    Unggah Logo
                    <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/x-icon,image/webp" className="hidden" onChange={handleUploadLogo} />
                  </label>
                  {form.portalLogoUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setForm((p) => ({ ...p, portalLogoUrl: '' }));
                        updateSettingsLocal({ portalLogoUrl: '' });
                      }}
                    >
                      Reset
                    </Button>
                  )}
                </div>
              </FormField>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-24 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              {form.portalBgUrl ? (
                <img src={form.portalBgUrl} alt="Background Portal" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[10px] font-bold text-slate-400">Default</span>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <FormField label="Background Portal (Tampil di Semua Layar Termasuk Countdown & Login — Maks 2MB)">
                <div className="flex flex-wrap gap-2">
                  <Input
                    value={form.portalBgUrl}
                    placeholder="https://... atau unggah gambar background"
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((p) => ({ ...p, portalBgUrl: val, closedBgImage: val, ...(val ? { closedBgType: 'image' } : {}) }));
                      updateSettingsLocal({ portalBgUrl: val, closedBgImage: val, ...(val ? { closedBgType: 'image' } : {}) });
                    }}
                    className="flex-1 min-w-[200px]"
                  />
                  <label className="min-h-[42px] inline-flex items-center px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold cursor-pointer hover:bg-slate-100">
                    Unggah Background
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleUploadPortalBg} />
                  </label>
                  {form.portalBgUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setForm((p) => ({ ...p, portalBgUrl: '', closedBgImage: '', closedBgType: 'gradient' }));
                        updateSettingsLocal({ portalBgUrl: '', closedBgImage: '', closedBgType: 'gradient' });
                      }}
                    >
                      Reset
                    </Button>
                  )}
                </div>
              </FormField>
            </div>
          </div>

          <FormField label="Nama Batch / Angkatan Aktif">
            <Input
              value={form.namaBatch}
              onChange={(e) => setForm((p) => ({ ...p, namaBatch: e.target.value }))}
            />
          </FormField>
          <FormField label="URL Template Pakta Integritas (Lapor Diri)">
            <Input
              type="url"
              value={form.templatePakta}
              onChange={(e) => setForm((p) => ({ ...p, templatePakta: e.target.value }))}
            />
          </FormField>
          <FormField label="URL Gambar Contoh Pas Foto 4x6 (Lapor Diri)">
            <Input
              type="url"
              value={form.contohFoto}
              onChange={(e) => setForm((p) => ({ ...p, contohFoto: e.target.value }))}
            />
          </FormField>
          <FormField label="Pesan Sambutan Portal">
            <Input
              value={form.pesanSambutan}
              onChange={(e) => setForm((p) => ({ ...p, pesanSambutan: e.target.value }))}
            />
          </FormField>
          <Button type="submit" variant="primary" loading={saving} icon={Save}>
            Simpan Semua Pengaturan
          </Button>
        </Card>
      </form>

      {/* Preview Layar Countdown Fullscreen */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Pratinjau Layar Penutupan & Countdown"
        size="xl"
      >
        <ClosedServiceView
          fullScreen={false}
          compact={true}
          bgOverride={form}
          title={form.globalClosedTitle || 'Portal PPG Sedang Ditutup Sementara'}
          message={form.globalClosedMessage}
          countdownTarget={form.globalCountdownTarget}
          countdownLabel={form.globalCountdownLabel || 'Portal Dibuka Kembali Dalam'}
        />
      </Modal>

      {/* Modal Pembuatan Periode Baru (Wajib Ceklis & Download Backup Periode) */}
      <Modal
        open={periodModalOpen}
        onClose={() => setPeriodModalOpen(false)}
        title="Buat Periode Akademik Baru"
        subtitle="Arsipkan periode berjalan dengan rapi dan mulai periode baru. Syarat wajib: unduh backup periode terpilih."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setPeriodModalOpen(false)} disabled={creatingPeriod}>
              Batal
            </Button>
            <Button
              variant="primary"
              icon={CheckCircle2}
              loading={creatingPeriod}
              disabled={!backupFileName || !newPeriodForm.namaPeriode.trim()}
              onClick={handleCreateNewPeriod}
            >
              Sahkan &amp; Buka Periode Baru
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateNewPeriod} className="space-y-4">
          <StatusBanner tone="warning" title="Perhatian Sebelum Membuka Periode Baru">
            Seluruh data periode aktif saat ini akan disimpan sebagai <strong>Arsip Periode</strong> (tetap bisa dilihat di dropdown Portal Admin kapan saja), sedangkan lembar kerja periode baru akan dimulai bersih.
          </StatusBanner>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Nama Periode Baru" required className="sm:col-span-2">
              <Input
                value={newPeriodForm.namaPeriode}
                onChange={(e) => setNewPeriodForm((p) => ({ ...p, namaPeriode: e.target.value }))}
                placeholder="Contoh: PPG Daljab Batch 2 Tahun 2026"
              />
            </FormField>
            <FormField label="Tahun" required>
              <Input
                value={newPeriodForm.tahun}
                onChange={(e) => setNewPeriodForm((p) => ({ ...p, tahun: e.target.value }))}
                placeholder="2026"
              />
            </FormField>
            <FormField label="Keterangan Tambahan (Opsional)" className="sm:col-span-3">
              <Input
                value={newPeriodForm.keterangan}
                onChange={(e) => setNewPeriodForm((p) => ({ ...p, keterangan: e.target.value }))}
                placeholder="Contoh: Pembukaan PPG Kemenag Batch 2"
              />
            </FormField>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  1. Checklist Periode yang Akan Dibackup ({allAvailablePeriods.length} Periode Tersedia)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Centang periode mana saja yang ingin Anda sertakan dalam file unduhan backup.
                </p>
              </div>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setCheckedPeriodIds(allAvailablePeriods.map((p) => p.periodId));
                    setBackupFileName('');
                  }}
                >
                  Pilih Semua
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setCheckedPeriodIds([]);
                    setBackupFileName('');
                  }}
                >
                  Kosongkan
                </Button>
              </div>
            </div>

            <div className="max-h-44 overflow-y-auto space-y-1.5">
              {allAvailablePeriods.map((per) => {
                const isChecked = checkedPeriodIds.includes(per.periodId);
                return (
                  <label
                    key={per.periodId}
                    className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                      isChecked ? 'bg-white border-blue-400 ring-1 ring-blue-400/30' : 'bg-white/60 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => togglePeriodCheck(per.periodId)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{per.namaPeriode}</p>
                        <p className="text-[11px] text-slate-500">
                          ID: {per.periodId} · Tahun {per.tahun}
                        </p>
                      </div>
                    </div>
                    <Badge tone={per.status === 'Aktif' ? 'success' : 'neutral'}>
                      {per.status === 'Aktif' ? 'Aktif Saat Ini' : 'Arsip'}
                    </Badge>
                  </label>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <Button
                type="button"
                variant="emerald"
                size="sm"
                icon={Download}
                loading={downloadingPeriodBackup}
                disabled={!checkedPeriodIds.length}
                onClick={handleDownloadPeriodChecklist}
              >
                Unduh Backup Periode Terpilih ({checkedPeriodIds.length})
              </Button>
              {backupFileName ? (
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Terunduh: {backupFileName}
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-amber-700">
                  Wajib unduh backup sebelum membuka periode baru
                </span>
              )}
            </div>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
