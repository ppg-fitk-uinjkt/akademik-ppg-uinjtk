import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import { callApi } from '../../../services/apiClient';
import { useAuth } from '../../../context/AuthContext';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../../context/ToastContext';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import StatusBanner from '../../../components/ui/StatusBanner';
import PageTransition from '../../../components/ui/PageTransition';
import ClosedServiceView from '../../../components/shared/ClosedServiceView';
import DrivePreviewModal from '../../../components/shared/DrivePreviewModal';

export default function HasilVerifikasiPage({ onNavigate }) {
  const { activePeserta, isBypassMode, devPreviewMode, isPesertaNonAktif } = useAuth();
  const { bootstrap, getModul } = useConfig();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const modConfig = getModul('verifikasi-lapor-diri');

  const fetchResult = useCallback(async () => {
    if (!activePeserta?.noAkun) return;
    setLoading(true);
    try {
      const res = await callApi('verifikasi.getResult', { noAkun: activePeserta.noAkun });
      if (!res?.ok) throw new Error(res?.message || 'Gagal memuat hasil verifikasi.');
      setData(res.data);
    } catch (err) {
      showToast('error', err?.message || 'Gagal memuat hasil verifikasi.');
    } finally {
      setLoading(false);
    }
  }, [activePeserta?.noAkun, showToast]);

  useEffect(() => {
    fetchResult();
  }, [fetchResult]);

  if (!isBypassMode && !devPreviewMode && (modConfig?.statusLayanan === 'Tutup' || (data && data.published === false))) {
    return (
      <ClosedServiceView
        title="Hasil Verifikasi Linieritas Belum Dipublikasikan"
        message={modConfig?.pesanTutup || 'Hasil verifikasi linieritas saat ini belum dibuka.'}
        countdownTarget={modConfig?.countdownTarget}
        onBack={() => onNavigate('/dashboard')}
      />
    );
  }

  if (isPesertaNonAktif) {
    return (
      <PageTransition className="space-y-4">
        <StatusBanner
          tone="danger"
          title="Layanan Terkunci (Status Kepesertaan: Non-Aktif)"
        >
          Anda berstatus Non-Aktif. Catatan: {activePeserta?.catatanStatus || '-'}
        </StatusBanner>
        <Button variant="outline" onClick={() => onNavigate('/dashboard')}>Kembali ke Profil Dashboard</Button>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="space-y-5">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-blue-700 rounded-2xl p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <BadgeCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">Verifikasi Linieritas</h2>
              <p className="text-xs sm:text-sm text-indigo-100 mt-0.5">
                Informasi resmi pengesahan verifikasi linieritas Ijazah S1 terhadap Bidang Studi PPG oleh Tim Verifikasi LPTK.
              </p>
            </div>
          </div>
          <Badge tone="neutral" className="bg-white/20 text-white border-0">
            No Akun: {activePeserta?.noAkun}
          </Badge>
        </div>
      </div>

      {loading ? (
        <Card><p className="text-sm text-slate-500">Memuat hasil verifikasi Lapor Diri...</p></Card>
      ) : !data?.found ? (
        <Card className="text-center py-10 space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-lg font-extrabold text-slate-900">Data Lapor Diri Belum Ditemukan</h3>
            <p className="text-sm text-slate-600">
              Mohon maaf, saat ini Anda belum melakukan pengisian modul Lapor Diri sehingga hasil verifikasi belum tersedia.
            </p>
          </div>
          <div className="flex justify-center gap-2">
            <Button variant="primary" onClick={() => onNavigate('/lapor-diri')}>Isi Lapor Diri Sekarang</Button>
            <Button variant="outline" onClick={() => onNavigate('/dashboard')}>Kembali ke Profil</Button>
          </div>
        </Card>
      ) : (
        <>
          {/* Identitas Ijazah & Akademik */}
          <Card title="Identitas Verifikasi Linieritas" icon={GraduationCap} accent="blue">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs font-semibold text-slate-500">Nama Sesuai Ijazah S1</p>
                <p className="font-bold text-slate-900 mt-0.5 uppercase">{data.fullName || '-'}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs font-semibold text-slate-500">Bidang Studi PPG</p>
                <p className="font-bold text-slate-900 mt-0.5">{data.studyField || '-'}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs font-semibold text-slate-500">Perguruan Tinggi S1</p>
                <p className="font-bold text-slate-900 mt-0.5">{data.bachelorInstitution || '-'}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs font-semibold text-slate-500">Program Studi S1</p>
                <p className="font-bold text-slate-900 mt-0.5">{data.bachelorProgram || '-'}</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">Berkas Ijazah S1 Terunggah:</span>
              {data.diplomaUrl ? (
                <Button
                  variant="outline"
                  size="sm"
                  icon={Eye}
                  onClick={() => setPreview({ open: true, url: data.diplomaUrl, title: `Ijazah S1 - ${data.fullName}` })}
                >
                  Lihat File Ijazah S1
                </Button>
              ) : (
                <Badge tone="warning">Belum ada tautan file ijazah</Badge>
              )}
            </div>
          </Card>

          {/* Kotak Hasil Verifikasi */}
          {data.resultStatus === 'Sesuai' ? (
            <Card className="border-2 border-emerald-200 bg-emerald-50/60">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base sm:text-lg font-extrabold text-emerald-900">
                      SELAMAT! HASIL VERIFIKASI ANDA: SESUAI
                    </h3>
                    <p className="text-xs sm:text-sm text-emerald-800 leading-relaxed">
                      Untuk informasi selanjutnya silakan lihat di akun PPG Kemenag Anda. Jika akun Anda belum aktif, silakan cek pada 1 - 3 hari ke depan atau secara berkala.
                    </p>
                  </div>
                </div>
                <a
                  href="https://app.ppgkemenag.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition shrink-0 shadow-sm"
                >
                  Buka app.ppgkemenag.com
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </Card>
          ) : data.resultStatus === 'Tidak Sesuai' ? (
            <Card className="border-2 border-rose-200 bg-rose-50/70">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <XCircle className="w-6 h-6" />
                </div>
                <div className="space-y-2 flex-1">
                  <h3 className="text-base sm:text-lg font-extrabold text-rose-900">
                    MAAF! HASIL VERIFIKASI ANDA: TIDAK SESUAI
                  </h3>
                  <div className="p-3.5 rounded-xl bg-white border border-rose-200">
                    <p className="text-xs font-bold text-rose-700 uppercase">Alasan Ketidaksesuaian:</p>
                    <p className="text-sm font-semibold text-slate-800 mt-1">{data.resultReason || 'Program studi S1 tidak linier.'}</p>
                  </div>
                </div>
              </div>
            </Card>
          ) : (
            <Card className="border-2 border-amber-200 bg-amber-50/70">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-amber-900">Hasil Verifikasi Belum Tersedia</h3>
                  <p className="text-xs sm:text-sm text-amber-800 mt-1">
                    Data Anda masih dalam antrean pemeriksaan Tim Verifikasi Linieritas LPTK. Silakan cek secara berkala.
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Dasar Pelaksanaan Verifikasi */}
          <Card title="Dasar Pelaksanaan Verifikasi" icon={BookOpen}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Verifikasi linieritas ijazah S1/D4 dilaksanakan berdasarkan Petunjuk Teknis Verifikasi Linieritas LPTK UIN Syarif Hidayatullah Jakarta.
              </p>
              <Button
                variant="outline"
                size="sm"
                icon={FileText}
                className="shrink-0"
                onClick={() =>
                  setPreview({
                    open: true,
                    url:
                      bootstrap.settings?.juknisVerifikasiUrl ||
                      data.juknisUrl ||
                      'https://drive.google.com/file/d/1gZKpj8VJGP8r1JcDZgPUzAxkWLbnYhiZ/view',
                    title: 'Juknis Verifikasi Linieritas (PDF)',
                  })
                }
              >
                Lihat Juknis Verifikasi
              </Button>
            </div>
          </Card>
        </>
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
