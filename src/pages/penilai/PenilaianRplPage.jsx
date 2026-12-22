import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FolderOpen,
  Save,
  Search,
  Users,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import PageTransition from '../../components/ui/PageTransition';
import { FormField, Input, Textarea } from '../../components/ui/Input';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';

export default function PenilaianRplPage() {
  const { role } = useAuth();
  const { showToast } = useToast();

  const [list, setList] = useState([]);
  const [rubrik, setRubrik] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [scores, setScores] = useState({});
  const [catatanAkhir, setCatatanAkhir] = useState('');
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [listRes, rubRes] = await Promise.all([
        callApi('rpl.listForAssessor'),
        callApi('rpl.getRubrik'),
      ]);
      if (listRes?.ok && Array.isArray(listRes.data)) setList(listRes.data);
      if (rubRes?.ok && rubRes.data) setRubrik(rubRes.data);
    } catch (err) {
      if (!silent) showToast('error', err?.message || 'Gagal memuat daftar penilaian RPL.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadData({ silent: true });
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [loadData]);

  const stats = useMemo(() => {
    const total = list.length;
    const done = list.filter((x) => Boolean(x.assessment)).length;
    return { total, done, pending: total - done };
  }, [list]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((r) => {
      if (!q) return true;
      return `${r.noAkun} ${r.nama} ${r.mapel} ${r.kelas}`.toLowerCase().includes(q);
    });
  }, [list, query]);

  const openAssessModal = (row) => {
    setSelected(row);
    const existingScores = row.assessment?.scores || {};
    const init = {};
    (rubrik?.komponen || []).forEach((comp) => {
      init[comp.key] = {
        nilai: existingScores[comp.key]?.nilai ?? '',
        label: existingScores[comp.key]?.label || '',
        catatan: existingScores[comp.key]?.catatan || '',
      };
    });
    setScores(init);
    setCatatanAkhir(row.assessment?.catatanAkhir || '');
  };

  const liveRataRata = useMemo(() => {
    const comps = rubrik?.komponen || [];
    if (!comps.length) return 0;
    let sum = 0;
    let count = 0;
    comps.forEach((c) => {
      const v = Number(scores[c.key]?.nilai);
      if (scores[c.key]?.nilai !== '' && !Number.isNaN(v)) {
        sum += v;
        count++;
      }
    });
    return count > 0 ? sum / comps.length : 0;
  }, [rubrik, scores]);

  const isReadOnlyAdmin = role === 'admin';

  const handleSave = async () => {
    if (isReadOnlyAdmin) return;
    const comps = rubrik?.komponen || [];
    const incomplete = comps.some((c) => scores[c.key]?.nilai === '' || scores[c.key]?.nilai === undefined);
    if (incomplete) {
      showToast('error', 'Harap isi nilai untuk seluruh komponen rubrik RPL.');
      return;
    }
    setSaving(true);
    try {
      const res = await callApi('rpl.saveAssessment', {
        noAkun: selected.noAkun,
        nama: selected.nama,
        scores,
        rataRata: Number(liveRataRata.toFixed(2)),
        catatanAkhir,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan penilaian.');
      showToast('success', `Nilai RPL untuk ${selected.nama} disimpan (Rata-rata: ${liveRataRata.toFixed(1)}).`);
      setSelected(null);
      loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">
          {isReadOnlyAdmin ? 'Live Hasil Penilaian RPL (Hanya-Baca)' : 'Laman Penilaian Portofolio RPL'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          {isReadOnlyAdmin
            ? 'Monitoring live hasil penilaian oleh Penilai RPL. Admin tidak berhak mengisi/mengubah nilai; kelola rubrik & plotting di menu RPL.'
            : 'Daftar peserta yang diplot kepada Anda beserta folder Drive & rubrik penilaian dari Admin.'}
        </p>
      </div>

      {rubrik && (
        <StatusBanner tone="info" title={rubrik.judul}>
          {rubrik.deskripsi}
        </StatusBanner>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Peserta Diplot</p><p className="text-xl font-extrabold text-slate-900">{stats.total}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Sudah Dinilai</p><p className="text-xl font-extrabold text-emerald-700">{stats.done}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Clock className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Menunggu Penilaian</p><p className="text-xl font-extrabold text-amber-700">{stats.pending}</p></div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, no akun, kelas, atau mapel..."
            className="pl-9"
          />
        </div>
      </Card>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Peserta &amp; Mapel</th>
                <th className="px-4 py-3">Folder Drive RPL</th>
                <th className="px-4 py-3">Status &amp; Skor Akhir</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Memuat peserta penilaian RPL...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Belum ada peserta RPL yang diplot kepada Anda.</td></tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.noAkun} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{row.nama}</p>
                      <p className="font-mono text-slate-500">{row.noAkun} · {row.kelas} · {row.mapel}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(rubrik?.komponen || []).map((comp) => (
                          <Button
                            key={comp.key}
                            variant="outline"
                            size="sm"
                            icon={FolderOpen}
                            disabled={!row.rpl?.[comp.key]}
                            onClick={() =>
                              setPreview({
                                open: true,
                                url: row.rpl[comp.key],
                                title: `${comp.judul} — ${row.nama}`,
                              })
                            }
                          >
                            {comp.key}
                          </Button>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {row.assessment ? (
                        <Badge tone="success" icon={Award}>
                          Nilai: {Number(row.assessment.rataRata).toFixed(1)}
                        </Badge>
                      ) : (
                        <Badge tone="warning">Belum Dinilai</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Button variant={isReadOnlyAdmin ? 'outline' : 'cyan'} size="sm" icon={ClipboardCheck} onClick={() => openAssessModal(row)}>
                        {isReadOnlyAdmin ? 'Lihat Live Nilai' : row.assessment ? 'Edit Nilai' : 'Nilai RPL'}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Penilaian Rubrik Dinamis */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Lembar Penilaian Rubrik RPL"
        subtitle={selected ? `${selected.nama} (${selected.noAkun}) • ${selected.mapel}` : ''}
        size="xl"
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Rata-rata Nilai:</span>
              <Badge tone="info" className="text-sm">{liveRataRata.toFixed(1)}</Badge>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setSelected(null)}>
                {isReadOnlyAdmin ? 'Tutup' : 'Batal'}
              </Button>
              {!isReadOnlyAdmin && (
                <Button variant="primary" icon={Save} loading={saving} onClick={handleSave}>
                  Simpan Nilai RPL
                </Button>
              )}
            </div>
          </div>
        }
      >
        {selected && rubrik && (
          <div className="space-y-4">
            {/* Quick Drive Links */}
            <div className="p-3.5 rounded-xl bg-cyan-50 border border-cyan-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-cyan-950 flex items-center gap-1.5">
                <BookOpenCheck className="w-4 h-4" /> Buka Folder Portofolio Peserta:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {rubrik.komponen.map((comp) => (
                  <Button
                    key={comp.key}
                    variant="outline"
                    size="sm"
                    icon={FolderOpen}
                    disabled={!selected.rpl?.[comp.key]}
                    onClick={() =>
                      setPreview({
                        open: true,
                        url: selected.rpl[comp.key],
                        title: `${comp.judul} — ${selected.nama}`,
                      })
                    }
                  >
                    {comp.judul}
                  </Button>
                ))}
              </div>
            </div>

            {/* Komponen Rubrik Dinamis */}
            {rubrik.komponen.map((comp, idx) => {
              const cur = scores[comp.key] || { nilai: '', label: '', catatan: '' };
              return (
                <div key={comp.key} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">
                        {idx + 1}. {comp.judul}
                      </h4>
                      <p className="text-xs text-slate-500">{comp.redaksi}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={FolderOpen}
                      disabled={!selected.rpl?.[comp.key]}
                      onClick={() =>
                        setPreview({
                          open: true,
                          url: selected.rpl[comp.key],
                          title: `${comp.judul} — ${selected.nama}`,
                        })
                      }
                    >
                      Lihat Folder
                    </Button>
                  </div>

                  {/* Pilihan Level Rubrik */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {comp.levels.map((lvl) => {
                      const isPicked = Number(cur.nilai) === Number(lvl.nilai) && cur.label === lvl.label;
                      return (
                        <button
                          key={`${lvl.label}-${lvl.nilai}`}
                          type="button"
                          disabled={isReadOnlyAdmin}
                          onClick={() =>
                            !isReadOnlyAdmin &&
                            setScores((p) => ({
                              ...p,
                              [comp.key]: { ...p[comp.key], nilai: lvl.nilai, label: lvl.label },
                            }))
                          }
                          className={`text-left p-2.5 rounded-xl border transition ${
                            isPicked
                              ? 'bg-cyan-50 border-cyan-500 ring-2 ring-cyan-500/20'
                              : 'bg-slate-50 border-slate-200 hover:border-cyan-300'
                          } ${isReadOnlyAdmin ? 'opacity-80 cursor-default' : ''}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-slate-900">{lvl.label}</span>
                            <Badge tone={isPicked ? 'info' : 'neutral'}>{lvl.nilai}</Badge>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 leading-snug">{lvl.deskripsi}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <FormField label="Skor Angka">
                      <Input
                        type="number"
                        disabled={isReadOnlyAdmin}
                        value={cur.nilai}
                        onChange={(e) =>
                          setScores((p) => ({
                            ...p,
                            [comp.key]: { ...p[comp.key], nilai: e.target.value, label: 'Custom' },
                          }))
                        }
                      />
                    </FormField>
                    <FormField label="Catatan Komponen (opsional)" className="sm:col-span-3">
                      <Input
                        disabled={isReadOnlyAdmin}
                        value={cur.catatan}
                        onChange={(e) =>
                          setScores((p) => ({
                            ...p,
                            [comp.key]: { ...p[comp.key], catatan: e.target.value },
                          }))
                        }
                        placeholder="Catatan penilai untuk folder ini..."
                      />
                    </FormField>
                  </div>
                </div>
              );
            })}

            <FormField label="Catatan Akhir Penilaian RPL (opsional)">
              <Textarea
                rows={2}
                disabled={isReadOnlyAdmin}
                value={catatanAkhir}
                onChange={(e) => setCatatanAkhir(e.target.value)}
                placeholder="Ringkasan masukan penilai..."
              />
            </FormField>
          </div>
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
