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
  Download,
} from 'lucide-react';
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
import StatusChangeModal from '../../components/shared/StatusChangeModal';
import VerifyPraUkinModal from '../../components/shared/VerifyPraUkinModal';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';
import StatusKeaktifanCell from '../../components/shared/StatusKeaktifanCell';
import LoadingBanner from '../../components/ui/LoadingBanner';

export default function AdminOverviewPage({ onNavigate }) {
  const { enterBypassPreview } = useAuth();
  const { showToast } = useToast();

  const { data, loading, forceRefresh: loadMonitoring } = useMonitoringData();
  const [kelasFilter, setKelasFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [processFilter, setProcessFilter] = useState('ALL');
  const [statusModalTarget, setStatusModalTarget] = useState(null);
  const [verifModalTarget, setVerifModalTarget] = useState(null);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const kelasList = useMemo(() => {
    const set = new Set((data.peserta || []).map((p) => p.kelas).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [data.peserta]);

  const filteredPeserta = useMemo(() => {
    return (data.peserta || []).filter((p) => {
      if (kelasFilter !== 'ALL' && p.kelas !== kelasFilter) return false;
      if (statusFilter !== 'ALL' && p.statusAktif !== statusFilter) return false;
      if (processFilter === 'LAPOR_DIRI' && (p.statusAktif === 'Non-Aktif' || !p.laporDiri?.filled)) return false;
      if (processFilter === 'BELUM_LAPOR' && (p.statusAktif === 'Non-Aktif' || p.laporDiri?.filled)) return false;
      if (processFilter === 'RPL' && (p.statusAktif === 'Non-Aktif' || !p.rpl?.filled)) return false;
      if (processFilter === 'BELUM_RPL' && (p.statusAktif === 'Non-Aktif' || p.rpl?.filled)) return false;
      if (
        processFilter === 'UKIN_SELESAI' &&
        (p.statusAktif === 'Non-Aktif' ||
          p.praUkin?.verifVideo !== 'Sesuai' ||
          p.praUkin?.verifPerangkat !== 'Sesuai')
      ) {
        return false;
      }
      if (
        processFilter === 'UKIN_BELUM' &&
        (p.statusAktif === 'Non-Aktif' ||
          (p.praUkin?.verifVideo === 'Sesuai' && p.praUkin?.verifPerangkat === 'Sesuai'))
      ) {
        return false;
      }
      return true;
    });
  }, [data.peserta, kelasFilter, statusFilter, processFilter]);

  const stats = useMemo(() => {
    const all = data.peserta || [];
    const active = all.filter((p) => p.statusAktif !== 'Non-Aktif');
    return {
      total: all.length,
      aktif: active.length,
      nonAktif: all.filter((p) => p.statusAktif === 'Non-Aktif').length,
      laporDone: active.filter((p) => p.laporDiri?.filled).length,
      rplDone: active.filter((p) => p.rpl?.filled).length,
      ukinVerified: active.filter(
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
            {row.noAkun} • <span className="font-medium text-slate-700">{row.mapel || '-'}</span> •{' '}
            <span className="font-semibold text-blue-700">{row.kelas}</span>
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

  const activeKpiKey = useMemo(() => {
    if (processFilter === 'LAPOR_DIRI') return 'LAPOR_DIRI';
    if (processFilter === 'RPL') return 'RPL';
    if (processFilter === 'UKIN_SELESAI') return 'UKIN_SELESAI';
    if (statusFilter === 'Aktif' && processFilter === 'ALL') return 'AKTIF';
    if (statusFilter === 'Non-Aktif' && processFilter === 'ALL') return 'NON_AKTIF';
    if (statusFilter === 'ALL' && processFilter === 'ALL') return 'ALL';
    return '';
  }, [statusFilter, processFilter]);

  const scrollToTable = () => {
    const el = document.getElementById('admin-overview-table');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleKpiSelect = (key) => {
    if (key === 'ALL') {
      setStatusFilter('ALL');
      setProcessFilter('ALL');
    } else if (key === 'AKTIF') {
      setStatusFilter('Aktif');
      setProcessFilter('ALL');
    } else if (key === 'NON_AKTIF') {
      setStatusFilter('Non-Aktif');
      setProcessFilter('ALL');
    } else if (key === 'LAPOR_DIRI') {
      setStatusFilter('Aktif');
      setProcessFilter('LAPOR_DIRI');
    } else if (key === 'RPL') {
      setStatusFilter('Aktif');
      setProcessFilter('RPL');
    } else if (key === 'UKIN_SELESAI') {
      setStatusFilter('Aktif');
      setProcessFilter('UKIN_SELESAI');
    }
    scrollToTable();
  };

  const kpiTargetRouteMap = {
    ALL: { label: 'Buka Manajemen Peserta', route: '/admin/peserta' },
    AKTIF: { label: 'Buka Analisis Mahasiswa', route: '/admin/analisis-mahasiswa' },
    NON_AKTIF: { label: 'Kelola / Template Non-Aktif', route: '/admin/peserta' },
    LAPOR_DIRI: { label: 'Buka Monitoring Lapor Diri', route: '/admin/lapor-diri/monitoring' },
    RPL: { label: 'Buka Monitoring RPL', route: '/admin/rpl/monitoring' },
    UKIN_SELESAI: { label: 'Buka Monitoring Pra UKIN', route: '/admin/pra-ukin/monitoring' },
  };

  const activeKpiMeta = {
    ALL: 'Semua Peserta',
    AKTIF: 'Peserta Aktif (SSO)',
    NON_AKTIF: 'Peserta Non-Aktif',
    LAPOR_DIRI: 'Sudah Mengisi Lapor Diri (Aktif)',
    RPL: 'Sudah Mengisi RPL (Aktif)',
    UKIN_SELESAI: 'UKIN Selesai / Sesuai (Aktif)',
  }[activeKpiKey];

  const KpiCard = ({ kpiKey, label, value, sub, icon: Icon, color, activeRing }) => {
    const isActive = activeKpiKey === kpiKey;
    return (
      <button
        type="button"
        onClick={() => handleKpiSelect(kpiKey)}
        className={`w-full text-left rounded-2xl bg-white border transition shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer p-4 flex items-center gap-3.5 ${
          isActive
            ? `border-blue-500 ring-2 ${activeRing || 'ring-blue-500/25'}`
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-slate-500 truncate">{label}</p>
          <p className="text-xl font-extrabold text-slate-900">{value}</p>
          <p className="text-[11px] font-semibold text-blue-600 truncate">
            {sub || (isActive ? 'Sedang ditampilkan' : 'Klik untuk lihat data')}
          </p>
        </div>
      </button>
    );
  };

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
          <Button
            variant="emerald"
            size="sm"
            icon={Download}
            onClick={async () => {
              const total = await downloadOverviewExportXlsx(filteredPeserta);
              showToast('success', `Export Semua Proses (.xlsx) diunduh (${total} peserta).`);
            }}
          >
            Export (.xlsx)
          </Button>
          <Button variant="outline" size="sm" icon={Sliders} onClick={() => onNavigate('/admin/moduls')}>
            Kelola Modul ({data.moduls?.length || 0})
          </Button>
          <Button variant="primary" size="sm" icon={Users} onClick={() => onNavigate('/admin/peserta')}>
            Master Peserta
          </Button>
        </div>
      </div>

      {/* KPI Strip — Seluruh kartu dapat diklik */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <KpiCard
          kpiKey="ALL"
          label="Total Peserta"
          value={stats.total}
          icon={Users}
          color="bg-blue-50 text-blue-600"
          activeRing="ring-blue-500/25"
        />
        <KpiCard
          kpiKey="AKTIF"
          label="Peserta Aktif"
          value={stats.aktif}
          icon={ShieldCheck}
          color="bg-emerald-50 text-emerald-600"
          activeRing="ring-emerald-500/25"
        />
        <KpiCard
          kpiKey="NON_AKTIF"
          label="Non-Aktif"
          value={stats.nonAktif}
          icon={ShieldX}
          color="bg-red-50 text-red-600"
          activeRing="ring-red-500/25"
        />
        <KpiCard
          kpiKey="LAPOR_DIRI"
          label="Lapor Diri"
          value={`${stats.laporDone}/${stats.aktif}`}
          icon={FileCheck2}
          color="bg-emerald-50 text-emerald-700"
          activeRing="ring-emerald-500/25"
        />
        <KpiCard
          kpiKey="RPL"
          label="Sudah RPL"
          value={`${stats.rplDone}/${stats.aktif}`}
          icon={BookOpenCheck}
          color="bg-cyan-50 text-cyan-600"
          activeRing="ring-cyan-500/25"
        />
        <KpiCard
          kpiKey="UKIN_SELESAI"
          label="Ukin Selesai"
          value={`${stats.ukinVerified}/${stats.aktif}`}
          icon={Video}
          color="bg-amber-50 text-amber-600"
          activeRing="ring-amber-500/25"
        />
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
      <div id="admin-overview-table" className="space-y-3 scroll-mt-20">
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-600">Tampilan Data:</span>
            <Badge tone="info">{activeKpiMeta || 'Filter Kustom'}</Badge>
            <span className="font-semibold text-slate-700">
              Menampilkan <strong>{filteredPeserta.length}</strong> peserta
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(activeKpiKey !== 'ALL' || kelasFilter !== 'ALL') && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setKelasFilter('ALL');
                  setStatusFilter('ALL');
                  setProcessFilter('ALL');
                }}
              >
                Tampilkan Semua
              </Button>
            )}
            {kpiTargetRouteMap[activeKpiKey] && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onNavigate(kpiTargetRouteMap[activeKpiKey].route)}
              >
                {kpiTargetRouteMap[activeKpiKey].label} →
              </Button>
            )}
          </div>
        </div>

      {loading ? (
        <LoadingBanner
          title="Sedang mengambil data monitoring terintegrasi..."
          subtitle="Menyelaraskan seluruh data peserta aktif, Non-Aktif, Lapor Diri, RPL, dan Pra UKIN."
        />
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
              <select
                value={processFilter}
                onChange={(e) => setProcessFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="ALL">Semua Progres Modul</option>
                <option value="LAPOR_DIRI">Sudah Lapor Diri</option>
                <option value="BELUM_LAPOR">Belum Lapor Diri</option>
                <option value="RPL">Sudah RPL</option>
                <option value="BELUM_RPL">Belum RPL</option>
                <option value="UKIN_SELESAI">UKIN Selesai (Sesuai)</option>
                <option value="UKIN_BELUM">UKIN Belum Selesai</option>
              </select>
            </>
          }
        />
      )}
      </div>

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
