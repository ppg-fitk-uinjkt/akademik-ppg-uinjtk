/**
 * ============================================================================
 *  SERVICES RPL — Preservasi Logic 2. Kode.gs + Log_Update
 * ============================================================================
 */

function getExistingRplByAkun_(noPeserta) {
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.RPL);
  if (!sheet) return null;
  const rowIdx = findUniqueNoPesertaRow_(sheet, noPeserta);
  if (rowIdx === -1) return null;

  const r = sheet.getRange(rowIdx, 1, 1, Math.max(sheet.getLastColumn(), 11)).getValues()[0];
  const rawStatus = r[COL_RPL_STATUS_REVISI];
  const currentStatus = (rawStatus !== undefined && rawStatus !== '' && !isNaN(Number(rawStatus))) ? Number(rawStatus) : 0;

  return {
    pedagogik: String(r[3] || ''),
    perangkat: String(r[4] || ''),
    profesional: String(r[5] || ''),
    administrasi: String(r[6] || ''),
    inovasi: String(r[7] || ''),
    revisiStatus: currentStatus,
    sisaRevisi: Math.max(0, MAX_REVISI - currentStatus),
    canRevisi: currentStatus < MAX_REVISI,
    maxRevisi: MAX_REVISI,
    verifStatus: String(r[9] || 'Menunggu Verifikasi'),
    catatanVerifikator: String(r[10] || ''),
  };
}

function handleGetRpl_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, false);
  const resData = getExistingRplByAkun_(noAkun);
  if (resData && session && session.role === 'user') {
    // Hasil penilaian RPL tidak boleh terlihat di akun peserta
    resData.verifStatus = 'Terkirim';
    resData.catatanVerifikator = '';
  }
  return { ok: true, data: resData };
}

function handleSubmitRpl_(session, formData) {
  const noAkun = resolveTargetNoAkun_(session, formData, true);
  if (session.role === 'user') {
    const sysSettings = getSystemSettingsMap_();
    const requireLapor = String(sysSettings['rplRequireLaporDiri'] || 'Ya').trim().toLowerCase() !== 'tidak';
    if (requireLapor && !getExistingLaporDataByAkun_(noAkun)) {
      return {
        ok: false,
        message: sysSettings['rplLockMessage'] || 'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum mengisi RPL.',
      };
    }
  }
  const fields = ['pedagogik', 'perangkat', 'profesional', 'administrasi', 'inovasi'];
  for (let i = 0; i < fields.length; i++) {
    const val = String(formData[fields[i]] || '').trim();
    if (val.indexOf('/folders/') === -1) {
      return { ok: false, message: 'Semua link RPL wajib menggunakan link FOLDER Google Drive (/folders/).' };
    }
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSheet_(ss, SHEETS.RPL, [
      'Timestamp', 'No_Peserta', 'Nama_Lengkap', 'Pedagogik', 'Perangkat',
      'Profesional', 'Administrasi', 'Inovasi', 'Status_Revisi', 'Verif_Status', 'Catatan_Verifikator',
      'NIM', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
    ]);

    const targetRow = findUniqueNoPesertaRow_(sheet, noAkun);
    const beforeData = targetRow !== -1 ? getExistingRplByAkun_(noAkun) : null;
    const currentStatus = beforeData ? beforeData.revisiStatus : 0;

    if (targetRow !== -1 && currentStatus >= MAX_REVISI) {
      return { ok: false, message: 'Maaf, batas maksimal revisi RPL (3x) telah tercapai.' };
    }

    const snapRpl = resolvePesertaIdentitySnapshot_(ss, noAkun, formData.namaLengkap || session.nama);
    const newStatus = targetRow === -1 ? 0 : currentStatus + 1;
    const rowData = [
      nowWibText_(),
      "'" + cleanNoPeserta_(noAkun),
      safeSheetText_(snapRpl.namaLengkap || formData.namaLengkap || session.nama),
      formData.pedagogik.trim(),
      formData.perangkat.trim(),
      formData.profesional.trim(),
      formData.administrasi.trim(),
      formData.inovasi.trim(),
      newStatus,
      beforeData ? beforeData.verifStatus : 'Menunggu Verifikasi',
      beforeData ? beforeData.catatanVerifikator : '',
      "'" + (snapRpl.nim || '-'),
      safeSheetText_(snapRpl.bidangStudi || '-'),
      safeSheetText_(snapRpl.kelas || '-'),
      safeSheetText_(snapRpl.waliKelas || '-'),
    ];

    if (targetRow !== -1) {
      sheet.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);
    } else {
      sheet.appendRow(rowData);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: formData.namaLengkap || session.nama,
      targetSheet: SHEETS.RPL,
      actionType: targetRow === -1 ? 'CREATE' : 'UPDATE',
      summary: targetRow === -1 ? 'Mengirim isian awal RPL' : 'Melakukan revisi RPL ke-' + newStatus,
      beforeData: beforeData,
      afterData: {
        pedagogik: formData.pedagogik,
        perangkat: formData.perangkat,
        profesional: formData.profesional,
        administrasi: formData.administrasi,
        inovasi: formData.inovasi,
        revisiStatus: newStatus,
      },
    });

    return {
      ok: true,
      data: {
        status: 'SUCCESS',
        message: targetRow === -1 ? 'DATA RPL BERHASIL DISIMPAN!' : 'DATA RPL BERHASIL DIPERBARUI! (Revisi ke-' + newStatus + ')',
        revisiStatus: newStatus,
        sisaRevisi: Math.max(0, MAX_REVISI - newStatus),
        canRevisi: newStatus < MAX_REVISI,
        isRevisi: targetRow !== -1,
        maxRevisi: MAX_REVISI,
      },
    };
  } finally {
    lock.releaseLock();
  }
}

function getDefaultRplSubIndikator_() {
  return [
    'Keterbukaan (Aksesibilitas Dokumen)',
    'Kelengkapan Dokumen',
    'Kualitas dan Kesesuaian Dokumen',
  ];
}

