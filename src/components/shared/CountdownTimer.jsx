import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

function parseTargetWibMs(targetIso) {
  const s = String(targetIso || '').trim();
  if (!s) return NaN;
  // Format datetime-local tanpa offset timezone -> tafsirkan sebagai WIB (+07:00)
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(s)) {
    const normalized = s.replace(' ', 'T');
    return new Date(`${normalized}${normalized.length === 16 ? ':00' : ''}+07:00`).getTime();
  }
  return new Date(s).getTime();
}

function computeRemaining(targetIso) {
  if (!targetIso) return null;
  const targetMs = parseTargetWibMs(targetIso);
  if (Number.isNaN(targetMs)) return null;
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { expired: false, days, hours, minutes, seconds };
}

export default function CountdownTimer({
  targetIso,
  label = 'Dibuka Kembali Dalam',
  size = 'md',
  className = '',
  onExpire,
}) {
  const [timeLeft, setTimeLeft] = useState(() => computeRemaining(targetIso));
  const firedRef = React.useRef(false);

  useEffect(() => {
    firedRef.current = false;
    const initial = computeRemaining(targetIso);
    setTimeLeft(initial);
    if (!targetIso) return undefined;
    if (initial?.expired && !firedRef.current) {
      firedRef.current = true;
      onExpire?.();
      return undefined;
    }
    const id = setInterval(() => {
      const next = computeRemaining(targetIso);
      setTimeLeft(next);
      if (next?.expired && !firedRef.current) {
        firedRef.current = true;
        clearInterval(id);
        onExpire?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [targetIso, onExpire]);

  if (!timeLeft) return null;

  if (timeLeft.expired) {
    return (
      <div className={`p-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-100 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 ${className}`}>
        <Clock className="w-4 h-4 shrink-0" />
        <span>Jadwal pembukaan telah tiba. Membuka layanan secara otomatis...</span>
      </div>
    );
  }

  const pad = (n) => String(n).padStart(2, '0');
  const blocks = [
    { val: pad(timeLeft.days), unit: 'Hari' },
    { val: pad(timeLeft.hours), unit: 'Jam' },
    { val: pad(timeLeft.minutes), unit: 'Menit' },
    { val: pad(timeLeft.seconds), unit: 'Detik' },
  ];

  const isHero = size === 'hero';

  return (
    <div
      className={`${
        isHero
          ? 'p-5 sm:p-7 rounded-2xl bg-slate-950/55 backdrop-blur-md border border-white/20 text-white space-y-4'
          : 'p-4 rounded-2xl bg-slate-900 text-white space-y-2.5'
      } ${className}`}
    >
      <div className="flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-300">
        <Clock className="w-4 h-4" />
        <span>{label}</span>
      </div>
      <div className={`grid grid-cols-4 ${isHero ? 'gap-3 sm:gap-4 max-w-lg' : 'gap-2 max-w-xs'} mx-auto`}>
        {blocks.map((b) => (
          <div
            key={b.unit}
            className={`bg-white/10 border border-white/20 rounded-2xl text-center ${
              isHero ? 'py-4 px-2 sm:py-5' : 'py-2 px-1'
            }`}
          >
            <span
              className={`block font-extrabold font-mono leading-none ${
                isHero ? 'text-3xl sm:text-5xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {b.val}
            </span>
            <span
              className={`block uppercase tracking-wider text-slate-200 mt-1.5 ${
                isHero ? 'text-[11px] sm:text-xs font-bold' : 'text-[10px]'
              }`}
            >
              {b.unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
