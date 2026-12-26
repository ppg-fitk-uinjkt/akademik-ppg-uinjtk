import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Clock, Download, Eye, FileSpreadsheet, Search, Settings, Users, Video, Zap } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { downloadPraUkinExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import StatusBanner from '../../components/ui/StatusBanner';
import PaginationBar from '../../components/ui/PaginationBar';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import { Input, Select } from '../../components/ui/Input';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';
import VerifyPraUkinModal from '../../components/shared/VerifyPraUkinModal';
import MasterAndPlottingModal from '../../components/shared/MasterAndPlottingModal';
import QuickPlotModal from '../../components/shared/QuickPlotModal';
import ModuleStatusControlCard from '../../components/shared/ModuleStatusControlCard';

export default function AdminPraUkinPage({ viewMode = 'live' }) {
  const { role } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState(role === 'admin' ? viewMode : 'live');
  useEffect(() => {
    setTab(role === 'admin' ? viewMode : 'live');
  }, [viewMode, role]);

  const { peserta, staff, loading, forceRefresh: loadData } = useMonitoringData();
  const [query, setQuery] = useState('');
  const [kelasFilter, setKelasFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [verifTarget, setVerifTarget] = useState(null);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });
  const [ioModalOpen, setIoModalOpen] = useState(false);
  const [quickPlotOpen, setQuickPlotOpen] = useState(false);

  const ukinAssessors = useMemo(
    () =>
      staff.filter(
        (s) =>
          s.statusAkun === 'Aktif' &&
          s.role !== 'admin' &&
          (s.role === 'wali_kelas' || (Array.isArray(s.permissions) && s.permissions.includes('verifikasi_pra_ukin')))
      ),
    [staff]
  );

  const activePeserta = useMemo(
    () => peserta.filter((p) => p.statusAktif !== 'Non-Aktif'),
    [peserta]
  );

  const kelasOptions = useMemo(
    () => [...new Set(activePeserta.map((p) => p.kelas).filter(Boolean))].sort(),
    [activePeserta]
  );

  const stats = useMemo(() => {
    const total = activePeserta.length;
    const videoOk = activePeserta.filter((p) => p.praUkin?.verifVideo === 'Sesuai').length;
    const perangkatOk = activePeserta.filter((p) => p.praUkin?.verifPerangkat === 'Sesuai').length;
    const allOk = activePeserta.filter((p) => p.praUkin?.verifVideo === 'Sesuai' && p.praUkin?.verifPerangkat === 'Sesuai').length;
    return { total, videoOk, perangkatOk, pending: total - allOk };
  }, [activePeserta]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activePeserta.filter((p) => {
      if (kelasFilter !== 'ALL' && p.kelas !== kelasFilter) return false;
      if (q) {
        const hay = `${p.noAkun} ${p.nama} ${p.kelas} ${p.mapel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activePeserta, kelasFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedFiltered = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [query, kelasFilter]);

  const classSummary = useMemo(() => {
    const map = {};
    activePeserta.forEach((p) => {
      const k = p.kelas || 'Belum Diplot';
      if (!map[k]) map[k] = { kelas: k, total: 0, uploaded: 0, videoOk: 0, perangkatOk: 0 };
      map[k].total++;
      if (p.praUkin?.linkVideo || p.praUkin?.linkPerangkat) map[k].uploaded++;
      if (p.praUkin?.verifVideo === 'Sesuai') map[k].videoOk++;
      if (p.praUkin?.verifPerangkat === 'Sesuai') map[k].perangkatOk++;
    });
    return Object.values(map).sort((a, b) => a.kelas.localeCompare(b.kelas));
  }, [activePeserta]);

  const handlePlotAssessor = async (noAkun, staffId) => {
    try {
      const res = await callApi('admin.plotVerifikator', { type: 'ukin', noAkun, staffId });
      if (!res?.ok) throw new Error(res?.message || 'Gagal memplot penilai UKIN.');
      showToast('success', 'Petugas Verifikator Pra UKIN berhasil diplot & dicatat di Log_Update.');
      loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal plotting.');
    }
  };

  const isAdminLiveReadOnly = role === 'admin' && tab === 'live';

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {role === 'admin'
              ? tab === 'monitoring'
                ? 'Monitoring Progres Pra UKIN'
                : tab === 'plotting'
                ? 'Data & Plotting Verifikator Pra UKIN'
                : tab === 'pengaturan'
                ? 'Pengaturan Pra UKIN'
                : 'Live Verifikasi Pra UKIN (Hanya-Baca)'
              : 'Verifikasi Dokumen Pra UKIN'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {role === 'admin'
              ? tab === 'monitoring'
                ? 'Ringkasan capaian unggah Video & Perangkat UKIN per kelas.'
                : tab === 'plotting'
                ? 'Kelola tautan Drive Pra UKIN, uji akses link via pop-up, & plot Verifikator UKIN.'
                : tab === 'pengaturan'
                ? 'Atur status aktif (buka/tutup), visibilitas sidebar, countdown pembukaan, & pesan tutup Pra UKIN di tampilan peserta.'
                : 'Pantauan live hasil verifikasi Video & Perangkat UKIN dari Verifikator / Wali Kelas.'
              : 'Periksa link Video & Perangkat Pra UKIN dan berikan status verifikasi beserta catatan.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          {tab !== 'pengaturan' && (
            <>
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const total = await downloadPraUkinExportXlsx(peserta);
                  showToast('success', `Export Data Pra UKIN (.xlsx) diunduh (${total} peserta aktif).`);
                }}
              >
                Export Pra UKIN (.xlsx)
              </Button>
              {role === 'admin' && (
                <>
                  <Button variant="emerald" size="sm" icon={FileSpreadsheet} onClick={() => setIoModalOpen(true)}>
                    Export / Import Pra UKIN
                  </Button>
                  <Button variant="orange" size="sm" icon={Zap} onClick={() => setQuickPlotOpen(true)}>
                    Plotting Cepat
                  </Button>
                </>
              )}
            </>
          )}
          {role === 'admin' && (
            <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
              {[
                { id: 'monitoring', label: 'Monitoring' },
                { id: 'plotting', label: 'Data & Plotting' },
                { id: 'live', label: 'Live Verifikasi Pra UKIN' },
                { id: 'pengaturan', label: 'Pengaturan Pra UKIN' },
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
          )}
        </div>
      </div>

      {loading && peserta.length === 0 && (
        <LoadingBanner
          title="Mengambil data Pra UKIN awal dari server..."
          subtitle="Menyelaraskan status verifikasi Video, Perangkat Pembelajaran, & plotting Verifikator."
        />
      )}

      {role === 'admin' && tab === 'pengaturan' ? (
        <div className="space-y-5">
          <ModuleStatusControlCard
            moduleKey="pra-ukin"
            title="Pengaturan Buka / Tutup Pra UKIN — Peserta"
          />
          <ModuleStatusControlCard
            moduleKey="staff-verif-ukin"
            title="Pengaturan Buka / Tutup Pra UKIN — Verifikator / Penilai / Dosen"
          />
        </div>
      ) : role === 'admin' && tab === 'monitoring' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Total Peserta</p><p className="text-xl font-extrabold text-slate-900">{stats.total}</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><Video className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Video Sesuai</p><p className="text-xl font-extrabold text-emerald-700">{stats.videoOk}</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Perangkat Sesuai</p><p className="text-xl font-extrabold text-cyan-700">{stats.perangkatOk}</p></div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
                <div><p className="text-xs font-semibold text-slate-500">Belum Selesai UKIN</p><p className="text-xl font-extrabold text-amber-700">{stats.pending}</p></div>
              </div>
            </Card>
          </div>

          <Card title="Progres Unggah & Verifikasi Pra UKIN per Kelas">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Sudah Unggah</th>
                    <th className="px-4 py-3 text-right">Video Sesuai</th>
                    <th className="px-4 py-3 text-right">Perangkat Sesuai</th>
                    <th className="px-4 py-3">Persentase Unggah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classSummary.map((c) => {
                    const pctVal = c.total ? Math.round((c.uploaded / c.total) * 100) : 0;
                    return (
                      <tr key={c.kelas} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-bold text-slate-900">{c.kelas}</td>
                        <td className="px-4 py-3 text-right font-mono">{c.total}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-slate-800">{c.uploaded}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-emerald-700">{c.videoOk}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-blue-700">{c.perangkatOk}</td>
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
      ) : (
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
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><Video className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Video Sesuai</p><p className="text-xl font-extrabold text-emerald-700">{stats.videoOk}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Perangkat Sesuai</p><p className="text-xl font-extrabold text-cyan-700">{stats.perangkatOk}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Belum Selesai UKIN</p><p className="text-xl font-extrabold text-amber-700">{stats.pending}</p></div>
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
              placeholder="Cari nama, no akun, kelas, atau mapel..."
              className="pl-9"
            />
          </div>
          <Select value={kelasFilter} onChange={(e) => setKelasFilter(e.target.value)}>
            <option value="ALL">Semua Kelas</option>
            {kelasOptions.map((k) => <option key={k} value={k}>{k}</option>)}
          </Select>
        </div>
      </Card>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Peserta &amp; Kelas</th>
                <th className="px-4 py-3">Dokumen Drive UKIN</th>
                <th className="px-4 py-3">Status &amp; Catatan Verifikasi</th>
                {role === 'admin' && tab === 'plotting' && <th className="px-4 py-3">Plot Verifikator UKIN</th>}
                {!isAdminLiveReadOnly && role !== 'admin' && <th className="px-4 py-3">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Memuat data Pra UKIN...</td></tr>
              ) : pagedFiltered.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Tidak ada peserta sesuai filter.</td></tr>
              ) : (
                pagedFiltered.map((p) => (
                  <tr key={p.noAkun} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{p.nama}</p>
                      <p className="font-mono text-slate-500">{p.noAkun} · {p.mapel || '-'} · {p.kelas}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {p.praUkin?.linkVideo ? (
                          <Button
                            variant="outline"
                            size="sm"
                            icon={Eye}
                            onClick={() => setPreview({ open: true, url: p.praUkin.linkVideo, title: `Video UKIN - ${p.nama}` })}
                          >
                            Video
                          </Button>
                        ) : <Badge tone="neutral">Video Kosong</Badge>}
                        {p.praUkin?.linkPerangkat ? (
                          <Button
                            variant="outline"
                            size="sm"
                            icon={Eye}
                            onClick={() => setPreview({ open: true, url: p.praUkin.linkPerangkat, title: `Perangkat UKIN - ${p.nama}` })}
                          >
                            Perangkat
                          </Button>
                        ) : <Badge tone="neutral">Perangkat Kosong</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <Badge tone={p.praUkin?.verifVideo === 'Sesuai' ? 'success' : p.praUkin?.verifVideo === 'Perlu Revisi' ? 'danger' : 'warning'}>
                          Video: {p.praUkin?.verifVideo || 'Belum Dinilai'}
                        </Badge>
                        {p.praUkin?.catatanVideo && (
                          <p className="text-[11px] text-slate-500">Cat. Video: {p.praUkin.catatanVideo}</p>
                        )}
                        <Badge tone={p.praUkin?.verifPerangkat === 'Sesuai' ? 'success' : p.praUkin?.verifPerangkat === 'Perlu Revisi' ? 'danger' : 'warning'}>
                          Perangkat: {p.praUkin?.verifPerangkat || 'Belum Dinilai'}
                        </Badge>
                        {p.praUkin?.catatanPerangkat && (
                          <p className="text-[11px] text-slate-500">Cat. Perangkat: {p.praUkin.catatanPerangkat}</p>
                        )}
                      </div>
                    </td>
                    {role === 'admin' && tab === 'plotting' && (
                      <td className="px-4 py-3 min-w-[200px]">
                        <select
                          value={p.verifikatorUkin || ''}
                          onChange={(e) => handlePlotAssessor(p.noAkun, e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white font-medium text-slate-800"
                        >
                          <option value="">-- Otomatis (Sesuai Kelas) --</option>
                          {ukinAssessors.map((st) => (
                            <option key={st.staffId} value={st.staffId}>
                              {st.nama}
                            </option>
                          ))}
                        </select>
                      </td>
                    )}
                    {!isAdminLiveReadOnly && role !== 'admin' && (
                      <td className="px-4 py-3">
                        <Button variant="orange" size="sm" icon={ClipboardCheck} onClick={() => setVerifTarget(p)}>
                          Verifikasi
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
          label="peserta Pra UKIN"
        />
      </div>
        </>
      )}

      <VerifyPraUkinModal
        open={Boolean(verifTarget)}
        onClose={() => setVerifTarget(null)}
        peserta={verifTarget}
        onSuccess={loadData}
      />

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />

      <MasterAndPlottingModal
        key={`ukin-io-${ioModalOpen}`}
        open={ioModalOpen}
        initialMode="ukin_io"
        peserta={peserta}
        staff={staff}
        onClose={() => setIoModalOpen(false)}
        onSuccess={loadData}
      />

      <QuickPlotModal
        open={quickPlotOpen}
        onClose={() => setQuickPlotOpen(false)}
        type="ukin"
        peserta={peserta}
        staff={staff}
        onSuccess={loadData}
      />
    </PageTransition>
  );
}
