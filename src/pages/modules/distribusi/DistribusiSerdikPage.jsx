import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  Eye,
  Loader2,
  Lock,
  MapPin,
  PackageCheck,
  Phone,
  RefreshCw,
  Truck,
  Upload,
} from 'lucide-react';
import { callApi } from '../../../services/apiClient';
import { fetchWilayah } from '../../../services/wilayahService';
import { useAuth } from '../../../context/AuthContext';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../../context/ToastContext';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import StatusBanner from '../../../components/ui/StatusBanner';
import PageTransition from '../../../components/ui/PageTransition';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import { FormField, Input, Select } from '../../../components/ui/Input';
import ClosedServiceView from '../../../components/shared/ClosedServiceView';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../../components/shared/DrivePreviewModal';

const CONFIRM_OK = 'Serdik diterima dengan Aman & Lengkap';
const CONFIRM_ISSUE = 'Serdik terdapat Kendala';
const ISSUE_OPTIONS = [
  '[Serdik] Tanda Tangan Serdik Tidak Lengkap',
  '[Transkrip] Tanda Tangan Transkrip Tidak Lengkap',
  '[Transkrip] Transkrip Salah Identitas (Tempat Lahir, Tanggal Lahir, Nama Lengkap)',
  '[Transkrip] Transkrip Kurang Nilai',
  '[Transkrip] Transkrip Tertukar/Bukan Miliknya/NIM Beda dengan Serdik',
  'Lainnya - Isian Manual',
];

const readImageProofFile = (file) =>
  new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
    if (!allowed.includes((file.type || '').toLowerCase()) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
      reject(new Error('Format bukti harus foto JPG, JPEG, PNG, WEBP, HEIC, atau HEIF.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Ukuran bukti foto maksimal 5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result || '').split(',')[1] || '';
      resolve({
        fileName: file.name,
        mimeType: file.type || 'image/jpeg',
        size: file.size,
        base64,
      });
    };
    reader.onerror = () => reject(new Error('Gagal membaca file foto bukti.'));
    reader.readAsDataURL(file);
  });

