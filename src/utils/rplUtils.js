/**
 * Helper terpusat untuk logika progres & penilaian RPL (5 komponen / 100%)
 * serta deteksi dinamis keberadaan Kelas peserta.
 */

export const DEFAULT_RPL_KOMPONEN = [
  { key: 'pedagogik', label: 'Pedagogik', judul: 'Pengembangan Kompetensi Pedagogik' },
  { key: 'perangkat', label: 'Perangkat Pembelajaran', judul: 'Penyusunan Perangkat Pembelajaran' },
  { key: 'profesional', label: 'Profesional', judul: 'Pengembangan Kompetensi Profesional' },
  { key: 'administrasi', label: 'Administrasi', judul: 'Pengelolaan Administrasi Pembelajaran' },
  { key: 'inovasi', label: 'Inovasi Pembelajaran', judul: 'Inovasi Pembelajaran' },
];

export const RPL_MAX_REVISI = 3;

export function hasRealKelas(kelas) {
  const s = String(kelas || '').trim();
  return Boolean(s && s !== '-' && s.toLowerCase() !== 'belum diplot');
}

export function hasAnyKelasInPeserta(pesertaList = []) {
  return (pesertaList || []).some((p) => hasRealKelas(p?.kelas));
}

export function getRplComponents(rubrik) {
  if (rubrik && Array.isArray(rubrik.komponen) && rubrik.komponen.length > 0) {
    return rubrik.komponen.map((comp, idx) => {
      const def = DEFAULT_RPL_KOMPONEN[idx] || {};
      return {
        key: comp.key || def.key || `komp_${idx + 1}`,
        label: comp.judul || def.label || `Komponen ${idx + 1}`,
        judul: comp.judul || def.judul || `Komponen ${idx + 1}`,
      };
    });
  }
  return DEFAULT_RPL_KOMPONEN;
}

export function isValidRplScoreValue(val) {
  if (val === '' || val === null || val === undefined) return false;
  const num = Number(val);
  return Number.isFinite(num);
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
    const rawVal = scores?.[c.key]?.nilai;
    if (isValidRplScoreValue(rawVal)) {
      assessedCount++;
      scoreSum += Number(rawVal);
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
