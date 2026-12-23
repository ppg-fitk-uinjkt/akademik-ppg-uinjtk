import React, { useCallback, useEffect, useState } from 'react';
import { Award, ExternalLink, Eye, FileCheck2, Loader2, RefreshCw } from 'lucide-react';
import { callApi } from '../../../services/apiClient';
import { useAuth } from '../../../context/AuthContext';
import { useConfig } from '../../../context/ConfigContext';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import StatusBanner from '../../../components/ui/StatusBanner';
import PageTransition from '../../../components/ui/PageTransition';
import ClosedServiceView from '../../../components/shared/ClosedServiceView';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../../components/shared/DrivePreviewModal';

export default function SertifikatPendidikPage({ onBack }) {
  const { activePeserta, isBypassMode, devPreviewMode } = useAuth();
  const { bootstrap } = useConfig();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const modConfig = (bootstrap.moduls || []).find((m) => m.moduleKey === 'sertifikat-pendidik');

  const fetchSerdik = useCallback(async () => {
    if (!activePeserta?.noAkun) return;
    setLoading(true);
    try {
      const res = await callApi('serdik.getMhs', { noAkun: activePeserta.noAkun });
      if (res?.ok) setData(res.data);
    } finally {
      setLoading(false);
    }
  }, [activePeserta?.noAkun]);

  useEffect(() => {
    fetchSerdik();
  }, [fetchSerdik]);

  if (!isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup') {
    return (
      <ClosedServiceView
        title="Mohon Maaf, Layanan Sertifikat Pendidik Belum Dibuka"
        message={modConfig.pesanTutup}
        countdownTarget={modConfig.countdownTarget}
        onBack={onBack}
      />
    );
  }

  if (!isBypassMode && activePeserta?.statusAktif === 'Non-Aktif') {
    return (
      <ClosedServiceView
        title="Akses Dibatasi — Status Peserta Non-Aktif"
        message={activePeserta.catatanStatus || 'Status kepesertaan Anda Non-Aktif.'}
        onBack={onBack}
      />
    );
  }

  return (
    <PageTransition className="space-y-5">
      <div className="ppg-header-grad rounded-2xl p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">Sertifikat Pendidik (Serdik)</h2>
              <p className="text-xs sm:text-sm text-white/80">
                Informasi Nomor Akun, NIM PPG, dan tautan salinan digital Sertifikat Pendidik Anda.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={fetchSerdik}
            className="bg-white text-slate-800 border-white"
          >
            Refresh
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin ppg-text-primary mx-auto mb-2" />
          <p className="text-sm font-semibold">Memuat data Sertifikat Pendidik...</p>
        </div>
      ) : (
        <Card title="Data Sertifikat Pendidik Peserta">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] font-bold uppercase text-slate-400">Nomor Akun</p>
              <p className="font-mono font-extrabold text-slate-900 mt-1">{data?.noAkun || activePeserta?.noAkun}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] font-bold uppercase text-slate-400">NIM PPG</p>
              <p className="font-mono font-extrabold ppg-text-primary mt-1">{data?.nim || 'Belum Diterbitkan'}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 sm:col-span-2">
              <p className="text-[11px] font-bold uppercase text-slate-400">Nama Lengkap</p>
              <p className="font-extrabold text-slate-900 mt-1">{data?.nama || activePeserta?.nama}</p>
              <p className="text-xs text-slate-500">{data?.bidang || activePeserta?.mapel || '-'}</p>
            </div>
          </div>

          {data?.linkSertifikat ? (
            <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <Badge tone="success">Sertifikat Tersedia</Badge>
                  <p className="text-sm font-extrabold text-emerald-950 mt-1">
                    Salinan Digital Sertifikat Pendidik Siap Diakses
                  </p>
                  <p className="text-xs text-emerald-800 break-all mt-0.5">{data.linkSertifikat}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button
                  variant="emerald"
                  size="sm"
                  icon={Eye}
                  onMouseEnter={() => prefetchPreviewUrl(data.linkSertifikat)}
                  onClick={() =>
                    setPreview({
                      open: true,
                      url: data.linkSertifikat,
                      title: `Sertifikat Pendidik — ${data.nama}`,
                    })
                  }
                >
                  Pratinjau Pop-up
                </Button>
                <a
                  href={data.linkSertifikat}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition"
                >
                  Buka Tautan <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ) : (
            <StatusBanner tone="warning" title="Link Sertifikat Pendidik Belum Tersedia">
              Link Sertifikat Pendidik digital Anda belum diunggah oleh Tim Akademik LPTK. Silakan cek secara berkala.
            </StatusBanner>
          )}
        </Card>
      )}

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />
    </PageTransition>
  );
}
