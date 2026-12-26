import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { downloadRplExportXlsx } from '../../utils/excelTemplateUtils';
import {
  DEFAULT_LPTK_SHARED_TABLE,
  DEFAULT_RPL_SUB_INDIKATOR,
  RPL_MAX_REVISI,
  getRplAssessmentProgress,
  getRplComponents,
  hasAnyKelasInPeserta,
  hasRealKelas,
  normalizeLptkSharedTable,
} from '../../utils/rplUtils';
import { formatWibDateTime } from '../../utils/dateUtils';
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
import QuickPlotModal from '../../components/shared/QuickPlotModal';
import ModuleStatusControlCard from '../../components/shared/ModuleStatusControlCard';
import RplMassScoreSection from './RplMassScoreSection';
import RubrikPusatEditor from './RubrikPusatEditor';
import RplPusatMassScoreSection from './RplPusatMassScoreSection';

export default function AdminRplPage({ viewMode = 'monitoring', onNavigate }) {
  const { bootstrap, updateSettingsLocal } = useConfig();
  const { showToast } = useToast();

  const [tab, setTab] = useState(viewMode); // 'monitoring' | 'plotting' | 'rubrik' | 'rubrik-pusat' | 'input-massal' | 'input-massal-pusat' | 'pengaturan'
  useEffect(() => {
    setTab(viewMode);
  }, [viewMode]);

  const { peserta, staff, loading, forceRefresh: refreshMonitoring } = useMonitoringData();
  const [rubrik, setRubrik] = useState(null);
  const [rubrikPusat, setRubrikPusat] = useState(null);
  const [rplSettings, setRplSettings] = useState({
    rplActiveRubrikType: 'lptk',
    rplRequireLaporDiri: 'Ya',
    rplLockTitle: 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu',
    rplLockMessage:
      'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    if (bootstrap.settings) {
      setRplSettings({
        rplActiveRubrikType: bootstrap.settings.rplActiveRubrikType === 'pusat' ? 'pusat' : 'lptk',
        rplRequireLaporDiri: bootstrap.settings.rplRequireLaporDiri || 'Ya',
        rplLockTitle:
          bootstrap.settings.rplLockTitle ||
          'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu',
        rplLockMessage:
          bootstrap.settings.rplLockMessage ||
          'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.',
      });
    }
  }, [bootstrap.settings]);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'filled' | 'empty'
  const [assessFilter, setAssessFilter] = useState('all'); // 'all' | 'pending' | 'partial' | 'complete'
  const [mapelFilter, setMapelFilter] = useState('all');
  const [kelasFilter, setKelasFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });
  const [resetTarget, setResetTarget] = useState(null);
  const [targetRevisiVal, setTargetRevisiVal] = useState('0');
  const [resetCatatan, setResetCatatan] = useState('');
  const [saving, setSaving] = useState(false);
  const [ioModalOpen, setIoModalOpen] = useState(false);
  const [ioModalMode, setIoModalMode] = useState('rpl_io');
  const [quickPlotOpen, setQuickPlotOpen] = useState(false);
  const [confirmRubrikResetOpen, setConfirmRubrikResetOpen] = useState(false);
  const [fixingRubrik, setFixingRubrik] = useState(false);

  const loadRubrik = useCallback(async () => {
    const [rubRes, pusatRes] = await Promise.all([
      callApi('rpl.getRubrik'),
      callApi('rpl.getRubrikPusat'),
    ]);
    if (rubRes?.ok && rubRes.data) setRubrik(rubRes.data);
    if (pusatRes?.ok && pusatRes.data) setRubrikPusat(pusatRes.data);
  }, []);

  const loadData = useCallback(async () => {
    await Promise.all([refreshMonitoring(), loadRubrik()]);
  }, [refreshMonitoring, loadRubrik]);

  useEffect(() => {
    loadRubrik();
  }, [loadRubrik]);

  const rplComponents = useMemo(() => getRplComponents(rubrik), [rubrik]);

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

  const hasAnyKelas = useMemo(() => hasAnyKelasInPeserta(activePeserta), [activePeserta]);

  const mapelOptions = useMemo(() => {
    const set = new Set();
    activePeserta.forEach((p) => {
      if (p.mapel && p.mapel !== '-') set.add(p.mapel);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [activePeserta]);

  const kelasOptions = useMemo(() => {
    if (!hasAnyKelas) return [];
    const set = new Set();
    activePeserta.forEach((p) => {
      if (hasRealKelas(p.kelas)) set.add(String(p.kelas).trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  }, [activePeserta, hasAnyKelas]);

  const enrichedPeserta = useMemo(
    () =>
      activePeserta.map((p) => ({
        ...p,
        _namaDisplay: p.laporDiri?.namaLengkap || p.nama || '',
        _rplProg: getRplAssessmentProgress(p.rpl, p.rpl?.assessment, rubrik),
      })),
    [activePeserta, rubrik]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedPeserta.filter((p) => {
      if (statusFilter === 'filled' && !p.rpl?.filled) return false;
      if (statusFilter === 'empty' && p.rpl?.filled) return false;
      if (assessFilter !== 'all') {
        if (assessFilter === 'pending' && !(p.rpl?.filled && p._rplProg.assessedCount === 0)) return false;
        if (assessFilter === 'partial' && !(p.rpl?.filled && p._rplProg.assessedCount > 0 && p._rplProg.pct < 100)) {
          return false;
        }
        if (assessFilter === 'complete' && p._rplProg.pct !== 100) return false;
      }
      if (mapelFilter !== 'all' && p.mapel !== mapelFilter) return false;
      if (hasAnyKelas && kelasFilter !== 'all') {
        if (kelasFilter === '__EMPTY__' && hasRealKelas(p.kelas)) return false;
        if (kelasFilter !== '__EMPTY__' && String(p.kelas || '').trim() !== kelasFilter) return false;
      }
      if (q) {
        const hay = `${p.noAkun} ${p.nim || ''} ${p._namaDisplay} ${p.nama} ${p.mapel || ''} ${
          hasRealKelas(p.kelas) ? p.kelas : ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedPeserta, query, statusFilter, assessFilter, mapelFilter, kelasFilter, hasAnyKelas]);

  const stats = useMemo(() => {
    const total = filtered.length;
    const filled = filtered.filter((p) => p.rpl?.filled).length;
    const empty = total - filled;
    const assessed100 = filtered.filter((p) => p._rplProg.pct === 100).length;
    const assessedPartial = filtered.filter(
      (p) => p._rplProg.assessedCount > 0 && p._rplProg.pct < 100
    ).length;
    const waitingAssess = filtered.filter((p) => p.rpl?.filled && p._rplProg.assessedCount === 0).length;
    const filledPct = total ? Math.round((filled / total) * 100) : 0;
    const emptyPct = total ? Math.round((empty / total) * 100) : 0;
    const assessedPct = total ? Math.round((assessed100 / total) * 100) : 0;
    return {
      total,
      filled,
      empty,
      assessed100,
      assessedPartial,
      waitingAssess,
      filledPct,
      emptyPct,
      assessedPct,
    };
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedFiltered = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, assessFilter, mapelFilter, kelasFilter]);

  const componentBreakdown = useMemo(
    () =>
      rplComponents.map((comp) => {
        let uploaded = 0;
        let scored = 0;
        filtered.forEach((p) => {
          if (p.rpl?.filled && p.rpl?.[comp.key]) uploaded++;
          if (p._rplProg.completedKeys?.[comp.key]) scored++;
        });
        const total = filtered.length;
        return {
          ...comp,
          uploaded,
          scored,
          uploadPct: total ? Math.round((uploaded / total) * 100) : 0,
          scorePct: uploaded ? Math.round((scored / uploaded) * 100) : 0,
        };
      }),
    [filtered, rplComponents]
  );

  const mapelSummary = useMemo(() => {
    const map = {};
    filtered.forEach((p) => {
      const m = p.mapel || 'Tidak Diketahui';
      if (!map[m]) map[m] = { label: m, total: 0, filled: 0, assessed100: 0 };
      map[m].total++;
      if (p.rpl?.filled) map[m].filled++;
      if (p._rplProg.pct === 100) map[m].assessed100++;
    });
    return Object.values(map).sort((a, b) => b.total - a.total || a.label.localeCompare(b.label, 'id'));
  }, [filtered]);

  const classSummary = useMemo(() => {
    if (!hasAnyKelas) return [];
    const map = {};
    filtered.forEach((p) => {
      const k = hasRealKelas(p.kelas) ? String(p.kelas).trim() : 'Belum Ada Kelas';
      if (!map[k]) map[k] = { kelas: k, total: 0, filled: 0, assessed100: 0 };
      map[k].total++;
      if (p.rpl?.filled) map[k].filled++;
      if (p._rplProg.pct === 100) map[k].assessed100++;
    });
    return Object.values(map).sort((a, b) => a.kelas.localeCompare(b.kelas, 'id', { numeric: true }));
  }, [filtered, hasAnyKelas]);

  const hasActiveFilter =
    Boolean(query.trim()) ||
    statusFilter !== 'all' ||
    assessFilter !== 'all' ||
    mapelFilter !== 'all' ||
    kelasFilter !== 'all';

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setAssessFilter('all');
    setMapelFilter('all');
    setKelasFilter('all');
  };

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

  const openRevisiQuotaModal = (p) => {
    setResetTarget(p);
    setTargetRevisiVal('0');
    setResetCatatan('');
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      const parsedTarget = Math.max(0, Math.min(RPL_MAX_REVISI, Number(targetRevisiVal) || 0));
      const res = await callApi('admin.resetRevisi', {
        noAkun: resetTarget.noAkun,
        modul: 'rpl',
        targetRevisi: parsedTarget,
        catatan:
          resetCatatan ||
          `Pengaturan kuota revisi RPL ke ${parsedTarget}/${RPL_MAX_REVISI} (Sisa ${RPL_MAX_REVISI - parsedTarget}x edit) oleh Admin`,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal memperbarui kuota revisi.');
      showToast(
        'success',
        `Kuota revisi RPL ${resetTarget._namaDisplay || resetTarget.nama} diatur ke ${parsedTarget}/${RPL_MAX_REVISI} (Sisa ${RPL_MAX_REVISI - parsedTarget}x edit).`
      );
      setResetTarget(null);
      setResetCatatan('');
      loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui kuota revisi.');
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

  const updateSubIndikator = (compIdx, subIdx, val) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      const list = Array.isArray(next.komponen[compIdx].subIndikator)
        ? [...next.komponen[compIdx].subIndikator]
        : [...DEFAULT_RPL_SUB_INDIKATOR];
      list[subIdx] = val;
      next.komponen[compIdx].subIndikator = list;
      return next;
    });
  };

  const addSubIndikator = (compIdx) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      const list = Array.isArray(next.komponen[compIdx].subIndikator)
        ? [...next.komponen[compIdx].subIndikator]
        : [...DEFAULT_RPL_SUB_INDIKATOR];
      list.push('Sub-Indikator Baru');
      next.komponen[compIdx].subIndikator = list;
      return next;
    });
  };

  const removeSubIndikator = (compIdx, subIdx) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      const list = Array.isArray(next.komponen[compIdx].subIndikator)
        ? [...next.komponen[compIdx].subIndikator]
        : [...DEFAULT_RPL_SUB_INDIKATOR];
      if (list.length <= 1) return prev;
      list.splice(subIdx, 1);
      next.komponen[compIdx].subIndikator = list;
      return next;
    });
  };

  // Shared Table (1 tabel untuk 5 RPL) handlers
  const setLptkMode = (nextMode) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      next.lptkMode = nextMode;
      if (!next.sharedTable) next.sharedTable = normalizeLptkSharedTable(DEFAULT_LPTK_SHARED_TABLE);
      return next;
    });
  };

  const updateSharedColVal = (colIdx, val) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      const tbl = normalizeLptkSharedTable(next.sharedTable);
      tbl.columns[colIdx].nilai = val === '' ? '' : Number(val);
      next.sharedTable = tbl;
      return next;
    });
  };

  const addSharedCol = () => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      const tbl = normalizeLptkSharedTable(next.sharedTable);
      const newId = `col_${Date.now()}`;
      tbl.columns.push({ id: newId, nilai: '' });
      tbl.rows.forEach((r) => {
        if (!r.deskripsi) r.deskripsi = {};
        r.deskripsi[newId] = '';
      });
      next.sharedTable = tbl;
      return next;
    });
  };

  const removeSharedCol = (colIdx) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      const tbl = normalizeLptkSharedTable(next.sharedTable);
      if (tbl.columns.length <= 1) return prev;
      const removed = tbl.columns.splice(colIdx, 1)[0];
      if (removed?.id) tbl.rows.forEach((r) => { if (r.deskripsi) delete r.deskripsi[removed.id]; });
      next.sharedTable = tbl;
      return next;
    });
  };

  const updateSharedRowLabel = (rowIdx, val) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      const tbl = normalizeLptkSharedTable(next.sharedTable);
      tbl.rows[rowIdx].label = val;
      next.sharedTable = tbl;
      return next;
    });
  };

  const updateSharedRowDesk = (rowIdx, colId, val) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      const tbl = normalizeLptkSharedTable(next.sharedTable);
      if (!tbl.rows[rowIdx].deskripsi) tbl.rows[rowIdx].deskripsi = {};
      tbl.rows[rowIdx].deskripsi[colId] = val;
      next.sharedTable = tbl;
      return next;
    });
  };

  const addSharedRow = () => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      const tbl = normalizeLptkSharedTable(next.sharedTable);
      const desk = {};
      tbl.columns.forEach((c) => { desk[c.id] = ''; });
      tbl.rows.push({ id: `sub_${Date.now()}`, label: 'Sub-Indikator Baru', deskripsi: desk });
      next.sharedTable = tbl;
      return next;
    });
  };

  const removeSharedRow = (rowIdx) => {
    setRubrik((prev) => {
      const next = structuredClone(prev);
      const tbl = normalizeLptkSharedTable(next.sharedTable);
      if (tbl.rows.length <= 1) return prev;
      tbl.rows.splice(rowIdx, 1);
      next.sharedTable = tbl;
      return next;
    });
  };

  const executeSaveRubrik = async ({ action = 'save', clearScores = false } = {}) => {
    if (action === 'fix') setFixingRubrik(true);
    else setSaving(true);
    try {
      const res = await callApi('admin.saveRplRubrik', { rubrik, action, clearScores });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan rubrik.');
      if (res.data) setRubrik(res.data);
      const cleared = Number(res.meta?.clearedScores || 0);
      if (action === 'fix') {
        showToast('success', `Rubrik RPL berhasil difiksasi (v${res.data?.fixedVersion || 1}). Template & upload nilai massal kini terbuka.`);
      } else if (cleared > 0) {
        showToast('warning', `Rubrik diubah setelah fixasi. ${cleared} data nilai RPL dikosongkan otomatis oleh sistem.`);
        refreshMonitoring();
      } else {
        showToast('success', 'Rubrik & redaksi nilai RPL disimpan & langsung berlaku di laman Penilai.');
      }
      setConfirmRubrikResetOpen(false);
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan rubrik.');
    } finally {
      setSaving(false);
      setFixingRubrik(false);
    }
  };

  const handleSaveRubrik = async () => {
    if (rubrik?.isFixed) {
      setConfirmRubrikResetOpen(true);
      return;
    }
    await executeSaveRubrik({ action: 'save', clearScores: false });
  };

  const handleSaveRplSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const nextPatch = {
        rplActiveRubrikType: rplSettings.rplActiveRubrikType === 'pusat' ? 'pusat' : 'lptk',
        rplRequireLaporDiri: rplSettings.rplRequireLaporDiri === 'Tidak' ? 'Tidak' : 'Ya',
        rplLockTitle:
          rplSettings.rplLockTitle.trim() ||
          'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu',
        rplLockMessage:
          rplSettings.rplLockMessage.trim() ||
          'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.',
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

  const renderFilterCard = () => (
    <Card>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-4 relative">
          <FormField label="Cari Peserta">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  hasAnyKelas
                    ? 'Nomor akun, NIM, nama lengkap, kelas...'
                    : 'Nomor akun, NIM, atau nama lengkap...'
                }
                className="pl-9"
              />
            </div>
          </FormField>
        </div>

        <div className="lg:col-span-2">
          <FormField label="Bidang Studi">
            <Select value={mapelFilter} onChange={(e) => setMapelFilter(e.target.value)}>
              <option value="all">Semua Bidang Studi</option>
              {mapelOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        {hasAnyKelas && (
          <div className="lg:col-span-2">
            <FormField label="Kelas">
              <Select value={kelasFilter} onChange={(e) => setKelasFilter(e.target.value)}>
                <option value="all">Semua Kelas</option>
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
                <option value="__EMPTY__">Belum Ada Kelas</option>
              </Select>
            </FormField>
          </div>
        )}

        <div className={hasAnyKelas ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <FormField label="Status Pengumpulan">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">Semua Pengumpulan</option>
              <option value="filled">Sudah Mengumpulkan</option>
              <option value="empty">Belum Mengumpulkan</option>
            </Select>
          </FormField>
        </div>

        <div className={hasAnyKelas ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <FormField label="Status Penilaian (5 Aspek)">
            <Select value={assessFilter} onChange={(e) => setAssessFilter(e.target.value)}>
              <option value="all">Semua Penilaian</option>
              <option value="pending">Belum Dinilai (0/5 • 0%)</option>
              <option value="partial">Proses Penilaian (&lt; 100%)</option>
              <option value="complete">Selesai Dinilai (5/5 • 100%)</option>
            </Select>
          </FormField>
        </div>
      </div>

      {hasActiveFilter && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-600 font-semibold">
            Menampilkan <strong>{filtered.length}</strong> dari <strong>{activePeserta.length}</strong> peserta aktif
          </span>
          <Button variant="outline" size="sm" onClick={clearFilters}>
            Reset Filter
          </Button>
        </div>
      )}
    </Card>
  );

  const renderKpiCards = () => (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Peserta Aktif</p>
            <p className="text-xl font-extrabold text-slate-900">{stats.total}</p>
          </div>
        </div>
      </Card>
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Sudah Mengumpulkan</p>
            <p className="text-xl font-extrabold text-cyan-700">
              {stats.filled} <span className="text-xs font-bold text-slate-400">({stats.filledPct}%)</span>
            </p>
          </div>
        </div>
      </Card>
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Belum Mengumpulkan</p>
            <p className="text-xl font-extrabold text-amber-700">
              {stats.empty} <span className="text-xs font-bold text-slate-400">({stats.emptyPct}%)</span>
            </p>
          </div>
        </div>
      </Card>
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Penilaian Selesai (5/5 • 100%)</p>
            <p className="text-xl font-extrabold text-emerald-700">
              {stats.assessed100}{' '}
              <span className="text-xs font-bold text-slate-400">
                ({stats.assessedPct}%{stats.assessedPartial > 0 ? ` • +${stats.assessedPartial} proses` : ''})
              </span>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tab === 'monitoring'
              ? 'Monitoring RPL'
              : tab === 'rubrik'
              ? 'Rubrik & Redaksi Nilai (LPTK)'
              : tab === 'rubrik-pusat'
              ? 'Rubrik & Redaksi Nilai (Pusat)'
              : tab === 'input-massal'
              ? 'Input Massal Nilai RPL (LPTK)'
              : tab === 'input-massal-pusat'
              ? 'Input Massal Nilai RPL (Pusat)'
              : tab === 'pengaturan'
              ? 'Pengaturan RPL'
              : 'Data & Plotting Penilai RPL'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {tab !== 'pengaturan' && tab !== 'rubrik' && tab !== 'rubrik-pusat' && tab !== 'input-massal' && tab !== 'input-massal-pusat' && (
            <>
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const exportList = hasActiveFilter ? filtered : activePeserta;
                  const total = await downloadRplExportXlsx(exportList, staff, rubrik);
                  showToast('success', `Export Data RPL (.xlsx) diunduh (${total} peserta aktif).`);
                }}
              >
                Export RPL (.xlsx)
              </Button>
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
              <Button
                variant="cyan"
                size="sm"
                icon={Zap}
                onClick={() => setQuickPlotOpen(true)}
              >
                Plotting Cepat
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
              Rubrik (LPTK)
            </button>
            <button
              type="button"
              onClick={() => setTab('rubrik-pusat')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                tab === 'rubrik-pusat' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Rubrik (Pusat)
            </button>
            <button
              type="button"
              onClick={() => setTab('input-massal')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                tab === 'input-massal' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Massal (LPTK)
            </button>
            <button
              type="button"
              onClick={() => setTab('input-massal-pusat')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                tab === 'input-massal-pusat' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Massal (Pusat)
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

      {tab === 'monitoring' && (
        <div className="space-y-5">
          {renderFilterCard()}
          {renderKpiCards()}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Visualisasi 1: Distribusi Status Pengumpulan & 5 Penilaian (100%) */}
            <Card
              title="Distribusi Pengumpulan & Progres 5 Penilaian (100%)"
              subtitle="Proporsi peserta aktif berdasarkan kelengkapan pengumpulan dan penilaian penilai RPL"
              icon={BarChart3}
            >
              <div className="space-y-3.5">
                {[
                  {
                    label: 'Selesai Dinilai (5/5 Aspek • 100%)',
                    count: stats.assessed100,
                    color: '#10b981',
                  },
                  {
                    label: 'Proses Penilaian (1–4/5 Aspek • 20%–80%)',
                    count: stats.assessedPartial,
                    color: '#06b6d4',
                  },
                  {
                    label: 'Sudah Mengumpulkan — Belum Dinilai (0/5 • 0%)',
                    count: stats.waitingAssess,
                    color: '#f59e0b',
                  },
                  {
                    label: 'Belum Mengumpulkan Portofolio RPL',
                    count: stats.empty,
                    color: '#94a3b8',
                  },
                ].map((row) => {
                  const pct = stats.total ? Math.round((row.count / stats.total) * 100) : 0;
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">{row.label}</span>
                        <span className="font-mono font-bold text-slate-900">
                          {row.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.4 }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: row.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Visualisasi 2: Kelengkapan & Penilaian per 5 Aspek Rubrik */}
            <Card
              title="Progres per 5 Komponen Portofolio RPL"
              subtitle="Perbandingan unggahan folder Drive vs komponen yang telah dinilai penilai"
              icon={BookOpenCheck}
            >
              <div className="space-y-3.5">
                {componentBreakdown.map((comp, idx) => (
                  <div key={comp.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800 truncate">
                        {idx + 1}. {comp.judul}
                      </span>
                      <span className="text-[11px] font-mono text-slate-600 shrink-0">
                        Kumpul: <strong>{comp.uploaded}</strong> ({comp.uploadPct}%) · Dinilai:{' '}
                        <strong className="text-emerald-700">{comp.scored}</strong> ({comp.scorePct}%)
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden" title="Terkumpul">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${comp.uploadPct}%` }}
                          transition={{ duration: 0.35 }}
                          className="h-full bg-blue-600 rounded-full"
                        />
                      </div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden" title="Sudah Dinilai">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${comp.scorePct}%` }}
                          transition={{ duration: 0.35 }}
                          className="h-full bg-emerald-500 rounded-full"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Visualisasi 3: Progres per Bidang Studi */}
          <Card
            title="Visualisasi Progres RPL per Bidang Studi"
            subtitle="Menampilkan perbandingan peserta yang sudah mengumpulkan dan yang sudah selesai dinilai (5/5 = 100%)"
          >
            {mapelSummary.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">Tidak ada data sesuai filter.</p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {mapelSummary.map((m) => {
                  const collectPct = m.total ? Math.round((m.filled / m.total) * 100) : 0;
                  const donePct = m.total ? Math.round((m.assessed100 / m.total) * 100) : 0;
                  return (
                    <div key={m.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-900">{m.label}</span>
                        <div className="flex items-center gap-3 font-mono text-[11px]">
                          <span className="text-slate-600">Total: <strong>{m.total}</strong></span>
                          <span className="text-blue-700">Kumpul: <strong>{m.filled}</strong> ({collectPct}%)</span>
                          <span className="text-emerald-700">Nilai 100%: <strong>{m.assessed100}</strong> ({donePct}%)</span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full bg-slate-200/70 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-emerald-500 transition-all"
                          style={{ width: `${donePct}%` }}
                          title={`Selesai Dinilai: ${donePct}%`}
                        />
                        <div
                          className="h-full bg-cyan-500 transition-all"
                          style={{ width: `${Math.max(0, collectPct - donePct)}%` }}
                          title={`Sudah Kumpul Menunggu/Proses Nilai: ${Math.max(0, collectPct - donePct)}%`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Visualisasi 4 (Kondisional): Progres per Kelas hanya tampil jika kelas sudah diinput */}
          {hasAnyKelas && (
            <Card
              title="Visualisasi Progres RPL per Kelas"
              subtitle="Ditampilkan otomatis karena data pembagian kelas sudah diinput"
            >
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {classSummary.map((c) => {
                  const collectPct = c.total ? Math.round((c.filled / c.total) * 100) : 0;
                  const donePct = c.total ? Math.round((c.assessed100 / c.total) * 100) : 0;
                  return (
                    <div key={c.kelas} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-900">{c.kelas}</span>
                        <div className="flex items-center gap-3 font-mono text-[11px]">
                          <span className="text-slate-600">Total: <strong>{c.total}</strong></span>
                          <span className="text-blue-700">Kumpul: <strong>{c.filled}</strong> ({collectPct}%)</span>
                          <span className="text-emerald-700">Nilai 100%: <strong>{c.assessed100}</strong> ({donePct}%)</span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full bg-slate-200/70 rounded-full overflow-hidden flex">
                        <div className="h-full bg-emerald-500 transition-all" style={{ width: `${donePct}%` }} />
                        <div
                          className="h-full bg-cyan-500 transition-all"
                          style={{ width: `${Math.max(0, collectPct - donePct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      )}

      {tab === 'plotting' && (
        <div className="space-y-5">
          {renderKpiCards()}
          {renderFilterCard()}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">No</th>
                    <th className="px-4 py-3">Nomor Akun, NIM &amp; Nama Lengkap</th>
                    {hasAnyKelas && <th className="px-4 py-3">Kelas</th>}
                    <th className="px-4 py-3">Link Folder RPL (Sesuai Judul)</th>
                    <th className="px-4 py-3">Status Penilaian (5 Aspek) &amp; Kuota Revisi</th>
                    <th className="px-4 py-3">Plot Penilai RPL</th>
                    <th className="px-4 py-3">Aksi Revisi Kuota</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading && peserta.length === 0 ? (
                    <tr>
                      <td colSpan={hasAnyKelas ? 7 : 6} className="px-4 py-8 text-center text-slate-500">
                        Memuat data RPL...
                      </td>
                    </tr>
                  ) : pagedFiltered.length === 0 ? (
                    <tr>
                      <td colSpan={hasAnyKelas ? 7 : 6} className="px-4 py-8 text-center text-slate-500">
                        Tidak ada data sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    pagedFiltered.map((p, idx) => {
                      const prog = p._rplProg;
                      const revCount = Number(p.rpl?.revisiStatus || 0);
                      const sisaRev = Math.max(0, RPL_MAX_REVISI - revCount);
                      return (
                        <tr key={p.noAkun} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono text-slate-500">
                            {(safePage - 1) * pageSize + idx + 1}
                          </td>
                          <td className="px-4 py-3 min-w-[220px]">
                            <p className="font-bold text-slate-900">{p._namaDisplay}</p>
                            <p className="font-mono text-slate-500">
                              Akun: {p.noAkun} • NIM: {p.nim && p.nim !== '-' ? p.nim : '-'}
                            </p>
                            <p className="text-[11px] font-semibold text-blue-700 mt-0.5">{p.mapel || '-'}</p>
                          </td>
                          {hasAnyKelas && (
                            <td className="px-4 py-3 whitespace-nowrap">
                              {hasRealKelas(p.kelas) ? (
                                <Badge tone="info">{p.kelas}</Badge>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                          )}
                          <td className="px-4 py-3 min-w-[280px]">
                            {p.rpl?.filled ? (
                              <div className="flex flex-wrap gap-1.5">
                                {rplComponents.map((comp) => (
                                  <Button
                                    key={comp.key}
                                    variant="outline"
                                    size="sm"
                                    icon={FolderOpen}
                                    disabled={!p.rpl[comp.key]}
                                    onClick={() =>
                                      setPreview({
                                        open: true,
                                        url: p.rpl[comp.key],
                                        title: `${comp.judul} — ${p._namaDisplay}`,
                                      })
                                    }
                                  >
                                    {comp.judul}
                                  </Button>
                                ))}
                              </div>
                            ) : (
                              <Badge tone="neutral">Belum Mengumpulkan</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 min-w-[205px] space-y-1.5">
                            {p.rpl?.filled ? (
                              <>
                                <div className="flex items-center justify-between gap-1.5">
                                  <Badge
                                    tone={
                                      prog.pct === 100
                                        ? 'success'
                                        : prog.pct > 0
                                        ? 'info'
                                        : 'warning'
                                    }
                                  >
                                    Penilaian: {prog.assessedCount}/{prog.total} ({prog.pct}%)
                                  </Badge>
                                  {prog.assessedCount > 0 && (
                                    <Badge tone="purple" icon={Award}>
                                      {prog.rataRata.toFixed(1)}
                                    </Badge>
                                  )}
                                </div>
                                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      prog.pct === 100
                                        ? 'bg-emerald-500'
                                        : prog.pct > 0
                                        ? 'bg-cyan-500'
                                        : 'bg-slate-200'
                                    }`}
                                    style={{ width: `${prog.pct}%` }}
                                  />
                                </div>
                                <p className="text-[11px] font-semibold text-slate-600">
                                  Kuota Edit: <strong>{revCount}/{RPL_MAX_REVISI}</strong>{' '}
                                  <span className={sisaRev === 0 ? 'text-red-600' : 'text-emerald-700'}>
                                    (Sisa {sisaRev}x)
                                  </span>
                                </p>
                              </>
                            ) : (
                              <Badge tone="neutral">Belum Mengumpulkan (0/5 • 0%)</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 min-w-[200px]">
                            <select
                              value={p.verifikatorRpl || ''}
                              onChange={(e) => handlePlotPenilai(p.noAkun, e.target.value)}
                              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white font-medium text-slate-800"
                            >
                              <option value="">-- Belum Diplot --</option>
                              {rplAssessors.map((st) => (
                                <option key={st.staffId} value={st.staffId}>
                                  {st.nama}
                                  {st.statusAkun !== 'Aktif' ? ` (${st.statusAkun})` : ''}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {p.rpl?.filled ? (
                              <Button
                                variant="orange"
                                size="sm"
                                icon={RotateCcw}
                                onClick={() => openRevisiQuotaModal(p)}
                              >
                                Revisi Kuota
                              </Button>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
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
        </div>
      )}

      {tab === 'rubrik' && rubrik && (
        <div className="space-y-5">
          {rubrik.isFixed ? (
            <StatusBanner tone="success" title={`Rubrik Sudah Difiksasi (v${rubrik.fixedVersion || 1})`}>
              Template &amp; upload nilai pada menu <strong>Input Massal Penilaian RPL</strong> telah aktif
              {rubrik.fixedAt ? ` (difiksasi pada ${formatWibDateTime(rubrik.fixedAt)})` : ''}.{' '}
              <strong>Perhatian:</strong> Jika Anda mengubah dan menyimpan rubrik ini setelah difiksasi, seluruh nilai RPL yang telah diisikan akan dikosongkan otomatis oleh sistem.
            </StatusBanner>
          ) : (
            <StatusBanner tone="warning" title="Rubrik Belum Difiksasi">
              Template Excel pada menu <strong>Input Massal Penilaian RPL</strong> masih terkunci sampai Anda menekan tombol <strong>Fixasi Rubrik</strong> di bawah ini.
            </StatusBanner>
          )}

          <Card
            title="Header & Redaksi Panduan Penilai RPL"
            accent="cyan"
            headerRight={
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={rubrik.isFixed ? 'success' : 'warning'} icon={rubrik.isFixed ? ShieldCheck : Lock}>
                  {rubrik.isFixed ? `Fixed v${rubrik.fixedVersion || 1}` : 'Belum Difiksasi'}
                </Badge>
                <Button variant="outline" size="sm" icon={Save} loading={saving} onClick={handleSaveRubrik}>
                  Simpan Perubahan
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={ShieldCheck}
                  loading={fixingRubrik}
                  onClick={() => {
                    if (rubrik.isFixed) setConfirmRubrikResetOpen(true);
                    else executeSaveRubrik({ action: 'fix', clearScores: false });
                  }}
                >
                  {rubrik.isFixed ? 'Perbarui Fixasi' : 'Fixasi Rubrik'}
                </Button>
              </div>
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

              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-700 mb-2">Pilih Mode Rubrik LPTK:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setLptkMode('per_komponen')}
                    className={`text-left p-3.5 rounded-xl border-2 transition ${
                      rubrik.lptkMode !== 'tabel_bersama'
                        ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                        : 'border-slate-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900">Opsi 1: Rubrik Per Komponen</span>
                      <Badge tone={rubrik.lptkMode !== 'tabel_bersama' ? 'info' : 'neutral'}>
                        {rubrik.lptkMode !== 'tabel_bersama' ? 'Dipilih' : 'Pilih'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">Skala level &amp; deskripsi diatur terpisah pada masing-masing 5 komponen RPL.</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLptkMode('tabel_bersama')}
                    className={`text-left p-3.5 rounded-xl border-2 transition ${
                      rubrik.lptkMode === 'tabel_bersama'
                        ? 'border-cyan-600 bg-cyan-50/70 ring-2 ring-cyan-500/20'
                        : 'border-slate-200 bg-white hover:border-cyan-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900">Opsi 2: Rubrik Dalam Tabel (1 Tabel untuk 5 RPL)</span>
                      <Badge tone={rubrik.lptkMode === 'tabel_bersama' ? 'success' : 'neutral'}>
                        {rubrik.lptkMode === 'tabel_bersama' ? 'Dipilih' : 'Pilih'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">1 tabel sub-indikator bersama (90 / 80 / 70) dipakai untuk 5 RPL; nilai tiap RPL = rata-rata sub-indikator.</p>
                  </button>
                </div>
              </div>
            </div>
          </Card>

          {rubrik.lptkMode === 'tabel_bersama' && (() => {
            const tbl = normalizeLptkSharedTable(rubrik.sharedTable);
            return (
              <>
                <Card
                  title="Tabel Rubrik Bersama LPTK (Berlaku untuk 5 Komponen RPL)"
                  headerRight={
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" icon={Plus} onClick={addSharedCol}>
                        Tambah Kolom Nilai
                      </Button>
                      <Button variant="outline" size="sm" icon={Plus} onClick={addSharedRow}>
                        Tambah Sub-Indikator
                      </Button>
                    </div>
                  }
                >
                  <div className="border border-slate-300 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-xs min-w-[780px]">
                        <thead>
                          <tr>
                            <th className="border border-slate-300 bg-slate-100 px-3 py-2 text-center font-extrabold text-slate-900 w-[230px]">
                              Indikator / Nilai
                            </th>
                            {tbl.columns.map((col, cIdx) => (
                              <th key={col.id} className="border border-slate-300 bg-slate-100 px-2 py-1.5 min-w-[180px]">
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    step="1"
                                    value={col.nilai}
                                    onChange={(e) => updateSharedColVal(cIdx, e.target.value)}
                                    placeholder="Nilai"
                                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-extrabold text-slate-900 text-xs"
                                  />
                                  <button
                                    type="button"
                                    title="Hapus kolom"
                                    disabled={tbl.columns.length <= 1}
                                    onClick={() => removeSharedCol(cIdx)}
                                    className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {tbl.rows.map((row, rIdx) => (
                            <tr key={row.id} className="align-top bg-white">
                              <td className="border border-slate-300 p-2 bg-slate-50/70">
                                <div className="flex items-start gap-1">
                                  <textarea
                                    rows={3}
                                    value={row.label}
                                    onChange={(e) => updateSharedRowLabel(rIdx, e.target.value)}
                                    placeholder="Nama sub-indikator..."
                                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900 resize-y"
                                  />
                                  <button
                                    type="button"
                                    title="Hapus sub-indikator"
                                    disabled={tbl.rows.length <= 1}
                                    onClick={() => removeSharedRow(rIdx)}
                                    className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                              {tbl.columns.map((col) => (
                                <td key={col.id} className="border border-slate-300 p-1.5">
                                  <Textarea
                                    rows={3}
                                    value={row.deskripsi?.[col.id] || ''}
                                    onChange={(e) => updateSharedRowDesk(rIdx, col.id, e.target.value)}
                                    placeholder="Isi deskripsi indikator..."
                                    className="text-xs leading-snug"
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </Card>

                <Card title="Daftar 5 Komponen RPL (Menggunakan Tabel Bersama di Atas)">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(rubrik.komponen || []).map((comp, cIdx) => (
                      <div key={comp.key} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <FormField label={`Judul Komponen ${cIdx + 1}`}>
                          <Input
                            value={comp.judul}
                            onChange={(e) => updateKomponenField(cIdx, 'judul', e.target.value)}
                          />
                        </FormField>
                        <FormField label="Redaksi Singkat">
                          <Input
                            value={comp.redaksi}
                            onChange={(e) => updateKomponenField(cIdx, 'redaksi', e.target.value)}
                          />
                        </FormField>
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            );
          })()}

          {rubrik.lptkMode !== 'tabel_bersama' && (rubrik.komponen || []).map((comp, cIdx) => {
            const subList = Array.isArray(comp.subIndikator) && comp.subIndikator.length
              ? comp.subIndikator
              : DEFAULT_RPL_SUB_INDIKATOR;
            return (
              <Card
                key={comp.key}
                title={`Komponen ${cIdx + 1}: ${comp.judul}`}
                headerRight={
                  <div className="flex flex-wrap gap-1.5">
                    <Button variant="outline" size="sm" icon={Plus} onClick={() => addSubIndikator(cIdx)}>
                      Tambah Sub-Indikator
                    </Button>
                    <Button variant="outline" size="sm" icon={Plus} onClick={() => addLevel(cIdx)}>
                      Tambah Opsi Nilai
                    </Button>
                  </div>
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

                  <div className="space-y-2 p-3 rounded-xl bg-cyan-50/50 border border-cyan-200/70">
                    <p className="text-xs font-bold text-cyan-950">
                      Sub-Indikator (Header Kolom Merge Excel Penilaian Massal):
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      {subList.map((subTitle, sIdx) => (
                        <div key={sIdx} className="flex items-center gap-1.5">
                          <Input
                            value={subTitle}
                            placeholder={`Sub-indikator ${sIdx + 1}`}
                            onChange={(e) => updateSubIndikator(cIdx, sIdx, e.target.value)}
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            icon={Trash2}
                            disabled={subList.length <= 1}
                            onClick={() => removeSubIndikator(cIdx, sIdx)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-700">Skala Nilai &amp; Redaksi Kriteria:</p>
                    {comp.levels.map((lvl, lIdx) => (
                      <div
                        key={lIdx}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                      >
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
            );
          })}

          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" size="lg" icon={Save} loading={saving} onClick={handleSaveRubrik}>
              Simpan Perubahan Rubrik
            </Button>
            <Button
              variant="emerald"
              size="lg"
              icon={ShieldCheck}
              loading={fixingRubrik}
              onClick={() => {
                if (rubrik.isFixed) setConfirmRubrikResetOpen(true);
                else executeSaveRubrik({ action: 'fix', clearScores: false });
              }}
            >
              {rubrik.isFixed ? 'Perbarui Fixasi Rubrik' : 'Fixasi Rubrik Sekarang'}
            </Button>
          </div>
        </div>
      )}

      {tab === 'rubrik-pusat' && rubrikPusat && (
        <RubrikPusatEditor
          rubrikPusat={rubrikPusat}
          setRubrikPusat={setRubrikPusat}
          onAfterChange={loadRubrik}
        />
      )}

      {tab === 'input-massal' && (
        <RplMassScoreSection
          peserta={peserta}
          staff={staff}
          rubrik={rubrik}
          onNavigateTab={(nextTab) => setTab(nextTab)}
          onNavigateRoute={onNavigate}
          onRefresh={loadData}
        />
      )}

      {tab === 'input-massal-pusat' && (
        <RplPusatMassScoreSection
          peserta={peserta}
          staff={staff}
          rubrikPusat={rubrikPusat}
          onNavigateTab={(nextTab) => setTab(nextTab)}
          onNavigateRoute={onNavigate}
        />
      )}

      {tab === 'pengaturan' && (
        <div className="space-y-5">
          <ModuleStatusControlCard
            moduleKey="rpl"
            title="Pengaturan Buka / Tutup RPL — Peserta"
          />

          <ModuleStatusControlCard
            moduleKey="staff-penilai-rpl"
            title="Pengaturan Buka / Tutup RPL — Verifikator / Penilai / Dosen"
          />

          <form onSubmit={handleSaveRplSettings} className="space-y-4">
            <Card title="Rubrik Aktif untuk Live Penilaian RPL (Penilai)" icon={Sliders} accent="purple">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRplSettings((p) => ({ ...p, rplActiveRubrikType: 'lptk' }))}
                  className={`text-left p-4 rounded-xl border-2 transition ${
                    rplSettings.rplActiveRubrikType === 'lptk'
                      ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                      : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-900">Rubrik LPTK (UIN)</span>
                    <Badge tone={rplSettings.rplActiveRubrikType === 'lptk' ? 'info' : 'neutral'}>
                      {rplSettings.rplActiveRubrikType === 'lptk' ? 'Aktif' : 'Pilih'}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Penilai menilai menggunakan 5 komponen &amp; sub-indikator LPTK. Nilai tersimpan di sheet <code>Nilai_RPL</code>.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setRplSettings((p) => ({ ...p, rplActiveRubrikType: 'pusat' }))}
                  className={`text-left p-4 rounded-xl border-2 transition ${
                    rplSettings.rplActiveRubrikType === 'pusat'
                      ? 'border-purple-600 bg-purple-50/70 ring-2 ring-purple-500/20'
                      : 'border-slate-200 bg-white hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-900">Rubrik Pusat (Panitia Nasional)</span>
                    <Badge tone={rplSettings.rplActiveRubrikType === 'pusat' ? 'purple' : 'neutral'}>
                      {rplSettings.rplActiveRubrikType === 'pusat' ? 'Aktif' : 'Pilih'}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Penilai menilai menggunakan tabel matriks Skor bulat, Bobot, TS &amp; Deskripsi. Nilai tersimpan di sheet <code>Nilai_RPL_Pusat</code>.
                  </p>
                </button>
              </div>
              <div className="mt-3 flex justify-end">
                <Button type="submit" variant="primary" size="sm" icon={Save} loading={savingSettings}>
                  Simpan Pilihan Rubrik
                </Button>
              </div>
            </Card>
            <StatusBanner tone="info" title="Prasyarat Penyelesaian Lapor Diri untuk Akses RPL">
              Jika aturan ini diaktifkan, peserta yang belum mengirim formulir <strong>Lapor Diri</strong> tidak dapat
              membuka atau mengisi menu <strong>RPL</strong> dan akan melihat redaksi pengumuman di bawah ini.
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
                  {rplSettings.rplLockMessage ||
                    'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.'}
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
        </div>
      )}

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Pengaturan & Revisi Kuota Edit RPL (Maksimal 3x)"
        subtitle={
          resetTarget
            ? `${resetTarget._namaDisplay || resetTarget.nama} (${resetTarget.noAkun}) • Pemakaian saat ini: ${
                resetTarget.rpl?.revisiStatus || 0
              }/${RPL_MAX_REVISI}`
            : ''
        }
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetTarget(null)}>
              Batal
            </Button>
            <Button variant="orange" icon={RotateCcw} loading={saving} onClick={handleReset}>
              Simpan Kuota Revisi
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Pilih Status Revisi Baru (Batas Maksimal 3x Edit)">
            <Select value={targetRevisiVal} onChange={(e) => setTargetRevisiVal(e.target.value)}>
              <option value="0">0/3 Terpakai — Sisa 3x Edit (Reset Penuh)</option>
              <option value="1">1/3 Terpakai — Sisa 2x Edit</option>
              <option value="2">2/3 Terpakai — Sisa 1x Edit</option>
              <option value="3">3/3 Terpakai — Kunci Permanen (Sisa 0x)</option>
            </Select>
          </FormField>
          <FormField label="Catatan Audit Revisi Kuota">
            <Input
              value={resetCatatan}
              onChange={(e) => setResetCatatan(e.target.value)}
              placeholder="Alasan penyesuaian kuota revisi RPL..."
            />
          </FormField>
        </div>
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

      <QuickPlotModal
        open={quickPlotOpen}
        onClose={() => setQuickPlotOpen(false)}
        type="rpl"
        peserta={peserta}
        staff={staff}
        onSuccess={loadData}
      />

      <Modal
        open={confirmRubrikResetOpen}
        onClose={() => setConfirmRubrikResetOpen(false)}
        title="Konfirmasi Perubahan Rubrik Setelah Fixasi"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmRubrikResetOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              icon={AlertTriangle}
              loading={saving}
              onClick={() => executeSaveRubrik({ action: 'save', clearScores: true })}
            >
              Ya, Ubah &amp; Kosongkan Nilai
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 font-semibold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Rubrik saat ini sudah dalam status <strong>Fixed (v{rubrik?.fixedVersion || 1})</strong>.
            </span>
          </div>
          <p>
            Jika Anda mengubah dan menyimpan rubrik di tengah jalan, <strong>seluruh nilai RPL yang telah diisikan sebelumnya (pada tabel Nilai_RPL &amp; status Data_RPL) akan dikosongkan otomatis oleh sistem</strong> agar seluruh penilaian tetap konsisten.
          </p>
          <p>
            Setelah menyimpan perubahan, Anda perlu menekan tombol <strong>Fixasi Rubrik</strong> kembali sebelum mengunduh ulang template Excel Input Massal.
          </p>
        </div>
      </Modal>
    </PageTransition>
  );
}
