import React, { useEffect, useState } from 'react';
import { ExternalLink, Eye } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { FormField, Select, Textarea } from '../ui/Input';
import DrivePreviewModal from './DrivePreviewModal';

export default function VerifyPraUkinModal({ open, onClose, peserta, onSuccess }) {
  const { showToast } = useToast();
  const [verifVideo, setVerifVideo] = useState('Belum Dinilai');
  const [verifPerangkat, setVerifPerangkat] = useState('Belum Dinilai');
  const [catatanVideo, setCatatanVideo] = useState('');
  const [catatanPerangkat, setCatatanPerangkat] = useState('');
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  useEffect(() => {
    if (open && peserta?.praUkin) {
      setVerifVideo(peserta.praUkin.verifVideo || 'Belum Dinilai');
      setVerifPerangkat(peserta.praUkin.verifPerangkat || 'Belum Dinilai');
      setCatatanVideo(peserta.praUkin.catatanVideo || '');
      setCatatanPerangkat(peserta.praUkin.catatanPerangkat || '');
    }
  }, [open, peserta]);

  if (!peserta) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await callApi('praUkin.verify', {
        noAkun: peserta.noAkun,
        nim: peserta.nim,
        nama: peserta.nama,
        verifVideo,
        verifPerangkat,
        catatanVideo,
        catatanPerangkat,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan verifikasi.');
      showToast('success', `Verifikasi Pra UKIN ${peserta.nama} disimpan & dicatat di Log_Update.`);
      onSuccess?.();
      onClose?.();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan verifikasi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Verifikasi Pra UKIN Peserta"
        subtitle={`${peserta.nama} (${peserta.noAkun})`}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Batal
            </Button>
            <Button variant="orange" loading={saving} onClick={handleSave}>
              Simpan Verifikasi
            </Button>
          </>
        }
      >
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <span className="font-bold text-slate-600">Link Video UKIN:</span>
            {peserta.praUkin?.linkVideo ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreview({
                      open: true,
                      url: peserta.praUkin.linkVideo,
                      title: `Video UKIN — ${peserta.nama}`,
                    })
                  }
                  className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" /> Pratinjau
                </button>
                <a
                  href={peserta.praUkin.linkVideo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                >
                  Drive <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <span className="text-slate-400">Belum diisi</span>
            )}
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <span className="font-bold text-slate-600">Link Perangkat UKIN:</span>
            {peserta.praUkin?.linkPerangkat ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreview({
                      open: true,
                      url: peserta.praUkin.linkPerangkat,
                      title: `Perangkat UKIN — ${peserta.nama}`,
                    })
                  }
                  className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" /> Pratinjau
                </button>
                <a
                  href={peserta.praUkin.linkPerangkat}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                >
                  Drive <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <span className="text-slate-400">Belum diisi</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3 p-4 rounded-xl border border-slate-200">
            <FormField label="Status Verifikasi Video" hint='Pilih "Sesuai" untuk mengunci link video peserta.'>
              <Select value={verifVideo} onChange={(e) => setVerifVideo(e.target.value)}>
                <option value="Belum Dinilai">Belum Dinilai</option>
                <option value="Perlu Revisi">Perlu Revisi</option>
                <option value="Sesuai">Sesuai (Kunci Link)</option>
              </Select>
            </FormField>
            <FormField label="Catatan Video">
              <Textarea value={catatanVideo} onChange={(e) => setCatatanVideo(e.target.value)} />
            </FormField>
          </div>

          <div className="space-y-3 p-4 rounded-xl border border-slate-200">
            <FormField label="Status Verifikasi Perangkat" hint='Pilih "Sesuai" untuk mengunci link perangkat peserta.'>
              <Select value={verifPerangkat} onChange={(e) => setVerifPerangkat(e.target.value)}>
                <option value="Belum Dinilai">Belum Dinilai</option>
                <option value="Perlu Revisi">Perlu Revisi</option>
                <option value="Sesuai">Sesuai (Kunci Link)</option>
              </Select>
            </FormField>
            <FormField label="Catatan Perangkat">
              <Textarea value={catatanPerangkat} onChange={(e) => setCatatanPerangkat(e.target.value)} />
            </FormField>
          </div>
        </div>
      </div>
      </Modal>

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />
    </>
  );
}
