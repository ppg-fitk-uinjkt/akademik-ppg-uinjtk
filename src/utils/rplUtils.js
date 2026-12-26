/**
 * Helper terpusat untuk logika progres & penilaian RPL (5 komponen / 100%)
 * serta deteksi dinamis keberadaan Kelas peserta.
 */

export const DEFAULT_RPL_SUB_INDIKATOR = [
  'Keterbukaan (Aksesibilitas Dokumen)',
  'Kelengkapan Dokumen',
  'Kualitas dan Kesesuaian Dokumen',
];

export const DEFAULT_LPTK_SHARED_TABLE = {
  columns: [
    { id: 'col_90', nilai: 90 },
    { id: 'col_80', nilai: 80 },
    { id: 'col_70', nilai: 70 },
  ],
  rows: [
    {
      id: 'sub_1',
      label: 'Keterbukaan (Aksesibilitas Dokumen)',
      deskripsi: {
        col_90: 'Dokumen dapat dibuka dan seluruh isi dapat diakses dengan baik.',
        col_80: 'Dokumen dapat dibuka, tetapi sebagian isi kosong atau tidak dapat diakses.',
        col_70: 'Dokumen tidak dapat dibuka atau diakses.',
      },
    },
    {
      id: 'sub_2',
      label: 'Kelengkapan Dokumen',
      deskripsi: {
        col_90: 'Seluruh dokumen yang dipersyaratkan tersedia secara lengkap.',
        col_80: 'Sebagian besar dokumen tersedia, tetapi masih ada beberapa yang belum terpenuhi.',
        col_70: 'Sebagian besar dokumen yang dipersyaratkan belum tersedia.',
      },
    },
    {
      id: 'sub_3',
      label: 'Kualitas dan Kesesuaian Dokumen',
      deskripsi: {
        col_90: 'Dokumen berkualitas baik, sesuai ketentuan, tersusun sistematis, dan memiliki informasi yang jelas.',
        col_80: 'Dokumen cukup baik dan sesuai, tetapi masih terdapat beberapa kekurangan.',
        col_70: 'Dokumen kurang berkualitas, tidak sesuai ketentuan, dan memiliki banyak kekurangan.',
      },
    },
  ],
};

export function normalizeLptkSharedTable(rawTable) {
  const base = rawTable && typeof rawTable === 'object' ? rawTable : DEFAULT_LPTK_SHARED_TABLE;
  const cols = Array.isArray(base.columns) && base.columns.length > 0
    ? base.columns.map((c, idx) => ({
        id: String(c.id || `col_${idx + 1}`),
        nilai: c.nilai === '' || c.nilai === null || c.nilai === undefined ? '' : Number(c.nilai),
      }))
    : DEFAULT_LPTK_SHARED_TABLE.columns.map((c) => ({ ...c }));
  const rows = Array.isArray(base.rows) && base.rows.length > 0
    ? base.rows.map((r, idx) => {
        const desk = {};
        const srcDesk = r && typeof r.deskripsi === 'object' && r.deskripsi ? r.deskripsi : {};
        cols.forEach((c) => {
          desk[c.id] = srcDesk[c.id] === null || srcDesk[c.id] === undefined ? '' : String(srcDesk[c.id]);
        });
        return {
          id: String(r.id || `sub_${idx + 1}`),
          label: String(r.label || `Sub-Indikator ${idx + 1}`),
          deskripsi: desk,
        };
      })
    : DEFAULT_LPTK_SHARED_TABLE.rows.map((r) => ({ ...r, deskripsi: { ...r.deskripsi } }));
  return { columns: cols, rows };
}

export const DEFAULT_RPL_KOMPONEN = [
  { key: 'pedagogik', label: 'Pedagogik', judul: 'Pengembangan Kompetensi Pedagogik', subIndikator: [...DEFAULT_RPL_SUB_INDIKATOR] },
  { key: 'perangkat', label: 'Perangkat Pembelajaran', judul: 'Penyusunan Perangkat Pembelajaran', subIndikator: [...DEFAULT_RPL_SUB_INDIKATOR] },
  { key: 'profesional', label: 'Profesional', judul: 'Pengembangan Kompetensi Profesional', subIndikator: [...DEFAULT_RPL_SUB_INDIKATOR] },
  { key: 'administrasi', label: 'Administrasi', judul: 'Pengelolaan Administrasi Pembelajaran', subIndikator: [...DEFAULT_RPL_SUB_INDIKATOR] },
  { key: 'inovasi', label: 'Inovasi Pembelajaran', judul: 'Inovasi Pembelajaran', subIndikator: [...DEFAULT_RPL_SUB_INDIKATOR] },
];

export const RPL_MAX_REVISI = 3;

