import React from 'react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import StatusBanner from '../../../components/ui/StatusBanner';

export default function RevisionQuotaModal({ open, onClose, onConfirm, used = 0, remaining = 3, max = 3 }) {
  const canRevisi = remaining > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Konfirmasi Kuota Revisi"
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Kembali
          </Button>
          {canRevisi && (
            <Button variant="emerald" onClick={onConfirm}>
              Ya, Perbaiki Data
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4 text-center">
        <p className="text-sm text-slate-600">
          {canRevisi
            ? `Jika dilanjutkan, Anda akan menggunakan kesempatan revisi ke-${used + 1}. Setelah data dikirim, sisa kuota menjadi ${remaining - 1} kali.`
            : 'Anda masih dapat melihat seluruh rangkuman data, tetapi tidak dapat melakukan perubahan lagi.'}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-slate-100">
            <strong className="block text-xl font-extrabold text-emerald-700">
              {used} / {max}
            </strong>
            <span className="text-[11px] font-bold text-slate-500">Revisi digunakan</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-100">
            <strong className="block text-xl font-extrabold text-emerald-700">{remaining}</strong>
            <span className="text-[11px] font-bold text-slate-500">Sisa kuota</span>
          </div>
        </div>
        {!canRevisi && (
          <StatusBanner tone="danger">
            Batas maksimal 3 kali revisi telah tercapai. Formulir perbaikan tidak dapat dibuka.
          </StatusBanner>
        )}
      </div>
    </Modal>
  );
}
