import React from 'react';
import { Lock, ArrowLeft, Code2, ShieldCheck } from 'lucide-react';
import { useConfig } from '../../context/ConfigContext';
import { parseDriveLink } from './DrivePreviewModal';
import CountdownTimer from './CountdownTimer';

function normalizeBgUrl(rawUrl) {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  const parsed = parseDriveLink(clean);
  if (parsed.fileId && !parsed.folderId && !parsed.docsKind) {
    return `https://lh3.googleusercontent.com/d/${parsed.fileId}=w1920`;
  }
  return clean;
}

export default function ClosedServiceView({
  title = 'Layanan Sedang Ditutup',
  message,
  countdownTarget,
  countdownLabel = 'Layanan Dibuka Kembali Dalam',
  fullScreen = false,
  compact = false,
  bgOverride = null,
  onBack,
  onSwitchToStaff,
  onEnableDevPreview,
  onAutoOpen,
}) {
  const { bootstrap, refreshBootstrap } = useConfig();
  const s = bgOverride || bootstrap?.settings || {};

  const handleAutoOpen = React.useCallback(() => {
    if (typeof onAutoOpen === 'function') {
      onAutoOpen();
    } else if (!bgOverride && typeof refreshBootstrap === 'function') {
      refreshBootstrap();
    }
  }, [onAutoOpen, bgOverride, refreshBootstrap]);

  const bgType = s.closedBgType || 'gradient';
  const overlayOpacity = Number.isFinite(Number(s.closedBgOverlay)) ? Number(s.closedBgOverlay) : 0.65;
  const resolvedBgImage = normalizeBgUrl(s.portalBgUrl || s.closedBgImage);

  const bgLayerStyle =
    resolvedBgImage && (bgType === 'image' || s.portalBgUrl)
      ? {
          backgroundImage: `url("${resolvedBgImage}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          backgroundColor: '#020617',
        }
      : bgType === 'solid' && s.closedBgColor
      ? { backgroundColor: s.closedBgColor }
      : {
          backgroundImage:
            s.closedBgGradient || 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 52%, #0f766e 100%)',
          backgroundColor: '#020617',
        };

  const innerContent = (
    <div className="relative z-10 w-full max-w-2xl mx-auto text-center space-y-6 flex flex-col items-center">
      <div className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-xs font-extrabold uppercase tracking-widest">
        <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <span>{s.namaBatch || 'Portal PPG Terintegrasi'}</span>
      </div>

      <div className="space-y-3 w-full">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-snug drop-shadow-sm [text-wrap:balance]">
          {title}
        </h1>
        <p className="text-sm sm:text-base text-slate-100/90 leading-relaxed whitespace-pre-line max-w-xl mx-auto">
          {message || 'Maaf, akses layanan ini saat ini sedang ditutup sementara oleh Admin PPG.'}
        </p>
      </div>

      {countdownTarget && (
        <div className="w-full flex justify-center">
          <CountdownTimer
            size="hero"
            targetIso={countdownTarget}
            label={countdownLabel}
            onExpire={handleAutoOpen}
          />
        </div>
      )}

      {(onBack || onSwitchToStaff || onEnableDevPreview) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-extrabold shadow-lg transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Beranda
            </button>
          )}
          {onSwitchToStaff && (
            <button
              type="button"
              onClick={onSwitchToStaff}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs sm:text-sm font-bold backdrop-blur-sm transition"
            >
              <ShieldCheck className="w-4 h-4" />
              Login Staf / Admin
            </button>
          )}
          {onEnableDevPreview && (
            <button
              type="button"
              onClick={onEnableDevPreview}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg transition"
            >
              <Code2 className="w-4 h-4" />
              Buka Mode Dev
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-slate-950 text-white">
        {/* Background & Overlay tetap mengunci penuh viewport meski zoom in/out atau scroll */}
        <div aria-hidden="true" style={bgLayerStyle} className="fixed inset-0 pointer-events-none" />
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none"
          style={{ backgroundColor: `rgba(2, 6, 23, ${overlayOpacity})` }}
        />

        <div className="relative z-10 min-h-full w-full flex flex-col items-center justify-center p-6 sm:p-10">
          {innerContent}
        </div>
      </div>
    );
  }

  return (
    <div
      style={bgLayerStyle}
      className={`relative w-full overflow-hidden rounded-2xl shadow-lg bg-slate-950 text-white flex flex-col items-center justify-center p-6 sm:p-12 ${
        compact ? 'min-h-[420px]' : 'min-h-[calc(100dvh-7.5rem)]'
      }`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ backgroundColor: `rgba(2, 6, 23, ${overlayOpacity})` }}
      />
      {innerContent}
    </div>
  );
}
