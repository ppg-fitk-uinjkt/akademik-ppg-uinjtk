/**
 * ============================================================================
 *  SERVICES HASIL VERIFIKASI LAPOR DIRI
 *  Migrasi dari Hasil Verifikasi Lapor Diri/Code.gs (Result.html & Index.html)
 * ============================================================================
 */

const JUKNIS_VERIF_URL = 'https://drive.google.com/file/d/1gZKpj8VJGP8r1JcDZgPUzAxkWLbnYhiZ/view?usp=sharing';

const DEFAULT_LINEARITY_MASTER_GAS_ = {
  bidangStudi: [
    {
      kode: '127',
      nama: 'Pendidikan Agama Islam',
      aliases: ['pai', 'pendidikan agama islam (pai)', 'pendidikan agama islam'],
      prodiS1: [
        'Pendidikan Agama Islam', 'Pendidikan Agama', 'Pendidikan Ilmu Agama', 'Tafsir Hadis (Syariah)',
        'Syariah Islamiyah', 'Syariah wal Qonun', 'Sejarah Kebudayaan Islam', 'Sejarah Peradaban Islam',
        'Akhwalus Syakhsiyah', 'Peradilan Agama', 'Perbandingan Madzhab', 'Jinayah Siyasah', 'Pidana Islam',
        "Mu'amalah", 'Ilmu Falak', 'Perbandingan Mazhab dan Hukum', 'Aqidah Filsafat', 'Aqidah Filsafat Islam',
        'Akhlak Tasawuf', 'Ilmu Tasawuf', 'Tasawuf dan Psikoterapi', 'Dirasah Islamiyah', 'Perbandingan Agama',
        'Tafsir Hadis', "Ilmu Al-Qur'an dan Tafsir", 'Ilmu Hadis', "Tafsir Ulumul Qur'an", 'Hadis Ulumul Hadis',
        'Antropologi Agama', 'Bimbingan Penyuluhan Islam', 'Ekonomi Syariah', 'Filsafat Politik Islam',
        'Hukum Pidana Islam (Jinayah)', 'Ilmu Syariah', 'Komunikasi dan Penyiaran Islam', "Ma'had Aly",
        'Manajemen Dakwah', 'Pemikiran Politik Islam', 'Pendidikan Guru MI', 'Pendidikan Islam Anak Usia Dini (PIAUD)',
        'Pengembangan Masyarakat Islam', 'Psikologi Islam', 'Sosiologi Agama', 'Studi Agama Agama',
        'Studi Islam Interdisipliner', 'Teologi Islam', 'Pendidikan Bahasa Arab', 'Bahasa dan Sastra Arab',
        "Seluruh program studi pada Ma'had Aly"
      ],
      prodiKhusus: [
        { prodi: 'Kependidikan Islam', maxTmt: '2019-12-31' },
        { prodi: 'Manajemen Pendidikan Islam', maxTmt: '2019-12-31' }
      ],
      prodiS2: ['Pendidikan Agama Islam', 'Pendidikan Islam'],
    },
    {
      kode: 'FIKIH',
      nama: 'Fikih',
      aliases: ['fikih', 'fiqih'],
      prodiS1: [
        'Pendidikan Agama Islam', 'Akhwalus Syakhsiyah', 'Peradilan Agama', 'Perbandingan Madzhab', 'Jinayah Siyasah',
        'Pidana Islam', "Mu'amalah", 'Ilmu Falak', 'Dirasah Islamiyah', 'Perbandingan Madzhab dan Hukum',
        'Tafsir Hadis (Syariah)', 'Syariah Islamiyah', 'Syariah wal Qonun', 'Ilmu Hukum (pada PTKI)',
        'Komunikasi dan Penyiaran Islam', 'Manajemen Dakwah', 'Pengembangan Masyarakat Islam', 'Ekonomi Syariah',
        'Hukum Ekonomi Syariah', 'Perbankan Syariah', 'Akuntansi Syariah', 'Manajemen Pendidikan Islam',
        'Kependidikan Islam', "Seluruh program studi pada Ma'had Aly"
      ],
      prodiKhusus: [{ prodi: 'Ilmu Hukum (pada PTKI)', requirePtki: true }],
      prodiS2: [],
    },
    {
      kode: 'QH',
      nama: "Al-Qur'an Hadis",
      aliases: ['al-quran hadis', "al-qur'an hadis", 'quran hadis', 'al quran hadis'],
      prodiS1: [
        'Pendidikan Agama Islam', 'Tafsir Hadis', "Ilmu Al-Qur'an dan Tafsir", 'Ilmu Hadis', 'Dirasah Islamiyah',
        "Tafsir Ulumul Qur'an", 'Hadis Ulumul Hadis', 'Komunikasi dan Penyiaran Islam', 'Manajemen Dakwah',
        'Pengembangan Masyarakat Islam', 'Manajemen Pendidikan Islam', 'Kependidikan Islam', "Seluruh program studi pada Ma'had Aly"
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
    {
      kode: 'AA',
      nama: 'Akidah Akhlak',
      aliases: ['akidah akhlak', 'aqidah akhlak'],
      prodiS1: [
        'Pendidikan Agama Islam', 'Aqidah Filsafat', 'Aqidah Filsafat Islam', 'Akhlak Tasawuf', 'Ilmu Tasawuf',
        'Tasawuf dan Psikoterapi', 'Dirasah Islamiyah', 'Perbandingan Agama', 'Komunikasi dan Penyiaran Islam',
        'Manajemen Dakwah', 'Pengembangan Masyarakat Islam', 'Manajemen Pendidikan Islam', 'Kependidikan Islam',
        "Seluruh program studi pada Ma'had Aly"
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
    {
      kode: 'SKI',
      nama: 'Sejarah Kebudayaan Islam',
      aliases: ['sejarah kebudayaan islam', 'sejarah kebudayaan islam (ski)', 'ski'],
      prodiS1: [
        'Pendidikan Agama Islam', 'Sejarah Kebudayaan Islam', 'Sejarah Peradaban Islam', 'Dirasah Islamiyah',
        'Ilmu Sejarah', 'Pendidikan Sejarah', 'Komunikasi dan Penyiaran Islam', 'Manajemen Dakwah',
        'Pengembangan Masyarakat Islam', 'Manajemen Pendidikan Islam', 'Kependidikan Islam', "Seluruh program studi pada Ma'had Aly"
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
    {
      kode: 'ARAB',
      nama: 'Bahasa Arab',
      aliases: ['bahasa arab'],
      prodiS1: [
        'Pendidikan Bahasa Arab', 'Bahasa dan Sastra Arab', 'Sastra Arab', 'Tarjamah (Bahasa Arab)',
        "Seluruh program studi pada Ma'had Aly"
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
    {
      kode: 'GKRA',
      nama: 'Guru Kelas RA',
      aliases: ['guru kelas ra', 'gkra', 'ra'],
      prodiS1: [
        'Pendidikan Guru Raudhatul Athfal', 'Pendidikan Islam Anak Usia Dini (PIAUD)', 'Pendidikan Guru Pendidikan Anak Usia Dini',
        'Pendidikan Anak Usia Dini', 'Pendidikan Guru PAUD', 'Pendidikan Guru TK', 'Bimbingan Konseling',
        'Bimbingan Konseling Islam', 'Bimbingan dan Konseling', 'Bimbingan dan Konseling Islam',
        'Bimbingan Konseling dan Pendidikan Islam', 'Bimbingan dan Penyuluhan Islam', 'Psikologi', 'Psikologi Islam'
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
    {
      kode: 'GKMI',
      nama: 'Guru Kelas MI',
      aliases: ['guru kelas mi', 'gkmi', 'guru mi'],
      prodiS1: [
        'Pendidikan Bahasa dan Sastra Indonesia', 'Pendidikan Bahasa Indonesia', 'Pendidikan Bahasa Indonesia dan Daerah',
        'Pendidikan Bahasa, Sastra Indonesia dan Daerah', 'Pendidikan Guru Madrasah Ibtidaiyah', 'Pendidikan Guru Sekolah Dasar',
        'Pendidikan Ilmu Pengetahuan Alam', 'Pendidikan Ilmu Pengetahuan Sosial', 'Pendidikan Kewarganegaraan',
        'Pendidikan Pancasila dan Kewarganegaraan', 'Pendidikan Matematika', 'Pendidikan Sains',
        'Tadris Bahasa Indonesia', 'Tadris Ilmu Pengetahuan Alam', 'Tadris Ilmu Pengetahuan Sosial', 'Tadris Matematika'
      ],
      prodiKhusus: [],
      prodiS2: [],
    },
  ],
};

function normProdiGas_(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/madzhab/g, 'mazhab')
    .replace(/qur['’`]?an/g, 'quran')
    .replace(/\(piaud\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonicalProdiGas_(val) {
  const n = normProdiGas_(val).replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
  const equiv = {
    'pendidikan islam anak usia dini': 'pendidikan islam anak usia dini piaud',
    'pendidikan guru mi': 'pendidikan guru madrasah ibtidaiyah',
    'ilmu hukum': 'ilmu hukum pada ptki',
  };
  return equiv[n] || n;
}

function sameProdiGas_(a, b) {
  const ca = canonicalProdiGas_(a);
  const cb = canonicalProdiGas_(b);
  if (!ca || !cb) return false;
  if (ca === cb) return true;
  return normProdiGas_(a) === normProdiGas_(b);
}

function getLinearityMasterDataGas_() {
  const settings = getSystemSettingsMap_();
  const raw = settings['Linieritas_Master_JSON'];
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.bidangStudi) && parsed.bidangStudi.length) {
        return parsed;
      }
    } catch {}
  }
  return DEFAULT_LINEARITY_MASTER_GAS_;
}

function evaluateLinearityGas_(input, customMaster) {
  const master = customMaster || getLinearityMasterDataGas_();
  const bidangs = master && Array.isArray(master.bidangStudi) ? master.bidangStudi : DEFAULT_LINEARITY_MASTER_GAS_.bidangStudi;
  const j = String((input && input.jenjang) || 'S1').toUpperCase().trim();
  const p1 = String((input && input.prodiS1) || '').trim();
  const p2 = String((input && input.prodiS2) || '').trim();
  const tmt = String((input && input.tmtPendidik) || '').trim();
  const ptName = String((input && input.ptName) || '').trim();
  const jenisPt = String((input && input.jenisPt) || 'Umum');
  const isPtki = jenisPt === 'PTKI' || /\b(uin|iain|stain|ptki|stai|iai|institut agama islam|sekolah tinggi agama islam)\b/i.test(ptName);
  const isMahadAly = jenisPt === "Ma'had Aly" || /ma['’`]?had aly/i.test(ptName + ' ' + p1);

  if (!p1) {
    return { status: 'PERLU VERIFIKASI', reason: 'Program Studi S1/D4 belum diisi.' };
  }
  if (j === 'D3' || j === 'DIII') {
    return { status: 'TIDAK LINIER', reason: 'Jenjang pendidikan D-III (D3) tidak memenuhi persyaratan minimal PPG (minimal S1/D-IV).' };
  }

  let isKnownS1 = isMahadAly;
  if (!isKnownS1) {
    for (let i = 0; i < bidangs.length; i++) {
      const b = bidangs[i];
      const pool = [].concat(b.prodiS1 || []).concat(b.prodiS2 || []).concat((b.prodiKhusus || []).map(function(k) { return k.prodi; }));
      if (pool.some(function(x) { return sameProdiGas_(x, p1); })) {
        isKnownS1 = true;
        break;
      }
    }
  }

  const qBidang = normProdiGas_(input && input.bidangStudi);
  const targetBidang = bidangs.find(function(b) {
    return normProdiGas_(b.nama) === qBidang ||
      normProdiGas_(b.kode) === qBidang ||
      (b.aliases || []).some(function(al) { return normProdiGas_(al) === qBidang; });
  }) || null;

  if (!targetBidang) {
    return { status: 'PERLU VERIFIKASI', reason: 'Bidang studi terdaftar ("' + ((input && input.bidangStudi) || '-') + '") belum dipetakan pada master edaran.' };
  }

  const s2Target = j === 'S2' ? (p2 || p1) : p2;
  if (targetBidang.kode === '127' && s2Target && (targetBidang.prodiS2 || []).some(function(x) { return sameProdiGas_(x, s2Target); })) {
    return { status: 'LINIER', reason: 'Sesuai referensi PPG PAI (127): Program Studi S2 "' + s2Target + '" diakomodasi linier.' };
  }
  if (j === 'S2' || j === 'S3') {
    return { status: 'PERLU VERIFIKASI', reason: 'Jenjang terpilih adalah ' + j + '. Verifikasi mengacu pada ijazah S1/D-IV.' };
  }
  if (!isKnownS1) {
    return { status: 'PERLU VERIFIKASI', reason: 'Program studi "' + p1 + '" di luar daftar referensi otomatis; menunggu keputusan Tim Verifikasi.' };
  }

  const specialRule = (targetBidang.prodiKhusus || []).find(function(k) { return sameProdiGas_(k.prodi, p1); });
  if (specialRule) {
    if (specialRule.maxTmt) {
      if (!tmt) {
        return { status: 'PERLU VERIFIKASI', reason: 'Prodi "' + p1 + '" membutuhkan pengisian TMT Pendidik (maksimal 31 Desember 2019).' };
      }
      if (tmt > specialRule.maxTmt) {
        return { status: 'TIDAK LINIER', reason: 'Prodi "' + p1 + '" untuk ' + targetBidang.nama + ' (' + targetBidang.kode + ') mensyaratkan TMT Pendidik maksimal 31 Desember 2019 (TMT Anda: ' + tmt + ').' };
      }
      return { status: 'LINIER', reason: 'Memenuhi persyaratan TMT Pendidik <= 31 Desember 2019.' };
    }
    if (specialRule.requirePtki) {
      if (isPtki) {
        return { status: 'LINIER', reason: 'Memenuhi persyaratan khusus PTKI untuk ' + targetBidang.nama + '.' };
      }
      return { status: 'PERLU VERIFIKASI', reason: 'Prodi "' + p1 + '" berlaku khusus pada PTKI; memerlukan verifikasi ijazah.' };
    }
  }

  if (isMahadAly && (targetBidang.prodiS1 || []).some(function(x) { return String(x).toLowerCase().indexOf("ma'had aly") !== -1; })) {
    return { status: 'LINIER', reason: "Program studi pada Ma'had Aly linier dengan Bidang Studi " + targetBidang.nama + '.' };
  }
  if ((targetBidang.prodiS1 || []).some(function(x) { return sameProdiGas_(x, p1); })) {
    return { status: 'LINIER', reason: 'Program Studi "' + p1 + '" (' + j + ') terverifikasi LINIER dengan Bidang Studi ' + targetBidang.nama + '.' };
  }
  return { status: 'TIDAK LINIER', reason: 'Program Studi "' + p1 + '" tidak terdaftar sebagai prodi linier untuk Bidang Studi "' + targetBidang.nama + '".' };
}

function isAutoLinearityReasonText_(catatan, updatedBy) {
  const c = String(catatan || '').trim();
  const by = String(updatedBy || '').trim();
  return !c || /tidak\s*linier|belum\s*linier|sistem\s*deteksi/i.test(c) || by === 'Sistem Deteksi Otomatis';
}

function isVerifikasiPublished_() {
  const moduls = getModulConfigList_();
  const mod = moduls.find(function(m) { return m.moduleKey === 'verifikasi-lapor-diri'; });
  if (!mod) return true;
  return String(mod.statusLayanan || 'Buka').toLowerCase() === 'buka';
}

function getVerifikasiMap_() {
  const ss = getMasterSpreadsheet_();
  const sheet = ensureSheet_(ss, SHEETS.VERIFIKASI_LAPOR_DIRI, [
    'No_Akun', 'Linearity_Status', 'Linearity_Reason', 'Updated_At', 'Updated_By'
  ]);
  const map = {};
  if (sheet.getLastRow() < 2) return map;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(sheet.getLastColumn(), 5)).getValues();
  const isLegacyLayout = sheet.getLastColumn() >= 11 && String(sheet.getRange(1, 4).getValue()) === 'FullName_Status';
  rows.forEach(function(r, idx) {
    const akun = cleanNoPeserta_(r[0]);
    const norm = normalizeNoPeserta_(akun);
    if (!norm) return;
    map[norm] = {
      rowIdx: idx + 2,
      noAkun: akun,
      linearity: { status: String(r[1] || ''), reason: String(r[2] || '') },
      updatedAt: isLegacyLayout
        ? (r[9] instanceof Date ? r[9].toISOString() : String(r[9] || ''))
        : (r[3] instanceof Date ? r[3].toISOString() : String(r[3] || '')),
      updatedBy: isLegacyLayout ? String(r[10] || '') : String(r[4] || ''),
    };
  });
  return map;
}

function deriveOverallVerifStatus_(v) {
  if (!v || !v.linearity) return { status: '', reason: '' };
  if (v.linearity.status === 'Tidak Sesuai') {
    return { status: 'Tidak Sesuai', reason: v.linearity.reason || 'Program studi S1 tidak linier.' };
  }
  if (v.linearity.status === 'Sesuai') {
    return { status: 'Sesuai', reason: '' };
  }
  return { status: '', reason: '' };
}

function handleGetVerifikasiResult_(session, payload) {
  const targetAkun = resolveTargetNoAkun_(session, payload, false);
  const ss = getMasterSpreadsheet_();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const pRowIdx = findUniqueNoPesertaRow_(pSheet, targetAkun);
  const pRow = pRowIdx !== -1 ? pSheet.getRange(pRowIdx, 1, 1, Math.max(pSheet.getLastColumn(), 29)).getValues()[0] : null;
  const lapor = getExistingLaporDataByAkun_(targetAkun);
  const verifMap = getVerifikasiMap_();
  const v = verifMap[normalizeNoPeserta_(targetAkun)] || null;
  const derived = deriveOverallVerifStatus_(v);

  if (!lapor) {
    return {
      ok: true,
      data: {
        published: isVerifikasiPublished_(),
        found: false,
        account: targetAkun,
        juknisUrl: JUKNIS_VERIF_URL,
      },
    };
  }

  return {
    ok: true,
    data: {
      published: isVerifikasiPublished_(),
      found: true,
      account: targetAkun,
      fullName: lapor.namaIjazahS1 || (pRow ? String(pRow[3] || '-') : '-'),
      bachelorInstitution: lapor.s1Univ || '-',
      bachelorProgram: lapor.s1Prodi || '-',
      studyField: pRow ? String(pRow[7] || '-') : '-',
      diplomaUrl: lapor.ijazahS1 || '',
      ktpUrl: lapor.ktp || '',
      resultStatus: derived.status,
      resultReason: derived.reason,
      components: v,
      juknisUrl: JUKNIS_VERIF_URL,
    },
  };
}

function matchesScopeBidang_(session, studyField) {
  if (!session || session.role === 'admin') return true;
  const scope = String(session.scopeBidang || 'ALL').trim();
  if (!scope || scope.toUpperCase() === 'ALL') return true;
  const allowed = scope.split(',').map(function(s) { return s.trim().toLowerCase(); }).filter(Boolean);
  return allowed.indexOf(String(studyField || '').trim().toLowerCase()) !== -1;
}

function handleListVerifikasiAdmin_(session, payload) {
  if (!hasPermission_(session, 'verifikasi_lapor_diri')) {
    return { ok: false, message: 'Akses ditolak. Diperlukan izin Verifikasi Linieritas dari Admin.' };
  }
  const ss = getMasterSpreadsheet_();
  const tz = ss.getSpreadsheetTimeZone();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  const verifMap = getVerifikasiMap_();

  const laporMap = {};
  if (lSheet && lSheet.getLastRow() >= 2) {
    const lRows = lSheet.getRange(2, 1, lSheet.getLastRow() - 1, Math.max(lSheet.getLastColumn(), 70)).getValues();
    lRows.forEach(function(r) {
      const akun = cleanNoPeserta_(r[1]);
      const norm = normalizeNoPeserta_(akun);
      if (!norm) return;
      const s1UnivVal = String(r[47] || '');
      const s1ProdiVal = String(r[48] || '');
      laporMap[norm] = {
        rawAkun: akun,
        namaLengkap: String(r[2] || ''),
        namaIjazah: String(r[3] || ''),
        tempatLahir: String(r[4] || ''),
        tanggalLahir: fastDateYmd_(r[5]),
        provinsiLms: String(r[23] || r[22] || '').toUpperCase(),
        kotaLms: String(r[25] || r[24] || '').toUpperCase(),
        tmtMengajar: fastDateYmd_(r[45]),
        ptS1: s1UnivVal,
        prodiS1: s1ProdiVal,
        tanggalLulusS1: fastDateYmd_(r[49]),
        nomorIjazahS1: String(r[50] || ''),
        s2Prodi: String(r[53] || ''),
        fileIjazahS1: String(r[57] || ''),
        fileKtp: String(r[63] || ''),
        jenjangPendidikan: String(r[67] || '').trim() || (/\b(d4|d-iv|div)\b/i.test(s1ProdiVal) ? 'D4' : 'S1'),
        jenisPt: String(r[68] || '').trim() || (/\b(uin|iain|stain|ptki|ptkin|iai|stai|stais|institut agama|sekolah tinggi agama)\b/i.test(s1UnivVal) ? 'PTKI' : 'Umum'),
      };
    });
  }

  const pRows = pSheet && pSheet.getLastRow() >= 2
    ? pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 40)).getValues()
    : [];

  const masterGas = getLinearityMasterDataGas_();
  const records = [];
  const seenNorm = {};
  pRows.forEach(function(r) {
    const akun = cleanNoPeserta_(r[1]);
    const norm = normalizeNoPeserta_(akun);
    if (!norm) return;
    seenNorm[norm] = true;
    const kelas = String(r[19] || '');
    const studyField = String(r[7] || '');
    const plottedVerif = String(r[29] || '');
    if (session.role !== 'admin') {
      const matchPlot = plottedVerif && plottedVerif === session.userId;
      const matchScope = !plottedVerif && matchesScopeBidang_(session, studyField);
      if (!matchPlot && !matchScope) return;
    }
    const lapor = laporMap[norm];
    if (!lapor) return; // Hanya peserta yang sudah mengisi Lapor Diri
    const v = verifMap[norm] || {
      linearity: { status: '', reason: '' },
    };
    const derived = deriveOverallVerifStatus_(v);
    const autoLin = evaluateLinearityGas_({
      bidangStudi: studyField,
      jenjang: lapor.jenjangPendidikan || 'S1',
      prodiS1: lapor.prodiS1 || '',
      prodiS2: lapor.s2Prodi || '',
      tmtPendidik: lapor.tmtMengajar || '',
      jenisPt: lapor.jenisPt || 'Umum',
      ptName: lapor.ptS1 || '',
    }, masterGas);
    records.push({
      noAkun: akun,
      nim: String(r[2] || '-'),
      nama: String(r[3] || ''),
      namaIjazah: lapor.namaIjazah || String(r[3] || ''),
      studyField: String(r[7] || ''),
      kelas: kelas,
      verifikatorLinieritas: plottedVerif,
      statusAktif: String(r[20] || 'Aktif'),
      tempatLahir: lapor.tempatLahir || String(r[17] || ''),
      tanggalLahir: lapor.tanggalLahir,
      provinsiLms: lapor.provinsiLms || String(r[33] || ''),
      kotaLms: lapor.kotaLms || String(r[34] || ''),
      bachelorInstitution: lapor.ptS1,
      bachelorProgram: lapor.prodiS1,
      s2Prodi: lapor.s2Prodi,
      jenjangPendidikan: lapor.jenjangPendidikan,
      jenisPt: lapor.jenisPt,
      tmtMengajar: lapor.tmtMengajar,
      autoLinearity: autoLin,
      graduationDate: lapor.tanggalLulusS1,
      diplomaNumber: lapor.nomorIjazahS1,
      diplomaUrl: lapor.fileIjazahS1,
      ktpUrl: lapor.fileKtp,
      linearity: v.linearity,
      overallStatus: derived.status,
      overallReason: derived.reason,
      updatedAt: v.updatedAt || '',
      updatedBy: v.updatedBy || '',
    });
  });

  if (session.role === 'admin') {
    Object.keys(laporMap).forEach(function(norm) {
      if (seenNorm[norm]) return;
      const lapor = laporMap[norm];
      const v = verifMap[norm] || { linearity: { status: '', reason: '' } };
      const derived = deriveOverallVerifStatus_(v);
      const fallbackBidang = 'Pendidikan Agama Islam';
      const autoLin = evaluateLinearityGas_({
        bidangStudi: fallbackBidang,
        jenjang: lapor.jenjangPendidikan || 'S1',
        prodiS1: lapor.prodiS1 || '',
        prodiS2: lapor.s2Prodi || '',
        tmtPendidik: lapor.tmtMengajar || '',
        jenisPt: lapor.jenisPt || 'Umum',
        ptName: lapor.ptS1 || '',
      }, masterGas);
      records.push({
        noAkun: lapor.rawAkun || norm,
        nim: '-',
        nama: lapor.namaLengkap || lapor.namaIjazah || ('Peserta ' + norm),
        namaIjazah: lapor.namaIjazah || lapor.namaLengkap || '-',
        studyField: fallbackBidang,
        kelas: '',
        verifikatorLinieritas: '',
        statusAktif: autoLin.status === 'TIDAK LINIER' && derived.status !== 'Sesuai' ? 'Non-Aktif' : 'Aktif',
        tempatLahir: lapor.tempatLahir || '',
        tanggalLahir: lapor.tanggalLahir,
        provinsiLms: lapor.provinsiLms || '',
        kotaLms: lapor.kotaLms || '',
        bachelorInstitution: lapor.ptS1,
        bachelorProgram: lapor.prodiS1,
        s2Prodi: lapor.s2Prodi,
        jenjangPendidikan: lapor.jenjangPendidikan,
        jenisPt: lapor.jenisPt,
        tmtMengajar: lapor.tmtMengajar,
        autoLinearity: autoLin,
        graduationDate: lapor.tanggalLulusS1,
        diplomaNumber: lapor.nomorIjazahS1,
        diplomaUrl: lapor.fileIjazahS1,
        ktpUrl: lapor.fileKtp,
        linearity: v.linearity,
        overallStatus: derived.status,
        overallReason: derived.reason,
        updatedAt: v.updatedAt || '',
        updatedBy: v.updatedBy || '',
      });
    });
  }

  return {
    ok: true,
    data: {
      published: isVerifikasiPublished_(),
      juknisUrl: JUKNIS_VERIF_URL,
      records: records,
    },
  };
}

function handleSaveVerifikasiAdmin_(session, payload) {
  if (!hasPermission_(session, 'verifikasi_lapor_diri')) {
    return { ok: false, message: 'Akses ditolak. Diperlukan izin Verifikasi Linieritas dari Admin.' };
  }
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  if (!noAkun) return { ok: false, message: 'Nomor akun peserta wajib diisi.' };

  const ssCheck = getMasterSpreadsheet_();
  const pCheckSheet = ssCheck.getSheetByName(SHEETS.PESERTA);
  const pCheckIdx = findUniqueNoPesertaRow_(pCheckSheet, noAkun);
  if (pCheckIdx !== -1) {
    const studyField = String(pCheckSheet.getRange(pCheckIdx, 8).getValue() || '');
    const plottedVerif = String(pCheckSheet.getRange(pCheckIdx, 30).getValue() || '');
    const allowedPlot = plottedVerif && plottedVerif === session.userId;
    const allowedScope = !plottedVerif && matchesScopeBidang_(session, studyField);
    if (session.role !== 'admin' && !allowedPlot && !allowedScope) {
      return { ok: false, message: 'Peserta ini bukan bagian plot / lingkup bidang studi verifikasi Anda.' };
    }
  }

  const f = payload.linearity;
  if (!f || (f.status !== 'Sesuai' && f.status !== 'Tidak Sesuai')) {
    return { ok: false, message: 'Status Linieritas Ijazah S1 wajib dipilih (Sesuai / Tidak Sesuai).' };
  }
  if (f.status === 'Tidak Sesuai' && !String(f.reason || '').trim()) {
    return { ok: false, message: 'Alasan ketidaksesuaian linieritas wajib diisi untuk status Tidak Sesuai.' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSheet_(ss, SHEETS.VERIFIKASI_LAPOR_DIRI, [
      'No_Akun', 'Linearity_Status', 'Linearity_Reason', 'Updated_At', 'Updated_By'
    ]);
    const verifMap = getVerifikasiMap_();
    const normAkun = normalizeNoPeserta_(noAkun);
    const existing = verifMap[normAkun];
    const reasonText = safeSheetText_(f.status === 'Tidak Sesuai' ? f.reason : '');
    const rowData = ["'" + noAkun, f.status, reasonText, new Date(), session.nama];

    if (existing && existing.rowIdx) {
      sheet.getRange(existing.rowIdx, 1, 1, 5).setValues([rowData]);
    } else {
      sheet.appendRow(rowData);
    }

    // Sinkronkan status keaktifan peserta di Data_Peserta saat pengesahan Verifikasi Linieritas
    const pSheet = ensurePesertaSheetColumns_(ss);
    const pRowIdx = findUniqueNoPesertaRow_(pSheet, noAkun);
    if (pRowIdx !== -1) {
      const curStatus = String(pSheet.getRange(pRowIdx, 21).getValue() || 'Aktif').trim();
      const curCatatan = String(pSheet.getRange(pRowIdx, 22).getValue() || '').trim();
      const curBy = String(pSheet.getRange(pRowIdx, 25).getValue() || '').trim();
      if (f.status === 'Sesuai') {
        if (curStatus.toLowerCase() === 'non-aktif' && isAutoLinearityReasonText_(curCatatan, curBy)) {
          pSheet.getRange(pRowIdx, 21, 1, 5).setValues([[
            'Aktif',
            'Aktif — Disahkan Sesuai pada Verifikasi Linieritas',
            '',
            new Date(),
            session.nama
          ]]);
        }
      } else if (f.status === 'Tidak Sesuai') {
        pSheet.getRange(pRowIdx, 21, 1, 5).setValues([[
          'Non-Aktif',
          safeSheetText_('Tidak Linier — ' + reasonText),
          String(pSheet.getRange(pRowIdx, 23).getValue() || ''),
          new Date(),
          session.nama
        ]]);
      }
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: payload.nama || noAkun,
      targetSheet: SHEETS.VERIFIKASI_LAPOR_DIRI,
      actionType: 'VERIFIKASI',
      summary: 'Simpan hasil verifikasi Linieritas Ijazah S1 (' + f.status + ')',
      beforeData: existing ? { linearity: existing.linearity } : null,
      afterData: { linearity: { status: f.status, reason: reasonText } },
    });

    return { ok: true, message: 'Hasil verifikasi linieritas berhasil disimpan & dicatat di Log_Update.' };
  } finally {
    lock.releaseLock();
  }
}

function handleSaveVerifikasiBatchAdmin_(session, payload) {
  if (!hasPermission_(session, 'verifikasi_lapor_diri')) {
    return { ok: false, message: 'Akses ditolak. Diperlukan izin Verifikasi Linieritas dari Admin.' };
  }
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (!items.length) return { ok: false, message: 'Pilih minimal 1 peserta untuk disahkan.' };

  const defaultStatus = payload.status === 'Tidak Sesuai' ? 'Tidak Sesuai' : 'Sesuai';
  const defaultReason = String(payload.reason || '').trim();
  if (defaultStatus === 'Tidak Sesuai' && !defaultReason) {
    return { ok: false, message: 'Alasan wajib diisi untuk pengesahan Tidak Sesuai.' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const scopeMap = {};
    if (session.role !== 'admin' && pSheet && pSheet.getLastRow() >= 2) {
      const pRows = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 30)).getValues();
      pRows.forEach(function(r) {
        const akun = normalizeNoPeserta_(r[1]);
        if (!akun) return;
        const studyField = String(r[7] || '');
        const plottedVerif = String(r[29] || '');
        const allowedPlot = plottedVerif && plottedVerif === session.userId;
        const allowedScope = !plottedVerif && matchesScopeBidang_(session, studyField);
        if (allowedPlot || allowedScope) scopeMap[akun] = true;
      });
    }

    const vSheet = ensureSheet_(ss, SHEETS.VERIFIKASI_LAPOR_DIRI, [
      'No_Akun', 'Linearity_Status', 'Linearity_Reason', 'Updated_At', 'Updated_By'
    ]);
    const lastRow = vSheet.getLastRow();
    const matrix = lastRow >= 2 ? vSheet.getRange(2, 1, lastRow - 1, 5).getValues() : [];
    const indexByAkun = {};
    for (let i = 0; i < matrix.length; i++) {
      const k = normalizeNoPeserta_(matrix[i][0]);
      if (k) indexByAkun[k] = i;
    }

    const now = new Date();
    const newRows = [];
    let saved = 0;
    let skipped = 0;

    for (let i = 0; i < items.length; i++) {
      const rawItem = items[i];
      const noAkun = cleanNoPeserta_(typeof rawItem === 'string' ? rawItem : (rawItem && rawItem.noAkun) || '');
      const normKey = normalizeNoPeserta_(noAkun);
      if (!normKey) { skipped++; continue; }
      if (session.role !== 'admin' && !scopeMap[normKey]) { skipped++; continue; }

      const st = (rawItem && rawItem.status) || defaultStatus;
      const rs = st === 'Tidak Sesuai'
        ? safeSheetText_((rawItem && rawItem.reason) || defaultReason || 'Tidak Sesuai (Impor Excel Verifikasi Linieritas)')
        : '';
      const rowData = ["'" + noAkun, st, rs, now, session.nama];

      if (indexByAkun[normKey] !== undefined) {
        if (indexByAkun[normKey] < matrix.length) {
          matrix[indexByAkun[normKey]] = rowData;
        } else {
          newRows[indexByAkun[normKey] - matrix.length] = rowData;
        }
      } else {
        indexByAkun[normKey] = matrix.length + newRows.length;
        newRows.push(rowData);
      }
      saved++;
    }

    if (matrix.length > 0 && saved > 0) {
      vSheet.getRange(2, 1, matrix.length, 5).setValues(matrix);
    }
    if (newRows.length > 0) {
      vSheet.getRange(2 + matrix.length, 1, newRows.length, 5).setValues(newRows);
    }

    // Sinkronkan status Aktif / Non-Aktif peserta di Data_Peserta setelah ACC/Pengesahan Massal
    if (pSheet && pSheet.getLastRow() >= 2 && saved > 0) {
      const pAll = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 25)).getValues();
      const pIndexMap = {};
      for (let pi = 0; pi < pAll.length; pi++) {
        const ak = normalizeNoPeserta_(pAll[pi][1]);
        if (ak) pIndexMap[ak] = pi;
      }
      let pModified = false;
      for (let i = 0; i < items.length; i++) {
        const rawItem = items[i];
        const noAkun = cleanNoPeserta_(typeof rawItem === 'string' ? rawItem : (rawItem && rawItem.noAkun) || '');
        const normKey = normalizeNoPeserta_(noAkun);
        const pPos = normKey ? pIndexMap[normKey] : undefined;
        if (pPos === undefined) continue;
        if (session.role !== 'admin' && !scopeMap[normKey]) continue;
        const st = (rawItem && rawItem.status) || defaultStatus;
        if (st === 'Sesuai') {
          const curStatus = String(pAll[pPos][20] || 'Aktif').trim();
          const curCatatan = String(pAll[pPos][21] || '').trim();
          const curBy = String(pAll[pPos][24] || '').trim();
          if (curStatus.toLowerCase() === 'non-aktif' && isAutoLinearityReasonText_(curCatatan, curBy)) {
            pAll[pPos][20] = 'Aktif';
            pAll[pPos][21] = 'Aktif — Disahkan Sesuai pada Verifikasi Linieritas';
            pAll[pPos][22] = '';
            pAll[pPos][23] = now;
            pAll[pPos][24] = session.nama;
            pModified = true;
          }
        } else if (st === 'Tidak Sesuai') {
          const rs = (rawItem && rawItem.reason) || defaultReason || 'Tidak Sesuai (Impor Excel Verifikasi Linieritas)';
          pAll[pPos][20] = 'Non-Aktif';
          pAll[pPos][21] = safeSheetText_('Tidak Linier — ' + rs);
          pAll[pPos][23] = now;
          pAll[pPos][24] = session.nama;
          pModified = true;
        }
      }
      if (pModified) {
        pSheet.getRange(2, 1, pAll.length, pAll[0].length).setValues(pAll);
      }
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: SHEETS.VERIFIKASI_LAPOR_DIRI,
      actionType: 'VERIFIKASI_BATCH',
      summary: 'Pengesahan Massal Linieritas (' + defaultStatus + '): ' + saved + ' peserta' + (skipped ? ', ' + skipped + ' dilewati' : ''),
      afterData: { status: defaultStatus, saved: saved, skipped: skipped },
    });
    bumpDataVersion_();

    return { ok: true, data: { saved: saved, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}

function handleGetLinieritasMaster_() {
  const settings = getSystemSettingsMap_();
  const raw = settings['Linieritas_Master_JSON'];
  if (raw) {
    try {
      return { ok: true, data: JSON.parse(raw) };
    } catch {}
  }
  return { ok: true, data: null };
}

function handleSaveLinieritasMaster_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  if (!payload || !payload.master || !Array.isArray(payload.master.bidangStudi)) {
    return { ok: false, message: 'Format Master Linieritas tidak valid.' };
  }
  handleUpdateSystemSettings_(session, { settings: { Linieritas_Master_JSON: JSON.stringify(payload.master) } });
  return { ok: true, data: payload.master };
}
