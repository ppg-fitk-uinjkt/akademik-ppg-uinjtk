import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  FileWarning,
  Globe,
  Grid,
  Image as ImageIcon,
  List,
  Loader2,
  Zap,
} from 'lucide-react';
import Modal from '../ui/Modal';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

const FAST_PREVIEW_CACHE = new Map();
const PREFETCHED_URLS = new Set();

export function parseDriveLink(url) {
  const rawUrl = String(url || '').trim();
  const isDataUrl = rawUrl.startsWith('data:');
  const isDataImage = rawUrl.startsWith('data:image/');
  const isDataPdf = rawUrl.startsWith('data:application/pdf');
  const isHttp = /^https?:\/\//i.test(rawUrl);

  const folderMatch = rawUrl.match(/\/folders\/([a-zA-Z0-9-_]+)/);
  const folderId = folderMatch?.[1] || '';

  const docsMatch = rawUrl.match(/docs\.google\.com\/(document|spreadsheets|presentation|forms)\/d\/([a-zA-Z0-9-_]+)/i);
  const docsKind = docsMatch?.[1]?.toLowerCase() || '';

  let fileId = '';
  if (!folderId) {
    const m1 = rawUrl.match(/\/file\/d\/([a-zA-Z0-9-_]+)/);
    const m2 = rawUrl.match(/[?&]id=([a-zA-Z0-9-_]+)/);
    const m3 = rawUrl.match(/googleusercontent\.com\/d\/([a-zA-Z0-9-_]+)/);
    fileId = docsMatch?.[2] || m1?.[1] || m2?.[1] || m3?.[1] || '';
  }

  return {
    rawUrl,
    isDataUrl,
    isDataImage,
    isDataPdf,
    isHttp,
    folderId,
    docsKind,
    fileId,
  };
}

function buildImageCandidates(parsed) {
  const { fileId, rawUrl } = parsed;
  if (!fileId) return [rawUrl];
  const cached = FAST_PREVIEW_CACHE.get(fileId);
  const list = [
    `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`,
    `https://lh3.googleusercontent.com/d/${fileId}=w1600`,
    `https://drive.google.com/uc?export=view&id=${fileId}`,
  ];
  if (cached) {
    return [cached, ...list.filter((u) => u !== cached)];
  }
  return list;
}

/**
 * Hangatkan gambar pratinjau Drive di cache browser saat kursor diarahkan (hover/focus)
 * agar ketika modal dibuka gambar tampil hampir seketika.
 */
export function prefetchPreviewUrl(url) {
  if (typeof window === 'undefined' || !url) return;
  const parsed = parseDriveLink(url);
  if (!parsed.rawUrl || parsed.isDataUrl || parsed.folderId) return;
  if (parsed.docsKind === 'spreadsheets' || parsed.docsKind === 'forms') return;

  const cacheKey = parsed.fileId || parsed.rawUrl;
  if (PREFETCHED_URLS.has(cacheKey) || FAST_PREVIEW_CACHE.has(cacheKey)) return;

  const isImgLike =
    Boolean(parsed.fileId) || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(parsed.rawUrl);
  if (!isImgLike) return;

  PREFETCHED_URLS.add(cacheKey);
  if (PREFETCHED_URLS.size > 250) {
    PREFETCHED_URLS.clear();
  }

  const targetSrc = parsed.fileId
    ? `https://drive.google.com/thumbnail?id=${parsed.fileId}&sz=w1600`
    : parsed.rawUrl;
  const img = new window.Image();
  img.referrerPolicy = 'no-referrer';
  img.onload = () => {
    if (parsed.fileId) {
      if (FAST_PREVIEW_CACHE.size > 200) FAST_PREVIEW_CACHE.clear();
      FAST_PREVIEW_CACHE.set(parsed.fileId, targetSrc);
    }
  };
  img.src = targetSrc;
}

