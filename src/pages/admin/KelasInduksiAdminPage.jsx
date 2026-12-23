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
  XCircle,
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
import KelasInduksiPage from '../modules/kelas-induksi/KelasInduksiPage';

export default function KelasInduksiAdminPage({ forcedTab }) {
  const { peserta, staff, forceRefresh } = useMonitoringData();
  const { showToast } = useToast();

  const [tab, setTab] = useState(forcedTab || 'monitoring');
  const [loading, setLoading] = useState(true);
  const [resume, setResume] = useState([]);
  const [rows, setRows] = useState([]);
  const [selectedKelas, setSelectedKelas] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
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

  const filteredResume = useMemo(() => {
    return selectedKelas === 'ALL'
      ? resume
      : resume.filter((r) => r.kelas === selectedKelas);
  }, [resume, selectedKelas]);

  const totals = useMemo(() => {
    return filteredResume.reduce(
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
  }, [filteredResume, statusFilter]);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = totals.total || 1;
  const sudahArc = (totals.sudah / safeTotal) * circumference;
  const prosesArc = (totals.proses / safeTotal) * circumference;
  const belumArc = (totals.belum / safeTotal) * circumference;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (selectedKelas !== 'ALL' && r.kelasInduksi !== selectedKelas) return false;
      if (q) {
        const hay = `${r.noAkun} ${r.nama} ${r.kelasInduksi} ${r.dosenInduksi} ${r.provinsiTugas} ${r.kabupatenTugas}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, selectedKelas, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRows, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [search, selectedKelas]);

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
              : 'Live Kelas Induksi Peserta'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {tab === 'monitoring'
              ? 'Pantauan progres keikutsertaan grup Kelas Induksi peserta aktif.'
              : tab === 'plotting'
              ? 'Atur plotting Kelas Induksi, Dosen Pengampu, & Link Grup WhatsApp khusus peserta Aktif.'
              : 'Pratinjau langsung halaman Kelas Induksi sebagaimana dilihat peserta.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl gap-1">
            {[
              { id: 'monitoring', label: 'Monitoring Kelas Induksi' },
              { id: 'plotting', label: 'Data & Plotting Kelas Induksi' },
              { id: 'live', label: 'Live Kelas Induksi' },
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
          {tab !== 'live' && (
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

      {loading && tab !== 'live' && rows.length === 0 && resume.length === 0 && (
        <LoadingBanner
          title="Mengambil data Kelas Induksi awal..."
          subtitle="Memuat plotting dosen pengampu, link grup, dan status masuk grup peserta aktif."
        />
      )}

      {tab === 'live' ? (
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
        <>
          <Card>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
              <Select value={selectedKelas} onChange={(e) => setSelectedKelas(e.target.value)}>
                <option value="ALL">Semua Kelas Induksi ({resume.length} Kelas)</option>
                {resume.map((r) => (
                  <option key={r.kelas} value={r.kelas}>{r.kelas} — {r.dosen}</option>
                ))}
              </Select>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">Semua Status Grup WA</option>
                <option value="sudah">Sudah Masuk Grup</option>
                <option value="proses">Proses Pengajuan</option>
                <option value="belum">Belum Masuk Grup</option>
              </Select>
              <div className="flex justify-end">
                <Button variant="outline" size="sm" icon={RefreshCw} onClick={loadData}>
                  Refresh Data
                </Button>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5" title="Grafik Proporsi Grup Induksi">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="relative w-36 h-36 shrink-0">
                  <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                    <circle cx="70" cy="70" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="18" />
                    <circle cx="70" cy="70" r={radius} fill="none" stroke="#10b981" strokeWidth="18" strokeDasharray={`${sudahArc} ${circumference}`} strokeDashoffset={0} />
                    <circle cx="70" cy="70" r={radius} fill="none" stroke="#f59e0b" strokeWidth="18" strokeDasharray={`${prosesArc} ${circumference}`} strokeDashoffset={-sudahArc} />
                    <circle cx="70" cy="70" r={radius} fill="none" stroke="#ef4444" strokeWidth="18" strokeDasharray={`${belumArc} ${circumference}`} strokeDashoffset={-(sudahArc + prosesArc)} />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold text-slate-900">{totals.total}</span>
                    <span className="text-[11px] font-bold text-slate-400">PESERTA</span>
                  </div>
                </div>
                <div className="space-y-2.5 flex-1 w-full text-xs">
                  <div className="flex items-center justify-between p-2 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="flex items-center gap-1.5 font-bold text-emerald-800"><CheckCircle2 className="w-4 h-4" /> Sudah Masuk</span>
                    <strong>{totals.sudah}</strong>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-xl bg-amber-50 border border-amber-200">
                    <span className="flex items-center gap-1.5 font-bold text-amber-800"><Clock className="w-4 h-4" /> Proses</span>
                    <strong>{totals.proses}</strong>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-xl bg-rose-50 border border-rose-200">
                    <span className="flex items-center gap-1.5 font-bold text-rose-800"><XCircle className="w-4 h-4" /> Belum Masuk</span>
                    <strong>{totals.belum}</strong>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="lg:col-span-7" title="Daftar Kelas Induksi">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                {filteredResume.map((r) => (
                  <div key={r.kelas} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge tone="info" icon={BookMarked}>{r.kelas}</Badge>
                        <p className="text-xs font-bold text-slate-900 mt-1">{r.dosen}</p>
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
                    <div className="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-slate-200">
                      <span className="text-slate-600 flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {r.total} Aktif</span>
                      <span className="text-emerald-700">{r.sudah} Masuk</span>
                      <span className="text-rose-600">{r.belum} Belum</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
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
