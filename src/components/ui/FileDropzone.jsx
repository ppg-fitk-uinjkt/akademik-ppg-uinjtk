import React, { useRef, useState } from 'react';
import { UploadCloud, FileCheck2, Eye, X } from 'lucide-react';
import { prefetchPreviewUrl } from '../shared/DrivePreviewModal';

export default function FileDropzone({
  label,
  accept = '.png,.jpg,.jpeg,.pdf',
  allowedExtensions = ['png', 'jpg', 'jpeg', 'pdf'],
  maxSizeMB = 1,
  existingUrl = '',
  selectedFile = null,
  onFileSelect,
  onPreviewExisting,
  hint,
  required = false,
  disabled = false,
  extraAction,
}) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');

  const handleFileChange = (file) => {
    setError('');
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      setError(`Format harus ${allowedExtensions.join(', ').toUpperCase()}.`);
      return;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`Ukuran file maksimal ${maxSizeMB} MB.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result || '').split(',')[1] || '';
      onFileSelect?.({
        fileName: file.name,
        mimeType: file.type,
        size: file.size,
        data: base64,
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col h-full space-y-1.5">
      <label className="text-xs sm:text-sm font-bold text-slate-800 leading-snug">
        {label}
        {required && !existingUrl && <span className="text-red-500 ml-1">*</span>}
      </label>

      <div
        onClick={() => !disabled && inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl px-4 py-3 transition flex items-center justify-between gap-3 ${
          disabled
            ? 'bg-slate-100 border-slate-200 cursor-not-allowed'
            : selectedFile
            ? 'bg-emerald-50/70 border-emerald-400 cursor-pointer'
            : 'bg-slate-50/60 border-slate-300 hover:border-blue-400 hover:bg-blue-50/30 cursor-pointer'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {selectedFile ? (
            <FileCheck2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <UploadCloud className="w-5 h-5 text-slate-400 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-slate-700 truncate">
              {selectedFile ? selectedFile.fileName : existingUrl ? 'Ganti berkas (opsional saat revisi)' : 'Klik untuk memilih berkas'}
            </p>
            <p className="text-[11px] text-slate-500">
              {hint || `Format: ${allowedExtensions.join('/').toUpperCase()} • Maks ${maxSizeMB} MB`}
            </p>
          </div>
        </div>

        {selectedFile && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onFileSelect?.(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
            title="Hapus pilihan"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled}
        className="hidden"
        onChange={(e) => handleFileChange(e.target.files?.[0])}
      />

      {(existingUrl || extraAction) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div>
            {existingUrl && (
              <button
                type="button"
                onMouseEnter={() => prefetchPreviewUrl(existingUrl)}
                onFocus={() => prefetchPreviewUrl(existingUrl)}
                onClick={() => onPreviewExisting?.(existingUrl, label)}
                className="inline-flex items-center gap-1.5 text-xs font-bold ppg-text-primary hover:underline underline-offset-4"
              >
                <Eye className="w-3.5 h-3.5" />
                Lihat Berkas Terupload
              </button>
            )}
          </div>
          {extraAction && <div>{extraAction}</div>}
        </div>
      )}

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
}
