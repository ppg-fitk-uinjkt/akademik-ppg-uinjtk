import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileSpreadsheet,
  RotateCcw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { loadXlsx } from '../../utils/externalLibs';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import PageTransition from '../../components/ui/PageTransition';
import { FormField, Input } from '../../components/ui/Input';

const RESET_SCOPES = [
  {
    scope: 'lapor-diri',
    title: 'Reset Data Lapor Diri & Verifikasi Linieritas',
    desc: 'Menghapus seluruh isian formulir Lapor Diri peserta dan hasil verifikasi linieritas (master data peserta tetap dipertahankan).',
  },
  {
    scope: 'rpl',
    title: 'Reset Data RPL & Penilaian RPL',
    desc: 'Menghapus seluruh tautan folder Google Drive RPL peserta dan hasil nilai penilai RPL (rubrik tetap dipertahankan).',
  },
  {
    scope: 'pra-ukin',
    title: 'Reset Data Pra UKIN',
    desc: 'Menghapus seluruh link video, link perangkat pembelajaran, dan status verifikasi Pra UKIN.',
  },
  {
    scope: 'peserta',
    title: 'Reset Master Data Peserta',
    desc: 'Mengosongkan daftar peserta beserta seluruh isian Lapor Diri, RPL, Pra UKIN, & Verifikasi terkait (akun Staf & pengaturan tetap aman).',
  },
  {
    scope: 'all',
    title: 'Reset Total / Kembalikan ke Awal Sistem',
    desc: 'Mengembalikan seluruh database portal (Peserta, Modul, Pengaturan, Rubrik, Log) ke kondisi awal bawaan.',
    danger: true,
  },
];

