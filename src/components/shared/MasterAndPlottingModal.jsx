import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Eye, Upload } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { invalidateMonitoringCache } from '../../services/monitoringStore';
import { useToast } from '../../context/ToastContext';
import {
  downloadActivePlottingTemplateCsv,
  downloadIntegratedRekapCsv,
  downloadLaporDiriExportCsv,
  downloadLaporDiriTemplateXlsx,
  downloadLinieritasPlottingTemplateXlsx,
  downloadMasterTemplateCsv,
  downloadPraUkinTemplateCsv,
  downloadRplTemplateCsv,
  downloadStatusPesertaTemplateXlsx,
  extractRowLinks,
  mapRowsToLaporDiriImport,
  mapRowsToLinieritasPlotting,
  mapRowsToMasterPeserta,
  mapRowsToPlottingWalas,
  mapRowsToPraUkinImport,
  mapRowsToRplImport,
  mapRowsToStatusPesertaImport,
  parseDelimitedText,
  parseExcelFile,
} from '../../utils/excelTemplateUtils';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import StatusBanner from '../ui/StatusBanner';
import { Textarea } from '../ui/Input';
import DrivePreviewModal, { prefetchPreviewUrl } from './DrivePreviewModal';

const MODES = [
  { id: 'master', label: '1. DB Peserta' },
  { id: 'lapor_diri_io', label: '2. Lapor Diri' },
  { id: 'plotting', label: '3. Kelas' },
  { id: 'linieritas_io', label: '4. Linieritas' },
  { id: 'rpl_io', label: '5. RPL' },
  { id: 'ukin_io', label: '6. Pra UKIN' },
  { id: 'status_io', label: '7. Status SSO' },
  { id: 'rekap', label: '8. Ekspor' },
];

const readLocalEvidenceFile = (file) =>
  new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!['png', 'jpg', 'jpeg', 'pdf'].includes(ext)) {
      reject(new Error('Format file bukti harus PNG, JPG, JPEG, atau PDF.'));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      reject(new Error('Ukuran file bukti maksimal 2 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result || '').split(',')[1] || '';
      resolve({
        fileName: file.name,
        mimeType: file.type,
        size: file.size,
        data: base64,
      });
    };
    reader.onerror = () => reject(new Error('Gagal membaca file bukti.'));
    reader.readAsDataURL(file);
  });

