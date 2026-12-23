import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Loader2, RefreshCw, Search, UserCheck } from 'lucide-react';
import { AuthContext, useAuth } from '../../context/AuthContext';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import StatusBanner from '../ui/StatusBanner';
import { Input, Select } from '../ui/Input';

export default function AdminLiveParticipantFrame({
  title = 'Pratinjau Live Tampilan Peserta',
  subtitle = 'Pilih peserta untuk mensimulasikan atau melihat tampilan nyata formulir/halaman yang dilihat peserta (sidebar Admin tetap aktif).',
  children,
}) {
  const outerAuth = useAuth();
  const { peserta, loading } = useMonitoringData();
  const [query, setQuery] = useState('');
  const [selectedAkun, setSelectedAkun] = useState('');
  const [previewPeserta, setPreviewPeserta] = useState(null);
  const [switching, setSwitching] = useState(false);

  const filteredPeserta = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? peserta.filter((p) => {
          const hay = `${p.noAkun} ${p.nama} ${p.mapel || ''} ${p.kelas || ''}`.toLowerCase();
          return hay.includes(q);
        })
      : peserta;
    return list.slice(0, 150);
  }, [peserta, query]);

  const handleSelectAkun = async (noAkun) => {
    setSelectedAkun(noAkun);
    if (!noAkun) {
      setPreviewPeserta(null);
      return;
    }
    setSwitching(true);
    try {
      const res = await callApi('auth.bypassInspect', { noAkun });
      if (res?.ok && res.data?.peserta) {
        setPreviewPeserta(res.data.peserta);
      } else {
        const localFallback = peserta.find((p) => p.noAkun === noAkun) || null;
        setPreviewPeserta(localFallback);
      }
    } finally {
      setSwitching(false);
    }
  };

  useEffect(() => {
    if (!selectedAkun && peserta.length > 0 && !switching) {
      const preferred = peserta.find((p) => p.statusAktif !== 'Non-Aktif') || peserta[0];
      if (preferred?.noAkun) {
        handleSelectAkun(preferred.noAkun);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peserta.length]);

  const scopedAuthValue = useMemo(
    () => ({
      ...outerAuth,
      activePeserta: previewPeserta,
      bypassPeserta: previewPeserta,
      isBypassMode: true,
      isPesertaNonAktif: previewPeserta?.statusAktif === 'Non-Aktif',
    }),
    [outerAuth, previewPeserta]
  );

  if (loading && peserta.length === 0) {
    return (
      <div className="py-16 text-center text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin ppg-text-primary mx-auto mb-2" />
        <p className="text-sm font-semibold">Memuat daftar peserta untuk Live Preview...</p>
      </div>
    );
  }

  if (peserta.length === 0) {
    return (
      <StatusBanner tone="warning" title="Belum Ada Data Peserta">
        Impor atau tambahkan data peserta terlebih dahulu melalui menu <strong>Data Peserta</strong> sebelum membuka tampilan Live Peserta.
      </StatusBanner>
    );
  }

  return (
    <div className="space-y-4">
      <Card bodyClassName="p-4 space-y-3 border-l-4 border-l-blue-600 bg-slate-50/90">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl ppg-header-grad text-white flex items-center justify-center shrink-0">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">{title}</h2>
                <Badge tone="info" icon={UserCheck}>Mode Live Admin</Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            </div>
          </div>

          {previewPeserta && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Badge tone={previewPeserta.statusAktif === 'Non-Aktif' ? 'danger' : 'success'}>
                {previewPeserta.nama} ({previewPeserta.noAkun}) · {previewPeserta.mapel || '-'}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                loading={switching}
                onClick={() => handleSelectAkun(previewPeserta.noAkun)}
              >
                Muat Ulang
              </Button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center pt-1">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter nama / Nomor Akun / kelas..."
              className="pl-9 bg-white"
            />
          </div>
          <div className="md:col-span-7">
            <Select
              value={selectedAkun}
              onChange={(e) => handleSelectAkun(e.target.value)}
              className="bg-white"
            >
              {filteredPeserta.map((p) => (
                <option key={p.noAkun} value={p.noAkun}>
                  {p.noAkun} — {p.nama} ({p.mapel || '-'} / {p.kelas || '-'}) [{p.statusAktif}]
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {switching || !previewPeserta ? (
        <div className="py-14 text-center text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin ppg-text-primary mx-auto mb-2" />
          <p className="text-xs font-semibold">Menyiapkan konteks peserta {selectedAkun}...</p>
        </div>
      ) : (
        <AuthContext.Provider value={scopedAuthValue}>
          <div key={previewPeserta.noAkun}>{children}</div>
        </AuthContext.Provider>
      )}
    </div>
  );
}