function getDefaultLptkSharedTable_() {
  return {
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
}

function normalizeLptkSharedTable_(rawTable) {
  const def = getDefaultLptkSharedTable_();
  const base = rawTable && typeof rawTable === 'object' ? rawTable : def;
  const cols = Array.isArray(base.columns) && base.columns.length > 0
    ? base.columns.map(function(c, idx) {
        return {
          id: String(c.id || ('col_' + (idx + 1))),
          nilai: c.nilai === '' || c.nilai === null || c.nilai === undefined ? '' : Number(c.nilai),
        };
      })
    : def.columns;
  const rows = Array.isArray(base.rows) && base.rows.length > 0
    ? base.rows.map(function(r, idx) {
        const desk = {};
        const srcDesk = r && r.deskripsi && typeof r.deskripsi === 'object' ? r.deskripsi : {};
        cols.forEach(function(c) {
          desk[c.id] = srcDesk[c.id] === null || srcDesk[c.id] === undefined ? '' : String(srcDesk[c.id]);
        });
        return {
          id: String(r.id || ('sub_' + (idx + 1))),
          label: String(r.label || ('Sub-Indikator ' + (idx + 1))),
          deskripsi: desk,
        };
      })
    : def.rows;
  return { columns: cols, rows: rows };
}

function getDefaultRplRubrik_() {
  const subs = getDefaultRplSubIndikator_();
  return {
    judul: 'Rubrik Penilaian Portofolio RPL (6 Tahun Terakhir)',
    deskripsi: 'Berikan penilaian per komponen berdasarkan kelengkapan, keaslian, dan relevansi bukti pada folder Google Drive peserta.',
    lptkMode: 'per_komponen',
    sharedTable: getDefaultLptkSharedTable_(),
    isFixed: false,
    fixedAt: '',
    fixedVersion: 0,
    komponen: [
      {
        key: 'pedagogik',
        judul: 'Pengembangan Kompetensi Pedagogik',
        redaksi: 'Menilai keikutsertaan seminar, diklat, workshop, KKG/MGMP, atau sertifikat peningkatan kompetensi pedagogik.',
        subIndikator: subs.slice(),
        levels: [
          { label: 'Kurang', nilai: 60, deskripsi: 'Bukti belum lengkap atau tidak relevan dengan 6 tahun terakhir.' },
          { label: 'Cukup', nilai: 75, deskripsi: 'Terdapat sebagian bukti kegiatan pedagogik yang valid.' },
          { label: 'Baik', nilai: 85, deskripsi: 'Dokumen lengkap, terstruktur, dan relevan.' },
          { label: 'Sangat Baik', nilai: 95, deskripsi: 'Sangat lengkap, beragam kegiatan bermutu, dan tertata rapi.' },
        ],
      },
      {
        key: 'perangkat',
        judul: 'Penyusunan Perangkat Pembelajaran',
        redaksi: 'Menilai RPP/Modul Ajar, LKPD, media pembelajaran, dan instrumen asesmen autentik.',
        subIndikator: subs.slice(),
        levels: [
          { label: 'Kurang', nilai: 60, deskripsi: 'Perangkat pembelajaran tidak lengkap / tidak terbaca.' },
          { label: 'Cukup', nilai: 75, deskripsi: 'Perangkat dasar tersedia namun kurang lengkap komponennya.' },
          { label: 'Baik', nilai: 85, deskripsi: 'RPP/Modul Ajar, bahan ajar, LKPD, dan evaluasi lengkap.' },
          { label: 'Sangat Baik', nilai: 95, deskripsi: 'Perangkat inovatif, komprehensif, dan siap pakai.' },
        ],
      },
      {
        key: 'profesional',
        judul: 'Pengembangan Kompetensi Profesional',
        redaksi: 'Menilai karya tulis ilmiah, PTK, publikasi, modul/buku ajar, atau penguasaan bidang studi.',
        subIndikator: subs.slice(),
        levels: [
          { label: 'Kurang', nilai: 60, deskripsi: 'Belum melampirkan bukti pengembangan profesi bidang studi.' },
          { label: 'Cukup', nilai: 75, deskripsi: 'Melampirkan bukti minimal pengembangan keprofesian.' },
          { label: 'Baik', nilai: 85, deskripsi: 'Bukti karya profesional / sertifikasi cukup memadai.' },
          { label: 'Sangat Baik', nilai: 95, deskripsi: 'Memiliki karya profesional bermutu tinggi dan berdampak.' },
        ],
      },
      {
        key: 'administrasi',
        judul: 'Pengelolaan Administrasi Pembelajaran',
        redaksi: 'Menilai program tahunan/semester, daftar nilai, presensi, agenda mengajar, dan bukti pembinaan siswa.',
        subIndikator: subs.slice(),
        levels: [
          { label: 'Kurang', nilai: 60, deskripsi: 'Dokumen administrasi pembelajaran sangat minim.' },
          { label: 'Cukup', nilai: 75, deskripsi: 'Sebagian dokumen administrasi guru tersedia.' },
          { label: 'Baik', nilai: 85, deskripsi: 'Administrasi pembelajaran tertib dan terdokumentasi.' },
          { label: 'Sangat Baik', nilai: 95, deskripsi: 'Administrasi sangat lengkap, konsisten 6 tahun, dan rapi.' },
        ],
      },
      {
        key: 'inovasi',
        judul: 'Inovasi Pembelajaran',
        redaksi: 'Menilai media pembelajaran kreatif, pemanfaatan TIK/AI, alat peraga, atau best practice pembelajaran.',
        subIndikator: subs.slice(),
        levels: [
          { label: 'Kurang', nilai: 60, deskripsi: 'Belum tampak karya atau praktik inovasi pembelajaran.' },
          { label: 'Cukup', nilai: 75, deskripsi: 'Terdapat inovasi sederhana pada proses pembelajaran.' },
          { label: 'Baik', nilai: 85, deskripsi: 'Karya inovasi pembelajaran jelas manfaat dan implementasinya.' },
          { label: 'Sangat Baik', nilai: 95, deskripsi: 'Inovasi pembelajaran sangat kreatif, orisinal, dan inspiratif.' },
        ],
      },
    ],
  };
}

function normalizeRplRubrik_(rawObj) {
  const def = getDefaultRplRubrik_();
  const base = rawObj && typeof rawObj === 'object' ? rawObj : def;
  const subsDef = getDefaultRplSubIndikator_();
  const lptkMode = base.lptkMode === 'tabel_bersama' ? 'tabel_bersama' : 'per_komponen';
  const sharedTable = normalizeLptkSharedTable_(base.sharedTable);
  const sharedLabels = sharedTable.rows.map(function(r) { return String(r.label || '').trim(); }).filter(Boolean);
  const comps = Array.isArray(base.komponen) && base.komponen.length > 0 ? base.komponen : def.komponen;
  return {
    judul: String(base.judul || def.judul),
    deskripsi: String(base.deskripsi || def.deskripsi),
    lptkMode: lptkMode,
    sharedTable: sharedTable,
    isFixed: Boolean(base.isFixed),
    fixedAt: String(base.fixedAt || ''),
    fixedVersion: Number(base.fixedVersion || 0),
    komponen: comps.map(function(c, idx) {
      const subs = lptkMode === 'tabel_bersama' && sharedLabels.length > 0
        ? sharedLabels.slice()
        : (Array.isArray(c.subIndikator) && c.subIndikator.length > 0
            ? c.subIndikator.map(function(s) { return String(s || '').trim(); }).filter(Boolean)
            : subsDef.slice());
      return {
        key: String(c.key || (def.komponen[idx] ? def.komponen[idx].key : 'komp_' + (idx + 1))),
        judul: String(c.judul || 'Komponen ' + (idx + 1)),
        redaksi: String(c.redaksi || ''),
        subIndikator: subs.length > 0 ? subs : subsDef.slice(),
        levels: Array.isArray(c.levels) && c.levels.length > 0 ? c.levels : [{ label: 'Baik', nilai: 85, deskripsi: '' }],
      };
    }),
  };
}

function clearAllRplScores_(ss) {
  let clearedCount = 0;
  const nSheet = ss.getSheetByName('Nilai_RPL');
  if (nSheet && nSheet.getLastRow() >= 2) {
    clearedCount = nSheet.getLastRow() - 1;
    nSheet.getRange(2, 1, clearedCount, Math.max(nSheet.getLastColumn(), 11)).clearContent();
  }
  const rSheet = ss.getSheetByName(SHEETS.RPL);
  if (rSheet && rSheet.getLastRow() >= 2) {
    const numRows = rSheet.getLastRow() - 1;
    const statusVals = [];
    for (let i = 0; i < numRows; i++) {
      statusVals.push(['Menunggu Verifikasi', '']);
    }
    rSheet.getRange(2, 10, numRows, 2).setValues(statusVals);
  }
  return clearedCount;
}

function handleGetRplRubrik_() {
  const settings = getSystemSettingsMap_();
  const raw = settings['Rpl_Rubrik_JSON'];
  if (raw) {
    try {
      return { ok: true, data: normalizeRplRubrik_(JSON.parse(raw)) };
    } catch {}
  }
  return { ok: true, data: getDefaultRplRubrik_() };
}

function handleSaveRplRubrik_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengubah rubrik RPL.' };
  const currentRes = handleGetRplRubrik_();
  const current = currentRes && currentRes.data ? currentRes.data : getDefaultRplRubrik_();
  const inputRubrik = payload && payload.rubrik ? payload.rubrik : current;
  if (!inputRubrik || !Array.isArray(inputRubrik.komponen) || !inputRubrik.komponen.length) {
    return { ok: false, message: 'Format rubrik tidak valid.' };
  }

  const normalized = normalizeRplRubrik_(inputRubrik);
  const isFixAction = payload && payload.action === 'fix';
  const shouldClearScores = Boolean(payload && payload.clearScores);
  let clearedScores = 0;

  if (isFixAction) {
    normalized.isFixed = true;
    normalized.fixedAt = nowWibText_();
    normalized.fixedVersion = Number(current.fixedVersion || 0) + 1;
    if (shouldClearScores) {
      clearedScores = clearAllRplScores_(getMasterSpreadsheet_());
    }
  } else {
    if (current.isFixed) {
      // Rubrik diubah setelah difiksasi -> reset seluruh nilai RPL agar tetap konsisten
      clearedScores = clearAllRplScores_(getMasterSpreadsheet_());
      normalized.isFixed = false;
      normalized.fixedAt = '';
      normalized.fixedVersion = Number(current.fixedVersion || 0);
    } else {
      normalized.isFixed = false;
      normalized.fixedAt = '';
      normalized.fixedVersion = Number(current.fixedVersion || 0);
    }
  }

  handleUpdateSystemSettings_(session, { settings: { Rpl_Rubrik_JSON: JSON.stringify(normalized) } });

  if (clearedScores > 0 || isFixAction) {
    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: isFixAction ? 'System_Settings' : 'Nilai_RPL',
      actionType: isFixAction ? 'RPL_RUBRIK_FIXED' : 'RPL_RUBRIK_RESET_SCORES',
      summary: isFixAction
        ? 'Fixasi Rubrik RPL versi ' + normalized.fixedVersion + ' (' + normalized.komponen.length + ' komponen)'
        : 'Rubrik RPL diubah setelah fixasi — ' + clearedScores + ' nilai RPL dikosongkan otomatis',
      afterData: { isFixed: normalized.isFixed, fixedVersion: normalized.fixedVersion, clearedScores: clearedScores },
    });
  }

  return { ok: true, data: normalized, meta: { clearedScores: clearedScores } };
}

