import React, { useMemo, useState } from 'react';
import { CheckCircle2, Layers, Sparkles, Users, Zap } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import StatusBanner from '../ui/StatusBanner';
import { FormField, Select } from '../ui/Input';

function normText(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Modal Plotting Cepat untuk Penilai RPL dan Verifikator Pra UKIN:
 * 1) Otomatis sesuai Kelas & Wali Kelas masing-masing (1 klik)
 * 2) Manual per Kelas -> pilih 1 Penilai/Verifikator untuk seluruh peserta aktif kelas tsb
 */
export default function QuickPlotModal({
  open,
  onClose,
  type = 'rpl', // 'rpl' | 'ukin'
  peserta = [],
  staff = [],
  onSuccess,
}) {
  const { showToast } = useToast();
  const isRpl = type === 'rpl';
  const targetField = isRpl ? 'verifikatorRpl' : 'verifikatorUkin';
  const requiredPerm = isRpl ? 'penilaian_rpl' : 'verifikasi_pra_ukin';
  const moduleLabel = isRpl ? 'Penilai RPL' : 'Verifikator Pra UKIN';

  const [mode, setMode] = useState('auto'); // 'auto' | 'per-kelas'
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [autoGrantPerm, setAutoGrantPerm] = useState(true);
  const [manualKelas, setManualKelas] = useState('');
  const [manualStaffId, setManualStaffId] = useState('');
  const [applying, setApplying] = useState(false);

  const activePeserta = useMemo(
    () => (peserta || []).filter((p) => p.statusAktif !== 'Non-Aktif'),
    [peserta]
  );

  const candidateStaff = useMemo(
    () =>
      (staff || []).filter(
        (s) => s.role !== 'admin' && s.statusAkun === 'Aktif'
      ),
    [staff]
  );

  const staffById = useMemo(() => {
    const m = {};
    (staff || []).forEach((s) => {
      m[s.staffId] = s;
    });
    return m;
  }, [staff]);

  const classPlan = useMemo(() => {
    const grouped = new Map();
    activePeserta.forEach((p) => {
      const k = String(p.kelas || '').trim() || 'Belum Diplot';
      if (!grouped.has(k)) {
        grouped.set(k, {
          kelas: k,
          peserta: [],
          walasNameHint: '',
        });
      }
      const entry = grouped.get(k);
      entry.peserta.push(p);
      if (!entry.walasNameHint && p.waliKelas && p.waliKelas !== '-') {
        entry.walasNameHint = String(p.waliKelas).trim();
      }
    });

    const rows = Array.from(grouped.values()).map((g) => {
      const kNorm = normText(g.kelas);
      const wNorm = normText(g.walasNameHint);

      // Prioritas 1: staf aktif dengan kelasBinaan cocok & sudah punya izin terkait
      let matched =
        candidateStaff.find(
          (s) =>
            kNorm &&
            kNorm !== 'belum diplot' &&
            normText(s.kelasBinaan) === kNorm &&
            Array.isArray(s.permissions) &&
            s.permissions.includes(requiredPerm)
        ) ||
        // Prioritas 2: staf aktif dengan kelasBinaan cocok (tanpa memandang izin)
        candidateStaff.find(
          (s) => kNorm && kNorm !== 'belum diplot' && normText(s.kelasBinaan) === kNorm
        ) ||
        // Prioritas 3: nama staf aktif cocok dengan nama Wali Kelas di Data_Peserta
        (wNorm
          ? candidateStaff.find((s) => normText(s.nama) === wNorm)
          : null) ||
        null;

      const alreadyPlotted = g.peserta.filter((p) => Boolean(p[targetField])).length;
      const toPlotCount = matched
        ? g.peserta.filter((p) => overwriteExisting || !p[targetField]).length
        : 0;
      const hasPerm = matched
        ? Array.isArray(matched.permissions) && matched.permissions.includes(requiredPerm)
        : false;

      return {
        kelas: g.kelas,
        total: g.peserta.length,
        peserta: g.peserta,
        alreadyPlotted,
        matched,
        hasPerm,
        toPlotCount,
      };
    });

    return rows.sort((a, b) => a.kelas.localeCompare(b.kelas, 'id', { numeric: true }));
  }, [activePeserta, candidateStaff, requiredPerm, targetField, overwriteExisting]);

  const autoSummary = useMemo(() => {
    let totalToPlot = 0;
    let matchedClasses = 0;
    let missingPermStaffIds = new Set();
    classPlan.forEach((c) => {
      if (c.matched) {
        matchedClasses++;
        totalToPlot += c.toPlotCount;
        if (!c.hasPerm) missingPermStaffIds.add(c.matched.staffId);
      }
    });
    return {
      totalClasses: classPlan.length,
      matchedClasses,
      totalToPlot,
      missingPermCount: missingPermStaffIds.size,
      missingPermStaffIds: Array.from(missingPermStaffIds),
    };
  }, [classPlan]);

  const selectedKelasObj = useMemo(
    () => classPlan.find((c) => c.kelas === manualKelas) || null,
    [classPlan, manualKelas]
  );

  const runPlottingBatch = async (plotRows, staffIdsNeedingPerm = []) => {
    if (!plotRows.length) {
      showToast('warning', 'Tidak ada peserta yang perlu diperbarui plotting-nya.');
      return;
    }
    setApplying(true);
    try {
      // Berikan izin tugas otomatis jika diaktifkan agar penilai/walas langsung bisa mengakses menu
      if (autoGrantPerm && staffIdsNeedingPerm.length > 0) {
        const staffPayload = staffIdsNeedingPerm
          .map((sid) => staffById[sid])
          .filter(Boolean)
          .map((s) => ({
            staffId: s.staffId,
            username: s.username,
            password: '',
            nama: s.nama,
            role: s.role,
            statusAkun: s.statusAkun || 'Aktif',
            kelasBinaan: s.kelasBinaan || 'ALL',
            scopeBidang: s.scopeBidang || 'ALL',
            permissions: Array.from(new Set([...(Array.isArray(s.permissions) ? s.permissions : []), requiredPerm])),
          }));
        if (staffPayload.length > 0) {
          await callApi('admin.importStaffBatch', { rows: staffPayload });
        }
      }

      const chunkSize = 400;
      let totalUpdated = 0;
      for (let i = 0; i < plotRows.length; i += chunkSize) {
        const chunk = plotRows.slice(i, i + chunkSize);
        const isFinalChunk = i + chunkSize >= plotRows.length;
        const res = await callApi('admin.importPlottingBatch', {
          rows: chunk,
          isChunk: plotRows.length > chunkSize,
          isFinalChunk,
          totalRows: plotRows.length,
        });
        if (!res?.ok) throw new Error(res?.message || 'Gagal menerapkan plotting cepat.');
        totalUpdated += Number(res.data?.updated || chunk.length);
      }

      showToast(
        'success',
        `Plotting cepat ${moduleLabel} selesai: ${totalUpdated} peserta aktif berhasil diplot.`
      );
      await onSuccess?.();
      onClose?.();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menjalankan plotting cepat.');
    } finally {
      setApplying(false);
    }
  };

  const handleApplyAuto = () => {
    const plotRows = [];
    classPlan.forEach((c) => {
      if (!c.matched) return;
      c.peserta.forEach((p) => {
        if (!overwriteExisting && p[targetField]) return;
        plotRows.push({
          noAkun: p.noAkun,
          [targetField]: c.matched.staffId,
        });
      });
    });
    runPlottingBatch(plotRows, autoSummary.missingPermStaffIds);
  };

  const handleApplyManual = () => {
    if (!manualKelas || !manualStaffId) {
      showToast('error', `Pilih Kelas dan ${moduleLabel} terlebih dahulu.`);
      return;
    }
    const targetList =
      manualKelas === '__ALL__'
        ? activePeserta
        : (selectedKelasObj?.peserta || []);
    const plotRows = targetList
      .filter((p) => overwriteExisting || !p[targetField])
      .map((p) => ({
        noAkun: p.noAkun,
        [targetField]: manualStaffId,
      }));
    const targetStaff = staffById[manualStaffId];
    const needsPerm =
      targetStaff && !(Array.isArray(targetStaff.permissions) && targetStaff.permissions.includes(requiredPerm))
        ? [manualStaffId]
        : [];
    runPlottingBatch(plotRows, needsPerm);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Plotting Cepat ${moduleLabel}`}
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={applying}>
            Batal
          </Button>
          {mode === 'auto' ? (
            <Button
              variant="primary"
              icon={Zap}
              loading={applying}
              disabled={autoSummary.totalToPlot === 0}
              onClick={handleApplyAuto}
            >
              Terapkan ke {autoSummary.totalToPlot} Peserta ({autoSummary.matchedClasses} Kelas)
            </Button>
          ) : (
            <Button
              variant="primary"
              icon={CheckCircle2}
              loading={applying}
              disabled={!manualKelas || !manualStaffId}
              onClick={handleApplyManual}
            >
              Terapkan Plotting Kelas Terpilih
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="inline-flex flex-wrap p-1 bg-slate-100 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setMode('auto')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition ${
              mode === 'auto' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Otomatis Sesuai Kelas &amp; Wali Kelas
          </button>
          <button
            type="button"
            onClick={() => setMode('per-kelas')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition ${
              mode === 'per-kelas' ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Manual Per Kelas
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={overwriteExisting}
              onChange={(e) => setOverwriteExisting(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            <span>Timpa plotting peserta yang sudah terisi sebelumnya</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={autoGrantPerm}
              onChange={(e) => setAutoGrantPerm(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            <span>Otomatis aktifkan izin <code>{requiredPerm}</code> pada akun yang diplot</span>
          </label>
        </div>

        {mode === 'auto' ? (
          <div className="space-y-3">
            <StatusBanner tone="info" title="Cara Kerja Plotting Otomatis">
              Sistem mencocokkan setiap kelas aktif dengan akun Wali Kelas/staf aktif berdasarkan <strong>Kelas Binaan</strong> atau kecocokan <strong>Nama Wali Kelas</strong> di data peserta. Hanya peserta berstatus <strong>Aktif</strong> yang diplot.
            </StatusBanner>

            <div className="border border-slate-200 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase sticky top-0">
                  <tr>
                    <th className="px-3.5 py-2.5">Kelas</th>
                    <th className="px-3.5 py-2.5 text-center">Aktif</th>
                    <th className="px-3.5 py-2.5 text-center">Sudah Plot</th>
                    <th className="px-3.5 py-2.5">Wali Kelas / Penilai Cocok</th>
                    <th className="px-3.5 py-2.5 text-center">Akan Diplot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classPlan.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                        Belum ada data kelas peserta aktif.
                      </td>
                    </tr>
                  ) : (
                    classPlan.map((c) => (
                      <tr key={c.kelas} className="hover:bg-slate-50">
                        <td className="px-3.5 py-2.5 font-bold text-slate-900">{c.kelas}</td>
                        <td className="px-3.5 py-2.5 text-center font-mono">{c.total}</td>
                        <td className="px-3.5 py-2.5 text-center font-mono text-slate-600">{c.alreadyPlotted}</td>
                        <td className="px-3.5 py-2.5">
                          {c.matched ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-slate-800">{c.matched.nama}</span>
                              {!c.hasPerm && (
                                <Badge tone="warning">
                                  {autoGrantPerm ? `+Izin ${requiredPerm}` : 'Belum Ada Izin'}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <Badge tone="danger">Tidak Ditemukan Akun Cocok</Badge>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-center">
                          <Badge tone={c.toPlotCount > 0 ? 'success' : 'neutral'}>
                            {c.toPlotCount} peserta
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField label="Pilih Kelas Target" required>
              <Select value={manualKelas} onChange={(e) => setManualKelas(e.target.value)}>
                <option value="">-- Pilih Kelas --</option>
                <option value="__ALL__">Semua Kelas ({activePeserta.length} peserta aktif)</option>
                {classPlan.map((c) => (
                  <option key={c.kelas} value={c.kelas}>
                    Kelas {c.kelas} ({c.total} peserta aktif)
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label={`Pilih ${moduleLabel}`} required>
              <Select value={manualStaffId} onChange={(e) => setManualStaffId(e.target.value)}>
                <option value="">-- Pilih Akun Staf Aktif --</option>
                {candidateStaff.map((s) => {
                  const hasP = Array.isArray(s.permissions) && s.permissions.includes(requiredPerm);
                  return (
                    <option key={s.staffId} value={s.staffId}>
                      {s.nama} ({s.kelasBinaan && s.kelasBinaan !== 'ALL' ? `Kelas ${s.kelasBinaan}` : s.role}){hasP ? '' : ` [Auto +izin]`}
                    </option>
                  );
                })}
              </Select>
            </FormField>

            {manualKelas && manualStaffId && (
              <div className="sm:col-span-2 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
                <Users className="w-4 h-4 shrink-0" />
                <span>
                  Akan memplot seluruh peserta aktif{' '}
                  <strong>{manualKelas === '__ALL__' ? 'semua kelas' : `Kelas ${manualKelas}`}</strong>{' '}
                  {overwriteExisting ? '(termasuk yang sudah diplot)' : '(hanya yang belum diplot)'} ke{' '}
                  <strong>{staffById[manualStaffId]?.nama || manualStaffId}</strong>.
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
