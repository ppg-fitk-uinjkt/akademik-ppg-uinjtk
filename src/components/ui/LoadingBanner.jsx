import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingBanner({
  title = 'Sedang memproses pengambilan data...',
  subtitle = 'Mohon tunggu sebentar, sistem sedang menyinkronkan data dari server database.',
  compact = false,
}) {
  if (compact) {
    return (
      <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-blue-50/90 border border-blue-200 text-blue-900">
        <Loader2 className="w-4 h-4 animate-spin ppg-text-primary shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold truncate">{title}</p>
          {subtitle && <p className="text-[11px] text-blue-700 truncate">{subtitle}</p>}
        </div>
        <div className="w-16 h-1.5 rounded-full bg-blue-200 overflow-hidden shrink-0">
          <div className="h-full w-1/2 ppg-header-grad animate-pulse rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 rounded-2xl bg-white border border-slate-200 shadow-sm text-center space-y-3">
      <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
        <Loader2 className="w-6 h-6 animate-spin ppg-text-primary" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-extrabold text-slate-900">{title}</p>
        <p className="text-xs text-slate-500 max-w-md mx-auto">{subtitle}</p>
      </div>
      <div className="w-56 max-w-full h-2 bg-slate-100 rounded-full overflow-hidden mx-auto">
        <div className="h-full w-2/3 ppg-header-grad animate-pulse rounded-full" />
      </div>
    </div>
  );
}