function handleListRplForAssessor_(session, payload) {
  if (session.role !== 'admin' && !hasPermission_(session, 'penilaian_rpl')) {
    return { ok: false, message: 'Akses ditolak. Diperlukan izin Penilaian RPL dari Admin.' };
  }
  const sysSettings = getSystemSettingsMap_();
  const reqType = payload && payload.rubrikType ? String(payload.rubrikType).toLowerCase() : String(sysSettings['rplActiveRubrikType'] || 'lptk').toLowerCase();
  const isPusat = reqType === 'pusat';

  const ss = getMasterSpreadsheet_();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const rSheet = ss.getSheetByName(SHEETS.RPL);
  const nSheet = isPusat
    ? ensureSheet_(ss, 'Nilai_RPL_Pusat', [
        'No_Akun', 'Scores_JSON', 'Rata_Rata', 'Bobot_Rata_Rata', 'Catatan_Akhir', 'Assessed_By', 'Assessed_At',
        'NIM', 'Nama_Lengkap', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
      ])
    : ensureSheet_(ss, 'Nilai_RPL', ['No_Akun', 'Scores_JSON', 'Rata_Rata', 'Catatan_Akhir', 'Assessed_By', 'Assessed_At']);

  const rplMap = {};
  if (rSheet && rSheet.getLastRow() >= 2) {
    rSheet.getRange(2, 1, rSheet.getLastRow() - 1, Math.max(rSheet.getLastColumn(), 11)).getValues().forEach(function(r) {
      rplMap[cleanNoPeserta_(r[1])] = {
        pedagogik: String(r[3] || ''), perangkat: String(r[4] || ''), profesional: String(r[5] || ''),
        administrasi: String(r[6] || ''), inovasi: String(r[7] || ''),
        revisiStatus: Number(r[8] || 0), verifStatus: String(r[9] || 'Menunggu Verifikasi'),
      };
    });
  }

  const scoreMap = {};
  if (nSheet.getLastRow() >= 2) {
    const readCols = isPusat ? 7 : 6;
    nSheet.getRange(2, 1, nSheet.getLastRow() - 1, readCols).getValues().forEach(function(r, idx) {
      const akun = cleanNoPeserta_(r[0]);
      if (!akun) return;
      if (isPusat) {
        scoreMap[akun] = {
          rowIdx: idx + 2,
          scores: tryParseJsonSafe_(r[1]) || {},
          rataRata: Number(r[2] || 0),
          bobotRataRata: Number(r[3] || 0),
          catatanAkhir: String(r[4] || ''),
          assessedBy: String(r[5] || ''),
          assessedAt: toWibIso_(r[6]),
        };
      } else {
        scoreMap[akun] = {
          rowIdx: idx + 2,
          scores: tryParseJsonSafe_(r[1]) || {},
          rataRata: Number(r[2] || 0),
          catatanAkhir: String(r[3] || ''),
          assessedBy: String(r[4] || ''),
          assessedAt: toWibIso_(r[5]),
        };
      }
    });
  }

  const laporNameMap = {};
  const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  if (lSheet && lSheet.getLastRow() >= 2) {
    lSheet.getRange(2, 1, lSheet.getLastRow() - 1, 3).getValues().forEach(function(lr) {
      const k = normalizeNoPeserta_(lr[1]);
      if (k && lr[2]) laporNameMap[k] = String(lr[2]);
    });
  }

  const list = [];
  if (pSheet && pSheet.getLastRow() >= 2) {
    pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 32)).getValues().forEach(function(r) {
      const akun = cleanNoPeserta_(r[1]);
      if (String(r[20] || '') === 'Non-Aktif') return;
      const plotted = String(r[31] || '');
      const rpl = rplMap[akun];
      if (!rpl) return;
      if (session.role !== 'admin' && plotted !== session.userId) return;
      const lName = laporNameMap[normalizeNoPeserta_(akun)] || '';
      list.push({
        noAkun: akun,
        nim: String(r[2] || '-'),
        nama: String(r[3] || ''),
        namaLaporDiri: lName || String(r[3] || ''),
        mapel: String(r[7] || ''),
        kelas: String(r[19] || ''),
        verifikatorRpl: plotted,
        rpl: rpl,
        assessment: scoreMap[akun] || null,
      });
    });
  }
  return { ok: true, data: list };
}

function handleSaveRplAssessment_(session, payload) {
  if (session.role !== 'admin' && !hasPermission_(session, 'penilaian_rpl')) {
    return { ok: false, message: 'Akses ditolak. Diperlukan izin Penilaian RPL.' };
  }
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  if (!noAkun) return { ok: false, message: 'No Akun wajib diisi.' };

  const sysSettings = getSystemSettingsMap_();
  const reqType = payload && payload.rubrikType ? String(payload.rubrikType).toLowerCase() : String(sysSettings['rplActiveRubrikType'] || 'lptk').toLowerCase();
  if (reqType === 'pusat') {
    return handleSaveRplAssessmentPusat_(session, payload);
  }

  const scoresObj = payload.scores || {};
  const rubrikRes = handleGetRplRubrik_();
  const comps = (rubrikRes && rubrikRes.data && Array.isArray(rubrikRes.data.komponen) && rubrikRes.data.komponen.length)
    ? rubrikRes.data.komponen
    : getDefaultRplRubrik_().komponen;
  const totalComps = comps.length || 5;
  let assessedCount = 0;
  let scoreSum = 0;
  comps.forEach(function(c) {
    const entry = scoresObj[c.key];
    let val = '';
    if (entry && entry.subScores && typeof entry.subScores === 'object') {
      const subNums = Object.keys(entry.subScores)
        .map(function(k) { return entry.subScores[k]; })
        .filter(function(v) { return v !== '' && v !== null && v !== undefined && !isNaN(Number(v)); })
        .map(function(v) { return Number(v); });
      if (subNums.length > 0) {
        val = Number((subNums.reduce(function(a, b) { return a + b; }, 0) / subNums.length).toFixed(2));
        entry.nilai = val;
      }
    }
    if (val === '' && entry) val = entry.nilai;
    if (val !== '' && val !== null && val !== undefined && !isNaN(Number(val))) {
      assessedCount++;
      scoreSum += Number(val);
    }
  });
  const pct = totalComps > 0 ? Math.min(100, Math.round((assessedCount / totalComps) * 100)) : 0;
  const computedAvg = assessedCount > 0 ? Number((scoreSum / assessedCount).toFixed(2)) : Number(payload.rataRata || 0);

  const ss = getMasterSpreadsheet_();
  const nSheet = ensureSheet_(ss, 'Nilai_RPL', [
    'No_Akun', 'Scores_JSON', 'Rata_Rata', 'Catatan_Akhir', 'Assessed_By', 'Assessed_At',
    'NIM', 'Nama_Lengkap', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
  ]);
  const rows = nSheet.getDataRange().getValues();
  let targetRow = -1;
  for (let i = 1; i < rows.length; i++) {
    if (cleanNoPeserta_(rows[i][0]) === noAkun) { targetRow = i + 1; break; }
  }
  const snapNr = resolvePesertaIdentitySnapshot_(ss, noAkun, payload.nama || noAkun);
  const rowVals = [
    "'" + noAkun,
    JSON.stringify(scoresObj),
    computedAvg,
    safeSheetText_(payload.catatanAkhir || ''),
    session.nama,
    nowWibText_(),
    "'" + (snapNr.nim || '-'),
    safeSheetText_(snapNr.namaLengkap || '-'),
    safeSheetText_(snapNr.bidangStudi || '-'),
    safeSheetText_(snapNr.kelas || '-'),
    safeSheetText_(snapNr.waliKelas || '-'),
  ];
  if (targetRow !== -1) nSheet.getRange(targetRow, 1, 1, rowVals.length).setValues([rowVals]);
  else nSheet.appendRow(rowVals);

  let statusStr = 'Menunggu Verifikasi';
  if (assessedCount > 0 && assessedCount < totalComps) {
    statusStr = 'Proses (' + assessedCount + '/' + totalComps + ' • ' + pct + '%)';
  } else if (assessedCount >= totalComps) {
    statusStr = 'Sudah Dinilai (' + computedAvg.toFixed(1) + ')';
  }

  const rSheet = ss.getSheetByName(SHEETS.RPL);
  const rIdx = findUniqueNoPesertaRow_(rSheet, noAkun);
  if (rIdx !== -1) {
    rSheet.getRange(rIdx, 10, 1, 2).setValues([[statusStr, safeSheetText_(payload.catatanAkhir || '')]]);
  }

  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetNoAkun: noAkun, targetNama: payload.nama || noAkun,
    targetSheet: 'Nilai_RPL', actionType: 'PENILAIAN_RPL',
    summary: 'Simpan Nilai RPL ' + assessedCount + '/' + totalComps + ' (' + pct + '%, Rata-rata: ' + computedAvg.toFixed(1) + ')',
    afterData: { assessedCount: assessedCount, totalComps: totalComps, pct: pct, rataRata: computedAvg, scores: scoresObj },
    catatan: payload.catatanAkhir || '',
  });
  return { ok: true };
}

function handleImportRplBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const rows = Array.isArray(payload.rows) ? payload.rows : [];
  if (!rows.length) return { ok: false, message: 'Tidak ada baris RPL.' };
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const rSheet = ensureSheet_(ss, SHEETS.RPL, [
      'Timestamp', 'No_Peserta', 'Nama_Lengkap', 'Pedagogik', 'Perangkat',
      'Profesional', 'Administrasi', 'Inovasi', 'Status_Revisi', 'Verif_Status', 'Catatan_Verifikator',
      'NIM', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
    ]);
    const R_COLS = 15;
    const rLast = rSheet.getLastRow();
    const rMatrix = rLast >= 2
      ? rSheet.getRange(2, 1, rLast - 1, Math.max(rSheet.getLastColumn(), R_COLS)).getValues().map(function(r) { return padMatrixRow_(r, R_COLS); })
      : [];
    const rMap = {};
    for (let i = 0; i < rMatrix.length; i++) {
      const k = normalizeNoPeserta_(rMatrix[i][1]);
      if (k) rMap[k] = i;
    }

    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const P_COLS = 32;
    const pLast = pSheet ? pSheet.getLastRow() : 0;
    const pMatrix = pSheet && pLast >= 2
      ? pSheet.getRange(2, 1, pLast - 1, Math.max(pSheet.getLastColumn(), P_COLS)).getValues().map(function(r) { return padMatrixRow_(r, P_COLS); })
      : [];
    const pMap = {};
    for (let i = 0; i < pMatrix.length; i++) {
      const k = normalizeNoPeserta_(pMatrix[i][1]);
      if (k) pMap[k] = i;
    }

    const newRRows = [];
    let updatedExisting = 0;
    let pUpdated = 0;
    let total = 0;
    let skipped = 0;
    const now = new Date();

    for (let idx = 0; idx < rows.length; idx++) {
      const item = rows[idx];
      const noAkun = cleanNoPeserta_(item.noAkun || '');
      const norm = normalizeNoPeserta_(noAkun);
      if (!norm) continue;
      if (pMap[norm] !== undefined && String(pMatrix[pMap[norm]][20] || 'Aktif').trim().toLowerCase() === 'non-aktif') {
        skipped++;
        continue;
      }

      const rPos = rMap[norm];
      if (rPos !== undefined) {
        const target = rPos < rMatrix.length ? rMatrix[rPos] : newRRows[rPos - rMatrix.length];
        if (item.pedagogik) target[3] = safeSheetText_(item.pedagogik);
        if (item.perangkat) target[4] = safeSheetText_(item.perangkat);
        if (item.profesional) target[5] = safeSheetText_(item.profesional);
        if (item.administrasi) target[6] = safeSheetText_(item.administrasi);
        if (item.inovasi) target[7] = safeSheetText_(item.inovasi);
        if (rPos < rMatrix.length) updatedExisting++;
      } else {
        rMap[norm] = rMatrix.length + newRRows.length;
        const pRef = pMap[norm] !== undefined ? pMatrix[pMap[norm]] : null;
        newRRows.push([
          nowWibText_(), "'" + noAkun, safeSheetText_(item.nama || (pRef ? pRef[3] : '') || '-'),
          safeSheetText_(item.pedagogik || ''), safeSheetText_(item.perangkat || ''),
          safeSheetText_(item.profesional || ''), safeSheetText_(item.administrasi || ''),
          safeSheetText_(item.inovasi || ''), 0, 'Menunggu Penilaian', '',
          "'" + ((pRef && pRef[2] ? cleanNoPeserta_(pRef[2]) : '') || '-'),
          safeSheetText_((pRef && pRef[7] ? String(pRef[7]) : '') || '-'),
          safeSheetText_((pRef && pRef[19] ? String(pRef[19]) : '') || '-'),
          safeSheetText_((pRef && pRef[25] ? String(pRef[25]) : '') || '-')
        ]);
      }

      if (item.verifikatorRpl !== undefined && pMap[norm] !== undefined) {
        const pt = pMatrix[pMap[norm]];
        if (String(pt[20] || 'Aktif').toLowerCase() !== 'non-aktif') {
          pt[31] = safeSheetText_(item.verifikatorRpl);
          pUpdated++;
        }
      }
      total++;
    }

    if (updatedExisting > 0 && rMatrix.length > 0) {
      rSheet.getRange(2, 1, rMatrix.length, R_COLS).setValues(rMatrix);
    }
    if (newRRows.length > 0) {
      rSheet.getRange(2 + rMatrix.length, 1, newRRows.length, R_COLS).setValues(newRRows);
    }
    if (pUpdated > 0 && pMatrix.length > 0 && pSheet) {
      pSheet.getRange(2, 1, pMatrix.length, P_COLS).setValues(pMatrix);
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role, actorId: session.userId, actorName: session.nama,
        targetSheet: SHEETS.RPL, actionType: 'RPL_IMPORT',
        summary: 'Import Batch Data RPL (' + total + ' peserta diproses' + (payload.totalRows ? ' dari ' + payload.totalRows : '') + ')',
      });
    } else {
      bumpDataVersion_();
    }
    return { ok: true, data: { updated: total, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Impor Plotting Penilai RPL (Nomor Akun + Nama Penilai):
 * - Memetakan nama penilai ke Users_Staff yang sudah ada (atau otomatis mendaftarkan
 *   baris staf berstatus 'Belum Aktivasi' jika namanya belum ada di Akun & Petugas).
 * - Memplot Verifikator_RPL pada Data_Peserta khusus peserta Aktif.
 */
function handleImportRplPenilaiBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const rows = Array.isArray(payload && payload.rows) ? payload.rows : [];
  if (!rows.length) return { ok: false, message: 'Tidak ada baris plotting penilai RPL.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const sSheet = ensureSheet_(ss, SHEETS.STAFF, [
      'Staff_ID', 'Username', 'Password_Hash', 'Nama', 'Role',
      'Kelas_Binaan', 'Status_Akun', 'Created_At', 'Scope_Bidang', 'Permissions_JSON'
    ]);
    const S_COLS = 10;
    const sLast = sSheet.getLastRow();
    const sMatrix = sLast >= 2
      ? sSheet.getRange(2, 1, sLast - 1, Math.max(sSheet.getLastColumn(), S_COLS)).getValues().map(function(r) { return padMatrixRow_(r, S_COLS); })
      : [];

    const staffByLookup = {};
    const usedIds = {};
    const usedUsernames = {};
    for (let i = 0; i < sMatrix.length; i++) {
      const id = String(sMatrix[i][0] || '').trim();
      const uname = String(sMatrix[i][1] || '').trim();
      const nama = String(sMatrix[i][3] || '').trim().replace(/\s+/g, ' ');
      if (id) {
        usedIds[id] = true;
        staffByLookup[id.toLowerCase()] = i;
      }
      if (uname) {
        usedUsernames[uname.toLowerCase()] = true;
        staffByLookup[uname.toLowerCase()] = i;
      }
      if (nama) {
        staffByLookup[nama.toLowerCase()] = i;
      }
    }

    const newStaffRows = [];
    let sModified = false;
    let nextRplSeq = 101;
    const now = new Date();

    const ensureStaffForName = function(rawName) {
      const cleanName = String(rawName || '').trim().replace(/\s+/g, ' ');
      if (!cleanName) return '';
      const key = cleanName.toLowerCase();
      if (staffByLookup[key] !== undefined) {
        const pos = staffByLookup[key];
        const target = pos < sMatrix.length ? sMatrix[pos] : newStaffRows[pos - sMatrix.length];
        if (String(target[4] || '').toLowerCase() !== 'admin') {
          const curPerms = target[9] ? (tryParseJsonSafe_(target[9]) || []) : [];
          if (Array.isArray(curPerms) && curPerms.indexOf('penilaian_rpl') === -1) {
            curPerms.push('penilaian_rpl');
            target[9] = JSON.stringify(curPerms);
            if (pos < sMatrix.length) sModified = true;
          }
        }
        return String(target[0]);
      }

      while (usedIds['RPL-' + nextRplSeq]) nextRplSeq++;
      const newId = 'RPL-' + nextRplSeq++;
      usedIds[newId] = true;

      const baseSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'penilai';
      let draftUser = 'draft_' + baseSlug;
      let suf = 1;
      while (usedUsernames[draftUser]) {
        draftUser = 'draft_' + baseSlug + (suf++);
      }
      usedUsernames[draftUser] = true;

      const newIdx = sMatrix.length + newStaffRows.length;
      const newRow = [
        newId,
        draftUser,
        hashPassword_(Utilities.getUuid()),
        safeSheetText_(cleanName),
        'verifikator',
        'ALL',
        'Belum Aktivasi',
        now,
        'ALL',
        JSON.stringify(['penilaian_rpl']),
      ];
      newStaffRows.push(newRow);
      staffByLookup[key] = newIdx;
      staffByLookup[newId.toLowerCase()] = newIdx;
      staffByLookup[draftUser] = newIdx;
      return newId;
    };

    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const P_COLS = 32;
    const pLast = pSheet ? pSheet.getLastRow() : 0;
    const pMatrix = pSheet && pLast >= 2
      ? pSheet.getRange(2, 1, pLast - 1, Math.max(pSheet.getLastColumn(), P_COLS)).getValues().map(function(r) { return padMatrixRow_(r, P_COLS); })
      : [];
    const pMap = {};
    for (let i = 0; i < pMatrix.length; i++) {
      const k = normalizeNoPeserta_(pMatrix[i][1]);
      if (k) pMap[k] = i;
    }

    let updated = 0;
    let skipped = 0;
    for (let i = 0; i < rows.length; i++) {
      const item = rows[i];
      const norm = normalizeNoPeserta_(item.noAkun || '');
      const rawStaffId = String(item.staffId || item.idPenilai || '').trim();
      const namaPenilai = String(item.namaPenilai || '').trim().replace(/\s+/g, ' ');
      if (!norm || (!rawStaffId && !namaPenilai)) {
        skipped++;
        continue;
      }
      let staffId = '';
      if (rawStaffId && staffByLookup[rawStaffId.toLowerCase()] !== undefined) {
        const pos = staffByLookup[rawStaffId.toLowerCase()];
        const target = pos < sMatrix.length ? sMatrix[pos] : newStaffRows[pos - sMatrix.length];
        if (String(target[4] || '').toLowerCase() !== 'admin') {
          const curPerms = target[9] ? (tryParseJsonSafe_(target[9]) || []) : [];
          if (Array.isArray(curPerms) && curPerms.indexOf('penilaian_rpl') === -1) {
            curPerms.push('penilaian_rpl');
            target[9] = JSON.stringify(curPerms);
            if (pos < sMatrix.length) sModified = true;
          }
        }
        staffId = String(target[0]);
      } else if (namaPenilai) {
        staffId = ensureStaffForName(namaPenilai);
      }
      if (!staffId) {
        skipped++;
        continue;
      }
      const pPos = pMap[norm];
      if (pPos === undefined) {
        skipped++;
        continue;
      }
      const pt = pMatrix[pPos];
      if (String(pt[20] || 'Aktif').toLowerCase() === 'non-aktif') {
        skipped++;
        continue;
      }
      pt[31] = safeSheetText_(staffId);
      updated++;
    }

    if (sModified && sMatrix.length > 0) {
      sSheet.getRange(2, 1, sMatrix.length, S_COLS).setValues(sMatrix);
    }
    if (newStaffRows.length > 0) {
      sSheet.getRange(2 + sMatrix.length, 1, newStaffRows.length, S_COLS).setValues(newStaffRows);
    }
    if (updated > 0 && pMatrix.length > 0 && pSheet) {
      pSheet.getRange(2, 1, pMatrix.length, P_COLS).setValues(pMatrix);
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role, actorId: session.userId, actorName: session.nama,
        targetSheet: SHEETS.PESERTA, actionType: 'PLOTTING_RPL_BATCH',
        summary: 'Import Plotting Penilai RPL: ' + updated + ' peserta diplotting, ' + newStaffRows.length + ' akun penilai baru menunggu aktivasi',
        afterData: { inserted: newStaffRows.length, updated: updated, skipped: skipped },
      });
    } else {
      bumpDataVersion_();
    }

    return { ok: true, data: { inserted: newStaffRows.length, updated: updated, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Input Massal Penilaian RPL dari Excel (Admin):
 * - Wajib Rubrik sudah difiksasi (isFixed === true).
 * - Menyimpan scores per komponen termasuk subScores (rata-rata dihitung otomatis).
 * - Memperbarui Verif_Status di Data_RPL & Verifikator_RPL di Data_Peserta bila ID Penilai valid.
 */
function handleImportRplScoresBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat melakukan input massal penilaian RPL.' };
  const rubrikRes = handleGetRplRubrik_();
  const rubrik = rubrikRes && rubrikRes.data ? rubrikRes.data : getDefaultRplRubrik_();
  if (!rubrik.isFixed) {
    return { ok: false, message: 'Rubrik RPL belum difiksasi. Silakan fixasi rubrik terlebih dahulu di menu Rubrik & Redaksi Nilai.' };
  }
  const rows = Array.isArray(payload && payload.rows) ? payload.rows : [];
  if (!rows.length) return { ok: false, message: 'Tidak ada baris nilai RPL yang dikirim.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const comps = Array.isArray(rubrik.komponen) ? rubrik.komponen : getDefaultRplRubrik_().komponen;
    const totalComps = comps.length || 5;

    const N_COLS = 11;
    const nSheet = ensureSheet_(ss, 'Nilai_RPL', [
      'No_Akun', 'Scores_JSON', 'Rata_Rata', 'Catatan_Akhir', 'Assessed_By', 'Assessed_At',
      'NIM', 'Nama_Lengkap', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
    ]);
    const nLast = nSheet.getLastRow();
    const nMatrix = nLast >= 2
      ? nSheet.getRange(2, 1, nLast - 1, Math.max(nSheet.getLastColumn(), N_COLS)).getValues().map(function(r) { return padMatrixRow_(r, N_COLS); })
      : [];
    const nMap = {};
    for (let i = 0; i < nMatrix.length; i++) {
      const k = normalizeNoPeserta_(nMatrix[i][0]);
      if (k) nMap[k] = i;
    }

    const rSheet = ss.getSheetByName(SHEETS.RPL);
    const R_COLS = 15;
    const rLast = rSheet ? rSheet.getLastRow() : 0;
    const rMatrix = rSheet && rLast >= 2
      ? rSheet.getRange(2, 1, rLast - 1, Math.max(rSheet.getLastColumn(), R_COLS)).getValues().map(function(r) { return padMatrixRow_(r, R_COLS); })
      : [];
    const rMap = {};
    for (let i = 0; i < rMatrix.length; i++) {
      const k = normalizeNoPeserta_(rMatrix[i][1]);
      if (k) rMap[k] = i;
    }

    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const P_COLS = 32;
    const pLast = pSheet ? pSheet.getLastRow() : 0;
    const pMatrix = pSheet && pLast >= 2
      ? pSheet.getRange(2, 1, pLast - 1, Math.max(pSheet.getLastColumn(), P_COLS)).getValues().map(function(r) { return padMatrixRow_(r, P_COLS); })
      : [];
    const pMap = {};
    for (let i = 0; i < pMatrix.length; i++) {
      const k = normalizeNoPeserta_(pMatrix[i][1]);
      if (k) pMap[k] = i;
    }

    const staffNameById = {};
    const sSheet = ss.getSheetByName(SHEETS.STAFF);
    if (sSheet && sSheet.getLastRow() >= 2) {
      sSheet.getRange(2, 1, sSheet.getLastRow() - 1, 4).getValues().forEach(function(sr) {
        const sid = String(sr[0] || '').trim();
        if (sid) staffNameById[sid.toLowerCase()] = { staffId: sid, nama: String(sr[3] || sid) };
      });
    }

    const newNRows = [];
    let nUpdated = 0;
    let rUpdated = 0;
    let pUpdated = 0;
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const nowText = nowWibText_();

    for (let i = 0; i < rows.length; i++) {
      const item = rows[i];
      const noAkun = cleanNoPeserta_(item.noAkun || '');
      const norm = normalizeNoPeserta_(noAkun);
      if (!norm) { skipped++; continue; }

      const pPos = pMap[norm];
      const pRef = pPos !== undefined ? pMatrix[pPos] : null;
      if (pRef && String(pRef[20] || 'Aktif').trim().toLowerCase() === 'non-aktif') {
        skipped++;
        continue;
      }

      const rawScores = item.scores && typeof item.scores === 'object' ? item.scores : {};
      const cleanScores = {};
      let assessedCount = 0;
      let scoreSum = 0;
      comps.forEach(function(c) {
        const entry = rawScores[c.key];
        if (!entry || typeof entry !== 'object') return;
        const subOut = {};
        let subSum = 0;
        let subCnt = 0;
        if (entry.subScores && typeof entry.subScores === 'object') {
          Object.keys(entry.subScores).forEach(function(sk) {
            const rawV = entry.subScores[sk];
            if (rawV !== '' && rawV !== null && rawV !== undefined && !isNaN(Number(rawV))) {
              const num = Math.max(0, Math.min(100, Number(rawV)));
              subOut[sk] = num;
              subSum += num;
              subCnt++;
            }
          });
        }
        let compNilai = '';
        if (subCnt > 0) {
          compNilai = Number((subSum / subCnt).toFixed(2));
        } else if (entry.nilai !== '' && entry.nilai !== null && entry.nilai !== undefined && !isNaN(Number(entry.nilai))) {
          compNilai = Math.max(0, Math.min(100, Number(entry.nilai)));
        }
        if (compNilai !== '') {
          assessedCount++;
          scoreSum += Number(compNilai);
          cleanScores[c.key] = {
            nilai: compNilai,
            label: subCnt > 0 ? 'Rubrik Massal' : String(entry.label || 'Input Massal'),
            subScores: subOut,
            catatan: String(entry.catatan || ''),
          };
        }
      });

      if (assessedCount === 0) { skipped++; continue; }

      const pct = totalComps > 0 ? Math.min(100, Math.round((assessedCount / totalComps) * 100)) : 0;
      const rataRata = Number((scoreSum / assessedCount).toFixed(2));
      const staffKey = String(item.staffId || item.idPenilai || '').trim().toLowerCase();
      const matchedStaff = staffKey ? staffNameById[staffKey] : null;
      const assessedByLabel = matchedStaff
        ? matchedStaff.nama + ' (' + matchedStaff.staffId + ')'
        : (item.staffId ? String(item.staffId) : session.nama);

      const snapNr = pRef
        ? {
            nim: cleanNoPeserta_(pRef[2] || '') || '-',
            namaLengkap: String(pRef[3] || '-'),
            bidangStudi: String(pRef[7] || '-'),
            kelas: String(pRef[19] || '-'),
            waliKelas: String(pRef[25] || '-'),
          }
        : resolvePesertaIdentitySnapshot_(ss, noAkun, noAkun);

      const rowVals = [
        "'" + noAkun,
        JSON.stringify(cleanScores),
        rataRata,
        safeSheetText_(item.catatanAkhir || ''),
        safeSheetText_(assessedByLabel),
        nowText,
        "'" + (snapNr.nim || '-'),
        safeSheetText_(snapNr.namaLengkap || '-'),
        safeSheetText_(snapNr.bidangStudi || '-'),
        safeSheetText_(snapNr.kelas || '-'),
        safeSheetText_(snapNr.waliKelas || '-'),
      ];

      if (nMap[norm] !== undefined) {
        const nPos = nMap[norm];
        if (nPos < nMatrix.length) {
          nMatrix[nPos] = rowVals;
          nUpdated++;
        } else {
          newNRows[nPos - nMatrix.length] = rowVals;
        }
        updated++;
      } else {
        nMap[norm] = nMatrix.length + newNRows.length;
        newNRows.push(rowVals);
        inserted++;
      }

      if (rMap[norm] !== undefined) {
        const rRow = rMatrix[rMap[norm]];
        rRow[9] = assessedCount >= totalComps
          ? 'Sudah Dinilai (' + rataRata.toFixed(1) + ')'
          : 'Proses (' + assessedCount + '/' + totalComps + ' • ' + pct + '%)';
        if (item.catatanAkhir !== undefined && item.catatanAkhir !== '') {
          rRow[10] = safeSheetText_(item.catatanAkhir);
        }
        rUpdated++;
      }

      if (matchedStaff && pRef) {
        pRef[31] = safeSheetText_(matchedStaff.staffId);
        pUpdated++;
      }
    }

    if (nUpdated > 0 && nMatrix.length > 0) {
      nSheet.getRange(2, 1, nMatrix.length, N_COLS).setValues(nMatrix);
    }
    if (newNRows.length > 0) {
      nSheet.getRange(2 + nMatrix.length, 1, newNRows.length, N_COLS).setValues(newNRows);
    }
    if (rUpdated > 0 && rSheet && rMatrix.length > 0) {
      rSheet.getRange(2, 1, rMatrix.length, R_COLS).setValues(rMatrix);
    }
    if (pUpdated > 0 && pSheet && pMatrix.length > 0) {
      pSheet.getRange(2, 1, pMatrix.length, P_COLS).setValues(pMatrix);
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role, actorId: session.userId, actorName: session.nama,
        targetSheet: 'Nilai_RPL', actionType: 'RPL_SCORES_IMPORT_BATCH',
        summary: 'Input Massal Penilaian RPL: ' + inserted + ' baru, ' + updated + ' diperbarui, ' + skipped + ' dilewati',
        afterData: { inserted: inserted, updated: updated, skipped: skipped },
      });
    } else {
      bumpDataVersion_();
    }

    return { ok: true, data: { inserted: inserted, updated: updated, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}

/**
 * ============================================================================
 *  RUBRIK & PENILAIAN RPL PANITIA NASIONAL (PUSAT)
 *  - Default kosongan (Admin mengisi Skor bulat, Bobot, TS, Mata Kuliah, Deskripsi)
 *  - Tersimpan terpisah di Rpl_Rubrik_Pusat_JSON & sheet Nilai_RPL_Pusat
 * ============================================================================
 */
function getDefaultRplRubrikPusat_() {
  const cols = [];
  for (let i = 1; i <= 6; i++) {
    cols.push({ id: 'col_' + i, skor: '', bobot: '', ts: '' });
  }
  const keys = ['pedagogik', 'perangkat', 'profesional', 'administrasi', 'inovasi'];
  const rows = keys.map(function(k) {
    const desk = {};
    cols.forEach(function(c) { desk[c.id] = ''; });
    return { key: k, kode: '', mataKuliah: '', sks: '', deskripsi: desk };
  });
  return {
    judul: 'Rubrik Penilaian RPL Panitia Nasional (Pusat)',
    deskripsi: '',
    isFixed: false,
    fixedAt: '',
    fixedVersion: 0,
    columns: cols,
    rows: rows,
  };
}

function normalizeRplRubrikPusat_(rawObj) {
  const def = getDefaultRplRubrikPusat_();
  const base = rawObj && typeof rawObj === 'object' ? rawObj : def;
  const cols = Array.isArray(base.columns) && base.columns.length > 0
    ? base.columns.map(function(c, idx) {
        return {
          id: String(c.id || ('col_' + (idx + 1))),
          skor: c.skor === null || c.skor === undefined ? '' : String(c.skor).trim(),
          bobot: c.bobot === null || c.bobot === undefined ? '' : String(c.bobot).trim(),
          ts: c.ts === null || c.ts === undefined ? '' : String(c.ts).trim(),
        };
      })
    : def.columns;
  const rows = Array.isArray(base.rows) && base.rows.length > 0
    ? base.rows.map(function(r, idx) {
        const desk = {};
        const srcDesk = r && r.deskripsi && typeof r.deskripsi === 'object' ? r.deskripsi : {};
        cols.forEach(function(c) {
          desk[c.id] = srcDesk[c.id] === null || srcDesk[c.id] === undefined ? '' : String(srcDesk[c.id]);
        });
        return {
          key: String(r.key || ('row_' + (idx + 1))),
          kode: String(r.kode || ''),
          mataKuliah: String(r.mataKuliah || ''),
          sks: String(r.sks || ''),
          deskripsi: desk,
        };
      })
    : def.rows;
  return {
    judul: String(base.judul || def.judul),
    deskripsi: String(base.deskripsi || ''),
    isFixed: Boolean(base.isFixed),
    fixedAt: String(base.fixedAt || ''),
    fixedVersion: Number(base.fixedVersion || 0),
    columns: cols,
    rows: rows,
  };
}

function clearAllRplScoresPusat_(ss) {
  let clearedCount = 0;
  const nSheet = ss.getSheetByName('Nilai_RPL_Pusat');
  if (nSheet && nSheet.getLastRow() >= 2) {
    clearedCount = nSheet.getLastRow() - 1;
    nSheet.getRange(2, 1, clearedCount, Math.max(nSheet.getLastColumn(), 12)).clearContent();
  }
  return clearedCount;
}

function parseBobotNumber_(val) {
  if (val === '' || val === null || val === undefined) return NaN;
  return Number(String(val).trim().replace(',', '.'));
}

function handleGetRplRubrikPusat_() {
  const settings = getSystemSettingsMap_();
  const raw = settings['Rpl_Rubrik_Pusat_JSON'];
  if (raw) {
    try {
      return { ok: true, data: normalizeRplRubrikPusat_(JSON.parse(raw)) };
    } catch {}
  }
  return { ok: true, data: getDefaultRplRubrikPusat_() };
}

function handleSaveRplRubrikPusat_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengubah rubrik RPL Pusat.' };
  const currentRes = handleGetRplRubrikPusat_();
  const current = currentRes && currentRes.data ? currentRes.data : getDefaultRplRubrikPusat_();
  const inputRubrik = payload && payload.rubrik ? payload.rubrik : current;
  const normalized = normalizeRplRubrikPusat_(inputRubrik);
  const isFixAction = payload && payload.action === 'fix';
  const shouldClearScores = Boolean(payload && payload.clearScores);
  let clearedScores = 0;

  if (isFixAction) {
    const validCols = normalized.columns.filter(function(c) { return c.skor !== '' && !isNaN(Number(c.skor)); });
    if (!validCols.length) {
      return { ok: false, message: 'Isi minimal 1 nilai Skor bulat pada kolom rubrik sebelum memfixasi.' };
    }
    normalized.isFixed = true;
    normalized.fixedAt = nowWibText_();
    normalized.fixedVersion = Number(current.fixedVersion || 0) + 1;
    if (shouldClearScores) {
      clearedScores = clearAllRplScoresPusat_(getMasterSpreadsheet_());
    }
  } else {
    if (current.isFixed) {
      clearedScores = clearAllRplScoresPusat_(getMasterSpreadsheet_());
      normalized.isFixed = false;
      normalized.fixedAt = '';
      normalized.fixedVersion = Number(current.fixedVersion || 0);
    } else {
      normalized.isFixed = false;
      normalized.fixedAt = '';
      normalized.fixedVersion = Number(current.fixedVersion || 0);
    }
  }

  handleUpdateSystemSettings_(session, { settings: { Rpl_Rubrik_Pusat_JSON: JSON.stringify(normalized) } });

  if (clearedScores > 0 || isFixAction) {
    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: isFixAction ? 'System_Settings' : 'Nilai_RPL_Pusat',
      actionType: isFixAction ? 'RPL_RUBRIK_PUSAT_FIXED' : 'RPL_RUBRIK_PUSAT_RESET_SCORES',
      summary: isFixAction
        ? 'Fixasi Rubrik RPL Pusat versi ' + normalized.fixedVersion
        : 'Rubrik RPL Pusat diubah setelah fixasi — ' + clearedScores + ' nilai Pusat dikosongkan otomatis',
      afterData: { isFixed: normalized.isFixed, fixedVersion: normalized.fixedVersion, clearedScores: clearedScores },
    });
  }
  return { ok: true, data: normalized, meta: { clearedScores: clearedScores } };
}

