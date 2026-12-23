import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Database,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useToast } from '../../context/ToastContext';
import { loadXlsx } from '../../utils/externalLibs';
import { downloadProgresLaporDiriExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import StatusBanner from '../../components/ui/StatusBanner';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import { Input } from '../../components/ui/Input';

function normalizeAccount(value) {
  return String(value ?? '').trim().replace(/\s+/g, '').toUpperCase();
}
function clean(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}
function normalizeCategoryText(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/\u00a0/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function categoryKey(value) {
  return normalizeCategoryText(value).toLocaleLowerCase('id-ID');
}
function categoryLabel(rawValue) {
  return normalizeCategoryText(rawValue) || 'Belum Ada Hasil';
}
function parseTimestamp(value) {
  if (!value) return null;
  const s = String(value).trim();
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    let year = Number(m[3]);
    if (year < 100) year += year < 50 ? 2000 : 1900;
    return new Date(year, Number(m[2]) - 1, Number(m[1]), Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0)).getTime();
  }
  const parsed = Date.parse(s);
  return Number.isNaN(parsed) ? null : parsed;
}
function resolveBNValue(currentValue, databaseValue, hasSubmission) {
  const fromCurrent = clean(currentValue);
  if (fromCurrent) return { rawValue: fromCurrent, source: 'current' };
  const fromDatabase = clean(databaseValue);
  if (fromDatabase) return { rawValue: fromDatabase, source: 'database' };
  return { rawValue: '', source: hasSubmission ? 'current' : 'database' };
}
function initials(name) {
  return String(name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

const PALETTE = ['#0e8f88', '#d97732', '#c94c4c', '#3976b8', '#8064a2', '#16835d', '#a16b3b', '#64748b'];

export default function MonitoringProgresLaporDiriPage() {
  const { showToast } = useToast();

  const [databaseRows, setDatabaseRows] = useState([]);
  const [databaseSheet, setDatabaseSheet] = useState(null);
  const [currentRows, setCurrentRows] = useState([]);
  const [currentSheet, setCurrentSheet] = useState(null);
  const [currentFileName, setCurrentFileName] = useState('Database Portal Satu Atap');

  const [notice, setNotice] = useState({
    tone: 'info',
    text: 'Menyelaraskan Database Utama (Peserta Aktif & Non-Aktif) dengan Data Lapor Diri Terkini secara otomatis...',
  });

  const [statusPesertaFilter, setStatusPesertaFilter] = useState('Aktif');
  const [activeTab, setActiveTab] = useState('done');
  const [searchList, setSearchList] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const [bnFilter, setBnFilter] = useState('__ALL__');
  const [bnSearch, setBnSearch] = useState('');
  const [bnSelectedId, setBnSelectedId] = useState(null);
  const { peserta, loading: loadingInitial, refreshing: refreshingPortal, forceRefresh: forceRefreshMonitoring } = useMonitoringData();
  const loadingPortal = loadingInitial || refreshingPortal;
  const [verRecords, setVerRecords] = useState([]);

  const loadVerRecords = useCallback(async () => {
    try {
      const verRes = await callApi('verifikasi.list', {}, { silent: true });
      setVerRecords(verRes?.ok ? (verRes.data?.records || []) : []);
    } catch {
      // ignore background error
    }
  }, []);

  const loadPortalData = useCallback(async () => {
    await Promise.all([forceRefreshMonitoring(), loadVerRecords()]);
  }, [forceRefreshMonitoring, loadVerRecords]);

  useEffect(() => {
    loadVerRecords();
  }, [loadVerRecords, peserta]);

  useEffect(() => {
    try {
      const list = peserta || [];
      const verMap = new Map();
      verRecords.forEach((v) => {
        verMap.set(normalizeAccount(v.noAkun), {
          overallStatus: v.overallStatus || '',
          autoStatus: v.autoLinearity?.status || '',
        });
      });

      const dbHeaders = [
        'Nomor Akun',
        'Nama Lengkap',
        'Status Keaktifan',
        'Jenis Kelamin',
        'Tempat Tugas',
        'Mapel',
        'No Telepon',
        'Provinsi Tempat Tugas',
        'Kabupaten Tempat Tugas',
        'Status & Linieritas',
        'Catatan Non-Aktif',
      ];
      const curHeaders = [
        'Time Stamp',
        'Nomor Akun',
        'Nama Lengkap',
        'Status Keaktifan',
        'Status Revisi',
        'Hasil Verifikasi & Linieritas',
      ];

      const resolveBnLabel = (p, verInfo) => {
        if (verInfo?.overallStatus) return verInfo.overallStatus;
        if (verInfo?.autoStatus) return `Auto: ${verInfo.autoStatus}`;
        if (p.laporDiri?.filled) return 'Sudah Mengisi (Menunggu Cek)';
        if (p.statusAktif === 'Non-Aktif') return 'Non-Aktif';
        return '';
      };

      const dbParsed = list.map((p, idx) => {
        const verInfo = verMap.get(normalizeAccount(p.noAkun));
        const bn = resolveBnLabel(p, verInfo);
        return {
          key: normalizeAccount(p.noAkun) || `__portal_${idx}`,
          account: normalizeAccount(p.noAkun),
          nim: p.nim || '-',
          statusAktif: p.statusAktif || 'Aktif',
          catatanStatus: p.catatanStatus || '',
          name: p.nama || '',
          gender: p.jk || '-',
          workplace: p.laporDiri?.satker_nama || p.instansi || '-',
          subject: p.mapel || '-',
          phone: p.telp || '-',
          province: p.provinsiTugas || p.provinsi || '-',
          district: p.kabupatenTugas || p.kabupaten || '-',
          resultBN: bn,
          rawRow: [
            p.noAkun,
            p.nama,
            p.statusAktif || 'Aktif',
            p.jk || '-',
            p.laporDiri?.satker_nama || p.instansi || '-',
            p.mapel || '-',
            p.telp || '-',
            p.provinsi || '-',
            p.kabupaten || '-',
            bn,
            p.catatanStatus || '',
          ],
        };
      });

      const curParsed = list
        .filter((p) => p.laporDiri?.filled && p.statusAktif !== 'Non-Aktif')
        .map((p) => {
          const verInfo = verMap.get(normalizeAccount(p.noAkun));
          const bn = resolveBnLabel(p, verInfo) || 'Sudah Mengisi';
          const ts = p.statusUpdatedAt || 'Tersimpan di Portal';
          return {
            account: normalizeAccount(p.noAkun),
            timestamp: ts,
            referenceName: p.nama,
            resultBN: bn,
            rawRow: [
              ts,
              p.noAkun,
              p.nama,
              p.statusAktif || 'Aktif',
              `Rev ${p.laporDiri?.revisiStatus || 0}`,
              bn,
            ],
          };
        });

      const aktifCount = dbParsed.filter((x) => x.statusAktif === 'Aktif').length;
      const nonAktifCount = dbParsed.filter((x) => x.statusAktif === 'Non-Aktif').length;

      setDatabaseSheet({ headers: dbHeaders, hasBN: true });
      setDatabaseRows(dbParsed);
      setCurrentSheet({ headers: curHeaders, hasBN: true });
      setCurrentRows(curParsed);
      setCurrentFileName('Satu Atap: Data_Peserta & Data_Lapor_Diri Live');
      setBnFilter('__ALL__');
      setNotice({
        tone: 'success',
        text: `Sinkron otomatis selesai: ${dbParsed.length} total peserta (${aktifCount} Aktif, ${nonAktifCount} Non-Aktif dikecualikan dari statistik/rekap Lapor Diri) · ${curParsed.length} peserta Aktif sudah mengirim Lapor Diri terkini.`,
      });
    } catch (err) {
      setNotice({ tone: 'danger', text: `Gagal menyinkronkan data portal: ${err?.message}` });
      showToast('error', err?.message || 'Gagal memuat data portal.');
    }
  }, [peserta, verRecords, showToast]);

  const filteredDatabaseRows = useMemo(() => {
    if (statusPesertaFilter === 'all') return databaseRows;
    return databaseRows.filter((r) => r.statusAktif === statusPesertaFilter);
  }, [databaseRows, statusPesertaFilter]);

  const analytics = useMemo(() => {
    if (!filteredDatabaseRows.length) return null;

    const map = new Map();
    let duplicates = 0;
    currentRows.forEach((row, index) => {
      const prev = map.get(row.account);
      if (!prev) {
        map.set(row.account, { ...row, parsedTime: parseTimestamp(row.timestamp), rowOrder: index });
      } else {
        duplicates++;
        const curTime = parseTimestamp(row.timestamp);
        const prevTime = prev.parsedTime;
        if (
          (curTime !== null && (prevTime === null || curTime >= prevTime)) ||
          (curTime === null && prevTime === null && index > prev.rowOrder)
        ) {
          map.set(row.account, { ...row, parsedTime: curTime, rowOrder: index });
        }
      }
    });

    const dbAccounts = new Set(filteredDatabaseRows.map((r) => r.account).filter(Boolean));
    const unknownAccounts = [...map.keys()].filter((a) => !dbAccounts.has(a)).length;

    const combined = filteredDatabaseRows.map((row, index) => {
      const submission = row.account ? map.get(row.account) : null;
      const resolved = resolveBNValue(submission?.resultBN, row.resultBN, Boolean(submission));
      const category = categoryLabel(resolved.rawValue);
      return {
        ...row,
        id: `${row.key}_${index}`,
        done: Boolean(submission),
        timestamp: submission ? submission.timestamp : '',
        rawCurrentRow: submission ? submission.rawRow : null,
        rawDatabaseRow: row.rawRow,
        submission,
        rawValue: resolved.rawValue,
        resultSource: resolved.source,
        category,
        categoryKey: categoryKey(category),
      };
    });

    const done = combined.filter((r) => r.done).length;
    const pending = combined.length - done;
    const percent = combined.length ? Math.round((done / combined.length) * 100) : 0;

    const categoryMap = new Map();
    combined.forEach((r) => {
      const item = categoryMap.get(r.categoryKey) || { key: r.categoryKey, label: r.category, count: 0 };
      item.count++;
      categoryMap.set(r.categoryKey, item);
    });
    const categories = [...categoryMap.values()].sort((a, b) => a.label.localeCompare(b.label, 'id'));

    return {
      combined,
      total: combined.length,
      done,
      pending,
      percent,
      categories,
      duplicates,
      unknownAccounts,
    };
  }, [filteredDatabaseRows, currentRows]);

  const bnRows = useMemo(() => {
    if (!analytics) return [];
    const q = normalizeCategoryText(bnSearch).toLocaleLowerCase('id-ID');
    return analytics.combined
      .filter((r) => bnFilter === '__ALL__' || r.categoryKey === bnFilter)
      .filter((r) => !q || [r.name, r.account, r.category, r.rawValue].some((v) => String(v || '').toLocaleLowerCase('id-ID').includes(q)));
  }, [analytics, bnFilter, bnSearch]);

  const listRows = useMemo(() => {
    if (!analytics) return [];
    const q = searchList.trim().toLowerCase();
    return analytics.combined
      .filter((r) => r.done === (activeTab === 'done'))
      .filter((r) => !q || r.name.toLowerCase().includes(q) || r.account.toLowerCase().includes(q));
  }, [analytics, activeTab, searchList]);

  const activeDetail = useMemo(() => {
    if (!listRows.length) return null;
    return listRows.find((r) => r.id === selectedId) || listRows[0];
  }, [listRows, selectedId]);

  const activeBnDetail = useMemo(() => {
    if (!bnRows.length) return null;
    return bnRows.find((r) => r.id === bnSelectedId) || bnRows[0];
  }, [bnRows, bnSelectedId]);

  const exportTabExcel = async () => {
    if (!analytics) return;
    try {
      const XLSX = await loadXlsx();
      const isDone = activeTab === 'done';
      const source = isDone ? currentSheet : databaseSheet;
      const rows = analytics.combined.filter((r) => r.done === isDone);
      const outputRows = rows.map((r) => (isDone ? r.rawCurrentRow : r.rawDatabaseRow)).filter(Array.isArray);
      if (!source?.headers?.length || !outputRows.length) return;
      const ws = XLSX.utils.aoa_to_sheet([source.headers, ...outputRows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, isDone ? 'Sudah Lapor Diri' : 'Belum Lapor Diri');
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      XLSX.writeFile(wb, `${isDone ? 'Data_Sudah_Lapor_Diri' : 'Data_Belum_Lapor_Diri'}_${stamp}.xlsx`);
      showToast('success', `${outputRows.length} baris berhasil diekspor ke Excel.`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal ekspor Excel.');
    }
  };

  const exportBnExcel = async () => {
    if (!bnRows.length) return;
    try {
      const XLSX = await loadXlsx();
      const wb = XLSX.utils.book_new();
      const groups = [
        {
          source: currentSheet,
          name: 'Data Lapor Diri',
          rows: bnRows.filter((r) => r.resultSource === 'current' && r.submission).map((r) => r.rawCurrentRow).filter(Array.isArray),
        },
        {
          source: databaseSheet,
          name: 'Database Utama',
          rows: bnRows.filter((r) => !(r.resultSource === 'current' && r.submission)).map((r) => r.rawDatabaseRow).filter(Array.isArray),
        },
      ];
      groups.forEach((g) => {
        if (!g.source?.headers?.length || !g.rows.length) return;
        const ws = XLSX.utils.aoa_to_sheet([g.source.headers, ...g.rows]);
        XLSX.utils.book_append_sheet(wb, ws, g.name);
      });
      if (!wb.SheetNames.length) return;
      const safeCat = bnFilter === '__ALL__' ? 'Semua_Kategori' : (bnRows[0]?.category || 'Kategori').replace(/[^a-z0-9]+/gi, '_').slice(0, 40);
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      XLSX.writeFile(wb, `Hasil_Lapor_Diri_${safeCat}_${stamp}.xlsx`);
      showToast('success', `${bnRows.length} baris kategori diekspor ke Excel.`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal ekspor kategori.');
    }
  };

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const doneArc = analytics ? (analytics.percent / 100) * circumference : 0;

  return (
    <PageTransition className="space-y-5">
      {/* Topbar */}
      <div className="ppg-hero rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-teal-200">
            Dashboard Satu Atap · Sinkron Otomatis Database
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold mt-1">Monitoring Progres Lapor Diri</h2>
          <p className="text-xs sm:text-sm text-slate-200 mt-1">
            Database Utama diambil otomatis dari seluruh Data Peserta (Aktif &amp; Non-Aktif) dan dicocokkan langsung dengan Data Lapor Diri Terkini.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            className="bg-white/10 text-white border-white/25 hover:bg-white/20"
            onClick={async () => {
              const source = filteredDatabaseRows.length ? filteredDatabaseRows : databaseRows;
              const total = await downloadProgresLaporDiriExportXlsx(source, peserta);
              showToast('success', `Export Progres Lapor Diri (.xlsx) diunduh (${total} peserta).`);
            }}
          >
            Export Progres (.xlsx)
          </Button>
          <Button variant="emerald" size="sm" icon={RefreshCw} loading={loadingPortal} onClick={loadPortalData}>
            Muat Ulang Data Live
          </Button>
        </div>
      </div>

      {/* Filter Status Kepesertaan (Statistik Lapor Diri Khusus Aktif vs Arsip Non-Aktif) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Database className="w-4 h-4 text-teal-600" />
          <span className="font-bold text-slate-800">Akumulasi Total Peserta: {databaseRows.length.toLocaleString('id-ID')}</span>
          <span>
            • Aktif (masuk statistik &amp; rekap Lapor Diri): <strong>{databaseRows.filter((r) => r.statusAktif === 'Aktif').length.toLocaleString('id-ID')}</strong> • Non-Aktif (dikecualikan):{' '}
            <strong className="text-rose-700">{databaseRows.filter((r) => r.statusAktif === 'Non-Aktif').length.toLocaleString('id-ID')}</strong>
          </span>
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {[
            { id: 'Aktif', label: `Statistik Lapor Diri (Aktif: ${databaseRows.filter((r) => r.statusAktif === 'Aktif').length})` },
            { id: 'Non-Aktif', label: `Arsip Non-Aktif (${databaseRows.filter((r) => r.statusAktif === 'Non-Aktif').length})` },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setStatusPesertaFilter(opt.id);
                setSelectedId(null);
                setBnSelectedId(null);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                statusPesertaFilter === opt.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <StatusBanner tone={notice.tone}>{notice.text}</StatusBanner>

      {loadingInitial && databaseRows.length === 0 && (
        <LoadingBanner
          title="Memproses progres Lapor Diri awal peserta aktif..."
          subtitle="Mencocokkan database peserta dengan entri Lapor Diri terkini di Google Sheets."
        />
      )}

      {analytics && (
        <>
          {/* 5 KPI */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center"><Users className="w-5 h-5" /></div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Total Keseluruhan</p>
                  <p className="text-2xl font-extrabold text-slate-900">{databaseRows.length.toLocaleString('id-ID')}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Non-Aktif (Di Luar Rekap)</p>
                  <p className="text-2xl font-extrabold text-rose-700">{databaseRows.filter((r) => r.statusAktif === 'Non-Aktif').length.toLocaleString('id-ID')}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Sudah Lapor Diri</p>
                  <p className="text-2xl font-extrabold text-emerald-700">{analytics.done.toLocaleString('id-ID')}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Belum Lapor Diri</p>
                  <p className="text-2xl font-extrabold text-amber-700">{analytics.pending.toLocaleString('id-ID')}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4 col-span-2 lg:col-span-1">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center"><FileSpreadsheet className="w-5 h-5" /></div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Progres Lapor Diri</p>
                  <p className="text-2xl font-extrabold text-teal-700">{analytics.percent}%</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Diagram Progres & Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <Card title="Diagram Progres" subtitle={`Sumber: ${currentFileName}`} className="lg:col-span-2">
              <div className="flex items-center justify-center gap-6 py-2">
                <div className="relative w-32 h-32 shrink-0">
                  <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                    <circle cx="60" cy="60" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="16" />
                    <motion.circle
                      cx="60" cy="60" r={radius} fill="none" stroke="#0e8f88" strokeWidth="16"
                      strokeDasharray={`${doneArc} ${circumference}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-extrabold text-slate-900">{analytics.percent}%</span>
                    <span className="text-[10px] text-slate-500 font-semibold">terlapor</span>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-teal-600" />Sudah lapor: <strong>{analytics.done}</strong></div>
                  <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-amber-500" />Belum lapor: <strong>{analytics.pending}</strong></div>
                  <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-slate-300" />Total: <strong>{analytics.total}</strong></div>
                </div>
              </div>
            </Card>

            <Card title="Perbandingan Status" subtitle={`${analytics.total} mahasiswa`} className="lg:col-span-3">
              <div className="space-y-4 py-2">
                <div className="h-4 w-full bg-amber-200 rounded-xl overflow-hidden flex">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${analytics.total ? (analytics.done / analytics.total) * 100 : 0}%` }}
                    className="bg-teal-600 h-full"
                  />
                </div>
                <div className="flex justify-between text-xs font-semibold text-slate-500">
                  <span>Sudah lapor diri ({analytics.done})</span>
                  <span>Belum lapor diri ({analytics.pending})</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  <strong>Catatan Pemeriksaan Data:</strong>{' '}
                  {analytics.duplicates > 0 ? `${analytics.duplicates} pengiriman ganda diringkas ke timestamp terbaru. ` : ''}
                  {analytics.unknownAccounts > 0 ? `${analytics.unknownAccounts} akun pada file lapor diri tidak ada di database utama. ` : ''}
                  {analytics.duplicates === 0 && analytics.unknownAccounts === 0 ? 'Data akun sinkron tanpa duplikasi pengiriman.' : ''}
                </div>
              </div>
            </Card>
          </div>

          {/* Distribusi Hasil Verifikasi & Linieritas */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <Card title="Ringkasan Status & Linieritas" subtitle={`${analytics.categories.length} kategori hasil`} className="lg:col-span-2">
              <div className="space-y-3">
                {analytics.categories.map((cat, idx) => {
                  const maxCount = Math.max(1, ...analytics.categories.map((c) => c.count));
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setBnFilter(cat.key)}
                      className={`w-full text-left grid grid-cols-12 gap-2 items-center text-xs p-1 rounded-lg transition ${
                        bnFilter === cat.key ? 'bg-teal-50 ring-1 ring-teal-300' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span className="col-span-4 truncate font-semibold text-slate-700" title={cat.label}>{cat.label}</span>
                      <span className="col-span-6 h-3 bg-slate-100 rounded-lg overflow-hidden">
                        <span
                          className="block h-full rounded-lg"
                          style={{ width: `${(cat.count / maxCount) * 100}%`, background: PALETTE[idx % PALETTE.length] }}
                        />
                      </span>
                      <strong className="col-span-2 text-right text-slate-900">{cat.count}</strong>
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card
              title="Filter & Ekspor Berdasarkan Hasil Verifikasi"
              subtitle={`${bnRows.length} dari ${analytics.total} mahasiswa`}
              className="lg:col-span-3"
              headerRight={
                <Button variant="emerald" size="sm" icon={Download} disabled={!bnRows.length} onClick={exportBnExcel}>
                  Ekspor Kategori
                </Button>
              }
            >
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBnFilter('__ALL__')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      bnFilter === '__ALL__' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Semua ({analytics.total})
                  </button>
                  {analytics.categories.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setBnFilter(c.key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                        bnFilter === c.key ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {c.label} ({c.count})
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input value={bnSearch} onChange={(e) => setBnSearch(e.target.value)} placeholder="Cari nama, no akun, atau kategori..." className="pl-9" />
                </div>

                <div className="max-h-72 overflow-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 text-slate-600">
                      <tr>
                        <th className="px-3 py-2">Nama &amp; Bidang Studi</th>
                        <th className="px-3 py-2">No Akun</th>
                        <th className="px-3 py-2">Hasil Verifikasi / Linieritas</th>
                        <th className="px-3 py-2">Status Lapor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bnRows.map((r) => (
                        <tr
                          key={r.id}
                          onClick={() => setBnSelectedId(r.id)}
                          className={`cursor-pointer ${activeBnDetail?.id === r.id ? 'bg-teal-50' : 'hover:bg-slate-50'}`}
                        >
                          <td className="px-3 py-2">
                            <p className="font-semibold text-slate-900">{r.name || '-'}</p>
                            <p className="text-[11px] text-slate-500">{r.subject || '-'}</p>
                          </td>
                          <td className="px-3 py-2 font-mono">{r.account || '-'}</td>
                          <td className="px-3 py-2">{r.category}</td>
                          <td className="px-3 py-2">
                            <Badge tone={r.done ? 'success' : 'warning'}>{r.done ? 'Sudah' : 'Belum'}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {activeBnDetail && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div><span className="text-slate-500 block">Nama</span><strong>{activeBnDetail.name}</strong></div>
                    <div><span className="text-slate-500 block">Tempat Tugas</span><strong>{activeBnDetail.workplace || '-'}</strong></div>
                    <div><span className="text-slate-500 block">Mapel</span><strong>{activeBnDetail.subject || '-'}</strong></div>
                    <div><span className="text-slate-500 block">Provinsi</span><strong>{activeBnDetail.province || '-'}</strong></div>
                    <div><span className="text-slate-500 block">Kabupaten</span><strong>{activeBnDetail.district || '-'}</strong></div>
                    <div><span className="text-slate-500 block">Waktu Kirim</span><strong>{activeBnDetail.timestamp || '-'}</strong></div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Daftar Nama & Identitas Mahasiswa */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <Card
              title="Daftar Nama Mahasiswa"
              className="lg:col-span-2"
              headerRight={
                <Button variant="emerald" size="sm" icon={Download} disabled={!listRows.length} onClick={exportTabExcel}>
                  Ekspor Excel
                </Button>
              }
            >
              <div className="space-y-3">
                <Input value={searchList} onChange={(e) => setSearchList(e.target.value)} placeholder="Cari nama atau nomor akun..." />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setActiveTab('done'); setSelectedId(null); }}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border ${
                      activeTab === 'done' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Sudah Lapor ({analytics.done})
                  </button>
                  <button
                    type="button"
                    onClick={() => { setActiveTab('pending'); setSelectedId(null); }}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border ${
                      activeTab === 'pending' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Belum Lapor ({analytics.pending})
                  </button>
                </div>

                <div className="max-h-96 overflow-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {listRows.length === 0 ? (
                    <p className="p-6 text-center text-xs text-slate-500">Tidak ada mahasiswa pada kategori ini.</p>
                  ) : (
                    listRows.map((row) => (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => setSelectedId(row.id)}
                        className={`w-full flex items-center gap-3 p-3 text-left transition ${
                          activeDetail?.id === row.id ? 'bg-teal-50' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {initials(row.name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <strong className="block text-xs text-slate-900 truncate">{row.name}</strong>
                          <span className="block text-[11px] text-slate-500 font-mono truncate">
                            {row.account} · {row.subject || '-'}
                          </span>
                        </span>
                        <Badge tone={row.done ? 'success' : 'warning'}>{row.done ? 'SUDAH' : 'BELUM'}</Badge>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </Card>

            <Card title="Identitas Mahasiswa" className="lg:col-span-3">
              {!activeDetail ? (
                <p className="text-sm text-slate-500 py-10 text-center">Pilih salah satu mahasiswa dari daftar.</p>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900">{activeDetail.name}</h3>
                      <p className="text-xs text-slate-500">Identitas bersumber dari Database Utama (Satu Atap)</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={activeDetail.statusAktif === 'Aktif' ? 'success' : 'danger'}>
                        {activeDetail.statusAktif}
                      </Badge>
                      <Badge tone={activeDetail.done ? 'success' : 'warning'}>
                        {activeDetail.done ? 'SUDAH LAPOR DIRI' : 'BELUM LAPOR DIRI'}
                      </Badge>
                    </div>
                  </div>
                  {activeDetail.statusAktif === 'Non-Aktif' && activeDetail.catatanStatus && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                      <strong>Alasan Non-Aktif:</strong> {activeDetail.catatanStatus}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-500 block">No Akun</span><strong className="font-mono">{activeDetail.account || '-'}</strong></div>
                    <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-500 block">Jenis Kelamin</span><strong>{activeDetail.gender || '-'}</strong></div>
                    <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-500 block">Tempat Tugas</span><strong>{activeDetail.workplace || '-'}</strong></div>
                    <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-500 block">Mapel</span><strong>{activeDetail.subject || '-'}</strong></div>
                    <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-500 block">No Telepon</span><strong>{activeDetail.phone || '-'}</strong></div>
                    <div className="p-3 rounded-xl bg-slate-50"><span className="text-slate-500 block">Wilayah Tugas</span><strong>{activeDetail.district || '-'}, {activeDetail.province || '-'}</strong></div>
                  </div>

                  <div className={`p-3.5 rounded-xl border text-xs ${activeDetail.done ? 'bg-teal-50 border-teal-200 text-teal-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
                    <span className="block font-bold uppercase text-[10px]">Waktu Lapor Diri · Time Stamp</span>
                    <strong className="text-sm mt-0.5 block">
                      {activeDetail.done ? (activeDetail.timestamp || 'Timestamp tidak tersedia') : 'Belum ditemukan pengiriman untuk nomor akun ini.'}
                    </strong>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </PageTransition>
  );
}