export default function DistribusiSerdikPage({ onBack }) {
  const { activePeserta, isBypassMode, devPreviewMode } = useAuth();
  const { bootstrap } = useConfig();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [payloadData, setPayloadData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  // Form state
  const [method, setMethod] = useState('');
  const [pickupSchedule, setPickupSchedule] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [agreement, setAgreement] = useState(false);
  const [addr, setAddr] = useState({
    street: '',
    rt: '',
    rw: '',
    provId: '',
    province: '',
    kabId: '',
    regency: '',
    kecId: '',
    district: '',
    kelId: '',
    village: '',
    postalCode: '',
  });

  // Wilayah options
  const [provOpts, setProvOpts] = useState([]);
  const [kabOpts, setKabOpts] = useState([]);
  const [kecOpts, setKecOpts] = useState([]);
  const [kelOpts, setKelOpts] = useState([]);

  // Konfirmasi penerimaan paket Serdik
  const [receiptStatus, setReceiptStatus] = useState('');
  const [receiptIssue, setReceiptIssue] = useState('');
  const [receiptNote, setReceiptNote] = useState('');
  const [receiptProof, setReceiptProof] = useState(null);

  const modConfig = (bootstrap.moduls || []).find((m) => m.moduleKey === 'distribusi-serdik');

  const hydrateFormFromRecord = (rec) => {
    if (!rec) return;
    setMethod(rec.metode || '');
    setPickupSchedule(rec.jadwalAmbil || '');
    setPhoneNumber(rec.phoneNumber || '');
    setAgreement(false);
    const a = rec.address || {};
    setAddr({
      street: a.street || '',
      rt: a.rt || '',
      rw: a.rw || '',
      provId: '',
      province: a.province || '',
      kabId: '',
      regency: a.regency || '',
      kecId: '',
      district: a.district || '',
      kelId: '',
      village: a.village || '',
      postalCode: a.postalCode || '',
    });
  };

  const fetchDistribusi = useCallback(async () => {
    if (!activePeserta?.noAkun) return;
    setLoading(true);
    try {
      const res = await callApi('distribusi.getMhs', { noAkun: activePeserta.noAkun });
      if (res?.ok && res.data) {
        setPayloadData(res.data);
        if (res.data.record?.alreadySubmitted) {
          hydrateFormFromRecord(res.data.record);
          setEditing(false);
        } else {
          setEditing(true);
          setPhoneNumber(activePeserta.telp || '');
        }
      } else {
        showToast('error', res?.message || 'Gagal memuat data Distribusi Sertifikat Pendidik.');
      }
    } catch (err) {
      showToast('error', err?.message || 'Gagal memuat data Distribusi Sertifikat Pendidik.');
    } finally {
      setLoading(false);
    }
  }, [activePeserta?.noAkun, activePeserta?.telp, showToast]);

  useEffect(() => {
    fetchDistribusi();
  }, [fetchDistribusi]);

  useEffect(() => {
    fetchWilayah(1).then(setProvOpts);
  }, []);

  if (!isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup') {
    return (
      <ClosedServiceView
        title="Mohon Maaf, Layanan Distribusi Serdik Sedang Ditutup"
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

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!method) {
      showToast('error', 'Silakan pilih metode DIAMBIL atau DIKIRIM.');
      return;
    }
    if (!agreement) {
      showToast('error', 'Centang pernyataan persetujuan kebenaran data terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await callApi('distribusi.submitMhs', {
        noAkun: activePeserta.noAkun,
        method,
        pickupSchedule,
        phoneNumber,
        agreement,
        address: addr,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan pengajuan distribusi.');
      showToast('success', res.message || 'Data distribusi berhasil disimpan.');
      await fetchDistribusi();
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengirim konfirmasi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReceipt = async (e) => {
    e.preventDefault();
    if (!receiptStatus) {
      showToast('error', 'Silakan pilih status penerimaan paket Serdik.');
      return;
    }
    if (receiptStatus === CONFIRM_ISSUE && !receiptIssue) {
      showToast('error', 'Silakan pilih jenis kendala paket Serdik.');
      return;
    }
    if (!receiptNote.trim()) {
      showToast('error', 'Keterangan penerimaan wajib diisi (maks 500 karakter, tanpa Enter).');
      return;
    }
    if (!receiptProof) {
      showToast('error', 'Bukti foto penerimaan paket Serdik wajib diunggah.');
      return;
    }
    setConfirming(true);
    try {
      const res = await callApi('distribusi.confirmReceipt', {
        noAkun: activePeserta.noAkun,
        confirmationStatus: receiptStatus,
        confirmationIssue: receiptIssue,
        confirmationNote: receiptNote,
        proof: receiptProof,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal mengirim konfirmasi penerimaan paket.');
      showToast('success', res.message || 'Konfirmasi penerimaan paket Serdik berhasil disimpan.');
      await fetchDistribusi();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan konfirmasi.');
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin ppg-text-primary mx-auto mb-2" />
        <p className="text-sm font-semibold">Memuat layanan Distribusi Sertifikat Pendidik...</p>
      </div>
    );
  }

  const config = payloadData?.config || {};
  const student = payloadData?.student || {};
  const record = payloadData?.record || null;
  const alreadySubmitted = Boolean(record?.alreadySubmitted);
  const canEdit = Boolean(record?.canEdit);
  const formBlockedByConfig = !isBypassMode && !devPreviewMode && config.effectiveOpen === false;

  return (
    <PageTransition className="space-y-5">
      {/* Header */}
      <div className="ppg-header-grad rounded-2xl p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <PackageCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">Distribusi Sertifikat Pendidik</h2>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={fetchDistribusi}
            className="bg-white text-slate-800 border-white"
          >
            Refresh Status
          </Button>
        </div>
      </div>

      {/* Identitas Singkat */}
      <Card bodyClassName="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="font-bold uppercase text-slate-400 block">Nomor Akun</span>
            <strong className="font-mono text-sm text-slate-900">{student.noAkun || activePeserta?.noAkun || '-'}</strong>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="font-bold uppercase text-slate-400 block">NIM PPG</span>
            <strong className="font-mono text-sm ppg-text-primary">{student.nim || (activePeserta?.nim && activePeserta.nim !== '-' ? activePeserta.nim : '-')}</strong>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="font-bold uppercase text-slate-400 block">Nama Lengkap</span>
            <strong className="text-sm text-slate-900">{student.nama || activePeserta?.nama || '-'}</strong>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="font-bold uppercase text-slate-400 block">Bidang Studi</span>
            <strong className="text-sm text-slate-900">{(student.bidangStudi && student.bidangStudi !== '-' ? student.bidangStudi : '') || activePeserta?.mapel || '-'}</strong>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="font-bold uppercase text-slate-400 block">Kelas</span>
            <strong className="text-sm text-slate-900">{(student.kelas && student.kelas !== '-' ? student.kelas : '') || activePeserta?.kelas || '-'}</strong>
          </div>
        </div>
      </Card>

      {/* Jika Form Ditutup dan Belum Ada Record */}
      {formBlockedByConfig && !alreadySubmitted ? (
        <Card bodyClassName="p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-extrabold text-slate-900">Pengisian Konfirmasi Distribusi Ditutup</h3>
          <p className="text-sm text-slate-600 max-w-lg mx-auto whitespace-pre-line">
            {config.closedReason || config.closedMessage}
          </p>
        </Card>
      ) : alreadySubmitted && !editing ? (
        <div className="space-y-5">
          {/* Ringkasan Pilihan Distribusi & Kuota Edit (Maks 2x) */}
          <Card
            title="Rangkuman Konfirmasi Distribusi Anda"
            subtitle={
              canEdit
                ? 'Data tersimpan (1/2 pengisian). Anda masih memiliki 1 kesempatan edit.'
                : 'Anda telah menggunakan batas maksimal 2 kali pengisian/edit. Data terkunci permanen.'
            }
            action={
              <div className="flex items-center gap-2">
                <Badge tone={canEdit ? 'warning' : 'success'}>
                  {canEdit ? 'Sisa 1x Edit' : 'Terkunci (2/2)'}
                </Badge>
                {canEdit && !formBlockedByConfig && (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={Edit3}
                    onClick={() => {
                      hydrateFormFromRecord(record);
                      setEditing(true);
                    }}
                  >
                    Edit Pilihan (Sisa 1x)
                  </Button>
                )}
              </div>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold uppercase text-slate-400 block">Metode Dipilih</span>
                <Badge tone={record.metode === 'DIKIRIM' ? 'info' : 'emerald'} className="mt-1">
                  {record.metode}
                </Badge>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold uppercase text-slate-400 block">Nomor Telepon / WA</span>
                <p className="font-mono font-bold text-slate-900 mt-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {record.phoneNumber || '-'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold uppercase text-slate-400 block">
                  {record.metode === 'DIAMBIL' ? 'Jadwal Pengambilan' : 'Alamat Tujuan Pengiriman'}
                </span>
                <p className="font-semibold text-slate-800 mt-1">
                  {record.metode === 'DIAMBIL' ? (record.jadwalAmbil || '-') : (record.addressText || '-')}
                </p>
              </div>
            </div>
          </Card>

          {/* Status Pengambilan / Pengiriman Live dari Admin/Petugas */}
          <Card title="Status Distribusi Sertifikat Pendidik">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold uppercase text-slate-400 block">Status Distribusi</span>
                <p className="text-sm font-extrabold text-slate-900 mt-1">
                  {record.statusDistribusi || (record.metode === 'DIAMBIL' ? 'Belum Diambil' : 'Menunggu Pengiriman')}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold uppercase text-slate-400 block">Hari / Tanggal Distribusi</span>
                <p className="text-sm font-bold text-slate-800 mt-1">{record.tanggalDistribusi || 'Belum Dijadwalkan'}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold uppercase text-slate-400 block">
                  {record.metode === 'DIKIRIM' ? 'Nomor Resi & Pelacakan' : 'Keterangan Pengambilan'}
                </span>
                {record.metode === 'DIKIRIM' ? (
                  record.nomorResi ? (
                    <div className="mt-1 space-y-2">
                      <p className="font-mono font-extrabold text-sm ppg-text-primary">{record.nomorResi}</p>
                      <a
                        href={record.trackingUrl || `https://www.posindonesia.co.id/id/tracking/${encodeURIComponent(record.nomorResi)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg ppg-btn-theme text-xs font-bold shadow-sm"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        Lacak Paket Pos Indonesia
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ) : (
                    <p className="text-slate-500 mt-1">Nomor resi sedang diproses petugas.</p>
                  )
                ) : (
                  <p className="text-slate-700 font-semibold mt-1">
                    {record.statusDistribusi?.includes('Diambil') ? 'Sertifikat sudah diserahkan.' : 'Silakan ambil sesuai jadwal terpilih.'}
                  </p>
                )}
              </div>
            </div>
          </Card>

          {/* Konfirmasi Penerimaan Paket (Khusus DIKIRIM) */}
          {record.metode === 'DIKIRIM' && (
            <Card
              title="Konfirmasi Penerimaan Paket Serdik"
              subtitle="Khusus metode DIKIRIM. Pengisian hanya dilakukan 1 kali setelah paket diterima dan dikunci permanen."
            >
              {record.konfirmasiSubmitted ? (
                <div
                  className={`p-4 rounded-xl border ${
                    record.konfirmasiStatus === CONFIRM_OK
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
                  } space-y-2 text-xs`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {record.konfirmasiStatus === CONFIRM_OK ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-rose-600" />
                      )}
                      <span className="text-sm font-extrabold">{record.konfirmasiStatus}</span>
                    </div>
                    {record.konfirmasiBuktiUrl && (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={Eye}
                        onMouseEnter={() => prefetchPreviewUrl(record.konfirmasiBuktiUrl)}
                        onClick={() =>
                          setPreview({
                            open: true,
                            url: record.konfirmasiBuktiUrl,
                            title: `Bukti Penerimaan Serdik — ${student.nama}`,
                          })
                        }
                      >
                        Lihat Bukti Foto
                      </Button>
                    )}
                  </div>
                  {record.konfirmasiKendala && (
                    <p><strong>Jenis Kendala:</strong> {record.konfirmasiKendala}</p>
                  )}
                  <p><strong>Keterangan:</strong> {record.konfirmasiCatatan}</p>
                </div>
              ) : (
                <form onSubmit={handleConfirmReceipt} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setReceiptStatus(CONFIRM_OK);
                        setReceiptIssue('');
                      }}
                      className={`p-4 rounded-xl border text-left transition ${
                        receiptStatus === CONFIRM_OK
                          ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-200'
                          : 'border-slate-200 hover:border-emerald-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-extrabold text-emerald-800 text-sm">
                        <CheckCircle2 className="w-5 h-5" />
                        {CONFIRM_OK}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Paket Serdik dan Transkrip diterima utuh tanpa kerusakan atau kesalahan identitas.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setReceiptStatus(CONFIRM_ISSUE)}
                      className={`p-4 rounded-xl border text-left transition ${
                        receiptStatus === CONFIRM_ISSUE
                          ? 'border-rose-600 bg-rose-50 ring-2 ring-rose-200'
                          : 'border-slate-200 hover:border-rose-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-extrabold text-rose-800 text-sm">
                        <AlertTriangle className="w-5 h-5" />
                        {CONFIRM_ISSUE}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Laporkan ketidaksesuaian tanda tangan, identitas, nilai, atau dokumen tertukar.
                      </p>
                    </button>
                  </div>

                  {receiptStatus === CONFIRM_ISSUE && (
                    <FormField label="Pilih Jenis Kendala" required>
                      <Select value={receiptIssue} onChange={(e) => setReceiptIssue(e.target.value)}>
                        <option value="">-- Pilih Jenis Kendala --</option>
                        {ISSUE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </Select>
                    </FormField>
                  )}

                  <FormField
                    label="Keterangan Penerimaan (Satu baris tanpa Enter, maks 500 karakter)"
                    required
                  >
                    <Input
                      value={receiptNote}
                      maxLength={500}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.preventDefault();
                      }}
                      onChange={(e) => setReceiptNote(e.target.value.replace(/[\r\n]+/g, ' '))}
                      placeholder="Contoh: Paket diterima aman oleh yang bersangkutan pada..."
                    />
                  </FormField>

                  <FormField label="Upload Bukti Foto Paket Serdik (JPG/PNG/WEBP/HEIC, maks 5 MB)" required>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold cursor-pointer">
                        <Upload className="w-4 h-4 ppg-text-primary" />
                        {receiptProof ? `Terpilih: ${receiptProof.fileName}` : 'Pilih Foto Bukti Penerimaan'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            try {
                              const parsed = await readImageProofFile(f);
                              setReceiptProof(parsed);
                            } catch (err) {
                              showToast('error', err.message);
                            }
                          }}
                        />
                      </label>
                      {receiptProof && (
                        <Badge tone="success">
                          {(receiptProof.size / 1024).toFixed(0)} KB siap upload
                        </Badge>
                      )}
                    </div>
                  </FormField>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      icon={ClipboardCheck}
                      loading={confirming}
                      disabled={isBypassMode}
                    >
                      Kirim Konfirmasi Penerimaan Paket
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          )}
        </div>
      ) : (
        /* Formulir Pengisian / Edit (1x Awal + 1x Edit) */
        <form onSubmit={handleSubmitForm} className="space-y-5">
          {alreadySubmitted && (
            <StatusBanner tone="warning" title="Mode Edit Kesempatan Terakhir (2/2)">
              Setelah Anda menyimpan perubahan ini, data distribusi Anda akan dikunci permanen dan tidak dapat diubah kembali.
            </StatusBanner>
          )}

          <Card
            title="1. Pilih Metode Pengambilan / Pengiriman Serdik"
            subtitle="Batas pengisian dan edit maksimal hanya 2 kali (1x Pengisian Awal + 1x Edit)."
            action={
              alreadySubmitted && (
                <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
                  Batal Edit
                </Button>
              )
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                disabled={!config.pickupOpen}
                onClick={() => config.pickupOpen && setMethod('DIAMBIL')}
                className={`p-5 rounded-2xl border text-left transition ${
                  !config.pickupOpen
                    ? 'bg-slate-100 border-slate-200 opacity-50 cursor-not-allowed'
                    : method === 'DIAMBIL'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-200'
                    : 'bg-white border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 ppg-text-primary flex items-center justify-center">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <Badge tone={config.pickupOpen ? 'success' : 'danger'}>
                    {config.pickupOpen ? 'DIBUKA' : 'DITUTUP'}
                  </Badge>
                </div>
                <p className="font-extrabold text-slate-900">DIAMBIL LANGSUNG</p>
                <p className="text-xs text-slate-500 mt-1">
                  Pengambilan langsung atau melalui surat kuasa di loket PPG LPTK UIN Jakarta.
                </p>
              </button>

              <button
                type="button"
                disabled={!config.deliveryOpen}
                onClick={() => config.deliveryOpen && setMethod('DIKIRIM')}
                className={`p-5 rounded-2xl border text-left transition ${
                  !config.deliveryOpen
                    ? 'bg-slate-100 border-slate-200 opacity-50 cursor-not-allowed'
                    : method === 'DIKIRIM'
                    ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-200'
                    : 'bg-white border-slate-200 hover:border-emerald-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Truck className="w-5 h-5" />
                  </div>
                  <Badge tone={config.deliveryOpen ? 'success' : 'danger'}>
                    {config.deliveryOpen ? 'DIBUKA' : 'DITUTUP'}
                  </Badge>
                </div>
                <p className="font-extrabold text-slate-900">DIKIRIM VIA EKSPEDISI (POS)</p>
                <p className="text-xs text-slate-500 mt-1">
                  Paket dikirim ke alamat lengkap Anda disertai pelacakan nomor resi Pos Indonesia.
                </p>
              </button>
            </div>
          </Card>

          {method && (
            <Card title={method === 'DIAMBIL' ? '2. Jadwal Pengambilan & Kontak' : '2. Alamat Lengkap Pengiriman & Kontak'}>
              <div className="space-y-4">
                {method === 'DIAMBIL' ? (
                  <FormField label="Pilih Jadwal Pengambilan" required>
                    <Select value={pickupSchedule} onChange={(e) => setPickupSchedule(e.target.value)}>
                      <option value="">-- Pilih Jadwal Pengambilan --</option>
                      {(config.pickupOptions || []).map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </Select>
                  </FormField>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="Jalan, Gang, Blok & Nomor Rumah" required className="md:col-span-2">
                      <Input
                        value={addr.street}
                        onChange={(e) => setAddr((p) => ({ ...p, street: e.target.value.toUpperCase() }))}
                        placeholder="JL. IR. H. JUANDA NO. 95"
                        className="uppercase"
                      />
                    </FormField>
                    <FormField label="RT (1-3 Digit)" required>
                      <Input
                        value={addr.rt}
                        maxLength={3}
                        onChange={(e) => setAddr((p) => ({ ...p, rt: e.target.value.replace(/\D/g, '') }))}
                        placeholder="001"
                      />
                    </FormField>
                    <FormField label="RW (1-3 Digit)" required>
                      <Input
                        value={addr.rw}
                        maxLength={3}
                        onChange={(e) => setAddr((p) => ({ ...p, rw: e.target.value.replace(/\D/g, '') }))}
                        placeholder="002"
                      />
                    </FormField>

                    <FormField label="Provinsi Tujuan" required>
                      <SearchableSelect
                        options={provOpts}
                        value={addr.provId || addr.province}
                        valueLabel={addr.province}
                        alwaysShowOtherOption
                        uppercaseOptions
                        otherOptionLabel="Provinsi lainnya (isi manual)"
                        otherPrefixLabel="Provinsi lainnya"
                        manualInputPlaceholder="Ketik nama provinsi..."
                        placeholder="Cari provinsi tujuan..."
                        onChange={async (val, lbl) => {
                          setAddr((p) => ({
                            ...p,
                            provId: val,
                            province: String(lbl || val).toUpperCase(),
                            kabId: '',
                            regency: '',
                            kecId: '',
                            district: '',
                            kelId: '',
                            village: '',
                          }));
                          setKecOpts([]);
                          setKelOpts([]);
                          setKabOpts(/^\d+$/.test(String(val)) ? await fetchWilayah(2, val) : []);
                        }}
                      />
                    </FormField>

                    <FormField label="Kabupaten / Kota Tujuan" required>
                      <SearchableSelect
                        options={kabOpts}
                        value={addr.kabId || addr.regency}
                        valueLabel={addr.regency}
                        alwaysShowOtherOption
                        uppercaseOptions
                        otherOptionLabel="Kabupaten/Kota lainnya (isi manual)"
                        otherPrefixLabel="Kabupaten/Kota lainnya"
                        manualInputPlaceholder="Ketik nama kabupaten/kota..."
                        placeholder="Cari kabupaten/kota..."
                        onChange={async (val, lbl) => {
                          setAddr((p) => ({
                            ...p,
                            kabId: val,
                            regency: String(lbl || val).toUpperCase(),
                            kecId: '',
                            district: '',
                            kelId: '',
                            village: '',
                          }));
                          setKelOpts([]);
                          setKecOpts(/^\d+$/.test(String(val)) ? await fetchWilayah(3, val) : []);
                        }}
                      />
                    </FormField>

                    <FormField label="Kecamatan" required>
                      <SearchableSelect
                        options={kecOpts}
                        value={addr.kecId || addr.district}
                        valueLabel={addr.district}
                        alwaysShowOtherOption
                        uppercaseOptions
                        otherOptionLabel="Kecamatan lainnya (isi manual)"
                        otherPrefixLabel="Kecamatan lainnya"
                        manualInputPlaceholder="Ketik nama kecamatan..."
                        placeholder="Cari kecamatan..."
                        onChange={async (val, lbl) => {
                          setAddr((p) => ({
                            ...p,
                            kecId: val,
                            district: String(lbl || val).toUpperCase(),
                            kelId: '',
                            village: '',
                          }));
                          setKelOpts(/^\d+$/.test(String(val)) ? await fetchWilayah(4, val) : []);
                        }}
                      />
                    </FormField>

                    <FormField label="Kelurahan / Desa" required>
                      <SearchableSelect
                        options={kelOpts}
                        value={addr.kelId || addr.village}
                        valueLabel={addr.village}
                        alwaysShowOtherOption
                        uppercaseOptions
                        otherOptionLabel="Kelurahan/Desa lainnya (isi manual)"
                        otherPrefixLabel="Kelurahan/Desa lainnya"
                        manualInputPlaceholder="Ketik nama kelurahan/desa..."
                        placeholder="Cari kelurahan/desa..."
                        onChange={(val, lbl) =>
                          setAddr((p) => ({
                            ...p,
                            kelId: val,
                            village: String(lbl || val).toUpperCase(),
                          }))
                        }
                      />
                    </FormField>

                    <FormField label="Kode Pos (5 Digit)" required>
                      <Input
                        value={addr.postalCode}
                        maxLength={5}
                        onChange={(e) => setAddr((p) => ({ ...p, postalCode: e.target.value.replace(/\D/g, '') }))}
                        placeholder="15412"
                      />
                    </FormField>
                  </div>
                )}

                <FormField label="Nomor Telepon / WhatsApp Aktif (Diawali 0, 9-15 Digit)" required>
                  <Input
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="081234567890"
                  />
                </FormField>

                <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreement}
                    onChange={(e) => setAgreement(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-600"
                  />
                  <span className="font-semibold text-slate-700 leading-relaxed">
                    Saya menyatakan data yang diisi sudah benar dan memahami batas pengisian serta perubahan maksimal hanya 2 kali.
                  </span>
                </label>

                <div className="flex justify-end gap-2">
                  <Button
                    type="submit"
                    variant="primary"
                    icon={CheckCircle2}
                    loading={submitting}
                    disabled={isBypassMode}
                  >
                    {alreadySubmitted ? 'Simpan Perubahan (Kesempatan 2/2)' : 'Kirim Konfirmasi Distribusi'}
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </form>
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
