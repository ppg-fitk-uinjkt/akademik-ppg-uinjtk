import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize = 25,
  onPageChange,
  label = 'data',
}) {
  if (totalItems <= pageSize && totalPages <= 1) return null;
  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages));
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  return (
    <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
      <span>
        Menampilkan <strong>{start.toLocaleString('id-ID')}–{end.toLocaleString('id-ID')}</strong> dari{' '}
        <strong>{totalItems.toLocaleString('id-ID')}</strong> {label}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(1)}
          className="px-2 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-100 font-semibold"
        >
          Awal
        </button>
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-100"
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="font-bold px-2">
          {safePage} / {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-100"
          aria-label="Halaman berikutnya"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(totalPages)}
          className="px-2 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-100 font-semibold"
        >
          Akhir
        </button>
      </div>
    </div>
  );
}