export default function DrivePreviewModal({
  open,
  onClose,
  title = 'Pratinjau Berkas & Uji Akses Link',
  url = '',
  mode = 'auto',
}) {
  const parsed = useMemo(() => parseDriveLink(url), [url]);
  const { rawUrl, isDataUrl, isDataImage, isDataPdf, isHttp, folderId, docsKind, fileId } = parsed;

  const canUseFastThumb =
    Boolean(fileId) && docsKind !== 'spreadsheets' && docsKind !== 'forms';
  const isDirectImage =
    mode === 'image' ||
    isDataImage ||
    /\.(png|jpe?g|gif|webp)(\?|$)/i.test(rawUrl);

  const [viewMode, setViewMode] = useState('fast'); // 'fast' | 'viewer'
  const [folderLayout, setFolderLayout] = useState('list'); // 'list' | 'grid'
  const [imgIndex, setImgIndex] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [frameState, setFrameState] = useState('loading'); // 'loading' | 'loaded' | 'timeout' | 'error'

  const imageCandidates = useMemo(() => buildImageCandidates(parsed), [parsed]);

  useEffect(() => {
    if (!open) return;
    setImgIndex(0);
    setImgFailed(false);

    if (isDataImage) {
      setViewMode('fast');
      setFrameState('loaded');
      return;
    }

    if (fileId && (isDirectImage || canUseFastThumb)) {
      const nextMode = mode === 'pdf' ? 'viewer' : 'fast';
      setViewMode(nextMode);
      setFrameState('loading');
    } else if (isDirectImage) {
      setViewMode('fast');
      setFrameState('loading');
    } else {
      setViewMode('viewer');
      setFrameState('loading');
    }
  }, [open, rawUrl, mode, fileId, isDirectImage, canUseFastThumb, isDataImage]);

  // Safety timeout agar tidak spinner tanpa henti saat jaringan lambat / file terkunci / X-Frame-Options
  useEffect(() => {
    if (!open || !rawUrl || frameState !== 'loading') return undefined;
    const isUsingFastImg =
      (isDirectImage && !imgFailed) || (canUseFastThumb && viewMode === 'fast' && !imgFailed);

    const timer = setTimeout(() => {
      if (isUsingFastImg && canUseFastThumb && mode !== 'image') {
        // Jika gambar thumbnail lambat > 4.5 dtk, alihkan otomatis ke viewer Drive
        setViewMode('viewer');
        setFrameState('loading');
      } else {
        setFrameState('timeout');
      }
    }, isUsingFastImg ? 4500 : 5500);

    return () => clearTimeout(timer);
  }, [open, rawUrl, frameState, viewMode, imgFailed, isDirectImage, canUseFastThumb, mode]);

  const viewerIframeUrl = useMemo(() => {
    if (!rawUrl) return '';
    if (folderId) {
      return `https://drive.google.com/embeddedfolderview?id=${folderId}#${folderLayout}`;
    }
    if (docsKind && fileId) {
      if (docsKind === 'forms') return `https://docs.google.com/forms/d/${fileId}/viewform?embedded=true`;
      return `https://docs.google.com/${docsKind}/d/${fileId}/preview`;
    }
    if (fileId) {
      return `https://drive.google.com/file/d/${fileId}/preview`;
    }
    return rawUrl;
  }, [rawUrl, folderId, folderLayout, docsKind, fileId]);

  const linkKind = folderId
    ? 'Folder Google Drive'
    : docsKind
    ? `Google ${docsKind.charAt(0).toUpperCase() + docsKind.slice(1)}`
    : fileId
    ? 'File Google Drive'
    : rawUrl.includes('chat.whatsapp.com') || rawUrl.includes('wa.me')
    ? 'Tautan WhatsApp'
    : isDataUrl
    ? 'Berkas Lokal / Upload'
    : 'Tautan Web Eksternal';

  const showFastImage =
    !imgFailed &&
    ((isDataImage) ||
      (isDirectImage && viewMode === 'fast') ||
      (canUseFastThumb && viewMode === 'fast'));

  const handleImageLoaded = () => {
    if (fileId && imageCandidates[imgIndex]) {
      if (FAST_PREVIEW_CACHE.size > 200) FAST_PREVIEW_CACHE.clear();
      FAST_PREVIEW_CACHE.set(fileId, imageCandidates[imgIndex]);
    }
    setFrameState('loaded');
  };

  const handleImageError = () => {
    if (imgIndex + 1 < imageCandidates.length) {
      setImgIndex((i) => i + 1);
    } else if (fileId && mode !== 'image') {
      // Fallback otomatis ke Google Drive iframe viewer jika semua endpoint gambar gagal
      setImgFailed(true);
      setViewMode('viewer');
      setFrameState('loading');
    } else {
      setImgFailed(true);
      setFrameState('error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="xl"
      zClass="z-[70]"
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
        <div className="mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-2 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Badge tone="info">{linkKind}</Badge>
              <span className="truncate font-mono text-slate-600">{rawUrl}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {(canUseFastThumb && mode !== 'image' && !isDataUrl) && (
                <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setImgFailed(false);
                      setImgIndex(0);
                      setViewMode('fast');
                      setFrameState('loading');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition ${
                      viewMode === 'fast'
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Zap className="w-3 h-3" /> Cepat
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('viewer');
                      setFrameState('loading');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition ${
                      viewMode === 'viewer'
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="w-3 h-3" /> Viewer Penuh (PDF)
                  </button>
                </div>
              )}

              {folderId && (
                <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFolderLayout('list');
                      setFrameState('loading');
                    }}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition ${
                      folderLayout === 'list' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    <List className="w-3 h-3" /> Daftar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFolderLayout('grid');
                      setFrameState('loading');
                    }}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition ${
                      folderLayout === 'grid' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    <Grid className="w-3 h-3" /> Grid
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px]">
            {frameState === 'loaded' ? (
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {showFastImage
                  ? 'Pratinjau cepat berhasil dimuat (klik "Viewer Penuh (PDF)" di kanan atas jika dokumen memiliki banyak halaman).'
                  : 'Pratinjau dimuat (jika muncul layar minta izin/login Drive, berarti tautan masih Private).'}
              </span>
            ) : frameState === 'timeout' ? (
              <span className="text-amber-700 font-semibold flex items-center gap-1">
                <FileWarning className="w-3.5 h-3.5 shrink-0" />
                Pratinjau tertunda atau diblokir oleh pengaturan izin Drive/situs. Klik &ldquo;Buka di Tab Baru&rdquo; untuk melihat langsung.
              </span>
            ) : frameState === 'error' ? (
              <span className="text-rose-700 font-semibold flex items-center gap-1">
                <FileWarning className="w-3.5 h-3.5 shrink-0" />
                Pratinjau gagal dimuat langsung. Periksa akses publik berkas atau klik &ldquo;Buka di Tab Baru&rdquo;.
              </span>
            ) : (
              <span className="text-slate-600 font-semibold flex items-center gap-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-blue-600" />
                {showFastImage ? 'Memuat pratinjau cepat...' : 'Memuat pratinjau dokumen / folder...'}
              </span>
            )}
          </div>
        </div>
      )}

      {!rawUrl ? (
        <div className="py-12 text-center text-slate-500">
          <FileWarning className="w-10 h-10 mx-auto mb-2 text-amber-500" />
          <p className="text-sm font-semibold">Tautan berkas belum tersedia.</p>
        </div>
      ) : showFastImage ? (
        <div className="relative min-h-[300px] max-h-[65vh] flex items-center justify-center rounded-xl bg-slate-50 border border-slate-200 overflow-hidden p-2">
          {frameState === 'loading' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50/90 z-10 pointer-events-none">
              <ImageIcon className="w-8 h-8 text-blue-500 animate-pulse mb-2" />
              <p className="text-xs font-semibold text-slate-500">Mengambil gambar resolusi tinggi...</p>
            </div>
          )}
          <img
            src={isDataImage ? rawUrl : imageCandidates[imgIndex]}
            alt={title}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={handleImageLoaded}
            onError={handleImageError}
            className="max-h-[62vh] max-w-full mx-auto rounded-lg shadow-sm object-contain"
          />
        </div>
      ) : folderId || fileId || isDataPdf ? (
        <div className="relative rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
          {frameState === 'loading' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50/90 z-10 pointer-events-none">
              <Loader2 className="w-7 h-7 animate-spin text-blue-600 mb-2" />
              <p className="text-xs font-semibold text-slate-600">
                {folderId ? 'Membuka isi folder Google Drive...' : 'Menyiapkan Viewer Drive...'}
              </p>
            </div>
          )}
          <iframe
            key={isDataPdf ? rawUrl : viewerIframeUrl}
            title={title}
            src={isDataPdf ? rawUrl : viewerIframeUrl}
            onLoad={() => setFrameState('loaded')}
            onError={() => setFrameState('error')}
            className="w-full h-[63vh] border-0 bg-white"
            allow="autoplay"
          />
        </div>
      ) : isHttp ? (
        <div className="space-y-3">
          <div className="relative rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
            {frameState === 'loading' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50/90 z-10 pointer-events-none">
                <Loader2 className="w-7 h-7 animate-spin text-blue-600 mb-2" />
                <p className="text-xs font-semibold text-slate-600">Menghubungkan ke tautan eksternal...</p>
              </div>
            )}
            <iframe
              title={title}
              src={rawUrl}
              onLoad={() => setFrameState('loaded')}
              onError={() => setFrameState('error')}
              className="w-full h-[55vh] border-0 bg-white"
            />
          </div>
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
