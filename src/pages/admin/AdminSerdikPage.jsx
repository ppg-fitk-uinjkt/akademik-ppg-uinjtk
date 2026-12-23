import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Edit2, ExternalLink, Eye, FileSpreadsheet, RefreshCw, Search } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useToast } from '../../context/ToastContext';
import { downloadSerdikExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import PaginationBar from '../../components/ui/PaginationBar';
import { FormField, Input } from '../../components/ui/Input';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../components/shared/DrivePreviewModal';
import MasterAndPlottingModal from '../../components/shared/MasterAndPlottingModal';
import AdminLiveParticipantFrame from '../../components/shared/AdminLiveParticipantFrame';
import ModuleStatusControlCard from '../../components/shared/ModuleStatusControlCard';
import SertifikatPendidikPage from '../modules/serdik/SertifikatPendidikPage';

export default function AdminSerdikPage({ forcedTab }) {
  const { peserta, staff, forceRefresh } = useMonitoringData();
  const { showToast } = useToast();

  const [tab, setTab] = useState(forcedTab || 'data');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const [editModal, setEditModal] = useState({ open: false, form: {} });
  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  useEffect(() => {
    if (forcedTab) setTab(forcedTab);
  }, [forcedTab]);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await callApi('serdik.listAdmin', {}, { silent });
      if (res?.ok && Array.isArray(res.data)) setRows(res.data);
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeRows;
    return activeRows.filter((r) =>
      `${r.noAkun} ${r.nim} ${r.nama} ${r.bidang} ${r.kelas}`.toLowerCase().includes(q)
    );
  }, [activeRows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [search]);

  const stats = useMemo(() => {
    const withNim = activeRows.filter((r) => String(r.nim || '').trim() && r.nim !== '-').length;
    const withLink = activeRows.filter((r) => String(r.linkSertifikat || '').trim()).length;
    return { total: activeRows.length, withNim, withLink };
  }, [activeRows]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await callApi('serdik.upsert', editModal.form);
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan data Sertifikat Pendidik.');
      showToast('success', 'Data NIM & Link Sertifikat Pendidik disimpan.');
      setEditModal({ open: false, form: {} });
      await Promise.all([loadData(), forceRefresh()]);
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tab === 'live'
              ? 'Live Sertifikat Pendidik Peserta'
              : tab === 'pengaturan'
              ? 'Pengaturan Sertifikat Pendidik'
              : 'Manajemen Sertifikat Pendidik'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {tab === 'pengaturan'
              ? 'Kontrol buka/tutup modul Sertifikat Pendidik pada laman peserta yang tersinkronisasi dengan Kelola Menu.'
              : 'Kelola NIM dan tautan Sertifikat Pendidik per Nomor Akun melalui input langsung atau Template Excel (.xlsx).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
            {[
              { id: 'data', label: 'Data & Import Serdik' },
              { id: 'live', label: 'Live Sertifikat Peserta' },
              { id: 'pengaturan', label: 'Pengaturan Serdik' },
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
          {tab === 'data' && (
            <>
              <Button variant="emerald" size="sm" icon={FileSpreadsheet} onClick={() => setImportOpen(true)}>
                Template / Import Excel (.xlsx)
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={FileSpreadsheet}
                onClick={async () => {
                  const total = await downloadSerdikExportXlsx(activeRows, peserta);
                  showToast('success', `Export Data Serdik (.xlsx) diunduh (${total} peserta aktif, kunci Nomor Akun).`);
                }}
              >
                Export Lengkap (.xlsx)
              </Button>
            </>
          )}
        </div>
      </div>

      {tab === 'pengaturan' ? (
        <div className="space-y-5 max-w-3xl">
          <ModuleStatusControlCard
            moduleKey="sertifikat-pendidik"
            title="Status Aktif & Tampilan Sertifikat Pendidik (Laman Peserta)"
          />
        </div>
      ) : tab === 'live' ? (
        <AdminLiveParticipantFrame title="Live Sertifikat Pendidik Peserta">
          <SertifikatPendidikPage onBack={() => setTab('data')} />
        </AdminLiveParticipantFrame>
      ) : (
        <>
          {loading && rows.length === 0 && (
            <LoadingBanner
              title="Mengambil data Sertifikat Pendidik awal..."
              subtitle="Memuat NIM & tautan Sertifikat Pendidik peserta aktif."
            />
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Total Peserta Aktif</p>
                <p className="text-2xl font-extrabold text-slate-900">{stats.total}</p>
              </div>
              <Award className="w-7 h-7 ppg-text-primary" />
            </Card>
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Sudah Memiliki NIM</p>
                <p className="text-2xl font-extrabold text-blue-700">{stats.withNim}</p>
              </div>
              <Badge tone="info">{stats.total ? Math.round((stats.withNim / stats.total) * 100) : 0}%</Badge>
            </Card>
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Link Serdik Terunggah</p>
                <p className="text-2xl font-extrabold text-emerald-700">{stats.withLink}</p>
              </div>
              <Badge tone="success">{stats.total ? Math.round((stats.withLink / stats.total) * 100) : 0}%</Badge>
            </Card>
          </div>

          <Card>
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari Nomor Akun, NIM, nama, bidang studi, atau kelas..."
                  className="pl-9"
                />
              </div>
              <Button variant="outline" size="sm" icon={RefreshCw} onClick={loadData}>
                Refresh
              </Button>
            </div>
          </Card>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Nomor Akun</th>
                    <th className="px-4 py-3">NIM</th>
                    <th className="px-4 py-3">Nama &amp; Bidang Studi</th>
                    <th className="px-4 py-3">Link Sertifikat</th>
                    <th className="px-4 py-3">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Memuat data...</td></tr>
                  ) : pagedRows.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Belum ada data peserta.</td></tr>
                  ) : (
                    pagedRows.map((r) => (
                      <tr key={r.noAkun} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-bold text-slate-800">{r.noAkun}</td>
                        <td className="px-4 py-3 font-mono">{r.nim || <span className="text-slate-400">-</span>}</td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{r.nama}</p>
                          <p className="text-slate-500">{r.bidang || '-'} {r.kelas ? `(${r.kelas})` : ''}</p>
                        </td>
                        <td className="px-4 py-3">
                          {r.linkSertifikat ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                icon={Eye}
                                onMouseEnter={() => prefetchPreviewUrl(r.linkSertifikat)}
                                onClick={() =>
                                  setPreview({
                                    open: true,
                                    url: r.linkSertifikat,
                                    title: `Sertifikat Pendidik — ${r.nama}`,
                                  })
                                }
                              >
                                Pratinjau
                              </Button>
                              <a
                                href={r.linkSertifikat}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 ppg-text-primary font-bold hover:underline"
                              >
                                Buka <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          ) : (
                            <Badge tone="warning">Belum Ada Link</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            size="sm"
                            variant="outline"
                            icon={Edit2}
                            onClick={() => setEditModal({ open: true, form: { ...r } })}
                          >
                            Edit
                          </Button>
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
        open={editModal.open}
        onClose={() => setEditModal({ open: false, form: {} })}
        title={`Edit Sertifikat Pendidik — ${editModal.form.nama || ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditModal({ open: false, form: {} })}>Batal</Button>
            <Button variant="primary" loading={saving} onClick={handleSave}>Simpan</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Nomor Akun">
            <Input disabled value={editModal.form.noAkun || ''} />
          </FormField>
          <FormField label="NIM PPG">
            <Input
              value={editModal.form.nim || ''}
              placeholder="Contoh: 2126010001"
              onChange={(e) => setEditModal((p) => ({ ...p, form: { ...p.form, nim: e.target.value } }))}
            />
          </FormField>
          <FormField label="Link Sertifikat (Google Drive / URL)">
            <Input
              value={editModal.form.linkSertifikat || ''}
              placeholder="https://drive.google.com/file/d/..."
              onChange={(e) => setEditModal((p) => ({ ...p, form: { ...p.form, linkSertifikat: e.target.value } }))}
            />
          </FormField>
        </div>
      </Modal>

      <MasterAndPlottingModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        initialMode="serdik_io"
        peserta={peserta}
        staff={staff}
        serdikRows={rows}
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