export default function MasterAndPlottingModal({
  open,
  onClose,
  initialMode = 'master',
  peserta = [],
  staff = [],
  verifikasiRecords = [],
  onSuccess,
}) {
  const { showToast } = useToast();
  const [mode, setMode] = useState(initialMode);
  const [parsedRows, setParsedRows] = useState([]);
  const [rawText, setRawText] = useState('');
  const [saving, setSaving] = useState(false);
  const [importProgress, setImportProgress] = useState(null);
  const [linkPreview, setLinkPreview] = useState({ open: false, url: '', title: '' });
  const [rowStatusFiles, setRowStatusFiles] = useState({});
  const [sharedStatusFile, setSharedStatusFile] = useState(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setParsedRows([]);
      setRawText('');
      setImportProgress(null);
      setRowStatusFiles({});
      setSharedStatusFile(null);
    }
  }, [open, initialMode]);

  const activeCount = useMemo(
    () => peserta.filter((p) => p.statusAktif === 'Aktif' && String(p.nonAktifPermanen || '').toLowerCase() !== 'ya').length,
    [peserta]
  );
  const nonAktifCount = peserta.length - activeCount;

  const sourceRows = useMemo(() => {
    if (parsedRows.length > 0) return parsedRows;
    if (!rawText.trim() || mode === 'rekap') return [];
    return parseDelimitedText(rawText).rows;
  }, [parsedRows, rawText, mode]);

  const normAkunKey = (v) => {
    const cleaned = String(v || '').trim().replace(/^'/, '').replace(/\s+/g, '');
    return /^\d+$/.test(cleaned) ? cleaned.replace(/^0+(?=\d)/, '') : cleaned.toUpperCase();
  };

  const existingAkunSet = useMemo(() => {
    const s = new Set();
    (peserta || []).forEach((p) => {
      const k = normAkunKey(p.noAkun);
      if (k) s.add(k);
    });
    return s;
  }, [peserta]);

  const parsedPreview = useMemo(() => {
    if (!sourceRows.length || mode === 'rekap') return [];
    const enrich = (mapped) =>
      mapped.map((item, idx) => ({
        ...item,
        __links: item.__links?.length ? item.__links : extractRowLinks(sourceRows[idx] || item),
      }));
    if (mode === 'master') {
      const seenInFile = new Set();
      return enrich(mapRowsToMasterPeserta(sourceRows)).map((row) => {
        const k = normAkunKey(row.noAkun);
        let __dupStatus = 'BARU';
        if (existingAkunSet.has(k)) {
          __dupStatus = 'SUDAH_ADA';
        } else if (seenInFile.has(k)) {
          __dupStatus = 'GANDA_FILE';
        } else if (k) {
          seenInFile.add(k);
        }
        return { ...row, __dupStatus };
      });
    }
    if (mode === 'lapor_diri_io') return enrich(mapRowsToLaporDiriImport(sourceRows));
    if (mode === 'linieritas_io') return enrich(mapRowsToLinieritasPlotting(sourceRows, staff));
    if (mode === 'rpl_io') return enrich(mapRowsToRplImport(sourceRows, staff));
    if (mode === 'ukin_io') return enrich(mapRowsToPraUkinImport(sourceRows, staff));
    if (mode === 'status_io') return enrich(mapRowsToStatusPesertaImport(sourceRows, peserta));
    return enrich(mapRowsToPlottingWalas(sourceRows));
  }, [sourceRows, mode, staff, peserta, existingAkunSet]);

  const masterNewRowsCount = useMemo(
    () => (mode === 'master' ? parsedPreview.filter((r) => r.__dupStatus === 'BARU').length : parsedPreview.length),
    [mode, parsedPreview]
  );
  const masterSkippedCount = useMemo(
    () => (mode === 'master' ? parsedPreview.length - masterNewRowsCount : 0),
    [mode, parsedPreview, masterNewRowsCount]
  );

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        const { rows } = await parseExcelFile(file);
        setParsedRows(rows);
        setRawText('');
        showToast('info', `File Excel "${file.name}" terbaca (${rows.length} baris). Periksa pratinjau sebelum simpan.`);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          setParsedRows([]);
          setRawText(String(reader.result || ''));
          showToast('info', `File "${file.name}" terbaca. Periksa pratinjau sebelum menyimpan.`);
        };
        reader.readAsText(file);
      }
    } catch (err) {
      showToast('error', err?.message || 'Gagal membaca file Excel.');
    }
  };

  const handleImport = async () => {
    if (!parsedPreview.length) {
      showToast('error', 'Belum ada baris data valid yang terbaca. Pastikan header kolom sesuai template Excel.');
      return;
    }
    setSaving(true);
    try {
      let cleanRows = parsedPreview
        .filter((r) => (mode === 'master' ? r.__dupStatus === 'BARU' : true))
        .map(({ __links, __dupStatus, ...rest }) => rest);

      if (mode === 'master' && !cleanRows.length) {
        showToast(
          'info',
          `Seluruh ${parsedPreview.length.toLocaleString('id-ID')} Nomor Akun sudah terdaftar di database atau ganda di file. Tidak ada data baru untuk diimpor.`
        );
        setSaving(false);
        return;
      }

      if (mode === 'status_io') {
        const missingNote = cleanRows.find((r) => !String(r.catatan || '').trim());
        if (missingNote) {
          throw new Error(`Baris ${missingNote.noAkun} belum memiliki Alasan / Keterangan Non-Aktif.`);
        }
        const missingEvidence = cleanRows.find((r) => {
          const hasLink = /^https?:\/\//i.test(String(r.linkBuktiStatus || '').trim()) || String(r.linkBuktiStatus || '').startsWith('data:');
          const hasRowUpload = Boolean(rowStatusFiles[r.noAkun]?.data);
          return !hasLink && !hasRowUpload && !sharedStatusFile?.data;
        });
        if (missingEvidence) {
          throw new Error(
            `Baris ${missingEvidence.noAkun} belum memiliki Link Bukti maupun File Bukti Upload.`
          );
        }

        let sharedUrl = '';
        const needsShared = cleanRows.some((r) => {
          const hasLink = /^https?:\/\//i.test(String(r.linkBuktiStatus || '').trim()) || String(r.linkBuktiStatus || '').startsWith('data:');
          return !hasLink && !rowStatusFiles[r.noAkun]?.data;
        });
        if (needsShared && sharedStatusFile?.data) {
          setImportProgress({
            currentChunk: 0,
            totalChunks: 1,
            processed: 0,
            totalRows: cleanRows.length,
            label: 'Mengunggah file bukti kolektif ke Google Drive...',
          });
          const upShared = await callApi('admin.uploadStatusBuktiFile', {
            noAkun: 'KOLEKTIF',
            buktiFile: sharedStatusFile,
          });
          if (!upShared?.ok || !upShared.data?.url) {
            throw new Error(upShared?.message || 'Gagal mengunggah file bukti kolektif.');
          }
          sharedUrl = upShared.data.url;
        }

        const resolvedUrlByAkun = {};
        const individualAkuns = Object.keys(rowStatusFiles).filter((ak) => rowStatusFiles[ak]?.data);
        for (let idx = 0; idx < individualAkuns.length; idx++) {
          const ak = individualAkuns[idx];
          setImportProgress({
            currentChunk: idx + 1,
            totalChunks: individualAkuns.length,
            processed: idx,
            totalRows: individualAkuns.length,
            label: `Mengunggah file bukti ${ak} ke Drive (${idx + 1}/${individualAkuns.length})...`,
          });
          const upRow = await callApi('admin.uploadStatusBuktiFile', {
            noAkun: ak,
            buktiFile: rowStatusFiles[ak],
          });
          if (!upRow?.ok || !upRow.data?.url) {
            throw new Error(`Gagal upload file bukti untuk ${ak}: ${upRow?.message || 'Error'}`);
          }
          resolvedUrlByAkun[ak] = upRow.data.url;
        }

        cleanRows = cleanRows.map((r) => ({
          ...r,
          linkBuktiStatus: resolvedUrlByAkun[r.noAkun] || r.linkBuktiStatus || sharedUrl,
        }));
      }

      const action =
        mode === 'master'
          ? 'admin.importPesertaBatch'
          : mode === 'lapor_diri_io'
          ? 'admin.importLaporDiriBatch'
          : mode === 'rpl_io'
          ? 'admin.importRplBatch'
          : mode === 'ukin_io'
          ? 'admin.importPraUkinBatch'
          : mode === 'status_io'
          ? 'admin.importStatusPesertaBatch'
          : 'admin.importPlottingBatch';

      const CHUNK_SIZE = 400;
      const totalRows = cleanRows.length;
      const totalChunks = Math.ceil(totalRows / CHUNK_SIZE);
      let totalInserted = 0;
      let totalUpdated = 0;
      let totalSkipped = masterSkippedCount;

      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const chunk = cleanRows.slice(start, start + CHUNK_SIZE);
        setImportProgress({
          currentChunk: i + 1,
          totalChunks,
          processed: start,
          totalRows,
        });
        const res = await callApi(action, {
          rows: chunk,
          isChunk: totalChunks > 1,
          chunkIndex: i,
          totalChunks,
          totalRows,
          isFinalChunk: i === totalChunks - 1,
        });
        if (!res?.ok) {
          throw new Error(`Batch ${i + 1}/${totalChunks} gagal: ${res?.message || 'Gagal mengimpor data.'}`);
        }
        totalInserted += Number(res.data?.inserted || 0);
        totalUpdated += Number(res.data?.updated || 0);
        totalSkipped += Number(res.data?.skipped || 0);
        setImportProgress({
          currentChunk: i + 1,
          totalChunks,
          processed: Math.min(start + chunk.length, totalRows),
          totalRows,
        });
      }

      invalidateMonitoringCache();
      showToast(
        'success',
        mode === 'master'
          ? `Import Master selesai: ${totalInserted.toLocaleString('id-ID')} peserta baru masuk${totalSkipped ? `, ${totalSkipped.toLocaleString('id-ID')} Nomor Akun ganda/sudah ada dilewati` : ''}.`
          : `Berhasil mengimpor ${totalRows.toLocaleString('id-ID')} baris (${totalInserted.toLocaleString('id-ID')} baru, ${totalUpdated.toLocaleString('id-ID')} diperbarui).`
      );
      setParsedRows([]);
      setRawText('');
      setImportProgress(null);
      onSuccess?.();
      onClose?.();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan import.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pusat Template Excel (.XLSX) & Plotting Per Modul"
      subtitle="Format formal Excel (.xlsx) tanpa kolom NIM — setiap kebutuhan diplotting langsung per modulnya."
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Tutup</Button>
          {mode !== 'rekap' && (
            <Button
              variant="primary"
              icon={CheckCircle2}
              loading={saving}
              disabled={mode === 'master' ? masterNewRowsCount === 0 : !parsedPreview.length}
              onClick={handleImport}
            >
              Simpan{' '}
              {mode === 'master'
                ? parsedPreview.length > 0
                  ? `(${masterNewRowsCount} Baru)`
                  : 'Import'
                : parsedPreview.length > 0
                ? `(${parsedPreview.length} Baris)`
                : 'Import'}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 p-1.5 bg-slate-100 rounded-xl">
          {MODES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id);
                setParsedRows([]);
                setRawText('');
                setRowStatusFiles({});
                setSharedStatusFile(null);
              }}
              className={`py-2 px-2 rounded-lg text-[11px] sm:text-xs font-bold transition truncate ${
                mode === t.id ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {mode === 'master' ? (
          <StatusBanner tone="info" title="Template Master Database Peserta (.XLSX)">
            Digunakan saat database peserta awal diunggah. Mengacu pada <strong>Nomor Akun</strong> dan struktur Excel master tanpa kolom NIM.
          </StatusBanner>
        ) : mode === 'lapor_diri_io' ? (
          <StatusBanner tone="info" title="Template Import Lapor Diri 66 Kolom A–BN (.XLSX)">
            Header persis file Lapor Diri (<code>Time Stamp</code> s.d. <code>Status Lapor Diri</code>, termasuk 2 kolom <code>File Ijazah S1</code> di AZ &amp; BF). Tautan berkas bisa diuji langsung di pop-up sebelum impor.
          </StatusBanner>
        ) : mode === 'linieritas_io' ? (
          <StatusBanner tone="info" title="Plotting Khusus Verifikator Linieritas (.XLSX — Peserta Aktif)">
            Khusus memplot <strong>Verifikator Linieritas</strong> berdasarkan Nomor Akun, Mapel, &amp; Program Studi S1 peserta aktif.
          </StatusBanner>
        ) : mode === 'rpl_io' ? (
          <StatusBanner tone="info" title="Export & Import RPL + Plotting Penilai RPL (.XLSX)">
            Kolom: <code>Nomor Akun, Nama Lengkap, Kelas, 5 Link RPL, Penilai RPL</code>. Setiap tautan folder Drive dapat diuji lewat pop-up sebelum simpan.
          </StatusBanner>
        ) : mode === 'ukin_io' ? (
          <StatusBanner tone="info" title="Export & Import Pra UKIN + Plotting Penilai UKIN (.XLSX)">
            Kolom: <code>Nomor Akun, Nama Lengkap, Kelas, Link Video, Link Perangkat, Hasil Verifikasi Link 1 &amp; 2, Penilai Pra UKIN</code>.
          </StatusBanner>
        ) : mode === 'status_io' ? (
          <StatusBanner tone="warning" title="Template, Import & Export Status Non-Aktif 5 Kolom (.XLSX)">
            Format ringkas 5 kolom: <code>Nomor Akun</code>, <code>Ubah Status (Aktif / Non-Aktif)</code>, <code>Alasan Non-Aktif</code>, <code>Keterangan / Catatan Tambahan</code>, <code>Link Bukti (URL Drive / Dokumen)</code>. Bukti bisa diisi Link URL di Excel maupun Upload File per baris / kolektif di bawah.
          </StatusBanner>
        ) : mode === 'rekap' ? (
          <StatusBanner tone="success" title="Ekspor Formal Excel (.XLSX) Lapor Diri & Rekap Terpadu">
            Menghasilkan file Microsoft Excel (.xlsx) siap olah untuk seluruh hasil isian Lapor Diri dan rekap terpadu antar modul.
          </StatusBanner>
        ) : (
          <StatusBanner tone="success" title="Template Pembagian Kelas & Wali Kelas (DPA) (.XLSX — Peserta Aktif)">
            {`Terdapat ${activeCount} peserta Aktif (${nonAktifCount} Non-Aktif dikecualikan). Provinsi Tugas, Kabupaten/Kota Tugas, Nomor Pribadi & Darurat diambil otomatis dari Lapor Diri.`}
          </StatusBanner>
        )}

        {/* Download & Upload Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50">
          <div className="flex flex-wrap gap-2">
            {mode === 'master' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadMasterTemplateCsv(true);
                    showToast('success', 'Template Excel Master (.xlsx) berhasil diunduh.');
                  }}
                >
                  Unduh Template Excel (.xlsx +Contoh)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadMasterTemplateCsv(false);
                    showToast('success', 'Template Excel Header Kosong (.xlsx) diunduh.');
                  }}
                >
                  Unduh Header Kosong (.xlsx)
                </Button>
              </>
            ) : mode === 'lapor_diri_io' ? (
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const total = await downloadLaporDiriTemplateXlsx(peserta);
                  showToast('success', `Template Import Lapor Diri 66 Kolom (.xlsx) diunduh (${total} baris).`);
                }}
              >
                Unduh Template Lapor Diri (.xlsx)
              </Button>
            ) : mode === 'linieritas_io' ? (
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const total = await downloadLinieritasPlottingTemplateXlsx(peserta, verifikasiRecords);
                  showToast('success', `Template Plotting Verif Linieritas (.xlsx) diunduh (${total} aktif).`);
                }}
              >
                Unduh Template Verif Linieritas (.xlsx)
              </Button>
            ) : mode === 'rpl_io' ? (
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const total = await downloadRplTemplateCsv(peserta);
                  showToast('success', `Template Export/Import RPL (.xlsx) diunduh (${total} peserta).`);
                }}
              >
                Unduh Export/Template RPL (.xlsx)
              </Button>
            ) : mode === 'ukin_io' ? (
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const total = await downloadPraUkinTemplateCsv(peserta);
                  showToast('success', `Template Export/Import Pra UKIN (.xlsx) diunduh (${total} peserta).`);
                }}
              >
                Unduh Export/Template Pra UKIN (.xlsx)
              </Button>
            ) : mode === 'status_io' ? (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadStatusPesertaTemplateXlsx(peserta, 'template_sample');
                    showToast('success', 'Template 5-kolom Non-Aktif (.xlsx) berhasil diunduh.');
                  }}
                >
                  Unduh Template (.xlsx)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadStatusPesertaTemplateXlsx(peserta, 'template_accounts');
                    showToast('success', `Template 5-kolom berisi ${total} Nomor Akun (.xlsx) diunduh.`);
                  }}
                >
                  Template + Nomor Akun (.xlsx)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadStatusPesertaTemplateXlsx(peserta, 'export_non_aktif');
                    showToast('success', `Export Non-Aktif 5-kolom (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Export Non-Aktif (.xlsx)
                </Button>
              </>
            ) : mode === 'rekap' ? (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadLaporDiriExportCsv(peserta, verifikasiRecords);
                    showToast('success', `Ekspor Hasil Lapor Diri (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Ekspor Hasil Lapor Diri (.xlsx)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadIntegratedRekapCsv(peserta, verifikasiRecords);
                    showToast('success', `Ekspor Rekap Terpadu (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Ekspor Rekap Semua Modul (.xlsx)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadStatusPesertaTemplateXlsx(peserta, 'export_non_aktif');
                    showToast('success', `Export Non-Aktif (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Export Non-Aktif (.xlsx)
                </Button>
              </>
            ) : (
              <Button
                variant="emerald"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const total = await downloadActivePlottingTemplateCsv(peserta);
                  showToast('success', `Template Pembagian Kelas (.xlsx) diunduh (${total} peserta Aktif).`);
                }}
              >
                Unduh Template Pembagian Kelas (.xlsx)
              </Button>
            )}
          </div>

          {mode !== 'rekap' && (
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl ppg-btn-theme text-xs font-bold cursor-pointer transition shadow-sm">
              <Upload className="w-3.5 h-3.5" />
              Upload File Excel (.xlsx)
              <input type="file" accept=".xlsx,.xls,.csv,.tsv" className="hidden" onChange={handleFileUpload} />
            </label>
          )}
        </div>

        {/* Paste Area */}
        {mode !== 'rekap' && parsedRows.length === 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Atau Copy-Paste Langsung Blok Tabel dari Microsoft Excel (termasuk baris Header):
            </label>
            <Textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Tempel langsung sel dari Excel (.xlsx) atau unggah file .xlsx di tombol kanan atas..."
              className="font-mono text-xs"
            />
          </div>
        )}

        {/* Live Progress */}
        {importProgress && (
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-blue-900">
              <span>
                {importProgress.label || `Mengirim batch ${importProgress.currentChunk} / ${importProgress.totalChunks}...`}
              </span>
              <span>
                {importProgress.processed.toLocaleString('id-ID')} / {importProgress.totalRows.toLocaleString('id-ID')} baris (
                {Math.round((importProgress.processed / Math.max(1, importProgress.totalRows)) * 100)}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-blue-100 rounded-full overflow-hidden">
              <div
                className="h-full ppg-header-grad transition-all duration-200"
                style={{ width: `${Math.round((importProgress.processed / Math.max(1, importProgress.totalRows)) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {mode === 'status_io' && parsedPreview.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <p className="font-bold text-amber-950">
                Upload File Bukti Kolektif (Opsional — untuk baris yang tidak mengisi Link Bukti di Excel)
              </p>
              <p className="text-amber-800">
                {sharedStatusFile
                  ? `Terpasang: ${sharedStatusFile.fileName} (diterapkan ke semua baris tanpa Link/Upload khusus).`
                  : 'Jika memakai SK/Berita Acara kolektif, unggah 1 file (PDF/JPG/PNG, maks 2 MB) di sini atau unggah per baris di tabel bawah.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {sharedStatusFile && (
                <Button variant="outline" size="sm" onClick={() => setSharedStatusFile(null)}>
                  Hapus Kolektif
                </Button>
              )}
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer transition">
                <Upload className="w-3.5 h-3.5" />
                {sharedStatusFile ? 'Ganti File Kolektif' : 'Upload File Kolektif'}
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    try {
                      const obj = await readLocalEvidenceFile(f);
                      setSharedStatusFile(obj);
                      showToast('success', `File kolektif "${obj.fileName}" siap diunggah saat simpan.`);
                    } catch (err) {
                      showToast('error', err.message);
                    }
                  }}
                />
              </label>
            </div>
          </div>
        )}

        {parsedPreview.length > 0 && (
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">Pratinjau Data Excel Terbaca</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {mode === 'master' ? (
                  <>
                    <Badge tone="success">{masterNewRowsCount} peserta baru akan diimpor</Badge>
                    {masterSkippedCount > 0 && (
                      <Badge tone="warning">{masterSkippedCount} sudah ada / ganda dilewati</Badge>
                    )}
                  </>
                ) : (
                  <Badge tone="success">{parsedPreview.length} baris valid siap simpan</Badge>
                )}
              </div>
            </div>
            <div className="max-h-56 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">Nomor Akun</th>
                    <th className="px-3 py-2">Nama Lengkap</th>
                    {mode === 'master' && (
                      <>
                        <th className="px-3 py-2">Mapel</th>
                        <th className="px-3 py-2">Tempat Tugas</th>
                        <th className="px-3 py-2">Status</th>
                      </>
                    )}
                    {mode === 'lapor_diri_io' && (
                      <>
                        <th className="px-3 py-2">Sekolah &amp; PT S1</th>
                        <th className="px-3 py-2">Prodi S1 &amp; TMT</th>
                        <th className="px-3 py-2">Status Lapor Diri</th>
                      </>
                    )}
                    {mode === 'linieritas_io' && <th className="px-3 py-2">Verifikator Linieritas</th>}
                    {mode === 'rpl_io' && (
                      <>
                        <th className="px-3 py-2">5 Link RPL</th>
                        <th className="px-3 py-2">Penilai RPL</th>
                      </>
                    )}
                    {mode === 'ukin_io' && (
                      <>
                        <th className="px-3 py-2">Verif 1 &amp; 2</th>
                        <th className="px-3 py-2">Penilai Pra UKIN</th>
                      </>
                    )}
                    {mode === 'plotting' && (
                      <>
                        <th className="px-3 py-2">Kelas</th>
                        <th className="px-3 py-2">Wali Kelas (DPA)</th>
                      </>
                    )}
                    {mode === 'status_io' && (
                      <>
                        <th className="px-3 py-2">Status Baru</th>
                        <th className="px-3 py-2">Alasan / Catatan</th>
                        <th className="px-3 py-2">Bukti (Upload File / Link)</th>
                      </>
                    )}
                    <th className="px-3 py-2">Uji Link (Pop-up)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parsedPreview.slice(0, mode === 'status_io' ? 100 : 15).map((row, idx) => (
                    <tr key={`${row.noAkun}-${idx}`}>
                      <td className="px-3 py-1.5 font-mono">{row.noAkun}</td>
                      <td className="px-3 py-1.5 font-semibold">{row.nama || row.namaLengkap || '-'}</td>
                      {mode === 'master' && (
                        <>
                          <td className="px-3 py-1.5">{row.mapel}</td>
                          <td className="px-3 py-1.5">{row.instansi}</td>
                          <td className="px-3 py-1.5">
                            <div className="flex flex-wrap gap-1">
                              <Badge tone={String(row.nonAktifPermanen).toLowerCase() === 'ya' ? 'danger' : 'success'}>
                                {String(row.nonAktifPermanen).toLowerCase() === 'ya' ? 'Non-Aktif' : 'Aktif'}
                              </Badge>
                              {row.__dupStatus === 'SUDAH_ADA' ? (
                                <Badge tone="warning">Sudah Ada (Lewati)</Badge>
                              ) : row.__dupStatus === 'GANDA_FILE' ? (
                                <Badge tone="danger">Ganda di File (Lewati)</Badge>
                              ) : (
                                <Badge tone="info">Baru (Impor)</Badge>
                              )}
                            </div>
                          </td>
                        </>
                      )}
                      {mode === 'lapor_diri_io' && (
                        <>
                          <td className="px-3 py-1.5">{row.satker_nama || '-'} / {row.s1Univ || '-'}</td>
                          <td className="px-3 py-1.5">{row.s1Prodi || '-'} ({row.tmtMengajar || '-'})</td>
                          <td className="px-3 py-1.5">
                            <Badge tone="success">{row.statusLaporDiri || `Rev ${row.revisiStatus || 0}`}</Badge>
                          </td>
                        </>
                      )}
                      {mode === 'linieritas_io' && (
                        <td className="px-3 py-1.5 font-mono">{row.verifikatorLinieritas || '-'}</td>
                      )}
                      {mode === 'rpl_io' && (
                        <>
                          <td className="px-3 py-1.5">
                            <Badge tone="info">
                              {[row.pedagogik, row.perangkat, row.profesional, row.administrasi, row.inovasi].filter(Boolean).length} / 5 Folder
                            </Badge>
                          </td>
                          <td className="px-3 py-1.5 font-mono">{row.verifikatorRpl || '-'}</td>
                        </>
                      )}
                      {mode === 'ukin_io' && (
                        <>
                          <td className="px-3 py-1.5">{row.verifVideo || '-'} / {row.verifPerangkat || '-'}</td>
                          <td className="px-3 py-1.5 font-mono">{row.verifikatorUkin || '-'}</td>
                        </>
                      )}
                      {mode === 'plotting' && (
                        <>
                          <td className="px-3 py-1.5 font-bold ppg-text-primary">{row.kelas || '-'}</td>
                          <td className="px-3 py-1.5">{row.waliKelas || '-'}</td>
                        </>
                      )}
                      {mode === 'status_io' && (
                        <>
                          <td className="px-3 py-1.5">
                            <Badge tone={row.statusAktif === 'Non-Aktif' ? 'danger' : 'success'}>
                              {row.statusAktif}
                            </Badge>
                          </td>
                          <td className="px-3 py-1.5 max-w-xs truncate" title={row.catatan}>
                            {row.catatan || <span className="text-rose-600 font-bold">Wajib diisi!</span>}
                          </td>
                          <td className="px-3 py-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {rowStatusFiles[row.noAkun] ? (
                                <>
                                  <Badge tone="success">{rowStatusFiles[row.noAkun].fileName}</Badge>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRowStatusFiles((p) => {
                                        const next = { ...p };
                                        delete next[row.noAkun];
                                        return next;
                                      })
                                    }
                                    className="text-[11px] font-bold text-rose-600 hover:underline"
                                  >
                                    Hapus
                                  </button>
                                </>
                              ) : row.linkBuktiStatus ? (
                                <Badge tone="info">Link Excel Tersedia</Badge>
                              ) : sharedStatusFile ? (
                                <Badge tone="warning">Pakai File Kolektif</Badge>
                              ) : (
                                <Badge tone="danger">Belum ada bukti</Badge>
                              )}
                              <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer">
                                <Upload className="w-3 h-3" />
                                Upload
                                <input
                                  type="file"
                                  accept=".png,.jpg,.jpeg,.pdf"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    e.target.value = '';
                                    if (!f) return;
                                    try {
                                      const obj = await readLocalEvidenceFile(f);
                                      setRowStatusFiles((p) => ({ ...p, [row.noAkun]: obj }));
                                    } catch (err) {
                                      showToast('error', err.message);
                                    }
                                  }}
                                />
                              </label>
                            </div>
                          </td>
                        </>
                      )}
                      <td className="px-3 py-1.5">
                        {row.__links?.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {row.__links.map((lnk, lIdx) => (
                              <Button
                                key={lIdx}
                                size="sm"
                                variant="outline"
                                icon={Eye}
                                onMouseEnter={() => prefetchPreviewUrl(lnk.url)}
                                onClick={() =>
                                  setLinkPreview({
                                    open: true,
                                    url: lnk.url,
                                    title: `Uji Akses Link (${lnk.key}) — ${row.nama || row.noAkun}`,
                                  })
                                }
                              >
                                Cek {lnk.key}
                              </Button>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <DrivePreviewModal
        open={linkPreview.open}
        onClose={() => setLinkPreview({ open: false, url: '', title: '' })}
        url={linkPreview.url}
        title={linkPreview.title}
      />
    </Modal>
  );
}
