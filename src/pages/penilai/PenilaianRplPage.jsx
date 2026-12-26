import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FolderOpen,
  Save,
  Search,
  Users,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { downloadPenilaianRplExportXlsx } from '../../utils/excelTemplateUtils';
import { DEFAULT_RPL_SUB_INDIKATOR, getRplAssessmentProgress, hasAnyKelasInPeserta, hasRealKelas, normalizeLptkSharedTable } from '../../utils/rplUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import PageTransition from '../../components/ui/PageTransition';
import { FormField, Input, Textarea } from '../../components/ui/Input';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';

export default function PenilaianRplPage() {
  const { role } = useAuth();
  const { bootstrap } = useConfig();
  const { showToast } = useToast();
  const { peserta } = useMonitoringData({ intervalMs: 0, enabled: role === 'admin' });

  const activeRubrikType = bootstrap?.settings?.rplActiveRubrikType === 'pusat' ? 'pusat' : 'lptk';
  const isPusat = activeRubrikType === 'pusat';

  const [list, setList] = useState([]);
  const [rubrik, setRubrik] = useState(null);
  const [rubrikPusat, setRubrikPusat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [scores, setScores] = useState({});
  const [catatanAkhir, setCatatanAkhir] = useState('');
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [listRes, rubRes, pusatRes] = await Promise.all([
        callApi('rpl.listForAssessor', { rubrikType: activeRubrikType }),
        callApi('rpl.getRubrik'),
        callApi('rpl.getRubrikPusat'),
      ]);
      if (listRes?.ok && Array.isArray(listRes.data)) setList(listRes.data);
      if (rubRes?.ok && rubRes.data) setRubrik(rubRes.data);
      if (pusatRes?.ok && pusatRes.data) setRubrikPusat(pusatRes.data);
    } catch (err) {
      if (!silent) showToast('error', err?.message || 'Gagal memuat daftar penilaian RPL.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showToast, activeRubrikType]);

  useEffect(() => {
    loadData();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadData({ silent: true });
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [loadData]);

  const hasAnyKelas = useMemo(
    () => hasAnyKelasInPeserta(list) || hasAnyKelasInPeserta(peserta),
    [list, peserta]
  );

  const stats = useMemo(() => {
    const total = list.length;
    const done = list.filter((x) => getRplAssessmentProgress(x.rpl, x.assessment, rubrik).pct === 100).length;
    const partial = list.filter((x) => {
      const pct = getRplAssessmentProgress(x.rpl, x.assessment, rubrik).pct;
      return pct > 0 && pct < 100;
    }).length;
    return { total, done, partial, pending: total - done - partial };
  }, [list, rubrik]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((r) => {
      if (!q) return true;
      return `${r.noAkun} ${r.nim || ''} ${r.namaLaporDiri || r.nama} ${r.mapel} ${hasRealKelas(r.kelas) ? r.kelas : ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [list, query]);

  const openAssessModal = (row) => {
    setSelected(row);
    const existingScores = row.assessment?.scores || {};
    const init = {};
    if (isPusat) {
      (rubrikPusat?.rows || []).forEach((rd) => {
        const ex = existingScores[rd.key] || {};
        init[rd.key] = {
          nilai: ex.nilai ?? '',
          bobot: ex.bobot ?? '',
          colId: ex.colId || '',
          catatan: ex.catatan || '',
        };
      });
    } else {
      (rubrik?.komponen || []).forEach((comp) => {
        const existingEntry = existingScores[comp.key] || {};
        const subs = Array.isArray(comp.subIndikator) && comp.subIndikator.length ? comp.subIndikator : DEFAULT_RPL_SUB_INDIKATOR;
        const subScoresInit = {};
        subs.forEach((s) => {
          subScoresInit[s] = existingEntry.subScores?.[s] ?? '';
        });
        init[comp.key] = {
          nilai: existingEntry.nilai ?? '',
          label: existingEntry.label || '',
          catatan: existingEntry.catatan || '',
          subScores: subScoresInit,
        };
      });
    }
    setScores(init);
    setCatatanAkhir(row.assessment?.catatanAkhir || '');
  };

  const livePusatStats = useMemo(() => {
    if (!isPusat) return { assessedCount: 0, total: 0, pct: 0, rataRata: 0, bobotAvg: 0 };
    const rowsDef = Array.isArray(rubrikPusat?.rows) ? rubrikPusat.rows : [];
    const total = rowsDef.length;
    let cnt = 0; let sumSkor = 0; let sumBobot = 0; let bCnt = 0;
    rowsDef.forEach((rd) => {
      const e = scores[rd.key];
      if (e && e.nilai !== '' && e.nilai !== null && e.nilai !== undefined && Number.isFinite(Number(e.nilai))) {
        cnt++;
        sumSkor += Number(e.nilai);
        const bv = Number(String(e.bobot ?? '').replace(',', '.'));
        if (Number.isFinite(bv)) { sumBobot += bv; bCnt++; }
      }
    });
    return {
      assessedCount: cnt,
      total,
      pct: total > 0 ? Math.min(100, Math.round((cnt / total) * 100)) : 0,
      rataRata: cnt > 0 ? Number((sumSkor / cnt).toFixed(2)) : 0,
      bobotAvg: bCnt > 0 ? Number((sumBobot / bCnt).toFixed(2)) : 0,
    };
  }, [isPusat, rubrikPusat, scores]);

  const liveProgress = useMemo(
    () => (isPusat ? livePusatStats : getRplAssessmentProgress({ filled: true }, { scores }, rubrik)),
    [isPusat, livePusatStats, rubrik, scores]
  );
  const liveRataRata = liveProgress.rataRata;

  const isReadOnlyAdmin = role === 'admin';

  const handleSave = async () => {
    if (isReadOnlyAdmin) return;
    if (liveProgress.assessedCount === 0) {
      showToast('error', 'Harap isi minimal 1 komponen rubrik RPL untuk menyimpan progres penilaian.');
      return;
    }
    setSaving(true);
    try {
      const res = await callApi('rpl.saveAssessment', {
        rubrikType: activeRubrikType,
        noAkun: selected.noAkun,
        nama: selected.nama,
        scores,
        rataRata: Number(liveRataRata.toFixed(2)),
        catatanAkhir,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan penilaian.');
      showToast(
        'success',
        `Penilaian RPL ${isPusat ? '(Pusat)' : '(LPTK)'} ${selected.nama} disimpan (${liveProgress.assessedCount}/${liveProgress.total} • ${liveProgress.pct}%, Rata-rata: ${liveRataRata.toFixed(1)}).`
      );
      setSelected(null);
      loadData();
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
            {isReadOnlyAdmin ? 'Live Hasil Penilaian RPL (Hanya-Baca)' : 'Laman Penilaian Portofolio RPL'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {isReadOnlyAdmin
              ? 'Monitoring live hasil penilaian oleh Penilai RPL. Admin tidak berhak mengisi/mengubah nilai; kelola rubrik & plotting di menu RPL.'
              : 'Daftar peserta yang diplot kepada Anda beserta folder Drive & rubrik penilaian dari Admin.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isPusat ? 'purple' : 'info'}>
            Rubrik Aktif: {isPusat ? 'Pusat (Panitia Nasional)' : 'LPTK (UIN)'}
          </Badge>
          <Button
            variant="emerald"
            size="sm"
            icon={Download}
            disabled={!filtered.length}
            onClick={async () => {
              const total = await downloadPenilaianRplExportXlsx(filtered, peserta, rubrik);
              showToast('success', `Export Nilai RPL (.xlsx) diunduh (${total} peserta).`);
            }}
          >
            Export Nilai RPL (.xlsx)
          </Button>
        </div>
      </div>

      {isPusat ? (
        rubrikPusat && (
          <StatusBanner tone="info" title={rubrikPusat.judul || 'Rubrik RPL Panitia Nasional (Pusat)'}>
            {rubrikPusat.deskripsi || 'Pilih skor bulat pada tabel matriks rubrik Panitia Nasional saat menilai setiap mata kuliah RPL.'}
          </StatusBanner>
        )
      ) : (
        rubrik && (
          <StatusBanner tone="info" title={rubrik.judul}>
            {rubrik.deskripsi}
          </StatusBanner>
        )
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Peserta Diplot</p><p className="text-xl font-extrabold text-slate-900">{stats.total}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Sudah Dinilai</p><p className="text-xl font-extrabold text-emerald-700">{stats.done}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Menunggu Penilaian</p><p className="text-xl font-extrabold text-amber-700">{stats.pending}</p></div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, no akun, kelas, atau mapel..."
            className="pl-9"
          />
        </div>
      </Card>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">No</th>
                <th className="px-4 py-3">Nomor Akun, NIM &amp; Nama Lengkap</th>
                {hasAnyKelas && <th className="px-4 py-3">Kelas</th>}
                <th className="px-4 py-3">Folder Drive RPL (Sesuai Judul)</th>
                <th className="px-4 py-3">Status Penilaian (5 Aspek)</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={hasAnyKelas ? 6 : 5} className="px-4 py-8 text-center text-slate-500">Memuat peserta penilaian RPL...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={hasAnyKelas ? 6 : 5} className="px-4 py-8 text-center text-slate-500">Belum ada peserta RPL yang diplot kepada Anda.</td></tr>
              ) : (
                filtered.map((row, idx) => {
                  const prog = getRplAssessmentProgress(row.rpl, row.assessment, rubrik);
                  const displayName = row.namaLaporDiri || row.nama;
                  return (
                    <tr key={row.noAkun} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{displayName}</p>
                        <p className="font-mono text-slate-500">
                          Akun: {row.noAkun} • NIM: {row.nim && row.nim !== '-' ? row.nim : '-'}
                        </p>
                        <p className="text-[11px] font-semibold text-blue-700 mt-0.5">{row.mapel || '-'}</p>
                      </td>
                      {hasAnyKelas && (
                        <td className="px-4 py-3">
                          {hasRealKelas(row.kelas) ? <Badge tone="info">{row.kelas}</Badge> : <span className="text-slate-400">-</span>}
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(rubrik?.komponen || []).map((comp) => (
                            <Button
                              key={comp.key}
                              variant="outline"
                              size="sm"
                              icon={FolderOpen}
                              disabled={!row.rpl?.[comp.key]}
                              onClick={() =>
                                setPreview({
                                  open: true,
                                  url: row.rpl[comp.key],
                                  title: `${comp.judul} — ${displayName}`,
                                })
                              }
                            >
                              {comp.judul}
                            </Button>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 min-w-[175px] space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone={prog.pct === 100 ? 'success' : prog.pct > 0 ? 'info' : 'warning'}>
                            {prog.assessedCount}/{prog.total} ({prog.pct}%)
                          </Badge>
                          {prog.assessedCount > 0 && (
                            <Badge tone="purple" icon={Award}>
                              {prog.rataRata.toFixed(1)}
                            </Badge>
                          )}
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              prog.pct === 100 ? 'bg-emerald-500' : prog.pct > 0 ? 'bg-cyan-500' : 'bg-slate-200'
                            }`}
                            style={{ width: `${prog.pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Button variant={isReadOnlyAdmin ? 'outline' : 'cyan'} size="sm" icon={ClipboardCheck} onClick={() => openAssessModal(row)}>
                          {isReadOnlyAdmin ? 'Lihat Live Nilai' : prog.assessedCount > 0 ? 'Edit Nilai' : 'Nilai RPL'}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Penilaian Rubrik Dinamis */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Lembar Penilaian Rubrik RPL ${isPusat ? '(Pusat)' : '(LPTK)'}`}
        subtitle={
          selected
            ? `${selected.namaLaporDiri || selected.nama} • Akun: ${selected.noAkun}${selected.nim && selected.nim !== '-' ? ` • NIM: ${selected.nim}` : ''} • ${selected.mapel}`
            : ''
        }
        size="xl"
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone={liveProgress.pct === 100 ? 'success' : 'info'}>
                Progres: {liveProgress.assessedCount}/{liveProgress.total} ({liveProgress.pct}%)
              </Badge>
              <span className="text-xs font-bold text-slate-500">Rata-rata Skor:</span>
              <Badge tone="purple" className="text-sm">{liveRataRata.toFixed(1)}</Badge>
              {isPusat && (
                <>
                  <span className="text-xs font-bold text-slate-500">Bobot:</span>
                  <Badge tone="success" className="text-sm">{livePusatStats.bobotAvg.toFixed(2)}</Badge>
                </>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setSelected(null)}>
                {isReadOnlyAdmin ? 'Tutup' : 'Batal'}
              </Button>
              {!isReadOnlyAdmin && (
                <Button variant="primary" icon={Save} loading={saving} onClick={handleSave}>
                  Simpan Nilai RPL
                </Button>
              )}
            </div>
          </div>
        }
      >
        {selected && isPusat && rubrikPusat && (
          <div className="space-y-4">
            <div className="border border-slate-300 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs min-w-[820px]">
                  <thead>
                    <tr>
                      <th rowSpan={3} className="border border-slate-300 bg-slate-50 px-3 py-2 text-center font-extrabold text-slate-900 align-middle w-[190px]">
                        Mata kuliah RPL
                      </th>
                      <th className="border border-slate-300 bg-[#3B2F63] text-white px-2 py-1.5 text-center font-bold w-[82px]">Skor</th>
                      {(rubrikPusat.columns || []).map((col) => (
                        <th key={col.id} className="border border-slate-300 bg-[#3B2F63] text-white px-2 py-1.5 text-center font-extrabold">
                          {col.skor || '-'}
                        </th>
                      ))}
                    </tr>
                    <tr>
                      <th className="border border-slate-300 bg-slate-100 text-slate-800 px-2 py-1 text-center font-bold">Bobot</th>
                      {(rubrikPusat.columns || []).map((col) => (
                        <th key={col.id} className="border border-slate-300 bg-white px-2 py-1 text-center font-semibold text-slate-800">
                          {col.bobot || '-'}
                        </th>
                      ))}
                    </tr>
                    <tr>
                      <th className="border border-slate-300 bg-slate-100 text-slate-800 px-2 py-1 text-center font-bold leading-tight">Tahun Studi (TS)</th>
                      {(rubrikPusat.columns || []).map((col) => (
                        <th key={col.id} className="border border-slate-300 bg-white px-2 py-1 text-center font-semibold text-slate-800">
                          {col.ts || '-'}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(rubrikPusat.rows || []).map((rd) => {
                      const cur = scores[rd.key] || {};
                      return (
                        <tr key={rd.key} className="align-top">
                          <td className="border border-slate-300 p-2.5 bg-slate-50/70 space-y-1.5">
                            <p className="font-extrabold text-slate-900 leading-snug">
                              {[rd.kode, rd.mataKuliah].filter(Boolean).join(' ') || rd.key}
                            </p>
                            {rd.sks && <p className="text-[11px] text-slate-600">({rd.sks})</p>}
                            <Button
                              variant="outline"
                              size="sm"
                              icon={FolderOpen}
                              disabled={!selected.rpl?.[rd.key]}
                              onClick={() =>
                                setPreview({
                                  open: true,
                                  url: selected.rpl[rd.key],
                                  title: `${rd.mataKuliah || rd.key} — ${selected.nama}`,
                                })
                              }
                            >
                              Folder Drive
                            </Button>
                            {cur.nilai !== '' && cur.nilai !== undefined && (
                              <Badge tone="purple">Skor: {cur.nilai}{cur.bobot ? ` (Bobot ${cur.bobot})` : ''}</Badge>
                            )}
                          </td>
                          <td className="border border-slate-300 px-2 py-3 text-center font-bold text-slate-700 bg-slate-50/40 align-middle">
                            Deskripsi
                          </td>
                          {(rubrikPusat.columns || []).map((col) => {
                            const isSelected = cur.colId === col.id || (col.skor !== '' && String(cur.nilai) === String(col.skor));
                            const disabledCol = isReadOnlyAdmin || col.skor === '';
                            return (
                              <td
                                key={col.id}
                                onClick={() => {
                                  if (disabledCol) return;
                                  setScores((p) => ({
                                    ...p,
                                    [rd.key]: {
                                      ...p[rd.key],
                                      nilai: Number(col.skor),
                                      bobot: col.bobot,
                                      colId: col.id,
                                    },
                                  }));
                                }}
                                className={`border border-slate-300 p-2 text-[11px] leading-snug transition ${
                                  disabledCol ? 'bg-slate-50/50 cursor-default' : 'cursor-pointer hover:bg-purple-50'
                                } ${isSelected ? 'bg-purple-100 ring-2 ring-inset ring-purple-600 font-semibold text-purple-950' : 'text-slate-700'}`}
                              >
                                {rd.deskripsi?.[col.id] || <span className="text-slate-400 italic">-</span>}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <FormField label="Catatan Akhir Penilaian RPL (opsional)">
              <Textarea
                rows={2}
                disabled={isReadOnlyAdmin}
                value={catatanAkhir}
                onChange={(e) => setCatatanAkhir(e.target.value)}
                placeholder="Ringkasan masukan penilai..."
              />
            </FormField>
          </div>
        )}

        {selected && !isPusat && rubrik && (
          <div className="space-y-4">
            {/* Quick Drive Links */}
            <div className="p-3.5 rounded-xl bg-cyan-50 border border-cyan-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-cyan-950 flex items-center gap-1.5">
                <BookOpenCheck className="w-4 h-4" /> Buka Folder Portofolio Peserta:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {rubrik.komponen.map((comp) => (
                  <Button
                    key={comp.key}
                    variant="outline"
                    size="sm"
                    icon={FolderOpen}
                    disabled={!selected.rpl?.[comp.key]}
                    onClick={() =>
                      setPreview({
                        open: true,
                        url: selected.rpl[comp.key],
                        title: `${comp.judul} — ${selected.nama}`,
                      })
                    }
                  >
                    {comp.judul}
                  </Button>
                ))}
              </div>
            </div>

            {/* Komponen Rubrik Dinamis */}
            {rubrik.komponen.map((comp, idx) => {
              const cur = scores[comp.key] || { nilai: '', label: '', catatan: '' };
              return (
                <div key={comp.key} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">
                        {idx + 1}. {comp.judul}
                      </h4>
                      <p className="text-xs text-slate-500">{comp.redaksi}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={FolderOpen}
                      disabled={!selected.rpl?.[comp.key]}
                      onClick={() =>
                        setPreview({
                          open: true,
                          url: selected.rpl[comp.key],
                          title: `${comp.judul} — ${selected.nama}`,
                        })
                      }
                    >
                      Lihat Folder
                    </Button>
                  </div>

                  {/* Opsi 2: Tabel Rubrik Bersama (1 Tabel untuk 5 RPL) */}
                  {rubrik.lptkMode === 'tabel_bersama' ? (() => {
                    const tbl = normalizeLptkSharedTable(rubrik.sharedTable);
                    return (
                      <div className="space-y-2.5">
                        <div className="border border-slate-300 rounded-xl overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-xs min-w-[680px]">
                              <thead>
                                <tr>
                                  <th className="border border-slate-300 bg-slate-100 px-3 py-2 text-center font-extrabold text-slate-900 w-[210px]">
                                    Indikator / Nilai
                                  </th>
                                  {tbl.columns.map((col) => (
                                    <th key={col.id} className="border border-slate-300 bg-slate-100 px-2.5 py-2 text-center font-extrabold text-slate-900">
                                      {col.nilai}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {tbl.rows.map((sRow) => {
                                  const selectedVal = cur.subScores?.[sRow.label];
                                  return (
                                    <tr key={sRow.id} className="align-top">
                                      <td className="border border-slate-300 p-2.5 bg-slate-50/70 font-semibold text-slate-900">
                                        {sRow.label}
                                      </td>
                                      {tbl.columns.map((col) => {
                                        const isPicked = selectedVal !== '' && selectedVal !== undefined && Number(selectedVal) === Number(col.nilai);
                                        return (
                                          <td
                                            key={col.id}
                                            onClick={() => {
                                              if (isReadOnlyAdmin || col.nilai === '' || col.nilai === undefined) return;
                                              setScores((p) => {
                                                const prevComp = p[comp.key] || { subScores: {}, catatan: '', label: '' };
                                                const nextSub = { ...(prevComp.subScores || {}), [sRow.label]: Number(col.nilai) };
                                                const nums = Object.values(nextSub)
                                                  .filter((v) => v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)))
                                                  .map((v) => Number(v));
                                                const avg = nums.length > 0 ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2)) : '';
                                                return {
                                                  ...p,
                                                  [comp.key]: {
                                                    ...prevComp,
                                                    subScores: nextSub,
                                                    nilai: avg,
                                                    label: nums.length > 0 ? 'Tabel Rubrik Bersama' : prevComp.label,
                                                  },
                                                };
                                              });
                                            }}
                                            className={`border border-slate-300 p-2 text-[11px] leading-snug transition ${
                                              isReadOnlyAdmin ? 'bg-slate-50/50 cursor-default' : 'cursor-pointer hover:bg-cyan-50'
                                            } ${isPicked ? 'bg-cyan-100 ring-2 ring-inset ring-cyan-600 font-semibold text-cyan-950' : 'text-slate-700'}`}
                                          >
                                            {sRow.deskripsi?.[col.id] || '-'}
                                          </td>
                                        );
                                      })}
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <Badge tone={cur.nilai !== '' && cur.nilai !== undefined ? 'success' : 'neutral'}>
                            Skor Rata-Rata Komponen: {cur.nilai !== '' && cur.nilai !== undefined ? Number(cur.nilai).toFixed(2) : '-'}
                          </Badge>
                          <div className="flex-1 min-w-[220px] max-w-md">
                            <Input
                              disabled={isReadOnlyAdmin}
                              value={cur.catatan}
                              onChange={(e) =>
                                setScores((p) => ({
                                  ...p,
                                  [comp.key]: { ...p[comp.key], catatan: e.target.value },
                                }))
                              }
                              placeholder="Catatan komponen (opsional)..."
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })() : (
                  <>
                  {/* Opsi 1: Pilihan Level Rubrik Per Komponen */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {comp.levels.map((lvl) => {
                      const isPicked = Number(cur.nilai) === Number(lvl.nilai) && cur.label === lvl.label;
                      return (
                        <button
                          key={`${lvl.label}-${lvl.nilai}`}
                          type="button"
                          disabled={isReadOnlyAdmin}
                          onClick={() =>
                            !isReadOnlyAdmin &&
                            setScores((p) => ({
                              ...p,
                              [comp.key]: { ...p[comp.key], nilai: lvl.nilai, label: lvl.label },
                            }))
                          }
                          className={`text-left p-2.5 rounded-xl border transition ${
                            isPicked
                              ? 'bg-cyan-50 border-cyan-500 ring-2 ring-cyan-500/20'
                              : 'bg-slate-50 border-slate-200 hover:border-cyan-300'
                          } ${isReadOnlyAdmin ? 'opacity-80 cursor-default' : ''}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-slate-900">{lvl.label}</span>
                            <Badge tone={isPicked ? 'info' : 'neutral'}>{lvl.nilai}</Badge>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 leading-snug">{lvl.deskripsi}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-[11px] font-bold text-slate-700">
                      Penilaian Sub-Indikator (otomatis dihitung rata-rata ke Skor Komponen):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {(Array.isArray(comp.subIndikator) && comp.subIndikator.length ? comp.subIndikator : DEFAULT_RPL_SUB_INDIKATOR).map((subTitle) => {
                        const subVal = cur.subScores?.[subTitle] ?? '';
                        return (
                          <FormField key={subTitle} label={subTitle}>
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              disabled={isReadOnlyAdmin}
                              value={subVal}
                              placeholder="0–100"
                              onChange={(e) => {
                                const rawVal = e.target.value;
                                setScores((p) => {
                                  const prevComp = p[comp.key] || { subScores: {}, catatan: '', label: '' };
                                  const nextSub = { ...(prevComp.subScores || {}), [subTitle]: rawVal };
                                  const nums = Object.values(nextSub)
                                    .filter((v) => v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)))
                                    .map((v) => Number(v));
                                  const avg = nums.length > 0 ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2)) : '';
                                  return {
                                    ...p,
                                    [comp.key]: {
                                      ...prevComp,
                                      subScores: nextSub,
                                      nilai: avg,
                                      label: nums.length > 0 ? 'Rubrik Sub-Indikator' : prevComp.label,
                                    },
                                  };
                                });
                              }}
                            />
                          </FormField>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <FormField label="Skor Angka (Rata-Rata)">
                      <Input
                        type="number"
                        disabled={isReadOnlyAdmin}
                        value={cur.nilai}
                        onChange={(e) =>
                          setScores((p) => ({
                            ...p,
                            [comp.key]: { ...p[comp.key], nilai: e.target.value, label: 'Custom' },
                          }))
                        }
                      />
                    </FormField>
                    <FormField label="Catatan Komponen (opsional)" className="sm:col-span-3">
                      <Input
                        disabled={isReadOnlyAdmin}
                        value={cur.catatan}
                        onChange={(e) =>
                          setScores((p) => ({
                            ...p,
                            [comp.key]: { ...p[comp.key], catatan: e.target.value },
                          }))
                        }
                        placeholder="Catatan penilai untuk folder ini..."
                      />
                    </FormField>
                  </div>
                  </>
                  )}
                </div>
              );
            })}

            <FormField label="Catatan Akhir Penilaian RPL (opsional)">
              <Textarea
                rows={2}
                disabled={isReadOnlyAdmin}
                value={catatanAkhir}
                onChange={(e) => setCatatanAkhir(e.target.value)}
                placeholder="Ringkasan masukan penilai..."
              />
            </FormField>
          </div>
        )}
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
