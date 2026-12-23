import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardEdit,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  PackageCheck,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Trash2,
  Truck,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import { useMonitoringData } from '../../services/monitoringStore';
import { useToast } from '../../context/ToastContext';
import { downloadDistribusiExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import PaginationBar from '../../components/ui/PaginationBar';
import { FormField, Input, Select, Textarea } from '../../components/ui/Input';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../components/shared/DrivePreviewModal';
import MasterAndPlottingModal from '../../components/shared/MasterAndPlottingModal';
import AdminLiveParticipantFrame from '../../components/shared/AdminLiveParticipantFrame';
import ModuleStatusControlCard from '../../components/shared/ModuleStatusControlCard';
import DistribusiSerdikPage from '../modules/distribusi/DistribusiSerdikPage';

function formatIndonesianDateInput(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  return `${days[dt.getDay()]}, ${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
}

export default function AdminDistribusiSerdikPage({ forcedTab }) {
  const { role } = useAuth();
  const { getModul, updateModulsLocal } = useConfig();
  const isAdmin = role === 'admin';
  const { peserta, staff, forceRefresh } = useMonitoringData();
  const { showToast } = useToast();
  const modDist = getModul('distribusi-serdik');

  const defaultTab = forcedTab || (isAdmin ? 'monitoring' : 'isi');
  const [tab, setTab] = useState(defaultTab);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [config, setConfig] = useState({
    formOpen: true,
    pickupOpen: true,
    deliveryOpen: true,
    closedMessage: '',
    startDate: '',
    endDate: '',
    pickupOptions: [],
  });
  const [newPickupOption, setNewPickupOption] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  // Modals
  const [importOpen, setImportOpen] = useState(false);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });
  const [statusModal, setStatusModal] = useState({
    open: false,
    row: null,
    action: 'OWN',
    distributionDate: new Date().toISOString().slice(0, 10),
    authorizedName: '',
    trackingNumber: '',
  });
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    if (forcedTab) setTab(forcedTab);
  }, [forcedTab]);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await callApi('distribusi.listAdmin', {}, { silent });
      if (res?.ok && res.data) {
        setRows(res.data.rows || []);
        if (res.data.config) setConfig(res.data.config);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(rows.length > 0);
  }, [loadData]);

  useEffect(() => {
    if (!modDist) return;
    setConfig((prev) => ({
      ...prev,
      formOpen: modDist.statusLayanan !== 'Tutup',
      ...(modDist.pesanTutup ? { closedMessage: modDist.pesanTutup } : {}),
    }));
  }, [modDist?.statusLayanan, modDist?.pesanTutup]);

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      const res = await callApi('distribusi.saveConfig', config);
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan pengaturan distribusi.');
      if (res.data) {
        setConfig(res.data);
        if (Array.isArray(res.data.moduls)) {
          updateModulsLocal(res.data.moduls);
        }
      }
      showToast('success', 'Pengaturan Distribusi Serdik disimpan & tersinkronisasi dengan Kelola Menu.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveStatus = async () => {
    if (!statusModal.row) return;
    setSavingStatus(true);
    try {
      const formattedDate = formatIndonesianDateInput(statusModal.distributionDate);
      const res = await callApi('distribusi.saveStatusAdmin', {
        noAkun: statusModal.row.noAkun,
        action: statusModal.action,
        authorizedName: statusModal.authorizedName,
        trackingNumber: statusModal.trackingNumber,
        distributionDate: formattedDate,
        metode: statusModal.row.metode,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan status distribusi.');
      showToast('success', `Status distribusi ${statusModal.row.nama} disimpan.`);
      setStatusModal((p) => ({ ...p, open: false, row: null }));
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan status.');
    } finally {
      setSavingStatus(false);
    }
  };

  const activeRows = useMemo(
    () => rows.filter((r) => r.statusAktif !== 'Non-Aktif'),
    [rows]
  );

  const stats = useMemo(() => {
    const submitted = activeRows.filter((r) => r.alreadySubmitted).length;
    const diambil = activeRows.filter((r) => r.metode === 'DIAMBIL').length;
    const dikirim = activeRows.filter((r) => r.metode === 'DIKIRIM').length;
    const sudahDiproses = activeRows.filter(
      (r) =>
        r.statusDistribusi?.includes('Diambil Oleh') ||
        r.statusDistribusi?.includes('Surat Kuasa') ||
        Boolean(r.nomorResi)
    ).length;
    const diterimaAman = activeRows.filter((r) => r.konfirmasiStatus === 'Serdik diterima dengan Aman & Lengkap').length;
    const kendala = activeRows.filter((r) => r.konfirmasiStatus === 'Serdik terdapat Kendala').length;
    return { total: activeRows.length, submitted, diambil, dikirim, sudahDiproses, diterimaAman, kendala };
  }, [activeRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeRows.filter((r) => {
      if (methodFilter === 'BELUM' && r.alreadySubmitted) return false;
      if ((methodFilter === 'DIAMBIL' || methodFilter === 'DIKIRIM') && r.metode !== methodFilter) return false;
      if (statusFilter === 'AMAN' && r.konfirmasiStatus !== 'Serdik diterima dengan Aman & Lengkap') return false;
      if (statusFilter === 'KENDALA' && r.konfirmasiStatus !== 'Serdik terdapat Kendala') return false;
      if (statusFilter === 'BELUM_KONFIRMASI' && (r.metode !== 'DIKIRIM' || r.konfirmasiSubmitted)) return false;
      if (statusFilter === 'SUDAH_PROSES' && !r.nomorResi && !r.statusDistribusi?.includes('Diambil')) return false;
      if (q) {
        const hay = `${r.noAkun} ${r.nim} ${r.nama} ${r.bidangStudi} ${r.nomorResi} ${r.statusDistribusi} ${r.konfirmasiKendala}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeRows, search, methodFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [search, methodFilter, statusFilter]);

  const allowedTabs = isAdmin
    ? [
        { id: 'konfirmasi', label: 'Konfirmasi Distribusi' },
        { id: 'pengaturan', label: 'Pengaturan Distribusi' },
        { id: 'isi', label: 'Isi Distribusi Serdik' },
        { id: 'monitoring', label: 'Monitoring Distribusi' },
      ]
    : [
        { id: 'isi', label: 'Isi Distribusi Serdik' },
        { id: 'monitoring', label: 'Monitoring Distribusi' },
      ];

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tab === 'konfirmasi'
              ? 'Konfirmasi Distribusi (Live Tampilan Peserta)'
              : tab === 'pengaturan'
              ? 'Pengaturan Distribusi Sertifikat Pendidik'
              : tab === 'isi'
              ? 'Isi Status Distribusi Serdik'
              : 'Monitoring Distribusi Sertifikat Pendidik'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Kelola jadwal buka/tutup, pengisian status diambil/dikirim (Pos Indonesia), serta pantauan kendala paket Serdik.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
            {allowedTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  tab === item.id ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {(tab === 'isi' || tab === 'monitoring') && (
            <>
              <Button
                variant="emerald"
                size="sm"
                icon={FileSpreadsheet}
                onClick={() => setImportOpen(true)}
              >
                Import / Template Excel
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={FileSpreadsheet}
                onClick={async () => {
                  const total = await downloadDistribusiExportXlsx(activeRows, peserta);
                  showToast('success', `Export Status Distribusi (.xlsx) diunduh (${total} peserta aktif).`);
                }}
              >
                Export Monitoring
              </Button>
            </>
          )}
        </div>
      </div>

      {loading && tab !== 'konfirmasi' && rows.length === 0 && (
        <LoadingBanner
          title="Mengambil data Distribusi Sertifikat Pendidik awal..."
          subtitle="Memuat status pengambilan/pengiriman, nomor resi, dan konfirmasi penerimaan."
        />
      )}

      {tab === 'konfirmasi' && isAdmin ? (
        <AdminLiveParticipantFrame title="Live Konfirmasi Distribusi Serdik Peserta">
          <DistribusiSerdikPage onBack={() => setTab('monitoring')} />
        </AdminLiveParticipantFrame>
      ) : tab === 'pengaturan' && isAdmin ? (
        <div className="space-y-5">
          <ModuleStatusControlCard
            moduleKey="distribusi-serdik"
            onSaved={(m) =>
              setConfig((p) => ({
                ...p,
                formOpen: m.statusLayanan !== 'Tutup',
                ...(m.pesanTutup ? { closedMessage: m.pesanTutup } : {}),
              }))
            }
          />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7" title="Status Portal & Durasi Tanggal Distribusi">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormField label="Status Portal Konfirmasi">
                  <Select
                    value={config.formOpen ? 'BUKA' : 'TUTUP'}
                    onChange={(e) => setConfig((p) => ({ ...p, formOpen: e.target.value === 'BUKA' }))}
                  >
                    <option value="BUKA">BUKA (Aktif)</option>
                    <option value="TUTUP">TUTUP (Non-Aktif)</option>
                  </Select>
                </FormField>
                <FormField label="Metode DIAMBIL">
                  <Select
                    value={config.pickupOpen ? 'BUKA' : 'TUTUP'}
                    onChange={(e) => setConfig((p) => ({ ...p, pickupOpen: e.target.value === 'BUKA' }))}
                  >
                    <option value="BUKA">BUKA (Izinkan Diambil)</option>
                    <option value="TUTUP">TUTUP (Kunci Diambil)</option>
                  </Select>
                </FormField>
                <FormField label="Metode DIKIRIM">
                  <Select
                    value={config.deliveryOpen ? 'BUKA' : 'TUTUP'}
                    onChange={(e) => setConfig((p) => ({ ...p, deliveryOpen: e.target.value === 'BUKA' }))}
                  >
                    <option value="BUKA">BUKA (Izinkan Dikirim)</option>
                    <option value="TUTUP">TUTUP (Kunci Dikirim)</option>
                  </Select>
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Tanggal & Jam Mulai Dibuka (Opsional)" hint="Kosongkan jika langsung terbuka.">
                  <Input
                    type="datetime-local"
                    value={config.startDate || ''}
                    onChange={(e) => setConfig((p) => ({ ...p, startDate: e.target.value }))}
                  />
                </FormField>
                <FormField label="Batas Akhir / Tanggal Tutup (Opsional)" hint="Form otomatis tertutup melewati waktu ini.">
                  <Input
                    type="datetime-local"
                    value={config.endDate || ''}
                    onChange={(e) => setConfig((p) => ({ ...p, endDate: e.target.value }))}
                  />
                </FormField>
              </div>

              <FormField label="Pesan Redaksi Ketika Ditutup">
                <Textarea
                  rows={3}
                  value={config.closedMessage || ''}
                  onChange={(e) => setConfig((p) => ({ ...p, closedMessage: e.target.value }))}
                />
              </FormField>

              <div className="flex justify-end">
                <Button variant="primary" icon={Save} loading={savingConfig} onClick={handleSaveConfig}>
                  Simpan Pengaturan Distribusi
                </Button>
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-5" title="Daftar Jadwal Pengambilan (DIAMBIL)">
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={newPickupOption}
                  onChange={(e) => setNewPickupOption(e.target.value)}
                  placeholder="Contoh: Senin, 14 Sept 2026 (09.00-15.00 WIB)"
                />
                <Button
                  variant="emerald"
                  icon={Plus}
                  onClick={() => {
                    const v = newPickupOption.trim();
                    if (!v) return;
                    setConfig((p) => ({ ...p, pickupOptions: [...(p.pickupOptions || []), v] }));
                    setNewPickupOption('');
                  }}
                >
                  Tambah
                </Button>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {(config.pickupOptions || []).map((opt, idx) => (
                  <div
                    key={`${opt}-${idx}`}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <span className="font-semibold text-slate-800 flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 ppg-text-primary shrink-0" />
                      {opt}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({
                          ...p,
                          pickupOptions: p.pickupOptions.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-rose-600 hover:text-rose-800 p-1"
                      title="Hapus jadwal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </Card>
          </div>
        </div>
      ) : (
        /* TAB ISI DISTRIBUSI SERDIK & MONITORING DISTRIBUSI */
        <div className="space-y-5">
          {/* KPI Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <Card bodyClassName="p-3.5">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Sudah Konfirmasi</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.submitted}</p>
              <p className="text-[11px] text-slate-400">dari {stats.total} peserta</p>
            </Card>
            <Card bodyClassName="p-3.5">
              <p className="text-[11px] font-bold text-blue-600 uppercase">Pilih DIAMBIL / DIKIRIM</p>
              <p className="text-xl font-extrabold text-slate-900 mt-1">
                {stats.diambil} <span className="text-slate-400 text-sm">/</span> {stats.dikirim}
              </p>
            </Card>
            <Card bodyClassName="p-3.5">
              <p className="text-[11px] font-bold text-indigo-600 uppercase">Sudah Diambil / Resi</p>
              <p className="text-2xl font-extrabold text-indigo-700 mt-1">{stats.sudahDiproses}</p>
            </Card>
            <Card bodyClassName="p-3.5">
              <p className="text-[11px] font-bold text-emerald-600 uppercase">Diterima Aman</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.diterimaAman}</p>
            </Card>
            <Card bodyClassName="p-3.5">
              <p className="text-[11px] font-bold text-rose-600 uppercase">Terdapat Kendala</p>
              <p className="text-2xl font-extrabold text-rose-700 mt-1">{stats.kendala}</p>
            </Card>
          </div>

          {/* Filters */}
          <Card>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari Nomor Akun, NIM, nama, resi, atau kendala..."
                  className="pl-9"
                />
              </div>
              <div className="md:col-span-3">
                <Select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)}>
                  <option value="ALL">Semua Metode</option>
                  <option value="DIAMBIL">DIAMBIL</option>
                  <option value="DIKIRIM">DIKIRIM</option>
                  <option value="BELUM">Belum Mengisi Konfirmasi</option>
                </Select>
              </div>
              <div className="md:col-span-3">
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">Semua Status Penerimaan</option>
                  <option value="SUDAH_PROSES">Sudah Diambil / Ada Resi</option>
                  <option value="AMAN">Diterima Aman &amp; Lengkap</option>
                  <option value="KENDALA">Terdapat Kendala</option>
                  <option value="BELUM_KONFIRMASI">Dikirim — Belum Konfirmasi Terima</option>
                </Select>
              </div>
              <div className="md:col-span-1 flex justify-end">
                <Button variant="outline" size="sm" icon={RefreshCw} onClick={loadData} />
              </div>
            </div>
          </Card>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Peserta &amp; NIM</th>
                    <th className="px-4 py-3">Konfirmasi Metode</th>
                    <th className="px-4 py-3">Status Distribusi &amp; Resi</th>
                    {tab === 'monitoring' && <th className="px-4 py-3">Penerimaan &amp; Kendala</th>}
                    {tab === 'isi' && <th className="px-4 py-3">Aksi Petugas</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Memuat data distribusi...</td></tr>
                  ) : pagedRows.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Tidak ada data sesuai filter.</td></tr>
                  ) : (
                    pagedRows.map((r) => (
                      <tr key={r.noAkun} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{r.nama}</p>
                          <p className="font-mono text-slate-500">Akun: {r.noAkun} | NIM: {r.nim || '-'}</p>
                          <p className="text-[11px] text-slate-500">{r.bidangStudi || '-'}</p>
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          {r.metode ? (
                            <div className="space-y-1">
                              <Badge tone={r.metode === 'DIKIRIM' ? 'info' : 'emerald'}>{r.metode}</Badge>
                              <p className="text-[11px] text-slate-600 line-clamp-2">
                                {r.metode === 'DIKIRIM' ? r.addressText : r.jadwalAmbil}
                              </p>
                              {r.phoneNumber && <p className="font-mono text-[11px] text-slate-500">WA: {r.phoneNumber}</p>}
                            </div>
                          ) : (
                            <Badge tone="neutral">Belum Mengisi</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {r.statusDistribusi ? (
                            <div className="space-y-1">
                              <p className="font-bold text-slate-900">{r.statusDistribusi}</p>
                              {r.tanggalDistribusi && <p className="text-slate-500">{r.tanggalDistribusi}</p>}
                              {r.nomorResi && (
                                <a
                                  href={r.trackingUrl || `https://www.posindonesia.co.id/id/tracking/${encodeURIComponent(r.nomorResi)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 ppg-text-primary font-bold hover:underline"
                                >
                                  <Truck className="w-3 h-3" /> {r.nomorResi} <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">Belum Diisi Petugas</span>
                          )}
                        </td>
                        {tab === 'monitoring' && (
                          <td className="px-4 py-3 max-w-xs">
                            {r.konfirmasiSubmitted ? (
                              <div className="space-y-1">
                                <Badge
                                  tone={r.konfirmasiStatus === 'Serdik diterima dengan Aman & Lengkap' ? 'success' : 'danger'}
                                  icon={r.konfirmasiStatus === 'Serdik diterima dengan Aman & Lengkap' ? CheckCircle2 : AlertTriangle}
                                >
                                  {r.konfirmasiStatus}
                                </Badge>
                                {r.konfirmasiKendala && (
                                  <p className="font-semibold text-rose-700 text-[11px]">{r.konfirmasiKendala}</p>
                                )}
                                {r.konfirmasiCatatan && (
                                  <p className="text-slate-600 text-[11px]">{r.konfirmasiCatatan}</p>
                                )}
                                {r.konfirmasiBuktiUrl && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    icon={Eye}
                                    onMouseEnter={() => prefetchPreviewUrl(r.konfirmasiBuktiUrl)}
                                    onClick={() =>
                                      setPreview({
                                        open: true,
                                        url: r.konfirmasiBuktiUrl,
                                        title: `Bukti Penerimaan Serdik — ${r.nama}`,
                                      })
                                    }
                                  >
                                    Bukti Foto
                                  </Button>
                                )}
                              </div>
                            ) : r.metode === 'DIKIRIM' ? (
                              <Badge tone="warning">Menunggu Konfirmasi Terima</Badge>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                        )}
                        {tab === 'isi' && (
                          <td className="px-4 py-3">
                            <Button
                              size="sm"
                              variant="primary"
                              icon={ClipboardEdit}
                              onClick={() =>
                                setStatusModal({
                                  open: true,
                                  row: r,
                                  action: r.metode === 'DIKIRIM' || r.nomorResi ? 'SHIPPED' : 'OWN',
                                  distributionDate: new Date().toISOString().slice(0, 10),
                                  authorizedName: '',
                                  trackingNumber: r.nomorResi || '',
                                })
                              }
                            >
                              Isi / Update
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
              label="peserta"
            />
          </div>
        </div>
      )}

      {/* Modal Isi Distribusi Serdik */}
      <Modal
        open={statusModal.open}
        onClose={() => setStatusModal((p) => ({ ...p, open: false, row: null }))}
        title={`Isi Status Distribusi — ${statusModal.row?.nama || ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setStatusModal((p) => ({ ...p, open: false, row: null }))}>
              Batal
            </Button>
            <Button variant="primary" loading={savingStatus} onClick={handleSaveStatus}>
              Simpan Status Distribusi
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <p className="font-bold text-slate-800">{statusModal.row?.nama} ({statusModal.row?.noAkun})</p>
            <p className="text-slate-500">NIM: {statusModal.row?.nim || '-'} • Metode pilihan peserta: <strong>{statusModal.row?.metode || 'Belum Mengisi'}</strong></p>
          </div>

          <FormField label="Jenis Aksi / Status Distribusi" required>
            <Select
              value={statusModal.action}
              onChange={(e) => setStatusModal((p) => ({ ...p, action: e.target.value }))}
            >
              <option value="OWN">Diambil Oleh Yang Bersangkutan</option>
              <option value="AUTHORIZED">Diambil melalui Surat Kuasa</option>
              <option value="SHIPPED">Dikirim via Pos Indonesia (Input Resi)</option>
            </Select>
          </FormField>

          <FormField label="Hari / Tanggal Distribusi" required>
            <Input
              type="date"
              value={statusModal.distributionDate}
              onChange={(e) => setStatusModal((p) => ({ ...p, distributionDate: e.target.value }))}
            />
          </FormField>

          {statusModal.action === 'AUTHORIZED' && (
            <FormField label="Nama Pengambil Sesuai Surat Kuasa" required>
              <Input
                value={statusModal.authorizedName}
                placeholder="Contoh: Ahmad Fauzi"
                onChange={(e) => setStatusModal((p) => ({ ...p, authorizedName: e.target.value }))}
              />
            </FormField>
          )}

          {statusModal.action === 'SHIPPED' && (
            <FormField
              label="Nomor Resi Pengiriman Pos Indonesia"
              required
              hint={
                statusModal.trackingNumber
                  ? `Link Lacak: https://www.posindonesia.co.id/id/tracking/${encodeURIComponent(statusModal.trackingNumber)}`
                  : 'Otomatis membuat link pelacakan Pos Indonesia.'
              }
            >
              <Input
                value={statusModal.trackingNumber}
                placeholder="Contoh: P26081000123"
                onChange={(e) => setStatusModal((p) => ({ ...p, trackingNumber: e.target.value }))}
              />
            </FormField>
          )}
        </div>
      </Modal>

      <MasterAndPlottingModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        initialMode="distribusi_io"
        peserta={peserta}
        staff={staff}
        distribusiRows={rows}
        onSuccess={async () => {
          await Promise.all([loadData(), forceRefresh()]);
        }}
      />

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />
    </PageTransition>
  );
}
