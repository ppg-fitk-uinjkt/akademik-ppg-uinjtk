import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Link2,
  RotateCcw,
  Save,
  Search,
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
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import PaginationBar from '../../components/ui/PaginationBar';
import PageTransition from '../../components/ui/PageTransition';
import { FormField, Input, Select } from '../../components/ui/Input';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../components/shared/DrivePreviewModal';
import MasterAndPlottingModal from '../../components/shared/MasterAndPlottingModal';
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
            {tab === 'pengaturan' ? 'Pengaturan Lapor Diri' : 'Monitoring Lapor Diri'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {tab === 'pengaturan'
              ? 'Atur tautan Unduh Template Pakta Integritas dan Lihat Contoh Pas Foto yang tampil pada form Lapor Diri peserta.'
              : 'Statistik & rekap Lapor Diri dihitung dari peserta Aktif. Peserta Non-Aktif datanya tetap tersimpan namun dikecualikan dari statistik Lapor Diri.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl gap-1">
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
              onClick={() => setTab('pengaturan')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                tab === 'pengaturan' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Pengaturan Lapor Diri
            </button>
          </div>
          {tab === 'monitoring' && (
            <>
              <Button
                variant="outline"
                size="sm"
                icon={FileSpreadsheet}
                onClick={() => setImportOpen(true)}
              >
                Template &amp; Import Lapor Diri (.xlsx)
              </Button>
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

      {tab === 'pengaturan' ? (
        <form onSubmit={handleSaveLaporLinks} className="space-y-4 max-w-3xl">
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
                      <p className="font-mono text-slate-500">{p.noAkun} · {p.kelas}</p>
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
