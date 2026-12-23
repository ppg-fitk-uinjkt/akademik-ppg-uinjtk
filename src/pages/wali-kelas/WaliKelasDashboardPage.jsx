import React, { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import { useMonitoringData } from '../../services/monitoringStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { downloadOverviewExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import VerifyPraUkinModal from '../../components/shared/VerifyPraUkinModal';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';
import StatusKeaktifanCell from '../../components/shared/StatusKeaktifanCell';
import LaporDiriSummary from '../modules/lapor-diri/LaporDiriSummary';

const RPL_LINK_ITEMS = [
  { key: 'pedagogik', label: 'Pedagogik' },
  { key: 'perangkat', label: 'Perangkat' },
  { key: 'profesional', label: 'Profesional' },
  { key: 'administrasi', label: 'Administrasi' },
  { key: 'inovasi', label: 'Inovasi' },
];

export default function WaliKelasDashboardPage({ onNavigate }) {
  const { user, enterBypassPreview } = useAuth();
  const { showToast } = useToast();
  const userPerms = Array.isArray(user?.permissions) ? user.permissions : [];
  const isAdmin = user?.role === 'admin' || userPerms.includes('ALL');
  const canVerifUkin = isAdmin || userPerms.includes('verifikasi_pra_ukin');
  const canViewLaporSummary = isAdmin || userPerms.includes('lihat_rangkuman_lapor_diri');
  const canViewRplLinks = isAdmin || userPerms.includes('lihat_link_rpl');
  const canViewPraUkinLinks = isAdmin || userPerms.includes('lihat_link_pra_ukin');

  const { peserta, loading, forceRefresh: loadData } = useMonitoringData();
  const [verifTarget, setVerifTarget] = useState(null);
  const [summaryTarget, setSummaryTarget] = useState(null);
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
      label: 'Daftar Mahasiswa',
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
        <div className="flex flex-col gap-1.5 min-w-[180px]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge tone={r.laporDiri?.filled ? 'success' : 'neutral'}>
              Lapor Diri: {r.laporDiri?.filled ? `Rev ${r.laporDiri.revisiStatus}/3` : 'Belum'}
            </Badge>
            {canViewLaporSummary && r.laporDiri?.filled && (
              <button
                type="button"
                onClick={() => setSummaryTarget(r)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white text-[11px] font-bold transition"
              >
                <FileText className="w-3 h-3" /> Rangkuman
              </button>
            )}
          </div>
          <Badge tone={r.rpl?.filled ? 'info' : 'neutral'}>
            RPL: {r.rpl?.filled ? `Rev ${r.rpl.revisiStatus}/3` : 'Belum'}
          </Badge>
          {canViewRplLinks && r.rpl?.filled && (
            <div className="flex flex-wrap gap-1">
              {RPL_LINK_ITEMS.map((item) => {
                const url = r.rpl?.[item.key];
                if (!url) return null;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setPreview({
                        open: true,
                        url,
                        title: `RPL ${item.label} — ${r.nama}`,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white text-[11px] font-bold transition"
                  >
                    <FolderOpen className="w-3 h-3" /> {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'praUkin',
      label: 'Pra UKIN',
      render: (r) => (
        <div className="flex flex-col gap-1.5 min-w-[160px]">
          <Badge tone={r.praUkin?.verifVideo === 'Sesuai' ? 'success' : 'warning'}>
            Video: {r.praUkin?.verifVideo || 'Belum Dinilai'}
          </Badge>
          <Badge tone={r.praUkin?.verifPerangkat === 'Sesuai' ? 'success' : 'warning'}>
            Perangkat: {r.praUkin?.verifPerangkat || 'Belum Dinilai'}
          </Badge>
          {canViewPraUkinLinks && (r.praUkin?.linkVideo || r.praUkin?.linkPerangkat) && (
            <div className="flex flex-wrap gap-1">
              {r.praUkin?.linkVideo && (
                <button
                  type="button"
                  onClick={() =>
                    setPreview({
                      open: true,
                      url: r.praUkin.linkVideo,
                      title: `Video Pra UKIN — ${r.nama}`,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white text-[11px] font-bold transition"
                >
                  <Video className="w-3 h-3" /> Link Video
                </button>
              )}
              {r.praUkin?.linkPerangkat && (
                <button
                  type="button"
                  onClick={() =>
                    setPreview({
                      open: true,
                      url: r.praUkin.linkPerangkat,
                      title: `Perangkat Pra UKIN — ${r.nama}`,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-600 hover:text-white text-[11px] font-bold transition"
                >
                  <FolderOpen className="w-3 h-3" /> Link Perangkat
                </button>
              )}
            </div>
          )}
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
            Daftar Mahasiswa — Kelas {user?.kelasBinaan || '-'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Pantau progres peserta kelas binaan, tinjau berkas sesuai izin Admin, lakukan verifikasi Pra UKIN, dan buka Bypass Preview.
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
            <p className="text-xs font-bold text-slate-500">Total Mahasiswa</p>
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
          <p className="text-sm font-semibold">Memuat daftar mahasiswa...</p>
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

      <Modal
        open={Boolean(summaryTarget)}
        onClose={() => setSummaryTarget(null)}
        title={`Rangkuman Lapor Diri — ${summaryTarget?.nama || ''}`}
        subtitle={`No. Akun: ${summaryTarget?.noAkun || '-'} • Kelas: ${summaryTarget?.kelas || '-'}`}
        size="xl"
      >
        {summaryTarget?.laporDiri && (
          <LaporDiriSummary
            data={summaryTarget.laporDiri}
            readOnly={true}
            backLabel="Tutup Rangkuman"
            onBack={() => setSummaryTarget(null)}
            onPreviewFile={(url, title) => setPreview({ open: true, url, title })}
          />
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