export function hasRealKelas(kelas) {
  const s = String(kelas || '').trim();
  return Boolean(s && s !== '-' && s.toLowerCase() !== 'belum diplot');
}

export function hasAnyKelasInPeserta(pesertaList = []) {
  return (pesertaList || []).some((p) => hasRealKelas(p?.kelas));
}

export function normalizeSubIndikator(list) {
  if (Array.isArray(list)) {
    const cleaned = list.map((s) => String(s || '').trim()).filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }
  return [...DEFAULT_RPL_SUB_INDIKATOR];
}

export function getRplComponents(rubrik) {
  const isSharedTable = rubrik?.lptkMode === 'tabel_bersama' && Array.isArray(rubrik?.sharedTable?.rows) && rubrik.sharedTable.rows.length > 0;
  const sharedSubs = isSharedTable
    ? rubrik.sharedTable.rows.map((r) => String(r.label || '').trim()).filter(Boolean)
    : null;
  if (rubrik && Array.isArray(rubrik.komponen) && rubrik.komponen.length > 0) {
    return rubrik.komponen.map((comp, idx) => {
      const def = DEFAULT_RPL_KOMPONEN[idx] || {};
      return {
        key: comp.key || def.key || `komp_${idx + 1}`,
        label: comp.judul || def.label || `Komponen ${idx + 1}`,
        judul: comp.judul || def.judul || `Komponen ${idx + 1}`,
        subIndikator: sharedSubs && sharedSubs.length > 0 ? [...sharedSubs] : normalizeSubIndikator(comp.subIndikator),
      };
    });
  }
  return DEFAULT_RPL_KOMPONEN.map((c) => ({ ...c, subIndikator: sharedSubs && sharedSubs.length > 0 ? [...sharedSubs] : [...c.subIndikator] }));
}

export function isValidRplScoreValue(val) {
  if (val === '' || val === null || val === undefined) return false;
  const num = Number(val);
  return Number.isFinite(num);
}

export function computeComponentScoreFromEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  if (entry.subScores && typeof entry.subScores === 'object') {
    const nums = Object.values(entry.subScores)
      .filter((v) => isValidRplScoreValue(v))
      .map((v) => Number(v));
    if (nums.length > 0) {
      return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
    }
  }
  if (isValidRplScoreValue(entry.nilai)) {
    return Number(entry.nilai);
  }
  return null;
}

/**
 * Menghitung progres penilaian dari 5 aspek RPL menuju 100%.
 * Nilai numerik rata-rata tetap dihitung untuk Admin/Penilai saja (bukan Peserta).
 */
export function getRplAssessmentProgress(rplObj, assessmentObj, rubrik) {
  const comps = getRplComponents(rubrik);
  const total = comps.length || 5;
  const scores = assessmentObj?.scores || {};

  let assessedCount = 0;
  let scoreSum = 0;
  const completedKeys = {};

  comps.forEach((c) => {
    const computed = computeComponentScoreFromEntry(scores?.[c.key]);
    if (computed !== null && Number.isFinite(computed)) {
      assessedCount++;
      scoreSum += computed;
      completedKeys[c.key] = true;
    } else {
      completedKeys[c.key] = false;
    }
  });

  // Fallback jika data legacy memiliki verifStatus "Sudah Dinilai" & rataRata tanpa rincian scores
  const verifText = String(rplObj?.verifStatus || '');
  const hasStoredAvg = Number(assessmentObj?.rataRata || 0) > 0;
  if (assessedCount === 0 && verifText.includes('Sudah Dinilai') && hasStoredAvg) {
    assessedCount = total;
    scoreSum = Number(assessmentObj.rataRata) * total;
    comps.forEach((c) => {
      completedKeys[c.key] = true;
    });
  }

  const pct = total > 0 ? Math.min(100, Math.round((assessedCount / total) * 100)) : 0;
  const rataRata = assessedCount > 0 ? Number((scoreSum / assessedCount).toFixed(2)) : 0;
  const filled = Boolean(rplObj?.filled);

  let statusCategory = 'not_submitted'; // not_submitted | pending | partial | complete
  let statusText = 'Belum Mengumpulkan';
  if (filled) {
    if (assessedCount === 0) {
      statusCategory = 'pending';
      statusText = `Belum Dinilai (0/${total} • 0%)`;
    } else if (assessedCount < total) {
      statusCategory = 'partial';
      statusText = `Proses Penilaian (${assessedCount}/${total} • ${pct}%)`;
    } else {
      statusCategory = 'complete';
      statusText = `Selesai Dinilai (${assessedCount}/${total} • 100%)`;
    }
  }

  return {
    total,
    assessedCount,
    pct,
    rataRata,
    completedKeys,
    filled,
    statusCategory,
    statusText,
  };
}
