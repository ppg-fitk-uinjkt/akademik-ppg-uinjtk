import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  ShieldCheck,
  ShieldX,
  FileCheck2,
  BookOpenCheck,
  Video,
  Eye,
  Power,
  ClipboardCheck,
  Loader2,
  Sliders,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import PageTransition from '../../components/ui/PageTransition';
import StatusChangeModal from '../../components/shared/StatusChangeModal';
import VerifyPraUkinModal from '../../components/shared/VerifyPraUkinModal';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';
import StatusKeaktifanCell from '../../components/shared/StatusKeaktifanCell';

export default function AdminOverviewPage({ onNavigate }) {
  const { enterBypassPreview } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ peserta: [], moduls: [] });
  const [kelasFilter, setKelasFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [statusModalTarget, setStatusModalTarget] = useState(null);
  const [verifModalTarget, setVerifModalTarget] = useState(null);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const loadMonitoring = useCallback(async () => {
    setLoading(true);
    try {
      const res = await callApi('admin.getMonitoring');
      if (res?.ok && res.data) setData(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonitoring();
  }, [loadMonitoring]);

  const kelasList = useMemo(() => {
    const set = new Set((data.peserta || []).map((p) => p.kelas).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [data.peserta]);

  const filteredPeserta = useMemo(() => {
    return (data.peserta || []).filter((p) => {
      if (kelasFilter !== 'ALL' && p.kelas !== kelasFilter) return false;
      if (statusFilter !== 'ALL' && p.statusAktif !== statusFilter) return false;
      return true;
    });
  }, [data.peserta, kelasFilter, statusFilter]);

  const stats = useMemo(() => {
    const all = data.peserta || [];
    return {
      total: all.length,
      aktif: all.filter((p) => p.statusAktif === 'Aktif').length,
      nonAktif: all.filter((p) => p.statusAktif === 'Non-Aktif').length,
      laporDone: all.filter((p) => p.laporDiri?.filled).length,
      rplDone: all.filter((p) => p.rpl?.filled).length,
      ukinVerified: all.filter(
        (p) => p.praUkin?.verifVideo === 'Sesuai' && p.praUkin?.verifPerangkat === 'Sesuai'
      ).length,
    };
  }, [data.peserta]);

  const handleBypass = async (peserta) => {
    const res = await enterBypassPreview(peserta.noAkun);
    if (res?.ok) {
      showToast('info', `Mode Bypass aktif: melihat proses ${peserta.nama}`);
      onNavigate('/dashboard');
    } else {
      showToast('error', res?.message || 'Gagal membuka Bypass Preview.');
    }
  };

  const columns = [
    {
      key: 'peserta',
      label: 'Peserta (SSO)',
      render: (row) => (
        <div>
          <p className="font-bold text-slate-900 text-sm">{row.nama}</p>
          <p className="text-xs text-slate-500">
            {row.noAkun} • <span className="font-semibold text-blue-700">{row.kelas}</span>
          </p>
        </div>
      ),
    },
    {
      key: 'statusAktif',
      label: 'Status SSO',
      render: (row) => (
        <StatusKeaktifanCell
          peserta={row}
          onPreviewBukti={(r) =>
            setPreview({ open: true, url: r.linkBuktiStatus, title: `Bukti Non-Aktif: ${r.nama}` })
          }
        />
      ),
    },
    {
      key: 'laporDiri',
      label: 'Lapor Diri',
      render: (row) =>
        row.laporDiri?.filled ? (
          <Badge tone="success">Sudah ({row.laporDiri.revisiStatus}/3 rev)</Badge>
        ) : (
          <Badge tone="neutral">Belum Isi</Badge>
        ),
    },
    {
      key: 'rpl',
      label: 'RPL',
      render: (row) =>
        row.rpl?.filled ? (
          <Badge tone="info">Sudah ({row.rpl.revisiStatus}/3 rev)</Badge>
        ) : (
          <Badge tone="neutral">Belum Isi</Badge>
        ),
    },
    {
      key: 'praUkin',
      label: 'Pra UKIN',
      render: (row) => {
        const v = row.praUkin?.verifVideo || 'Belum Dinilai';
        const p = row.praUkin?.verifPerangkat || 'Belum Dinilai';
        const hasLinks = Boolean(row.praUkin?.linkVideo || row.praUkin?.linkPerangkat);
        if (!hasLinks) return <Badge tone="neutral">Belum Isi</Badge>;
        return (
          <div className="flex flex-col gap-1">
            <Badge tone={v === 'Sesuai' ? 'success' : v === 'Perlu Revisi' ? 'danger' : 'warning'}>
              Vid: {v}
            </Badge>
            <Badge tone={p === 'Sesuai' ? 'success' : p === 'Perlu Revisi' ? 'danger' : 'warning'}>
              Per: {p}
            </Badge>
          </div>
        );
      },
    },
    {
      key: 'actions',
      label: 'Aksi & Bypass',
      render: (row) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            variant="primary"
            size="sm"
            icon={Eye}
            onClick={() => handleBypass(row)}
            title="Bypass melihat seluruh proses peserta ini"
          >
            Bypass Preview
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Power}
            onClick={() => setStatusModalTarget(row)}
            title="Ubah Status Aktif / Non-Aktif + Bukti"
          >
            Status
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={ClipboardCheck}
            onClick={() => setVerifModalTarget(row)}
            title="Verifikasi Pra UKIN"
          >
            UKIN
          </Button>
        </div>
      ),
    },
  ];

  const KpiCard = ({ label, value, sub, icon: Icon, color }) => (
    <Card bodyClassName="p-4 flex items-center gap-3.5">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-500 truncate">{label}</p>
        <p className="text-xl font-extrabold text-slate-900">{value}</p>
        {sub && <p className="text-[11px] text-slate-500 truncate">{sub}</p>}
      </div>
    </Card>
  );

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Admin Control Center</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Pantau seluruh proses peserta (Lapor Diri, RPL, Pra UKIN), status Aktif/Non-Aktif, serta akses Bypass Preview.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" icon={Sliders} onClick={() => onNavigate('/admin/moduls')}>
            Kelola Modul ({data.moduls?.length || 0})
          </Button>
          <Button variant="primary" size="sm" icon={Users} onClick={() => onNavigate('/admin/peserta')}>
            Master Peserta
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <KpiCard label="Total Peserta" value={stats.total} icon={Users} color="bg-blue-50 text-blue-600" />
        <KpiCard label="Peserta Aktif" value={stats.aktif} icon={ShieldCheck} color="bg-emerald-50 text-emerald-600" />
        <KpiCard label="Non-Aktif" value={stats.nonAktif} icon={ShieldX} color="bg-red-50 text-red-600" />
        <KpiCard label="Lapor Diri" value={`${stats.laporDone}/${stats.total}`} icon={FileCheck2} color="bg-emerald-50 text-emerald-700" />
        <KpiCard label="Sudah RPL" value={`${stats.rplDone}/${stats.total}`} icon={BookOpenCheck} color="bg-cyan-50 text-cyan-600" />
        <KpiCard label="UKIN Sesuai" value={`${stats.ukinVerified}/${stats.total}`} icon={Video} color="bg-amber-50 text-amber-600" />
      </div>

      {/* Status Modul Ringkas */}
      <Card title="Status Layanan Modul Aktif Saat Ini" bodyClassName="p-4">
        <div className="flex flex-wrap gap-2">
          {(data.moduls || []).map((m) => (
            <div
              key={m.moduleKey}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
            >
              <span className="font-bold text-slate-800">{m.namaMenu}</span>
              <Badge tone={m.statusLayanan === 'Buka' ? 'success' : 'danger'}>{m.statusLayanan}</Badge>
              <Badge tone="neutral">{m.visibilitas}</Badge>
            </div>
          ))}
        </div>
      </Card>

      {/* Tabel Monitoring Terintegrasi */}
      {loading ? (
        <div className="py-12 text-center text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600 mx-auto mb-2" />
          <p className="text-sm font-semibold">Memuat data monitoring terintegrasi...</p>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredPeserta}
          searchKeys={['nama', 'noAkun', 'kelas', 'instansi']}
          searchPlaceholder="Cari nama, no akun, kelas..."
          toolbarExtra={
            <>
              <select
                value={kelasFilter}
                onChange={(e) => setKelasFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                {kelasList.map((k) => (
                  <option key={k} value={k}>
                    {k === 'ALL' ? 'Semua Kelas' : `Kelas ${k}`}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="ALL">Semua Status</option>
                <option value="Aktif">Aktif</option>
                <option value="Non-Aktif">Non-Aktif</option>
              </select>
            </>
          }
        />
      )}

      <StatusChangeModal
        open={Boolean(statusModalTarget)}
        onClose={() => setStatusModalTarget(null)}
        peserta={statusModalTarget}
        onSuccess={loadMonitoring}
      />

      <VerifyPraUkinModal
        open={Boolean(verifModalTarget)}
        onClose={() => setVerifModalTarget(null)}
        peserta={verifModalTarget}
        onSuccess={loadMonitoring}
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
