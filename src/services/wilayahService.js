const API_BASE = 'https://ibnux.github.io/data-indonesia';
const cache = new Map();

export async function fetchWilayah(level, parentId = '') {
  const key = `${level}:${parentId}`;
  if (cache.has(key)) return cache.get(key);

  let url = '';
  if (level === 1) url = `${API_BASE}/provinsi.json`;
  else if (level === 2 && parentId) url = `${API_BASE}/kabupaten/${parentId}.json`;
  else if (level === 3 && parentId) url = `${API_BASE}/kecamatan/${parentId}.json`;
  else if (level === 4 && parentId) url = `${API_BASE}/kelurahan/${parentId}.json`;

  if (!url) return [];

  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = await res.json();
    const list = Array.isArray(json)
      ? json.map((item) => ({ value: String(item.id), label: String(item.nama) }))
      : [];
    cache.set(key, list);
    return list;
  } catch {
    return [];
  }
}
