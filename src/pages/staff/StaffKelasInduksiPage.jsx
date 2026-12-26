import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookMarked, ExternalLink, RefreshCw, Search } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import PageTransition from '../../components/ui/PageTransition';
import PaginationBar from '../../components/ui/PaginationBar';
import LoadingBanner from '../../components/ui/LoadingBanner';
import { Input, Select } from '../../components/ui/Input';

/**
 * Tampilan Data Kelas Induksi khusus Staf / Dosen / Wali Kelas / Verifikator (Read-Only).
 * Otomatis umum jika kelasBinaan === 'ALL' / Admin, atau terfilter per kelas bila Wali Kelas.
 */
export default function StaffKelasInduksiPage() {
  const { user } = useAuth();
  const userPerms = Array.isArray(user?.permissions) ? user.permissions : [];
  const isAllScope =
    user?.role === 'admin' ||
    userPerms.includes('ALL') ||
    !user?.kelasBinaan ||
    user?.kelasBinaan === 'ALL';

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kelasFilter, setKelasFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await callApi('induksi.getResume', {}, { silent });
      if (res?.ok && Array.isArray(res.data?.rows)) {
        setRows(res.data.rows);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(rows.length > 0);
  }, [loadData]);

  const kelasOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(rows.map((r) => r.kelasInduksi).filter(Boolean))).sort()],
    [rows]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (isAllScope && kelasFilter !== 'ALL' && r.kelasInduksi !== kelasFilter) return false;
      if (q) {
        const hay = `${r.noAkun} ${r.nim || ''} ${r.nama} ${r.mapel || ''} ${r.kelasInduksi || ''} ${r.dosenInduksi || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, isAllScope, kelasFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, kelasFilter]);

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 ppg-text-primary flex items-center justify-center shrink-0">
            <BookMarked className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Data Kelas Induksi{!isAllScope ? ` (${user?.kelasBinaan})` : ''}
          </h2>
        </div>
        <Button variant="outline" size="sm" icon={RefreshCw} onClick={() => loadData(false)}>
          Refresh
        </Button>
      </div>

      {loading && rows.length === 0 && (
        <LoadingBanner
          title="Memuat data Kelas Induksi..."
          subtitle="Mengambil daftar peserta & penempatan kelas induksi."
        />
      )}

      <Card>
        <div className={`grid grid-cols-1 ${isAllScope ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-3`}>
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Nomor Akun, NIM, nama, kelas induksi, atau pengampu..."
              className="pl-9"
            />
          </div>
          {isAllScope && (
            <Select value={kelasFilter} onChange={(e) => setKelasFilter(e.target.value)}>
              <option value="ALL">Semua Kelas Induksi</option>
              {kelasOptions.filter((k) => k !== 'ALL').map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </Select>
          )}
        </div>
      </Card>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Peserta</th>
                <th className="px-4 py-3">Bidang Studi</th>
                <th className="px-4 py-3">Kelas Induksi</th>
                <th className="px-4 py-3">Dosen / Pengampu</th>
                <th className="px-4 py-3">Link Grup WA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && rows.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Memuat data...</td></tr>
              ) : pagedRows.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Belum ada data Kelas Induksi.</td></tr>
              ) : (
                pagedRows.map((r) => (
                  <tr key={r.noAkun} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{r.nama}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {r.noAkun} {r.nim && r.nim !== '-' ? `• NIM ${r.nim}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{r.mapel || '-'}</td>
                    <td className="px-4 py-3">
                      <Badge tone={r.kelasInduksi && r.kelasInduksi !== 'BELUM DIPLOT' ? 'info' : 'warning'}>
                        {r.kelasInduksi || 'BELUM DIPLOT'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{r.dosenInduksi || '-'}</p>
                      {r.waDosen && <p className="font-mono text-[11px] text-slate-500">{r.waDosen}</p>}
                    </td>
                    <td className="px-4 py-3">
                      {r.linkGrup ? (
                        <a
                          href={r.linkGrup}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 ppg-text-primary font-bold hover:underline"
                        >
                          Buka Grup <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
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
    </PageTransition>
  );
}
