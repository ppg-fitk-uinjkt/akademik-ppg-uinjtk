import React from 'react';

const ACCENTS = {
  none: '',
  blue: 'bg-gradient-to-r from-blue-800 to-blue-600 text-white',
  emerald: 'bg-gradient-to-r from-emerald-700 to-emerald-500 text-white',
  cyan: 'bg-gradient-to-r from-cyan-700 to-sky-500 text-white',
  orange: 'bg-gradient-to-r from-amber-600 to-orange-500 text-white',
  slate: 'bg-slate-800 text-white',
};

export default function Card({
  title,
  subtitle,
  icon: Icon,
  accent = 'none',
  headerRight,
  children,
  className = '',
  bodyClassName = 'p-5 sm:p-6',
}) {
  return (
    <div
      className={`bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden ${className}`}
    >
      {(title || headerRight) && (
        <div
          className={`px-5 py-3.5 flex items-center justify-between gap-3 border-b border-slate-100 ${
            ACCENTS[accent] || 'bg-slate-50/70 text-slate-800'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {Icon && <Icon className="w-5 h-5 shrink-0" />}
            <div className="min-w-0">
              <h3 className="font-bold text-sm sm:text-base truncate">{title}</h3>
              {subtitle && <p className="text-xs opacity-85 truncate">{subtitle}</p>}
            </div>
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}
