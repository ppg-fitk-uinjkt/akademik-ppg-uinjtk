/**
 * ============================================================================
 *  MASTER DATA & ENGINE VALIDASI OTOMATIS LINIERITAS PROGRAM STUDI PPG
 *  Mengacu pada daftar referensi resmi PAI (Kode 127) & Bidang Studi Madrasah
 * ============================================================================
 */

export const DEFAULT_LINEARITY_MASTER = {
  version: 'Edaran Resmi PAI (127) & Bidang Studi Madrasah 2026',
  bidangStudi: [
    {
      kode: '127',
      nama: 'Pendidikan Agama Islam',
      aliases: ['pai', 'pendidikan agama islam (pai)', 'pendidikan agama islam'],
      prodiS1: [
        'Pendidikan Agama Islam',
        'Pendidikan Agama',
        'Pendidikan Ilmu Agama',
        'Tafsir Hadis (Syariah)',
        'Syariah Islamiyah',
        'Syariah wal Qonun',
        'Sejarah Kebudayaan Islam',
        'Sejarah Peradaban Islam',
        'Akhwalus Syakhsiyah',
        'Peradilan Agama',
        'Perbandingan Madzhab',
        'Jinayah Siyasah',
        'Pidana Islam',
        "Mu'amalah",
        'Ilmu Falak',
        'Perbandingan Mazhab dan Hukum',
        'Aqidah Filsafat',
        'Aqidah Filsafat Islam',
        'Akhlak Tasawuf',
        'Ilmu Tasawuf',
        'Tasawuf dan Psikoterapi',
        'Dirasah Islamiyah',
        'Perbandingan Agama',
        'Tafsir Hadis',
        "Ilmu Al-Qur'an dan Tafsir",
        'Ilmu Hadis',
        "Tafsir Ulumul Qur'an",
        'Hadis Ulumul Hadis',
        'Antropologi Agama',
        'Bimbingan Penyuluhan Islam',
        'Ekonomi Syariah',
        'Filsafat Politik Islam',
        'Hukum Pidana Islam (Jinayah)',
        'Ilmu Syariah',
        'Komunikasi dan Penyiaran Islam',
        "Ma'had Aly",
        'Manajemen Dakwah',
        'Pemikiran Politik Islam',
        'Pendidikan Guru MI',
        'Pendidikan Islam Anak Usia Dini (PIAUD)',
        'Pengembangan Masyarakat Islam',
        'Psikologi Islam',
        'Sosiologi Agama',
        'Studi Agama Agama',
        'Studi Islam Interdisipliner',
        'Teologi Islam',
        'Pendidikan Bahasa Arab',
        'Bahasa dan Sastra Arab',
        "Seluruh program studi pada Ma'had Aly",
      ],
      prodiKhusus: [
        { prodi: 'Kependidikan Islam', jenjang: ['S1', 'D4'], maxTmt: '2019-12-31', note: 'TMT pendidik maksimal 31 Desember 2019' },
        { prodi: 'Manajemen Pendidikan Islam', jenjang: ['S1', 'D4'], maxTmt: '2019-12-31', note: 'TMT pendidik maksimal 31 Desember 2019' },
      ],
      prodiS2: ['Pendidikan Agama Islam', 'Pendidikan Islam'],
    },
    {
      kode: 'FIKIH',
      nama: 'Fikih',
      aliases: ['fikih', 'fiqih'],
      prodiS1: [
        'Pendidikan Agama Islam',
        'Akhwalus Syakhsiyah',
        'Peradilan Agama',
        'Perbandingan Madzhab',
        'Jinayah Siyasah',
        'Pidana Islam',
        "Mu'amalah",
        'Ilmu Falak',
        'Dirasah Islamiyah',
        'Perbandingan Madzhab dan Hukum',
        'Tafsir Hadis (Syariah)',
        'Syariah Islamiyah',
        'Syariah wal Qonun',
        'Ilmu Hukum (pada PTKI)',
        'Komunikasi dan Penyiaran Islam',
        'Manajemen Dakwah',
        'Pengembangan Masyarakat Islam',
        'Ekonomi Syariah',
        'Hukum Ekonomi Syariah',
        'Perbankan Syariah',
        'Akuntansi Syariah',
        'Manajemen Pendidikan Islam',
        'Kependidikan Islam',
        "Seluruh program studi pada Ma'had Aly",
      ],
      prodiKhusus: [
        { prodi: 'Ilmu Hukum (pada PTKI)', jenjang: ['S1', 'D4'], requirePtki: true, note: 'Berlaku khusus pada Perguruan Tinggi Keagamaan Islam (PTKI)' },
      ],
      prodiS2: [],
    },
    {
      kode: 'QH',
      nama: "Al-Qur'an Hadis",
      aliases: ['al-quran hadis', "al-qur'an hadis", 'quran hadis', 'al quran hadis'],
      prodiS1: [
        'Pendidikan Agama Islam',
        'Tafsir Hadis',
        "Ilmu Al-Qur'an dan Tafsir",
        'Ilmu Hadis',
        'Dirasah Islamiyah',
        "Tafsir Ulumul Qur'an",
        'Hadis Ulumul Hadis',
        'Komunikasi dan Penyiaran Islam',
        'Manajemen Dakwah',
        'Pengembangan Masyarakat Islam',
        'Manajemen Pendidikan Islam',
        'Kependidikan Islam',
        "Seluruh program studi pada Ma'had Aly",
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
    {
      kode: 'AA',
      nama: 'Akidah Akhlak',
      aliases: ['akidah akhlak', 'aqidah akhlak'],
      prodiS1: [
        'Pendidikan Agama Islam',
        'Aqidah Filsafat',
        'Aqidah Filsafat Islam',
        'Akhlak Tasawuf',
        'Ilmu Tasawuf',
        'Tasawuf dan Psikoterapi',
        'Dirasah Islamiyah',
        'Perbandingan Agama',
        'Komunikasi dan Penyiaran Islam',
        'Manajemen Dakwah',
        'Pengembangan Masyarakat Islam',
        'Manajemen Pendidikan Islam',
        'Kependidikan Islam',
        "Seluruh program studi pada Ma'had Aly",
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
    {
      kode: 'SKI',
      nama: 'Sejarah Kebudayaan Islam',
      aliases: ['sejarah kebudayaan islam', 'sejarah kebudayaan islam (ski)', 'ski'],
      prodiS1: [
        'Pendidikan Agama Islam',
        'Sejarah Kebudayaan Islam',
        'Sejarah Peradaban Islam',
        'Dirasah Islamiyah',
        'Ilmu Sejarah',
        'Pendidikan Sejarah',
        'Komunikasi dan Penyiaran Islam',
        'Manajemen Dakwah',
        'Pengembangan Masyarakat Islam',
        'Manajemen Pendidikan Islam',
        'Kependidikan Islam',
        "Seluruh program studi pada Ma'had Aly",
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
    {
      kode: 'ARAB',
      nama: 'Bahasa Arab',
      aliases: ['bahasa arab'],
      prodiS1: [
        'Pendidikan Bahasa Arab',
        'Bahasa dan Sastra Arab',
        'Sastra Arab',
        'Tarjamah (Bahasa Arab)',
        "Seluruh program studi pada Ma'had Aly",
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
    {
      kode: 'GKRA',
      nama: 'Guru Kelas RA',
      aliases: ['guru kelas ra', 'gkra', 'ra'],
      prodiS1: [
        'Pendidikan Guru Raudhatul Athfal',
        'Pendidikan Islam Anak Usia Dini (PIAUD)',
        'Pendidikan Guru Pendidikan Anak Usia Dini',
        'Pendidikan Anak Usia Dini',
        'Pendidikan Guru PAUD',
        'Pendidikan Guru TK',
        'Bimbingan Konseling',
        'Bimbingan Konseling Islam',
        'Bimbingan dan Konseling',
        'Bimbingan dan Konseling Islam',
        'Bimbingan Konseling dan Pendidikan Islam',
        'Bimbingan dan Penyuluhan Islam',
        'Psikologi',
        'Psikologi Islam',
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
    {
      kode: 'GKMI',
      nama: 'Guru Kelas MI',
      aliases: ['guru kelas mi', 'gkmi', 'guru mi'],
      prodiS1: [
        'Pendidikan Bahasa dan Sastra Indonesia',
        'Pendidikan Bahasa Indonesia',
        'Pendidikan Bahasa Indonesia dan Daerah',
        'Pendidikan Bahasa, Sastra Indonesia dan Daerah',
        'Pendidikan Guru Madrasah Ibtidaiyah',
        'Pendidikan Guru Sekolah Dasar',
        'Pendidikan Ilmu Pengetahuan Alam',
        'Pendidikan Ilmu Pengetahuan Sosial',
        'Pendidikan Kewarganegaraan',
        'Pendidikan Pancasila dan Kewarganegaraan',
        'Pendidikan Matematika',
        'Pendidikan Sains',
        'Tadris Bahasa Indonesia',
        'Tadris Ilmu Pengetahuan Alam',
        'Tadris Ilmu Pengetahuan Sosial',
        'Tadris Matematika',
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
  ],
};

export function normalizeProdiText(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/madzhab/g, 'mazhab')
    .replace(/qur['’`]?an/g, 'quran')
    .replace(/\(piaud\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const PRODI_EQUIVALENTS = {
  'pendidikan islam anak usia dini': 'pendidikan islam anak usia dini piaud',
  'pendidikan guru mi': 'pendidikan guru madrasah ibtidaiyah',
  'ilmu hukum': 'ilmu hukum pada ptki',
};

function canonicalProdi(val) {
  const n = normalizeProdiText(val).replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
  return PRODI_EQUIVALENTS[n] || n;
}

function sameProdi(a, b) {
  const ca = canonicalProdi(a);
  const cb = canonicalProdi(b);
  if (!ca || !cb) return false;
  if (ca === cb) return true;
  const na = normalizeProdiText(a);
  const nb = normalizeProdiText(b);
  return na === nb;
}

const MASTER_INDEX_CACHE = new WeakMap();

function registerKeyNames(map, rawName, item) {
  const n = normalizeProdiText(rawName);
  const c = canonicalProdi(rawName);
  if (n) {
    if (!map.has(n)) map.set(n, []);
    const arr = map.get(n);
    if (!arr.includes(item)) arr.push(item);
  }
  if (c && c !== n) {
    if (!map.has(c)) map.set(c, []);
    const arr = map.get(c);
    if (!arr.includes(item)) arr.push(item);
  }
}

function getCompiledMasterIndex(master = DEFAULT_LINEARITY_MASTER) {
  const target = master && typeof master === 'object' ? master : DEFAULT_LINEARITY_MASTER;
  const cached = MASTER_INDEX_CACHE.get(target);
  if (cached) return cached;

  const dedupMap = new Map();
  const knownKeys = new Set();
  const bidangLookup = new Map();
  const prodiToBidangNames = new Map();
  const perBidang = new Map();

  (target?.bidangStudi || []).forEach((b) => {
    const bNames = [b.nama, b.kode, ...(b.aliases || [])];
    bNames.forEach((bn) => {
      const k = normalizeProdiText(bn);
      if (k && !bidangLookup.has(k)) bidangLookup.set(k, b);
    });

    const s1Keys = new Set();
    const s2Keys = new Set();
    const khususMap = new Map();
    let allowMahadAly = false;

    const addS1Key = (name) => {
      const clean = String(name || '').trim();
      if (!clean) return;
      const n = normalizeProdiText(clean);
      const c = canonicalProdi(clean);
      if (!dedupMap.has(n)) dedupMap.set(n, clean);
      if (n) {
        knownKeys.add(n);
        s1Keys.add(n);
      }
      if (c) {
        knownKeys.add(c);
        s1Keys.add(c);
      }
      if (clean.toLowerCase().includes("ma'had aly")) allowMahadAly = true;
      registerKeyNames(prodiToBidangNames, clean, b.nama);
    };

    (b.prodiS1 || []).forEach(addS1Key);

    (b.prodiS2 || []).forEach((name) => {
      const clean = String(name || '').trim();
      if (!clean) return;
      const n = normalizeProdiText(clean);
      const c = canonicalProdi(clean);
      if (!dedupMap.has(n)) dedupMap.set(n, clean);
      if (n) {
        knownKeys.add(n);
        s2Keys.add(n);
      }
      if (c) {
        knownKeys.add(c);
        s2Keys.add(c);
      }
    });

    (b.prodiKhusus || []).forEach((rule) => {
      const clean = String(rule?.prodi || '').trim();
      if (!clean) return;
      const n = normalizeProdiText(clean);
      const c = canonicalProdi(clean);
      if (!dedupMap.has(n)) dedupMap.set(n, clean);
      if (n) {
        knownKeys.add(n);
        khususMap.set(n, rule);
      }
      if (c) {
        knownKeys.add(c);
        khususMap.set(c, rule);
      }
      registerKeyNames(prodiToBidangNames, clean, b.nama);
    });

    perBidang.set(b, { s1Keys, s2Keys, khususMap, allowMahadAly });
  });

  const mahadAlyBidangs = (target?.bidangStudi || [])
    .filter((b) => perBidang.get(b)?.allowMahadAly)
    .map((b) => b.nama);

  const compiled = {
    dedupList: [...dedupMap.values()].sort((a, b) => a.localeCompare(b, 'id')),
    knownKeys,
    bidangLookup,
    perBidang,
    prodiToBidangNames,
    mahadAlyBidangs,
  };
  MASTER_INDEX_CACHE.set(target, compiled);
  return compiled;
}

export function getDeduplicatedProdiList(master = DEFAULT_LINEARITY_MASTER) {
  return getCompiledMasterIndex(master).dedupList;
}

export function findBidangStudiEntry(bidangName, master = DEFAULT_LINEARITY_MASTER) {
  const q = normalizeProdiText(bidangName);
  if (!q) return null;
  return getCompiledMasterIndex(master).bidangLookup.get(q) || null;
}

/**
 * Evaluasi otomatis linieritas Program Studi + Jenjang + PT + TMT terhadap Bidang Studi PPG Terdaftar.
 * Menggunakan indeks terkompilasi O(1) (WeakMap) agar ribuan peserta dievaluasi dalam hitungan milidetik.
 */
export function evaluateLinearity(
  {
    bidangStudi = '',
    jenjang = 'S1',
    prodiS1 = '',
    prodiS2 = '',
    tmtPendidik = '',
    jenisPt = 'Umum', // 'Umum' | 'PTKI' | "Ma'had Aly"
    ptName = '',
  },
  master = DEFAULT_LINEARITY_MASTER
) {
  const j = String(jenjang || 'S1').toUpperCase().trim();
  const p1 = String(prodiS1 || '').trim();
  const p2 = String(prodiS2 || '').trim();
  const tmt = String(tmtPendidik || '').trim();
  const isPtki = jenisPt === 'PTKI' || /\b(uin|iain|stain|ptki|stai|iai|institusi agama islam|sekolah tinggi agama islam)\b/i.test(ptName);
  const isMahadAly = jenisPt === "Ma'had Aly" || /ma['’`]?had aly/i.test(`${ptName} ${p1}`);

  if (!p1) {
    return {
      status: 'PERLU VERIFIKASI',
      tone: 'warning',
      reason: 'Program Studi S1/D4 belum diisi.',
      recommendations: [],
      isCustomProdi: false,
    };
  }

  // 1. Cek Jenjang minimal
  if (j === 'D3' || j === 'DIII') {
    return {
      status: 'TIDAK LINIER',
      tone: 'danger',
      reason: 'Jenjang pendidikan D-III (D3) tidak memenuhi persyaratan minimal PPG (minimal S1/D-IV).',
      recommendations: [],
      isCustomProdi: false,
    };
  }

  const idx = getCompiledMasterIndex(master);
  const p1Norm = normalizeProdiText(p1);
  const p1Canon = canonicalProdi(p1);
  const isKnownS1 = isMahadAly || idx.knownKeys.has(p1Canon) || idx.knownKeys.has(p1Norm);

  // Cari seluruh bidang studi yang cocok untuk prodi S1 ini dalam O(1)
  const matchingBidangNames = isMahadAly
    ? [...new Set([...(idx.prodiToBidangNames.get(p1Canon) || idx.prodiToBidangNames.get(p1Norm) || []), ...idx.mahadAlyBidangs])]
    : (idx.prodiToBidangNames.get(p1Canon) || idx.prodiToBidangNames.get(p1Norm) || []);

  const targetBidang = idx.bidangLookup.get(normalizeProdiText(bidangStudi)) || null;
  if (!targetBidang) {
    return {
      status: 'PERLU VERIFIKASI',
      tone: 'warning',
      reason: `Bidang studi terdaftar ("${bidangStudi || '-'}") belum dipetakan pada master edaran.`,
      recommendations: matchingBidangNames,
      isCustomProdi: !isKnownS1,
    };
  }

  const bIdx = idx.perBidang.get(targetBidang);

  // 2. Cek S2 khusus PAI (127): S2 Pendidikan Agama Islam & S2 Pendidikan Islam
  const s2TargetProdi = j === 'S2' ? (p2 || p1) : p2;
  if (targetBidang.kode === '127' && s2TargetProdi) {
    const s2N = normalizeProdiText(s2TargetProdi);
    const s2C = canonicalProdi(s2TargetProdi);
    if (bIdx.s2Keys.has(s2C) || bIdx.s2Keys.has(s2N)) {
      return {
        status: 'LINIER',
        tone: 'success',
        reason: `Sesuai referensi PPG PAI (127): Program Studi S2 "${s2TargetProdi}" diakomodasi linier.`,
        recommendations: [],
        isCustomProdi: false,
      };
    }
  }

  // Jika user memilih jenjang S2 atau S3 sebagai jenjang utama tapi bukan S2 referensi PAI
  if (j === 'S2' || j === 'S3') {
    return {
      status: 'PERLU VERIFIKASI',
      tone: 'warning',
      reason: `Jenjang terpilih adalah ${j}. Verifikasi linieritas PPG mengacu pada ijazah S1/D-IV (kecuali S2 PAI/Pendidikan Islam pada Kode 127). Mohon pemeriksaan manual Tim Verifikasi.`,
      recommendations: matchingBidangNames,
      isCustomProdi: !isKnownS1,
    };
  }

  // 3. Jika Prodi S1 berada di luar daftar referensi master ("Program studi lainnya")
  if (!isKnownS1) {
    return {
      status: 'PERLU VERIFIKASI',
      tone: 'warning',
      reason: `Program studi "${p1}" merupakan program studi lainnya di luar daftar referensi otomatis edaran (tidak terverifikasi otomatis; menunggu keputusan Tim Verifikasi).`,
      recommendations: [],
      isCustomProdi: true,
    };
  }

  // 4. Cek syarat khusus untuk targetBidang (TMT atau PTKI)
  const specialRule = bIdx.khususMap.get(p1Canon) || bIdx.khususMap.get(p1Norm);
  if (specialRule) {
    if (specialRule.maxTmt) {
      if (!tmt) {
        return {
          status: 'PERLU VERIFIKASI',
          tone: 'warning',
          reason: `Persyaratan khusus ${targetBidang.nama} (${targetBidang.kode}): Prodi "${p1}" membutuhkan pengisian TMT Pendidik (maksimal 31 Desember 2019).`,
          recommendations: [],
          isCustomProdi: false,
        };
      }
      if (tmt > specialRule.maxTmt) {
        const altRecs = matchingBidangNames.filter((name) => name !== targetBidang.nama);
        return {
          status: 'TIDAK LINIER',
          tone: 'danger',
          reason: `Prodi "${p1}" untuk ${targetBidang.nama} (${targetBidang.kode}) mensyaratkan TMT Pendidik maksimal 31 Desember 2019 (TMT Anda: ${tmt}).`,
          recommendations: altRecs,
          isCustomProdi: false,
        };
      }
      return {
        status: 'LINIER',
        tone: 'success',
        reason: `Memenuhi persyaratan khusus ${targetBidang.nama} (${targetBidang.kode}): TMT Pendidik (${tmt}) ≤ 31 Desember 2019.`,
        recommendations: [],
        isCustomProdi: false,
      };
    }

    if (specialRule.requirePtki) {
      if (isPtki) {
        return {
          status: 'LINIER',
          tone: 'success',
          reason: `Memenuhi persyaratan khusus ${targetBidang.nama}: Program Studi Ilmu Hukum pada Perguruan Tinggi Keagamaan Islam (PTKI).`,
          recommendations: [],
          isCustomProdi: false,
        };
      }
      return {
        status: 'PERLU VERIFIKASI',
        tone: 'warning',
        reason: `Program Studi "${p1}" untuk Bidang Studi ${targetBidang.nama} berlaku khusus pada PTKI. Pastikan jenis perguruan tinggi sesuai ijazah S1.`,
        recommendations: [],
        isCustomProdi: false,
      };
    }
  }

  // 5. Cek Ma'had Aly
  if (isMahadAly && bIdx.allowMahadAly) {
    return {
      status: 'LINIER',
      tone: 'success',
      reason: `Program studi pada Ma'had Aly linier dengan Bidang Studi ${targetBidang.nama}.`,
      recommendations: [],
      isCustomProdi: false,
    };
  }

  // 6. Cek kecocokan standar S1/D4 pada targetBidang
  if (bIdx.s1Keys.has(p1Canon) || bIdx.s1Keys.has(p1Norm)) {
    return {
      status: 'LINIER',
      tone: 'success',
      reason: `Program Studi "${p1}" (${j}) terverifikasi LINIER dengan Bidang Studi ${targetBidang.nama}.`,
      recommendations: [],
      isCustomProdi: false,
    };
  }

  // 7. Tidak linier terhadap targetBidang -> berikan rekomendasi bidang studi yang sesuai
  return {
    status: 'TIDAK LINIER',
    tone: 'danger',
    reason: `Program Studi "${p1}" tidak terdaftar sebagai prodi linier untuk Bidang Studi "${targetBidang.nama}".`,
    recommendations: matchingBidangNames,
    isCustomProdi: false,
  };
}
