import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FolderOpen,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  Sliders,
  Trash2,
  Users,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import PaginationBar from '../../components/ui/PaginationBar';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import { FormField, Input, Select, Textarea } from '../../components/ui/Input';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';
import MasterAndPlottingModal from '../../components/shared/MasterAndPlottingModal';

const RPL_LINKS = [
  { key: 'pedagogik', label: 'Pedagogik' },
  { key: 'perangkat', label: 'Perangkat' },
  { key: 'profesional', label: 'Profesional' },
  { key: 'administrasi', label: 'Administrasi' },
  { key: 'inovasi', label: 'Inovasi' },
];

export default function AdminRplPage({ viewMode = 'monitoring' }) {
  const { bootstrap, updateSettingsLocal } = useConfig();
  const { showToast } = useToast();

  const [tab, setTab] = useState(viewMode); // 'monitoring' | 'plotting' | 'rubrik' | 'pengaturan'
  useEffect(() => {
    setTab(viewMode);
  }, [viewMode]);
  const { peserta, staff, loading, forceRefresh: refreshMonitoring } = useMonitoringData();
  const [rubrik, setRubrik] = useState(null);
  const [rplSettings, setRplSettings] = useState({
    rplRequireLaporDiri: 'Ya',
    rplLockTitle: 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu',
    rplLockMessage: 'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    if (bootstrap.settings) {
      setRplSettings({
        rplRequireLaporDiri: bootstrap.settings.rplRequireLaporDiri || 'Ya',
        rplLockTitle: bootstrap.settings.rplLockTitle || 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu',
        rplLockMessage: bootstrap.settings.rplLockMessage || 'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.',
      });
    }
  }, [bootstrap.settings]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });
  const [resetTarget, setResetTarget] = useState(null);
  const [resetCatatan, setResetCatatan] = useState('');
  const [saving, setSaving] = useState(false);
  const [ioModalOpen, setIoModalOpen] = useState(false);
  const [ioModalMode, setIoModalMode] = useState('rpl_io');

  const loadRubrik = useCallback(async () => {
    const rubRes = await callApi('rpl.getRubrik');
    if (rubRes?.ok && rubRes.data) {
      setRubrik(rubRes.data);
    }
  }, []);

  const loadData = useCallback(async () => {
    await Promise.all([refreshMonitoring(), loadRubrik()]);
  }, [refreshMonitoring, loadRubrik]);

  useEffect(() => {
    loadRubrik();
  }, [loadRubrik]);

  const rplAssessors = useMemo(
    () =>
      staff.filter(
        (s) =>
          s.role !== 'admin' &&
          Array.isArray(s.permissions) &&
          s.permissions.includes('penilaian_rpl')
      ),
    [staff]
  );

  const activePeserta = useMemo(
    () => peserta.filter((p) => p.statusAktif !== 'Non-Aktif'),
    [peserta]
  );

  const stats = useMemo(() => {
    const total = activePeserta.length;
    const filled = activePeserta.filter((p) => p.rpl?.filled).length;
    const assessed = activePeserta.filter((p) => String(p.rpl?.verifStatus || '').includes('Sudah Dinilai')).length;
    return { total, filled, empty: total - filled, assessed };
  }, [activePeserta]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activePeserta.filter((p) => {
      if (statusFilter === 'filled' && !p.rpl?.filled) return false;
      if (statusFilter === 'empty' && p.rpl?.filled) return false;
      if (statusFilter === 'assessed' && !String(p.rpl?.verifStatus || '').includes('Sudah Dinilai')) return false;
      if (q) {
        const hay = `${p.noAkun} ${p.nama} ${p.kelas} ${p.mapel} ${p.instansi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activePeserta, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedFiltered = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter]);

  const handlePlotPenilai = async (noAkun, staffId) => {
    try {
      const res = await callApi('admin.plotVerifikator', { type: 'rpl', noAkun, staffId });
      if (!res?.ok) throw new Error(res?.message || 'Gagal memplot penilai RPL.');
      showToast('success', 'Penilai RPL berhasil diplot — peserta kini tampil di laman Penilai RPL tersebut.');
      loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal plotting.');
    }
  };

  const classSummary = useMemo(() => {
    const map = {};
    activePeserta.forEach((p) => {
      const k = p.kelas || 'Belum Diplot';
      if (!map[k]) map[k] = { kelas: k, total: 0, filled: 0, assessed: 0 };
      map[k].total++;
      if (p.rpl?.filled) map[k].filled++;
      if (String(p.rpl?.verifStatus || '').includes('Sudah Dinilai')) map[k].assessed++;
    });
    return Object.values(map).sort((a, b) => a.kelas.localeCompare(b.kelas));
  }, [activePeserta]);

  const handleReset = async () => {
    setSaving(true);
    try {
      const res = await callApi('admin.resetRevisi', {
        noAkun: resetTarget.noAkun,
        modul: 'rpl',
        catatan: resetCatatan || 'Reset kuota revisi RPL oleh Admin',
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal reset.');
      showToast('success', `Kuota revisi RPL ${resetTarget.nama} direset ke 0.`);
      setResetTarget(null);
      setResetCatatan('');
      loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal reset.');
    } finally {
      setSaving(false);
    }
  };

  // Rubrik editor handlers
  const updateKomponenField = (idx, field, val) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      next.komponen[idx][field] = val;
      return next;
    });
  };

  const updateLevelField = (compIdx, lvlIdx, field, val) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      next.komponen[compIdx].levels[lvlIdx][field] = field === 'nilai' ? Number(val) : val;
      return next;
    });
  };

  const addLevel = (compIdx) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      next.komponen[compIdx].levels.push({ label: 'Kriteria Baru', nilai: 80, deskripsi: 'Deskripsi penilaian...' });
      return next;
    });
  };

  const removeLevel = (compIdx, lvlIdx) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      if (next.komponen[compIdx].levels.length <= 1) return prev;
      next.komponen[compIdx].levels.splice(lvlIdx, 1);
      return next;
    });
  };

  const handleSaveRubrik = async () => {
    setSaving(true);
    try {
      const res = await callApi('admin.saveRplRubrik', { rubrik });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan rubrik.');
      showToast('success', 'Rubrik & redaksi nilai RPL disimpan & langsung berlaku di laman Penilai.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan rubrik.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRplSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const nextPatch = {
        rplRequireLaporDiri: rplSettings.rplRequireLaporDiri === 'Tidak' ? 'Tidak' : 'Ya',
        rplLockTitle: rplSettings.rplLockTitle.trim() || 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu',
        rplLockMessage: rplSettings.rplLockMessage.trim() || 'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.',
      };
      const res = await callApi('admin.updateSettings', {
        settings: { ...(bootstrap.settings || {}), ...nextPatch },
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan pengaturan RPL.');
      updateSettingsLocal(nextPatch);
      showToast('success', 'Pengaturan akses RPL disimpan & langsung berlaku untuk peserta.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan pengaturan RPL.');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tab === 'monitoring'
              ? 'Monitoring Progres RPL'
              : tab === 'rubrik'
              ? 'Rubrik & Redaksi Nilai RPL'
              : tab === 'pengaturan'
              ? 'Pengaturan RPL'
              : 'Data & Plotting Penilai RPL'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {tab === 'monitoring'
              ? 'Ringkasan capaian unggah folder Google Drive RPL & progres penilaian per kelas.'
              : tab === 'rubrik'
              ? 'Atur judul, redaksi aspek penilaian, serta skala skor rubrik RPL untuk Penilai.'
              : tab === 'pengaturan'
              ? 'Atur syarat penyelesaian Lapor Diri sebelum peserta dapat mengakses modul RPL beserta redaksi pengumumannya.'
              : 'Kelola peserta pengisi RPL, uji akses 5 folder Google Drive via pop-up, dan plot Penilai RPL.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {tab !== 'pengaturan' && (
            <>
              <Button
                variant="emerald"
                size="sm"
                icon={FileSpreadsheet}
                onClick={() => {
                  setIoModalMode('rpl_io');
                  setIoModalOpen(true);
                }}
              >
                Export / Import Data RPL
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={Users}
                onClick={() => {
                  setIoModalMode('rpl_penilai_io');
                  setIoModalOpen(true);
                }}
              >
                Plot Penilai RPL (.xlsx)
              </Button>
            </>
          )}
          <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setTab('monitoring')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              tab === 'monitoring' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monitoring RPL
          </button>
          <button
            type="button"
            onClick={() => setTab('plotting')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              tab === 'plotting' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Data &amp; Plotting
          </button>
          <button
            type="button"
            onClick={() => setTab('rubrik')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
              tab === 'rubrik' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Rubrik Nilai
          </button>
          <button
            type="button"
            onClick={() => setTab('pengaturan')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
              tab === 'pengaturan' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Pengaturan RPL
          </button>
          </div>
        </div>
      </div>

      {loading && peserta.length === 0 && (
        <LoadingBanner
          title="Mengambil data RPL awal dari server..."
          subtitle="Menghitung rekap peserta aktif, progres 5 tautan Drive RPL, & hasil penilaian."
        />
      )}

      {tab === 'monitoring' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Total Peserta Aktif</p><p className="text-xl font-extrabold text-slate-900">{stats.total}</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center"><BookOpenCheck className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Sudah Isi RPL</p><p className="text-xl font-extrabold text-cyan-700">{stats.filled}</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Belum Isi</p><p className="text-xl font-extrabold text-amber-700">{stats.empty}</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Sudah Dinilai</p><p className="text-xl font-extrabold text-emerald-700">{stats.assessed}</p></div>
              </div>
            </Card>
          </div>

          <Card title="Progres Pengisian & Penilaian RPL per Kelas" subtitle="Sinkron langsung dengan Data_RPL & Penilai RPL">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3 text-right">Total Peserta</th>
                    <th className="px-4 py-3 text-right">Sudah Unggah RPL</th>
                    <th className="px-4 py-3 text-right">Sudah Dinilai</th>
                    <th className="px-4 py-3">Capaian Pengisian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classSummary.map((c) => {
                    const pctVal = c.total ? Math.round((c.filled / c.total) * 100) : 0;
                    return (
                      <tr key={c.kelas} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-bold text-slate-900">{c.kelas}</td>
                        <td className="px-4 py-3 text-right font-mono">{c.total}</td>
                        <td className="px-4 py-3 text-right font-mono text-emerald-700 font-bold">{c.filled}</td>
                        <td className="px-4 py-3 text-right font-mono text-blue-700 font-bold">{c.assessed}</td>
                        <td className="px-4 py-3 min-w-[160px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full ppg-header-grad rounded-full" style={{ width: `${pctVal}%` }} />
                            </div>
                            <span className="font-bold text-slate-700 w-9 text-right">{pctVal}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : tab === 'plotting' ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Total Peserta</p><p className="text-xl font-extrabold text-slate-900">{stats.total}</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center"><BookOpenCheck className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Sudah Isi RPL</p><p className="text-xl font-extrabold text-cyan-700">{stats.filled}</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Belum Isi</p><p className="text-xl font-extrabold text-amber-700">{stats.empty}</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Sudah Dinilai</p><p className="text-xl font-extrabold text-emerald-700">{stats.assessed}</p></div>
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
                  placeholder="Cari nama, no akun, kelas, atau instansi..."
                  className="pl-9"
                />
              </div>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">Semua Status RPL</option>
                <option value="filled">Sudah Isi RPL</option>
                <option value="empty">Belum Isi</option>
                <option value="assessed">Sudah Dinilai Penilai</option>
              </Select>
            </div>
          </Card>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Peserta &amp; Kelas</th>
                    <th className="px-4 py-3">5 Folder Google Drive RPL</th>
                    <th className="px-4 py-3">Status &amp; Revisi</th>
                    <th className="px-4 py-3">Plot Penilai RPL</th>
                    <th className="px-4 py-3">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Memuat data RPL...</td></tr>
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
                          {p.rpl?.filled ? (
                            <div className="flex flex-wrap gap-1.5">
                              {RPL_LINKS.map((item) => (
                                <Button
                                  key={item.key}
                                  variant="outline"
                                  size="sm"
                                  icon={FolderOpen}
                                  disabled={!p.rpl[item.key]}
                                  onClick={() =>
                                    setPreview({
                                      open: true,
                                      url: p.rpl[item.key],
                                      title: `RPL ${item.label} - ${p.nama}`,
                                    })
                                  }
                                >
                                  {item.label}
                                </Button>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">Belum mengunggah folder RPL</span>
                          )}
                        </td>
                        <td className="px-4 py-3 space-y-1">
                          {p.rpl?.filled ? (
                            <>
                              <Badge tone={String(p.rpl.verifStatus || '').includes('Sudah Dinilai') ? 'success' : 'warning'}>
                                {p.rpl.verifStatus || 'Menunggu Penilaian'}
                              </Badge>
                              <p className="text-[11px] text-slate-500">Revisi: {p.rpl.revisiStatus || 0}/3</p>
                            </>
                          ) : (
                            <Badge tone="neutral">Belum Isi</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 min-w-[210px]">
                          <select
                            value={p.verifikatorRpl || ''}
                            onChange={(e) => handlePlotPenilai(p.noAkun, e.target.value)}
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white font-medium text-slate-800"
                          >
                            <option value="">-- Belum Diplot --</option>
                            {rplAssessors.map((st) => (
                              <option key={st.staffId} value={st.staffId}>
                                {st.nama}{st.statusAkun !== 'Aktif' ? ` (${st.statusAkun})` : ''}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          {p.rpl?.filled ? (
                            <Button variant="outline" size="sm" icon={RotateCcw} onClick={() => setResetTarget(p)}>
                              Reset Rev
                            </Button>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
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
              label="peserta RPL"
            />
          </div>
        </>
      ) : (
        /* TAB 2: EDITOR RUBRIK & REDAKSI NILAI RPL (EDITABEL OLEH ADMIN) */
        rubrik && (
          <div className="space-y-5">
            <Card
              title="Header & Redaksi Panduan Penilai RPL"
              accent="cyan"
              headerRight={
                <Button variant="primary" size="sm" icon={Save} loading={saving} onClick={handleSaveRubrik}>
                  Simpan Rubrik RPL
                </Button>
              }
            >
              <div className="space-y-3">
                <FormField label="Judul Rubrik Penilaian">
                  <Input
                    value={rubrik.judul || ''}
                    onChange={(e) => setRubrik((p) => ({ ...p, judul: e.target.value }))}
                  />
                </FormField>
                <FormField label="Redaksi Instruksi untuk Penilai">
                  <Textarea
                    rows={2}
                    value={rubrik.deskripsi || ''}
                    onChange={(e) => setRubrik((p) => ({ ...p, deskripsi: e.target.value }))}
                  />
                </FormField>
              </div>
            </Card>

            {(rubrik.komponen || []).map((comp, cIdx) => (
              <Card
                key={comp.key}
                title={`Komponen ${cIdx + 1}: ${comp.judul}`}
                headerRight={
                  <Button variant="outline" size="sm" icon={Plus} onClick={() => addLevel(cIdx)}>
                    Tambah Opsi Nilai
                  </Button>
                }
              >
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormField label="Judul Komponen">
                      <Input
                        value={comp.judul}
                        onChange={(e) => updateKomponenField(cIdx, 'judul', e.target.value)}
                      />
                    </FormField>
                    <FormField label="Redaksi / Aspek yang Dinilai">
                      <Input
                        value={comp.redaksi}
                        onChange={(e) => updateKomponenField(cIdx, 'redaksi', e.target.value)}
                      />
                    </FormField>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-700">Skala Nilai &amp; Redaksi Kriteria:</p>
                    {comp.levels.map((lvl, lIdx) => (
                      <div key={lIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="sm:col-span-3">
                          <Input
                            value={lvl.label}
                            placeholder="Label (mis. Baik)"
                            onChange={(e) => updateLevelField(cIdx, lIdx, 'label', e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <Input
                            type="number"
                            value={lvl.nilai}
                            placeholder="Nilai"
                            onChange={(e) => updateLevelField(cIdx, lIdx, 'nilai', e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-6">
                          <Input
                            value={lvl.deskripsi}
                            placeholder="Redaksi keterangan nilai..."
                            onChange={(e) => updateLevelField(cIdx, lIdx, 'deskripsi', e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <Button variant="outline" size="sm" icon={Trash2} onClick={() => removeLevel(cIdx, lIdx)} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            ))}

            <div className="flex justify-end">
              <Button variant="primary" size="lg" icon={Save} loading={saving} onClick={handleSaveRubrik}>
                Simpan Seluruh Perubahan Rubrik RPL
              </Button>
            </div>
          </div>
        )
      )}

      {tab === 'pengaturan' && (
        <form onSubmit={handleSaveRplSettings} className="space-y-4 max-w-3xl">
          <StatusBanner tone="info" title="Prasyarat Penyelesaian Lapor Diri untuk Akses RPL">
            Jika aturan ini diaktifkan, peserta yang belum mengirim formulir <strong>Lapor Diri</strong> tidak dapat membuka atau mengisi menu <strong>RPL</strong> dan akan melihat redaksi pengumuman di bawah ini.
          </StatusBanner>

          <Card title="Aturan Akses Modul RPL Peserta" icon={Lock} accent="cyan">
            <div className="space-y-4">
              <FormField label="Status Prasyarat Lapor Diri Sebelum Akses RPL">
                <Select
                  value={rplSettings.rplRequireLaporDiri}
                  onChange={(e) => setRplSettings((p) => ({ ...p, rplRequireLaporDiri: e.target.value }))}
                >
                  <option value="Ya">Aktif — Peserta Wajib Menyelesaikan Lapor Diri Terlebih Dahulu</option>
                  <option value="Tidak">Non-Aktif — Peserta Dapat Mengakses RPL Tanpa Menunggu Lapor Diri</option>
                </Select>
              </FormField>

              <FormField label="Judul Pemberitahuan Saat RPL Terkunci">
                <Input
                  value={rplSettings.rplLockTitle}
                  onChange={(e) => setRplSettings((p) => ({ ...p, rplLockTitle: e.target.value }))}
                  placeholder="Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu"
                />
              </FormField>

              <FormField label="Redaksi Pesan kepada Peserta">
                <Textarea
                  rows={3}
                  value={rplSettings.rplLockMessage}
                  onChange={(e) => setRplSettings((p) => ({ ...p, rplLockMessage: e.target.value }))}
                  placeholder="Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL."
                />
              </FormField>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Pratinjau Tampilan Peserta (jika belum Lapor Diri)
                </p>
                <p className="text-sm font-extrabold text-slate-900">
                  {rplSettings.rplLockTitle || 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu'}
                </p>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {rplSettings.rplLockMessage || 'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.'}
                </p>
              </div>

              <div className="pt-1 flex justify-end">
                <Button type="submit" variant="primary" icon={Save} loading={savingSettings}>
                  Simpan Pengaturan RPL
                </Button>
              </div>
            </div>
          </Card>
        </form>
      )}

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset Kuota Revisi RPL"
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
            placeholder="Alasan reset kuota revisi RPL..."
          />
        </FormField>
      </Modal>

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />

      <MasterAndPlottingModal
        key={`rpl-io-${ioModalOpen}-${ioModalMode}`}
        open={ioModalOpen}
        initialMode={ioModalMode}
        peserta={peserta}
        staff={staff}
        onClose={() => setIoModalOpen(false)}
        onSuccess={loadData}
      />
    </PageTransition>
  );
}
