import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Link2,
  RotateCcw,
  Save,
  Search,
  Settings,
  Sliders,
  UserX,
  Users,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { downloadLaporDiriExportCsv } from '../../utils/excelTemplateUtils';
import { DEFAULT_LINEARITY_MASTER, evaluateLinearity } from '../../utils/linearityEngine';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import PaginationBar from '../../components/ui/PaginationBar';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import { FormField, Input, Select } from '../../components/ui/Input';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../components/shared/DrivePreviewModal';
import MasterAndPlottingModal from '../../components/shared/MasterAndPlottingModal';
import ModuleStatusControlCard from '../../components/shared/ModuleStatusControlCard';
import LaporDiriSummary from '../modules/lapor-diri/LaporDiriSummary';

export default function AdminLaporDiriPage({ onNavigate, viewMode = 'monitoring' }) {
  const { enterBypassPreview } = useAuth();
  const { bootstrap, updateSettingsLocal } = useConfig();
  const { showToast } = useToast();

  const [tab, setTab] = useState(viewMode); // 'monitoring' | 'pengaturan'
  useEffect(() => {
    setTab(viewMode);
  }, [viewMode]);

  const { peserta, loading, forceRefresh: loadData } = useMonitoringData();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [preview, setPreview] = useState({ open: false, url: '', title: '', mode: 'auto' });
  const [importOpen, setImportOpen] = useState(false);
  const [summaryTarget, setSummaryTarget] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetCatatan, setResetCatatan] = useState('');
  const [saving, setSaving] = useState(false);

  // Hasil Lapor Diri Sementara state (Admin read-only data & filter view)
  const [linMaster, setLinMaster] = useState(DEFAULT_LINEARITY_MASTER);
  const [verifMap, setVerifMap] = useState({});
  const [semQuery, setSemQuery] = useState('');
  const [semMapelFilter, setSemMapelFilter] = useState('all');
  const [semAutoFilter, setSemAutoFilter] = useState('all'); // 'all' | 'LINIER' | 'TIDAK LINIER' | 'PERLU VERIFIKASI'
  const [semFinalFilter, setSemFinalFilter] = useState('all'); // 'all' | 'pending' | 'Sesuai' | 'Tidak Sesuai'
  const [semPage, setSemPage] = useState(1);

  useEffect(() => {
    if (tab !== 'sementara') return;
    let cancelled = false;
    Promise.all([
      callApi('linieritas.getMaster', {}, { silent: true }),
      callApi('verifikasi.list', {}, { silent: true }),
    ]).then(([linRes, verRes]) => {
      if (cancelled) return;
      if (linRes?.ok && linRes.data?.bidangStudi) {
        setLinMaster(linRes.data);
      }
      if (verRes?.ok && Array.isArray(verRes.data?.records)) {
        const m = {};
        verRes.data.records.forEach((r) => {
          m[r.noAkun] = r;
        });
        setVerifMap(m);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [tab]);

  // Pengaturan Lapor Diri state
  const [linkSettings, setLinkSettings] = useState({
    templatePakta: '',
    contohFoto: '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    if (bootstrap.settings) {
      setLinkSettings({
        templatePakta: bootstrap.settings.templatePakta || '',
        contohFoto: bootstrap.settings.contohFoto || '',
      });
    }
  }, [bootstrap.settings]);

  const activePeserta = useMemo(
    () => peserta.filter((p) => p.statusAktif !== 'Non-Aktif'),
    [peserta]
  );

  const stats = useMemo(() => {
    const totalAll = peserta.length;
    const totalAktif = activePeserta.length;
    const nonAktif = totalAll - totalAktif;
    const filled = activePeserta.filter((p) => p.laporDiri?.filled).length;
    const maxed = activePeserta.filter((p) => (p.laporDiri?.revisiStatus || 0) >= 3).length;
    return { totalAll, totalAktif, nonAktif, filled, empty: totalAktif - filled, maxed };
  }, [peserta, activePeserta]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return peserta.filter((p) => {
      const isNonAktif = p.statusAktif === 'Non-Aktif';
      if (statusFilter === 'non-aktif') {
        if (!isNonAktif) return false;
      } else {
        if (isNonAktif) return false;
        if (statusFilter === 'filled' && !p.laporDiri?.filled) return false;
        if (statusFilter === 'empty' && p.laporDiri?.filled) return false;
        if (statusFilter === 'maxed' && (p.laporDiri?.revisiStatus || 0) < 3) return false;
      }
      if (q) {
        const hay = `${p.noAkun} ${p.nama} ${p.kelas} ${p.instansi} ${p.laporDiri?.s1Univ || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [peserta, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedFiltered = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter]);

  useEffect(() => {
    setSemPage(1);
  }, [semQuery, semMapelFilter, semAutoFilter, semFinalFilter]);

  const sementaraRows = useMemo(() => {
    if (tab !== 'sementara') return [];
    return activePeserta
      .filter((p) => p.laporDiri?.filled)
      .map((p) => {
        const ld = p.laporDiri || {};
        const auto = evaluateLinearity(
          {
            bidangStudi: p.mapel || '',
            jenjang: ld.jenjangPendidikan || 'S1',
            prodiS1: ld.s1Prodi || '',
            prodiS2: ld.s2Prodi || '',
            tmtPendidik: ld.tmtMengajar || '',
            jenisPt: ld.jenisPt || 'Umum',
            ptName: ld.s1Univ || '',
          },
          linMaster
        );
        const ver = verifMap[p.noAkun];
        const finalStatus = ver?.linearity?.status || '';
        return {
          ...p,
          autoLinearity: auto,
          finalStatus,
          finalReason: ver?.linearity?.reason || '',
        };
      });
  }, [tab, activePeserta, linMaster, verifMap]);

  const semStats = useMemo(() => {
    const total = sementaraRows.length;
    const linier = sementaraRows.filter((r) => r.autoLinearity.status === 'LINIER').length;
    const tidakLinier = sementaraRows.filter((r) => r.autoLinearity.status === 'TIDAK LINIER').length;
    const perluVerif = sementaraRows.filter((r) => r.autoLinearity.status === 'PERLU VERIFIKASI').length;
    const belumSah = sementaraRows.filter((r) => !r.finalStatus).length;
    return { total, linier, tidakLinier, perluVerif, belumSah };
  }, [sementaraRows]);

  const semMapelOptions = useMemo(
    () => [...new Set(sementaraRows.map((r) => r.mapel).filter(Boolean))].sort(),
    [sementaraRows]
  );

  const semFiltered = useMemo(() => {
    const q = semQuery.trim().toLowerCase();
    return sementaraRows.filter((r) => {
      if (semMapelFilter !== 'all' && r.mapel !== semMapelFilter) return false;
      if (semAutoFilter !== 'all' && r.autoLinearity.status !== semAutoFilter) return false;
      if (semFinalFilter === 'pending' && r.finalStatus) return false;
      if (semFinalFilter === 'Sesuai' && r.finalStatus !== 'Sesuai') return false;
      if (semFinalFilter === 'Tidak Sesuai' && r.finalStatus !== 'Tidak Sesuai') return false;
      if (q) {
        const ld = r.laporDiri || {};
        const hay = `${r.noAkun} ${r.nama} ${r.kelas} ${r.mapel} ${ld.s1Univ || ''} ${ld.s1Prodi || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sementaraRows, semQuery, semMapelFilter, semAutoFilter, semFinalFilter]);

  const semTotalPages = Math.max(1, Math.ceil(semFiltered.length / pageSize));
  const semSafePage = Math.min(semPage, semTotalPages);
  const semPaged = useMemo(
    () => semFiltered.slice((semSafePage - 1) * pageSize, semSafePage * pageSize),
    [semFiltered, semSafePage]
  );

  const handleReset = async () => {
    setSaving(true);
    try {
      const res = await callApi('admin.resetRevisi', {
        noAkun: resetTarget.noAkun,
        modul: 'lapor-diri',
        catatan: resetCatatan || 'Reset kuota revisi Lapor Diri oleh Admin',
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal reset revisi.');
      showToast('success', `Kuota revisi Lapor Diri ${resetTarget.nama} direset ke 0.`);
      setResetTarget(null);
      setResetCatatan('');
      loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal reset.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLaporLinks = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const payloadSettings = {
        ...(bootstrap.settings || {}),
        templatePakta: linkSettings.templatePakta.trim(),
        contohFoto: linkSettings.contohFoto.trim(),
      };
      const res = await callApi('admin.updateSettings', { settings: payloadSettings });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan pengaturan Lapor Diri.');
      updateSettingsLocal({
        templatePakta: payloadSettings.templatePakta,
        contohFoto: payloadSettings.contohFoto,
      });
      showToast('success', 'Pengaturan link Lapor Diri disimpan & langsung aktif pada formulir peserta.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan pengaturan.');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tab === 'pengaturan'
              ? 'Pengaturan Lapor Diri'
              : tab === 'sementara'
              ? 'Hasil Lapor Diri Sementara'
              : 'Monitoring Lapor Diri'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {tab === 'pengaturan'
              ? 'Atur tautan Unduh Template Pakta Integritas dan Lihat Contoh Pas Foto yang tampil pada form Lapor Diri peserta.'
              : tab === 'sementara'
              ? 'Laporan sementara seluruh peserta yang sudah Lapor Diri beserta hasil deteksi sistem (Linier, Tidak Linier, & Perlu Validasi di menu Verifikasi Linieritas).'
              : 'Statistik & rekap Lapor Diri dihitung dari peserta Aktif. Peserta Non-Aktif datanya tetap tersimpan namun dikecualikan dari statistik Lapor Diri.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => setTab('monitoring')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                tab === 'monitoring' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monitoring
            </button>
            <button
              type="button"
              onClick={() => setTab('sementara')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                tab === 'sementara' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Hasil Lapor Diri Sementara
            </button>
            <button
              type="button"
              onClick={() => setTab('pengaturan')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                tab === 'pengaturan' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              Pengaturan Lapor Diri
            </button>
          </div>
          {(tab === 'monitoring' || tab === 'sementara') && (
            <>
              {tab === 'monitoring' && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={FileSpreadsheet}
                  onClick={() => setImportOpen(true)}
                >
                  Template &amp; Import Lapor Diri (.xlsx)
                </Button>
              )}
              <Button
                variant="emerald"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const count = await downloadLaporDiriExportCsv(activePeserta);
                  showToast('success', `Export rekap hasil Lapor Diri (.xlsx) selesai (${count} peserta aktif).`);
                }}
              >
                Export Hasil Lapor Diri (.xlsx)
              </Button>
            </>
          )}
        </div>
      </div>

      {loading && peserta.length === 0 && (
        <LoadingBanner
          title="Mengambil data Lapor Diri awal dari server..."
          subtitle="Menyelaraskan status pengisian formulir, berkas unggahan, & deteksi linieritas peserta aktif."
        />
      )}

      {tab === 'pengaturan' ? (
        <div className="space-y-5">
          <ModuleStatusControlCard
            moduleKey="lapor-diri"
            title="Status Aktif & Tampilan Lapor Diri (Khusus Peserta)"
          />

          <form onSubmit={handleSaveLaporLinks} className="space-y-4">
            <StatusBanner tone="info" title="Tautan Referensi Formulir Lapor Diri (Bagian E: Upload Berkas)">
              Link yang disimpan di sini otomatis tampil sebagai tombol <strong>Unduh Template</strong> dan{' '}
              <strong>Lihat Contoh Pas Foto</strong> bagi seluruh peserta pada modul Lapor Diri.
            </StatusBanner>

          <Card title="Tautan Dokumen & Contoh Lapor Diri" icon={Link2} accent="emerald">
            <div className="space-y-4">
              <FormField
                label="Link Template Pakta Integritas (Google Drive / Docs / PDF)"
                hint="Muncul pada tombol 'Unduh Template' di kartu unggah Pakta Integritas."
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={linkSettings.templatePakta}
                    onChange={(e) => setLinkSettings((p) => ({ ...p, templatePakta: e.target.value }))}
                    placeholder="https://drive.google.com/file/d/.../view"
                    className="flex-1"
                  />
                  <div className="flex gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      icon={Eye}
                      disabled={!linkSettings.templatePakta.trim()}
                      onClick={() =>
                        setPreview({
                          open: true,
                          url: linkSettings.templatePakta.trim(),
                          title: 'Pratinjau Template Pakta Integritas',
                          mode: 'auto',
                        })
                      }
                    >
                      Uji Pop-up
                    </Button>
                    {linkSettings.templatePakta.trim() && (
                      <a
                        href={linkSettings.templatePakta.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Buka <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </FormField>

              <FormField
                label="Link Contoh Pas Foto 4x6 (Background Merah)"
                hint="Muncul pada tombol 'Lihat Contoh Pas Foto' di kartu unggah Pas Foto 4x6."
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={linkSettings.contohFoto}
                    onChange={(e) => setLinkSettings((p) => ({ ...p, contohFoto: e.target.value }))}
                    placeholder="https://drive.google.com/file/d/.../view atau https://lh3.googleusercontent.com/d/..."
                    className="flex-1"
                  />
                  <div className="flex gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      icon={Eye}
                      disabled={!linkSettings.contohFoto.trim()}
                      onClick={() =>
                        setPreview({
                          open: true,
                          url: linkSettings.contohFoto.trim(),
                          title: 'Contoh Pas Foto 4x6 Background Merah',
                          mode: 'image',
                        })
                      }
                    >
                      Lihat Contoh
                    </Button>
                    {linkSettings.contohFoto.trim() && (
                      <a
                        href={linkSettings.contohFoto.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Buka <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </FormField>

              <div className="pt-2 flex justify-end">
                <Button type="submit" variant="primary" icon={Save} loading={savingSettings}>
                  Simpan Pengaturan Lapor Diri
                </Button>
              </div>
            </div>
          </Card>
          </form>
        </div>
      ) : tab === 'sementara' ? (
        <div className="space-y-4">
          <StatusBanner tone="info" title="Laporan Sementara Deteksi Sistem Lapor Diri (Hanya-Baca & Filter)">
            Sub-menu ini hanya menyajikan ringkasan dan filter seluruh peserta yang sudah mengisi Lapor Diri. Seluruh pengesahan (termasuk peserta Tidak Linier maupun Perlu Validasi) dilakukan di menu <strong>Verifikasi Linieritas</strong>.
          </StatusBanner>

          {/* 4 Kartu Filter KPI */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => { setSemAutoFilter('all'); setSemFinalFilter('all'); }}
              className={`text-left p-4 rounded-2xl bg-white border transition shadow-sm hover:shadow-md ${
                semAutoFilter === 'all' && semFinalFilter === 'all' ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Sudah Lapor Diri</p>
                  <p className="text-xl font-extrabold text-slate-900">{semStats.total}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSemAutoFilter('LINIER')}
              className={`text-left p-4 rounded-2xl bg-white border transition shadow-sm hover:shadow-md ${
                semAutoFilter === 'LINIER' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Otomatis Linier (Sistem)</p>
                  <p className="text-xl font-extrabold text-emerald-700">{semStats.linier}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSemAutoFilter('TIDAK LINIER')}
              className={`text-left p-4 rounded-2xl bg-white border transition shadow-sm hover:shadow-md ${
                semAutoFilter === 'TIDAK LINIER' ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center"><AlertTriangle className="w-5 h-5" /></div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Tidak Linier (Sistem)</p>
                  <p className="text-xl font-extrabold text-rose-700">{semStats.tidakLinier}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSemAutoFilter('PERLU VERIFIKASI')}
              className={`text-left p-4 rounded-2xl bg-white border transition shadow-sm hover:shadow-md ${
                semAutoFilter === 'PERLU VERIFIKASI' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><HelpCircle className="w-5 h-5" /></div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Perlu Divalidasi</p>
                  <p className="text-xl font-extrabold text-amber-700">{semStats.perluVerif}</p>
                </div>
              </div>
            </button>
          </div>

          <Card>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={semQuery}
                  onChange={(e) => setSemQuery(e.target.value)}
                  placeholder="Cari no akun, nama, bidang studi, PT, atau prodi..."
                  className="pl-9"
                />
              </div>
              <Select value={semMapelFilter} onChange={(e) => setSemMapelFilter(e.target.value)}>
                <option value="all">Semua Bidang Studi</option>
                {semMapelOptions.map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
              <Select value={semAutoFilter} onChange={(e) => setSemAutoFilter(e.target.value)}>
                <option value="all">Semua Deteksi Sistem</option>
                <option value="LINIER">Otomatis Linier ({semStats.linier})</option>
                <option value="TIDAK LINIER">Tidak Linier ({semStats.tidakLinier})</option>
                <option value="PERLU VERIFIKASI">Perlu Divalidasi ({semStats.perluVerif})</option>
              </Select>
              <Select value={semFinalFilter} onChange={(e) => setSemFinalFilter(e.target.value)}>
                <option value="all">Semua Pengesahan</option>
                <option value="pending">Belum Disahkan ({semStats.belumSah})</option>
                <option value="Sesuai">Sudah Sah: Sesuai</option>
                <option value="Tidak Sesuai">Sudah Sah: Tidak Sesuai</option>
              </Select>
            </div>
          </Card>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Peserta &amp; Bidang Studi</th>
                    <th className="px-4 py-3">PT, Prodi S1 &amp; TMT</th>
                    <th className="px-4 py-3">Deteksi Sistem Sementara</th>
                    <th className="px-4 py-3">Status di Verifikasi Linieritas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Memuat laporan Lapor Diri sementara...</td></tr>
                  ) : semPaged.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Tidak ada data sesuai filter.</td></tr>
                  ) : (
                    semPaged.map((r) => (
                      <tr key={r.noAkun} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-bold text-slate-900">{r.nama}</p>
                            {r.statusAktif === 'Non-Aktif' && <Badge tone="danger">Non-Aktif</Badge>}
                          </div>
                          <p className="font-mono text-slate-500">{r.noAkun} · {r.mapel || '-'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{r.laporDiri?.s1Univ || '-'}</p>
                          <p className="text-slate-500">
                            {r.laporDiri?.jenjangPendidikan || 'S1'} · {r.laporDiri?.s1Prodi || '-'}
                            {r.laporDiri?.tmtMengajar ? ` · TMT ${r.laporDiri.tmtMengajar}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3 space-y-1">
                          <Badge
                            tone={
                              r.autoLinearity.status === 'LINIER'
                                ? 'success'
                                : r.autoLinearity.status === 'TIDAK LINIER'
                                ? 'danger'
                                : 'warning'
                            }
                          >
                            {r.autoLinearity.status}
                          </Badge>
                          <p className="text-[11px] text-slate-600 max-w-md">{r.autoLinearity.reason}</p>
                        </td>
                        <td className="px-4 py-3">
                          {r.finalStatus === 'Sesuai' ? (
                            <Badge tone="success">Disahkan: Sesuai</Badge>
                          ) : r.finalStatus === 'Tidak Sesuai' ? (
                            <div className="space-y-1">
                              <Badge tone="danger">Disahkan: Tidak Sesuai</Badge>
                              {r.finalReason && <p className="text-[11px] text-rose-700 max-w-xs">{r.finalReason}</p>}
                            </div>
                          ) : (
                            <Badge tone="neutral">Menunggu Pengesahan</Badge>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={semSafePage}
              totalPages={semTotalPages}
              totalItems={semFiltered.length}
              pageSize={pageSize}
              onPageChange={setSemPage}
              label="peserta Lapor Diri sementara"
            />
          </div>
        </div>
      ) : (
        <>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Total Keseluruhan</p><p className="text-xl font-extrabold text-slate-900">{stats.totalAll}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Sudah Isi (Aktif)</p><p className="text-xl font-extrabold text-emerald-700">{stats.filled}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Belum Isi (Aktif)</p><p className="text-xl font-extrabold text-amber-700">{stats.empty}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center"><FileCheck2 className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Revisi 3/3 (Aktif)</p><p className="text-xl font-extrabold text-orange-700">{stats.maxed}</p></div>
          </div>
        </Card>
        <Card className="p-4 col-span-2 lg:col-span-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center"><UserX className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Non-Aktif (Tersimpan)</p><p className="text-xl font-extrabold text-rose-700">{stats.nonAktif}</p></div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, no akun, kelas, instansi, atau kampus S1..."
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">Peserta Aktif ({stats.totalAktif})</option>
            <option value="filled">Aktif — Sudah Isi ({stats.filled})</option>
            <option value="empty">Aktif — Belum Isi ({stats.empty})</option>
            <option value="maxed">Aktif — Revisi Habis 3/3 ({stats.maxed})</option>
            <option value="non-aktif">Arsip Non-Aktif ({stats.nonAktif} — Di Luar Statistik)</option>
          </Select>
        </div>
      </Card>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Peserta &amp; Kelas</th>
                <th className="px-4 py-3">Instansi &amp; S1</th>
                <th className="px-4 py-3">Status &amp; Revisi</th>
                <th className="px-4 py-3">Berkas Utama</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Memuat data Lapor Diri...</td></tr>
              ) : pagedFiltered.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Tidak ada data sesuai filter.</td></tr>
              ) : (
                pagedFiltered.map((p) => (
                  <tr key={p.noAkun} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{p.nama}</p>
                      <p className="font-mono text-slate-500">{p.noAkun} · {p.mapel || '-'} · {p.kelas}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{p.laporDiri?.satker_nama || p.instansi}</p>
                      <p className="text-slate-500">{p.laporDiri?.s1Univ ? `${p.laporDiri.s1Univ} (${p.laporDiri.s1Prodi})` : '-'}</p>
                    </td>
                    <td className="px-4 py-3">
                      {p.laporDiri?.filled ? (
                        <Badge tone={(p.laporDiri.revisiStatus || 0) >= 3 ? 'danger' : 'success'}>
                          Sudah Isi • Rev {p.laporDiri.revisiStatus || 0}/3
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Belum Isi</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {p.laporDiri?.ijazahS1 && (
                          <Button
                            variant="outline"
                            size="sm"
                            onMouseEnter={() => prefetchPreviewUrl(p.laporDiri.ijazahS1)}
                            onClick={() => setPreview({ open: true, url: p.laporDiri.ijazahS1, title: `Ijazah S1 - ${p.nama}`, mode: 'auto' })}
                          >
                            Ijazah
                          </Button>
                        )}
                        {p.laporDiri?.ktp && (
                          <Button
                            variant="outline"
                            size="sm"
                            onMouseEnter={() => prefetchPreviewUrl(p.laporDiri.ktp)}
                            onClick={() => setPreview({ open: true, url: p.laporDiri.ktp, title: `KTP - ${p.nama}`, mode: 'auto' })}
                          >
                            KTP
                          </Button>
                        )}
                        {p.laporDiri?.pasFoto && (
                          <Button
                            variant="outline"
                            size="sm"
                            onMouseEnter={() => prefetchPreviewUrl(p.laporDiri.pasFoto)}
                            onClick={() => setPreview({ open: true, url: p.laporDiri.pasFoto, title: `Pas Foto - ${p.nama}`, mode: 'image' })}
                          >
                            Foto
                          </Button>
                        )}
                        {!p.laporDiri?.filled && <span className="text-slate-400">-</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          variant="primary"
                          size="sm"
                          icon={FileText}
                          disabled={!p.laporDiri?.filled}
                          onClick={() => setSummaryTarget(p)}
                        >
                          Rangkuman
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Eye}
                          onClick={async () => {
                            const res = await enterBypassPreview(p.noAkun);
                            if (res?.ok) onNavigate('/lapor-diri');
                          }}
                        >
                          Bypass
                        </Button>
                        {p.laporDiri?.filled && (
                          <Button variant="outline" size="sm" icon={RotateCcw} onClick={() => setResetTarget(p)}>
                            Reset Rev
                          </Button>
                        )}
                      </div>
                    </td>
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
          label="peserta Lapor Diri"
        />
      </div>
        </>
      )}

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset Kuota Revisi Lapor Diri"
        subtitle={resetTarget ? `${resetTarget.nama} (${resetTarget.noAkun})` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetTarget(null)}>Batal</Button>
            <Button variant="orange" loading={saving} onClick={handleReset}>Reset ke 0</Button>
          </>
        }
      >
        <FormField label="Catatan Audit Reset">
          <Input
            value={resetCatatan}
            onChange={(e) => setResetCatatan(e.target.value)}
            placeholder="Alasan reset kuota revisi Lapor Diri..."
          />
        </FormField>
      </Modal>

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '', mode: 'auto' })}
        url={preview.url}
        title={preview.title}
        mode={preview.mode || 'auto'}
      />

      <Modal
        open={Boolean(summaryTarget)}
        onClose={() => setSummaryTarget(null)}
        title="Rangkuman Data Lapor Diri Peserta"
        subtitle={summaryTarget ? `${summaryTarget.nama} (${summaryTarget.noAkun}) · ${summaryTarget.kelas}` : ''}
        size="xl"
        footer={
          <Button variant="outline" onClick={() => setSummaryTarget(null)}>
            Tutup Rangkuman
          </Button>
        }
      >
        {summaryTarget?.laporDiri && (
          <LaporDiriSummary
            data={summaryTarget.laporDiri}
            readOnly={true}
            onBack={() => setSummaryTarget(null)}
            onPreviewFile={(url, title) => setPreview({ open: true, url, title: `${title} - ${summaryTarget.nama}` })}
          />
        )}
      </Modal>

      <MasterAndPlottingModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        initialMode="lapor_diri_io"
        peserta={peserta}
        onSuccess={loadData}
      />
    </PageTransition>
  );
}
