import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileSpreadsheet,
  Filter,
  Link2,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  Sparkles,
  Trash2,
  UserX,
  Users,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { fetchMonitoring } from '../../services/monitoringStore';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { DEFAULT_LINEARITY_MASTER, evaluateLinearity } from '../../utils/linearityEngine';
import { downloadLinieritasPlottingExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import PageTransition from '../../components/ui/PageTransition';
import { FormField, Input, Select, Textarea } from '../../components/ui/Input';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../components/shared/DrivePreviewModal';
import StatusChangeModal from '../../components/shared/StatusChangeModal';
import MasterAndPlottingModal from '../../components/shared/MasterAndPlottingModal';
import ModuleStatusControlCard from '../../components/shared/ModuleStatusControlCard';
import LoadingBanner from '../../components/ui/LoadingBanner';

export default function VerifikasiLaporDiriAdminPage({ viewMode = 'verifikasi' }) {
  const { role, user } = useAuth();
  const { bootstrap, updateSettingsLocal } = useConfig();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState(viewMode);
  useEffect(() => {
    setActiveTab(viewMode);
  }, [viewMode]);

  const [juknisUrlInput, setJuknisUrlInput] = useState('');
  const [savingJuknis, setSavingJuknis] = useState(false);

  useEffect(() => {
    setJuknisUrlInput(
      bootstrap.settings?.juknisVerifikasiUrl ||
        'https://drive.google.com/file/d/1gZKpj8VJGP8r1JcDZgPUzAxkWLbnYhiZ/view?usp=sharing'
    );
  }, [bootstrap.settings?.juknisVerifikasiUrl]);

  const handleSaveJuknis = async (e) => {
    e.preventDefault();
    setSavingJuknis(true);
    try {
      const cleanUrl = juknisUrlInput.trim();
      const res = await callApi('admin.updateSettings', {
        settings: { juknisVerifikasiUrl: cleanUrl },
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan tautan Juknis.');
      updateSettingsLocal({ juknisVerifikasiUrl: cleanUrl });
      showToast('success', 'Link Juknis Verifikasi Linieritas berhasil disimpan & tampil di laman peserta.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan link Juknis.');
    } finally {
      setSavingJuknis(false);
    }
  };
  const [records, setRecords] = useState([]);
  const [staff, setStaff] = useState([]);
  const [pesertaMap, setPesertaMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [studyFilter, setStudyFilter] = useState('all');
  const [provFilter, setProvFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [autoFilter, setAutoFilter] = useState('all');
  const [memberFilter, setMemberFilter] = useState('all'); // 'all' | 'Aktif' | 'Non-Aktif'
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [selectedAkuns, setSelectedAkuns] = useState([]);
  const [batchSaving, setBatchSaving] = useState(false);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });
  const [statusTarget, setStatusTarget] = useState(null);
  const [linPlotOpen, setLinPlotOpen] = useState(false);

  // Master Linieritas state (Admin Editor)
  const [masterData, setMasterData] = useState(DEFAULT_LINEARITY_MASTER);
  const [selectedBidangIdx, setSelectedBidangIdx] = useState(0);
  const [newProdiLine, setNewProdiLine] = useState('');
  const [savingMaster, setSavingMaster] = useState(false);

  const hasLoadedRef = useRef(false);
  const loadRecords = useCallback(async ({ silent = false } = {}) => {
    const isSilent = silent || hasLoadedRef.current;
    if (!isSilent) setLoading(true);
    try {
      const [res, monData, linRes] = await Promise.all([
        callApi('verifikasi.list', {}, { silent: isSilent }),
        role === 'admin' ? fetchMonitoring({ force: false, silent: true }) : Promise.resolve(null),
        callApi('linieritas.getMaster', {}, { silent: true }),
      ]);
      if (res?.ok && res.data?.records) {
        setRecords(res.data.records);
        hasLoadedRef.current = true;
      }
      if (monData) {
        if (monData.staff) setStaff(monData.staff);
        if (monData.peserta) {
          const map = {};
          monData.peserta.forEach((p) => {
            map[p.noAkun] = p;
          });
          setPesertaMap(map);
        }
      }
      if (linRes?.ok && linRes.data?.bidangStudi) {
        setMasterData(linRes.data);
      }
    } catch (err) {
      if (!isSilent) showToast('error', err?.message || 'Gagal memuat daftar verifikasi.');
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [role, showToast]);

  const linearityVerifiers = useMemo(
    () =>
      staff.filter(
        (s) =>
          s.statusAkun === 'Aktif' &&
          (s.role === 'verifikator' || s.role === 'wali_kelas') &&
          Array.isArray(s.permissions) &&
          s.permissions.includes('verifikasi_lapor_diri')
      ),
    [staff]
  );

  const handlePlotVerif = async (noAkun, staffId) => {
    try {
      const res = await callApi('admin.plotVerifikator', { type: 'linieritas', noAkun, staffId });
      if (!res?.ok) throw new Error(res?.message || 'Gagal memplot verifikator.');
      showToast('success', 'Verifikator Linieritas berhasil diplot & dicatat di Log_Update.');
      loadRecords();
    } catch (err) {
      showToast('error', err?.message || 'Gagal plotting.');
    }
  };

  useEffect(() => {
    loadRecords();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadRecords({ silent: true });
      }
    }, 60000);
    return () => clearInterval(timer);
  }, [loadRecords]);

  const evaluatedRecords = useMemo(() => {
    return records.map((r) => {
      const auto =
        r.autoLinearity ||
        evaluateLinearity(
          {
            bidangStudi: r.studyField || '',
            jenjang: r.jenjangPendidikan || 'S1',
            prodiS1: r.bachelorProgram || '',
            prodiS2: r.s2Prodi || '',
            tmtPendidik: r.tmtMengajar || '',
            jenisPt: r.jenisPt || 'Umum',
            ptName: r.bachelorInstitution || '',
          },
          masterData
        );
      return { ...r, autoLinearity: auto };
    });
  }, [records, masterData]);

  const studyOptions = useMemo(
    () => [...new Set(evaluatedRecords.map((r) => r.studyField).filter(Boolean))].sort(),
    [evaluatedRecords]
  );
  const provOptions = useMemo(
    () => [...new Set(evaluatedRecords.map((r) => r.provinsiLms).filter(Boolean))].sort(),
    [evaluatedRecords]
  );
  const cityOptions = useMemo(() => {
    const base = provFilter === 'all' ? evaluatedRecords : evaluatedRecords.filter((r) => r.provinsiLms === provFilter);
    return [...new Set(base.map((r) => r.kotaLms).filter(Boolean))].sort();
  }, [evaluatedRecords, provFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return evaluatedRecords.filter((r) => {
      if (memberFilter !== 'all' && (r.statusAktif || 'Aktif') !== memberFilter) return false;
      if (studyFilter !== 'all' && r.studyField !== studyFilter) return false;
      if (provFilter !== 'all' && r.provinsiLms !== provFilter) return false;
      if (cityFilter !== 'all' && r.kotaLms !== cityFilter) return false;
      if (statusFilter === 'completed' && !r.overallStatus) return false;
      if (statusFilter === 'pending' && r.overallStatus) return false;
      if (statusFilter === 'issue' && r.overallStatus !== 'Tidak Sesuai') return false;
      if (autoFilter !== 'all' && r.autoLinearity?.status !== autoFilter) return false;
      if (q) {
        const hay = `${r.noAkun} ${r.nama} ${r.namaIjazah} ${r.bachelorInstitution} ${r.bachelorProgram} ${r.kotaLms} ${r.studyField}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [evaluatedRecords, memberFilter, studyFilter, provFilter, cityFilter, statusFilter, autoFilter, query]);

  const activeEvaluated = useMemo(
    () => evaluatedRecords.filter((r) => r.statusAktif !== 'Non-Aktif'),
    [evaluatedRecords]
  );

  // Seluruh Rekap KPI dihitung khusus dari Peserta Aktif
  const stats = useMemo(() => {
    const total = activeEvaluated.length;
    const completed = activeEvaluated.filter((r) => Boolean(r.overallStatus)).length;
    const issue = activeEvaluated.filter((r) => r.overallStatus === 'Tidak Sesuai').length;
    const nonAktif = evaluatedRecords.length - total;
    return { total, completed, pending: total - completed, issue, nonAktif };
  }, [activeEvaluated, evaluatedRecords.length]);

  const autoStats = useMemo(() => {
    const linier = activeEvaluated.filter((r) => r.autoLinearity?.status === 'LINIER').length;
    const perluVerif = activeEvaluated.filter((r) => r.autoLinearity?.status === 'PERLU VERIFIKASI').length;
    const tidakLinierAll = evaluatedRecords.filter((r) => r.autoLinearity?.status === 'TIDAK LINIER').length;
    const belumSahAktif = activeEvaluated.filter((r) => !r.overallStatus).length;
    return { linier, perluVerif, tidakLinierAll, belumSahAktif };
  }, [activeEvaluated, evaluatedRecords]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const selectedSet = useMemo(() => new Set(selectedAkuns), [selectedAkuns]);
  const allPagedSelected = paged.length > 0 && paged.every((r) => selectedSet.has(r.noAkun));

  const toggleRowCheck = (noAkun) => {
    setSelectedAkuns((prev) =>
      prev.includes(noAkun) ? prev.filter((x) => x !== noAkun) : [...prev, noAkun]
    );
  };

  const togglePageCheckAll = () => {
    const pageAkuns = paged.map((r) => r.noAkun);
    if (allPagedSelected) {
      setSelectedAkuns((prev) => prev.filter((x) => !pageAkuns.includes(x)));
    } else {
      setSelectedAkuns((prev) => [...new Set([...prev, ...pageAkuns])]);
    }
  };

  const selectAllAutoLinier = () => {
    const targets = filtered
      .filter((r) => r.autoLinearity?.status === 'LINIER' && r.linearity?.status !== 'Sesuai')
      .map((r) => r.noAkun);
    if (!targets.length) {
      showToast('info', 'Tidak ada peserta berstatus Auto: LINIER yang menunggu pengesahan pada filter saat ini.');
      return;
    }
    setSelectedAkuns(targets);
    showToast('info', `${targets.length} peserta Auto: LINIER dicentang. Klik "ACC Massal (Sesuai)" untuk mengesahkan.`);
  };

  const handleBatchAcc = async () => {
    if (!selectedAkuns.length) return;
    setBatchSaving(true);
    try {
      const res = await callApi('verifikasi.saveBatch', {
        items: selectedAkuns,
        status: 'Sesuai',
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal mengesahkan massal.');
      showToast(
        'success',
        `Pengesahan massal selesai: ${res.data?.saved ?? selectedAkuns.length} peserta disahkan "Sesuai" dan langsung tampil di menu Verifikasi Linieritas peserta.`
      );
      setSelectedAkuns([]);
      loadRecords();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan pengesahan massal.');
    } finally {
      setBatchSaving(false);
    }
  };

  const openVerifyModal = (row) => {
    setSelected(row);
    setForm({
      linearity: { status: row.linearity?.status || '', reason: row.linearity?.reason || '' },
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await callApi('verifikasi.save', {
        noAkun: selected.noAkun,
        nama: selected.nama,
        linearity: form.linearity,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan verifikasi.');
      showToast('success', 'Hasil verifikasi linieritas berhasil disimpan & dicatat di Log_Update.');
      setSelected(null);
      loadRecords();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan verifikasi.');
    } finally {
      setSaving(false);
    }
  };

  const renderBadge = (status) => {
    if (status === 'Sesuai') return <Badge tone="success">Sesuai</Badge>;
    if (status === 'Tidak Sesuai') return <Badge tone="danger">Tidak Sesuai</Badge>;
    return <Badge tone="warning">Belum</Badge>;
  };

  const renderAutoBadge = (status) => {
    if (status === 'LINIER') return <Badge tone="success">Auto: LINIER</Badge>;
    if (status === 'TIDAK LINIER') return <Badge tone="danger">Auto: TIDAK LINIER</Badge>;
    return <Badge tone="warning">Auto: PERLU VERIFIKASI</Badge>;
  };

  const activeBidang = masterData?.bidangStudi?.[selectedBidangIdx] || null;

  const updateActiveBidang = (patch) => {
    setMasterData((prev) => {
      const nextList = [...(prev.bidangStudi || [])];
      nextList[selectedBidangIdx] = { ...nextList[selectedBidangIdx], ...patch };
      return { ...prev, bidangStudi: nextList };
    });
  };

  const handleSaveMaster = async () => {
    setSavingMaster(true);
    try {
      const res = await callApi('admin.saveLinieritasMaster', masterData);
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan master linieritas.');
      showToast('success', 'Master data linieritas berhasil disimpan & berlaku otomatis di Form Lapor Diri.');
      loadRecords();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan master.');
    } finally {
      setSavingMaster(false);
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Verifikasi &amp; Pengesahan Linieritas</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Seluruh hasil Lapor Diri masuk ke laman ini untuk disahkan (baik yang otomatis linier, tidak linier, maupun perlu validasi) hingga tampil ke peserta.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {role === 'verifikator' && (
            <Badge tone="info">Lingkup Dinamis: {user?.scopeBidang || 'ALL'}</Badge>
          )}
          {role === 'admin' && (
            <>
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const total = await downloadLinieritasPlottingExportXlsx(Object.values(pesertaMap), records);
                  showToast('success', `Export Verifikasi Linieritas (.xlsx) diunduh (${total} peserta aktif).`);
                }}
              >
                Export (.xlsx)
              </Button>
              <Button
                variant="emerald"
                size="sm"
                icon={FileSpreadsheet}
                onClick={() => setLinPlotOpen(true)}
              >
                Template Plotting (.xlsx)
              </Button>
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('verifikasi')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    activeTab === 'verifikasi' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Hasil &amp; Verifikasi
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('master')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    activeTab === 'master' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Master Data Linieritas
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('pengaturan')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                    activeTab === 'pengaturan' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" /> Pengaturan Linieritas
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {activeTab === 'pengaturan' && role === 'admin' ? (
        <div className="space-y-5 max-w-3xl">
          <ModuleStatusControlCard
            moduleKey="verifikasi-lapor-diri"
            title="Status Aktif & Tampilan Verifikasi Linieritas (Laman Peserta)"
          />

          <form onSubmit={handleSaveJuknis} className="space-y-4">
            <StatusBanner tone="info" title="Tautan Juknis Verifikasi Linieritas (Tampil di Laman Peserta)">
              Link yang disimpan di sini otomatis terhubung ke tombol <strong>Lihat Juknis Verifikasi</strong> pada laman peserta saat melihat hasil verifikasi linieritas.
            </StatusBanner>
            <Card title="Pengaturan Link Juknis Verifikasi Linieritas" icon={Link2} accent="blue">
              <div className="space-y-4">
                <FormField
                  label="Link Dokumen Juknis Verifikasi Linieritas (Google Drive / PDF)"
                  hint="Dapat diperbarui kapan saja bila terdapat perubahan surat edaran atau juknis terbaru."
                >
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      value={juknisUrlInput}
                      onChange={(e) => setJuknisUrlInput(e.target.value)}
                      placeholder="https://drive.google.com/file/d/.../view"
                      className="flex-1"
                    />
                    <div className="flex gap-1.5 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Eye}
                        disabled={!juknisUrlInput.trim()}
                        onClick={() =>
                          setPreview({
                            open: true,
                            url: juknisUrlInput.trim(),
                            title: 'Pratinjau Juknis Verifikasi Linieritas',
                          })
                        }
                      >
                        Uji Pop-up
                      </Button>
                    </div>
                  </div>
                </FormField>
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" icon={Save} loading={savingJuknis}>
                    Simpan Link Juknis
                  </Button>
                </div>
              </div>
            </Card>
          </form>
        </div>
      ) : activeTab === 'master' && role === 'admin' ? (
        <div className="space-y-4">
          <StatusBanner tone="info" title="Editor Master Referensi Linieritas Program Studi">
            Perubahan di sini langsung menjadi acuan deteksi otomatis (Hijau/Merah/Kuning) pada Form Lapor Diri peserta dan Portal Tim Verifikasi.
          </StatusBanner>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-4 space-y-2" bodyClassName="p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-blue-600" /> Bidang Studi PPG
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  icon={RotateCcw}
                  onClick={() => setMasterData(DEFAULT_LINEARITY_MASTER)}
                >
                  Reset Default
                </Button>
              </div>
              <div className="space-y-1.5">
                {(masterData.bidangStudi || []).map((b, idx) => (
                  <button
                    key={b.id || idx}
                    type="button"
                    onClick={() => setSelectedBidangIdx(idx)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs transition flex items-center justify-between ${
                      selectedBidangIdx === idx
                        ? 'bg-blue-50 border-blue-400 text-blue-900 font-extrabold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold'
                    }`}
                  >
                    <span>{b.nama}{b.kode ? ` (${b.kode})` : ''}</span>
                    <Badge tone="neutral">{b.prodi?.length || 0} prodi</Badge>
                  </button>
                ))}
              </div>
            </Card>

            <Card className="lg:col-span-8 space-y-4" bodyClassName="p-5">
              {activeBidang && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">{activeBidang.nama}</h3>
                      <p className="text-xs text-slate-500">
                        Kode: {activeBidang.kode || 'Madrasah'} · Kelompok: {activeBidang.kelompok}
                      </p>
                    </div>
                    <Button variant="primary" icon={Save} loading={savingMaster} onClick={handleSaveMaster}>
                      Simpan Master Linieritas
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(activeBidang.allowMahadAly)}
                        onChange={(e) => updateActiveBidang({ allowMahadAly: e.target.checked })}
                      />
                      Izinkan Seluruh Program Studi pada Ma&apos;had Aly
                    </label>
                    <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={(activeBidang.ptkiOnlyProdi || []).includes('Ilmu Hukum')}
                        onChange={(e) =>
                          updateActiveBidang({
                            ptkiOnlyProdi: e.target.checked ? ['Ilmu Hukum'] : [],
                          })
                        }
                      />
                      Khusus &quot;Ilmu Hukum&quot; Wajib pada PTKI
                    </label>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-700">
                        Daftar Program Studi S1 / D4 Linier ({activeBidang.prodi?.length || 0})
                      </span>
                    </div>
                    <div className="flex gap-2 mb-3">
                      <Input
                        value={newProdiLine}
                        onChange={(e) => setNewProdiLine(e.target.value)}
                        placeholder="Tambah nama program studi baru..."
                      />
                      <Button
                        variant="emerald"
                        icon={Plus}
                        onClick={() => {
                          const v = newProdiLine.trim();
                          if (!v) return;
                          const cur = activeBidang.prodi || [];
                          if (!cur.some((x) => x.toLowerCase() === v.toLowerCase())) {
                            updateActiveBidang({ prodi: [...cur, v] });
                          }
                          setNewProdiLine('');
                        }}
                      >
                        Tambah
                      </Button>
                    </div>
                    <div className="max-h-72 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 rounded-xl border border-slate-200 bg-slate-50">
                      {(activeBidang.prodi || []).map((p, pIdx) => (
                        <div
                          key={`${p}-${pIdx}`}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs"
                        >
                          <span className="font-medium text-slate-800 truncate">{p}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveBidang({
                                prodi: activeBidang.prodi.filter((_, i) => i !== pIdx),
                              })
                            }
                            className="text-rose-500 hover:text-rose-700 shrink-0"
                            title="Hapus Prodi"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </Card>
          </div>
        </div>
      ) : (
        <>

      {/* 4 KPI Cards (Peserta Aktif) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
            <div>
              <p className="text-xs text-slate-500 font-semibold">Total Lapor Diri (Aktif)</p>
              <p className="text-xl font-extrabold text-slate-900">{stats.total}</p>
              {stats.nonAktif > 0 && <p className="text-[11px] text-rose-600">+{stats.nonAktif} Non-Aktif di arsip</p>}
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
            <div><p className="text-xs text-slate-500 font-semibold">Selesai Diverifikasi (Aktif)</p><p className="text-xl font-extrabold text-emerald-700">{stats.completed}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><ClipboardCheck className="w-5 h-5" /></div>
            <div><p className="text-xs text-slate-500 font-semibold">Belum Disahkan (Aktif)</p><p className="text-xl font-extrabold text-amber-700">{stats.pending}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center"><AlertTriangle className="w-5 h-5" /></div>
            <div><p className="text-xs text-slate-500 font-semibold">Tidak Sesuai (Aktif)</p><p className="text-xl font-extrabold text-rose-700">{stats.issue}</p></div>
          </div>
        </Card>
      </div>

      {/* Laporan Hasil Auto Linieritas (Deteksi Sistem) */}
      <Card
        title="Laporan Hasil Deteksi Otomatis (Auto Linieritas Sistem)"
        subtitle="Klik salah satu kategori auto di bawah ini untuk memfilter data peserta (termasuk peserta Non-Aktif Tidak Linier untuk ditinjau/disahkan)."
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => { setMemberFilter('Aktif'); setAutoFilter('LINIER'); setPage(1); }}
            className={`text-left p-3.5 rounded-xl border transition ${
              autoFilter === 'LINIER' ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200' : 'border-slate-200 bg-slate-50 hover:bg-emerald-50/50'
            }`}
          >
            <p className="text-[11px] font-bold uppercase text-emerald-700">Auto: LINIER (Aktif)</p>
            <p className="text-2xl font-extrabold text-emerald-900 mt-0.5">{autoStats.linier}</p>
            <p className="text-[11px] text-emerald-700">Siap ACC Massal / Disahkan</p>
          </button>
          <button
            type="button"
            onClick={() => { setMemberFilter('Aktif'); setAutoFilter('PERLU VERIFIKASI'); setPage(1); }}
            className={`text-left p-3.5 rounded-xl border transition ${
              autoFilter === 'PERLU VERIFIKASI' ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-200' : 'border-slate-200 bg-slate-50 hover:bg-amber-50/50'
            }`}
          >
            <p className="text-[11px] font-bold uppercase text-amber-700">Auto: PERLU VERIFIKASI</p>
            <p className="text-2xl font-extrabold text-amber-900 mt-0.5">{autoStats.perluVerif}</p>
            <p className="text-[11px] text-amber-700">Perlu cek ijazah / TMT manual</p>
          </button>
          <button
            type="button"
            onClick={() => { setMemberFilter('all'); setAutoFilter('TIDAK LINIER'); setPage(1); }}
            className={`text-left p-3.5 rounded-xl border transition ${
              autoFilter === 'TIDAK LINIER' ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-200' : 'border-slate-200 bg-slate-50 hover:bg-rose-50/50'
            }`}
          >
            <p className="text-[11px] font-bold uppercase text-rose-700">Auto: TIDAK LINIER (Semua)</p>
            <p className="text-2xl font-extrabold text-rose-900 mt-0.5">{autoStats.tidakLinierAll}</p>
            <p className="text-[11px] text-rose-700">Termasuk Non-Aktif sistem</p>
          </button>
          <button
            type="button"
            onClick={() => { setMemberFilter('Aktif'); setAutoFilter('all'); setStatusFilter('pending'); setPage(1); }}
            className={`text-left p-3.5 rounded-xl border transition ${
              autoFilter === 'all' && statusFilter === 'pending' ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200' : 'border-slate-200 bg-slate-50 hover:bg-blue-50/50'
            }`}
          >
            <p className="text-[11px] font-bold uppercase text-blue-700">Reset Filter / Belum Sah</p>
            <p className="text-2xl font-extrabold text-blue-900 mt-0.5">{autoStats.belumSahAktif}</p>
            <p className="text-[11px] text-blue-700">Peserta Aktif menunggu sah</p>
          </button>
        </div>
      </Card>

      {loading && records.length === 0 && (
        <LoadingBanner
          title="Mengambil data Verifikasi Linieritas awal..."
          subtitle="Memuat data Lapor Diri peserta dan hasil deteksi linieritas dari database."
        />
      )}

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Cari No Akun, Nama, PT, Prodi..."
              className="pl-9"
            />
          </div>
          <Select value={studyFilter} onChange={(e) => { setStudyFilter(e.target.value); setPage(1); }}>
            <option value="all">Semua Bidang Studi</option>
            {studyOptions.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select value={provFilter} onChange={(e) => { setProvFilter(e.target.value); setCityFilter('all'); setPage(1); }}>
            <option value="all">Semua Provinsi (LMS)</option>
            {provOptions.map((p) => <option key={p} value={p}>{p}</option>)}
          </Select>
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="all">Semua Status Verifikasi</option>
            <option value="pending">Belum Selesai</option>
            <option value="completed">Sudah Selesai</option>
            <option value="issue">Tidak Sesuai / Bermasalah</option>
          </Select>
        </div>
        {cityOptions.length > 0 || true ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-semibold text-slate-600">Kota/Kabupaten:</span>
              <select
                value={cityFilter}
                onChange={(e) => { setCityFilter(e.target.value); setPage(1); }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white"
              >
                <option value="all">Semua Kota/Kabupaten</option>
                {cityOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-600">Status SSO:</span>
              <select
                value={memberFilter}
                onChange={(e) => { setMemberFilter(e.target.value); setPage(1); }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white"
              >
                <option value="all">Semua (Aktif &amp; Non-Aktif)</option>
                <option value="Aktif">Hanya Peserta Aktif</option>
                <option value="Non-Aktif">Hanya Peserta Non-Aktif</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              <span className="font-semibold text-slate-600">Deteksi Otomatis:</span>
              <select
                value={autoFilter}
                onChange={(e) => { setAutoFilter(e.target.value); setPage(1); }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white"
              >
                <option value="all">Semua Hasil Auto</option>
                <option value="LINIER">Hijau — LINIER</option>
                <option value="PERLU VERIFIKASI">Kuning — PERLU VERIFIKASI</option>
                <option value="TIDAK LINIER">Merah — TIDAK LINIER</option>
              </select>
            </div>
          </div>
        ) : null}
      </Card>

      {/* Batch Checklist / ACC Massal Bar */}
      <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={Sparkles}
            onClick={selectAllAutoLinier}
          >
            Centang Semua &ldquo;Auto: LINIER&rdquo;
          </Button>
          {selectedAkuns.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedAkuns([])}
            >
              Bersihkan ({selectedAkuns.length})
            </Button>
          )}
          <span className="font-semibold text-emerald-950">
            {selectedAkuns.length > 0
              ? `${selectedAkuns.length} peserta dipilih siap pengesahan.`
              : 'Centang peserta pada tabel untuk ACC / sahkan secara massal.'}
          </span>
        </div>
        <Button
          variant="emerald"
          size="sm"
          icon={CheckCircle2}
          disabled={!selectedAkuns.length}
          loading={batchSaving}
          onClick={handleBatchAcc}
        >
          ACC Massal &ldquo;Sesuai&rdquo; ({selectedAkuns.length})
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="px-3 py-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={allPagedSelected}
                    onChange={togglePageCheckAll}
                    title="Pilih semua pada halaman ini"
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </th>
                <th className="px-3.5 py-3">Peserta &amp; Bidang Studi</th>
                <th className="px-3.5 py-3">PT &amp; Prodi S1</th>
                <th className="px-3.5 py-3">Status Linieritas</th>
                {role === 'admin' && <th className="px-3.5 py-3">Plot Verifikator</th>}
                <th className="px-3.5 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={role === 'admin' ? 6 : 5} className="px-4 py-8 text-center text-slate-500">Memuat data verifikasi linieritas...</td></tr>
              ) : paged.length === 0 ? (
                <tr><td colSpan={role === 'admin' ? 6 : 5} className="px-4 py-8 text-center text-slate-500">Tidak ada peserta sesuai filter.</td></tr>
              ) : (
                paged.map((r) => (
                  <tr key={r.noAkun} className={`hover:bg-slate-50 ${selectedSet.has(r.noAkun) ? 'bg-emerald-50/40' : ''}`}>
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={selectedSet.has(r.noAkun)}
                        onChange={() => toggleRowCheck(r.noAkun)}
                        className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-bold text-slate-900">{r.namaIjazah}</p>
                        {r.statusAktif === 'Non-Aktif' && <Badge tone="danger">Non-Aktif</Badge>}
                      </div>
                      <p className="text-slate-500 font-mono">{r.noAkun} · {r.studyField}</p>
                    </td>
                    <td className="px-3.5 py-3">
                      <p className="font-semibold text-slate-800">{r.bachelorInstitution}</p>
                      <p className="text-slate-500">
                        {r.jenjangPendidikan || 'S1'} · {r.bachelorProgram}
                        {r.tmtMengajar ? ` · TMT ${r.tmtMengajar}` : ''}
                      </p>
                      {r.recommendedBidang && (
                        <p className="text-[11px] font-bold text-amber-700 mt-0.5">
                          Usul Bidang: {r.recommendedBidang}
                        </p>
                      )}
                    </td>
                    <td className="px-3.5 py-3 space-y-1">
                      <div className="flex flex-wrap items-center gap-1">
                        {renderBadge(r.linearity?.status)}
                        {r.autoLinearity?.status && renderAutoBadge(r.autoLinearity.status)}
                      </div>
                      {(r.linearity?.status === 'Tidak Sesuai' ? r.linearity?.reason : r.autoLinearity?.reason) && (
                        <p className="text-[11px] text-slate-600 max-w-xs line-clamp-2">
                          {r.linearity?.status === 'Tidak Sesuai' ? r.linearity.reason : r.autoLinearity?.reason}
                        </p>
                      )}
                    </td>
                    {role === 'admin' && (
                      <td className="px-3.5 py-3 min-w-[200px]">
                        <select
                          value={r.verifikatorLinieritas || ''}
                          onChange={(e) => handlePlotVerif(r.noAkun, e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white font-medium text-slate-800"
                        >
                          <option value="">-- Otomatis (Sesuai Bidang) --</option>
                          {linearityVerifiers.map((st) => (
                            <option key={st.staffId} value={st.staffId}>
                              {st.nama}
                            </option>
                          ))}
                        </select>
                      </td>
                    )}
                    <td className="px-3.5 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button variant="primary" size="sm" icon={BadgeCheck} onClick={() => openVerifyModal(r)}>
                          Verifikasi
                        </Button>
                        {role === 'admin' &&
                          (r.linearity?.status === 'Tidak Sesuai' || r.autoLinearity?.status === 'TIDAK LINIER') &&
                          pesertaMap[r.noAkun] &&
                          (pesertaMap[r.noAkun].statusAktif === 'Non-Aktif' ? (
                            <Badge tone="danger">Sudah Non-Aktif</Badge>
                          ) : (
                            <Button
                              variant="danger"
                              size="sm"
                              icon={UserX}
                              onClick={() =>
                                setStatusTarget({
                                  peserta: pesertaMap[r.noAkun],
                                  reason:
                                    r.linearity?.reason ||
                                    r.autoLinearity?.reason ||
                                    'Ijazah tidak linier dengan Bidang Studi PPG terdaftar.',
                                })
                              }
                            >
                              Non-Aktifkan
                            </Button>
                          ))}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Halaman {page} dari {totalPages} ({filtered.length} peserta)</span>
            <div className="flex gap-1.5">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Verifikasi Linieritas */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Lembar Verifikasi Linieritas"
        subtitle={selected ? `${selected.namaIjazah} (${selected.noAkun})` : ''}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setSelected(null)}>Batal</Button>
            <Button variant="primary" loading={saving} onClick={handleSave}>Simpan Hasil Verifikasi</Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-4">
            {/* Ringkasan Akademik + Pop-up Ijazah S1 */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs flex-1">
                <div><span className="text-slate-500 block">PT &amp; Kategori</span><strong className="text-slate-900">{selected.bachelorInstitution} ({selected.jenisPt || 'Umum'})</strong></div>
                <div><span className="text-slate-500 block">Jenjang &amp; Prodi S1</span><strong className="text-slate-900">{selected.jenjangPendidikan || 'S1'} · {selected.bachelorProgram}</strong></div>
                <div><span className="text-slate-500 block">Bidang Studi &amp; TMT</span><strong className="text-slate-900">{selected.studyField} · TMT {selected.tmtMengajar || '-'}</strong></div>
                <div><span className="text-slate-500 block">Asal LMS</span><strong className="text-slate-900">{selected.kotaLms}, {selected.provinsiLms}</strong></div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  icon={Eye}
                  disabled={!selected.diplomaUrl}
                  onMouseEnter={() => prefetchPreviewUrl(selected.diplomaUrl)}
                  onClick={() => setPreview({ open: true, url: selected.diplomaUrl, title: `Pop-up Ijazah S1 - ${selected.namaIjazah}` })}
                >
                  Pop-up Ijazah S1
                </Button>
              </div>
            </div>

            {selected.autoLinearity && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  selected.autoLinearity.status === 'LINIER'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : selected.autoLinearity.status === 'TIDAK LINIER'
                    ? 'bg-rose-50 border-rose-200 text-rose-950'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-extrabold">
                    <Sparkles className="w-4 h-4" />
                    <span>Hasil Deteksi Sistem: {selected.autoLinearity.status}</span>
                  </div>
                  {(selected.autoLinearity.status === 'LINIER' || selected.autoLinearity.status === 'TIDAK LINIER') && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setForm({
                          linearity: {
                            status: selected.autoLinearity.status === 'LINIER' ? 'Sesuai' : 'Tidak Sesuai',
                            reason:
                              selected.autoLinearity.status === 'TIDAK LINIER'
                                ? selected.autoLinearity.reason
                                : '',
                          },
                        })
                      }
                    >
                      Terapkan Hasil Otomatis
                    </Button>
                  )}
                </div>
                <p>{selected.autoLinearity.reason}</p>
                {selected.autoLinearity.recommendations?.length > 0 && (
                  <p className="font-semibold">
                    Rekomendasi Sistem: {selected.autoLinearity.recommendations.join(', ')}
                  </p>
                )}
                {selected.recommendedBidang && (
                  <p className="font-extrabold text-amber-900">
                    Konfirmasi Perubahan Peserta: {selected.recommendedBidang}
                  </p>
                )}
              </div>
            )}

            {/* Inputan Verifikasi Linieritas Saja */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">Verifikasi Linieritas Ijazah S1</h4>
                <p className="text-xs text-slate-500">Kesesuaian Program Studi S1 terhadap Bidang Studi PPG.</p>
              </div>
              <Select
                value={form.linearity?.status || ''}
                onChange={(e) => setForm({ linearity: { ...(form.linearity || {}), status: e.target.value } })}
              >
                <option value="">-- Pilih Status Linieritas --</option>
                <option value="Sesuai">Sesuai</option>
                <option value="Tidak Sesuai">Tidak Sesuai</option>
              </Select>
              {form.linearity?.status === 'Tidak Sesuai' && (
                <Textarea
                  rows={3}
                  value={form.linearity?.reason || ''}
                  onChange={(e) => setForm({ linearity: { ...(form.linearity || {}), reason: e.target.value } })}
                  placeholder="Wajib isi alasan ketidaksesuaian linieritas..."
                />
              )}
            </div>
          </div>
        )}
      </Modal>

      <StatusChangeModal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        peserta={statusTarget?.peserta}
        defaultStatus="Non-Aktif"
        defaultCatatan={statusTarget?.reason || ''}
        onSuccess={loadRecords}
      />

      <MasterAndPlottingModal
        key={`lin-plot-${linPlotOpen}`}
        open={linPlotOpen}
        initialMode="linieritas_io"
        peserta={Object.values(pesertaMap)}
        staff={staff}
        verifikasiRecords={records}
        onClose={() => setLinPlotOpen(false)}
        onSuccess={loadRecords}
      />
        </>
      )}

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />
    </PageTransition>
  );
}
