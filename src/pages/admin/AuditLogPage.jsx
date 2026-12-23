import React, { useCallback, useEffect, useState } from 'react';
import { Eye, FileCode2, History } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import StatusBanner from '../../components/ui/StatusBanner';

const ACTION_TONE = {
  CREATE: 'success',
  UPDATE: 'info',
  STATUS_CHANGE: 'danger',
  VERIFIKASI: 'warning',
  CONFIG_CHANGE: 'purple',
  RESET_REVISI: 'warning',
  BYPASS_VIEW: 'neutral',
  DELETE: 'danger',
};

export default function AuditLogPage() {
  const { role } = useAuth();
  const [logs, setLogs] = useState([]);
  const [sheetFilter, setSheetFilter] = useState('');
  const [detailLog, setDetailLog] = useState(null);

  const loadLogs = useCallback(async () => {
    if (role !== 'admin') return;
    const res = await callApi('admin.getAuditLogs', {
      ...(sheetFilter ? { targetSheet: sheetFilter } : {}),
    });
    if (res?.ok && res.data) setLogs(res.data);
  }, [role, sheetFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  if (role !== 'admin') {
    return (
      <PageTransition className="py-10 max-w-xl mx-auto">
        <StatusBanner tone="danger" title="Akses Dibatasi">
          Halaman Riwayat Perubahan Data (Log Update) hanya dapat diakses oleh akun Administrator.
        </StatusBanner>
      </PageTransition>
    );
  }

  const columns = [
    {
      key: 'timestamp',
      label: 'Waktu',
      render: (r) => (
        <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
          {new Date(r.timestamp).toLocaleString('id-ID')}
        </span>
      ),
    },
    {
      key: 'actor',
      label: 'Aktor',
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900 text-xs">{r.actorName}</p>
          <p className="text-[11px] text-slate-500 uppercase">{r.actorRole}</p>
        </div>
      ),
    },
    {
      key: 'action',
      label: 'Aksi & Sheet',
      render: (r) => (
        <div className="space-y-1">
          <Badge tone={ACTION_TONE[r.actionType] || 'neutral'}>{r.actionType}</Badge>
          <p className="text-[11px] font-mono text-slate-500">{r.targetSheet}</p>
        </div>
      ),
    },
    {
      key: 'target',
      label: 'Target Peserta',
      render: (r) =>
        r.targetNoAkun ? (
          <div>
            <p className="font-bold text-xs text-slate-800">{r.targetNama || '-'}</p>
            <p className="text-[11px] text-slate-500">{r.targetNoAkun}</p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Sistem / Global</span>
        ),
    },
    {
      key: 'summary',
      label: 'Ringkasan Perubahan',
      render: (r) => (
        <div className="max-w-xs">
          <p className="text-xs font-semibold text-slate-800">{r.summary}</p>
          {r.catatan && <p className="text-[11px] text-slate-500 mt-0.5 truncate">Catatan: {r.catatan}</p>}
        </div>
      ),
    },
    {
      key: 'detail',
      label: 'Detail',
      render: (r) => (
        <Button variant="outline" size="sm" icon={Eye} onClick={() => setDetailLog(r)}>
          Diff
        </Button>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <History className="w-5 h-5 text-blue-600" />
          Riwayat Perubahan Data (Sheet Terpisah: Log_Update)
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Seluruh pembaruan pada database master tercatat otomatis sebagai log historis pada sheet berbeda.
        </p>
      </div>

      <DataTable
        columns={columns}
        data={logs}
        searchKeys={['actorName', 'targetNoAkun', 'targetNama', 'summary', 'catatan']}
        searchPlaceholder="Cari log berdasarkan aktor, peserta, atau ringkasan..."
        toolbarExtra={
          <select
            value={sheetFilter}
            onChange={(e) => setSheetFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">Semua Sheet</option>
            <option value="Data_Peserta">Data_Peserta</option>
            <option value="Data_Lapor_Diri">Data_Lapor_Diri</option>
            <option value="Data_RPL">Data_RPL</option>
            <option value="Data_Pra_UKIN">Data_Pra_UKIN</option>
            <option value="Modul_Config">Modul_Config</option>
            <option value="System_Settings">System_Settings</option>
            <option value="Users_Staff">Users_Staff</option>
          </select>
        }
      />

      <Modal
        open={Boolean(detailLog)}
        onClose={() => setDetailLog(null)}
        title={`Detail Log ${detailLog?.logId || ''}`}
        subtitle={detailLog?.summary}
        size="lg"
      >
        {detailLog && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-slate-500 block">Aktor</span>
                <strong className="text-slate-900">{detailLog.actorName} ({detailLog.actorRole})</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Target</span>
                <strong className="text-slate-900">{detailLog.targetNama || '-'} ({detailLog.targetNoAkun || 'Sistem'})</strong>
              </div>
            </div>

            {detailLog.catatan && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <strong className="block text-amber-900 mb-0.5">Catatan:</strong>
                <p className="text-amber-800">{detailLog.catatan}</p>
              </div>
            )}

            {detailLog.buktiUrl && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <strong className="block text-blue-900 mb-0.5">Bukti Pendukung:</strong>
                <p className="text-blue-700 break-all">{detailLog.buktiUrl}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <p className="font-bold text-slate-600 mb-1.5 flex items-center gap-1">
                  <FileCode2 className="w-3.5 h-3.5" /> Data Sebelum (Before)
                </p>
                <pre className="text-[11px] text-slate-700 overflow-x-auto whitespace-pre-wrap">
                  {detailLog.beforeData ? JSON.stringify(detailLog.beforeData, null, 2) : '(Data Baru)'}
                </pre>
              </div>
              <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50">
                <p className="font-bold text-emerald-700 mb-1.5 flex items-center gap-1">
                  <FileCode2 className="w-3.5 h-3.5" /> Data Sesudah (After)
                </p>
                <pre className="text-[11px] text-slate-800 overflow-x-auto whitespace-pre-wrap">
                  {detailLog.afterData ? JSON.stringify(detailLog.afterData, null, 2) : '-'}
                </pre>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
