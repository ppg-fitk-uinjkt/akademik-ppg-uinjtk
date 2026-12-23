import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Plus, Search, X } from 'lucide-react';

/**
 * SearchableSelect — Pengganti Select2 dengan dukungan pencarian dan input manual (tagging).
 */
export default function SearchableSelect({
  options = [],
  value = '',
  valueLabel = '',
  onChange,
  placeholder = 'Pilih atau ketik...',
  disabled = false,
  allowManual = true,
  alwaysShowOtherOption = false,
  otherOptionLabel = 'Program studi lainnya (isi manual)',
  otherPrefixLabel = 'Program studi lainnya',
  manualInputPlaceholder = 'Ketik nama program studi...',
  uppercaseOptions = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [customMode, setCustomMode] = useState(false);
  const [customText, setCustomText] = useState('');
  const wrapperRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
        setCustomMode(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const normalizedOptions = useMemo(
    () =>
      uppercaseOptions
        ? options.map((o) => ({ value: o.value, label: String(o.label || '').toUpperCase() }))
        : options,
    [options, uppercaseOptions]
  );

  const selectedOption = useMemo(
    () => normalizedOptions.find((o) => String(o.value) === String(value)),
    [normalizedOptions, value]
  );

  const rawDisplayLabel = selectedOption ? selectedOption.label : valueLabel || value || '';
  const displayLabel = uppercaseOptions ? String(rawDisplayLabel).toUpperCase() : rawDisplayLabel;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions.slice(0, 200);
    return normalizedOptions.filter((o) => o.label.toLowerCase().includes(q)).slice(0, 200);
  }, [normalizedOptions, query]);

  const handleSelect = (val, label, isManual = false) => {
    const finalLabel = uppercaseOptions ? String(label || '').trim().toUpperCase() : String(label || '').trim();
    const finalVal = isManual && uppercaseOptions ? String(val || '').trim().toUpperCase() : val;
    onChange?.(finalVal, finalLabel);
    setOpen(false);
    setQuery('');
    setCustomMode(false);
    setCustomText('');
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className="w-full min-h-[42px] flex items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm leading-5 text-left text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100 disabled:text-slate-400 transition"
      >
        <span className={`truncate ${displayLabel ? 'text-slate-900 font-medium' : 'text-slate-400'}`}>
          {displayLabel || placeholder}
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange?.('', '');
              }}
              className="p-0.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown className="w-4 h-4 text-slate-400" />
        </span>
      </button>

      {open && (
        <div className="absolute z-40 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 flex items-center gap-2 bg-slate-50">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari atau ketik manual..."
              className="w-full bg-transparent text-sm focus:outline-none text-slate-800"
            />
          </div>
          <div className="max-h-60 overflow-y-auto pt-1 flex flex-col">
            <div className="flex-1">
              {filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelect(opt.value, opt.label)}
                  className={`w-full text-left px-3.5 py-2 text-sm hover:bg-blue-50 transition ${
                    String(opt.value) === String(value) ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}

              {filtered.length === 0 && !query.trim() && (
                <p className="px-3.5 py-3 text-xs text-slate-400 text-center">Tidak ada data pilihan.</p>
              )}
            </div>

            {allowManual && (alwaysShowOtherOption || (query.trim() && !filtered.some((o) => o.label.toLowerCase() === query.trim().toLowerCase()))) && (
              <div className="sticky bottom-0 z-10 bg-amber-50 border-t border-amber-200 p-2 shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
                {query.trim() && !customMode ? (
                  <button
                    type="button"
                    onClick={() => handleSelect(query.trim(), query.trim(), true)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs sm:text-sm bg-amber-100/70 text-amber-950 hover:bg-amber-200 font-bold flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {otherPrefixLabel}: &ldquo;{uppercaseOptions ? query.trim().toUpperCase() : query.trim()}&rdquo;
                    </span>
                  </button>
                ) : customMode ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={customText}
                      onChange={(e) => setCustomText(uppercaseOptions ? e.target.value.toUpperCase() : e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && customText.trim()) {
                          e.preventDefault();
                          handleSelect(customText.trim(), customText.trim(), true);
                        }
                      }}
                      placeholder={manualInputPlaceholder}
                      className={`flex-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-amber-500 ${uppercaseOptions ? 'uppercase' : ''}`}
                    />
                    <button
                      type="button"
                      disabled={!customText.trim()}
                      onClick={() => customText.trim() && handleSelect(customText.trim(), customText.trim(), true)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold shrink-0"
                    >
                      Pakai
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCustomMode(true)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs sm:text-sm text-amber-950 hover:bg-amber-100 font-bold flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2">
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>{otherOptionLabel}</span>
                    </span>
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-900">
                      Lainnya
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
