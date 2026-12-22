import React, { useEffect, useState } from 'react';
import { Eye, Link2, Upload } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import FileDropzone from '../ui/FileDropzone';
import { FormField, Input, Select, Textarea } from '../ui/Input';
import DrivePreviewModal, { prefetchPreviewUrl } from './DrivePreviewModal';

export const NON_AKTIF_REASONS = [
  'Mengundurkan diri',
  'Meninggal',
  'Sakit Keras',
  'Sudah PPG',
  'Tidak Linier',
];

export default function StatusChangeModal({
  open,
  onClose,
  peserta,
  onSuccess,
  defaultStatus = '',
  defaultCatatan = '',
}) {
  const { showToast } = useToast();
  const [statusAktif, setStatusAktif] = useState('Non-Aktif');
  const [alasanKategori, setAlasanKategori] = useState('');
  const [catatan, setCatatan] = useState('');
  const [buktiMode, setBuktiMode] = useState('upload'); // 'upload' | 'link'
  const [buktiFile, setBuktiFile] = useState(null);
  const [buktiLink, setBuktiLink] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && peserta) {
      const nextStatus = defaultStatus || (peserta.statusAktif === 'Aktif' ? 'Non-Aktif' : 'Aktif');
      setStatusAktif(nextStatus);
      const rawDef = String(defaultCatatan || '').trim();
      if (nextStatus === 'Non-Aktif' && rawDef.toLowerCase().includes('linier')) {
        setAlasanKategori('Tidak Linier');
      } else {
        setAlasanKategori('');
      }
      setCatatan(rawDef);
      setBuktiFile(null);
      const existingUrl = String(peserta.linkBuktiStatus || '').trim();
      setBuktiLink(existingUrl);
      setBuktiMode(existingUrl ? 'link' : 'upload');
    }
  }, [open, peserta, defaultStatus, defaultCatatan]);

  const trimmedLink = buktiLink.trim();
  const isValidLink = /^https?:\/\//i.test(trimmedLink) || trimmedLink.startsWith('data:');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (statusAktif === 'Non-Aktif' && !alasanKategori) {
      showToast('error', 'Silakan pilih alasan Non-Aktif dari dropdown.');
      return;
    }
    const detail = catatan.trim();
    const finalCatatan =
      statusAktif === 'Non-Aktif'
        ? detail && !detail.toLowerCase().startsWith(alasanKategori.toLowerCase())
          ? `${alasanKategori} — ${detail}`
          : detail || alasanKategori
        : detail;

    if (!finalCatatan) {
      showToast('error', 'Catatan alasan perubahan status wajib diisi.');
      return;
    }

    if (buktiMode === 'upload') {
      if (!buktiFile) {
        showToast('error', 'File bukti pendukung (PDF/JPG/PNG) wajib diunggah, atau pindah ke tab Link Bukti.');
        return;
      }
    } else {
      if (!trimmedLink) {
        showToast('error', 'Link bukti pendukung wajib diisi, atau pindah ke tab Upload File.');
        return;
      }
      if (!isValidLink) {
        showToast('error', 'Format link bukti harus diawali http:// atau https://.');
        return;
      }
    }

    setSaving(true);
    try {
      const res = await callApi('admin.updatePesertaStatus', {
        noAkun: peserta.noAkun,
        statusAktif,
        catatan: finalCatatan,
        buktiFile: buktiMode === 'upload' ? buktiFile : null,
        buktiLink: buktiMode === 'link' ? trimmedLink : '',
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal memperbarui status peserta.');
      showToast('success', `Status ${peserta.nama} diubah menjadi ${statusAktif} dan tercatat di Log_Update.`);
      onSuccess?.();
      onClose?.();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan status.');
    } finally {
      setSaving(false);
    }
  };

  if (!peserta) return null;

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Ubah Status Keaktifan Peserta"
        subtitle={`${peserta.nama} (${peserta.noAkun})`}
        footer={
          <>
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Batal
            </Button>
            <Button
              variant={statusAktif === 'Non-Aktif' ? 'danger' : 'emerald'}
              loading={saving}
              onClick={handleSubmit}
            >
              Simpan Status ({statusAktif})
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <span className="font-semibold text-slate-600">Status Saat Ini:</span>
            <Badge tone={peserta.statusAktif === 'Aktif' ? 'success' : 'danger'}>
              {peserta.statusAktif}
            </Badge>
          </div>

          <FormField label="Status Baru" required>
            <Select value={statusAktif} onChange={(e) => setStatusAktif(e.target.value)}>
              <option value="Aktif">Aktif (Akses SSO Penuh)</option>
              <option value="Non-Aktif">Non-Aktif (Kunci Akses Layanan)</option>
            </Select>
          </FormField>

          {statusAktif === 'Non-Aktif' && (
            <FormField label="Alasan Non-Aktif Akun" required>
              <Select value={alasanKategori} onChange={(e) => setAlasanKategori(e.target.value)}>
                <option value="">-- Pilih Alasan Non-Aktif --</option>
                {NON_AKTIF_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </Select>
            </FormField>
          )}

          <FormField
            label={statusAktif === 'Non-Aktif' ? 'Keterangan / Catatan Tambahan (Opsional)' : 'Catatan / Alasan Resmi'}
            required={statusAktif !== 'Non-Aktif'}
            hint="Tampil di bawah badge Non-Aktif, Dashboard peserta, & Log_Update."
          >
            <Textarea
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder={
                statusAktif === 'Non-Aktif'
                  ? 'Contoh: Nomor surat resmi, keterangan tambahan, atau detail penyebab...'
                  : 'Tuliskan alasan pengaktifan kembali akun peserta...'
              }
            />
          </FormField>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-800">
                Bukti Pendukung Perubahan Status <span className="text-red-500">*</span>
              </span>
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setBuktiMode('upload')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                    buktiMode === 'upload'
                      ? 'bg-white ppg-text-primary shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setBuktiMode('link')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                    buktiMode === 'link'
                      ? 'bg-white ppg-text-primary shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Link / Tautan
                </button>
              </div>
            </div>

            {buktiMode === 'upload' ? (
              <FileDropzone
                maxSizeMB={2}
                existingUrl={peserta.linkBuktiStatus || ''}
                selectedFile={buktiFile}
                onFileSelect={setBuktiFile}
                onPreviewExisting={() => setPreviewOpen(true)}
                hint="Wajib (PDF/JPG/PNG, maks 2 MB) — otomatis diunggah ke Google Drive."
              />
            ) : (
              <FormField
                hint="Masukkan URL Google Drive atau tautan dokumen resmi (diawali https://)."
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    type="url"
                    value={buktiLink}
                    onChange={(e) => setBuktiLink(e.target.value)}
                    placeholder="https://drive.google.com/file/d/.../view"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={Eye}
                    disabled={!isValidLink}
                    onMouseEnter={() => prefetchPreviewUrl(trimmedLink)}
                    onClick={() => setPreviewOpen(true)}
                  >
                    Pratinjau
                  </Button>
                </div>
              </FormField>
            )}
          </div>
        </form>
      </Modal>

      <DrivePreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        url={trimmedLink || peserta.linkBuktiStatus || ''}
        title={`Pratinjau Bukti Status — ${peserta.nama}`}
      />
    </>
  );
}
