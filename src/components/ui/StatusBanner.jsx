import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';

const STYLES = {
  warning: {
    wrap: 'bg-amber-50 border-amber-300 text-amber-900',
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
  },
  danger: {
    wrap: 'bg-red-50 border-red-300 text-red-900',
    icon: ShieldAlert,
    iconColor: 'text-red-600',
  },
  success: {
    wrap: 'bg-emerald-50 border-emerald-300 text-emerald-900',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
  },
  info: {
    wrap: 'bg-blue-50 border-blue-300 text-blue-900',
    icon: Info,
    iconColor: 'text-blue-600',
  },
};

export default function StatusBanner({ tone = 'info', title, children, rightAction, className = '' }) {
  const cfg = STYLES[tone] || STYLES.info;
  const Icon = cfg.icon;
  return (
    <div className={`border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cfg.wrap} ${className}`}>
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
        <div className="text-sm leading-relaxed">
          {title && <p className="font-bold mb-0.5">{title}</p>}
          <div>{children}</div>
        </div>
      </div>
      {rightAction && <div className="shrink-0">{rightAction}</div>}
    </div>
  );
}
