import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, Download, Eye, GraduationCap, Loader2, ShieldCheck, Users } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { downloadOverviewExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import PageTransition from '../../components/ui/PageTransition';
import VerifyPraUkinModal from '../../components/shared/VerifyPraUkinModal';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';
import StatusKeaktifanCell from '../../components/shared/StatusKeaktifanCell';

export default function WaliKelasDashboardPage({ onNavigate }) {
  const { user, enterBypassPreview } = useAuth();
  const { showToast } = useToast();
  const userPerms = Array.isArray(user?.permissions) ? user.permissions : [];
  const canVerifUkin = user?.role === 'admin' || userPerms.includes('verifikasi_pra_ukin');

  const { peserta, loading, forceRefresh: loadData } = useMonitoringData();
  const [verifTarget, setVerifTarget] = useState(null);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const stats = useMemo(() => {
    const active = peserta.filter((p) => p.statusAktif !== 'Non-Aktif');
    return {
      total: peserta.length,
      aktif: active.length,
      lapor: active.filter((p) => p.laporDiri?.filled).length,
      ukinOk: active.filter((p) => p.praUkin?.verifVideo === 'Sesuai' && p.praUkin?.verifPerangkat === 'Sesuai').length,
    };
  }, [peserta]);

  const columns = [
    {
      key: 'nama',
      label: 'Peserta Kelas Binaan',
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.nama}</p>
          <p className="text-xs text-slate-500">{r.noAkun} • {r.mapel || '-'} • {r.instansi}</p>
        </div>
      ),
    },
    {
      key: 'statusAktif',
      label: 'Status SSO',
      render: (r) => (
        <StatusKeaktifanCell
          peserta={r}
          onPreviewBukti={(row) =>
            setPreview({ open: true, url: row.linkBuktiStatus, title: `Bukti Non-Aktif: ${row.nama}` })
          }
        />
      ),
    },
    {
      key: 'progres',
      label: 'Lapor Diri & RPL',
      render: (r) => (
        <div className="flex flex-col gap-1">
          <Badge tone={r.laporDiri?.filled ? 'success' : 'neutral'}>
            Lapor Diri: {r.laporDiri?.filled ? `Rev ${r.laporDiri.revisiStatus}/3` : 'Belum'}
          </Badge>
          <Badge tone={r.rpl?.filled ? 'info' : 'neutral'}>
            RPL: {r.rpl?.filled ? `Rev ${r.rpl.revisiStatus}/3` : 'Belum'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'praUkin',
      label: 'Pra UKIN',
      render: (r) => (
        <div className="flex flex-col gap-1">
          <Badge tone={r.praUkin?.verifVideo === 'Sesuai' ? 'success' : 'warning'}>
            Video: {r.praUkin?.verifVideo || 'Belum Dinilai'}
          </Badge>
          <Badge tone={r.praUkin?.verifPerangkat === 'Sesuai' ? 'success' : 'warning'}>
            Perangkat: {r.praUkin?.verifPerangkat || 'Belum Dinilai'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Aksi',
      render: (r) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            variant="primary"
            size="sm"
            icon={Eye}
            onClick={async () => {
              const res = await enterBypassPreview(r.noAkun);
              if (res?.ok) {
                showToast('info', `Bypass Preview aktif untuk ${r.nama}`);
                onNavigate('/dashboard');
              }
            }}
          >
            Bypass Preview
          </Button>
          {canVerifUkin && (
            <Button variant="outline" size="sm" icon={ClipboardCheck} onClick={() => setVerifTarget(r)}>
              Verif UKIN
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-blue-600" />
            Portal Wali Kelas — Kelas {user?.kelasBinaan || '-'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Pantau progres peserta kelas binaan, lakukan verifikasi Pra UKIN, kelola grup WA perwalian, dan buka Bypass Preview.
          </p>
        </div>
        <Button
          variant="emerald"
          size="sm"
          icon={Download}
          onClick={async () => {
            const count = await downloadOverviewExportXlsx(peserta);
            showToast('success', `Export data binaan (.xlsx) selesai (${count} peserta).`);
          }}
        >
          Export (.xlsx)
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card bodyClassName="p-4 flex items-center gap-3">
          <Users className="w-6 h-6 text-blue-600" />
          <div>
            <p className="text-xs font-bold text-slate-500">Total Binaan</p>
            <p className="text-xl font-extrabold">{stats.total}</p>
          </div>
        </Card>
        <Card bodyClassName="p-4 flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          <div>
            <p className="text-xs font-bold text-slate-500">Peserta Aktif</p>
            <p className="text-xl font-extrabold">{stats.aktif}</p>
          </div>
        </Card>
        <Card bodyClassName="p-4 flex items-center gap-3">
          <ClipboardCheck className="w-6 h-6 text-emerald-700" />
          <div>
            <p className="text-xs font-bold text-slate-500">Lapor Diri (Aktif)</p>
            <p className="text-xl font-extrabold">{stats.lapor}/{stats.aktif}</p>
          </div>
        </Card>
        <Card bodyClassName="p-4 flex items-center gap-3">
          <GraduationCap className="w-6 h-6 text-amber-600" />
          <div>
            <p className="text-xs font-bold text-slate-500">UKIN Sesuai (Aktif)</p>
            <p className="text-xl font-extrabold">{stats.ukinOk}/{stats.aktif}</p>
          </div>
        </Card>
      </div>

      {loading ? (
        <div className="py-12 text-center text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600 mx-auto mb-2" />
          <p className="text-sm font-semibold">Memuat daftar peserta binaan...</p>
        </div>
      ) : (
        <DataTable columns={columns} data={peserta} searchKeys={['nama', 'noAkun', 'instansi']} />
      )}

      <VerifyPraUkinModal
        open={Boolean(verifTarget)}
        onClose={() => setVerifTarget(null)}
        peserta={verifTarget}
        onSuccess={loadData}
      />

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />
    </PageTransition>
  );
}
