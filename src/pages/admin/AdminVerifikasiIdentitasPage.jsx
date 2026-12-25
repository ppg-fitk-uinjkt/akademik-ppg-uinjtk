import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  RefreshCw,
  RotateCcw,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { downloadVerifikasiIdentitasExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import PaginationBar from '../../components/ui/PaginationBar';
import { FormField, Input, Select, Textarea } from '../../components/ui/Input';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../components/shared/DrivePreviewModal';
import AdminLiveParticipantFrame from '../../components/shared/AdminLiveParticipantFrame';
import ModuleStatusControlCard from '../../components/shared/ModuleStatusControlCard';
import VerifikasiIdentitasPage from '../modules/verifikasi-identitas/VerifikasiIdentitasPage';

const BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function fmtDateIndo(ymd) {
  if (!ymd) return '-';
  const m = String(ymd).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const idx = Number(m[2]) - 1;
    if (idx >= 0 && idx < 12) return `${Number(m[3])} ${BULAN_ID[idx]} ${m[1]}`;
  }
  return String(ymd);
}

export default function AdminVerifikasiIdentitasPage({ forcedTab }) {
  const { showToast } = useToast();
  const [tab, setTab] = useState(forcedTab || 'monitoring');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kelasFilter, setKelasFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const [preview, setPreview] = useState({ open: false, url: '', title: '' });
  const [resetTarget, setResetTarget] = useState(null);
  const [resetCatatan, setResetCatatan] = useState('');
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (forcedTab) setTab(forcedTab);
  }, [forcedTab]);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await callApi('verifIdentitas.listAdmin', {}, { silent });
      if (res?.ok && Array.isArray(res.data?.rows)) {
        setRows(res.data.rows);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(rows.length > 0);
  }, [loadData]);

  const activeRows = useMemo(
    () => rows.filter((r) => r.statusAktif !== 'Non-Aktif'),
    [rows]
  );

  const kelasOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(activeRows.map((r) => r.kelas).filter(Boolean))).sort()],
    [activeRows]
  );

  const scopedRows = useMemo(() => {
    if (kelasFilter === 'ALL') return activeRows;
    return activeRows.filter((r) => r.kelas === kelasFilter);
  }, [activeRows, kelasFilter]);

  const stats = useMemo(() => {
    const total = scopedRows.length;
    const verified = scopedRows.filter((r) => r.sudahVerifikasi).length;
    const perbaikan = scopedRows.filter((r) => r.sudahVerifikasi && r.adaPerbaikan).length;
    const sesuai = verified - perbaikan;
    const belum = total - verified;
    const pct = total ? Math.round((verified / total) * 100) : 0;
    return { total, verified, sesuai, perbaikan, belum, pct };
  }, [scopedRows]);

  const overallStats = useMemo(() => {
    const total = activeRows.length;
    const verified = activeRows.filter((r) => r.sudahVerifikasi).length;
    const perbaikan = activeRows.filter((r) => r.sudahVerifikasi && r.adaPerbaikan).length;
    const sesuai = verified - perbaikan;
    const belum = total - verified;
    const pct = total ? Math.round((verified / total) * 100) : 0;
    return { total, verified, sesuai, perbaikan, belum, pct };
  }, [activeRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedRows.filter((r) => {
      if (statusFilter === 'SUDAH' && !r.sudahVerifikasi) return false;
      if (statusFilter === 'SESUAI' && (!r.sudahVerifikasi || r.adaPerbaikan)) return false;
      if (statusFilter === 'PERBAIKAN' && (!r.sudahVerifikasi || !r.adaPerbaikan)) return false;
      if (statusFilter === 'BELUM' && r.sudahVerifikasi) return false;
      if (q) {
        const hay = `${r.noAkun} ${r.nim} ${r.namaAwal} ${r.namaFinal} ${r.nikFinal} ${r.bidangStudi} ${r.kelas}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedRows, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, kelasFilter, statusFilter]);

  const handleConfirmReset = async () => {
    if (!resetTarget) return;
    setResetting(true);
    try {
      const res = await callApi('verifIdentitas.reset', {
        noAkun: resetTarget.noAkun,
        catatan: resetCatatan.trim() || 'Dibuka kembali oleh Admin',
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal membuka kunci.');
      showToast('success', `Kunci Verifikasi Identitas ${resetTarget.namaFinal} berhasil dibuka.`);
      setResetTarget(null);
      setResetCatatan('');
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal membuka kunci.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tab === 'live'
              ? 'Live Form Verifikasi Identitas Serdik'
              : tab === 'pengaturan'
              ? 'Pengaturan Verifikasi Identitas Serdik'
              : 'Monitoring Verifikasi Identitas Serdik'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {tab === 'pengaturan'
              ? 'Kelola tampilan sidebar, status buka/tutup formulir, dan lihat rangkuman capaian verifikasi identitas peserta.'
              : 'Pantau peserta yang sudah memverifikasi identitas Sertifikat Pendidik berdasarkan keseluruhan atau per kelas.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
            {[
              { id: 'monitoring', label: 'Monitoring Verifikasi Identitas' },
              { id: 'live', label: 'Live Form Verifikasi' },
              { id: 'pengaturan', label: 'Pengaturan Verifikasi Identitas' },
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
          {tab === 'monitoring' && (
            <Button
              variant="emerald"
              size="sm"
              icon={FileSpreadsheet}
              onClick={async () => {
                const count = await downloadVerifikasiIdentitasExportXlsx(filtered);
                showToast('success', `Export Verifikasi Identitas (.xlsx) diunduh (${count} baris).`);
              }}
            >
              Export Excel (.xlsx)
            </Button>
          )}
        </div>
      </div>

      {tab === 'live' ? (
        <AdminLiveParticipantFrame title="Live Form Verifikasi Identitas Serdik">
          <VerifikasiIdentitasPage onBack={() => setTab('monitoring')} />
        </AdminLiveParticipantFrame>
      ) : tab === 'pengaturan' ? (
        <div className="space-y-5">
          <ModuleStatusControlCard
            moduleKey="verifikasi-identitas"
            title="Status Aktif & Tampilan Verifikasi Identitas Serdik (Laman Peserta)"
          />

          <Card
            title="Rangkuman Progres Verifikasi Identitas Serdik"
            subtitle="Ringkasan real-time seluruh peserta aktif (disinkronkan dengan sheet Data_Verifikasi_Identitas)"
            accent="blue"
          >
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold text-slate-500">Total Aktif</p>
                <p className="text-2xl font-extrabold text-slate-900">{overallStats.total}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                <p className="text-[11px] font-bold text-blue-700">Sudah Verifikasi</p>
                <p className="text-2xl font-extrabold text-blue-900">{overallStats.verified}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-[11px] font-bold text-emerald-700">Semua Sesuai</p>
                <p className="text-2xl font-extrabold text-emerald-900">{overallStats.sesuai}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-[11px] font-bold text-amber-700">Ada Perbaikan</p>
                <p className="text-2xl font-extrabold text-amber-900">{overallStats.perbaikan}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
                <p className="text-[11px] font-bold text-rose-700">Belum Verifikasi</p>
                <p className="text-2xl font-extrabold text-rose-900">{overallStats.belum}</p>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                <span>Persentase Capaian Verifikasi Identitas</span>
                <span className="ppg-text-primary">{overallStats.pct}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-500 rounded-full"
                  style={{ width: `${overallStats.pct}%` }}
                />
              </div>
            </div>
          </Card>
        </div>
      ) : (
        <>
          {loading && rows.length === 0 && (
            <LoadingBanner
              title="Mengambil data Verifikasi Identitas Serdik..."
              subtitle="Menyinkronkan data peserta aktif, hasil Lapor Diri, dan perbaikan identitas."
            />
          )}

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Total Peserta</p>
                <p className="text-2xl font-extrabold text-slate-900">{stats.total}</p>
              </div>
              <Users className="w-6 h-6 text-slate-400" />
            </Card>
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Sudah Verifikasi</p>
                <p className="text-2xl font-extrabold text-blue-700">{stats.verified}</p>
              </div>
              <Badge tone="info">{stats.pct}%</Badge>
            </Card>
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Semua Sesuai</p>
                <p className="text-2xl font-extrabold text-emerald-700">{stats.sesuai}</p>
              </div>
              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            </Card>
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Ada Perbaikan</p>
                <p className="text-2xl font-extrabold text-amber-700">{stats.perbaikan}</p>
              </div>
              <AlertTriangle className="w-6 h-6 text-amber-500" />
            </Card>
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Belum Verifikasi</p>
                <p className="text-2xl font-extrabold text-rose-700">{stats.belum}</p>
              </div>
              <Clock className="w-6 h-6 text-rose-500" />
            </Card>
          </div>

          <Card>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="relative sm:col-span-5">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari Nomor Akun, NIM, Nama, NIK, Bidang Studi..."
                  className="pl-9"
                />
              </div>
              <div className="sm:col-span-3">
                <Select value={kelasFilter} onChange={(e) => setKelasFilter(e.target.value)}>
                  <option value="ALL">Semua Kelas</option>
                  {kelasOptions.filter((k) => k !== 'ALL').map((k) => (
                    <option key={k} value={k}>Kelas {k}</option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">Semua Status</option>
                  <option value="SUDAH">Sudah Verifikasi</option>
                  <option value="SESUAI">Semua Sesuai</option>
                  <option value="PERBAIKAN">Ada Perbaikan</option>
                  <option value="BELUM">Belum Verifikasi</option>
                </Select>
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <Button variant="outline" size="sm" icon={RefreshCw} onClick={() => loadData(false)} className="w-full">
                  Refresh
                </Button>
              </div>
            </div>
          </Card>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Peserta</th>
                    <th className="px-4 py-3">NIK Final</th>
                    <th className="px-4 py-3">TTL Final</th>
                    <th className="px-4 py-3">Domisili</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Bukti / Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Memuat data...</td></tr>
                  ) : pagedRows.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Tidak ada data yang cocok dengan filter.</td></tr>
                  ) : (
                    pagedRows.map((r) => (
                      <tr key={r.noAkun} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{r.namaFinal || '-'}</p>
                          {r.namaStatus === 'Tidak Sesuai' && (
                            <p className="text-[11px] text-amber-700">
                              Awal: <span className="line-through">{r.namaAwal}</span>
                            </p>
                          )}
                          <p className="text-[11px] text-slate-500 font-mono">
                            {r.noAkun} {r.nim ? `• NIM ${r.nim}` : ''} • {r.kelas}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono">
                          <p className="font-semibold text-slate-800">{r.nikFinal || '-'}</p>
                          {r.nikStatus === 'Tidak Sesuai' && (
                            <p className="text-[10px] text-amber-700 line-through">{r.nikAwal}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{r.tempatLahirFinal || '-'},</p>
                          <p className="text-slate-600">{fmtDateIndo(r.tanggalLahirFinal)}</p>
                        </td>
                        <td className="px-4 py-3 text-[11px] text-slate-600">
                          {r.provinsi ? (
                            <>
                              <p className="font-semibold text-slate-800">{r.kabupaten || '-'}</p>
                              <p>{r.provinsi}</p>
                            </>
                          ) : '-'}
                        </td>
                        <td className="px-4 py-3">
                          {!r.sudahVerifikasi ? (
                            <Badge tone="danger">Belum</Badge>
                          ) : r.adaPerbaikan ? (
                            <Badge tone="warning">Ada Perbaikan</Badge>
                          ) : (
                            <Badge tone="success">Sesuai Semua</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {r.linkIjazahPerbaikan && (
                              <Button
                                size="sm"
                                variant="outline"
                                icon={Eye}
                                onMouseEnter={() => prefetchPreviewUrl(r.linkIjazahPerbaikan)}
                                onClick={() =>
                                  setPreview({
                                    open: true,
                                    url: r.linkIjazahPerbaikan,
                                    title: `Scan Ijazah S1 — ${r.namaFinal}`,
                                  })
                                }
                              >
                                Ijazah
                              </Button>
                            )}
                            {r.sudahVerifikasi && (
                              <Button
                                size="sm"
                                variant="outline"
                                icon={RotateCcw}
                                onClick={() => {
                                  setResetTarget(r);
                                  setResetCatatan('');
                                }}
                              >
                                Buka Kunci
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
              label="peserta"
            />
          </div>
        </>
      )}

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Buka Kunci Verifikasi Identitas — ${resetTarget?.namaFinal || ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setResetTarget(null)}>Batal</Button>
            <Button variant="danger" loading={resetting} onClick={handleConfirmReset}>
              Buka Kunci &amp; Izinkan Isi Ulang
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <p className="text-slate-600">
            Data verifikasi saat ini untuk <strong>{resetTarget?.noAkun}</strong> akan dihapus dari sheet khusus sehingga peserta dapat melakukan verifikasi ulang. Tindakan ini otomatis tercatat di <strong>Log_Update</strong>.
          </p>
          <FormField label="Catatan Alasan Pembukaan Kunci">
            <Textarea
              rows={2}
              value={resetCatatan}
              onChange={(e) => setResetCatatan(e.target.value)}
              placeholder="Contoh: Salah unggah scan Ijazah S1..."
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
    </PageTransition>
  );
}
