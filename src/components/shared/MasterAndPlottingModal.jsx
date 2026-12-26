import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Eye, Upload } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { invalidateMonitoringCache } from '../../services/monitoringStore';
import { useToast } from '../../context/ToastContext';
import {
  downloadActivePlottingExportXlsx,
  downloadActivePlottingTemplateCsv,
  downloadDistribusiExportXlsx,
  downloadDistribusiTemplateXlsx,
  downloadInduksiExportXlsx,
  downloadInduksiTemplateXlsx,
  downloadIntegratedRekapCsv,
  downloadLaporDiriExportCsv,
  downloadLaporDiriTemplateXlsx,
  downloadLinieritasPlottingExportXlsx,
  downloadLinieritasPlottingTemplateXlsx,
  downloadMasterExportXlsx,
  downloadMasterTemplateCsv,
  downloadNimExportXlsx,
  downloadNimTemplateXlsx,
  downloadPraUkinExportXlsx,
  downloadPraUkinTemplateCsv,
  downloadRplExportXlsx,
  downloadRplPenilaiExportXlsx,
  downloadRplPenilaiTemplateXlsx,
  downloadRplTemplateCsv,
  downloadSerdikExportXlsx,
  downloadSerdikTemplateXlsx,
  downloadStatusPesertaTemplateXlsx,
  extractRowLinks,
  getActiveRplAssessors,
  mapRowsToDistribusiImport,
  mapRowsToInduksiImport,
  mapRowsToLaporDiriImport,
  mapRowsToLinieritasPlotting,
  mapRowsToMasterPeserta,
  mapRowsToNimImport,
  mapRowsToPlottingWalas,
  mapRowsToPraUkinImport,
  mapRowsToRplImport,
  mapRowsToRplPenilaiImport,
  mapRowsToSerdikImport,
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
  { id: 'nim_io', label: '1b. Upload NIM' },
  { id: 'lapor_diri_io', label: '2. Lapor Diri' },
  { id: 'plotting', label: '3. Kelas' },
  { id: 'induksi_io', label: '4. Induksi' },
  { id: 'linieritas_io', label: '5. Linieritas' },
  { id: 'rpl_io', label: '6. RPL' },
  { id: 'rpl_penilai_io', label: '6b. Penilai RPL' },
  { id: 'ukin_io', label: '7. Pra UKIN' },
  { id: 'serdik_io', label: '8. Serdik' },
  { id: 'distribusi_io', label: '9. Distribusi' },
  { id: 'status_io', label: '10. Status SSO' },
  { id: 'rekap', label: '11. Ekspor' },
];

