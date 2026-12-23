import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  ExternalLink,
  Eye,
  FileWarning,
  Loader2,
  Lock,
  Save,
  Video,
  ClipboardCheck,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../../context/ToastContext';
import { callApi } from '../../../services/apiClient';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import StatusBanner from '../../../components/ui/StatusBanner';
import PageTransition from '../../../components/ui/PageTransition';
import ClosedServiceView from '../../../components/shared/ClosedServiceView';
import DrivePreviewModal from '../../../components/shared/DrivePreviewModal';

export default function PraUkinPage({ onBack }) {
  const { activePeserta, isBypassMode, devPreviewMode } = useAuth();
  const { bootstrap } = useConfig();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [ukin, setUkin] = useState({
    linkVideo: '',
    linkPerangkat: '',
    verifVideo: 'Belum Dinilai',
    verifPerangkat: 'Belum Dinilai',
    catatanVideo: '',
    catatanPerangkat: '',
  });
  const [editing, setEditing] = useState(false);
  const [inputVideo, setInputVideo] = useState('');
  const [inputPerangkat, setInputPerangkat] = useState('');
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const modConfig = (bootstrap.moduls || []).find((m) => m.moduleKey === 'pra-ukin');
  const isFormClosed = !isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup Form';

  const fetchData = useCallback(async () => {
    if (!activePeserta?.noAkun) return;
    setLoading(true);
    try {
      const res = await callApi('praUkin.get', { noAkun: activePeserta.noAkun });
      if (res?.ok && res.data) {
        setUkin(res.data);
        setInputVideo(res.data.linkVideo || '');
        setInputPerangkat(res.data.linkPerangkat || '');
        setEditing(!(res.data.linkVideo || res.data.linkPerangkat));
      }
    } finally {
      setLoading(false);
    }
  }, [activePeserta?.noAkun]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (!isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup') {
    return (
      <ClosedServiceView
        title="Mohon Maaf, akses PRA UKIN saat ini sedang ditutup"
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

  const isVideoLocked = ukin.verifVideo === 'Sesuai';
  const isPerangkatLocked = ukin.verifPerangkat === 'Sesuai';
  const isBothLocked = isVideoLocked && isPerangkatLocked;
  const hasSubmitted = Boolean(ukin.linkVideo || ukin.linkPerangkat);

  const handleOpenEditForm = () => {
    setInputVideo(ukin.linkVideo || '');
    setInputPerangkat(ukin.linkPerangkat || '');
    setEditing(true);
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    if (!inputVideo.trim() || !inputPerangkat.trim()) {
      showToast('error', 'Kedua link wajib diisi!');
      return;
    }
    if (!inputVideo.includes('drive.google.com/') || !inputPerangkat.includes('drive.google.com/')) {
      showToast('error', 'Harap masukkan Link Google Drive yang benar!');
      return;
    }

    setSaving(true);
    try {
      const res = await callApi('praUkin.updateLinks', {
        noAkun: activePeserta.noAkun,
        nim: activePeserta.nim,
        nama: activePeserta.nama,
        videoUrl: inputVideo.trim(),
        perangkatUrl: inputPerangkat.trim(),
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan data Pra UKIN.');
      setUkin(res.data.praUkin);
      setEditing(false);
      showToast('success', res.data.message);
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const getBadgeTone = (status) => {
    if (status === 'Sesuai') return 'success';
    if (status === 'Perlu Revisi') return 'danger';
    return 'warning';
  };

  return (
    <PageTransition className="max-w-3xl mx-auto space-y-5">
      {loading ? (
        <div className="py-16 text-center text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500 mx-auto mb-2" />
          <p className="text-sm font-semibold">Memproses Data UKIN...</p>
        </div>
      ) : isFormClosed && !hasSubmitted ? (
        <Card className="text-center border-t-4 border-t-amber-500" bodyClassName="p-8 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
            <FileWarning className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-extrabold text-slate-900">
              Pengisian Form Pra UKIN Telah Berakhir
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Anda tercatat <strong>belum mengisi</strong> link Video maupun Perangkat Pra UKIN hingga batas waktu pengisian berakhir, sehingga rangkuman data tidak tersedia.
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
      ) : (
        <>
          {activePeserta && (
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-extrabold text-slate-900 text-sm">{activePeserta.nama}</p>
                <p className="font-mono text-slate-500">{activePeserta.noAkun}</p>
              </div>
              <Badge tone="warning">Bidang Studi: {activePeserta.mapel || '-'}</Badge>
            </div>
          )}

          {isFormClosed && (
            <StatusBanner tone="warning" title="Pengisian Form Pra UKIN Telah Berakhir">
              Periode pengisian dan perubahan link Pra UKIN telah ditutup oleh Admin. Di bawah ini adalah rangkuman tautan serta status verifikasi Anda (hanya-baca).
            </StatusBanner>
          )}

          {!isFormClosed && !isBypassMode && editing ? (
            <Card title="Formulir Link Dokumen Pra UKIN" icon={Video} accent="orange">
              <form onSubmit={handleSave} className="space-y-4">
                <StatusBanner tone="warning" title="Penting!">
                  Pastikan Anda sudah mengatur Video dan Perangkat UKIN dengan akses{' '}
                  <strong>&ldquo;Siapa saja yang memiliki link sebagai pelihat&rdquo;</strong>. Hanya link Google Drive yang dapat dikirim, dan kedua link wajib diisi sekaligus.
                </StatusBanner>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Link Video UKIN (Folder Drive)
                  </label>
                  <input
                    type="url"
                    required
                    disabled={isVideoLocked}
                    value={inputVideo}
                    onChange={(e) => setInputVideo(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-100"
                  />
                  {isVideoLocked && (
                    <p className="text-xs text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Status Sesuai: Link video sudah dikunci.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Link Perangkat UKIN (Folder Drive)
                  </label>
                  <input
                    type="url"
                    required
                    disabled={isPerangkatLocked}
                    value={inputPerangkat}
                    onChange={(e) => setInputPerangkat(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-100"
                  />
                  {isPerangkatLocked && (
                    <p className="text-xs text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Status Sesuai: Link perangkat sudah dikunci.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {hasSubmitted && (
                    <Button type="button" variant="outline" onClick={() => setEditing(false)}>
                      Kembali ke Rangkuman
                    </Button>
                  )}
                  <Button type="submit" variant="orange" icon={Save} loading={saving} className="flex-1">
                    {hasSubmitted ? 'Simpan Perubahan Link UKIN' : 'Simpan Link Pra UKIN'}
                  </Button>
                </div>
              </form>
            </Card>
          ) : (
            <>
              <Card title="Rangkuman Link Dokumen UKIN" icon={Video} accent="orange">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
                  <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200">
                    <span className="block text-xs font-bold text-slate-500 mb-2">Video UKIN</span>
                    {ukin.linkVideo ? (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Eye}
                          onClick={() => setPreview({ open: true, url: ukin.linkVideo, title: 'Pratinjau Folder Video UKIN' })}
                        >
                          Pratinjau
                        </Button>
                        <a href={ukin.linkVideo} target="_blank" rel="noopener noreferrer">
                          <Button variant="orange" size="sm" icon={ExternalLink}>
                            Buka Link
                          </Button>
                        </a>
                      </div>
                    ) : (
                      <span className="text-xs font-bold text-red-600">Belum isi</span>
                    )}
                  </div>
                  <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200">
                    <span className="block text-xs font-bold text-slate-500 mb-2">Perangkat UKIN</span>
                    {ukin.linkPerangkat ? (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Eye}
                          onClick={() => setPreview({ open: true, url: ukin.linkPerangkat, title: 'Pratinjau Folder Perangkat UKIN' })}
                        >
                          Pratinjau
                        </Button>
                        <a href={ukin.linkPerangkat} target="_blank" rel="noopener noreferrer">
                          <Button variant="orange" size="sm" icon={ExternalLink}>
                            Buka Link
                          </Button>
                        </a>
                      </div>
                    ) : (
                      <span className="text-xs font-bold text-red-600">Belum isi</span>
                    )}
                  </div>
                </div>
              </Card>

              <Card title="Status Verifikasi" icon={ClipboardCheck} accent="orange">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs font-bold text-slate-500">Status Video:</p>
                    <Badge tone={getBadgeTone(ukin.verifVideo)}>{ukin.verifVideo}</Badge>
                    <div className="p-3 rounded-xl bg-white border-l-4 border-l-slate-300 text-xs text-slate-700 min-h-[48px]">
                      <strong>Catatan:</strong> {ukin.catatanVideo || '-'}
                    </div>
                  </div>
                  <div className="space-y-2 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs font-bold text-slate-500">Status Perangkat:</p>
                    <Badge tone={getBadgeTone(ukin.verifPerangkat)}>{ukin.verifPerangkat}</Badge>
                    <div className="p-3 rounded-xl bg-white border-l-4 border-l-slate-300 text-xs text-slate-700 min-h-[48px]">
                      <strong>Catatan:</strong> {ukin.catatanPerangkat || '-'}
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="bg-slate-50 border-2 border-slate-200 text-center" bodyClassName="p-5 space-y-3">
                {isFormClosed ? (
                  <>
                    <h4 className="font-extrabold text-slate-900 text-base">Pengisian Form Pra UKIN Telah Ditutup</h4>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Anda dapat melihat hasil isian dan status verifikasi di atas (hanya-baca).
                    </p>
                  </>
                ) : isBothLocked ? (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-2">
                    <Lock className="w-4 h-4" />
                    Link Terverifikasi &amp; Terkunci
                  </div>
                ) : (
                  <>
                    <h4 className="font-extrabold text-slate-900 text-base">
                      {isBypassMode ? 'Mode Inspeksi Pra UKIN (Bypass Preview)' : 'Apakah Anda ingin mengubah link Pra UKIN?'}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-500">
                      {isBypassMode
                        ? 'Anda sedang melihat rangkuman dokumen UKIN peserta.'
                        : 'Periksa kembali tautan Video dan Perangkat UKIN Anda sebelum memilih ubah.'}
                    </p>
                  </>
                )}
                <div className="flex flex-wrap justify-center gap-3">
                  {!isFormClosed && !isBypassMode && !isBothLocked && (
                    <Button variant="orange" icon={Edit3} onClick={handleOpenEditForm}>
                      Perbaiki / Ubah Link Pra UKIN
                    </Button>
                  )}
                  <Button variant="outline" icon={ArrowLeft} onClick={onBack}>
                    {isFormClosed || isBypassMode ? 'Kembali ke Beranda' : 'Tidak, Kembali ke Beranda'}
                  </Button>
                </div>
              </Card>
            </>
          )}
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
