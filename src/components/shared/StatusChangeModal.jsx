import React, { useEffect, useState } from 'react';
import { callApi } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import FileDropzone from '../ui/FileDropzone';
import { FormField, Select, Textarea } from '../ui/Input';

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
  const [buktiFile, setBuktiFile] = useState(null);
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
    }
  }, [open, peserta, defaultStatus, defaultCatatan]);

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
    if (!buktiFile) {
      showToast('error', 'Bukti pendukung (PDF/JPG/PNG) wajib diunggah.');
      return;
    }

    setSaving(true);
    try {
      const res = await callApi('admin.updatePesertaStatus', {
        noAkun: peserta.noAkun,
        statusAktif,
        catatan: finalCatatan,
        buktiFile,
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

        <FileDropzone
          label="Upload Bukti Perubahan Status"
          required
          maxSizeMB={2}
          selectedFile={buktiFile}
          onFileSelect={setBuktiFile}
          hint="Wajib (PDF/JPG/PNG, maks 2 MB) — tersimpan permanen di Google Drive."
        />
      </form>
    </Modal>
  );
}
