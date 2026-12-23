import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  FileCheck2,
  FileWarning,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  FolderOpen,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../../context/ToastContext';
import { callApi } from '../../../services/apiClient';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import StatusBanner from '../../../components/ui/StatusBanner';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import PageTransition from '../../../components/ui/PageTransition';
import ClosedServiceView from '../../../components/shared/ClosedServiceView';
import DrivePreviewModal from '../../../components/shared/DrivePreviewModal';

const RPL_FIELDS = [
  { key: 'pedagogik', label: 'LINK PENGEMBANGAN KOMPETENSI PEDAGOGIK', title: 'Pedagogik' },
  { key: 'perangkat', label: 'LINK PENYUSUNAN PERANGKAT PEMBELAJARAN', title: 'Perangkat Pembelajaran' },
  { key: 'profesional', label: 'LINK PENGEMBANGAN KOMPETENSI PROFESIONAL', title: 'Profesional' },
  { key: 'administrasi', label: 'LINK PENGELOLAAN ADMINISTRASI PEMBELAJARAN', title: 'Administrasi' },
  { key: 'inovasi', label: 'LINK INOVASI PEMBELAJARAN', title: 'Inovasi Pembelajaran' },
];

export default function RplPage({ onBack, onNavigate }) {
  const { activePeserta, isBypassMode, devPreviewMode } = useAuth();
  const { bootstrap } = useConfig();
  const { showToast } = useToast();

  const [step, setStep] = useState(3); // Langsung ke form RPL (3=Form, 4=StatusScreen)
  const [showGuide, setShowGuide] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasLaporDiri, setHasLaporDiri] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [existing, setExisting] = useState(null);
  const [statusScreenOpt, setStatusScreenOpt] = useState(null);
  const [links, setLinks] = useState({
    pedagogik: '',
    perangkat: '',
    profesional: '',
    administrasi: '',
    inovasi: '',
  });
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });
  const [confirmRevisiOpen, setConfirmRevisiOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const modConfig = (bootstrap.moduls || []).find((m) => m.moduleKey === 'rpl');
  const isFormClosed = !isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup Form';
  const requireLaporDiri = String(bootstrap.settings?.rplRequireLaporDiri ?? 'Ya').trim().toLowerCase() !== 'tidak';

  const loadRpl = useCallback(async () => {
    if (!activePeserta?.noAkun) return;
    setLoading(true);
    try {
      const [res, laporRes] = await Promise.all([
        callApi('rpl.get', { noAkun: activePeserta.noAkun }),
        callApi('laporDiri.get', { noAkun: activePeserta.noAkun }),
      ]);
      setHasLaporDiri(Boolean(laporRes?.ok && laporRes.data));
      const data = res?.ok ? res.data : null;
      if (data) {
        setExisting(data);
        setLinks({
          pedagogik: data.pedagogik || '',
          perangkat: data.perangkat || '',
          profesional: data.profesional || '',
          administrasi: data.administrasi || '',
          inovasi: data.inovasi || '',
        });
        setStatusScreenOpt({
          revisiStatus: data.revisiStatus,
          sisaRevisi: data.sisaRevisi,
          canRevisi: data.canRevisi,
          judul: 'Selamat Datang Kembali',
          pesan: 'Data RPL sudah tersimpan dalam sistem. Anda dapat meninjau atau melakukan revisi data sesuai kuota.',
        });
        setStep(4);
      } else {
        setExisting(null);
        setStep(3);
      }
    } finally {
      setLoading(false);
    }
  }, [activePeserta?.noAkun]);

  useEffect(() => {
    loadRpl();
  }, [loadRpl]);

  if (!isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup') {
    return (
      <ClosedServiceView
        title="Mohon Maaf, akses RPL saat ini sedang ditutup"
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

  const handlePreviewLink = (key, title) => {
    const val = (links[key] || '').trim();
    if (!val) {
      showToast('error', 'Link belum diisi.');
      return;
    }
    if (!val.includes('/folders/')) {
      showToast('error', 'Gunakan Link FOLDER Drive (mengandung "/folders/").');
      return;
    }
    setPreview({ open: true, url: val, title: `Preview: ${title}` });
  };

  const handlePreSubmit = (e) => {
    e.preventDefault();
    if (isBypassMode) return;
    for (const f of RPL_FIELDS) {
      if (!String(links[f.key] || '').includes('/folders/')) {
        showToast('error', `Link ${f.title} wajib berupa Link FOLDER Drive (/folders/).`);
        return;
      }
    }
    if (existing && !existing.canRevisi) {
      showToast('error', 'Anda telah mencapai batas maksimal revisi.');
      return;
    }
    if (existing?.canRevisi) {
      setConfirmSubmitOpen(true);
    } else {
      executeSubmit();
    }
  };

  const executeSubmit = async () => {
    setConfirmSubmitOpen(false);
    setSubmitting(true);
    try {
      const res = await callApi('rpl.submit', {
        noAkun: activePeserta.noAkun,
        namaLengkap: activePeserta.nama,
        ...links,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan data RPL.');
      const r = res.data;
      setExisting({ ...links, ...r });
      setStatusScreenOpt({
        revisiStatus: r.revisiStatus,
        sisaRevisi: r.sisaRevisi,
        canRevisi: r.canRevisi,
        judul: 'Terima Kasih!',
        pesan: 'Data atau revisi RPL Anda berhasil disimpan dan sedang diproses oleh sistem.',
      });
      setStep(4);
      showToast('success', r.message);
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan data RPL.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <Card className="border-t-4 ppg-border-top-theme" bodyClassName="p-5 sm:p-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold ppg-text-primary uppercase">
              RPL (Rekognisi Pembelajaran Lampau)
            </h2>
            <p className="text-xs font-bold text-slate-500 mt-0.5">
              PENDIDIKAN PROFESI GURU • UIN SYARIF HIDAYATULLAH JAKARTA
            </p>
            {activePeserta && (
              <p className="text-xs font-semibold text-slate-700 mt-1">
                No. Akun: <span className="font-mono">{activePeserta.noAkun}</span> · {activePeserta.nama} ·{' '}
                <span className="ppg-text-primary">{activePeserta.mapel || '-'}</span>
              </p>
            )}
          </div>
          <Button variant="outline" size="sm" icon={Info} onClick={() => setShowGuide((g) => !g)}>
            {showGuide ? 'Tutup Panduan' : 'Panduan Dokumen RPL'}
          </Button>
        </div>

        {showGuide && (
          <div className="mb-6 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700">
            <div className="lg:col-span-6 space-y-2">
              <p className="font-extrabold text-slate-900">Ketentuan Pengumpulan Dokumen RPL (6 Tahun Terakhir):</p>
              <p>• Dokumen RPL diunggah dalam bentuk <strong>folder Google Drive</strong> pada masing-masing komponen.</p>
              <p>• Pastikan akses link Google Drive dibuka untuk umum (Anyone with the link can view).</p>
              <p>• Klik tombol <strong>LIHAT</strong> setelah menempel link untuk memeriksa apakah folder dapat diakses.</p>
            </div>
            <div className="lg:col-span-6 space-y-1.5 text-xs">
              <p><strong>1. Pedagogik:</strong> Pengalaman kerja (SK mengajar, surat tugas, dll.)</p>
              <p><strong>2. Perangkat:</strong> Prota, Promes, RPP, Materi ajar, LKPD, Alat Peraga, Penilaian</p>
              <p><strong>3. Profesional:</strong> Sertifikat ilmiah / KKG / MGMP / forum sejenis</p>
              <p><strong>4. Administrasi:</strong> SK Kamad mengenai Adm. Pembelajaran, Nilai, Siswa, Ekskul</p>
              <p><strong>5. Inovasi:</strong> Modul, Pedoman praktikum, Laporan PTK, Video Pembelajaran</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin ppg-text-primary mx-auto mb-2" />
            <p className="text-sm font-semibold">Memuat data RPL...</p>
          </div>
        ) : isFormClosed && !existing ? (
          <div className="py-10 px-4 text-center max-w-lg mx-auto space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <FileWarning className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-slate-900">
                Pengisian Form RPL Telah Berakhir
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Anda tercatat <strong>belum mengisi</strong> link portofolio RPL hingga batas waktu pengisian berakhir, sehingga rangkuman data tidak tersedia.
              </p>
              {modConfig?.pesanTutup && (
                <p className="text-xs text-slate-500">{modConfig.pesanTutup}</p>
              )}
            </div>
            <div className="pt-2">
              <Button variant="outline" icon={ArrowLeft} onClick={onBack}>
                Kembali ke Beranda
              </Button>
            </div>
          </div>
        ) : !isFormClosed && !isBypassMode && !devPreviewMode && requireLaporDiri && !hasLaporDiri ? (
          <div className="py-10 px-4 text-center max-w-lg mx-auto space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-slate-900">
                {bootstrap.settings?.rplLockTitle || 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {bootstrap.settings?.rplLockMessage ||
                  'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {onNavigate && (
                <Button variant="emerald" icon={FileCheck2} onClick={() => onNavigate('/lapor-diri')}>
                  Isi Lapor Diri Sekarang
                </Button>
              )}
              <Button variant="outline" onClick={onBack}>
                Kembali ke Profil
              </Button>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-4"
              >
                <div className="p-3.5 rounded-xl bg-slate-50 border-l-4 ppg-border-top-theme text-xs sm:text-sm font-semibold text-slate-700">
                  Isi 5 tautan <strong>Folder Google Drive</strong> portofolio RPL selama 6 tahun terakhir, lalu tekan <strong>SIMPAN DATA RPL</strong>.
                </div>

                {existing && (
                  <StatusBanner
                    tone={existing.canRevisi ? 'warning' : 'danger'}
                    title={existing.canRevisi ? `REVISI KE-${existing.revisiStatus + 1}` : 'BATAS MAKSIMAL REVISI TERCAPAI'}
                  >
                    {existing.canRevisi
                      ? `Sisa revisi setelah pengiriman ini: ${Math.max(0, existing.sisaRevisi - 1)}x.`
                      : 'Tidak dapat melakukan revisi lagi (3x revisi + 1x isian awal = 4x total).'}
                  </StatusBanner>
                )}

                <form onSubmit={handlePreSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {RPL_FIELDS.map((f, idx) => (
                    <div key={f.key} className={idx === 4 ? 'md:col-span-2' : ''}>
                      <label className="block text-xs font-bold text-slate-600 mb-1.5">{f.label}</label>
                      <div className="flex">
                        <input
                          type="url"
                          required
                          disabled={isBypassMode}
                          value={links[f.key]}
                          onChange={(e) => setLinks((p) => ({ ...p, [f.key]: e.target.value }))}
                          placeholder="https://drive.google.com/drive/folders/..."
                          className="flex-1 rounded-l-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none disabled:bg-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => handlePreviewLink(f.key, f.title)}
                          className="px-3.5 rounded-r-xl border border-l-0 border-slate-300 bg-slate-100 hover:bg-slate-800 text-slate-800 hover:text-white text-xs font-extrabold inline-flex items-center gap-1 transition"
                        >
                          <Eye className="w-3.5 h-3.5" /> LIHAT
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="md:col-span-2 flex gap-3 pt-2">
                    {existing && (
                      <Button variant="outline" onClick={() => setStep(4)}>
                        Kembali ke Rangkuman RPL
                      </Button>
                    )}
                    {!isBypassMode && !isFormClosed && (
                      <Button
                        type="submit"
                        variant="primary"
                        loading={submitting}
                        disabled={existing && !existing.canRevisi}
                        icon={existing ? RefreshCw : FolderOpen}
                        className="flex-1"
                      >
                        {existing ? 'UPDATE DATA RPL' : 'SIMPAN DATA RPL'}
                      </Button>
                    )}
                  </div>
                </form>
              </motion.div>
            )}

            {(step === 4 || isFormClosed) && statusScreenOpt && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-5"
              >
                {isFormClosed ? (
                  <StatusBanner tone="warning" title="Pengisian Form RPL Telah Berakhir">
                    Periode pengisian &amp; revisi RPL telah ditutup oleh Admin. Di bawah ini adalah rangkuman 5 tautan portofolio RPL yang telah Anda kumpulkan (hanya-baca).
                  </StatusBanner>
                ) : (
                  <StatusBanner tone="success" title={statusScreenOpt.judul}>
                    {statusScreenOpt.pesan} Kuota revisi terpakai: <strong>{statusScreenOpt.revisiStatus || 0} / 3</strong> (Sisa: <strong>{statusScreenOpt.sisaRevisi}x</strong>).
                  </StatusBanner>
                )}

                <div className="space-y-3">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
                    Rangkuman 5 Tautan Folder Google Drive RPL
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {RPL_FIELDS.map((f, idx) => {
                      const val = (links[f.key] || existing?.[f.key] || '').trim();
                      return (
                        <div
                          key={f.key}
                          className={`p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-2.5 ${
                            idx === 4 ? 'md:col-span-2' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-slate-500">{f.label}</p>
                            <p className="text-xs font-semibold text-slate-800 truncate mt-1">
                              {val || 'Belum diisi'}
                            </p>
                          </div>
                          {val && (
                            <div className="flex items-center gap-2 flex-wrap">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                icon={Eye}
                                onClick={() => setPreview({ open: true, url: val, title: `Preview: ${f.title}` })}
                              >
                                Pratinjau
                              </Button>
                              <a
                                href={val}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition"
                              >
                                Buka Drive <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border-2 border-slate-200 text-center space-y-3">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-base">
                      {isFormClosed
                        ? 'Pengisian Form RPL Telah Ditutup'
                        : isBypassMode
                        ? 'Mode Inspeksi Rangkuman RPL (Bypass Preview)'
                        : 'Apakah Anda ingin mengubah data RPL?'}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      {isFormClosed
                        ? 'Hasil isian di atas tersimpan di sistem dan bersifat hanya-baca.'
                        : isBypassMode
                        ? 'Anda sedang melihat rangkuman isian peserta dalam mode Bypass Preview.'
                        : statusScreenOpt.canRevisi
                        ? `Periksa kembali 5 link folder di atas. Sisa kesempatan revisi Anda: ${statusScreenOpt.sisaRevisi} dari 3 kali.`
                        : 'Batas maksimal 3x revisi RPL telah tercapai.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-3">
                    {!isFormClosed && !isBypassMode && (
                      statusScreenOpt.canRevisi ? (
                        <Button variant="purple" icon={Edit3} onClick={() => setConfirmRevisiOpen(true)}>
                          Perbaiki / Ubah Link RPL
                        </Button>
                      ) : (
                        <Button variant="purple" disabled>
                          Batas Revisi Tercapai
                        </Button>
                      )
                    )}
                    <Button variant="outline" icon={ArrowLeft} onClick={onBack}>
                      {isFormClosed ? 'Kembali ke Beranda' : 'Tidak, Kembali ke Beranda'}
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </Card>

      <ConfirmDialog
        open={confirmRevisiOpen}
        onClose={() => setConfirmRevisiOpen(false)}
        title="Masuk ke Form Revisi RPL?"
        message="Anda akan melakukan revisi data RPL. Sisa revisi Anda akan berkurang setelah submit."
        confirmVariant="purple"
        confirmLabel="Lanjutkan"
        onConfirm={() => {
          setConfirmRevisiOpen(false);
          setStep(3);
        }}
      />

      <ConfirmDialog
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        title={`Konfirmasi Revisi Ke-${(existing?.revisiStatus || 0) + 1}`}
        message={`Sisa revisi setelah pengiriman ini: ${Math.max(0, (existing?.sisaRevisi || 1) - 1)}x. Lanjutkan?`}
        confirmVariant="cyan"
        confirmLabel="Ya, Simpan Perubahan"
        onConfirm={executeSubmit}
      />

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />
    </PageTransition>
  );
}
