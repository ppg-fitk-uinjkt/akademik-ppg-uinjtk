import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useToast } from '../../context/ToastContext';
import { loadPptxGen, loadXlsx } from '../../utils/externalLibs';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PaginationBar from '../../components/ui/PaginationBar';
import PageTransition from '../../components/ui/PageTransition';
import LoadingBanner from '../../components/ui/LoadingBanner';
import { Input, Select } from '../../components/ui/Input';

const COLORS = ['#2865d7', '#1c9b91', '#e5a33a', '#8068c8', '#d96b6b', '#4e91b7', '#8a9a5b', '#bd78a8', '#6d7c91', '#c18a54'];
const CREDENTIAL_ONLY_RE = /(^\s*nik\s*$|password)/i;

function norm(v) {
  return String(v ?? '').trim();
}
function normalizeHeader(v) {
  return String(v ?? '').trim().toLowerCase().replace(/[\s_./-]+/g, '');
}
function safeHeader(h) {
  const s = String(h || '').trim().toLowerCase();
  if (!s || s.startsWith('__')) return false;
  return !CREDENTIAL_ONLY_RE.test(s);
}
function fmt(n) {
  return Number(n || 0).toLocaleString('id-ID');
}
function pct(n, d) {
  return d ? `${((n / d) * 100).toFixed(1).replace('.', ',')}%` : '0%';
}
function uniqueValues(rows, key) {
  if (!key) return [];
  const set = new Set();
  rows.forEach((r) => {
    const v = norm(r[key]);
    if (v !== '') set.add(v);
  });
  return [...set].sort((a, b) => a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }));
}
function countBy(rows, key, includeBlank = true) {
  const m = new Map();
  rows.forEach((r) => {
    const v = norm(key ? r[key] : null);
    const k = v === '' ? (includeBlank ? '(Kosong)' : null) : v;
    if (k !== null) m.set(k, (m.get(k) || 0) + 1);
  });
  return [...m.entries()].map(([label, count]) => ({ label, count }));
}
function sortEntries(entries, mode = 'count') {
  const a = [...entries];
  if (mode === 'alpha') {
    a.sort((x, y) => x.label.localeCompare(y.label, 'id', { numeric: true, sensitivity: 'base' }));
  } else {
    a.sort((x, y) => y.count - x.count || x.label.localeCompare(y.label, 'id', { numeric: true, sensitivity: 'base' }));
  }
  return a;
}

function HorizontalBarList({ entries, color = COLORS[0], emptyText = 'Tidak ada data.' }) {
  if (!entries.length) return <p className="text-xs text-slate-400 py-8 text-center">{emptyText}</p>;
  const max = Math.max(1, ...entries.map((e) => e.count));
  return (
    <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
      {entries.map((item, idx) => (
        <div key={`${item.label}-${idx}`} className="grid grid-cols-12 gap-2 items-center text-xs">
          <span className="col-span-5 truncate font-semibold text-slate-700" title={item.label}>{item.label}</span>
          <div className="col-span-5 h-3.5 bg-slate-100 rounded-lg overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(item.count / max) * 100}%` }}
              transition={{ duration: 0.35 }}
              className="h-full rounded-lg"
              style={{ backgroundColor: Array.isArray(color) ? color[idx % color.length] : color }}
            />
          </div>
          <strong className="col-span-2 text-right text-slate-900 font-mono">{fmt(item.count)}</strong>
        </div>
      ))}
    </div>
  );
}

