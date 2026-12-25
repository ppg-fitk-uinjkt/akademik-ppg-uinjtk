import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { callApi } from '../../../services/apiClient';
import { useAuth } from '../../../context/AuthContext';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../../context/ToastContext';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import StatusBanner from '../../../components/ui/StatusBanner';
import PageTransition from '../../../components/ui/PageTransition';
import ClosedServiceView from '../../../components/shared/ClosedServiceView';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../../components/shared/DrivePreviewModal';

export default function GenerateSklPage({ onBack }) {
  const { activePeserta, isBypassMode, devPreviewMode } = useAuth();
  const { bootstrap } = useConfig();
  const { showToast } = useToast();

  const modConfig = (bootstrap.moduls || []).find((m) => m.moduleKey === 'generate-skl');

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [student, setStudent] = useState(null);
  const [skl, setSkl] = useState(null);
  const [templateReady, setTemplateReady] = useState(false);
  const [saveWordCopy, setSaveWordCopy] = useState(true);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const loadData = useCallback(async () => {
    if (!activePeserta?.noAkun) return;
    setLoading(true);
    try {
      const res = await callApi('skl.getMhs', { noAkun: activePeserta.noAkun });
      if (res?.ok && res.data) {
        setStudent(res.data.student || null);
        setSkl(res.data.skl || null);
        setTemplateReady(Boolean(res.data.templateReady));
        setSaveWordCopy(res.data.saveWordCopy !== false);
      }
    } finally {
      setLoading(false);
    }
  }, [activePeserta?.noAkun]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerate = async () => {
    if (isBypassMode) {
      showToast('info', 'Mode Bypass Preview hanya untuk melihat tampilan peserta.');
      return;
    }
    setGenerating(true);
    try {
      const res = await callApi('skl.generate', { noAkun: activePeserta.noAkun });
      if (!res?.ok) throw new Error(res?.message || 'Gagal melakukan Generate SKL.');
      setStudent(res.data?.student || student);
      setSkl(res.data?.skl || null);
      showToast('success', res.message || 'SKL berhasil di-generate!');
      if (res.data?.skl?.linkPdf) {
        setPreview({
          open: true,
          url: res.data.skl.linkPdf,
          title: `Surat Keterangan Lulus (SKL) — ${res.data.student?.namaFinal || ''}`,
        });
      }
    } catch (err) {
      showToast('error', err?.message || 'Gagal generate SKL.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadClick = async (url, label) => {
    if (!url) return;
    try {
      const dlRes = await callApi('skl.recordDownload', { noAkun: activePeserta.noAkun }, { silent: true });
      if (dlRes?.ok && dlRes.data) {
        setSkl((prev) => (prev ? { ...prev, ...dlRes.data } : prev));
      }
    } catch {
      // Tetap izinkan unduh meskipun pencatatan count mengalami gangguan ringan
    }
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast('success', `Membuka file ${label} SKL...`);
  };

  if (!isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup') {
    return (
      <ClosedServiceView
        title="Mohon Maaf, Layanan Generate SKL Belum Dibuka"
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
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">Generate Surat Keterangan Lulus (SKL)</h2>
              <p className="text-xs sm:text-sm text-white/85">
                Cukup satu klik untuk menghasilkan SKL resmi ber-barcode dari data terbaru Anda (prioritas: Verifikasi Identitas Serdik, cadangan: Hasil Lapor Diri).
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={loadData}
            className="bg-white text-slate-800 border-white"
          >
            Refresh
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin ppg-text-primary mx-auto mb-2" />
          <p className="text-sm font-semibold">Menyiapkan data terbaru untuk SKL Anda...</p>
        </div>
      ) : !student ? (
        <StatusBanner tone="danger" title="Data Peserta Tidak Ditemukan">
          Silakan hubungi Tim Admin PPG untuk memeriksa data akun Anda.
        </StatusBanner>
      ) : (
        <div className="space-y-5">
          {!templateReady && (
            <StatusBanner tone="warning" title="Template SKL Belum Diaktifkan oleh Admin">
              Template Mail Merge SKL sedang disiapkan oleh Tim Admin LPTK. Silakan cek kembali setelah pengumuman resmi.
            </StatusBanner>
          )}

          {student.sumberData === 'Lapor Diri' && (
            <StatusBanner tone="info" title="Sumber Data: Hasil Lapor Diri">
              Anda belum melakukan Verifikasi Identitas Serdik, sehingga data SKL diambil dari <strong>Hasil Lapor Diri</strong>. Jika tersedia, disarankan menyelesaikan Verifikasi Identitas Serdik terlebih dahulu agar data terjamin sesuai Ijazah S1.
            </StatusBanner>
          )}

          {student.sumberData === 'Verifikasi Identitas' && (
            <StatusBanner tone="success" title="Sumber Data: Verifikasi Identitas Serdik">
              Data di bawah ini adalah data final terbaru hasil <strong>Verifikasi Identitas Serdik</strong> yang akan dicetak otomatis ke dalam SKL Anda.
            </StatusBanner>
          )}

          <Card
            title="Pratinjau Data Utama SKL"
            subtitle="Periksa kembali data sebelum melakukan Generate SKL"
            icon={ShieldCheck}
            accent="blue"
            headerRight={
              <Badge tone={student.sumberData === 'Verifikasi Identitas' ? 'success' : 'info'}>
                Sumber: {student.sumberData}
              </Badge>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 sm:col-span-2 lg:col-span-1">
                <p className="text-[11px] font-bold uppercase text-slate-400">Nama Lengkap</p>
                <p className="font-extrabold text-slate-900 text-sm mt-0.5">{student.namaFinal}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">Nomor Akun</p>
                <p className="font-mono font-extrabold text-slate-900 text-sm mt-0.5">{student.noAkun}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">NIM PPG</p>
                <p className="font-mono font-extrabold ppg-text-primary text-sm mt-0.5">{student.nim || '-'}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">NIK</p>
                <p className="font-mono font-bold text-slate-900 text-sm mt-0.5">{student.nikFinal || '-'}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">Tempat, Tanggal Lahir</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">
                  {student.tempatLahirFinal}, {student.tanggalLahirFinal}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">Bidang Studi / Kelas</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">
                  {student.bidangStudi} • {student.kelas}
                </p>
              </div>
              {(student.pisn && student.pisn !== '-') && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] font-bold uppercase text-slate-400">PISN</p>
                  <p className="font-mono font-bold text-slate-900 text-sm mt-0.5">{student.pisn}</p>
                </div>
              )}
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-center gap-2.5">
                <QrCode className="w-6 h-6 text-indigo-700 shrink-0" />
                <div>
                  <p className="text-[11px] font-bold uppercase text-indigo-600">Kode Validasi Barcode</p>
                  <p className="font-mono font-extrabold text-indigo-950 text-sm">{student.kodeValidasi}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card bodyClassName="p-6 space-y-5">
            {skl?.linkPdf ? (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="success">SKL Sudah Tersedia</Badge>
                        <Badge tone="info">Diunduh {skl.downloadCount || 0}x</Badge>
                      </div>
                      <p className="text-sm font-extrabold text-emerald-950 mt-1">
                        Surat Keterangan Lulus (SKL) Siap Diunduh
                      </p>
                      <p className="text-xs text-emerald-800 mt-0.5">
                        Terakhir dibuat: {skl.generatedAt ? new Date(skl.generatedAt).toLocaleString('id-ID') : '-'}
                        {skl.folderPath ? ` • Folder: ${skl.folderPath}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Eye}
                      onMouseEnter={() => prefetchPreviewUrl(skl.linkPdf)}
                      onClick={() =>
                        setPreview({
                          open: true,
                          url: skl.linkPdf,
                          title: `SKL — ${student.namaFinal}`,
                        })
                      }
                    >
                      Pratinjau PDF
                    </Button>
                    <Button
                      variant="emerald"
                      size="sm"
                      icon={Download}
                      onClick={() => handleDownloadClick(skl.linkPdf, 'PDF')}
                    >
                      Unduh PDF SKL
                    </Button>
                    {saveWordCopy && skl.linkWord && (
                      <Button
                        variant="outline"
                        size="sm"
                        icon={ExternalLink}
                        onClick={() => handleDownloadClick(skl.linkWord, 'Word')}
                      >
                        Unduh Word
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <p className="text-xs text-slate-500">
                    Ada pembaruan data terakhir? Anda dapat membuat ulang SKL agar mengikuti data terbaru.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={Sparkles}
                    loading={generating}
                    disabled={!templateReady || isBypassMode}
                    onClick={handleGenerate}
                  >
                    Generate Ulang SKL
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 ppg-text-primary flex items-center justify-center mx-auto">
                  <Sparkles className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">SKL Anda Siap Di-generate</h3>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto mt-1">
                    Sistem akan melakukan Mail Merge otomatis ke Template SKL resmi lengkap dengan barcode validasi dan menyimpannya rapi di Google Drive.
                  </p>
                </div>
                <Button
                  variant="primary"
                  className="px-8 py-3.5 text-sm font-extrabold"
                  icon={Sparkles}
                  loading={generating}
                  disabled={!templateReady || isBypassMode}
                  onClick={handleGenerate}
                >
                  {isBypassMode ? 'Mode Pratinjau (Tombol Nonaktif)' : 'Generate SKL Sekarang'}
                </Button>
              </div>
            )}
          </Card>
        </div>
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
