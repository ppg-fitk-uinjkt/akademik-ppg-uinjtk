/**
 * Utilitas sinkronisasi tanggal & waktu ke WIB (Asia/Jakarta, GMT+7).
 */

export function parseWibDate(value) {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const s = String(value).trim();
  if (!s) return null;
  // Format "yyyy-MM-dd HH:mm:ss WIB" atau "yyyy-MM-dd HH:mm:ss" -> paksa offset +07:00
  const m = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:\s*WIB)?$/i);
  if (m) {
    const d = new Date(`${m[1]}T${m[2]}+07:00`);
    return isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

export function formatWibDateTime(value, { withSeconds = true, withSuffix = true } = {}) {
  const d = parseWibDate(value);
  if (!d) return value ? String(value) : '-';
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
    hour12: false,
  }).format(d);
  return withSuffix ? `${formatted} WIB` : formatted;
}

export function formatWibDate(value) {
  const d = parseWibDate(value);
  if (!d) return value ? String(value) : '-';
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function nowWibLabel() {
  return formatWibDateTime(new Date());
}
