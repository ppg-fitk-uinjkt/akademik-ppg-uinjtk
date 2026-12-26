import React, { useState } from 'react';
import {
  AlertTriangle,
  Lock,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatWibDateTime } from '../../utils/dateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import { FormField, Input, Textarea } from '../../components/ui/Input';

export default function RubrikPusatEditor({ rubrikPusat, setRubrikPusat, onAfterChange }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState('save');

  if (!rubrikPusat) return null;

  const columns = Array.isArray(rubrikPusat.columns) ? rubrikPusat.columns : [];
  const rows = Array.isArray(rubrikPusat.rows) ? rubrikPusat.rows : [];
  const isFixed = Boolean(rubrikPusat.isFixed);

  const updateCol = (colIdx, field, val) => {
    setRubrikPusat((prev) => {
      const next = structuredClone(prev);
      next.columns[colIdx][field] = val;
      return next;
    });
  };

  const addCol = () => {
    setRubrikPusat((prev) => {
      const next = structuredClone(prev);
      const newId = `col_${Date.now()}`;
      next.columns.push({ id: newId, skor: '', bobot: '', ts: '' });
      next.rows.forEach((r) => {
        if (!r.deskripsi) r.deskripsi = {};
        r.deskripsi[newId] = '';
      });
      return next;
    });
  };

  const removeCol = (colIdx) => {
    if (columns.length <= 1) return;
    setRubrikPusat((prev) => {
      const next = structuredClone(prev);
      const removed = next.columns.splice(colIdx, 1)[0];
      if (removed?.id) {
        next.rows.forEach((r) => {
          if (r.deskripsi) delete r.deskripsi[removed.id];
        });
      }
      return next;
    });
  };

  const updateRowField = (rowIdx, field, val) => {
    setRubrikPusat((prev) => {
      const next = structuredClone(prev);
      next.rows[rowIdx][field] = val;
      return next;
    });
  };

  const updateRowDesk = (rowIdx, colId, val) => {
    setRubrikPusat((prev) => {
      const next = structuredClone(prev);
      if (!next.rows[rowIdx].deskripsi) next.rows[rowIdx].deskripsi = {};
      next.rows[rowIdx].deskripsi[colId] = val;
      return next;
    });
  };

  const addRow = () => {
    setRubrikPusat((prev) => {
      const next = structuredClone(prev);
      const desk = {};
      (next.columns || []).forEach((c) => { desk[c.id] = ''; });
      next.rows.push({
        key: `mk_${Date.now()}`,
        kode: '',
        mataKuliah: '',
        sks: '',
        deskripsi: desk,
      });
      return next;
    });
  };

  const removeRow = (rowIdx) => {
    if (rows.length <= 1) return;
    setRubrikPusat((prev) => {
      const next = structuredClone(prev);
      next.rows.splice(rowIdx, 1);
      return next;
    });
  };

  const executeSave = async ({ action = 'save', clearScores = false } = {}) => {
    if (action === 'fix') setFixing(true);
    else setSaving(true);
    try {
      const res = await callApi('admin.saveRplRubrikPusat', {
        rubrik: rubrikPusat,
        action,
        clearScores,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan Rubrik RPL (Pusat).');
      if (res.data) setRubrikPusat(res.data);
      const cleared = Number(res.meta?.clearedScores || 0);
      if (action === 'fix') {
        showToast('success', `Rubrik RPL (Pusat) berhasil difiksasi (v${res.data?.fixedVersion || 1}).`);
      } else if (cleared > 0) {
        showToast('warning', `Rubrik Pusat diubah setelah fixasi. ${cleared} nilai Pusat dikosongkan otomatis (nilai LPTK tetap aman).`);
      } else {
        showToast('success', 'Tabel Rubrik RPL (Pusat) berhasil disimpan.');
      }
      setConfirmResetOpen(false);
      onAfterChange?.();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSaving(false);
      setFixing(false);
    }
  };

  const handleRequestSave = (action) => {
    if (isFixed) {
      setPendingAction(action);
      setConfirmResetOpen(true);
      return;
    }
    executeSave({ action, clearScores: false });
  };

  return (
    <div className="space-y-5">
      {isFixed ? (
        <StatusBanner tone="success" title={`Rubrik Pusat Sudah Difiksasi (v${rubrikPusat.fixedVersion || 1})`}>
          Template &amp; upload pada menu <strong>Input Massal Nilai RPL (Pusat)</strong> sudah terbuka
          {rubrikPusat.fixedAt ? ` (${formatWibDateTime(rubrikPusat.fixedAt)})` : ''}. Mengubah rubrik setelah fixasi akan mengosongkan <strong>hanya nilai pada sheet Nilai_RPL_Pusat</strong> (nilai LPTK tidak terpengaruh).
        </StatusBanner>
      ) : (
        <StatusBanner tone="warning" title="Rubrik Pusat Belum Difiksasi (Tabel Kosongan Siap Diisi Admin)">
          Isi <strong>Skor (nilai bulat)</strong>, <strong>Bobot</strong>, <strong>Tahun Studi (TS)</strong>, <strong>Mata Kuliah RPL</strong>, dan <strong>Deskripsi</strong> sesuai ketentuan Panitia Nasional, lalu tekan <strong>Fixasi Rubrik (Pusat)</strong>.
        </StatusBanner>
      )}

      <Card
        title="Identitas Rubrik Panitia Nasional (Pusat)"
        accent="purple"
        headerRight={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={isFixed ? 'success' : 'warning'} icon={isFixed ? ShieldCheck : Lock}>
              {isFixed ? `Fixed v${rubrikPusat.fixedVersion || 1}` : 'Belum Difiksasi'}
            </Badge>
            <Button variant="outline" size="sm" icon={Save} loading={saving} onClick={() => handleRequestSave('save')}>
              Simpan Tabel
            </Button>
            <Button variant="emerald" size="sm" icon={ShieldCheck} loading={fixing} onClick={() => handleRequestSave('fix')}>
              {isFixed ? 'Perbarui Fixasi' : 'Fixasi Rubrik (Pusat)'}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <FormField label="Judul Rubrik Pusat">
            <Input
              value={rubrikPusat.judul || ''}
              onChange={(e) => setRubrikPusat((p) => ({ ...p, judul: e.target.value }))}
              placeholder="Rubrik Penilaian RPL Panitia Nasional (Pusat)"
            />
          </FormField>
          <FormField label="Catatan / Instruksi Umum (Opsional)">
            <Input
              value={rubrikPusat.deskripsi || ''}
              onChange={(e) => setRubrikPusat((p) => ({ ...p, deskripsi: e.target.value }))}
              placeholder="Isi instruksi singkat untuk penilai..."
            />
          </FormField>
        </div>
      </Card>

      <Card
        title="Tabel Matriks Rubrik Penilaian (Pusat)"
        headerRight={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" icon={Plus} onClick={addCol}>
              Tambah Kolom Skor
            </Button>
            <Button variant="outline" size="sm" icon={Plus} onClick={addRow}>
              Tambah Mata Kuliah
            </Button>
          </div>
        }
      >
        <div className="border border-slate-300 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs min-w-[920px]">
              <thead>
                {/* Baris 1: Mata Kuliah RPL (rowSpan=3) | Skor | kolom nilai bulat */}
                <tr>
                  <th
                    rowSpan={3}
                    className="border border-slate-300 bg-slate-50 px-3 py-2 text-center font-extrabold text-slate-900 align-middle w-[220px] min-w-[200px]"
                  >
                    Mata kuliah RPL
                  </th>
                  <th className="border border-slate-300 bg-[#3B2F63] text-white px-2.5 py-2 text-center font-bold w-[90px]">
                    Skor
                  </th>
                  {columns.map((col, cIdx) => (
                    <th key={col.id} className="border border-slate-300 bg-[#3B2F63] px-2 py-1.5 min-w-[155px]">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="1"
                          value={col.skor}
                          onChange={(e) => updateCol(cIdx, 'skor', e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="Nilai bulat"
                          className="w-full rounded-lg bg-white/95 text-slate-900 px-2 py-1 text-center font-bold text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                        />
                        <button
                          type="button"
                          title="Hapus kolom"
                          disabled={columns.length <= 1}
                          onClick={() => removeCol(cIdx)}
                          className="p-1 rounded-md text-white/75 hover:text-white hover:bg-red-500/70 disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>

                {/* Baris 2: Bobot */}
                <tr>
                  <th className="border border-slate-300 bg-slate-100 text-slate-800 px-2.5 py-1.5 text-center font-bold">
                    Bobot
                  </th>
                  {columns.map((col, cIdx) => (
                    <th key={col.id} className="border border-slate-300 bg-white px-2 py-1.5">
                      <input
                        type="text"
                        value={col.bobot}
                        onChange={(e) => updateCol(cIdx, 'bobot', e.target.value)}
                        placeholder="Isi bobot"
                        className="w-full rounded-lg border border-slate-200 px-2 py-1 text-center font-semibold text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </th>
                  ))}
                </tr>

                {/* Baris 3: Tahun Studi (TS) */}
                <tr>
                  <th className="border border-slate-300 bg-slate-100 text-slate-800 px-2.5 py-1.5 text-center font-bold leading-tight">
                    Tahun Studi (TS)
                  </th>
                  {columns.map((col, cIdx) => (
                    <th key={col.id} className="border border-slate-300 bg-white px-2 py-1.5">
                      <input
                        type="text"
                        value={col.ts}
                        onChange={(e) => updateCol(cIdx, 'ts', e.target.value)}
                        placeholder="Isi TS"
                        className="w-full rounded-lg border border-slate-200 px-2 py-1 text-center font-semibold text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={row.key} className="align-top bg-white hover:bg-slate-50/40">
                    <td className="border border-slate-300 p-2 space-y-1.5 bg-slate-50/60">
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={row.kode}
                          onChange={(e) => updateRowField(rIdx, 'kode', e.target.value)}
                          placeholder="Kode (cth. RPL.01)"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                        <button
                          type="button"
                          title="Hapus baris"
                          disabled={rows.length <= 1}
                          onClick={() => removeRow(rIdx)}
                          className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={row.mataKuliah}
                        onChange={(e) => updateRowField(rIdx, 'mataKuliah', e.target.value)}
                        placeholder="Nama mata kuliah RPL..."
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                      <input
                        type="text"
                        value={row.sks}
                        onChange={(e) => updateRowField(rIdx, 'sks', e.target.value)}
                        placeholder="SKS (cth. 6 sks)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </td>

                    <td className="border border-slate-300 px-2 py-3 text-center font-bold text-slate-700 bg-slate-50/40 align-middle">
                      Deskripsi
                    </td>

                    {columns.map((col) => (
                      <td key={col.id} className="border border-slate-300 p-1.5">
                        <Textarea
                          rows={4}
                          value={row.deskripsi?.[col.id] || ''}
                          onChange={(e) => updateRowDesk(rIdx, col.id, e.target.value)}
                          placeholder="Isi deskripsi..."
                          className="text-xs leading-snug min-h-[84px]"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button variant="outline" size="md" icon={Save} loading={saving} onClick={() => handleRequestSave('save')}>
            Simpan Perubahan Tabel
          </Button>
          <Button variant="emerald" size="md" icon={ShieldCheck} loading={fixing} onClick={() => handleRequestSave('fix')}>
            {isFixed ? 'Perbarui Fixasi Rubrik (Pusat)' : 'Fixasi Rubrik (Pusat)'}
          </Button>
        </div>
      </Card>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Konfirmasi Perubahan Rubrik (Pusat) Setelah Fixasi"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmResetOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              icon={AlertTriangle}
              loading={saving || fixing}
              onClick={() => executeSave({ action: pendingAction, clearScores: true })}
            >
              Ya, Ubah &amp; Kosongkan Nilai Pusat
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 font-semibold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Rubrik Pusat saat ini berstatus <strong>Fixed (v{rubrikPusat.fixedVersion || 1})</strong>.
            </span>
          </div>
          <p>
            Jika Anda menyimpan perubahan pada rubrik ini, <strong>seluruh nilai RPL Pusat pada sheet <code>Nilai_RPL_Pusat</code> akan dikosongkan otomatis oleh sistem</strong>. Nilai RPL <strong>LPTK</strong> tidak terpengaruh dan tetap aman.
          </p>
        </div>
      </Modal>
    </div>
  );
}
