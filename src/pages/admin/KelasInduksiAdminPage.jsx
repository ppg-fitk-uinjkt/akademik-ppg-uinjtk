import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Clock,
  Download,
  Edit2,
  ExternalLink,
  FileSpreadsheet,
  Phone,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useToast } from '../../context/ToastContext';
import { downloadInduksiExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import PaginationBar from '../../components/ui/PaginationBar';
import { FormField, Input, Select } from '../../components/ui/Input';
import MasterAndPlottingModal from '../../components/shared/MasterAndPlottingModal';
import AdminLiveParticipantFrame from '../../components/shared/AdminLiveParticipantFrame';
import ModuleStatusControlCard from '../../components/shared/ModuleStatusControlCard';
import KelasInduksiPage from '../modules/kelas-induksi/KelasInduksiPage';

export default function KelasInduksiAdminPage({ forcedTab }) {
  const { peserta, staff, forceRefresh } = useMonitoringData();
  const { showToast } = useToast();

  const [tab, setTab] = useState(forcedTab || 'monitoring');
  const [loading, setLoading] = useState(true);
  const [resume, setResume] = useState([]);
  const [rows, setRows] = useState([]);
  const [selectedKelas, setSelectedKelas] = useState('ALL');
  const [mapelFilter, setMapelFilter] = useState('ALL');
  const [provFilter, setProvFilter] = useState('ALL');
  const [plotStatusFilter, setPlotStatusFilter] = useState('ALL'); // 'ALL' | 'PLOTTED' | 'UNPLOTTED'
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const [plottingOpen, setPlottingOpen] = useState(false);
  const [editModal, setEditModal] = useState({ open: false, form: {} });
  const [savingGroup, setSavingGroup] = useState(false);

  useEffect(() => {
    if (forcedTab) setTab(forcedTab);
  }, [forcedTab]);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await callApi('induksi.getResume', {}, { silent });
      if (res?.ok && res.data) {
        setResume(res.data.resume || []);
        setRows(res.data.rows || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(rows.length > 0);
  }, [loadData]);

  const mapelOptions = useMemo(
    () =>
      [...new Set(rows.map((r) => String(r.mapel || '').trim()).filter((v) => v && v !== '-'))].sort((a, b) =>
        a.localeCompare(b, 'id')
      ),
    [rows]
  );

  const provOptions = useMemo(
    () =>
      [...new Set(rows.map((r) => String(r.provinsiTugas || '').trim()).filter((v) => v && v !== '-'))].sort((a, b) =>
        a.localeCompare(b, 'id')
      ),
    [rows]
  );

  const plottedResume = useMemo(
    () => resume.filter((r) => r.kelas && r.kelas !== 'BELUM DIPLOT'),
    [resume]
  );

  const filteredResume = useMemo(() => {
    return selectedKelas === 'ALL'
      ? plottedResume
      : plottedResume.filter((r) => r.kelas === selectedKelas);
  }, [plottedResume, selectedKelas]);

  const kpi = useMemo(() => {
    const total = rows.length;
    const plotted = rows.filter((r) => r.kelasInduksi && r.kelasInduksi !== 'BELUM DIPLOT').length;
    return {
      total,
      plotted,
      unplotted: total - plotted,
      totalClasses: plottedResume.length,
    };
  }, [rows, plottedResume]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const isPlotted = Boolean(r.kelasInduksi && r.kelasInduksi !== 'BELUM DIPLOT');
      if (plotStatusFilter === 'PLOTTED' && !isPlotted) return false;
      if (plotStatusFilter === 'UNPLOTTED' && isPlotted) return false;
      if (selectedKelas !== 'ALL' && r.kelasInduksi !== selectedKelas) return false;
      if (mapelFilter !== 'ALL' && r.mapel !== mapelFilter) return false;
      if (provFilter !== 'ALL' && r.provinsiTugas !== provFilter) return false;
      if (q) {
        const hay = `${r.noAkun} ${r.nim} ${r.nama} ${r.mapel} ${r.kelasInduksi} ${r.dosenInduksi} ${r.provinsiTugas} ${r.kabupatenTugas}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, plotStatusFilter, selectedKelas, mapelFilter, provFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRows, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [search, selectedKelas, mapelFilter, provFilter, plotStatusFilter]);

  const handleSaveGroup = async () => {
    setSavingGroup(true);
    try {
      const res = await callApi('induksi.updateGroupLink', editModal.form);
      if (!res?.ok) throw new Error(res?.message || 'Gagal memperbarui grup Kelas Induksi.');
      showToast('success', 'Informasi & link grup Kelas Induksi diperbarui.');
      setEditModal({ open: false, form: {} });
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSavingGroup(false);
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tab === 'monitoring'
              ? 'Monitoring Kelas Induksi'
              : tab === 'plotting'
              ? 'Data & Plotting Kelas Induksi (Peserta Aktif)'
              : tab === 'pengaturan'
              ? 'Pengaturan Kelas Induksi'
              : 'Live Kelas Induksi Peserta'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {tab === 'monitoring'
              ? 'Pantauan data peserta Kelas Induksi yang sudah diplot beserta filter kelas, bidang studi, dan wilayah.'
              : tab === 'plotting'
              ? 'Atur plotting Kelas Induksi, Dosen Pengampu, & Link Grup WhatsApp khusus peserta Aktif.'
              : tab === 'pengaturan'
              ? 'Kontrol buka/tutup modul Kelas Induksi yang tersinkronisasi dengan Kelola Menu.'
              : 'Pratinjau langsung halaman Kelas Induksi sebagaimana dilihat peserta.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
            {[
              { id: 'monitoring', label: 'Monitoring Kelas Induksi' },
              { id: 'plotting', label: 'Data & Plotting Kelas Induksi' },
              { id: 'live', label: 'Live Kelas Induksi' },
              { id: 'pengaturan', label: 'Pengaturan Kelas Induksi' },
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
          {tab !== 'live' && tab !== 'pengaturan' && (
            <Button
              variant="primary"
              size="sm"
              icon={Download}
              onClick={async () => {
                const total = await downloadInduksiExportXlsx(rows, peserta);
                showToast('success', `Export Kelas Induksi (.xlsx) diunduh (${total} peserta aktif).`);
              }}
            >
              Export Induksi (.xlsx)
            </Button>
          )}
          {tab === 'plotting' && (
            <Button variant="emerald" size="sm" icon={FileSpreadsheet} onClick={() => setPlottingOpen(true)}>
              Export / Import Induksi
            </Button>
          )}
        </div>
      </div>

      {loading && tab !== 'live' && tab !== 'pengaturan' && rows.length === 0 && resume.length === 0 && (
        <LoadingBanner
          title="Mengambil data Kelas Induksi awal..."
          subtitle="Memuat plotting dosen pengampu, kelas induksi, dan daftar peserta aktif."
        />
      )}

      {tab === 'pengaturan' ? (
        <div className="space-y-5 max-w-3xl">
          <ModuleStatusControlCard
            moduleKey="kelas-induksi"
            title="Status Aktif & Tampilan Kelas Induksi (Laman Peserta)"
          />
        </div>
      ) : tab === 'live' ? (
        <AdminLiveParticipantFrame title="Live Kelas Induksi Peserta">
          <KelasInduksiPage onBack={() => setTab('monitoring')} />
        </AdminLiveParticipantFrame>
      ) : tab === 'plotting' ? (
        <div className="space-y-4">
          <Card>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="relative md:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari Nomor Akun, nama, kelas induksi, dosen, atau provinsi..."
                  className="pl-9"
                />
              </div>
              <Select value={selectedKelas} onChange={(e) => setSelectedKelas(e.target.value)}>
                <option value="ALL">Semua Kelas Induksi</option>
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
                    <th className="px-4 py-3">No. Pribadi &amp; Darurat</th>
                    <th className="px-4 py-3">Kelas Induksi &amp; Dosen</th>
                    <th className="px-4 py-3">Link Grup Kelas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Memuat data...</td></tr>
                  ) : pagedRows.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Tidak ada peserta aktif.</td></tr>
                  ) : (
                    pagedRows.map((p) => (
                      <tr key={p.noAkun} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{p.nama}</p>
                          <p className="font-mono text-slate-500">{p.noAkun} · {p.mapel || '-'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{p.provinsiTugas || '-'}</p>
                          <p className="text-slate-500">{p.kabupatenTugas || '-'}</p>
                        </td>
                        <td className="px-4 py-3 font-mono">
                          <p className="text-slate-800">Aktif: {p.noPribadi || '-'}</p>
                          <p className="text-slate-500">Darurat: {p.noDarurat || '-'}</p>
                          <p className="font-sans text-[11px] font-semibold text-slate-600 mt-0.5">
                            Status Darurat: {p.statusDarurat || '-'}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={p.kelasInduksi === 'BELUM DIPLOT' ? 'warning' : 'info'}>{p.kelasInduksi}</Badge>
                          <p className="text-slate-700 font-semibold mt-1">{p.dosenInduksi}</p>
                          {p.waDosen && (
                            <p className="font-mono text-[11px] text-emerald-700 flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {p.waDosen}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {p.linkGrup ? (
                            <a
                              href={p.linkGrup}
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
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              totalItems={filteredRows.length}
              pageSize={pageSize}
              onPageChange={setPage}
              label="peserta aktif"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card bodyClassName="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0"><Users className="w-5 h-5" /></div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Total Peserta Aktif</p>
                <p className="text-xl font-extrabold text-slate-900">{kpi.total}</p>
              </div>
            </Card>
            <Card bodyClassName="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0"><CheckCircle2 className="w-5 h-5" /></div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Sudah Diplot Kelas</p>
                <p className="text-xl font-extrabold text-emerald-700">{kpi.plotted}</p>
              </div>
            </Card>
            <Card bodyClassName="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0"><Clock className="w-5 h-5" /></div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Belum Diplot</p>
                <p className="text-xl font-extrabold text-amber-700">{kpi.unplotted}</p>
              </div>
            </Card>
            <Card bodyClassName="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0"><BookMarked className="w-5 h-5" /></div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Rombel Kelas Induksi</p>
                <p className="text-xl font-extrabold text-indigo-700">{kpi.totalClasses}</p>
              </div>
            </Card>
          </div>

          <Card>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari No. Akun, NIM, nama, dosen, kab/kota..."
                  className="pl-9"
                />
              </div>
              <Select value={selectedKelas} onChange={(e) => setSelectedKelas(e.target.value)}>
                <option value="ALL">Semua Kelas Induksi ({plottedResume.length})</option>
                {resume.map((r) => (
                  <option key={r.kelas} value={r.kelas}>{r.kelas} ({r.total})</option>
                ))}
              </Select>
              <Select value={mapelFilter} onChange={(e) => setMapelFilter(e.target.value)}>
                <option value="ALL">Semua Bidang Studi</option>
                {mapelOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
              <Select value={provFilter} onChange={(e) => setProvFilter(e.target.value)}>
                <option value="ALL">Semua Provinsi</option>
                {provOptions.map((pr) => (
                  <option key={pr} value={pr}>{pr}</option>
                ))}
              </Select>
              <div className="flex gap-2">
                <Select value={plotStatusFilter} onChange={(e) => setPlotStatusFilter(e.target.value)}>
                  <option value="ALL">Semua Plotting</option>
                  <option value="PLOTTED">Sudah Diplot ({kpi.plotted})</option>
                  <option value="UNPLOTTED">Belum Diplot ({kpi.unplotted})</option>
                </Select>
                <Button variant="outline" size="sm" icon={RefreshCw} onClick={() => loadData()} title="Muat ulang data" />
              </div>
            </div>
          </Card>

          {filteredResume.length > 0 && (
            <Card title="Rekap Kelas Induksi Terplot & Dosen Pengampu">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-72 overflow-y-auto pr-1">
                {filteredResume.map((r) => (
                  <div key={r.kelas} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Badge tone="info" icon={BookMarked}>{r.kelas}</Badge>
                        <p className="text-xs font-bold text-slate-900 mt-1 truncate">{r.dosen}</p>
                        {r.waDosen && <p className="text-[11px] font-mono text-slate-500">{r.waDosen}</p>}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Edit2}
                        onClick={() =>
                          setEditModal({
                            open: true,
                            form: {
                              kelasInduksi: r.kelas,
                              dosenInduksi: r.dosen,
                              waDosen: r.waDosen || '',
                              linkGrup: r.linkGrup || '',
                            },
                          })
                        }
                      >
                        Edit Grup
                      </Button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-bold pt-1.5 border-t border-slate-200">
                      <span className="text-slate-700 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-blue-600" /> {r.total} Peserta Aktif
                      </span>
                      {r.linkGrup ? (
                        <a href={r.linkGrup} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline inline-flex items-center gap-1">
                          Link Grup <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">Belum ada link</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">No</th>
                    <th className="px-4 py-3">Nomor Akun &amp; NIM</th>
                    <th className="px-4 py-3">Nama Lengkap &amp; Bidang Studi</th>
                    <th className="px-4 py-3">Wilayah Tugas</th>
                    <th className="px-4 py-3">Kelas Induksi</th>
                    <th className="px-4 py-3">Dosen Pengampu</th>
                    <th className="px-4 py-3">Link Grup</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Memuat data Kelas Induksi...</td></tr>
                  ) : pagedRows.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Tidak ada data Kelas Induksi sesuai filter.</td></tr>
                  ) : (
                    pagedRows.map((p, idx) => (
                      <tr key={p.noAkun} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-slate-500">{(safePage - 1) * pageSize + idx + 1}</td>
                        <td className="px-4 py-3 font-mono">
                          <p className="font-bold text-slate-900">{p.noAkun}</p>
                          <p className="text-[11px] text-slate-500">NIM: {p.nim || '-'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{p.nama}</p>
                          <p className="text-[11px] text-slate-500">{p.mapel || '-'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{p.provinsiTugas || '-'}</p>
                          <p className="text-[11px] text-slate-500">{p.kabupatenTugas || '-'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={p.kelasInduksi === 'BELUM DIPLOT' ? 'warning' : 'info'}>
                            {p.kelasInduksi}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{p.dosenInduksi}</p>
                          {p.waDosen && (
                            <p className="font-mono text-[11px] text-emerald-700 flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {p.waDosen}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {p.linkGrup ? (
                            <a
                              href={p.linkGrup}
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
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              totalItems={filteredRows.length}
              pageSize={pageSize}
              onPageChange={setPage}
              label="data Kelas Induksi"
            />
          </div>
        </div>
      )}

      <Modal
        open={editModal.open}
        onClose={() => setEditModal({ open: false, form: {} })}
        title={`Edit Grup Kelas Induksi: ${editModal.form.kelasInduksi || ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditModal({ open: false, form: {} })}>Batal</Button>
            <Button variant="primary" loading={savingGroup} onClick={handleSaveGroup}>Simpan Perubahan</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Dosen / Pengampu Induksi">
            <Input
              value={editModal.form.dosenInduksi || ''}
              onChange={(e) => setEditModal((p) => ({ ...p, form: { ...p.form, dosenInduksi: e.target.value } }))}
            />
          </FormField>
          <FormField label="Nomor WhatsApp Dosen">
            <Input
              value={editModal.form.waDosen || ''}
              placeholder="0812..."
              onChange={(e) => setEditModal((p) => ({ ...p, form: { ...p.form, waDosen: e.target.value } }))}
            />
          </FormField>
          <FormField label="Link Grup WhatsApp Kelas Induksi">
            <Input
              value={editModal.form.linkGrup || ''}
              placeholder="https://chat.whatsapp.com/..."
              onChange={(e) => setEditModal((p) => ({ ...p, form: { ...p.form, linkGrup: e.target.value } }))}
            />
          </FormField>
        </div>
      </Modal>

      <MasterAndPlottingModal
        open={plottingOpen}
        onClose={() => setPlottingOpen(false)}
        initialMode="induksi_io"
        peserta={peserta}
        staff={staff}
        induksiRows={rows}
        onSuccess={async () => {
          await forceRefresh();
          await loadData();
        }}
      />
    </PageTransition>
  );
}
