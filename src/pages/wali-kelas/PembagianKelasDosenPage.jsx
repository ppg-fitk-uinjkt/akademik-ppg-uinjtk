import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Link2,
  MessageCircle,
  Phone,
  Save,
  Search,
  UsersRound,
  XCircle,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { downloadDosenKelasExportXlsx } from '../../utils/excelTemplateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import PaginationBar from '../../components/ui/PaginationBar';
import PageTransition from '../../components/ui/PageTransition';
import { Input, Select } from '../../components/ui/Input';

function formatWaNumber(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export default function PembagianKelasDosenPage({ readOnly = false }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { peserta } = useMonitoringData({ intervalMs: 0 });

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kelasFilter, setKelasFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [groupLink, setGroupLink] = useState('');
  const [savingLink, setSavingLink] = useState(false);

  // State edit per baris mahasiswa { [noAkun]: { type: 'sudah'|'belum'|'', reason: '' } }
  const [rowEdits, setRowEdits] = useState({});
  const [savingRow, setSavingRow] = useState('');

  const loadStudents = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await callApi('kelas.getDosenStudents');
      if (res?.ok && Array.isArray(res.data)) {
        setStudents(res.data);
        const firstLink = res.data.find((s) => s.linkGrup)?.linkGrup || '';
        setGroupLink(firstLink);
        const edits = {};
        res.data.forEach((s) => {
          const st = String(s.statusGrup || '');
          if (st.toLowerCase().includes('sudah masuk grup')) {
            edits[s.noAkun] = { type: 'sudah', reason: '' };
          } else if (st.toLowerCase().includes('belum masuk grup')) {
            const parts = st.split(',');
            edits[s.noAkun] = { type: 'belum', reason: parts.slice(1).join(',').trim() };
          } else {
            edits[s.noAkun] = { type: '', reason: '' };
          }
        });
        setRowEdits(edits);
      }
    } catch (err) {
      if (!silent) showToast('error', err?.message || 'Gagal memuat daftar mahasiswa perwalian.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadStudents();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadStudents({ silent: true });
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [loadStudents]);

  const stats = useMemo(() => {
    let sudah = 0;
    let belum = 0;
    let empty = 0;
    students.forEach((s) => {
      const st = String(s.statusGrup || '').toLowerCase();
      if (st.includes('sudah masuk grup')) sudah++;
      else if (st.includes('belum masuk grup')) belum++;
      else empty++;
    });
    return { total: students.length, sudah, belum, empty };
  }, [students]);

  const kelasOptions = useMemo(
    () => [...new Set(students.map((s) => s.kelas).filter(Boolean))].sort(),
    [students]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (readOnly && kelasFilter !== 'ALL' && s.kelas !== kelasFilter) return false;
      const st = String(s.statusGrup || '').toLowerCase();
      if (statusFilter === 'sudah' && !st.includes('sudah masuk grup')) return false;
      if (statusFilter === 'belum' && !st.includes('belum masuk grup')) return false;
      if (statusFilter === 'empty' && (st.includes('sudah') || st.includes('belum'))) return false;
      if (q) {
        const hay = `${s.noAkun} ${s.nama} ${s.bidang} ${s.kota} ${s.provinsi} ${s.kelas}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, search, statusFilter, readOnly, kelasFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedFiltered = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, kelasFilter]);

  const handleSaveGroupLink = async () => {
    if (!groupLink.trim()) {
      showToast('error', 'Link Grup WhatsApp tidak boleh kosong.');
      return;
    }
    setSavingLink(true);
    try {
      const res = await callApi('kelas.updateGroupLink', {
        kelas: user?.kelasBinaan || 'ALL',
        linkGrup: groupLink.trim(),
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan link grup.');
      showToast('success', `Link Grup WA disimpan untuk ${res.updatedCount || students.length} mahasiswa aktif.`);
      loadStudents();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan link grup.');
    } finally {
      setSavingLink(false);
    }
  };

  const handleSaveStudentStatus = async (noAkun) => {
    const edit = rowEdits[noAkun] || { type: '', reason: '' };
    if (edit.type === 'belum' && !edit.reason.trim()) {
      showToast('error', 'Alasan wajib diisi apabila mahasiswa Belum Masuk Grup.');
      return;
    }
    const statusText =
      edit.type === 'sudah'
        ? 'Sudah Masuk Grup'
        : edit.type === 'belum'
          ? `Belum masuk grup, ${edit.reason.trim()}`
          : '';

    setSavingRow(noAkun);
    try {
      const res = await callApi('kelas.updateMhsGroupStatus', { noAkun, statusGrup: statusText });
      if (!res?.ok) throw new Error(res?.message || 'Gagal memperbarui status.');
      showToast('success', 'Status masuk grup mahasiswa diperbarui & tercatat di Log_Update.');
      loadStudents();
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui status.');
    } finally {
      setSavingRow('');
    }
  };

  return (
    <PageTransition className="space-y-5">
      {!readOnly && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Konfirmasi Mahasiswa &amp; Grup WA Kelas ({user?.kelasBinaan || 'Semua'})
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Kelola tautan Grup WA kelas, hubungi nomor pribadi/darurat mahasiswa aktif, dan catat status kehadiran grup.
            </p>
          </div>
          <Button
            variant="emerald"
            size="sm"
            icon={Download}
            disabled={!filtered.length}
            onClick={async () => {
              const total = await downloadDosenKelasExportXlsx(filtered, peserta);
              showToast('success', `Export Perwalian Kelas (.xlsx) diunduh (${total} mahasiswa).`);
            }}
          >
            Export Kelas (.xlsx)
          </Button>
        </div>
      )}

      {/* 4 Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card bodyClassName="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0"><UsersRound className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Total Mahasiswa</p><p className="text-xl font-extrabold text-slate-900">{stats.total}</p></div>
          </div>
        </Card>
        <Card bodyClassName="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0"><CheckCircle2 className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Sudah Masuk Grup</p><p className="text-xl font-extrabold text-emerald-700">{stats.sudah}</p></div>
          </div>
        </Card>
        <Card bodyClassName="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0"><XCircle className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Belum Masuk Grup</p><p className="text-xl font-extrabold text-rose-700">{stats.belum}</p></div>
          </div>
        </Card>
        <Card bodyClassName="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0"><Clock className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Belum Diisi</p><p className="text-xl font-extrabold text-amber-700">{stats.empty}</p></div>
          </div>
        </Card>
      </div>

      {/* Manajemen Link Grup WA */}
      {!readOnly && (
        <Card title="Tautan Grup WhatsApp Kelas Binaan" icon={Link2} accent="emerald">
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              value={groupLink}
              onChange={(e) => setGroupLink(e.target.value)}
              placeholder="https://chat.whatsapp.com/..."
              className="flex-1"
            />
            <Button variant="emerald" icon={Save} loading={savingLink} onClick={handleSaveGroupLink}>
              Simpan Link Grup WA
            </Button>
          </div>
        </Card>
      )}

      {/* Filter */}
      <Card>
        <div className={`grid grid-cols-1 ${readOnly ? 'md:grid-cols-4' : 'md:grid-cols-3'} gap-3`}>
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, no akun, bidang studi, atau asal daerah..."
              className="pl-9"
            />
          </div>
          {readOnly && (
            <Select value={kelasFilter} onChange={(e) => setKelasFilter(e.target.value)}>
              <option value="ALL">Semua Kelas</option>
              {kelasOptions.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </Select>
          )}
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">Semua Status Grup</option>
            <option value="sudah">Sudah Masuk Grup</option>
            <option value="belum">Belum Masuk Grup</option>
            <option value="empty">Belum Diisi</option>
          </Select>
        </div>
      </Card>

      {/* Table Mahasiswa */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Mahasiswa</th>
                <th className="px-4 py-3">Bidang &amp; Wilayah</th>
                <th className="px-4 py-3">Kontak WhatsApp</th>
                <th className="px-4 py-3">Status &amp; Alasan Grup</th>
                {!readOnly && <th className="px-4 py-3">Simpan</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={readOnly ? 4 : 5} className="px-4 py-8 text-center text-slate-500">Memuat data mahasiswa...</td></tr>
              ) : pagedFiltered.length === 0 ? (
                <tr><td colSpan={readOnly ? 4 : 5} className="px-4 py-8 text-center text-slate-500">Tidak ada mahasiswa aktif sesuai filter.</td></tr>
              ) : (
                pagedFiltered.map((s) => {
                  const edit = rowEdits[s.noAkun] || { type: '', reason: '' };
                  const rawDaruratNum = s.waDaruratRaw || (s.darurat && s.darurat !== '-' ? s.darurat.split('(')[0].trim() : '');
                  const waPribadi = formatWaNumber(s.waPribadi);
                  const waDarurat = formatWaNumber(rawDaruratNum);
                  return (
                    <tr key={s.noAkun} className="hover:bg-slate-50 align-top">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{s.nama}</p>
                        <p className="font-mono text-slate-500">{s.noAkun} · Kelas {s.kelas}</p>
                        <p className="text-[11px] text-slate-400">{s.ttl}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{s.bidang}</p>
                        <p className="text-slate-500">{s.kota}, {s.provinsi}</p>
                      </td>
                      <td className="px-4 py-3 space-y-2 min-w-[230px]">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">WA Pribadi</span>
                          {waPribadi ? (
                            <a
                              href={`https://wa.me/${waPribadi}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-sm"
                              title={`Chat WhatsApp ${s.waPribadi}`}
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                              <span className="font-mono">{s.waPribadi}</span>
                              <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
                            </a>
                          ) : (
                            <Badge tone="neutral">Belum tersedia</Badge>
                          )}
                        </div>

                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
                            Kontak Darurat {s.relasiDarurat ? `(${s.relasiDarurat})` : ''}
                          </span>
                          {waDarurat ? (
                            <a
                              href={`https://wa.me/${waDarurat}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold transition shadow-sm"
                              title={`Chat Kontak Darurat ${s.darurat}`}
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" />
                              <span className="font-mono">{rawDaruratNum}</span>
                              <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
                            </a>
                          ) : (
                            <span className="text-[11px] text-slate-400">-</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 space-y-2 min-w-[220px]">
                        <Select
                          value={edit.type}
                          disabled={readOnly}
                          onChange={(e) => setRowEdits((p) => ({ ...p, [s.noAkun]: { ...edit, type: e.target.value } }))}
                        >
                          <option value="">-- Belum Diisi --</option>
                          <option value="sudah">Sudah Masuk Grup</option>
                          <option value="belum">Belum Masuk Grup</option>
                        </Select>
                        {edit.type === 'belum' && (
                          <Input
                            value={edit.reason}
                            disabled={readOnly}
                            onChange={(e) => setRowEdits((p) => ({ ...p, [s.noAkun]: { ...edit, reason: e.target.value } }))}
                            placeholder="Alasan wajib diisi..."
                          />
                        )}
                      </td>
                      {!readOnly && (
                        <td className="px-4 py-3">
                          <Button
                            variant="primary"
                            size="sm"
                            icon={Save}
                            loading={savingRow === s.noAkun}
                            onClick={() => handleSaveStudentStatus(s.noAkun)}
                          >
                            Simpan
                          </Button>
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
          label="mahasiswa perwalian"
        />
      </div>
    </PageTransition>
  );
}
