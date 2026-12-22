const API_BASE = 'https://ibnux.github.io/data-indonesia';
const cache = new Map();

export async function fetchWilayah(level, parentId = '') {
  const cleanParent = String(parentId || '').trim();
  if (level >= 2 && !/^\d+$/.test(cleanParent)) return [];

  const key = `${level}:${cleanParent}`;
  if (cache.has(key)) return cache.get(key);

  let url = '';
  if (level === 1) url = `${API_BASE}/provinsi.json`;
  else if (level === 2 && cleanParent) url = `${API_BASE}/kabupaten/${cleanParent}.json`;
  else if (level === 3 && cleanParent) url = `${API_BASE}/kecamatan/${cleanParent}.json`;
  else if (level === 4 && cleanParent) url = `${API_BASE}/kelurahan/${cleanParent}.json`;

  if (!url) return [];

  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = await res.json();
    const list = Array.isArray(json)
      ? json
          .map((item) => ({
            value: String(item.id),
            label: String(item.nama || '').trim().toUpperCase(),
          }))
          .sort((a, b) => a.label.localeCompare(b.label, 'id', { sensitivity: 'base' }))
      : [];
    cache.set(key, list);
    return list;
  } catch {
    return [];
  }
}
