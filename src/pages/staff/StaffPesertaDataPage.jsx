import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  BookOpenCheck,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  FolderOpen,
  PackageCheck,
  RefreshCw,
  Search,
  Users,
  Video,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useMonitoringData } from '../../services/monitoringStore';
import { downloadStaffPesertaDataExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import PaginationBar from '../../components/ui/PaginationBar';
import LoadingBanner from '../../components/ui/LoadingBanner';
import { FormField, Input, Select } from '../../components/ui/Input';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';
import LaporDiriSummary from '../modules/lapor-diri/LaporDiriSummary';

const RPL_LINK_ITEMS = [
  { key: 'pedagogik', label: 'Pedagogik' },
  { key: 'perangkat', label: 'Perangkat' },
  { key: 'profesional', label: 'Profesional' },
  { key: 'administrasi', label: 'Administrasi' },
  { key: 'inovasi', label: 'Inovasi' },
];

/**
 * Menampilkan Data Peserta Umum (semua kelas) atau Data Per Kelas (sesuai kelasBinaan)
 * mencakup Lapor Diri, RPL, Pra UKIN, dan Konfirmasi Distribusi Serdik.
 * Hak lihat masing-masing data dikontrol oleh izin akun staf dari Admin.
 */
export default function StaffPesertaDataPage({ mode = 'umum', onNavigate }) {
  const { user, role, enterBypassPreview } = useAuth();
  const { showToast } = useToast();
  const [bypassingAkun, setBypassingAkun] = useState('');
  const userPerms = Array.isArray(user?.permissions) ? user.permissions : [];
  const isAdmin = user?.role === 'admin' || userPerms.includes('ALL');

  const canViewLapor = isAdmin || userPerms.includes('lihat_rangkuman_lapor_diri');
  const canViewRpl = isAdmin || userPerms.includes('lihat_link_rpl');
  const canViewUkin = isAdmin || userPerms.includes('lihat_link_pra_ukin');
  const canViewDist = isAdmin || userPerms.includes('lihat_distribusi_serdik');

  const canAssessRpl = !isAdmin && userPerms.includes('penilaian_rpl');
  const canVerifyUkin = !isAdmin && userPerms.includes('verifikasi_pra_ukin');
  const canVerifyLin = !isAdmin && userPerms.includes('verifikasi_lapor_diri');
  const rplTargetRoute = role === 'wali_kelas' ? '/wali-kelas/penilaian-rpl' : '/verifikator/rpl';
  const ukinTargetRoute = role === 'wali_kelas' ? '/wali-kelas/pra-ukin' : '/verifikator/pra-ukin';
  const linTargetRoute = role === 'wali_kelas' ? '/wali-kelas/linieritas' : '/verifikator';

  const { peserta, loading, forceRefresh } = useMonitoringData();
  const [distMap, setDistMap] = useState({});
  const [search, setSearch] = useState('');
  const [kelasFilter, setKelasFilter] = useState('ALL');
  const [bidangFilter, setBidangFilter] = useState('ALL');
  const [laporFilter, setLaporFilter] = useState('ALL'); // ALL | SUDAH | BELUM
  const [rplFilter, setRplFilter] = useState('ALL'); // ALL | SUDAH | BELUM
  const [ukinFilter, setUkinFilter] = useState('ALL'); // ALL | SUDAH | SEBAGIAN | BELUM | VIDEO_OK | PERANGKAT_OK | REVISI
  const [distFilter, setDistFilter] = useState('ALL'); // ALL | SUDAH | BELUM | DIKIRIM | DIAMBIL
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const [summaryTarget, setSummaryTarget] = useState(null);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const loadDist = useCallback(async () => {
    try {
      const res = await callApi('distribusi.listAdmin', {}, { silent: true });
      if (res?.ok && Array.isArray(res.data?.rows)) {
        const m = {};
        res.data.rows.forEach((r) => {
          m[r.noAkun] = r;
        });
        setDistMap(m);
      }
    } catch {
      // Abaikan bila endpoint distribusi tidak tersedia untuk peran ini
    }
  }, []);

  useEffect(() => {
    loadDist();
  }, [loadDist]);

  const scopeKelas = useMemo(() => {
    if (mode !== 'kelas') return 'ALL';
    if (isAdmin) return kelasFilter;
    return user?.kelasBinaan && user.kelasBinaan !== 'ALL' ? user.kelasBinaan : kelasFilter;
  }, [mode, isAdmin, user?.kelasBinaan, kelasFilter]);

  const activeRows = useMemo(
    () => (peserta || []).filter((p) => p.statusAktif !== 'Non-Aktif'),
    [peserta]
  );

  const kelasOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(activeRows.map((p) => p.kelas).filter(Boolean))).sort()],
    [activeRows]
  );

  const scopedRows = useMemo(() => {
    return activeRows.filter((p) => {
      if (scopeKelas !== 'ALL' && (p.kelas || 'Belum Diplot') !== scopeKelas) return false;
      if (mode === 'umum' && kelasFilter !== 'ALL' && (p.kelas || 'Belum Diplot') !== kelasFilter) return false;
      return true;
    });
  }, [activeRows, scopeKelas, mode, kelasFilter]);

  const bidangOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(scopedRows.map((p) => p.mapel).filter((m) => m && m !== '-'))).sort()],
    [scopedRows]
  );

  const summary = useMemo(() => {
    const base = bidangFilter === 'ALL' ? scopedRows : scopedRows.filter((p) => p.mapel === bidangFilter);
    const total = base.length;
    const laporSudah = base.filter((p) => Boolean(p.laporDiri?.filled)).length;
    const rplSudah = base.filter((p) => Boolean(p.rpl?.filled)).length;
    const ukinSudah = base.filter((p) => Boolean(p.praUkin?.linkVideo && p.praUkin?.linkPerangkat)).length;
    const distSudah = base.filter((p) => Boolean(distMap[p.noAkun]?.alreadySubmitted)).length;
    return {
      total,
      laporSudah,
      laporBelum: total - laporSudah,
      rplSudah,
      rplBelum: total - rplSudah,
      ukinSudah,
      ukinBelum: total - ukinSudah,
      distSudah,
      distBelum: total - distSudah,
    };
  }, [scopedRows, bidangFilter, distMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedRows.filter((p) => {
      if (bidangFilter !== 'ALL' && p.mapel !== bidangFilter) return false;

      const laporOk = Boolean(p.laporDiri?.filled);
      if (laporFilter === 'SUDAH' && !laporOk) return false;
      if (laporFilter === 'BELUM' && laporOk) return false;

      const rplOk = Boolean(p.rpl?.filled);
      if (rplFilter === 'SUDAH' && !rplOk) return false;
      if (rplFilter === 'BELUM' && rplOk) return false;

      const hasVid = Boolean(p.praUkin?.linkVideo);
      const hasPer = Boolean(p.praUkin?.linkPerangkat);
      if (ukinFilter === 'SUDAH' && !(hasVid && hasPer)) return false;
      if (ukinFilter === 'SEBAGIAN' && !((hasVid && !hasPer) || (!hasVid && hasPer))) return false;
      if (ukinFilter === 'BELUM' && (hasVid || hasPer)) return false;
      if (ukinFilter === 'VIDEO_OK' && p.praUkin?.verifVideo !== 'Sesuai') return false;
      if (ukinFilter === 'PERANGKAT_OK' && p.praUkin?.verifPerangkat !== 'Sesuai') return false;
      if (
        ukinFilter === 'REVISI' &&
        p.praUkin?.verifVideo !== 'Perlu Revisi' &&
        p.praUkin?.verifPerangkat !== 'Perlu Revisi'
      ) {
        return false;
      }

      const dist = distMap[p.noAkun];
      const distOk = Boolean(dist?.alreadySubmitted);
      if (distFilter === 'SUDAH' && !distOk) return false;
      if (distFilter === 'BELUM' && distOk) return false;
      if (distFilter === 'DIKIRIM' && dist?.metode !== 'DIKIRIM') return false;
      if (distFilter === 'DIAMBIL' && dist?.metode !== 'DIAMBIL') return false;

      if (q) {
        const hay = `${p.noAkun} ${p.nim || ''} ${p.nama} ${p.mapel || ''} ${p.kelas || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedRows, bidangFilter, laporFilter, rplFilter, ukinFilter, distFilter, distMap, search]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    kelasFilter !== 'ALL' ||
    bidangFilter !== 'ALL' ||
    laporFilter !== 'ALL' ||
    rplFilter !== 'ALL' ||
    ukinFilter !== 'ALL' ||
    distFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setKelasFilter('ALL');
    setBidangFilter('ALL');
    setLaporFilter('ALL');
    setRplFilter('ALL');
    setUkinFilter('ALL');
    setDistFilter('ALL');
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, kelasFilter, bidangFilter, laporFilter, rplFilter, ukinFilter, distFilter, mode]);

  const canBypassAny = isAdmin || role === 'wali_kelas';
  const canBypassRow = (row) =>
    isAdmin ||
    (role === 'wali_kelas' &&
      (user?.kelasBinaan === 'ALL' || !user?.kelasBinaan || row.kelas === user?.kelasBinaan));

  const handleBypass = async (row) => {
    setBypassingAkun(row.noAkun);
    try {
      const res = await enterBypassPreview(row.noAkun);
      if (!res?.ok) throw new Error(res?.message || 'Gagal membuka Bypass Preview.');
      showToast('info', `Bypass Preview aktif untuk ${row.nama}`);
      onNavigate?.('/dashboard');
    } catch (err) {
      showToast('error', err?.message || 'Gagal membuka Bypass Preview.');
    } finally {
      setBypassingAkun('');
    }
  };

  const canPickKelas = isAdmin || user?.kelasBinaan === 'ALL' || !user?.kelasBinaan || mode === 'umum';

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 ppg-text-primary flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {mode === 'kelas'
              ? `Data Per Kelas${!canPickKelas ? ` (${user?.kelasBinaan})` : ''}`
              : 'Data Peserta Umum'}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canAssessRpl && onNavigate && (
            <Button
              variant="cyan"
              size="sm"
              icon={BookOpenCheck}
              onClick={() => onNavigate(rplTargetRoute)}
            >
              Penilaian RPL
            </Button>
          )}
          {canVerifyUkin && onNavigate && (
            <Button
              variant="orange"
              size="sm"
              icon={ClipboardCheck}
              onClick={() => onNavigate(ukinTargetRoute)}
            >
              Verifikasi Pra UKIN
            </Button>
          )}
          {canVerifyLin && onNavigate && (
            <Button
              variant="emerald"
              size="sm"
              icon={BadgeCheck}
              onClick={() => onNavigate(linTargetRoute)}
            >
              Verifikasi Linieritas
            </Button>
          )}
          <Button
            variant="emerald"
            size="sm"
            icon={Download}
            disabled={!filtered.length}
            onClick={async () => {
              const label =
                scopeKelas !== 'ALL'
                  ? scopeKelas
                  : kelasFilter !== 'ALL'
                  ? kelasFilter
                  : 'Semua_Kelas';
              const total = await downloadStaffPesertaDataExportXlsx({
                rows: filtered,
                distMap,
                mode,
                kelasLabel: label,
                permissions: {
                  canViewLapor,
                  canViewRpl,
                  canViewUkin,
                  canViewDist,
                },
              });
              showToast(
                'success',
                `Export Excel (${total} peserta) berhasil diunduh.`
              );
            }}
          >
            Export Excel (.xlsx)
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={() => {
              forceRefresh();
              loadDist();
            }}
          >
            Refresh
          </Button>
        </div>
      </div>

      {loading && activeRows.length === 0 && (
        <LoadingBanner
          title="Memuat data peserta..."
          subtitle="Mengambil status Lapor Diri, RPL, Pra UKIN, dan Konfirmasi Distribusi Serdik."
        />
      )}

      {/* Ringkasan Cepat Progres Sudah / Belum */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Card bodyClassName="p-3.5">
          <p className="text-[11px] font-bold text-slate-500">Total Peserta</p>
          <p className="text-xl font-extrabold text-slate-900 mt-0.5">{summary.total}</p>
        </Card>
        <Card bodyClassName="p-3.5">
          <p className="text-[11px] font-bold text-slate-500">Lapor Diri</p>
          <p className="text-xs font-extrabold mt-1 flex flex-wrap gap-1.5">
            <span className="text-emerald-700">Sudah: {summary.laporSudah}</span>
            <span className="text-amber-700">Belum: {summary.laporBelum}</span>
          </p>
        </Card>
        <Card bodyClassName="p-3.5">
          <p className="text-[11px] font-bold text-slate-500">RPL</p>
          <p className="text-xs font-extrabold mt-1 flex flex-wrap gap-1.5">
            <span className="text-blue-700">Sudah: {summary.rplSudah}</span>
            <span className="text-amber-700">Belum: {summary.rplBelum}</span>
          </p>
        </Card>
        <Card bodyClassName="p-3.5">
          <p className="text-[11px] font-bold text-slate-500">Pra UKIN (Lengkap)</p>
          <p className="text-xs font-extrabold mt-1 flex flex-wrap gap-1.5">
            <span className="text-emerald-700">Sudah: {summary.ukinSudah}</span>
            <span className="text-amber-700">Belum: {summary.ukinBelum}</span>
          </p>
        </Card>
        <Card bodyClassName="p-3.5 col-span-2 lg:col-span-1">
          <p className="text-[11px] font-bold text-slate-500">Distribusi Serdik</p>
          <p className="text-xs font-extrabold mt-1 flex flex-wrap gap-1.5">
            <span className="text-emerald-700">Sudah: {summary.distSudah}</span>
            <span className="text-amber-700">Belum: {summary.distBelum}</span>
          </p>
        </Card>
      </div>

      <Card>
        <div className="space-y-3">
          <div className={`grid grid-cols-1 ${canPickKelas ? 'md:grid-cols-12' : 'md:grid-cols-12'} gap-3 items-end`}>
            <div className={canPickKelas ? 'md:col-span-6' : 'md:col-span-8'}>
              <FormField label="Cari Peserta">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nomor Akun, NIM, nama, bidang studi, atau kelas..."
                    className="pl-9"
                  />
                </div>
              </FormField>
            </div>
            {canPickKelas && (
              <div className="md:col-span-3">
                <FormField label="Kelas">
                  <Select value={kelasFilter} onChange={(e) => setKelasFilter(e.target.value)}>
                    <option value="ALL">Semua Kelas</option>
                    {kelasOptions.filter((k) => k !== 'ALL').map((k) => (
                      <option key={k} value={k}>Kelas {k}</option>
                    ))}
                  </Select>
                </FormField>
              </div>
            )}
            <div className={canPickKelas ? 'md:col-span-3' : 'md:col-span-4'}>
              <FormField label="Bidang Studi">
                <Select value={bidangFilter} onChange={(e) => setBidangFilter(e.target.value)}>
                  <option value="ALL">Semua Bidang Studi</option>
                  {bidangOptions.filter((b) => b !== 'ALL').map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </Select>
              </FormField>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            <FormField label="Lapor Diri">
              <Select value={laporFilter} onChange={(e) => setLaporFilter(e.target.value)}>
                <option value="ALL">Semua Status</option>
                <option value="SUDAH">Sudah ({summary.laporSudah})</option>
                <option value="BELUM">Belum ({summary.laporBelum})</option>
              </Select>
            </FormField>
            <FormField label="RPL">
              <Select value={rplFilter} onChange={(e) => setRplFilter(e.target.value)}>
                <option value="ALL">Semua Status</option>
                <option value="SUDAH">Sudah ({summary.rplSudah})</option>
                <option value="BELUM">Belum ({summary.rplBelum})</option>
              </Select>
            </FormField>
            <FormField label="Pra UKIN">
              <Select value={ukinFilter} onChange={(e) => setUkinFilter(e.target.value)}>
                <option value="ALL">Semua Status</option>
                <option value="SUDAH">Sudah Lengkap (Video &amp; Perangkat)</option>
                <option value="SEBAGIAN">Sebagian (1 Komponen)</option>
                <option value="BELUM">Belum Mengunggah</option>
                {canViewUkin && (
                  <>
                    <option value="VIDEO_OK">Video: Sesuai</option>
                    <option value="PERANGKAT_OK">Perangkat: Sesuai</option>
                    <option value="REVISI">Perlu Revisi</option>
                  </>
                )}
              </Select>
            </FormField>
            <FormField label="Konfirmasi Distribusi Serdik">
              <Select value={distFilter} onChange={(e) => setDistFilter(e.target.value)}>
                <option value="ALL">Semua Status</option>
                <option value="SUDAH">Sudah ({summary.distSudah})</option>
                <option value="BELUM">Belum ({summary.distBelum})</option>
                {canViewDist && (
                  <>
                    <option value="DIKIRIM">Metode: DIKIRIM</option>
                    <option value="DIAMBIL">Metode: DIAMBIL</option>
                  </>
                )}
              </Select>
            </FormField>
          </div>

          {hasActiveFilters && (
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 font-semibold">
                Menampilkan <strong>{filtered.length}</strong> dari <strong>{scopedRows.length}</strong> peserta aktif
              </span>
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Reset Filter
              </Button>
            </div>
          )}
        </div>
      </Card>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Peserta</th>
                <th className="px-4 py-3">Lapor Diri</th>
                <th className="px-4 py-3">RPL</th>
                <th className="px-4 py-3">Pra UKIN</th>
                <th className="px-4 py-3">Konfirmasi Distribusi Serdik</th>
                {canBypassAny && <th className="px-3 py-3 text-center">Bypass</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && activeRows.length === 0 ? (
                <tr><td colSpan={canBypassAny ? 6 : 5} className="px-4 py-8 text-center text-slate-500">Memuat data...</td></tr>
              ) : pagedRows.length === 0 ? (
                <tr><td colSpan={canBypassAny ? 6 : 5} className="px-4 py-8 text-center text-slate-500">Tidak ada peserta sesuai filter.</td></tr>
              ) : (
                pagedRows.map((r) => {
                  const dist = distMap[r.noAkun];
                  return (
                    <tr key={r.noAkun} className="hover:bg-slate-50 align-top">
                      <td className="px-4 py-3 min-w-[200px]">
                        <p className="font-bold text-slate-900">{r.nama}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {r.noAkun} {r.nim && r.nim !== '-' ? `• NIM ${r.nim}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500">{r.mapel || '-'} • {r.kelas || 'Belum Diplot'}</p>
                      </td>
                      <td className="px-4 py-3 min-w-[160px]">
                        <div className="space-y-1.5">
                          <Badge tone={r.laporDiri?.filled ? 'success' : 'warning'}>
                            {r.laporDiri?.filled
                              ? canViewLapor
                                ? `Sudah (Rev ${r.laporDiri.revisiStatus}/3)`
                                : 'Sudah'
                              : 'Belum'}
                          </Badge>
                          {canViewLapor && r.laporDiri?.filled && (
                            <div>
                              <button
                                type="button"
                                onClick={() => setSummaryTarget(r)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white text-[11px] font-bold transition"
                              >
                                <FileText className="w-3 h-3" /> Rangkuman
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 min-w-[180px]">
                        <div className="space-y-1.5">
                          <Badge tone={r.rpl?.filled ? 'info' : 'warning'}>
                            {r.rpl?.filled
                              ? canViewRpl
                                ? `Sudah (Rev ${r.rpl.revisiStatus}/3)`
                                : 'Sudah'
                              : 'Belum'}
                          </Badge>
                          {canViewRpl && r.rpl?.filled && (
                            <div className="flex flex-wrap gap-1">
                              {RPL_LINK_ITEMS.map((item) => {
                                const url = r.rpl?.[item.key];
                                if (!url) return null;
                                return (
                                  <button
                                    key={item.key}
                                    type="button"
                                    onClick={() =>
                                      setPreview({ open: true, url, title: `RPL ${item.label} — ${r.nama}` })
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white text-[10px] font-bold transition"
                                  >
                                    <FolderOpen className="w-3 h-3" /> {item.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 min-w-[170px]">
                        {!canViewUkin ? (
                          <div className="flex flex-col gap-1 items-start">
                            <Badge tone={r.praUkin?.linkVideo ? 'success' : 'warning'}>
                              Video: {r.praUkin?.linkVideo ? 'Sudah' : 'Belum'}
                            </Badge>
                            <Badge tone={r.praUkin?.linkPerangkat ? 'success' : 'warning'}>
                              Perangkat: {r.praUkin?.linkPerangkat ? 'Sudah' : 'Belum'}
                            </Badge>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <Badge tone={r.praUkin?.verifVideo === 'Sesuai' ? 'success' : 'warning'}>
                              Video: {r.praUkin?.verifVideo || 'Belum Dinilai'}
                            </Badge>
                            <Badge tone={r.praUkin?.verifPerangkat === 'Sesuai' ? 'success' : 'warning'}>
                              Perangkat: {r.praUkin?.verifPerangkat || 'Belum Dinilai'}
                            </Badge>
                            <div className="flex flex-wrap gap-1">
                              {r.praUkin?.linkVideo && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreview({ open: true, url: r.praUkin.linkVideo, title: `Video Pra UKIN — ${r.nama}` })
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-bold"
                                >
                                  <Video className="w-3 h-3" /> Video
                                </button>
                              )}
                              {r.praUkin?.linkPerangkat && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreview({ open: true, url: r.praUkin.linkPerangkat, title: `Perangkat Pra UKIN — ${r.nama}` })
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-[10px] font-bold"
                                >
                                  <FileText className="w-3 h-3" /> Perangkat
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 min-w-[180px]">
                        {!canViewDist ? (
                          <Badge tone={dist?.alreadySubmitted ? 'success' : 'warning'}>
                            {dist?.alreadySubmitted ? 'Sudah' : 'Belum'}
                          </Badge>
                        ) : dist?.alreadySubmitted ? (
                          <div className="space-y-1">
                            <Badge tone={dist.metode === 'DIKIRIM' ? 'info' : 'success'} icon={PackageCheck}>
                              {dist.metode}
                            </Badge>
                            <p className="text-[11px] font-semibold text-slate-700">
                              {dist.statusDistribusi || '-'}
                            </p>
                            {dist.konfirmasiStatus && (
                              <p className="text-[10px] text-slate-500">{dist.konfirmasiStatus}</p>
                            )}
                          </div>
                        ) : (
                          <Badge tone="warning">Belum Konfirmasi</Badge>
                        )}
                      </td>
                      {canBypassAny && (
                        <td className="px-3 py-3 text-center">
                          {canBypassRow(r) ? (
                            <button
                              type="button"
                              disabled={bypassingAkun === r.noAkun}
                              onClick={() => handleBypass(r)}
                              title={`Bypass Preview — Lihat progres ${r.nama}`}
                              aria-label={`Bypass Preview ${r.nama}`}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition disabled:opacity-50"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
          label="peserta"
        />
      </div>

      <Modal
        open={Boolean(summaryTarget)}
        onClose={() => setSummaryTarget(null)}
        title={`Rangkuman Lapor Diri — ${summaryTarget?.nama || ''}`}
        size="xl"
        footer={
          <Button variant="outline" onClick={() => setSummaryTarget(null)}>Tutup</Button>
        }
      >
        {summaryTarget?.laporDiri && (
          <LaporDiriSummary
            data={summaryTarget.laporDiri}
            peserta={summaryTarget}
            readOnly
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
