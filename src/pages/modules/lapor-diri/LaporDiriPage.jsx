import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, FileWarning, Loader2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useConfig } from '../../../context/ConfigContext';
import { callApi } from '../../../services/apiClient';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import StatusBanner from '../../../components/ui/StatusBanner';
import PageTransition from '../../../components/ui/PageTransition';
import ClosedServiceView from '../../../components/shared/ClosedServiceView';
import DrivePreviewModal from '../../../components/shared/DrivePreviewModal';
import LaporDiriForm from './LaporDiriForm';
import LaporDiriSummary from './LaporDiriSummary';
import LaporDiriSuccess from './LaporDiriSuccess';
import RevisionQuotaModal from './RevisionQuotaModal';

export default function LaporDiriPage({ onBack }) {
  const { activePeserta, isBypassMode, devPreviewMode, refreshSession } = useAuth();
  const { bootstrap } = useConfig();

  const [loading, setLoading] = useState(true);
  const [existing, setExisting] = useState(null);
  const [view, setView] = useState('loading'); // 'form' | 'summary' | 'success'
  const [submitResult, setSubmitResult] = useState(null);
  const [quotaModalOpen, setQuotaModalOpen] = useState(false);
  const [preview, setPreview] = useState({ open: false, url: '', title: '', mode: 'auto' });

  const modConfig = (bootstrap.moduls || []).find((m) => m.moduleKey === 'lapor-diri');
  const isFormClosed = !isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup Form';

  const fetchLaporData = useCallback(async () => {
    if (!activePeserta?.noAkun) return;
    setLoading(true);
    try {
      const res = await callApi('laporDiri.get', { noAkun: activePeserta.noAkun });
      const data = res?.ok ? res.data : null;
      setExisting(data);
      setView(data ? 'summary' : 'form');
    } finally {
      setLoading(false);
    }
  }, [activePeserta?.noAkun]);

  useEffect(() => {
    fetchLaporData();
  }, [fetchLaporData]);

  if (!isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup') {
    return (
      <ClosedServiceView
        title="Mohon Maaf, akses Lapor Diri saat ini sedang ditutup"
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
        message={activePeserta.catatanStatus || 'Status kepesertaan Anda Non-Aktif. Hubungi Admin PPG.'}
        onBack={onBack}
      />
    );
  }

  const openPreview = (url, title, mode = 'auto') => {
    setPreview({ open: true, url, title, mode });
  };

  return (
    <PageTransition>
      {loading ? (
        <div className="py-16 text-center text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto mb-2" />
          <p className="text-sm font-semibold">Memuat data Lapor Diri...</p>
        </div>
      ) : isFormClosed ? (
        existing ? (
          <div className="space-y-4">
            <StatusBanner tone="warning" title="Pengisian Form Lapor Diri Telah Berakhir">
              Periode pengisian dan perubahan data Lapor Diri telah ditutup oleh Admin. Di bawah ini adalah rangkuman data Lapor Diri yang telah Anda kirimkan.
            </StatusBanner>
            <LaporDiriSummary
              data={existing}
              readOnly={true}
              backLabel="Kembali ke Beranda"
              footerTitle="Pengisian Form Lapor Diri Telah Ditutup"
              footerSubtitle="Data di atas merupakan hasil isian terakhir Anda (hanya-baca)."
              onPreviewFile={openPreview}
              onBack={onBack}
            />
          </div>
        ) : (
          <Card className="max-w-xl mx-auto text-center border-t-4 border-t-amber-500" bodyClassName="p-8 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <FileWarning className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-slate-900">
                Pengisian Form Lapor Diri Telah Berakhir
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Anda tercatat <strong>belum mengisi</strong> formulir Lapor Diri hingga batas waktu pengisian berakhir, sehingga rangkuman data tidak tersedia.
              </p>
              {modConfig?.pesanTutup && (
                <p className="text-xs text-slate-500 pt-1">{modConfig.pesanTutup}</p>
              )}
            </div>
            <div className="pt-2">
              <Button variant="outline" icon={ArrowLeft} onClick={onBack}>
                Kembali ke Beranda
              </Button>
            </div>
          </Card>
        )
      ) : view === 'summary' && existing ? (
        <LaporDiriSummary
          data={existing}
          readOnly={isBypassMode}
          onPreviewFile={openPreview}
          onRequestEdit={() => setQuotaModalOpen(true)}
          onBack={onBack}
        />
      ) : view === 'success' ? (
        <LaporDiriSuccess
          result={submitResult}
          onViewSummary={fetchLaporData}
          onBack={onBack}
        />
      ) : (
        <LaporDiriForm
          peserta={activePeserta}
          existingData={existing}
          readOnly={isBypassMode}
          onPreviewFile={openPreview}
          onSuccess={(res) => {
            setSubmitResult(res);
            setView('success');
            if (!isBypassMode) refreshSession?.();
          }}
        />
      )}

      <RevisionQuotaModal
        open={quotaModalOpen}
        onClose={() => setQuotaModalOpen(false)}
        used={existing?.revisiStatus || 0}
        remaining={existing?.sisaRevisi ?? 3}
        max={existing?.maxRevisi || 3}
        onConfirm={() => {
          setQuotaModalOpen(false);
          setView('form');
        }}
      />

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '', mode: 'auto' })}
        url={preview.url}
        title={preview.title}
        mode={preview.mode}
      />
    </PageTransition>
  );
}
