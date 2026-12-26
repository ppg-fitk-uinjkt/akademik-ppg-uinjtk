import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  GraduationCap,
  Search,
  UploadCloud,
  UsersRound,
  XCircle,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useToast } from '../../context/ToastContext';
import {
  downloadActivePlottingExportXlsx,
  downloadKonfirmasiWalasExportXlsx,
  downloadKonfirmasiWalasTemplateXlsx,
  parseKonfirmasiWalasImportFile,
} from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import PaginationBar from '../../components/ui/PaginationBar';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import { Input, Select } from '../../components/ui/Input';
import MasterAndPlottingModal from '../../components/shared/MasterAndPlottingModal';
import ModuleStatusControlCard from '../../components/shared/ModuleStatusControlCard';
import PembagianKelasDosenPage from '../wali-kelas/PembagianKelasDosenPage';

export default function PembagianKelasAdminPage({ viewMode = 'monitoring' }) {
  const { showToast } = useToast();
  const [tab, setTab] = useState(viewMode); // 'monitoring' | 'plotting' | 'live'
  useEffect(() => {
    setTab(viewMode);
  }, [viewMode]);

  const { peserta, loading, forceRefresh: refreshMonitoring } = useMonitoringData();
  const [resume, setResume] = useState([]);
  const [selectedKelas, setSelectedKelas] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [plotSearch, setPlotSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [plottingOpen, setPlottingOpen] = useState(false);
  const [importingKonf, setImportingKonf] = useState(false);
  const [konfStatusFilter, setKonfStatusFilter] = useState('ALL');
  const konfFileRef = React.useRef(null);

  const hasLoadedResumeRef = React.useRef(false);
  const loadResume = useCallback(async () => {
    try {
      const resResume = await callApi('kelas.getResume', {}, { silent: hasLoadedResumeRef.current });
      if (resResume?.ok && resResume.data) {
        setResume(resResume.data);
        hasLoadedResumeRef.current = true;
      }
    } catch (err) {
      showToast('error', err?.message || 'Gagal memuat resume pembagian kelas.');
    }
  }, [showToast]);

  const loadData = useCallback(async () => {
    await Promise.all([refreshMonitoring(), loadResume()]);
  }, [refreshMonitoring, loadResume]);

  useEffect(() => {
    loadResume();
  }, [loadResume, peserta]);

  const filtered = useMemo(() => {
    return selectedKelas === 'ALL'
      ? resume
      : resume.filter((r) => r.kelas === selectedKelas);
  }, [resume, selectedKelas]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, r) => {
        const sudah = statusFilter === 'ALL' || statusFilter === 'sudah' ? r.sudah : 0;
        const proses = statusFilter === 'ALL' || statusFilter === 'proses' ? r.proses : 0;
        const belum = statusFilter === 'ALL' || statusFilter === 'belum' ? r.belum : 0;
        return {
          sudah: acc.sudah + sudah,
          proses: acc.proses + proses,
          belum: acc.belum + belum,
          total: acc.total + sudah + proses + belum,
        };
      },
      { total: 0, sudah: 0, proses: 0, belum: 0 }
    );
  }, [filtered, statusFilter]);

  const selectedDosenBanner = useMemo(() => {
    if (selectedKelas === 'ALL') return `Menampilkan Agregat ${resume.length} Kelompok Kelas (Khusus Peserta Aktif)`;
    const found = resume.find((r) => r.kelas === selectedKelas);
    return found ? `Wali Kelas ${found.kelas}: ${found.dosen}` : 'Wali Kelas belum ditentukan';
  }, [resume, selectedKelas]);

  // Hitung panjang SVG stroke-dasharray untuk Donut Chart (r = 52, circumference ~ 326.73)
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = totals.total || 1;
  const sudahArc = (totals.sudah / safeTotal) * circumference;
  const prosesArc = (totals.proses / safeTotal) * circumference;
  const belumArc = (totals.belum / safeTotal) * circumference;

  const activePesertaList = useMemo(() => {
    const q = plotSearch.trim().toLowerCase();
    return peserta.filter((p) => {
      if (p.statusAktif === 'Non-Aktif') return false;
      if (selectedKelas !== 'ALL' && (p.kelas || 'Belum Diplot') !== selectedKelas) return false;
      if (q) {
        const displayNama = p.laporDiri?.namaLengkap || p.nama || '';
        const prov = p.laporDiri?.sat_prov_nama || p.provinsiTugas || p.provinsi || '';
        const kab = p.laporDiri?.sat_kab_nama || p.kabupatenTugas || p.kabupaten || '';
        const darurat = `${p.laporDiri?.whatsapp || p.telp || ''} ${p.laporDiri?.kontakDarurat || ''} ${p.laporDiri?.hubDarurat || ''}`;
        const hay = `${p.noAkun} ${displayNama} ${p.nama} ${p.kelas} ${p.waliKelas} ${prov} ${kab} ${darurat}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [peserta, plotSearch, selectedKelas]);

  const totalPages = Math.max(1, Math.ceil(activePesertaList.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedActivePeserta = useMemo(
    () => activePesertaList.slice((safePage - 1) * pageSize, safePage * pageSize),
    [activePesertaList, safePage]
  );

  const konfRows = useMemo(() => {
    const q = plotSearch.trim().toLowerCase();
    return peserta
      .filter((p) => p.statusAktif !== 'Non-Aktif')
      .map((p) => {
        const ld = p.laporDiri || {};
        const raw = String(p.statusGrupWa || p.statusGrup || '').trim();
        const low = raw.toLowerCase();
        let status = 'Belum Diisi';
        let ket = '-';
        if (low.includes('sudah masuk grup')) {
          status = 'Sudah Masuk Grup';
          ket = raw;
        } else if (low.includes('belum masuk grup')) {
          status = 'Belum Masuk Grup';
          const parts = raw.split(',');
          ket = parts.length > 1 ? parts.slice(1).join(',').trim() : raw;
        } else if (raw) {
          status = raw;
          ket = raw;
        }
        return {
          noAkun: p.noAkun,
          nama: ld.namaLengkap || p.nama || '',
          bidang: p.mapel || '',
          kelas: p.kelas || 'Belum Diplot',
          dosen: p.waliKelas || '-',
          statusGrup: raw,
          statusLabel: status,
          keteranganLabel: ket,
        };
      })
      .filter((r) => {
        if (selectedKelas !== 'ALL' && r.kelas !== selectedKelas) return false;
        if (konfStatusFilter === 'SUDAH' && r.statusLabel !== 'Sudah Masuk Grup') return false;
        if (konfStatusFilter === 'BELUM' && r.statusLabel !== 'Belum Masuk Grup') return false;
        if (konfStatusFilter === 'KOSONG' && r.statusLabel !== 'Belum Diisi') return false;
        if (q) {
          const hay = `${r.noAkun} ${r.nama} ${r.bidang} ${r.kelas} ${r.dosen} ${r.statusLabel} ${r.keteranganLabel}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [peserta, plotSearch, selectedKelas, konfStatusFilter]);

  const konfTotalPages = Math.max(1, Math.ceil(konfRows.length / pageSize));
  const konfSafePage = Math.min(page, konfTotalPages);
  const pagedKonfRows = useMemo(
    () => konfRows.slice((konfSafePage - 1) * pageSize, konfSafePage * pageSize),
    [konfRows, konfSafePage]
  );

  const handleImportKonfFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportingKonf(true);
    try {
      const parsed = await parseKonfirmasiWalasImportFile(file);
      if (!parsed.length) {
        showToast('warning', 'Tidak ada baris valid yang terbaca dari file Excel.');
        return;
      }
      const chunkSize = 250;
      let totalUpd = 0;
      let totalSkip = 0;
      for (let i = 0; i < parsed.length; i += chunkSize) {
        const chunk = parsed.slice(i, i + chunkSize);
        const res = await callApi('kelas.importKonfirmasiWalasBatch', {
          rows: chunk,
          isChunk: parsed.length > chunkSize,
          isFinalChunk: i + chunkSize >= parsed.length,
        });
        if (!res?.ok) throw new Error(res?.message || 'Gagal mengimpor Data Konfirmasi Walas.');
        totalUpd += Number(res.data?.updated || 0);
        totalSkip += Number(res.data?.skipped || 0);
      }
      showToast('success', `Import Konfirmasi Walas selesai: ${totalUpd} diperbarui, ${totalSkip} dilewati.`);
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal membaca file Excel.');
    } finally {
      setImportingKonf(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [plotSearch, selectedKelas, konfStatusFilter]);

  return (
    <PageTransition className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tab === 'monitoring'
              ? 'Monitoring Pembagian Kelas'
              : tab === 'plotting'
              ? 'Data & Plotting Kelas (Peserta Aktif)'
              : tab === 'konfirmasi'
              ? 'Data Konfirmasi Walas'
              : tab === 'pengaturan'
              ? 'Pengaturan Pembagian Kelas'
              : 'Live Konfirmasi oleh Wali Kelas'}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
            {[
              { id: 'monitoring', label: 'Monitoring Kelas' },
              { id: 'plotting', label: 'Data & Plotting' },
              { id: 'konfirmasi', label: 'Data Konfirmasi Walas' },
              { id: 'live', label: 'Live Konfirmasi Walas' },
              { id: 'pengaturan', label: 'Pengaturan Kelas' },
            ].map((item) => (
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
          {(tab === 'monitoring' || tab === 'plotting') && (
            <Button
              variant="primary"
              size="sm"
              icon={Download}
              onClick={async () => {
                const total = await downloadActivePlottingExportXlsx(peserta);
                showToast('success', `Export Pembagian Kelas (.xlsx) diunduh (${total} peserta aktif).`);
              }}
            >
              Export Kelas (.xlsx)
            </Button>
          )}
          {tab === 'plotting' && (
            <Button variant="emerald" size="sm" icon={FileSpreadsheet} onClick={() => setPlottingOpen(true)}>
              Export / Import Plotting Kelas
            </Button>
          )}
          {tab === 'konfirmasi' && (
            <>
              <input
                ref={konfFileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleImportKonfFile}
              />
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const total = await downloadKonfirmasiWalasTemplateXlsx(konfRows);
                  showToast('success', `Template Import Konfirmasi Walas (.xlsx) diunduh (${total} baris, dropdown tertanam).`);
                }}
              >
                Template Import (.xlsx)
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={UploadCloud}
                loading={importingKonf}
                onClick={() => konfFileRef.current?.click()}
              >
                Import Keterangan (.xlsx)
              </Button>
              <Button
                variant="emerald"
                size="sm"
                icon={FileSpreadsheet}
                onClick={async () => {
                  const total = await downloadKonfirmasiWalasExportXlsx(konfRows);
                  showToast('success', `Export Lengkap Konfirmasi Walas (.xlsx) diunduh (${total} baris).`);
                }}
              >
                Export Lengkap (.xlsx)
              </Button>
            </>
          )}
        </div>
      </div>

      {loading && tab !== 'live' && tab !== 'pengaturan' && peserta.length === 0 && resume.length === 0 && (
        <LoadingBanner
          title="Mengambil data Pembagian Kelas awal..."
          subtitle="Menghitung rekap keikutsertaan grup kelas peserta aktif."
        />
      )}

      {tab === 'pengaturan' ? (
        <div className="space-y-5">
          <ModuleStatusControlCard
            moduleKey="pembagian-kelas"
            title="Status Aktif & Tampilan Pembagian Kelas (Laman Peserta)"
          />
        </div>
      ) : tab === 'konfirmasi' ? (
        <div className="space-y-4">
          <Card>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative md:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={plotSearch}
                  onChange={(e) => setPlotSearch(e.target.value)}
                  placeholder="Cari Nomor Akun, nama, bidang studi, kelas, wali kelas, atau keterangan..."
                  className="pl-9"
                />
              </div>
              <Select value={selectedKelas} onChange={(e) => setSelectedKelas(e.target.value)}>
                <option value="ALL">Semua Kelas Aktif</option>
                {resume.map((r) => (
                  <option key={r.kelas} value={r.kelas}>{r.kelas} — {r.dosen}</option>
                ))}
              </Select>
              <Select value={konfStatusFilter} onChange={(e) => setKonfStatusFilter(e.target.value)}>
                <option value="ALL">Semua Status</option>
                <option value="SUDAH">Sudah Masuk Grup</option>
                <option value="BELUM">Belum Masuk Grup</option>
                <option value="KOSONG">Belum Diisi</option>
              </Select>
            </div>
          </Card>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">No</th>
                    <th className="px-4 py-3">Nomor Akun</th>
                    <th className="px-4 py-3">Nama Lengkap</th>
                    <th className="px-4 py-3">Bidang Studi</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3">Nama Wali Kelas</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-500">Memuat data konfirmasi walas...</td></tr>
                  ) : pagedKonfRows.length === 0 ? (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-500">Tidak ada data sesuai filter.</td></tr>
                  ) : (
                    pagedKonfRows.map((r, idx) => (
                      <tr key={r.noAkun} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-slate-500">{(konfSafePage - 1) * pageSize + idx + 1}</td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-800">{r.noAkun}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">{r.nama}</td>
                        <td className="px-4 py-3 text-slate-700">{r.bidang || '-'}</td>
                        <td className="px-4 py-3"><Badge tone="info">{r.kelas}</Badge></td>
                        <td className="px-4 py-3 font-semibold text-slate-700">{r.dosen}</td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={
                              r.statusLabel === 'Sudah Masuk Grup'
                                ? 'success'
                                : r.statusLabel === 'Belum Masuk Grup'
                                ? 'danger'
                                : 'warning'
                            }
                          >
                            {r.statusLabel}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{r.keteranganLabel}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={konfSafePage}
              totalPages={konfTotalPages}
              totalItems={konfRows.length}
              pageSize={pageSize}
              onPageChange={setPage}
              label="peserta aktif"
            />
          </div>
        </div>
      ) : tab === 'live' ? (
        <PembagianKelasDosenPage readOnly={true} />
      ) : tab === 'plotting' ? (
        <div className="space-y-4">
          <Card>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="relative md:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={plotSearch}
                  onChange={(e) => setPlotSearch(e.target.value)}
                  placeholder="Cari no akun, nama, kelas, wali kelas, atau kabupaten/provinsi..."
                  className="pl-9"
                />
              </div>
              <Select value={selectedKelas} onChange={(e) => setSelectedKelas(e.target.value)}>
                <option value="ALL">Semua Kelas Aktif</option>
                {resume.map((r) => (
                  <option key={r.kelas} value={r.kelas}>{r.kelas} — {r.dosen}</option>
                ))}
              </Select>
            </div>
          </Card>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Peserta Aktif</th>
                    <th className="px-4 py-3">Provinsi &amp; Kab/Kota Tugas</th>
                    <th className="px-4 py-3">No. Aktif, Darurat &amp; Status</th>
                    <th className="px-4 py-3">Kelas &amp; Wali Kelas (DPA)</th>
                    <th className="px-4 py-3">Link Grup Kelas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Memuat data peserta...</td></tr>
                  ) : pagedActivePeserta.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Tidak ada peserta aktif.</td></tr>
                  ) : (
                    pagedActivePeserta.map((p) => {
                      const ld = p.laporDiri || {};
                      const displayNama = ld.namaLengkap || p.nama || '-';
                      const prov = ld.sat_prov_nama || p.provinsiTugas || p.provinsi || '-';
                      const kab = ld.sat_kab_nama || p.kabupatenTugas || p.kabupaten || '-';
                      const noPribadi = ld.whatsapp || p.telp || '-';
                      const noDarurat = ld.kontakDarurat || '-';
                      const statusDarurat = ld.hubDarurat || '-';
                      return (
                        <tr key={p.noAkun} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">{displayNama}</p>
                            <p className="font-mono text-slate-500">{p.noAkun} · {p.mapel || '-'}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-800">{prov}</p>
                            <p className="text-slate-500">{kab}</p>
                          </td>
                          <td className="px-4 py-3 font-mono">
                            <p className="text-slate-800">Aktif: {noPribadi}</p>
                            <p className="text-slate-500">Darurat: {noDarurat}</p>
                            <p className="font-sans text-[11px] font-semibold text-slate-600 mt-0.5">
                              Status Darurat: {statusDarurat}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone="info">{p.kelas || 'Belum Diplot'}</Badge>
                            <p className="text-slate-700 font-semibold mt-1">{p.waliKelas || '-'}</p>
                            {p.waWaliKelas && <p className="font-mono text-[11px] text-slate-500">{p.waWaliKelas}</p>}
                          </td>
                          <td className="px-4 py-3">
                            {p.linkGrupWa ? (
                              <a
                                href={p.linkGrupWa}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold ppg-text-primary hover:underline"
                              >
                                Buka Link <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span className="text-slate-400">Belum ada link</span>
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
              totalItems={activePesertaList.length}
              pageSize={pageSize}
              onPageChange={setPage}
              label="peserta aktif"
            />
          </div>
        </div>
      ) : (
        <>

      {/* Filters & Banner Dosen Wali */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
          <Select value={selectedKelas} onChange={(e) => setSelectedKelas(e.target.value)}>
            <option value="ALL">Semua Kelas ({resume.length} Kelas)</option>
            {resume.map((r) => (
              <option key={r.kelas} value={r.kelas}>{r.kelas} — {r.dosen}</option>
            ))}
          </Select>

          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">Semua Status Grup WA</option>
            <option value="sudah">Sudah Masuk Grup</option>
            <option value="proses">Proses / Belum Diisi</option>
            <option value="belum">Belum Masuk Grup</option>
          </Select>

          <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-100 flex items-center gap-2.5">
            <GraduationCap className="w-5 h-5 text-blue-600 shrink-0" />
            <span className="text-xs font-bold text-blue-900 truncate">{selectedDosenBanner}</span>
          </div>
        </div>
      </Card>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><UsersRound className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Total Mahasiswa Aktif</p><p className="text-xl font-extrabold text-slate-900">{totals.total}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Sudah Masuk Grup</p><p className="text-xl font-extrabold text-emerald-700">{totals.sudah}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Proses / Belum Diisi</p><p className="text-xl font-extrabold text-amber-700">{totals.proses}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center"><XCircle className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Belum Masuk Grup</p><p className="text-xl font-extrabold text-rose-700">{totals.belum}</p></div>
          </div>
        </Card>
      </div>

      {/* 2 Visual Charts (SVG + Framer Motion) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Donut Chart */}
        <Card title="Distribusi Status Grup Kelas" className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row lg:flex-col items-center gap-6 py-2">
            <div className="relative w-40 h-40 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle cx="70" cy="70" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="18" />
                {totals.total > 0 && (
                  <>
                    <motion.circle
                      cx="70" cy="70" r={radius} fill="none" stroke="#10b981" strokeWidth="18"
                      strokeDasharray={`${sudahArc} ${circumference}`}
                      strokeDashoffset={0}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    />
                    <motion.circle
                      cx="70" cy="70" r={radius} fill="none" stroke="#f59e0b" strokeWidth="18"
                      strokeDasharray={`${prosesArc} ${circumference}`}
                      strokeDashoffset={-sudahArc}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    />
                    <motion.circle
                      cx="70" cy="70" r={radius} fill="none" stroke="#f43f5e" strokeWidth="18"
                      strokeDasharray={`${belumArc} ${circumference}`}
                      strokeDashoffset={-(sudahArc + prosesArc)}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    />
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-slate-900">{totals.total}</span>
                <span className="text-[11px] font-semibold text-slate-500">Peserta</span>
              </div>
            </div>

            <div className="w-full space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50">
                <span className="flex items-center gap-2 font-bold text-emerald-900"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />Sudah Masuk Grup</span>
                <span className="font-extrabold text-emerald-700">{totals.sudah} ({Math.round((totals.sudah / safeTotal) * 100)}%)</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-amber-50">
                <span className="flex items-center gap-2 font-bold text-amber-900"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />Proses / Kosong</span>
                <span className="font-extrabold text-amber-700">{totals.proses} ({Math.round((totals.proses / safeTotal) * 100)}%)</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-rose-50">
                <span className="flex items-center gap-2 font-bold text-rose-900"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />Belum Masuk Grup</span>
                <span className="font-extrabold text-rose-700">{totals.belum} ({Math.round((totals.belum / safeTotal) * 100)}%)</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Bar Chart Per Kelas */}
        <Card title="Perbandingan Status Per Kelas" className="lg:col-span-3">
          {loading ? (
            <p className="text-sm text-slate-500">Memuat grafik...</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada data kelas terplot.</p>
          ) : (
            <div className="space-y-4 py-1">
              {filtered.map((item) => {
                const rowTot = item.sudah + item.proses + item.belum || 1;
                return (
                  <div key={item.kelas} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{item.kelas} <span className="font-normal text-slate-500">({item.dosen})</span></span>
                      <span className="font-bold text-slate-600">
                        {item.sudah} / {item.sudah + item.proses + item.belum} Masuk
                      </span>
                    </div>
                    <div className="h-4 w-full bg-slate-100 rounded-lg overflow-hidden flex">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(item.sudah / rowTot) * 100}%` }}
                        transition={{ duration: 0.45 }}
                        className="bg-emerald-500 h-full"
                        title={`Sudah: ${item.sudah}`}
                      />
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(item.proses / rowTot) * 100}%` }}
                        transition={{ duration: 0.45 }}
                        className="bg-amber-400 h-full"
                        title={`Proses: ${item.proses}`}
                      />
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(item.belum / rowTot) * 100}%` }}
                        transition={{ duration: 0.45 }}
                        className="bg-rose-500 h-full"
                        title={`Belum: ${item.belum}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Ringkasan Tabel Per Kelas */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70">
          <h3 className="text-sm font-extrabold text-slate-900">Ringkasan Data Per Kelas</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Dosen Wali</th>
                <th className="px-4 py-3 text-center">Total</th>
                <th className="px-4 py-3 text-center text-emerald-700">Sudah Masuk Grup</th>
                <th className="px-4 py-3 text-center text-amber-700">Proses / Kosong</th>
                <th className="px-4 py-3 text-center text-rose-700">Belum Masuk Grup</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => {
                const totalRow = r.sudah + r.proses + r.belum;
                return (
                  <tr key={r.kelas} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-extrabold text-slate-900">{r.kelas}</td>
                    <td className="px-4 py-3 text-slate-700">{r.dosen}</td>
                    <td className="px-4 py-3 text-center font-bold">{totalRow}</td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-700">{r.sudah}</td>
                    <td className="px-4 py-3 text-center font-bold text-amber-700">{r.proses}</td>
                    <td className="px-4 py-3 text-center font-bold text-rose-700">{r.belum}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-100 font-extrabold text-slate-900 border-t border-slate-200">
              <tr>
                <td colSpan={2} className="px-4 py-3">TOTAL KESELURUHAN</td>
                <td className="px-4 py-3 text-center">{totals.total}</td>
                <td className="px-4 py-3 text-center text-emerald-700">{totals.sudah}</td>
                <td className="px-4 py-3 text-center text-amber-700">{totals.proses}</td>
                <td className="px-4 py-3 text-center text-rose-700">{totals.belum}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
        </>
      )}

      <MasterAndPlottingModal
        key={`plotting-${plottingOpen}`}
        open={plottingOpen}
        initialMode="plotting"
        peserta={peserta}
        onClose={() => setPlottingOpen(false)}
        onSuccess={loadData}
      />
    </PageTransition>
  );
}
