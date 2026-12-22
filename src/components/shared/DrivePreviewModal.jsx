import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, FileWarning, Globe, Loader2 } from 'lucide-react';
import Modal from '../ui/Modal';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

export default function DrivePreviewModal({ open, onClose, title = 'Pratinjau Berkas & Uji Akses Link', url = '', mode = 'auto' }) {
  const [imgIndex, setImgIndex] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [frameState, setFrameState] = useState('loading');

  useEffect(() => {
    setImgIndex(0);
    setImgFailed(false);
    setFrameState('loading');
  }, [url, open]);

  const rawUrl = String(url || '').trim();
  const isDataUrl = rawUrl.startsWith('data:');
  const isDataImage = rawUrl.startsWith('data:image/');
  const isDataPdf = rawUrl.startsWith('data:application/pdf');
  const isHttp = /^https?:\/\//i.test(rawUrl);

  // Ekstrak File ID & Folder ID Google Drive
  const folderMatch = rawUrl.match(/\/folders\/([a-zA-Z0-9-_]+)/);
  const folderId = folderMatch?.[1] || '';

  let fileId = '';
  const m1 = rawUrl.match(/\/file\/d\/([a-zA-Z0-9-_]+)/);
  const m2 = rawUrl.match(/[?&]id=([a-zA-Z0-9-_]+)/);
  const m3 = rawUrl.match(/googleusercontent\.com\/d\/([a-zA-Z0-9-_]+)/);
  if (!folderId) {
    fileId = m1?.[1] || m2?.[1] || m3?.[1] || '';
  }

  const imageCandidates = fileId
    ? [
        `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`,
        `https://lh3.googleusercontent.com/d/${fileId}=w1000`,
        `https://drive.google.com/uc?export=view&id=${fileId}`,
        rawUrl,
      ]
    : [rawUrl];

  const isForceImage = mode === 'image' || isDataImage || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(rawUrl);
  const linkKind = folderId
    ? 'Folder Google Drive'
    : fileId
    ? 'File Google Drive'
    : rawUrl.includes('chat.whatsapp.com') || rawUrl.includes('wa.me')
    ? 'Tautan WhatsApp'
    : isDataUrl
    ? 'Berkas Lokal / Upload'
    : 'Tautan Web Eksternal';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="xl"
      footer={
        <>
          {rawUrl && !isDataUrl && (
            <a href={rawUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" icon={ExternalLink}>
                Buka di Tab Baru
              </Button>
            </a>
          )}
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
        </>
      }
    >
      {rawUrl && (
        <div className="mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Badge tone="info">{linkKind}</Badge>
            <span className="truncate font-mono text-slate-600">{rawUrl}</span>
          </div>
          {(folderId || fileId) && (
            <div className="flex items-center gap-1.5 shrink-0 font-semibold">
              {frameState === 'loaded' ? (
                <span className="text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Terhubung (cek tampilan di bawah; bila minta login artinya terkunci)
                </span>
              ) : (
                <span className="text-slate-500 flex items-center gap-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Memuat pratinjau...
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {!rawUrl ? (
        <div className="py-12 text-center text-slate-500">
          <FileWarning className="w-10 h-10 mx-auto mb-2 text-amber-500" />
          <p className="text-sm font-semibold">Tautan berkas belum tersedia.</p>
        </div>
      ) : folderId ? (
        <iframe
          title={title}
          src={`https://drive.google.com/embeddedfolderview?id=${folderId}#list`}
          onLoad={() => setFrameState('loaded')}
          onError={() => setFrameState('error')}
          className="w-full h-[62vh] border border-slate-200 rounded-xl bg-slate-50"
          allow="autoplay"
        />
      ) : isForceImage && !imgFailed ? (
        <div className="text-center">
          <img
            src={imageCandidates[imgIndex]}
            alt={title}
            referrerPolicy="no-referrer"
            onLoad={() => setFrameState('loaded')}
            onError={() => {
              if (imgIndex + 1 < imageCandidates.length) {
                setImgIndex((i) => i + 1);
              } else {
                setImgFailed(true);
              }
            }}
            className="max-h-[65vh] mx-auto rounded-xl shadow-sm border border-slate-200 object-contain"
          />
        </div>
      ) : fileId ? (
        <iframe
          title={title}
          src={`https://drive.google.com/file/d/${fileId}/preview`}
          onLoad={() => setFrameState('loaded')}
          onError={() => setFrameState('error')}
          className="w-full h-[65vh] border border-slate-200 rounded-xl bg-slate-50"
        />
      ) : isDataPdf ? (
        <iframe
          title={title}
          src={rawUrl}
          onLoad={() => setFrameState('loaded')}
          className="w-full h-[65vh] border border-slate-200 rounded-xl bg-slate-50"
        />
      ) : isHttp ? (
        <div className="space-y-3">
          <iframe
            title={title}
            src={rawUrl}
            onLoad={() => setFrameState('loaded')}
            onError={() => setFrameState('error')}
            className="w-full h-[55vh] border border-slate-200 rounded-xl bg-slate-50"
          />
          <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
            <Globe className="w-3.5 h-3.5" />
            Jika situs tujuan menolak embed (contoh: WhatsApp/portal tertentu), klik <strong>Buka di Tab Baru</strong> untuk menguji akses langsung.
          </p>
        </div>
      ) : (
        <div className="py-10 text-center space-y-2">
          <FileWarning className="w-10 h-10 mx-auto text-amber-500" />
          <p className="text-sm font-semibold text-slate-700">
            Pratinjau langsung tidak tersedia untuk format tautan ini.
          </p>
          <p className="text-xs text-slate-500">Gunakan tombol &ldquo;Buka di Tab Baru&rdquo; di bawah.</p>
        </div>
      )}
    </Modal>
  );
}
