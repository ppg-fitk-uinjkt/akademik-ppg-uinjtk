import React from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import Badge from '../ui/Badge';
import { prefetchPreviewUrl } from './DrivePreviewModal';

/**
 * Menampilkan status keaktifan peserta:
 * - Jika Non-Aktif: teks "Non-Aktif" menjadi hyperlink bergaris bawah (underline) ke bukti upload,
 *   dan alasannya (catatanStatus) langsung tampil di bawah tulisan Non-Aktif.
 */
export default function StatusKeaktifanCell({ peserta, onPreviewBukti, showReasonForAktif = false }) {
  if (!peserta) return null;
  const isNonAktif = peserta.statusAktif === 'Non-Aktif';

  if (!isNonAktif) {
    return (
      <div className="space-y-1 max-w-xs">
        <Badge tone="success" icon={ShieldCheck}>Aktif</Badge>
        {showReasonForAktif && peserta.catatanStatus && (
          <p className="text-[11px] text-slate-500 leading-snug">{peserta.catatanStatus}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-1 max-w-xs">
      {peserta.linkBuktiStatus ? (
        <a
          href={peserta.linkBuktiStatus}
          target="_blank"
          rel="noopener noreferrer"
          onMouseEnter={() => prefetchPreviewUrl(peserta.linkBuktiStatus)}
          onFocus={() => prefetchPreviewUrl(peserta.linkBuktiStatus)}
          onClick={(e) => {
            if (onPreviewBukti) {
              e.preventDefault();
              onPreviewBukti(peserta);
            }
          }}
          title="Klik untuk melihat bukti upload Non-Aktif"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold border rounded-lg bg-red-50 text-red-700 border-red-200 hover:bg-red-100 underline decoration-red-600 underline-offset-2 transition cursor-pointer"
        >
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>Non-Aktif</span>
        </a>
      ) : (
        <Badge tone="danger" icon={ShieldAlert}>Non-Aktif</Badge>
      )}

      <p className="text-[11px] font-medium text-red-700 leading-snug">
        {peserta.catatanStatus || 'Tidak ada catatan alasan.'}
      </p>
    </div>
  );
}
