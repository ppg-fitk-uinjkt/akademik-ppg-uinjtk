import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { useToast } from '../../context/ToastContext';
import {
  downloadRplPusatMassScoreTemplateXlsx,
  getActiveRplAssessors,
  parseRplPusatMassScoreImportFile,
} from '../../utils/excelTemplateUtils';
import { formatWibDateTime } from '../../utils/dateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import StatusBanner from '../../components/ui/StatusBanner';

export default function RplPusatMassScoreSection({
  peserta = [],
  staff = [],
  rubrikPusat = null,
  onNavigateTab,
  onNavigateRoute,
}) {
  const { showToast } = useToast();

  const [scoresMap, setScoresMap] = useState({});
  const [parsedRows, setParsedRows] = useState([]);
  const [parseWarnings, setParseWarnings] = useState([]);
  const [uploadedName, setUploadedName] = useState('');
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(null);

  const loadScores = useCallback(async () => {
    try {
      const res = await callApi('rpl.listPusatScores');
      if (res?.ok && res.data && typeof res.data === 'object') {
        setScoresMap(res.data);
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadScores();
  }, [loadScores]);

  const activePeserta = useMemo(
    () => peserta.filter((p) => p.statusAktif !== 'Non-Aktif'),
    [peserta]
  );
  const activeAssessors = useMemo(() => getActiveRplAssessors(staff), [staff]);
  const plottedCount = useMemo(
    () => activePeserta.filter((p) => Boolean(String(p.verifikatorRpl || '').trim())).length,
    [activePeserta]
  );
  const scoredCount = useMemo(() => Object.keys(scoresMap || {}).length, [scoresMap]);

  const isFixed = Boolean(rubrikPusat?.isFixed);
  const hasAssessors = activeAssessors.length > 0;
  const hasPlotting = plottedCount > 0;
  const canUseExcel = isFixed && hasAssessors;
  const rowsDef = Array.isArray(rubrikPusat?.rows) ? rubrikPusat.rows : [];

  const pesertaByAkun = useMemo(() => {
    const map = new Map();
    activePeserta.forEach((p) => map.set(String(p.noAkun || '').trim(), p));
    return map;
  }, [activePeserta]);

  const staffById = useMemo(() => {
    const map = new Map();
    staff.forEach((s) => { if (s.staffId) map.set(String(s.staffId).trim().toLowerCase(), s); });
    return map;
  }, [staff]);

  const handleDownloadTemplate = async () => {
    if (!canUseExcel) return;
    try {
      const total = await downloadRplPusatMassScoreTemplateXlsx({
        pesertaList: activePeserta,
        staffList: staff,
        rubrikPusat,
        scoresMap,
        mode: 'template',
      });
      showToast('success', `Template Input Massal Nilai RPL (Pusat) diunduh (${total} baris).`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengunduh template.');
    }
  };

  const handleExport = async () => {
    if (!isFixed) return;
    try {
      const total = await downloadRplPusatMassScoreTemplateXlsx({
        pesertaList: activePeserta,
        staffList: staff,
        rubrikPusat,
        scoresMap,
        mode: 'export',
      });
      showToast('success', `Export Nilai RPL (Pusat) diunduh (${total} peserta aktif).`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengekspor nilai Pusat.');
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isFixed) {
      showToast('error', 'Rubrik RPL (Pusat) belum difiksasi.');
      return;
    }
    try {
      const res = await parseRplPusatMassScoreImportFile(file, rubrikPusat);
      setParsedRows(res.rows || []);
      setParseWarnings(res.warnings || []);
      setUploadedName(file.name);
      if (!res.rows?.length) {
        showToast('warning', 'Tidak ada baris nilai valid yang terbaca pada file.');
      } else {
        showToast('success', `File "${file.name}" terbaca (${res.rows.length} peserta).`);
      }
    } catch (err) {
      setParsedRows([]);
      setParseWarnings([]);
      setUploadedName('');
      showToast('error', err?.message || 'Gagal membaca file Excel.');
    }
  };

  const handleSaveBatch = async () => {
    if (!parsedRows.length || !isFixed) return;
    setSaving(true);
    try {
      const CHUNK_SIZE = 200;
      const totalRows = parsedRows.length;
      const totalChunks = Math.ceil(totalRows / CHUNK_SIZE);
      let inserted = 0; let updated = 0; let skipped = 0;
      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const chunk = parsedRows.slice(start, start + CHUNK_SIZE);
        setProgress({ current: i + 1, totalChunks, processed: start, totalRows });
        const res = await callApi('rpl.importScoresPusatBatch', {
          rows: chunk.map((r) => ({ noAkun: r.noAkun, staffId: r.staffId, scores: r.scores })),
          isChunk: totalChunks > 1,
          isFinalChunk: i === totalChunks - 1,
          totalRows,
        });
        if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan nilai Pusat.');
        inserted += Number(res.data?.inserted || 0);
        updated += Number(res.data?.updated || 0);
        skipped += Number(res.data?.skipped || 0);
      }
      setParsedRows([]);
      setParseWarnings([]);
      setUploadedName('');
      setProgress(null);
      showToast('success', `Input massal Pusat selesai: ${inserted} baru, ${updated} diperbarui${skipped ? `, ${skipped} dilewati` : ''}.`);
      loadScores();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan batch nilai Pusat.');
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  return (
    <div className="space-y-5">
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
            <Badge tone={hasAssessors ? 'success' : 'warning'}>{hasAssessors ? `${activeAssessors.length} Aktif` : 'Belum Ada'}</Badge>
          </div>
          {onNavigateRoute && (
            <Button variant="outline" size="sm" className="mt-3 w-full" icon={ArrowRight} onClick={() => onNavigateRoute('/admin/staff')}>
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
            <Badge tone={hasPlotting ? 'success' : 'warning'}>{plottedCount}/{activePeserta.length} Diplot</Badge>
          </div>
          <Button variant="outline" size="sm" className="mt-3 w-full" icon={ArrowRight} onClick={() => onNavigateTab?.('plotting')}>
            Buka Data &amp; Plotting
          </Button>
        </Card>

        <Card className={`p-4 border-2 ${isFixed ? 'border-emerald-200 bg-emerald-50/40' : 'border-red-200 bg-red-50/40'}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isFixed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                {isFixed ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Langkah 3 (Wajib)</p>
                <p className="text-sm font-extrabold text-slate-900">Fixasi Rubrik (Pusat)</p>
              </div>
            </div>
            <Badge tone={isFixed ? 'success' : 'danger'}>{isFixed ? `v${rubrikPusat?.fixedVersion || 1} Fixed` : 'Terkunci'}</Badge>
          </div>
          <p className="text-[11px] text-slate-600 mt-2">
            {isFixed && rubrikPusat?.fixedAt ? `Difiksasi: ${formatWibDateTime(rubrikPusat.fixedAt)}` : 'Wajib difiksasi sebelum template tersedia.'}
          </p>
          <Button variant={isFixed ? 'outline' : 'primary'} size="sm" className="mt-2.5 w-full" icon={ArrowRight} onClick={() => onNavigateTab?.('rubrik-pusat')}>
            {isFixed ? 'Lihat Rubrik Pusat' : 'Isi & Fixasi Rubrik Pusat'}
          </Button>
        </Card>
      </div>

      {!isFixed && (
        <StatusBanner tone="danger" title="Template & Upload Nilai Pusat Dikunci — Rubrik Pusat Belum Difiksasi">
          Buka menu <strong>Rubrik &amp; Redaksi Nilai (Pusat)</strong> untuk mengisi tabel skor bulat, bobot, TS, mata kuliah, lalu klik <strong>Fixasi Rubrik (Pusat)</strong>.
        </StatusBanner>
      )}

      <Card
        title="Import, Export & Upload Nilai RPL — Panitia Nasional (Pusat)"
        icon={FileSpreadsheet}
        accent="purple"
        headerRight={<Badge tone="info">{scoredCount} / {activePeserta.length} Peserta Dinilai (Pusat)</Badge>}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" icon={Download} disabled={!canUseExcel} onClick={handleDownloadTemplate}>
                Unduh Template Nilai Pusat (.xlsx)
              </Button>
              <Button variant="emerald" size="sm" icon={Download} disabled={!isFixed} onClick={handleExport}>
                Export Nilai Pusat (.xlsx)
              </Button>
            </div>
            <label
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm ${
                canUseExcel ? 'ppg-btn-theme cursor-pointer' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload File Nilai Pusat (.xlsx)
              <input type="file" accept=".xlsx,.xls" className="hidden" disabled={!canUseExcel} onChange={handleFileChange} />
            </label>
          </div>

          <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 text-xs text-purple-950 leading-relaxed">
            <strong>Format Excel Pusat:</strong> <code>No. Akun</code> | <code>ID Penilai</code> | Kolom Mata Kuliah RPL (dengan dropdown <strong>Skor bulat</strong> sesuai Rubrik Pusat) | <code>Rata-Rata Skor</code> (rumus otomatis) | <code>Rata-Rata Bobot</code> (rumus <code>VLOOKUP</code> otomatis). Tersimpan terpisah di sheet <code>Nilai_RPL_Pusat</code>.
          </div>

          {progress && (
            <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs font-bold text-purple-950">
              Menyimpan batch {progress.current} / {progress.totalChunks} ({progress.processed}/{progress.totalRows})...
            </div>
          )}
        </div>
      </Card>

      {parsedRows.length > 0 && (
        <Card
          title={`Pratinjau Upload Pusat: ${uploadedName}`}
          headerRight={
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => { setParsedRows([]); setParseWarnings([]); setUploadedName(''); }}>Batal</Button>
              <Button variant="primary" size="sm" icon={Save} loading={saving} onClick={handleSaveBatch}>
                Simpan {parsedRows.length} Nilai Pusat
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            {parseWarnings.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1 max-h-28 overflow-y-auto">
                <p className="font-bold flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Catatan Validasi ({parseWarnings.length}):</p>
                {parseWarnings.slice(0, 10).map((w, i) => <p key={i}>• {w}</p>)}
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
                      {rowsDef.map((r) => (
                        <th key={r.key} className="px-3 py-2.5 text-center whitespace-nowrap">
                          {r.kode || r.mataKuliah || r.key}
                        </th>
                      ))}
                      <th className="px-3 py-2.5 text-center">Rata Skor</th>
                      <th className="px-3 py-2.5 text-center">Rata Bobot</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.slice(0, 50).map((row) => {
                      const pObj = pesertaByAkun.get(row.noAkun);
                      const stObj = row.staffId ? staffById.get(row.staffId.toLowerCase()) : null;
                      return (
                        <tr key={row.noAkun} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-mono font-semibold">{row.noAkun}</td>
                          <td className="px-3 py-2 font-semibold">{pObj?.laporDiri?.namaLengkap || pObj?.nama || '-'}</td>
                          <td className="px-3 py-2 font-mono text-purple-800">{row.staffId ? `${row.staffId}${stObj ? ` (${stObj.nama})` : ''}` : '-'}</td>
                          {rowsDef.map((rd) => (
                            <td key={rd.key} className="px-3 py-2 text-center font-mono">
                              {row.scores?.[rd.key]?.nilai ?? '-'}
                            </td>
                          ))}
                          <td className="px-3 py-2 text-center"><Badge tone="info">{row.rataRata.toFixed(2)}</Badge></td>
                          <td className="px-3 py-2 text-center"><Badge tone="purple" icon={Award}>{row.bobotRataRata.toFixed(2)}</Badge></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