const MODE_TITLES = {
  master: 'Import & Export Database Peserta (.xlsx)',
  nim_io: 'Template & Upload NIM Peserta (.xlsx)',
  lapor_diri_io: 'Import & Export Data Lapor Diri (.xlsx)',
  plotting: 'Import & Export Plotting Kelas (.xlsx)',
  induksi_io: 'Import & Export Kelas Induksi (.xlsx)',
  linieritas_io: 'Import & Export Verifikasi Linieritas (.xlsx)',
  rpl_io: 'Import & Export Data RPL (.xlsx)',
  rpl_penilai_io: 'Import & Export Plotting Penilai RPL (.xlsx)',
  ukin_io: 'Import & Export Pra UKIN (.xlsx)',
  serdik_io: 'Import & Export Sertifikat Pendidik (.xlsx)',
  distribusi_io: 'Import & Export Distribusi Serdik (.xlsx)',
  status_io: 'Template & Upload Status Keaktifan Peserta (.xlsx)',
  rekap: 'Export Rekap Terpadu (.xlsx)',
};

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
  allowedModes = null,
  peserta = [],
  staff = [],
  verifikasiRecords = [],
  induksiRows = [],
  serdikRows = [],
  distribusiRows = [],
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
  const activeRplAssessors = useMemo(() => getActiveRplAssessors(staff), [staff]);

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

  const nonAktifAkunSet = useMemo(() => {
    const s = new Set();
    (peserta || []).forEach((p) => {
      if (p.statusAktif !== 'Non-Aktif') return;
      const k = normAkunKey(p.noAkun);
      if (k) s.add(k);
    });
    return s;
  }, [peserta]);

  const parsedPreview = useMemo(() => {
    if (!sourceRows.length || mode === 'rekap') return [];
    const seenInFile = new Set();
    const enrich = (mapped) =>
      mapped.map((item, idx) => {
        const k = normAkunKey(item.noAkun);
        let __dupStatus = 'BARU';
        if (mode === 'master' && existingAkunSet.has(k)) {
          __dupStatus = 'SUDAH_ADA';
        } else if (mode !== 'master' && mode !== 'status_io' && k && nonAktifAkunSet.has(k)) {
          __dupStatus = 'NON_AKTIF';
        } else if (k && seenInFile.has(k)) {
          __dupStatus = 'GANDA_FILE';
        } else if (k) {
          seenInFile.add(k);
        }
        return {
          ...item,
          __dupStatus,
          __links: item.__links?.length ? item.__links : extractRowLinks(sourceRows[idx] || item),
        };
      });
    if (mode === 'master') return enrich(mapRowsToMasterPeserta(sourceRows));
    if (mode === 'nim_io') return enrich(mapRowsToNimImport(sourceRows, peserta));
    if (mode === 'lapor_diri_io') return enrich(mapRowsToLaporDiriImport(sourceRows));
    if (mode === 'induksi_io') return enrich(mapRowsToInduksiImport(sourceRows));
    if (mode === 'linieritas_io') return enrich(mapRowsToLinieritasPlotting(sourceRows, staff, peserta));
    if (mode === 'rpl_io') return enrich(mapRowsToRplImport(sourceRows, staff, peserta));
    if (mode === 'rpl_penilai_io') return enrich(mapRowsToRplPenilaiImport(sourceRows, staff, peserta));
    if (mode === 'ukin_io') return enrich(mapRowsToPraUkinImport(sourceRows, staff));
    if (mode === 'serdik_io') return enrich(mapRowsToSerdikImport(sourceRows));
    if (mode === 'distribusi_io') return enrich(mapRowsToDistribusiImport(sourceRows));
    if (mode === 'status_io') return enrich(mapRowsToStatusPesertaImport(sourceRows, peserta));
    return enrich(mapRowsToPlottingWalas(sourceRows, peserta));
  }, [sourceRows, mode, staff, peserta, existingAkunSet, nonAktifAkunSet]);

  const masterNewRowsCount = useMemo(
    () =>
      parsedPreview.filter((r) =>
        mode === 'master'
          ? r.__dupStatus === 'BARU'
          : r.__dupStatus !== 'GANDA_FILE' && r.__dupStatus !== 'NON_AKTIF'
      ).length,
    [mode, parsedPreview]
  );
  const nonAktifSkippedCount = useMemo(
    () => parsedPreview.filter((r) => r.__dupStatus === 'NON_AKTIF').length,
    [parsedPreview]
  );
  const masterSkippedCount = useMemo(
    () => parsedPreview.length - masterNewRowsCount,
    [parsedPreview, masterNewRowsCount]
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
        .filter((r) =>
          mode === 'master'
            ? r.__dupStatus === 'BARU'
            : r.__dupStatus !== 'GANDA_FILE' && r.__dupStatus !== 'NON_AKTIF'
        )
        .map(({ __links, __dupStatus, ...rest }) => rest);

      if (!cleanRows.length) {
        showToast(
          'info',
          mode === 'master'
            ? `Seluruh ${parsedPreview.length.toLocaleString('id-ID')} Nomor Akun sudah terdaftar di database atau ganda di file. Tidak ada data baru untuk diimpor.`
            : `Seluruh ${parsedPreview.length.toLocaleString('id-ID')} baris berstatus Non-Aktif atau ganda di file sehingga tidak disimpan.`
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
          : mode === 'nim_io'
          ? 'admin.importNimBatch'
          : mode === 'lapor_diri_io'
          ? 'admin.importLaporDiriBatch'
          : mode === 'induksi_io'
          ? 'induksi.importBatch'
          : mode === 'rpl_io'
          ? 'admin.importRplBatch'
          : mode === 'rpl_penilai_io'
          ? 'admin.importRplPenilaiBatch'
          : mode === 'ukin_io'
          ? 'admin.importPraUkinBatch'
          : mode === 'serdik_io'
          ? 'serdik.importBatch'
          : mode === 'distribusi_io'
          ? 'distribusi.importStatusBatch'
          : mode === 'status_io'
          ? 'admin.importStatusPesertaBatch'
          : 'admin.importPlottingBatch';

      const CHUNK_SIZE = 400;
      if (mode === 'linieritas_io') {
        const verifRows = cleanRows.filter((r) => r.hasilVerifikasi === 'Sesuai' || r.hasilVerifikasi === 'Tidak Sesuai');
        const plotRows = cleanRows.filter((r) => String(r.verifikatorLinieritas || '').trim());
        if (!verifRows.length && !plotRows.length) {
          throw new Error('Isi kolom Hasil Verifikasi ("Sesuai" / "Tidak Sesuai") atau Verifikator Linieritas minimal 1 baris.');
        }

        let totalSavedVerif = 0;
        if (verifRows.length > 0) {
          const vChunks = Math.ceil(verifRows.length / CHUNK_SIZE);
          for (let i = 0; i < vChunks; i++) {
            const start = i * CHUNK_SIZE;
            const chunk = verifRows.slice(start, start + CHUNK_SIZE);
            setImportProgress({
              currentChunk: i + 1,
              totalChunks: vChunks,
              processed: start,
              totalRows: verifRows.length,
              label: `Mengesahkan Hasil Verifikasi Linieritas batch ${i + 1}/${vChunks}...`,
            });
            const res = await callApi('verifikasi.saveBatch', {
              items: chunk.map((r) => ({
                noAkun: r.noAkun,
                status: r.hasilVerifikasi,
                reason:
                  r.hasilVerifikasi === 'Tidak Sesuai'
                    ? r.alasan || 'Tidak Sesuai (Impor Excel Verifikasi Linieritas)'
                    : '',
              })),
              status: 'Sesuai',
              reason: 'Impor Excel Verifikasi Linieritas',
              skipNonAktif: true,
            });
            if (!res?.ok) throw new Error(res?.message || 'Gagal mengimpor hasil verifikasi linieritas.');
            totalSavedVerif += Number(res.data?.saved || chunk.length);
          }
        }

        if (plotRows.length > 0) {
          const pChunks = Math.ceil(plotRows.length / CHUNK_SIZE);
          for (let i = 0; i < pChunks; i++) {
            const start = i * CHUNK_SIZE;
            const chunk = plotRows.slice(start, start + CHUNK_SIZE);
            await callApi('admin.importPlottingBatch', {
              rows: chunk,
              isChunk: pChunks > 1,
              chunkIndex: i,
              totalChunks: pChunks,
              totalRows: plotRows.length,
              isFinalChunk: i === pChunks - 1,
            });
          }
        }

        invalidateMonitoringCache();
        const summaryParts = [];
        if (totalSavedVerif > 0) summaryParts.push(`${totalSavedVerif.toLocaleString('id-ID')} hasil verifikasi disimpan`);
        if (plotRows.length > 0) summaryParts.push(`${plotRows.length.toLocaleString('id-ID')} plotting verifikator diperbarui`);
        showToast('success', `Impor Verifikasi Linieritas selesai: ${summaryParts.join(' & ')}.`);
        setParsedRows([]);
        setRawText('');
        setImportProgress(null);
        onSuccess?.();
        onClose?.();
        return;
      }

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
          : mode === 'rpl_penilai_io'
          ? `Plotting Penilai RPL selesai: ${totalUpdated.toLocaleString('id-ID')} peserta diplotting${totalInserted ? `, ${totalInserted.toLocaleString('id-ID')} nama penilai baru ditambahkan ke Akun & Petugas` : ''}${totalSkipped ? ` (${totalSkipped.toLocaleString('id-ID')} Non-Aktif/dilewati)` : ''}.`
          : `Berhasil mengimpor ${totalRows.toLocaleString('id-ID')} baris (${totalInserted.toLocaleString('id-ID')} baru, ${totalUpdated.toLocaleString('id-ID')} diperbarui${totalSkipped ? `, ${totalSkipped.toLocaleString('id-ID')} Non-Aktif/ganda tidak disimpan` : ''}).`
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

  const visibleModes = useMemo(() => {
    if (Array.isArray(allowedModes) && allowedModes.length > 0) {
      return MODES.filter((m) => allowedModes.includes(m.id));
    }
    return MODES.filter((m) => m.id === initialMode);
  }, [allowedModes, initialMode]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={MODE_TITLES[mode] || 'Template, Import & Export (.xlsx)'}
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Tutup</Button>
          {mode !== 'rekap' && (
            <Button
              variant="primary"
              icon={CheckCircle2}
              loading={saving}
              disabled={masterNewRowsCount === 0}
              onClick={handleImport}
            >
              Simpan{' '}
              {mode === 'master'
                ? parsedPreview.length > 0
                  ? `(${masterNewRowsCount} Baru)`
                  : 'Import'
                : parsedPreview.length > 0
                ? `(${masterNewRowsCount} Baris)`
                : 'Import'}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {visibleModes.length > 1 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 bg-slate-100 rounded-xl">
            {visibleModes.map((t) => (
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
        )}

        {mode === 'master' ? (
          <StatusBanner tone="info" title="Template Master Database Peserta (.XLSX)">
            Digunakan saat database peserta awal diunggah. Mengacu pada <strong>Nomor Akun</strong> dan struktur Excel master tanpa kolom NIM.
          </StatusBanner>
        ) : mode === 'nim_io' ? (
          <StatusBanner tone="info" title="Template & Upload NIM Peserta (.XLSX)">
            Digunakan untuk mengisi atau memperbarui <strong>NIM</strong> peserta yang masih kosong dengan acuan unik <strong>Nomor Akun</strong> (2 kolom: <code>Nomor Akun</code> &amp; <code>NIM</code>).
          </StatusBanner>
        ) : mode === 'lapor_diri_io' ? (
          <StatusBanner tone="info" title="Template Import Lapor Diri 66 Kolom A–BN (.XLSX)">
            Header persis file Lapor Diri (<code>Time Stamp</code> s.d. <code>Status Lapor Diri</code>, termasuk 2 kolom <code>File Ijazah S1</code> di AZ &amp; BF). Tautan berkas bisa diuji langsung di pop-up sebelum impor.
          </StatusBanner>
        ) : mode === 'induksi_io' ? (
          <StatusBanner tone="success" title="Template Plotting Kelas Induksi (.XLSX — Peserta Aktif)">
            Khusus memplot <code>Kelas Induksi</code>, <code>Dosen / Pengampu Induksi</code>, <code>WA Dosen Induksi</code>, dan <code>Link Grup Kelas Induksi</code> untuk peserta aktif.
          </StatusBanner>
        ) : mode === 'serdik_io' ? (
          <StatusBanner tone="info" title="Template Import & Export Sertifikat Pendidik (.XLSX)">
            Format wajib 3 kolom: <code>Nomor Akun</code>, <code>NIM</code>, dan <code>Link Sertifikat</code>. Link dapat diuji langsung melalui pop-up pratinjau sebelum disimpan.
          </StatusBanner>
        ) : mode === 'distribusi_io' ? (
          <StatusBanner tone="info" title="Template Status Distribusi Sertifikat Pendidik (.XLSX)">
            Untuk ekspor monitoring distribusi maupun impor massal status pengambilan / pengiriman (<code>Tanggal Distribusi</code>, <code>Status Distribusi</code>, <code>Nomor Resi (Pos)</code>).
          </StatusBanner>
        ) : mode === 'linieritas_io' ? (
          <StatusBanner tone="info" title="Template & Impor Verifikasi Linieritas (.XLSX)">
            Format contoh template cukup 2 kolom: <code>Nomor Akun</code> dan <code>Hasil Verifikasi</code> (<code>Sesuai</code> / <code>Tidak Sesuai</code>). Ekspor lengkap menyertakan identitas, prodi, dan verifikator.
          </StatusBanner>
        ) : mode === 'rpl_io' ? (
          <StatusBanner tone="info" title="Template Import Data RPL 6 Kolom (.XLSX)">
            Format template import cukup 6 kolom: <code>Nomor Akun</code>, <code>Link Pedagogik</code>, <code>Link Perangkat</code>, <code>Link Profesional</code>, <code>Link Administrasi</code>, dan <code>Link Inovasi</code>.
          </StatusBanner>
        ) : mode === 'rpl_penilai_io' ? (
          activeRplAssessors.length === 0 ? (
            <StatusBanner tone="warning" title="Belum Ada Akun Penilai RPL Aktif">
              Anda <strong>belum dapat mengunduh template plotting penilai RPL</strong> sebelum membuat minimal 1 akun khusus dengan peran <strong>Penilai RPL</strong> (status <strong>Aktif</strong>) di menu <strong>Akun &amp; Petugas</strong>. Template nantinya memuat kolom <code>No. Akun | ID Penilai | Nama Penilai</code> otomatis agar tidak terjadi nama ganda.
            </StatusBanner>
          ) : (
            <StatusBanner tone="success" title={`Template Plotting Penilai RPL (${activeRplAssessors.length} Penilai Aktif Siap Dipilih)`}>
              Template memuat 3 kolom: <code>No. Akun | ID Penilai | Nama Penilai</code>. Pilih <strong>ID Penilai</strong> dari dropdown (bersumber dari sheet <code>Referensi_Penilai</code>) agar <strong>Nama Penilai</strong> muncul otomatis lewat rumus Excel dan terhindar dari nama ganda.
            </StatusBanner>
          )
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
          <StatusBanner tone="success" title="Template Import Pembagian Kelas 5 Kolom (.XLSX — Peserta Aktif)">
            {`Terdapat ${activeCount} peserta Aktif (${nonAktifCount} Non-Aktif dikecualikan). Cukup impor 5 kolom: Nomor Akun, Nama Kelas, Nama Wali Kelas, Nomor Wali Kelas, & Link Grup Kelas. Nama Lengkap, Provinsi/Kabupaten Tugas, No. Telepon Aktif, No. Darurat, & Status Kontak Darurat otomatis diambil dari Lapor Diri.`}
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
                    showToast('success', 'Template Import Master Kosong + 1 Baris Contoh (.xlsx) diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadMasterExportXlsx(peserta);
                    showToast('success', `Ekspor Master Peserta Lengkap (.xlsx) selesai (${total} peserta, kunci Nomor Akun).`);
                  }}
                >
                  Ekspor Data Lengkap (.xlsx)
                </Button>
              </>
            ) : mode === 'nim_io' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadNimTemplateXlsx();
                    showToast('success', 'Template Upload NIM (1 Baris Contoh) diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadNimExportXlsx(peserta);
                    showToast('success', `Ekspor Data NIM Lengkap (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Ekspor Data NIM (.xlsx)
                </Button>
              </>
            ) : mode === 'lapor_diri_io' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadLaporDiriTemplateXlsx();
                    showToast('success', 'Template Import Lapor Diri 66 Kolom (1 Baris Contoh) diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadLaporDiriExportCsv(peserta, verifikasiRecords);
                    showToast('success', `Ekspor Lapor Diri Lengkap (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Ekspor Lapor Diri Lengkap (.xlsx)
                </Button>
              </>
            ) : mode === 'induksi_io' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadInduksiTemplateXlsx();
                    showToast('success', 'Template Import Kelas Induksi (1 Baris Contoh) diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const source = induksiRows.length ? induksiRows : peserta;
                    const total = await downloadInduksiExportXlsx(source, peserta);
                    showToast('success', `Ekspor Kelas Induksi Lengkap (.xlsx) selesai (${total} aktif).`);
                  }}
                >
                  Ekspor Kelas Induksi Lengkap (.xlsx)
                </Button>
              </>
            ) : mode === 'serdik_io' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadSerdikTemplateXlsx();
                    showToast('success', 'Template Import Serdik 3 Kolom (1 Baris Contoh) diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const source = serdikRows.length ? serdikRows : peserta;
                    const total = await downloadSerdikExportXlsx(source, peserta);
                    showToast('success', `Ekspor Sertifikat Pendidik Lengkap (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Ekspor Serdik Lengkap (.xlsx)
                </Button>
              </>
            ) : mode === 'distribusi_io' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadDistribusiTemplateXlsx();
                    showToast('success', 'Template Import Status Distribusi (1 Baris Contoh) diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const source = distribusiRows.length ? distribusiRows : peserta;
                    const total = await downloadDistribusiExportXlsx(source, peserta);
                    showToast('success', `Ekspor Status Distribusi Lengkap (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Ekspor Distribusi Lengkap (.xlsx)
                </Button>
              </>
            ) : mode === 'linieritas_io' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadLinieritasPlottingTemplateXlsx();
                    showToast('success', 'Template Import Verif Linieritas (1 Baris Contoh) diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadLinieritasPlottingExportXlsx(peserta, verifikasiRecords);
                    showToast('success', `Ekspor Verif Linieritas Lengkap (.xlsx) selesai (${total} aktif).`);
                  }}
                >
                  Ekspor Verif Linieritas Lengkap (.xlsx)
                </Button>
              </>
            ) : mode === 'rpl_io' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadRplTemplateCsv();
                    showToast('success', 'Template Import Data RPL 6 Kolom (1 Baris Contoh) diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadRplExportXlsx(peserta, staff);
                    showToast('success', `Ekspor Data RPL Lengkap (.xlsx) selesai (${total} peserta aktif).`);
                  }}
                >
                  Ekspor RPL Lengkap (.xlsx)
                </Button>
              </>
            ) : mode === 'rpl_penilai_io' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  disabled={activeRplAssessors.length === 0}
                  onClick={async () => {
                    await downloadRplPenilaiTemplateXlsx(peserta, staff, true);
                    showToast('success', 'Template Plotting Penilai RPL (No. Akun | ID Penilai | Nama Penilai) diunduh.');
                  }}
                >
                  Unduh Template Plotting (.xlsx)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  disabled={activeRplAssessors.length === 0}
                  onClick={async () => {
                    const total = await downloadRplPenilaiExportXlsx(peserta, staff);
                    showToast('success', `Ekspor Plotting Penilai RPL (.xlsx) selesai (${total} peserta aktif).`);
                  }}
                >
                  Ekspor Plotting Penilai (.xlsx)
                </Button>
              </>
            ) : mode === 'ukin_io' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadPraUkinTemplateCsv();
                    showToast('success', 'Template Import Pra UKIN (1 Baris Contoh) diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadPraUkinExportXlsx(peserta);
                    showToast('success', `Ekspor Data Pra UKIN Lengkap (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Ekspor Pra UKIN Lengkap (.xlsx)
                </Button>
              </>
            ) : mode === 'status_io' ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadStatusPesertaTemplateXlsx(peserta, 'template_sample');
                    showToast('success', 'Template 5-kolom Non-Aktif (1 Baris Contoh) berhasil diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadStatusPesertaTemplateXlsx(peserta, 'export_all');
                    showToast('success', `Ekspor Status Keaktifan Lengkap (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Ekspor Status Lengkap (.xlsx)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadStatusPesertaTemplateXlsx(peserta, 'export_non_aktif');
                    showToast('success', `Ekspor Peserta Non-Aktif (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Ekspor Non-Aktif (.xlsx)
                </Button>
              </>
            ) : mode === 'rekap' ? (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadMasterExportXlsx(peserta);
                    showToast('success', `Ekspor Master Peserta (.xlsx) selesai (${total} peserta).`);
                  }}
                >
                  Ekspor DB Peserta (.xlsx)
                </Button>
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
              <>
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    await downloadActivePlottingTemplateCsv();
                    showToast('success', 'Template Import Pembagian Kelas (1 Baris Contoh) diunduh.');
                  }}
                >
                  Unduh Template Import (1 Contoh)
                </Button>
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Download}
                  onClick={async () => {
                    const total = await downloadActivePlottingExportXlsx(peserta);
                    showToast('success', `Ekspor Pembagian Kelas Lengkap (.xlsx) selesai (${total} aktif).`);
                  }}
                >
                  Ekspor Pembagian Kelas (.xlsx)
                </Button>
              </>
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
                  <>
                    <Badge tone="success">{masterNewRowsCount} baris aktif siap disimpan</Badge>
                    {nonAktifSkippedCount > 0 && (
                      <Badge tone="danger">{nonAktifSkippedCount} Nomor Akun Non-Aktif dilewati (tidak disimpan)</Badge>
                    )}
                    {masterSkippedCount - nonAktifSkippedCount > 0 && (
                      <Badge tone="warning">{masterSkippedCount - nonAktifSkippedCount} ganda di file dilewati</Badge>
                    )}
                  </>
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
                        <th className="px-3 py-2">Bidang Studi</th>
                        <th className="px-3 py-2">Tempat Tugas</th>
                        <th className="px-3 py-2">Status</th>
                      </>
                    )}
                    {mode === 'nim_io' && (
                      <>
                        <th className="px-3 py-2">Bidang Studi</th>
                        <th className="px-3 py-2">NIM Baru</th>
                      </>
                    )}
                    {mode === 'lapor_diri_io' && (
                      <>
                        <th className="px-3 py-2">Sekolah &amp; PT S1</th>
                        <th className="px-3 py-2">Prodi S1 &amp; TMT</th>
                        <th className="px-3 py-2">Status Lapor Diri</th>
                      </>
                    )}
                    {mode === 'linieritas_io' && (
                      <>
                        <th className="px-3 py-2">Hasil Verifikasi</th>
                        <th className="px-3 py-2">Verifikator</th>
                      </>
                    )}
                    {mode === 'rpl_io' && (
                      <th className="px-3 py-2">5 Link RPL</th>
                    )}
                    {mode === 'rpl_penilai_io' && (
                      <>
                        <th className="px-3 py-2">ID Penilai</th>
                        <th className="px-3 py-2">Nama Penilai RPL</th>
                        <th className="px-3 py-2">Status di Akun &amp; Petugas</th>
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
                        <th className="px-3 py-2">Nama Kelas</th>
                        <th className="px-3 py-2">Nama &amp; Nomor Wali Kelas</th>
                      </>
                    )}
                    {mode === 'induksi_io' && (
                      <>
                        <th className="px-3 py-2">Kelas Induksi</th>
                        <th className="px-3 py-2">Dosen Induksi</th>
                      </>
                    )}
                    {mode === 'serdik_io' && (
                      <>
                        <th className="px-3 py-2">NIM</th>
                        <th className="px-3 py-2">Link Sertifikat</th>
                      </>
                    )}
                    {mode === 'distribusi_io' && (
                      <>
                        <th className="px-3 py-2">Metode &amp; Tanggal</th>
                        <th className="px-3 py-2">Status &amp; Resi</th>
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
                      <td className="px-3 py-1.5 font-mono">
                        <div>{row.noAkun}</div>
                        {mode !== 'master' && row.__dupStatus === 'NON_AKTIF' && (
                          <Badge tone="danger">Non-Aktif · Tidak Disimpan</Badge>
                        )}
                        {mode !== 'master' && row.__dupStatus === 'GANDA_FILE' && (
                          <Badge tone="danger">Ganda di File (Lewati)</Badge>
                        )}
                      </td>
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
                        {mode === 'nim_io' && (
                        <>
                          <td className="px-3 py-1.5 text-slate-600">{row.mapel || '-'}</td>
                          <td className="px-3 py-1.5 font-mono font-bold ppg-text-primary">{row.nim}</td>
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
                        <>
                          <td className="px-3 py-1.5">
                            {row.hasilVerifikasi ? (
                              <Badge tone={row.hasilVerifikasi === 'Sesuai' ? 'success' : 'danger'}>
                                {row.hasilVerifikasi}
                              </Badge>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="px-3 py-1.5 font-mono">{row.verifikatorLinieritas || '-'}</td>
                        </>
                      )}
                      {mode === 'rpl_io' && (
                        <td className="px-3 py-1.5">
                          <Badge tone="info">
                            {[row.pedagogik, row.perangkat, row.profesional, row.administrasi, row.inovasi].filter(Boolean).length} / 5 Folder
                          </Badge>
                        </td>
                      )}
                      {mode === 'rpl_penilai_io' && (
                        <>
                          <td className="px-3 py-1.5 font-mono font-bold text-cyan-800">{row.staffId || '-'}</td>
                          <td className="px-3 py-1.5 font-semibold text-slate-900">{row.namaPenilai || '-'}</td>
                          <td className="px-3 py-1.5">
                            {row.isNewStaff ? (
                              <Badge tone="warning">Baru · Masuk ke Akun &amp; Petugas</Badge>
                            ) : row.matchedStaffId ? (
                              <Badge tone="success">Terpetakan ({row.matchedStaffId})</Badge>
                            ) : (
                              <Badge tone="danger">ID Tidak Ditemukan</Badge>
                            )}
                          </td>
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
                          <td className="px-3 py-1.5">
                            <div>{row.waliKelas || '-'}</div>
                            {row.waWaliKelas && <div className="font-mono text-[11px] text-slate-500">{row.waWaliKelas}</div>}
                          </td>
                        </>
                      )}
                      {mode === 'induksi_io' && (
                        <>
                          <td className="px-3 py-1.5 font-bold text-emerald-700">{row.kelasInduksi || '-'}</td>
                          <td className="px-3 py-1.5">{row.dosenInduksi || '-'}</td>
                        </>
                      )}
                      {mode === 'serdik_io' && (
                        <>
                          <td className="px-3 py-1.5 font-mono">{row.nim || '-'}</td>
                          <td className="px-3 py-1.5 max-w-xs truncate">{row.linkSertifikat || '-'}</td>
                        </>
                      )}
                      {mode === 'distribusi_io' && (
                        <>
                          <td className="px-3 py-1.5">
                            <Badge tone="info">{row.metode || '-'}</Badge>{' '}
                            <span className="text-slate-600">{row.tanggalDistribusi || ''}</span>
                          </td>
                          <td className="px-3 py-1.5">
                            <p className="font-semibold">{row.statusDistribusi || '-'}</p>
                            {row.nomorResi && <p className="font-mono text-slate-500">Resi: {row.nomorResi}</p>}
                          </td>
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