function handleListRplPusatScores_(session) {
  if (session.role !== 'admin' && !hasPermission_(session, 'penilaian_rpl')) {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const ss = getMasterSpreadsheet_();
  const nSheet = ensureSheet_(ss, 'Nilai_RPL_Pusat', [
    'No_Akun', 'Scores_JSON', 'Rata_Rata', 'Bobot_Rata_Rata', 'Catatan_Akhir', 'Assessed_By', 'Assessed_At',
    'NIM', 'Nama_Lengkap', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
  ]);
  const map = {};
  if (nSheet.getLastRow() >= 2) {
    nSheet.getRange(2, 1, nSheet.getLastRow() - 1, 7).getValues().forEach(function(r) {
      const ak = cleanNoPeserta_(r[0]);
      if (!ak) return;
      map[ak] = {
        scores: tryParseJsonSafe_(r[1]) || {},
        rataRata: Number(r[2] || 0),
        bobotRataRata: Number(r[3] || 0),
        catatanAkhir: String(r[4] || ''),
        assessedBy: String(r[5] || ''),
        assessedAt: toWibIso_(r[6]),
      };
    });
  }
  return { ok: true, data: map };
}

function handleSaveRplAssessmentPusat_(session, payload) {
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  const rubrik = handleGetRplRubrikPusat_().data;
  const rowsDef = Array.isArray(rubrik.rows) ? rubrik.rows : [];
  const colsDef = Array.isArray(rubrik.columns) ? rubrik.columns : [];
  const bobotBySkor = {};
  colsDef.forEach(function(c) {
    if (c.skor !== '' && !isNaN(Number(c.skor))) {
      bobotBySkor[String(Math.round(Number(c.skor)))] = parseBobotNumber_(c.bobot);
    }
  });

  const rawScores = payload.scores || {};
  let cnt = 0; let sumSkor = 0; let sumBobot = 0; let bobotCnt = 0;
  const cleanScores = {};
  rowsDef.forEach(function(rd) {
    const entry = rawScores[rd.key];
    if (!entry || entry.nilai === '' || entry.nilai === null || entry.nilai === undefined || isNaN(Number(entry.nilai))) return;
    const skorNum = Math.round(Number(entry.nilai));
    const bobotVal = entry.bobot !== undefined && entry.bobot !== '' && !isNaN(parseBobotNumber_(entry.bobot))
      ? parseBobotNumber_(entry.bobot)
      : bobotBySkor[String(skorNum)];
    cleanScores[rd.key] = {
      nilai: skorNum,
      bobot: isFinite(bobotVal) ? bobotVal : '',
      colId: String(entry.colId || ''),
      catatan: String(entry.catatan || ''),
    };
    cnt++;
    sumSkor += skorNum;
    if (isFinite(bobotVal)) { sumBobot += bobotVal; bobotCnt++; }
  });

  const avgSkor = cnt > 0 ? Number((sumSkor / cnt).toFixed(2)) : 0;
  const avgBobot = bobotCnt > 0 ? Number((sumBobot / bobotCnt).toFixed(2)) : 0;

  const ss = getMasterSpreadsheet_();
  const nSheet = ensureSheet_(ss, 'Nilai_RPL_Pusat', [
    'No_Akun', 'Scores_JSON', 'Rata_Rata', 'Bobot_Rata_Rata', 'Catatan_Akhir', 'Assessed_By', 'Assessed_At',
    'NIM', 'Nama_Lengkap', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
  ]);
  const data = nSheet.getDataRange().getValues();
  let targetRow = -1;
  for (let i = 1; i < data.length; i++) {
    if (cleanNoPeserta_(data[i][0]) === noAkun) { targetRow = i + 1; break; }
  }
  const snapNr = resolvePesertaIdentitySnapshot_(ss, noAkun, payload.nama || noAkun);
  const rowVals = [
    "'" + noAkun,
    JSON.stringify(cleanScores),
    avgSkor,
    avgBobot,
    safeSheetText_(payload.catatanAkhir || ''),
    session.nama,
    nowWibText_(),
    "'" + (snapNr.nim || '-'),
    safeSheetText_(snapNr.namaLengkap || '-'),
    safeSheetText_(snapNr.bidangStudi || '-'),
    safeSheetText_(snapNr.kelas || '-'),
    safeSheetText_(snapNr.waliKelas || '-'),
  ];
  if (targetRow !== -1) nSheet.getRange(targetRow, 1, 1, rowVals.length).setValues([rowVals]);
  else nSheet.appendRow(rowVals);

  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetNoAkun: noAkun, targetNama: payload.nama || noAkun,
    targetSheet: 'Nilai_RPL_Pusat', actionType: 'PENILAIAN_RPL_PUSAT',
    summary: 'Simpan Nilai RPL Pusat ' + cnt + '/' + rowsDef.length + ' (Skor: ' + avgSkor.toFixed(1) + ', Bobot: ' + avgBobot.toFixed(2) + ')',
    afterData: { cnt: cnt, avgSkor: avgSkor, avgBobot: avgBobot },
    catatan: payload.catatanAkhir || '',
  });
  return { ok: true, data: { rataRata: avgSkor, bobotRataRata: avgBobot } };
}

function handleImportRplScoresPusatBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const rubrik = handleGetRplRubrikPusat_().data;
  if (!rubrik.isFixed) {
    return { ok: false, message: 'Rubrik RPL (Pusat) belum difiksasi. Silakan fixasi terlebih dahulu.' };
  }
  const rows = Array.isArray(payload && payload.rows) ? payload.rows : [];
  if (!rows.length) return { ok: false, message: 'Tidak ada baris nilai Pusat.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const rowsDef = Array.isArray(rubrik.rows) ? rubrik.rows : [];
    const bobotBySkor = {};
    (rubrik.columns || []).forEach(function(c) {
      if (c.skor !== '' && !isNaN(Number(c.skor))) {
        bobotBySkor[String(Math.round(Number(c.skor)))] = parseBobotNumber_(c.bobot);
      }
    });

    const N_COLS = 12;
    const nSheet = ensureSheet_(ss, 'Nilai_RPL_Pusat', [
      'No_Akun', 'Scores_JSON', 'Rata_Rata', 'Bobot_Rata_Rata', 'Catatan_Akhir', 'Assessed_By', 'Assessed_At',
      'NIM', 'Nama_Lengkap', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
    ]);
    const nLast = nSheet.getLastRow();
    const nMatrix = nLast >= 2
      ? nSheet.getRange(2, 1, nLast - 1, Math.max(nSheet.getLastColumn(), N_COLS)).getValues().map(function(r) { return padMatrixRow_(r, N_COLS); })
      : [];
    const nMap = {};
    for (let i = 0; i < nMatrix.length; i++) {
      const k = normalizeNoPeserta_(nMatrix[i][0]);
      if (k) nMap[k] = i;
    }

    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const P_COLS = 32;
    const pLast = pSheet ? pSheet.getLastRow() : 0;
    const pMatrix = pSheet && pLast >= 2
      ? pSheet.getRange(2, 1, pLast - 1, Math.max(pSheet.getLastColumn(), P_COLS)).getValues().map(function(r) { return padMatrixRow_(r, P_COLS); })
      : [];
    const pMap = {};
    for (let i = 0; i < pMatrix.length; i++) {
      const k = normalizeNoPeserta_(pMatrix[i][1]);
      if (k) pMap[k] = i;
    }

    const staffNameById = {};
    const sSheet = ss.getSheetByName(SHEETS.STAFF);
    if (sSheet && sSheet.getLastRow() >= 2) {
      sSheet.getRange(2, 1, sSheet.getLastRow() - 1, 4).getValues().forEach(function(sr) {
        const sid = String(sr[0] || '').trim();
        if (sid) staffNameById[sid.toLowerCase()] = { staffId: sid, nama: String(sr[3] || sid) };
      });
    }

    const newNRows = [];
    let nUpdated = 0; let pUpdated = 0; let inserted = 0; let updated = 0; let skipped = 0;
    const nowText = nowWibText_();

    for (let i = 0; i < rows.length; i++) {
      const item = rows[i];
      const noAkun = cleanNoPeserta_(item.noAkun || '');
      const norm = normalizeNoPeserta_(noAkun);
      if (!norm) { skipped++; continue; }
      const pRef = pMap[norm] !== undefined ? pMatrix[pMap[norm]] : null;
      if (pRef && String(pRef[20] || 'Aktif').trim().toLowerCase() === 'non-aktif') { skipped++; continue; }

      const rawScores = item.scores && typeof item.scores === 'object' ? item.scores : {};
      const cleanScores = {};
      let cnt = 0; let sumSkor = 0; let sumBobot = 0; let bobotCnt = 0;
      rowsDef.forEach(function(rd) {
        const entry = rawScores[rd.key];
        if (!entry || entry.nilai === '' || entry.nilai === null || entry.nilai === undefined || isNaN(Number(entry.nilai))) return;
        const skorNum = Math.round(Number(entry.nilai));
        const bobotVal = entry.bobot !== undefined && entry.bobot !== '' && !isNaN(parseBobotNumber_(entry.bobot))
          ? parseBobotNumber_(entry.bobot)
          : bobotBySkor[String(skorNum)];
        cleanScores[rd.key] = {
          nilai: skorNum,
          bobot: isFinite(bobotVal) ? bobotVal : '',
          catatan: String(entry.catatan || ''),
        };
        cnt++;
        sumSkor += skorNum;
        if (isFinite(bobotVal)) { sumBobot += bobotVal; bobotCnt++; }
      });
      if (cnt === 0) { skipped++; continue; }

      const avgSkor = Number((sumSkor / cnt).toFixed(2));
      const avgBobot = bobotCnt > 0 ? Number((sumBobot / bobotCnt).toFixed(2)) : 0;
      const stKey = String(item.staffId || item.idPenilai || '').trim().toLowerCase();
      const matchedStaff = stKey ? staffNameById[stKey] : null;
      const assessedByLabel = matchedStaff ? matchedStaff.nama + ' (' + matchedStaff.staffId + ')' : (item.staffId || session.nama);
      const snapNr = pRef
        ? { nim: cleanNoPeserta_(pRef[2] || '') || '-', namaLengkap: String(pRef[3] || '-'), bidangStudi: String(pRef[7] || '-'), kelas: String(pRef[19] || '-'), waliKelas: String(pRef[25] || '-') }
        : resolvePesertaIdentitySnapshot_(ss, noAkun, noAkun);

      const rowVals = [
        "'" + noAkun,
        JSON.stringify(cleanScores),
        avgSkor,
        avgBobot,
        safeSheetText_(item.catatanAkhir || ''),
        safeSheetText_(assessedByLabel),
        nowText,
        "'" + (snapNr.nim || '-'),
        safeSheetText_(snapNr.namaLengkap || '-'),
        safeSheetText_(snapNr.bidangStudi || '-'),
        safeSheetText_(snapNr.kelas || '-'),
        safeSheetText_(snapNr.waliKelas || '-'),
      ];

      if (nMap[norm] !== undefined) {
        const nPos = nMap[norm];
        if (nPos < nMatrix.length) { nMatrix[nPos] = rowVals; nUpdated++; }
        else { newNRows[nPos - nMatrix.length] = rowVals; }
        updated++;
      } else {
        nMap[norm] = nMatrix.length + newNRows.length;
        newNRows.push(rowVals);
        inserted++;
      }
      if (matchedStaff && pRef) { pRef[31] = safeSheetText_(matchedStaff.staffId); pUpdated++; }
    }

    if (nUpdated > 0 && nMatrix.length > 0) nSheet.getRange(2, 1, nMatrix.length, N_COLS).setValues(nMatrix);
    if (newNRows.length > 0) nSheet.getRange(2 + nMatrix.length, 1, newNRows.length, N_COLS).setValues(newNRows);
    if (pUpdated > 0 && pSheet && pMatrix.length > 0) pSheet.getRange(2, 1, pMatrix.length, P_COLS).setValues(pMatrix);

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role, actorId: session.userId, actorName: session.nama,
        targetSheet: 'Nilai_RPL_Pusat', actionType: 'RPL_PUSAT_SCORES_IMPORT_BATCH',
        summary: 'Input Massal Nilai RPL (Pusat): ' + inserted + ' baru, ' + updated + ' diperbarui, ' + skipped + ' dilewati',
        afterData: { inserted: inserted, updated: updated, skipped: skipped },
      });
    } else {
      bumpDataVersion_();
    }
    return { ok: true, data: { inserted: inserted, updated: updated, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}