function triggerJsonDownload(filename, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function BackupRestorePage() {
  const { refreshBootstrap } = useConfig();
  const { showToast } = useToast();

  const [snapshotInfo, setSnapshotInfo] = useState(null);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [downloadingJson, setDownloadingJson] = useState(false);
  const [downloadingXlsx, setDownloadingXlsx] = useState(false);

  // Restore state
  const [restorePreview, setRestorePreview] = useState(null);
  const [restoreFileName, setRestoreFileName] = useState('');
  const [restoring, setRestoring] = useState(false);

  // Reset modal + mandatory backup download enforcement
  const [resetModal, setResetModal] = useState(null); // { scope, title, desc }
  const [preResetBackupDone, setPreResetBackupDone] = useState(false);
  const [downloadedBackupName, setDownloadedBackupName] = useState('');
  const [confirmResetWord, setConfirmResetWord] = useState('');
  const [resetting, setResetting] = useState(false);

  const loadSnapshotStats = useCallback(async () => {
    setLoadingInfo(true);
    try {
      const res = await callApi('admin.exportBackup');
      if (res?.ok && res.data) {
        setSnapshotInfo(res.data);
      }
    } finally {
      setLoadingInfo(false);
    }
  }, []);

  useEffect(() => {
    loadSnapshotStats();
  }, [loadSnapshotStats]);

  const performJsonBackupDownload = async (prefix = 'Backup_Portal_PPG') => {
    setDownloadingJson(true);
    try {
      const res = await callApi('admin.exportBackup');
      if (!res?.ok || !res.data?.snapshot) {
        throw new Error(res?.message || 'Gagal mengambil snapshot database.');
      }
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const fname = `${prefix}_${stamp}.json`;
      triggerJsonDownload(fname, {
        exportedAt: new Date().toISOString(),
        portalVersion: '2.0',
        snapshot: res.data.snapshot,
      });
      setSnapshotInfo(res.data);
      showToast('success', `File backup ${fname} berhasil diunduh.`);
      return fname;
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengunduh backup.');
      return null;
    } finally {
      setDownloadingJson(false);
    }
  };

  const handleDownloadXlsxBackup = async () => {
    setDownloadingXlsx(true);
    try {
      const res = await callApi('admin.exportBackup');
      const snap = res?.data?.snapshot;
      if (!snap) throw new Error('Snapshot kosong.');
      const XLSX = await loadXlsx();
      const wb = XLSX.utils.book_new();

      const pesertaRows = (snap.peserta || []).map((p) => ({
        Nomor_Akun: p.noAkun,
        Nama: p.nama,
        JK: p.jk,
        Instansi: p.instansi,
        Mapel: p.mapel,
        Kelas: p.kelas,
        Wali_Kelas: p.waliKelas || '',
        Status_Aktif: p.statusAktif,
        Catatan_Status: p.catatanStatus || '',
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pesertaRows), 'Data_Peserta');

      const laporRows = Object.entries(snap.laporDiri || {}).map(([noAkun, val]) => ({
        No_Akun: noAkun,
        ...val,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(laporRows.length ? laporRows : [{ Info: 'Kosong' }]), 'Data_Lapor_Diri');

      const rplRows = Object.entries(snap.rpl || {}).map(([noAkun, val]) => ({
        No_Akun: noAkun,
        ...val,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rplRows.length ? rplRows : [{ Info: 'Kosong' }]), 'Data_RPL');

      const ukinRows = Object.entries(snap.praUkin || {}).map(([noAkun, val]) => ({
        No_Akun: noAkun,
        ...val,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ukinRows.length ? ukinRows : [{ Info: 'Kosong' }]), 'Data_Pra_UKIN');

      const staffRows = (snap.staff || []).map((s) => ({
        Staff_ID: s.staffId,
        Username: s.username,
        Nama: s.nama,
        Role: s.role,
        Kelas_Binaan: s.kelasBinaan,
        Scope_Bidang: s.scopeBidang,
        Status_Akun: s.statusAkun,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(staffRows), 'Users_Staff');

      const logRows = (snap.logUpdate || []).slice(0, 500).map((l) => ({
        Log_ID: l.logId,
        Timestamp: l.timestamp,
        Actor: `${l.actorName} (${l.actorRole})`,
        Target: l.targetNoAkun || '-',
        Sheet: l.targetSheet,
        Aksi: l.actionType,
        Ringkasan: l.summary,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(logRows.length ? logRows : [{ Info: 'Kosong' }]), 'Log_Update');

      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      XLSX.writeFile(wb, `Backup_Spreadsheet_PPG_${stamp}.xlsx`);
      showToast('success', 'Backup Excel multi-sheet (.xlsx) berhasil diunduh.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal membuat backup Excel.');
    } finally {
      setDownloadingXlsx(false);
    }
  };

  const handleSelectRestoreFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const snap = parsed.snapshot || parsed;
        if (!snap || typeof snap !== 'object' || !Array.isArray(snap.peserta)) {
          throw new Error('Struktur file JSON tidak valid (tidak ditemukan array Data_Peserta).');
        }
        setRestorePreview({
          exportedAt: parsed.exportedAt || '-',
          snapshot: snap,
        });
        setRestoreFileName(file.name);
        showToast('info', `File "${file.name}" terbaca dan siap di-restore.`);
      } catch (err) {
        showToast('error', err?.message || 'Gagal membaca file backup JSON.');
      }
    };
    reader.readAsText(file);
  };

  const handleExecuteRestore = async () => {
    if (!restorePreview?.snapshot) return;
    setRestoring(true);
    try {
      const res = await callApi('admin.restoreDatabase', { snapshot: restorePreview.snapshot });
      if (!res?.ok) throw new Error(res?.message || 'Gagal melakukan restore database.');
      showToast('success', 'Database berhasil di-restore dari file backup dan tercatat di Log_Update.');
      setRestorePreview(null);
      setRestoreFileName('');
      await refreshBootstrap();
      loadSnapshotStats();
    } catch (err) {
      showToast('error', err?.message || 'Gagal restore.');
    } finally {
      setRestoring(false);
    }
  };

  const openResetModal = (item) => {
    setResetModal(item);
    setPreResetBackupDone(false);
    setDownloadedBackupName('');
    setConfirmResetWord('');
  };

  const handlePreResetDownload = async () => {
    const fname = await performJsonBackupDownload(`Pra_Reset_${resetModal?.scope || 'portal'}`);
    if (fname) {
      setPreResetBackupDone(true);
      setDownloadedBackupName(fname);
    }
  };

  const handleExecuteReset = async () => {
    if (!preResetBackupDone) {
      showToast('error', 'Wajib mengunduh file backup terlebih dahulu sebelum reset.');
      return;
    }
    if (confirmResetWord.trim().toUpperCase() !== 'RESET') {
      showToast('error', 'Ketik kata RESET untuk konfirmasi akhir.');
      return;
    }
    setResetting(true);
    try {
      const res = await callApi('admin.resetDatabase', {
        scope: resetModal.scope,
        backupFileName: downloadedBackupName,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal mereset database.');
      showToast('success', `Reset (${resetModal.title}) berhasil dijalankan.`);
      setResetModal(null);
      await refreshBootstrap();
      loadSnapshotStats();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menjalankan reset.');
    } finally {
      setResetting(false);
    }
  };

  const counts = snapshotInfo?.counts || {};

  return (
    <PageTransition className="space-y-5 max-w-5xl">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Backup, Restore &amp; Reset Database</h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Cadangkan seluruh data portal sebelum melakukan perubahan besar atau reset. Setiap operasi reset mewajibkan unduh file backup terlebih dahulu.
        </p>
      </div>

      {/* Ringkasan Snapshot Live */}
      <Card
        title="Ringkasan Database Saat Ini"
        icon={DatabaseBackup}
        headerRight={
          <Badge tone="info">{loadingInfo ? 'Memuat...' : `${counts.peserta || 0} Peserta`}</Badge>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
          {[
            { label: 'Peserta', val: counts.peserta || 0 },
            { label: 'Lapor Diri', val: counts.laporDiri || 0 },
            { label: 'Verif Linieritas', val: counts.verifikasi || 0 },
            { label: 'Isian RPL', val: counts.rpl || 0 },
            { label: 'Pra UKIN', val: counts.praUkin || 0 },
            { label: 'Log Audit', val: counts.logUpdate || 0 },
          ].map((c) => (
            <div key={c.label} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] font-bold text-slate-500">{c.label}</p>
              <p className="text-xl font-extrabold text-slate-900 mt-0.5">{c.val}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Panel Backup & Restore */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="1. Backup Database Lengkap" icon={Download} accent="emerald">
          <div className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Unduh arsip cadangan penuh berformat <strong>.JSON</strong> (untuk keperluan Restore otomatis ke sistem ini) maupun buku kerja <strong>.XLSX</strong> multi-sheet (untuk arsip &amp; pemeriksaan Excel).
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="primary"
                icon={Download}
                loading={downloadingJson}
                onClick={() => performJsonBackupDownload('Backup_Portal_PPG')}
              >
                Unduh Backup Penuh (.JSON)
              </Button>
              <Button
                variant="outline"
                icon={FileSpreadsheet}
                loading={downloadingXlsx}
                onClick={handleDownloadXlsxBackup}
              >
                Unduh Backup Excel (.XLSX)
              </Button>
            </div>
          </div>
        </Card>

        <Card title="2. Restore Database dari Backup (.JSON)" icon={Upload} accent="blue">
          <div className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Pilih file <code>.json</code> hasil unduhan menu Backup di sebelah kiri untuk memulihkan seluruh data portal.
            </p>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer transition">
              <Upload className="w-4 h-4 text-blue-600" />
              Pilih File Backup (.JSON)
              <input type="file" accept=".json,application/json" className="hidden" onChange={handleSelectRestoreFile} />
            </label>

            {restorePreview && (
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-blue-900 truncate">{restoreFileName}</strong>
                  <Badge tone="success">{restorePreview.snapshot.peserta?.length || 0} Peserta</Badge>
                </div>
                <p className="text-blue-800">
                  Waktu Backup: {restorePreview.exportedAt} · Lapor Diri:{' '}
                  {Object.keys(restorePreview.snapshot.laporDiri || {}).length} · RPL:{' '}
                  {Object.keys(restorePreview.snapshot.rpl || {}).length}
                </p>
                <Button variant="primary" size="sm" icon={CheckCircle2} loading={restoring} onClick={handleExecuteRestore}>
                  Pulihkan (Restore) Database Sekarang
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Panel Reset dengan Kewajiban Download Backup */}
      <Card title="3. Reset Data Portal (Wajib Unduh Backup Sebelum Reset)" icon={ShieldAlert} accent="red">
        <StatusBanner tone="warning" title="Proteksi Keamanan Data Aktif">
          Setiap aksi reset mewajibkan Anda mengunduh file backup <code>.json</code> terlebih dahulu di jendela konfirmasi agar data tetap terselamatkan apabila dibutuhkan kembali.
        </StatusBanner>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          {RESET_SCOPES.map((item) => (
            <div
              key={item.scope}
              className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                item.danger ? 'bg-rose-50/70 border-rose-200' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div>
                <h4 className={`text-sm font-extrabold ${item.danger ? 'text-rose-900' : 'text-slate-900'}`}>
                  {item.title}
                </h4>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
              </div>
              <div className="flex justify-end">
                <Button
                  variant={item.danger ? 'danger' : 'outline'}
                  size="sm"
                  icon={RotateCcw}
                  onClick={() => openResetModal(item)}
                >
                  Reset Bagian Ini
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Modal Mandatory Backup Download Before Reset */}
      <Modal
        open={Boolean(resetModal)}
        onClose={() => setResetModal(null)}
        title="Konfirmasi Reset — Unduh Backup Wajib"
        subtitle={resetModal?.title}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetModal(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              icon={AlertTriangle}
              loading={resetting}
              disabled={!preResetBackupDone || confirmResetWord.trim().toUpperCase() !== 'RESET'}
              onClick={handleExecuteReset}
            >
              Eksekusi Reset Database
            </Button>
          </>
        }
      >
        {resetModal && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 leading-relaxed">
              <strong>Peringatan:</strong> {resetModal.desc}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="font-extrabold text-slate-900">
                Langkah 1 (Wajib): Unduh File Backup Sebelum Reset
              </p>
              <p className="text-slate-600">
                Tombol reset tidak akan aktif sebelum Anda mengunduh salinan backup penuh saat ini ke perangkat Anda.
              </p>
              <Button
                variant={preResetBackupDone ? 'emerald' : 'primary'}
                size="sm"
                icon={preResetBackupDone ? CheckCircle2 : Download}
                loading={downloadingJson}
                onClick={handlePreResetDownload}
              >
                {preResetBackupDone
                  ? `Backup Diunduh (${downloadedBackupName})`
                  : 'Unduh File Backup Wajib (.JSON)'}
              </Button>
            </div>

            <FormField label="Langkah 2: Ketik kata RESET untuk konfirmasi akhir">
              <Input
                value={confirmResetWord}
                disabled={!preResetBackupDone}
                onChange={(e) => setConfirmResetWord(e.target.value)}
                placeholder="Ketik RESET (huruf besar)"
              />
            </FormField>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