export default function AnalisisMahasiswaPage() {
  const { showToast } = useToast();

  const [allRows, setAllRows] = useState([]);
  const [allHeaders, setAllHeaders] = useState([]);
  const [columnStats, setColumnStats] = useState([]);
  const [sourceMeta, setSourceMeta] = useState({ fileName: '', sheetName: '', rowCount: 0, columnCount: 0 });
  const [filters, setFilters] = useState({ mapel: '', dana: '', prov: '', kab: '', laporStatus: '', statusAktif: '' });
  const [sortState, setSortState] = useState({ prov: 'count', kab: 'count' });
  const [exploreCol, setExploreCol] = useState('');
  const { peserta, loading: loadingInitial, refreshing: refreshingPortal, forceRefresh: forceRefreshMonitoring } = useMonitoringData();
  const loadingPortal = loadingInitial || refreshingPortal;
  const [verRecords, setVerRecords] = useState([]);
  const [viewMode, setViewMode] = useState('both'); // 'both' | 'massal' | 'individu'
  const [individuSearch, setIndividuSearch] = useState('');
  const [individuPage, setIndividuPage] = useState(1);
  const individuPageSize = 25;
  const [selectedIndividu, setSelectedIndividu] = useState(null);
  const [exportingPpt, setExportingPpt] = useState(false);

  const resolveHeader = useCallback(
    (target) => {
      const wanted = normalizeHeader(target);
      return allHeaders.find((h) => normalizeHeader(h) === wanted) || null;
    },
    [allHeaders]
  );

  const fields = useMemo(
    () => ({
      mapel: resolveHeader('Bidang Studi') || resolveHeader('Mapel') || resolveHeader('Mata Pelajaran'),
      dana: resolveHeader('Sumber Dana'),
      prov: resolveHeader('Provinsi Tugas') || resolveHeader('Provinsi Tempat Tugas') || resolveHeader('Provinsi'),
      kab: resolveHeader('Kabupaten/Kota') || resolveHeader('Kabupaten Tempat Tugas') || resolveHeader('Kabupaten'),
      laporStatus: resolveHeader('Status Lapor Diri'),
      statusAktif: resolveHeader('Status Aktif'),
    }),
    [resolveHeader]
  );

  const computeColumnStats = (rows, headers) =>
    headers.map((name) => {
      const vals = rows.map((r) => r[name]);
      const filled = vals.filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
      const unique = new Set(filled.map((v) => (v instanceof Date ? v.toISOString() : String(v)))).size;
      const numeric = filled.length > 0 && filled.every((v) => typeof v === 'number');
      const dates = filled.length > 0 && filled.every((v) => v instanceof Date);
      return {
        name,
        filled: filled.length,
        missing: rows.length - filled.length,
        unique,
        type: numeric ? 'Numerik' : dates ? 'Tanggal' : 'Teks/kategori',
        sensitive: !safeHeader(name),
      };
    });

  const ingestDataset = useCallback((cleanRows, headers, meta) => {
    const safeCols = headers.filter(safeHeader);
    const sanitizedRows = cleanRows.map((r) => {
      const obj = {};
      headers.forEach((h) => {
        const v = r[h];
        obj[h] = v instanceof Date ? v.toISOString().slice(0, 10) : v ?? '';
      });
      return obj;
    });
    setAllHeaders(headers);
    setAllRows(sanitizedRows);
    setColumnStats(computeColumnStats(cleanRows, headers));
    setSourceMeta(meta);
    setFilters({ mapel: '', dana: '', prov: '', kab: '', laporStatus: '', statusAktif: '' });
    const excludeExplore = new Set(['No', 'Nomor Akun', 'Nama Lengkap']);
    const firstExplore =
      safeCols.find((h) => !excludeExplore.has(h) && !['Bidang Studi', 'Sumber Dana', 'Provinsi Tugas', 'Kabupaten/Kota'].includes(h)) ||
      safeCols.find((h) => !excludeExplore.has(h)) ||
      safeCols[0] ||
      '';
    setExploreCol(firstExplore);
  }, []);

  const loadVerRecords = useCallback(async () => {
    try {
      const verRes = await callApi('verifikasi.list', {}, { silent: true });
      setVerRecords(verRes?.ok ? (verRes.data?.records || []) : []);
    } catch {
      // ignore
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
      const list = (peserta || []).filter((p) => p.statusAktif !== 'Non-Aktif');
      const verMap = new Map();
      verRecords.forEach((v) => {
        verMap.set(String(v.noAkun || '').trim(), v);
      });

      const rows = list.map((p, idx) => {
        const ld = p.laporDiri || {};
        const v = verMap.get(String(p.noAkun || '').trim()) || {};
        const isNonAktif = p.statusAktif === 'Non-Aktif';
        const autoLin = isNonAktif
          ? 'Non-Aktif (Dikecualikan)'
          : (v.autoLinearity?.status || ld.autoLinearityStatus || (ld.filled ? 'Menunggu Evaluasi' : 'Belum Mengisi'));
        const statusLaporLabel = isNonAktif
          ? 'Non-Aktif (Dikecualikan)'
          : (ld.filled ? 'Sudah Lapor Diri' : 'Belum Lapor Diri');
        const bidStudi = p.mapel && p.mapel !== '-' ? p.mapel : '';
        const provTugas = ld.sat_prov_nama || p.provinsiTugas || ld.dom_prov_nama || p.provinsi || '';
        const kabTugas = ld.sat_kab_nama || p.kabupatenTugas || ld.dom_kab_nama || p.kabupaten || '';
        const tempatTugas = ld.satker_nama || (p.instansi && p.instansi !== '-' ? p.instansi : '');
        const rplInfo = p.rpl?.filled
          ? (p.rpl.assessment ? `Dinilai (${Number(p.rpl.assessment.rataRata || 0).toFixed(1)})` : p.rpl.verifStatus || 'Sudah Isi')
          : 'Belum Isi';
        const ukinInfo =
          p.praUkin?.linkVideo || p.praUkin?.linkPerangkat
            ? `${p.praUkin.verifVideo || 'Belum'} / ${p.praUkin.verifPerangkat || 'Belum'}`
            : 'Belum Isi';

        return {
          No: idx + 1,
          'Nomor Akun': p.noAkun,
          'Nama Lengkap': p.nama,
          'Bidang Studi': bidStudi,
          'Sumber Dana': p.sumberDana || '',
          'Provinsi Tugas': provTugas,
          'Kabupaten/Kota': kabTugas,
          'Tempat Tugas': tempatTugas,
          Jenjang: ld.JenjangMengajar || p.jenjang || '',
          'Kategori Peserta': p.kategoriPeserta || '',
          Gelombang: p.gelombang || '',
          'Status Guru': ld.statusGuru || p.statusGuru || '',
          'Jenis Kelamin': p.jk && p.jk !== '-' ? p.jk : '',
          Kelas: p.kelas && p.kelas !== 'Belum Diplot' ? p.kelas : 'Belum Diplot',
          'Wali Kelas': p.waliKelas || '',
          'Status Lapor Diri': statusLaporLabel,
          'Deteksi Linieritas': autoLin,
          'Verifikasi Linieritas': v.overallStatus || (ld.filled ? 'Belum Diverifikasi' : 'Belum Mengisi'),
          'Status RPL': rplInfo,
          'Status Pra UKIN': ukinInfo,
          'Status Aktif': p.statusAktif || 'Aktif',
          'Jenjang Ijazah Acuan': ld.jenjangPendidikan || '',
          'Kategori PT': ld.jenisPt || '',
          'Perguruan Tinggi S1': ld.s1Univ || '',
          'Program Studi S1': ld.s1Prodi || '',
        };
      });

      if (!rows.length) {
        setAllHeaders([]);
        setAllRows([]);
        return;
      }
      const headers = Object.keys(rows[0]);
      ingestDataset(rows, headers, {
        fileName: 'Progres Lapor Diri & Database Peserta (Satu Atap)',
        sheetName: 'Sinkron Live',
        rowCount: rows.length,
        columnCount: headers.length,
      });
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyinkronkan data analisis.');
    }
  }, [peserta, verRecords, ingestDataset, showToast]);

  const getFilterMap = (except = null) => {
    const out = {};
    ['mapel', 'dana', 'prov', 'kab', 'laporStatus', 'statusAktif'].forEach((k) => {
      if (k !== except && fields[k] && filters[k]) out[fields[k]] = filters[k];
    });
    return out;
  };

  const applyFilters = (rows, filterObj) =>
    rows.filter((r) => Object.entries(filterObj).every(([k, v]) => norm(r[k]) === v));

  const filtered = useMemo(() => applyFilters(allRows, getFilterMap()), [allRows, filters, fields]);

  const filterOptions = useMemo(() => {
    const opts = {};
    ['mapel', 'dana', 'prov', 'kab', 'laporStatus', 'statusAktif'].forEach((k) => {
      const col = fields[k];
      if (!col) {
        opts[k] = [];
        return;
      }
      const base = applyFilters(allRows, getFilterMap(k));
      opts[k] = countBy(base, col, false).sort((a, b) => a.label.localeCompare(b.label, 'id', { numeric: true, sensitivity: 'base' }));
    });
    return opts;
  }, [allRows, filters, fields]);

  const handleFilterChange = (key, val) => {
    const next = { ...filters, [key]: val };
    // Reconcile dependent filters (kab -> prov)
    if (next.kab && fields.kab) {
      const hasKab = allRows.some((r) => norm(r[fields.kab]) === next.kab && (!next.prov || !fields.prov || norm(r[fields.prov]) === next.prov));
      if (!hasKab) next.kab = '';
    }
    setFilters(next);
  };

  const mapelEntries = useMemo(() => sortEntries(countBy(filtered, fields.mapel), 'count'), [filtered, fields.mapel]);
  const danaEntries = useMemo(() => sortEntries(countBy(filtered, fields.dana), 'count'), [filtered, fields.dana]);
  const provEntries = useMemo(() => sortEntries(countBy(filtered, fields.prov), sortState.prov), [filtered, fields.prov, sortState.prov]);
  const kabEntries = useMemo(() => sortEntries(countBy(filtered, fields.kab), sortState.kab), [filtered, fields.kab, sortState.kab]);

  const crossDana = useMemo(() => {
    const labels = mapelEntries.map((x) => x.label);
    const danaNames = uniqueValues(filtered, fields.dana);
    return {
      labels,
      series: danaNames.map((name) => ({
        label: name,
        data: labels.map((lbl) => filtered.filter((r) => norm(r[fields.mapel]) === lbl && norm(r[fields.dana]) === name).length),
      })),
    };
  }, [filtered, mapelEntries, fields]);

  const crossProv = useMemo(() => {
    const labels = mapelEntries.map((x) => x.label);
    const provNames = uniqueValues(filtered, fields.prov);
    return {
      labels,
      series: provNames.map((name) => ({
        label: name,
        data: labels.map((lbl) => filtered.filter((r) => norm(r[fields.mapel]) === lbl && norm(r[fields.prov]) === name).length),
      })),
    };
  }, [filtered, mapelEntries, fields]);

  const safeExploreHeaders = useMemo(
    () => allHeaders.filter((h) => safeHeader(h) && !['No', 'Nomor Akun', 'Nama Lengkap'].includes(h)),
    [allHeaders]
  );
  const exploreEntries = useMemo(() => (exploreCol ? sortEntries(countBy(filtered, exploreCol, true), 'count') : []), [filtered, exploreCol]);

  const individuFiltered = useMemo(() => {
    const q = individuSearch.trim().toLowerCase();
    if (!q) return filtered;
    return filtered.filter((r) =>
      `${r['Nomor Akun']} ${r['Nama Lengkap']} ${r['Bidang Studi']} ${r['Sumber Dana']} ${r['Provinsi Tugas']} ${r['Kabupaten/Kota']} ${r['Tempat Tugas']} ${r.Kelas}`
        .toLowerCase()
        .includes(q)
    );
  }, [filtered, individuSearch]);

  const individuTotalPages = Math.max(1, Math.ceil(individuFiltered.length / individuPageSize));
  const safeIndividuPage = Math.min(individuPage, individuTotalPages);
  const pagedIndividu = useMemo(
    () => individuFiltered.slice((safeIndividuPage - 1) * individuPageSize, safeIndividuPage * individuPageSize),
    [individuFiltered, safeIndividuPage]
  );

  useEffect(() => {
    setIndividuPage(1);
  }, [individuSearch, filters]);

  const handleDownloadXlsxMassal = async () => {
    if (!individuFiltered.length) return;
    const XLSX = await loadXlsx();
    const exportCols = allHeaders;
    const aoa = [
      exportCols,
      ...individuFiltered.map((row) => exportCols.map((h) => String(row[h] ?? ''))),
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
    for (let R = range.s.r; R <= range.e.r; R++) {
      for (let C = range.s.c; C <= range.e.c; C++) {
        const ref = XLSX.utils.encode_cell({ r: R, c: C });
        if (ws[ref]) {
          ws[ref].t = 's';
          ws[ref].z = '@';
        }
      }
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Analisis_Mahasiswa');
    const stamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `Analisis_Mahasiswa_PPG_${stamp}.xlsx`);
    showToast('success', `Berhasil mengekspor ${individuFiltered.length.toLocaleString('id-ID')} data mahasiswa (.xlsx).`);
  };

  const qualitySummary = useMemo(() => {
    const empty = columnStats.filter((x) => x.filled === 0).length;
    const constant = columnStats.filter((x) => x.filled > 0 && x.unique <= 1).length;
    const manyMissing = columnStats.filter((x) => x.missing > 0 && x.missing / Math.max(1, sourceMeta.rowCount || allRows.length) > 0.5).length;
    return { totalCols: columnStats.length, empty, constant, manyMissing };
  }, [columnStats, sourceMeta.rowCount, allRows.length]);

  const handleDownloadPpt = async () => {
    if (!filtered.length) return;
    setExportingPpt(true);
    try {
      const PptxGen = await loadPptxGen();
      const pptx = new PptxGen();
      pptx.layout = 'LAYOUT_WIDE';
      pptx.title = 'Laporan Analisis Data Peserta PPG';

      const makeSlide = (title, subtitle) => {
        const slide = pptx.addSlide();
        slide.background = { color: 'F5F7FB' };
        slide.addText(title, { x: 0.5, y: 0.35, w: 12.2, h: 0.5, fontSize: 22, bold: true, color: '17243A' });
        slide.addText(subtitle, { x: 0.5, y: 0.88, w: 12.2, h: 0.35, fontSize: 10, color: '65758B' });
        return slide;
      };

      const addEntriesSlide = (title, subtitle, entries, colorHex) => {
        const slide = makeSlide(title, subtitle);
        const top = entries.slice(0, 16);
        const maxVal = Math.max(1, ...top.map((e) => e.count));
        top.forEach((item, i) => {
          const y = 1.45 + i * 0.34;
          slide.addText(item.label, { x: 0.55, y, w: 3.6, h: 0.28, fontSize: 10, color: '34445A' });
          const bw = Math.max(0.05, 7.2 * (item.count / maxVal));
          slide.addShape(pptx.ShapeType.rect, { x: 4.3, y: y + 0.05, w: bw, h: 0.18, fill: { color: colorHex }, line: { transparency: 100 } });
          slide.addText(`${fmt(item.count)} (${pct(item.count, filtered.length)})`, { x: 11.6, y, w: 1.3, h: 0.28, fontSize: 10, bold: true, align: 'right', color: '17243A' });
        });
      };

      addEntriesSlide('Distribusi Bidang Studi / Mapel', `Total peserta filter aktif: ${fmt(filtered.length)}`, mapelEntries, '2865D7');
      addEntriesSlide('Komposisi Sumber Dana', 'Sumber pembiayaan peserta PPG', danaEntries, '1C9B91');
      addEntriesSlide('Distribusi Provinsi Tempat Tugas', `Urutan: ${sortState.prov === 'count' ? 'Terbanyak' : 'A-Z'}`, provEntries, '8068C8');
      addEntriesSlide('Distribusi Kabupaten / Kota Tempat Tugas', `Urutan: ${sortState.kab === 'count' ? 'Terbanyak' : 'A-Z'}`, kabEntries, 'E5A33A');

      const stamp = new Date().toISOString().slice(0, 10);
      await pptx.writeFile({ fileName: `Laporan_Analisis_Peserta_${stamp}.pptx` });
      showToast('success', 'Ringkasan PPT berhasil diunduh.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal membuat PPT.');
    } finally {
      setExportingPpt(false);
    }
  };

  // Donut calculation untuk Sumber Dana
  const danaTotal = danaEntries.reduce((acc, d) => acc + d.count, 0) || 1;
  const donutRadius = 48;
  const donutCirc = 2 * Math.PI * donutRadius;

  return (
    <PageTransition className="space-y-5">
      {/* Header */}
      <div className="ppg-hero rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-white/80">
            Dashboard Laporan Satu Atap
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold mt-1">Analisis Data Mahasiswa PPG</h2>
          <p className="text-xs sm:text-sm text-white/85 mt-1">
            Bersumber langsung dari data Progres Lapor Diri &amp; Database Peserta (Khusus Peserta Aktif): bidang studi, sumber dana, wilayah tugas, linieritas, &amp; ekspor PPT.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button variant="emerald" size="sm" icon={RefreshCw} loading={loadingPortal} onClick={loadPortalData}>
            Muat Ulang Data Live
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={FileSpreadsheet}
            disabled={!individuFiltered.length}
            onClick={handleDownloadXlsxMassal}
            className="bg-white/10 text-white border-white/25 hover:bg-white/20"
          >
            Ekspor Excel (.xlsx)
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            disabled={!filtered.length}
            loading={exportingPpt}
            onClick={handleDownloadPpt}
            className="bg-white/10 text-white border-white/25 hover:bg-white/20"
          >
            Unduh PPT
          </Button>
        </div>
      </div>

      {/* Mode Switcher: Massal + Individu */}
      {loadingInitial && allRows.length === 0 && (
        <LoadingBanner
          title="Memproses analisis data awal mahasiswa aktif..."
          subtitle="Menghimpun distribusi bidang studi, sumber dana, wilayah tugas, & status linieritas."
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone="info" icon={Database}>
            {sourceMeta.fileName ? `${sourceMeta.fileName} • ${sourceMeta.sheetName}` : 'Menyelaraskan data dari Progres Lapor Diri...'}
          </Badge>
          <span>
            {allRows.length ? `${fmt(allRows.length)} peserta • ${fmt(allHeaders.length)} header` : loadingPortal ? 'Memuat...' : 'Data kosong'}
          </span>
        </div>
        <div className="inline-flex p-1 bg-slate-200/70 rounded-xl gap-1">
          {[
            { id: 'both', label: 'Massal & Individu' },
            { id: 'massal', label: 'Data Massal (Grafik)' },
            { id: 'individu', label: 'Data Individu' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewMode === m.id ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {!allRows.length ? (
        <Card className="border-2 border-dashed border-slate-300 text-center py-12">
          <FileSpreadsheet className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-extrabold text-slate-800">
            {loadingPortal ? 'Memuat Data Analisis Mahasiswa...' : 'Belum Ada Data Peserta'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto mt-1 mb-4">
            Data analisis otomatis diambil dari Progres Lapor Diri dan Master Data Peserta portal.
          </p>
        </Card>
      ) : (
        <>
          {/* 5 KPI */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Card className="p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Total Peserta</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{fmt(filtered.length)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Sesuai filter aktif</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Bidang Studi</p>
              <p className="text-2xl font-extrabold text-blue-700 mt-1">{fmt(uniqueValues(filtered, fields.mapel).length)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Mapel berbeda</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Sumber Dana</p>
              <p className="text-2xl font-extrabold text-teal-700 mt-1">{fmt(uniqueValues(filtered, fields.dana).length)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Kategori pendanaan</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Provinsi Tugas</p>
              <p className="text-2xl font-extrabold text-violet-700 mt-1">{fmt(uniqueValues(filtered, fields.prov).length)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Provinsi terwakili</p>
            </Card>
            <Card className="p-4 col-span-2 sm:col-span-1">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Kabupaten / Kota</p>
              <p className="text-2xl font-extrabold text-amber-700 mt-1">{fmt(uniqueValues(filtered, fields.kab).length)}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Wilayah terwakili</p>
            </Card>
          </div>

          {/* Filter Silang */}
          <Card
            title="Filter Analisis Silang"
            headerRight={
              <Button
                variant="outline"
                size="sm"
                icon={RotateCcw}
                onClick={() => setFilters({ mapel: '', dana: '', prov: '', kab: '', laporStatus: '', statusAktif: '' })}
              >
                Reset Filter
              </Button>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              {[
                { key: 'mapel', label: 'Bidang Studi', empty: 'Semua Bidang Studi' },
                { key: 'dana', label: 'Sumber Dana', empty: 'Semua Sumber Dana' },
                { key: 'prov', label: 'Provinsi Tugas', empty: 'Semua Provinsi Tugas' },
                { key: 'kab', label: 'Kabupaten/Kota', empty: 'Semua Kabupaten/Kota' },
                { key: 'laporStatus', label: 'Status Lapor Diri', empty: 'Semua Status Lapor Diri' },
                { key: 'statusAktif', label: 'Status Aktif', empty: 'Aktif & Non-Aktif' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">{f.label}</label>
                  <Select value={filters[f.key]} onChange={(e) => handleFilterChange(f.key, e.target.value)} disabled={!fields[f.key]}>
                    <option value="">{f.empty}</option>
                    {(filterOptions[f.key] || []).map((opt) => (
                      <option key={opt.label} value={opt.label}>
                        {opt.label} ({fmt(opt.count)})
                      </option>
                    ))}
                  </Select>
                </div>
              ))}
            </div>
          </Card>

          {(viewMode === 'both' || viewMode === 'massal') && (
            <>
          {/* 4 Distribusi Utama */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card title="Distribusi Bidang Studi" icon={BookOpen}>
              <HorizontalBarList entries={mapelEntries} color={COLORS[0]} />
            </Card>

            <Card title="Distribusi Sumber Dana" icon={Wallet}>
              {!danaEntries.length ? (
                <p className="text-xs text-slate-400 py-8 text-center">Tidak ada data.</p>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
                  <div className="relative w-36 h-36 shrink-0">
                    <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                      <circle cx="60" cy="60" r={donutRadius} fill="none" stroke="#e2e8f0" strokeWidth="18" />
                      {(() => {
                        let offset = 0;
                        return danaEntries.map((item, idx) => {
                          const arc = (item.count / danaTotal) * donutCirc;
                          const seg = (
                            <circle
                              key={item.label}
                              cx="60" cy="60" r={donutRadius}
                              fill="none"
                              stroke={COLORS[idx % COLORS.length]}
                              strokeWidth="18"
                              strokeDasharray={`${arc} ${donutCirc}`}
                              strokeDashoffset={-offset}
                            />
                          );
                          offset += arc;
                          return seg;
                        });
                      })()}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-lg font-extrabold text-slate-900">{fmt(filtered.length)}</span>
                      <span className="text-[10px] text-slate-500">Peserta</span>
                    </div>
                  </div>
                  <div className="flex-1 w-full space-y-2 text-xs">
                    {danaEntries.map((d, idx) => (
                      <div key={d.label} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50">
                        <span className="flex items-center gap-2 font-semibold text-slate-800">
                          <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                          {d.label}
                        </span>
                        <span className="font-bold text-slate-900">{fmt(d.count)} ({pct(d.count, danaTotal)})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <Card
              title="Distribusi Provinsi Tugas"
              icon={MapPin}
              headerRight={
                <div className="flex gap-1">
                  <Button variant={sortState.prov === 'count' ? 'primary' : 'outline'} size="sm" onClick={() => setSortState((p) => ({ ...p, prov: 'count' }))}>Terbanyak</Button>
                  <Button variant={sortState.prov === 'alpha' ? 'primary' : 'outline'} size="sm" onClick={() => setSortState((p) => ({ ...p, prov: 'alpha' }))}>A–Z</Button>
                </div>
              }
            >
              <HorizontalBarList entries={provEntries} color={COLORS[1]} />
            </Card>

            <Card
              title="Distribusi Kabupaten/Kota"
              icon={MapPin}
              headerRight={
                <div className="flex gap-1">
                  <Button variant={sortState.kab === 'count' ? 'primary' : 'outline'} size="sm" onClick={() => setSortState((p) => ({ ...p, kab: 'count' }))}>Terbanyak</Button>
                  <Button variant={sortState.kab === 'alpha' ? 'primary' : 'outline'} size="sm" onClick={() => setSortState((p) => ({ ...p, kab: 'alpha' }))}>A–Z</Button>
                </div>
              }
            >
              <HorizontalBarList entries={kabEntries} color={COLORS[2]} />
            </Card>
          </div>

          {/* Hubungan Antarvariabel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card title="Bidang Studi × Sumber Dana" icon={BarChart3}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Bidang Studi</th>
                      {crossDana.series.map((s) => <th key={s.label} className="px-3 py-2 text-right">{s.label}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {crossDana.labels.map((lbl, rIdx) => (
                      <tr key={lbl}>
                        <td className="px-3 py-2 font-semibold text-slate-800">{lbl}</td>
                        {crossDana.series.map((s) => (
                          <td key={s.label} className="px-3 py-2 text-right font-mono font-bold text-slate-900">{fmt(s.data[rIdx])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card title="Bidang Studi × Provinsi Tugas" icon={BarChart3}>
              <div className="overflow-x-auto max-h-72">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                    <tr>
                      <th className="px-3 py-2">Bidang Studi</th>
                      {crossProv.series.map((s) => <th key={s.label} className="px-3 py-2 text-right">{s.label}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {crossProv.labels.map((lbl, rIdx) => (
                      <tr key={lbl}>
                        <td className="px-3 py-2 font-semibold text-slate-800">{lbl}</td>
                        {crossProv.series.map((s) => (
                          <td key={s.label} className="px-3 py-2 text-right font-mono font-bold text-slate-900">{fmt(s.data[rIdx])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* 4 Temuan Otomatis */}
          <Card title="Temuan Otomatis" icon={Users}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { tag: 'Mapel Terbanyak', top: mapelEntries[0] },
                { tag: 'Sumber Dana Dominan', top: danaEntries[0] },
                { tag: 'Provinsi Terbanyak', top: sortEntries(countBy(filtered, fields.prov), 'count')[0] },
                { tag: 'Kabupaten / Kota Terbanyak', top: sortEntries(countBy(filtered, fields.kab), 'count')[0] },
              ].map((ins) => (
                <div key={ins.tag} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">{ins.tag}</span>
                  <strong className="block text-sm text-slate-900 mt-1">{ins.top ? ins.top.label : 'Belum tersedia'}</strong>
                  <span className="text-xs text-slate-500">
                    {ins.top ? `${fmt(ins.top.count)} peserta (${pct(ins.top.count, filtered.length)})` : '-'}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Eksplorasi Variabel Lainnya */}
          <Card title="Eksplorasi Variabel Lainnya" subtitle="Kolom identitas pribadi otomatis disembunyikan untuk privasi.">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                <Select value={exploreCol} onChange={(e) => setExploreCol(e.target.value)}>
                  {safeExploreHeaders.map((h) => <option key={h} value={h}>{h}</option>)}
                </Select>
                <p className="md:col-span-2 text-xs text-slate-600">
                  Menampilkan distribusi kategori untuk kolom <strong>{exploreCol || '-'}</strong> pada {fmt(filtered.length)} baris terfilter.
                </p>
              </div>
              <HorizontalBarList entries={exploreEntries.slice(0, 15)} color={COLORS} />
              <div className="max-h-64 overflow-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Nilai / Kategori</th>
                      <th className="px-3 py-2 text-right">Jumlah</th>
                      <th className="px-3 py-2 text-right">Persentase</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {exploreEntries.map((e) => (
                      <tr key={e.label}>
                        <td className="px-3 py-2 font-medium text-slate-800">{e.label}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold">{fmt(e.count)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-500">{pct(e.count, filtered.length)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>

          {/* Kualitas Data */}
          <Card title="Kualitas dan Kelengkapan Data" subtitle="Pemeriksaan kelengkapan seluruh header data mahasiswa.">
            <div className="flex flex-wrap gap-2 mb-3 text-xs">
              <Badge tone="info">{fmt(qualitySummary.totalCols)} Kolom Diperiksa</Badge>
              <Badge tone="danger">{fmt(qualitySummary.empty)} Kosong Semua</Badge>
              <Badge tone="warning">{fmt(qualitySummary.constant)} Tanpa Variasi</Badge>
              <Badge tone="warning">{fmt(qualitySummary.manyMissing)} &gt;50% Kosong</Badge>
            </div>
            <div className="max-h-72 overflow-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Nama Kolom</th>
                    <th className="px-3 py-2">Tipe</th>
                    <th className="px-3 py-2 text-right">Terisi</th>
                    <th className="px-3 py-2 text-right">Kosong</th>
                    <th className="px-3 py-2 text-right">Unik</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {columnStats.map((c) => {
                    const rowMax = Math.max(1, sourceMeta.rowCount || allRows.length);
                    let st = { label: 'Tersedia', tone: 'success' };
                    if (c.filled === 0) st = { label: 'Kosong semua', tone: 'danger' };
                    else if (c.unique <= 1) st = { label: 'Tidak bervariasi', tone: 'warning' };
                    else if (c.missing / rowMax > 0.5) st = { label: 'Banyak kosong', tone: 'warning' };
                    return (
                      <tr key={c.name}>
                        <td className="px-3 py-2 font-semibold text-slate-800">{c.name}</td>
                        <td className="px-3 py-2 text-slate-600">{c.type}</td>
                        <td className="px-3 py-2 text-right font-mono">{fmt(c.filled)}</td>
                        <td className="px-3 py-2 text-right font-mono">{fmt(c.missing)}</td>
                        <td className="px-3 py-2 text-right font-mono">{fmt(c.unique)}</td>
                        <td className="px-3 py-2"><Badge tone={st.tone}>{st.label}</Badge></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
            </>
          )}

          {(viewMode === 'both' || viewMode === 'individu') && (
            <Card
              title={`Data Individu Mahasiswa PPG (${fmt(individuFiltered.length)} dari ${fmt(allRows.length)} Peserta)`}
              subtitle="Menampilkan rincian per mahasiswa sesuai filter analisis silang; klik Detail untuk melihat seluruh header individu."
              icon={UserCheck}
              headerRight={
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={individuSearch}
                    onChange={(e) => setIndividuSearch(e.target.value)}
                    placeholder="Cari nama, no akun, kabupaten, sekolah..."
                    className="pl-9"
                  />
                </div>
              }
            >
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                    <tr>
                      <th className="px-3.5 py-2.5">Nomor Akun &amp; Nama Lengkap</th>
                      <th className="px-3.5 py-2.5">Bidang Studi</th>
                      <th className="px-3.5 py-2.5">Sumber Dana</th>
                      <th className="px-3.5 py-2.5">Provinsi Tugas</th>
                      <th className="px-3.5 py-2.5">Kabupaten/Kota</th>
                      <th className="px-3.5 py-2.5">Tempat Tugas &amp; Kelas</th>
                      <th className="px-3.5 py-2.5">Lapor Diri &amp; Status</th>
                      <th className="px-3.5 py-2.5">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedIndividu.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                          Tidak ada mahasiswa individu yang cocok dengan filter / pencarian.
                        </td>
                      </tr>
                    ) : (
                      pagedIndividu.map((row) => (
                        <tr key={row['Nomor Akun']} className="hover:bg-slate-50">
                          <td className="px-3.5 py-2.5">
                            <p className="font-bold text-slate-900">{row['Nama Lengkap']}</p>
                            <p className="font-mono text-slate-500">{row['Nomor Akun']}</p>
                          </td>
                          <td className="px-3.5 py-2.5 font-semibold text-slate-800">{row['Bidang Studi'] || <span className="text-slate-400">(Kosong)</span>}</td>
                          <td className="px-3.5 py-2.5">{row['Sumber Dana'] ? <Badge tone="info">{row['Sumber Dana']}</Badge> : <span className="text-slate-400">(Kosong)</span>}</td>
                          <td className="px-3.5 py-2.5">{row['Provinsi Tugas'] || <span className="text-slate-400">(Kosong)</span>}</td>
                          <td className="px-3.5 py-2.5">{row['Kabupaten/Kota'] || <span className="text-slate-400">(Kosong)</span>}</td>
                          <td className="px-3.5 py-2.5">
                            <p className="font-medium text-slate-800">{row['Tempat Tugas'] || '-'}</p>
                            <p className="text-[11px] text-slate-500">{row.Kelas} {row.Jenjang ? `• ${row.Jenjang}` : ''}</p>
                          </td>
                          <td className="px-3.5 py-2.5 space-y-1">
                            <Badge tone={row['Status Lapor Diri'] === 'Sudah Lapor Diri' ? 'success' : 'neutral'}>
                              {row['Status Lapor Diri']}
                            </Badge>
                            <div>
                              <Badge tone={row['Status Aktif'] === 'Aktif' ? 'info' : 'danger'}>
                                {row['Status Aktif']}
                              </Badge>
                            </div>
                          </td>
                          <td className="px-3.5 py-2.5">
                            <Button
                              variant="outline"
                              size="sm"
                              icon={Eye}
                              onClick={() => setSelectedIndividu(row)}
                            >
                              Detail
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={safeIndividuPage}
                totalPages={individuTotalPages}
                totalItems={individuFiltered.length}
                pageSize={individuPageSize}
                onPageChange={setIndividuPage}
                label="mahasiswa individu"
              />
            </Card>
          )}
        </>
      )}

      <Modal
        open={Boolean(selectedIndividu)}
        onClose={() => setSelectedIndividu(null)}
        title="Rincian Data Individu Mahasiswa"
        subtitle={selectedIndividu ? `${selectedIndividu['Nama Lengkap']} (${selectedIndividu['Nomor Akun']})` : ''}
        size="xl"
        footer={
          <Button variant="outline" onClick={() => setSelectedIndividu(null)}>
            Tutup
          </Button>
        }
      >
        {selectedIndividu && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {allHeaders.map((h) => (
              <div key={h} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="block text-[10px] font-bold uppercase text-slate-500">{h}</span>
                <strong className="block text-sm text-slate-900 mt-0.5 break-words">
                  {selectedIndividu[h] || '-'}
                </strong>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </PageTransition>
  );
}
