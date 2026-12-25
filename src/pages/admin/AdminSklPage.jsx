import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderTree,
  QrCode,
  RefreshCw,
  Save,
  ScanSearch,
  Search,
  UploadCloud,
  Users,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import {
  downloadSklMetaTemplateXlsx,
  downloadSklMonitoringExportXlsx,
  parseSklMetaImportFile,
} from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import PaginationBar from '../../components/ui/PaginationBar';
import FileDropzone from '../../components/ui/FileDropzone';
import { FormField, Input, Select } from '../../components/ui/Input';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../components/shared/DrivePreviewModal';
import AdminLiveParticipantFrame from '../../components/shared/AdminLiveParticipantFrame';
import ModuleStatusControlCard from '../../components/shared/ModuleStatusControlCard';
import GenerateSklPage from '../modules/skl/GenerateSklPage';

export default function AdminSklPage({ forcedTab }) {
  const { showToast } = useToast();
  const [tab, setTab] = useState(forcedTab || 'monitoring');
  const [rows, setRows] = useState([]);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [driveLogs, setDriveLogs] = useState([]);
  const [showDriveLogs, setShowDriveLogs] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [kelasFilter, setKelasFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  // Modals
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });
  const [metaModal, setMetaModal] = useState({ open: false, form: {} });
  const [savingMeta, setSavingMeta] = useState(false);
  const [importingMeta, setImportingMeta] = useState(false);
  const metaFileInputRef = React.useRef(null);

  // Template / Config editor state
  const [cfgForm, setCfgForm] = useState({
    templateUrl: '',
    templateDocId: '',
    templateName: '',
    placeholders: [],
    fieldMapping: {},
    staticValues: {},
    saveWordCopy: true,
    qrBaseUrl: '',
    nomorSuratPrefix: '',
    tanggalTerbit: '',
    fileNameFormat: 'SKL_{noAkun}_{nama}',
  });
  const [templateFile, setTemplateFile] = useState(null);
  const [uploadingTemplate, setUploadingTemplate] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [savingCfg, setSavingCfg] = useState(false);

  useEffect(() => {
    if (forcedTab) setTab(forcedTab);
  }, [forcedTab]);

  const applyConfigToForm = (cfg) => {
    if (!cfg) return;
    setConfig(cfg);
    setCfgForm({
      templateUrl: cfg.templateUrl || '',
      templateDocId: cfg.templateDocId || '',
      templateName: cfg.templateName || '',
      placeholders: Array.isArray(cfg.placeholders) ? cfg.placeholders : [],
      fieldMapping: cfg.fieldMapping || {},
      staticValues: cfg.staticValues || {},
      saveWordCopy: cfg.saveWordCopy !== false,
      qrBaseUrl: cfg.qrBaseUrl || '',
      nomorSuratPrefix: cfg.nomorSuratPrefix || '',
      tanggalTerbit: cfg.tanggalTerbit || '',
      fileNameFormat: cfg.fileNameFormat || 'SKL_{noAkun}_{nama}',
    });
  };

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await callApi('skl.listAdmin', {}, { silent });
      if (res?.ok && res.data) {
        setRows(Array.isArray(res.data.rows) ? res.data.rows : []);
        applyConfigToForm(res.data.config);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDriveLogs = useCallback(async () => {
    const res = await callApi('skl.getDriveLogs', {});
    if (res?.ok && Array.isArray(res.data)) {
      setDriveLogs(res.data);
    }
  }, []);

  useEffect(() => {
    loadData(rows.length > 0);
  }, [loadData]);

  useEffect(() => {
    if (showDriveLogs) loadDriveLogs();
  }, [showDriveLogs, loadDriveLogs]);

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
    const generated = scopedRows.filter((r) => r.sudahGenerate).length;
    const downloaded = scopedRows.filter((r) => r.sudahDownload).length;
    const totalDownloads = scopedRows.reduce((acc, r) => acc + Number(r.downloadCount || 0), 0);
    const belum = total - downloaded;
    return { total, generated, downloaded, totalDownloads, belum };
  }, [scopedRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedRows.filter((r) => {
      if (statusFilter === 'SUDAH_UNDUH' && !r.sudahDownload) return false;
      if (statusFilter === 'GEN_BELUM_UNDUH' && (!r.sudahGenerate || r.sudahDownload)) return false;
      if (statusFilter === 'BELUM_GEN' && r.sudahGenerate) return false;
      if (q) {
        const hay = `${r.noAkun} ${r.nim} ${r.nama} ${r.bidangStudi} ${r.kelas} ${r.kodeValidasi} ${r.pisn}`.toLowerCase();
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

  const groupedFields = useMemo(() => {
    const list = config?.availableFields || [];
    const groups = {};
    list.forEach((f) => {
      const g = f.group || 'Lainnya';
      if (!groups[g]) groups[g] = [];
      groups[g].push(f);
    });
    return groups;
  }, [config?.availableFields]);

  const handleUploadTemplate = async () => {
    if (!templateFile) return;
    setUploadingTemplate(true);
    try {
      const res = await callApi('skl.uploadTemplate', {
        fileName: templateFile.fileName,
        mimeType: templateFile.mimeType,
        data: templateFile.data,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal mengunggah template SKL.');
      const d = res.data || {};
      setCfgForm((prev) => ({
        ...prev,
        templateUrl: d.templateUrl || prev.templateUrl,
        templateDocId: d.templateDocId || prev.templateDocId,
        templateName: d.templateName || prev.templateName,
        placeholders: Array.isArray(d.placeholders) && d.placeholders.length ? d.placeholders : prev.placeholders,
        fieldMapping: d.suggestedMapping ? { ...prev.fieldMapping, ...d.suggestedMapping } : prev.fieldMapping,
      }));
      setTemplateFile(null);
      showToast('success', d.message || 'Template SKL berhasil diunggah.');
      if (showDriveLogs) loadDriveLogs();
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengunggah template.');
    } finally {
      setUploadingTemplate(false);
    }
  };

  const handleScanTemplate = async () => {
    const target = (cfgForm.templateUrl || cfgForm.templateDocId || '').trim();
    if (!target) {
      showToast('error', 'Masukkan URL atau ID Google Docs Template SKL terlebih dahulu.');
      return;
    }
    setScanning(true);
    try {
      const res = await callApi('skl.scanTemplate', {
        templateUrl: target,
        templateDocId: cfgForm.templateDocId,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal memindai template.');
      const d = res.data || {};
      setCfgForm((prev) => ({
        ...prev,
        templateUrl: d.templateUrl || prev.templateUrl,
        templateDocId: d.templateDocId || prev.templateDocId,
        templateName: d.templateName || prev.templateName,
        placeholders: Array.isArray(d.placeholders) ? d.placeholders : [],
        fieldMapping: d.fieldMapping || {},
      }));
      showToast('success', `Ditemukan ${(d.placeholders || []).length} placeholder {{...}} dari template.`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal memindai placeholder {{...}}.');
    } finally {
      setScanning(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e?.preventDefault();
    setSavingCfg(true);
    try {
      const res = await callApi('skl.saveConfig', cfgForm);
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan Pengaturan SKL.');
      applyConfigToForm(res.data);
      showToast('success', 'Pengaturan Template & Mapping Mail Merge SKL berhasil disimpan!');
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan konfigurasi.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleSaveMeta = async () => {
    setSavingMeta(true);
    try {
      const res = await callApi('skl.saveMeta', metaModal.form);
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan data nomor SKL.');
      showToast('success', 'Data PISN / Nomor Register / Nomor Seri / Jenis PPG berhasil disimpan.');
      setMetaModal({ open: false, form: {} });
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleImportMetaFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportingMeta(true);
    try {
      const parsed = await parseSklMetaImportFile(file);
      if (!parsed.length) {
        showToast('warning', 'Tidak ada baris valid yang terbaca dari file Excel.');
        return;
      }
      const chunkSize = 250;
      let totalIns = 0;
      let totalUpd = 0;
      let totalSkip = 0;
      for (let i = 0; i < parsed.length; i += chunkSize) {
        const chunk = parsed.slice(i, i + chunkSize);
        const res = await callApi('skl.importMetaBatch', { rows: chunk });
        if (!res?.ok) throw new Error(res?.message || 'Gagal mengimpor metadata SKL.');
        totalIns += Number(res.data?.inserted || 0);
        totalUpd += Number(res.data?.updated || 0);
        totalSkip += Number(res.data?.skipped || 0);
      }
      showToast('success', `Import Excel SKL selesai: ${totalIns} baru, ${totalUpd} diperbarui, ${totalSkip} dilewati.`);
      await loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal membaca file Excel.');
    } finally {
      setImportingMeta(false);
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tab === 'live'
              ? 'Live Form Generate SKL Peserta'
              : tab === 'pengaturan'
              ? 'Pengaturan Generate SKL & Mail Merge'
              : 'Monitoring Generate & Unduh SKL'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {tab === 'pengaturan'
              ? 'Atur buka/tutup menu sidebar, unggah/tautkan Template SKL, dan petakan otomatis tanda {{...}} ke database Google Sheet.'
              : 'Pantau seluruh mahasiswa atau per kelas terkait siapa saja yang sudah men-generate dan mengunduh SKL.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
            {[
              { id: 'monitoring', label: 'Monitoring SKL' },
              { id: 'live', label: 'Live Form SKL' },
              { id: 'pengaturan', label: 'Pengaturan SKL' },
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
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={metaFileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleImportMetaFile}
              />
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const total = await downloadSklMetaTemplateXlsx(scopedRows);
                  showToast('success', `Template SKL (Nomor Akun, NIM, PISN) diunduh (${total} baris).`);
                }}
              >
                Template SKL (Akun, NIM, PISN)
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={UploadCloud}
                loading={importingMeta}
                onClick={() => metaFileInputRef.current?.click()}
              >
                Import Akun, NIM &amp; PISN (.xlsx)
              </Button>
              <Button
                variant="emerald"
                size="sm"
                icon={FileSpreadsheet}
                onClick={async () => {
                  const count = await downloadSklMonitoringExportXlsx(filtered);
                  showToast('success', `Export Monitoring SKL (.xlsx) diunduh (${count} baris).`);
                }}
              >
                Export Excel (.xlsx)
              </Button>
            </div>
          )}
        </div>
      </div>

      {tab === 'live' ? (
        <AdminLiveParticipantFrame title="Live Form Generate SKL Peserta">
          <GenerateSklPage onBack={() => setTab('monitoring')} />
        </AdminLiveParticipantFrame>
      ) : tab === 'pengaturan' ? (
        <div className="space-y-5">
          <ModuleStatusControlCard
            moduleKey="generate-skl"
            title="Status Aktif & Tampilan Sidebar Generate SKL (Laman Peserta)"
          />

          <Card
            title="Struktur Folder Google Drive Terorganisir"
            subtitle="Setiap file unggahan & hasil Word/PDF sistem otomatis tertata rapi dan dicatat ke sheet Log_File_Drive"
            icon={FolderTree}
            accent="blue"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">/01_Lapor_Diri/Berkas_Peserta/{'{Label}'}</div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">/02_Verifikasi_Identitas_Serdik/Scan_Ijazah_Perbaikan/{'{Kelas}'}</div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">/03_Generate_SKL/Template_SKL</div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">/03_Generate_SKL/PDF_Hasil_SKL/{'{Kelas}'}</div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">/03_Generate_SKL/Word_Hasil_SKL/{'{Kelas}'}</div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">/04_Distribusi_Serdik/Bukti_Penerimaan_Paket</div>
            </div>
          </Card>

          <form onSubmit={handleSaveConfig} className="space-y-5">
            <Card
              title="1. Sumber Template SKL (Google Docs / Upload Word)"
              subtitle="Gunakan tanda {{NAMA_KOLOM}} pada dokumen template agar otomatis terdeteksi untuk Mail Merge & Barcode"
              icon={FileText}
              accent="emerald"
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                  <div className="lg:col-span-9">
                    <FormField
                      label="Link / ID Google Docs Template SKL"
                      hint="Contoh: https://docs.google.com/document/d/1xxxx/edit"
                    >
                      <Input
                        value={cfgForm.templateUrl}
                        onChange={(e) => setCfgForm((p) => ({ ...p, templateUrl: e.target.value }))}
                        placeholder="Tempel tautan Google Docs Template SKL di sini..."
                      />
                    </FormField>
                  </div>
                  <div className="lg:col-span-3">
                    <Button
                      type="button"
                      variant="primary"
                      icon={ScanSearch}
                      loading={scanning}
                      onClick={handleScanTemplate}
                      className="w-full"
                    >
                      Scan Tanda {'{{...}}'}
                    </Button>
                  </div>
                </div>

                {cfgForm.templateName && (
                  <p className="text-xs font-semibold text-emerald-700">
                    Template aktif terdeteksi: <strong>{cfgForm.templateName}</strong>
                  </p>
                )}

                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <UploadCloud className="w-4 h-4 ppg-text-primary" /> Atau Upload File Word Template (.docx) ke Folder Drive
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                    <div className="flex-1">
                      <FileDropzone
                        label="File Template Word (.docx)"
                        accept=".doc,.docx"
                        allowedExtensions={['doc', 'docx']}
                        maxSizeMB={5}
                        selectedFile={templateFile}
                        onFileSelect={setTemplateFile}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      icon={UploadCloud}
                      disabled={!templateFile}
                      loading={uploadingTemplate}
                      onClick={handleUploadTemplate}
                    >
                      Upload Template
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            <Card
              title="2. Pemetaan Placeholder {{...}} ke Database Google Sheet"
              subtitle="Pilih sumber data dari Google Sheet untuk setiap tanda {{...}} yang terdeteksi dari Template SKL"
              icon={QrCode}
              accent="blue"
            >
              {cfgForm.placeholders.length === 0 ? (
                <StatusBanner tone="info" title="Belum Ada Placeholder Terdeteksi">
                  Masukkan link Google Docs Template SKL di atas lalu klik <strong>Scan Tanda {'{{...}}'}</strong> agar seluruh penanda Mail Merge muncul otomatis di sini.
                </StatusBanner>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                      <tr>
                        <th className="px-4 py-3">Placeholder di Template</th>
                        <th className="px-4 py-3">Diisi dari Data Google Sheet</th>
                        <th className="px-4 py-3">Nilai Manual (jika Teks Tetap)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cfgForm.placeholders.map((tok) => {
                        const selectedKey = cfgForm.fieldMapping[tok] || '';
                        return (
                          <tr key={tok} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono font-bold text-blue-800 whitespace-nowrap">
                              {tok}
                            </td>
                            <td className="px-4 py-3 min-w-[260px]">
                              <Select
                                value={selectedKey}
                                onChange={(e) =>
                                  setCfgForm((p) => ({
                                    ...p,
                                    fieldMapping: { ...p.fieldMapping, [tok]: e.target.value },
                                  }))
                                }
                              >
                                <option value="">— Biarkan Kosong / Tidak Diisi —</option>
                                {Object.keys(groupedFields).map((groupName) => (
                                  <optgroup key={groupName} label={groupName}>
                                    {groupedFields[groupName].map((f) => (
                                      <option key={f.key} value={f.key}>
                                        {f.label}
                                      </option>
                                    ))}
                                  </optgroup>
                                ))}
                              </Select>
                            </td>
                            <td className="px-4 py-3 min-w-[200px]">
                              {selectedKey === 'staticText' ? (
                                <Input
                                  value={cfgForm.staticValues[tok] || ''}
                                  placeholder="Ketik teks tetap..."
                                  onChange={(e) =>
                                    setCfgForm((p) => ({
                                      ...p,
                                      staticValues: { ...p.staticValues, [tok]: e.target.value },
                                    }))
                                  }
                                />
                              ) : (
                                <span className="text-slate-400 italic">Otomatis dari database</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card title="3. Pengaturan Output PDF / Word & Barcode Validasi" accent="slate">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Format Penamaan File" hint="Token: {noAkun}, {nim}, {nama}, {kelas}">
                  <Input
                    value={cfgForm.fileNameFormat}
                    onChange={(e) => setCfgForm((p) => ({ ...p, fileNameFormat: e.target.value }))}
                  />
                </FormField>
                <FormField label="Tanggal Terbit SKL (Opsional)" hint="Kosongkan agar memakai tanggal saat peserta generate">
                  <Input
                    type="date"
                    value={cfgForm.tanggalTerbit}
                    onChange={(e) => setCfgForm((p) => ({ ...p, tanggalTerbit: e.target.value }))}
                  />
                </FormField>
                <FormField label="Prefix Nomor Surat SKL (Opsional)" hint="Contoh: B-PPG/FITK/SKL/2026">
                  <Input
                    value={cfgForm.nomorSuratPrefix}
                    onChange={(e) => setCfgForm((p) => ({ ...p, nomorSuratPrefix: e.target.value }))}
                  />
                </FormField>
                <FormField label="Base URL Validasi QR Code (Opsional)" hint="Jika kosong, QR berisi teks validasi resmi kode SHA-256">
                  <Input
                    value={cfgForm.qrBaseUrl}
                    onChange={(e) => setCfgForm((p) => ({ ...p, qrBaseUrl: e.target.value }))}
                    placeholder="https://ppg.uinjkt.ac.id/cek-skl"
                  />
                </FormField>
              </div>
              <label className="mt-4 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfgForm.saveWordCopy}
                  onChange={(e) => setCfgForm((p) => ({ ...p, saveWordCopy: e.target.checked }))}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                />
                Simpan juga salinan file Word (.docx) hasil Mail Merge ke folder /03_Generate_SKL/Word_Hasil_SKL/{'{Kelas}'}
              </label>

              <div className="mt-5 flex justify-end">
                <Button type="submit" variant="primary" icon={Save} loading={savingCfg}>
                  Simpan Pengaturan SKL &amp; Mapping
                </Button>
              </div>
            </Card>
          </form>
        </div>
      ) : (
        <>
          {loading && rows.length === 0 && (
            <LoadingBanner
              title="Mengambil data Monitoring Generate SKL..."
              subtitle="Memeriksa status generate, jumlah unduhan, dan sumber data seluruh peserta."
            />
          )}

          <StatusBanner tone="info" title="Data Terpisah di Rumah Masing-Masing (Tidak Saling Menimpa)">
            Import <strong>Nomor Akun, NIM, dan PISN</strong> tersimpan khusus di sheet <strong>Data_SKL</strong> dan otomatis menarik identitas dengan prioritas: <strong>Verifikasi Identitas Serdik → Lapor Diri → Master Peserta</strong>. Sheet <strong>Data_Lapor_Diri</strong> dan <strong>Data_Peserta</strong> tetap asli dan tidak pernah ditimpa.
          </StatusBanner>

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
                <p className="text-xs text-slate-500 font-semibold">Sudah Generate</p>
                <p className="text-2xl font-extrabold text-blue-700">{stats.generated}</p>
              </div>
              <FileText className="w-6 h-6 text-blue-500" />
            </Card>
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Sudah Unduh SKL</p>
                <p className="text-2xl font-extrabold text-emerald-700">{stats.downloaded}</p>
              </div>
              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            </Card>
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Total Unduhan</p>
                <p className="text-2xl font-extrabold text-indigo-700">{stats.totalDownloads}</p>
              </div>
              <Download className="w-6 h-6 text-indigo-500" />
            </Card>
            <Card bodyClassName="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Belum Unduh</p>
                <p className="text-2xl font-extrabold text-amber-700">{stats.belum}</p>
              </div>
              <Clock className="w-6 h-6 text-amber-500" />
            </Card>
          </div>

          <Card>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="relative sm:col-span-4">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari Nomor Akun, NIM, Nama, PISN..."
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
              <div className="sm:col-span-3">
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">Semua Status SKL</option>
                  <option value="SUDAH_UNDUH">Sudah Mengunduh SKL</option>
                  <option value="GEN_BELUM_UNDUH">Sudah Generate (Belum Unduh)</option>
                  <option value="BELUM_GEN">Belum Generate</option>
                </Select>
              </div>
              <div className="sm:col-span-2 flex gap-1.5">
                <Button variant="outline" size="sm" icon={RefreshCw} onClick={() => loadData(false)} className="flex-1">
                  Refresh
                </Button>
                <Button
                  variant={showDriveLogs ? 'primary' : 'outline'}
                  size="sm"
                  icon={FolderTree}
                  onClick={() => setShowDriveLogs((p) => !p)}
                  title="Lihat Log File Google Drive"
                />
              </div>
            </div>
          </Card>

          {showDriveLogs && (
            <Card
              title="Catatan File Sistem di Google Drive (Log_File_Drive)"
              subtitle="Seluruh file upload, Word, dan PDF yang tersimpan rapi di folder masing-masing"
              icon={FolderTree}
              accent="blue"
            >
              <div className="overflow-x-auto max-h-72 border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase sticky top-0">
                    <tr>
                      <th className="px-3 py-2">Kategori</th>
                      <th className="px-3 py-2">Folder Path</th>
                      <th className="px-3 py-2">Nama File</th>
                      <th className="px-3 py-2">Tipe</th>
                      <th className="px-3 py-2">Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {driveLogs.length === 0 ? (
                      <tr><td colSpan={5} className="px-3 py-5 text-center text-slate-400">Belum ada log file Drive tercatat.</td></tr>
                    ) : (
                      driveLogs.map((log, i) => (
                        <tr key={`${log.fileId}-${i}`} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-semibold text-slate-800">{log.kategori}</td>
                          <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{log.folderPath}</td>
                          <td className="px-3 py-2 text-slate-700">{log.namaFile}</td>
                          <td className="px-3 py-2"><Badge tone="neutral">{log.tipeFile}</Badge></td>
                          <td className="px-3 py-2">
                            {log.urlFile && (
                              <a href={log.urlFile} target="_blank" rel="noreferrer" className="ppg-text-primary font-bold hover:underline inline-flex items-center gap-1">
                                Buka <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Peserta</th>
                    <th className="px-4 py-3">PISN / Register</th>
                    <th className="px-4 py-3">Sumber Data</th>
                    <th className="px-4 py-3">Status Unduh</th>
                    <th className="px-4 py-3">File / Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Memuat data...</td></tr>
                  ) : pagedRows.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Tidak ada data mahasiswa.</td></tr>
                  ) : (
                    pagedRows.map((r) => (
                      <tr key={r.noAkun} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{r.nama}</p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {r.noAkun} {r.nim ? `• NIM ${r.nim}` : ''} • {r.kelas}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px]">
                          <p className="text-slate-800">{r.pisn || '-'}</p>
                          <p className="text-slate-500">{r.noRegister || '-'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={
                              (r.sumberData || r.resolvedSumberData) === 'Verifikasi Identitas'
                                ? 'success'
                                : (r.sumberData || r.resolvedSumberData) === 'Lapor Diri'
                                ? 'info'
                                : 'neutral'
                            }
                          >
                            {r.sumberData || r.resolvedSumberData || 'Master Peserta'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          {r.sudahDownload ? (
                            <div>
                              <Badge tone="success">Sudah Unduh ({r.downloadCount}x)</Badge>
                              {r.lastDownloadedAt && (
                                <p className="text-[10px] text-slate-500 mt-0.5">
                                  {new Date(r.lastDownloadedAt).toLocaleString('id-ID')}
                                </p>
                              )}
                            </div>
                          ) : r.sudahGenerate ? (
                            <Badge tone="info">Generate (Belum Unduh)</Badge>
                          ) : (
                            <Badge tone="warning">Belum Generate</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {r.linkPdf && (
                              <Button
                                size="sm"
                                variant="outline"
                                icon={Eye}
                                onMouseEnter={() => prefetchPreviewUrl(r.linkPdf)}
                                onClick={() =>
                                  setPreview({
                                    open: true,
                                    url: r.linkPdf,
                                    title: `SKL — ${r.nama}`,
                                  })
                                }
                              >
                                PDF
                              </Button>
                            )}
                            {r.linkWord && (
                              <a
                                href={r.linkWord}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-bold text-[11px]"
                              >
                                Word <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              icon={Edit2}
                              onClick={() =>
                                setMetaModal({
                                  open: true,
                                  form: {
                                    noAkun: r.noAkun,
                                    nim: r.nim || '',
                                    nama: r.nama,
                                    pisn: r.pisn || '',
                                    noRegister: r.noRegister || '',
                                    noSeri: r.noSeri || '',
                                    jenisPpg: r.jenisPpg || 'Dalam Jabatan',
                                  },
                                })
                              }
                            >
                              Meta
                            </Button>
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
              label="mahasiswa"
            />
          </div>
        </>
      )}

      <Modal
        open={metaModal.open}
        onClose={() => setMetaModal({ open: false, form: {} })}
        title={`Edit Data Nomor SKL — ${metaModal.form.nama || ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setMetaModal({ open: false, form: {} })}>Batal</Button>
            <Button variant="primary" loading={savingMeta} onClick={handleSaveMeta}>Simpan</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Nomor Akun">
            <Input disabled value={metaModal.form.noAkun || ''} />
          </FormField>
          <FormField label="NIM">
            <Input
              value={metaModal.form.nim || ''}
              placeholder="Contoh: 4250017723"
              onChange={(e) => setMetaModal((p) => ({ ...p, form: { ...p.form, nim: e.target.value } }))}
            />
          </FormField>
          <FormField label="PISN">
            <Input
              value={metaModal.form.pisn || ''}
              onChange={(e) => setMetaModal((p) => ({ ...p, form: { ...p.form, pisn: e.target.value } }))}
            />
          </FormField>
          <FormField label="Nomor Register">
            <Input
              value={metaModal.form.noRegister || ''}
              onChange={(e) => setMetaModal((p) => ({ ...p, form: { ...p.form, noRegister: e.target.value } }))}
            />
          </FormField>
          <FormField label="Nomor Seri Sertifikat">
            <Input
              value={metaModal.form.noSeri || ''}
              onChange={(e) => setMetaModal((p) => ({ ...p, form: { ...p.form, noSeri: e.target.value } }))}
            />
          </FormField>
          <FormField label="Jenis PPG">
            <Input
              value={metaModal.form.jenisPpg || 'Dalam Jabatan'}
              placeholder="Dalam Jabatan"
              onChange={(e) => setMetaModal((p) => ({ ...p, form: { ...p.form, jenisPpg: e.target.value } }))}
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
