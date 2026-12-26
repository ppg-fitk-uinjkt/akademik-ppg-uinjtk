import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  Save,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { invalidateMonitoringCache } from '../../services/monitoringStore';
import { useToast } from '../../context/ToastContext';
import {
  downloadRplMassScoreTemplateXlsx,
  getActiveRplAssessors,
  parseRplMassScoreImportFile,
} from '../../utils/excelTemplateUtils';
import { getRplComponents } from '../../utils/rplUtils';
import { formatWibDateTime } from '../../utils/dateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import StatusBanner from '../../components/ui/StatusBanner';

export default function RplMassScoreSection({
  peserta = [],
  staff = [],
  rubrik = null,
  onNavigateTab,
  onNavigateRoute,
  onRefresh,
}) {
  const { showToast } = useToast();

  const [parsedRows, setParsedRows] = useState([]);
  const [parseWarnings, setParseWarnings] = useState([]);
  const [uploadedName, setUploadedName] = useState('');
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(null);

  const activePeserta = useMemo(
    () => peserta.filter((p) => p.statusAktif !== 'Non-Aktif'),
    [peserta]
  );
  const activeAssessors = useMemo(() => getActiveRplAssessors(staff), [staff]);
  const plottedCount = useMemo(
    () => activePeserta.filter((p) => Boolean(String(p.verifikatorRpl || '').trim())).length,
    [activePeserta]
  );
  const scoredCount = useMemo(
    () => activePeserta.filter((p) => Number(p.rpl?.assessment?.rataRata || 0) > 0 || Object.keys(p.rpl?.assessment?.scores || {}).length > 0).length,
    [activePeserta]
  );
  const comps = useMemo(() => getRplComponents(rubrik), [rubrik]);

  const isRubrikFixed = Boolean(rubrik?.isFixed);
  const hasAssessors = activeAssessors.length > 0;
  const hasPlotting = plottedCount > 0;
  const canUseMassExcel = isRubrikFixed && hasAssessors;

  const pesertaByAkun = useMemo(() => {
    const map = new Map();
    activePeserta.forEach((p) => map.set(String(p.noAkun || '').trim(), p));
    return map;
  }, [activePeserta]);

  const staffById = useMemo(() => {
    const map = new Map();
    staff.forEach((s) => {
      if (s.staffId) map.set(String(s.staffId).trim().toLowerCase(), s);
    });
    return map;
  }, [staff]);

  const handleDownloadTemplate = async () => {
    if (!canUseMassExcel) return;
    try {
      const total = await downloadRplMassScoreTemplateXlsx({
        pesertaList: activePeserta,
        staffList: staff,
        rubrik,
        mode: 'template',
      });
      showToast('success', `Template Input Massal Penilaian RPL (.xlsx) diunduh (${total} baris peserta).`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal membuat template Excel.');
    }
  };

  const handleExportScores = async () => {
    if (!isRubrikFixed) return;
    try {
      const total = await downloadRplMassScoreTemplateXlsx({
        pesertaList: activePeserta,
        staffList: staff,
        rubrik,
        mode: 'export',
      });
      showToast('success', `Export Nilai RPL Massal (.xlsx) diunduh (${total} peserta aktif).`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengekspor nilai RPL.');
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isRubrikFixed) {
      showToast('error', 'Rubrik RPL belum difiksasi. Fixasi rubrik terlebih dahulu sebelum mengunggah nilai.');
      return;
    }
    try {
      const res = await parseRplMassScoreImportFile(file, rubrik);
      setParsedRows(res.rows || []);
      setParseWarnings(res.warnings || []);
      setUploadedName(file.name);
      if (!res.rows?.length) {
        showToast('warning', 'Tidak ada baris nilai valid yang terisi pada file Excel.');
      } else {
        showToast('success', `File "${file.name}" terbaca (${res.rows.length} peserta, ${res.mappedColumns} kolom sub-indikator).`);
      }
    } catch (err) {
      setParsedRows([]);
      setParseWarnings([]);
      setUploadedName('');
      showToast('error', err?.message || 'Gagal membaca file Excel penilaian RPL.');
    }
  };

  const handleSaveBatch = async () => {
    if (!parsedRows.length || !isRubrikFixed) return;
    setSaving(true);
    try {
      const CHUNK_SIZE = 200;
      const totalRows = parsedRows.length;
      const totalChunks = Math.ceil(totalRows / CHUNK_SIZE);
      let inserted = 0;
      let updated = 0;
      let skipped = 0;

      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const chunk = parsedRows.slice(start, start + CHUNK_SIZE);
        setProgress({
          current: i + 1,
          totalChunks,
          processed: start,
          totalRows,
        });
        const res = await callApi('rpl.importScoresBatch', {
          rows: chunk.map((r) => ({
            noAkun: r.noAkun,
            staffId: r.staffId,
            scores: r.scores,
          })),
          isChunk: totalChunks > 1,
          isFinalChunk: i === totalChunks - 1,
          totalRows,
        });
        if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan batch nilai RPL.');
        inserted += Number(res.data?.inserted || 0);
        updated += Number(res.data?.updated || 0);
        skipped += Number(res.data?.skipped || 0);
      }

      invalidateMonitoringCache();
      setParsedRows([]);
      setParseWarnings([]);
      setUploadedName('');
      setProgress(null);
      showToast(
        'success',
        `Input massal selesai: ${inserted} nilai baru, ${updated} diperbarui${skipped ? `, ${skipped} dilewati` : ''}.`
      );
      onRefresh?.();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan nilai massal RPL.');
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* 3-Step Readiness Checklist */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className={`p-4 border-2 ${hasAssessors ? 'border-emerald-200 bg-emerald-50/40' : 'border-amber-200 bg-amber-50/40'}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${hasAssessors ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Langkah 1</p>
                <p className="text-sm font-extrabold text-slate-900">Akun Penilai RPL</p>
              </div>
            </div>
            <Badge tone={hasAssessors ? 'success' : 'warning'}>
              {hasAssessors ? `${activeAssessors.length} Aktif` : 'Belum Ada'}
            </Badge>
          </div>
          <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
            {hasAssessors
              ? 'ID Penilai unik siap digunakan pada template plotting dan input nilai massal.'
              : 'Buat akun khusus Penilai RPL berstatus Aktif terlebih dahulu agar ID Penilai tidak ganda.'}
          </p>
          {onNavigateRoute && (
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-full"
              icon={ArrowRight}
              onClick={() => onNavigateRoute('/admin/staff')}
            >
              Buka Akun &amp; Petugas
            </Button>
          )}
        </Card>

        <Card className={`p-4 border-2 ${hasPlotting ? 'border-emerald-200 bg-emerald-50/40' : 'border-amber-200 bg-amber-50/40'}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${hasPlotting ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Langkah 2</p>
                <p className="text-sm font-extrabold text-slate-900">Plotting Penilai RPL</p>
              </div>
            </div>
            <Badge tone={hasPlotting ? 'success' : 'warning'}>
              {plottedCount}/{activePeserta.length} Diplot
            </Badge>
          </div>
          <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
            {hasPlotting
              ? 'Plotting peserta sudah terisi dan ID Penilai otomatis terbawa ke template nilai.'
              : 'Lakukan plotting peserta ke ID Penilai terlebih dahulu sebelum input nilai massal.'}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full"
            icon={ArrowRight}
            onClick={() => onNavigateTab?.('plotting')}
          >
            Buka Data &amp; Plotting
          </Button>
        </Card>

        <Card className={`p-4 border-2 ${isRubrikFixed ? 'border-emerald-200 bg-emerald-50/40' : 'border-red-200 bg-red-50/40'}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isRubrikFixed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                {isRubrikFixed ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Langkah 3 (Wajib)</p>
                <p className="text-sm font-extrabold text-slate-900">Fixasi Rubrik RPL</p>
              </div>
            </div>
            <Badge tone={isRubrikFixed ? 'success' : 'danger'}>
              {isRubrikFixed ? `v${rubrik?.fixedVersion || 1} Fixed` : 'Terkunci'}
            </Badge>
          </div>
          <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
            {isRubrikFixed
              ? `Rubrik difiksasi${rubrik?.fixedAt ? ` (${formatWibDateTime(rubrik.fixedAt)})` : ''}. Template & upload nilai aktif.`
              : 'Template Excel nilai tidak dapat diunduh maupun diunggah sebelum rubrik difiksasi.'}
          </p>
          <Button
            variant={isRubrikFixed ? 'outline' : 'primary'}
            size="sm"
            className="mt-3 w-full"
            icon={ArrowRight}
            onClick={() => onNavigateTab?.('rubrik')}
          >
            {isRubrikFixed ? 'Lihat Rubrik RPL' : 'Fixasi Rubrik Sekarang'}
          </Button>
        </Card>
      </div>

      {/* Gating Banners */}
      {!isRubrikFixed && (
        <StatusBanner tone="danger" title="Template & Upload Nilai Massal Dikunci — Rubrik Belum Difiksasi">
          Sesuai aturan konsistensi nilai, template Excel (<code>No. Akun | ID Penilai | Indikator &amp; Sub-Indikator | Nilai Akhir</code>) baru tersedia setelah Admin menekan tombol <strong>Fixasi Rubrik</strong> pada menu <strong>Rubrik &amp; Redaksi Nilai</strong>.
        </StatusBanner>
      )}

      {isRubrikFixed && !hasAssessors && (
        <StatusBanner tone="warning" title="Belum Ada Akun Penilai RPL Aktif">
          Buat minimal 1 akun khusus <strong>Penilai RPL</strong> berstatus <strong>Aktif</strong> di menu <strong>Akun &amp; Petugas</strong> agar dropdown <code>ID Penilai</code> pada template Excel tersedia.
        </StatusBanner>
      )}

      {isRubrikFixed && hasAssessors && !hasPlotting && (
        <StatusBanner tone="warning" title="Disarankan Melakukan Plotting Penilai Terlebih Dahulu">
          Saat ini belum ada peserta yang diplot ke Penilai RPL. Anda tetap dapat mengunduh template, namun sangat disarankan menyelesaikan plotting terlebih dahulu di menu <strong>Data &amp; Plotting RPL</strong> agar kolom <code>ID Penilai</code> terisi otomatis.
        </StatusBanner>
      )}

      {/* Action Card */}
      <Card
        title="Import, Export & Upload Penilaian RPL Massal (.xlsx)"
        icon={FileSpreadsheet}
        accent="cyan"
        headerRight={
          <Badge tone="info">
            {scoredCount} / {activePeserta.length} Peserta Sudah Dinilai
          </Badge>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                disabled={!canUseMassExcel}
                onClick={handleDownloadTemplate}
              >
                Unduh Template Nilai (.xlsx)
              </Button>
              <Button
                variant="emerald"
                size="sm"
                icon={Download}
                disabled={!isRubrikFixed}
                onClick={handleExportScores}
              >
                Export Nilai RPL (.xlsx)
              </Button>
            </div>

            <label
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm ${
                canUseMassExcel
                  ? 'ppg-btn-theme cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload File Nilai (.xlsx)
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                disabled={!canUseMassExcel}
                onChange={handleFileChange}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1">
              <p className="font-bold text-blue-950">Struktur File Excel (2 Baris Header Merge):</p>
              <p className="text-blue-900 leading-relaxed">
                <code>No. Akun</code> | <code>ID Penilai</code> |{' '}
                {comps.map((c) => c.label).join(' | ')} (masing-masing ter-merge dengan{' '}
                <strong>{comps[0]?.subIndikator?.length || 3} sub-indikator</strong>) |{' '}
                <code>Nilai Akhir</code> (rata-rata otomatis rumus Excel) | <code>Rata-Rata Akhir</code>.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
              <p className="font-bold text-amber-950 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Peringatan Perubahan Rubrik:
              </p>
              <p className="text-amber-900 leading-relaxed">
                Jika Rubrik diubah setelah difiksasi, <strong>seluruh nilai RPL yang sudah tersimpan akan dikosongkan otomatis oleh sistem</strong> untuk menjaga kesesuaian indikator.
              </p>
            </div>
          </div>

          {progress && (
            <div className="p-3.5 rounded-xl bg-cyan-50 border border-cyan-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-cyan-950">
                <span>Menyimpan batch {progress.current} / {progress.totalChunks}...</span>
                <span>{progress.processed} / {progress.totalRows} peserta</span>
              </div>
              <div className="h-2.5 bg-cyan-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-600 transition-all"
                  style={{ width: `${Math.round((progress.processed / Math.max(1, progress.totalRows)) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Preview Table */}
      {parsedRows.length > 0 && (
        <Card
          title={`Pratinjau File Upload: ${uploadedName}`}
          headerRight={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setParsedRows([]);
                  setParseWarnings([]);
                  setUploadedName('');
                }}
              >
                Batal
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Save}
                loading={saving}
                onClick={handleSaveBatch}
              >
                Simpan {parsedRows.length} Nilai ke Database
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            {parseWarnings.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1 max-h-28 overflow-y-auto">
                <p className="font-bold">Catatan Validasi ({parseWarnings.length}):</p>
                {parseWarnings.slice(0, 10).map((w, idx) => (
                  <p key={idx}>• {w}</p>
                ))}
              </div>
            )}

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase sticky top-0">
                    <tr>
                      <th className="px-3 py-2.5">No. Akun</th>
                      <th className="px-3 py-2.5">Nama Peserta</th>
                      <th className="px-3 py-2.5">ID Penilai</th>
                      {comps.map((c) => (
                        <th key={c.key} className="px-3 py-2.5 text-center whitespace-nowrap">
                          {c.label}
                        </th>
                      ))}
                      <th className="px-3 py-2.5 text-center">Rata-Rata</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.slice(0, 50).map((row) => {
                      const pObj = pesertaByAkun.get(row.noAkun);
                      const stObj = row.staffId ? staffById.get(row.staffId.toLowerCase()) : null;
                      return (
                        <tr key={row.noAkun} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-mono font-semibold">{row.noAkun}</td>
                          <td className="px-3 py-2 font-semibold text-slate-900">
                            {pObj?.laporDiri?.namaLengkap || pObj?.nama || '-'}
                          </td>
                          <td className="px-3 py-2">
                            {row.staffId ? (
                              <span className="font-mono text-cyan-800 font-bold">
                                {row.staffId}
                                {stObj ? ` (${stObj.nama})` : ''}
                              </span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          {comps.map((c) => {
                            const val = row.scores?.[c.key]?.nilai;
                            return (
                              <td key={c.key} className="px-3 py-2 text-center font-mono">
                                {val !== undefined && val !== '' ? Number(val).toFixed(2) : '-'}
                              </td>
                            );
                          })}
                          <td className="px-3 py-2 text-center">
                            <Badge tone="purple" icon={Award}>
                              {row.rataRata.toFixed(2)}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {parsedRows.length > 50 && (
                <p className="text-[11px] text-slate-500 px-3 py-2 bg-slate-50 border-t border-slate-100">
                  Menampilkan 50 baris pertama dari {parsedRows.length} baris. Seluruh {parsedRows.length} baris akan disimpan.
                </p>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
