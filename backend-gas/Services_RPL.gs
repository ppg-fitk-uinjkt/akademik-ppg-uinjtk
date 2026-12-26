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

function getDefaultRplRubrik_() {
  return {
    judul: 'Rubrik Penilaian Portofolio RPL (6 Tahun Terakhir)',
    deskripsi: 'Berikan penilaian per komponen berdasarkan kelengkapan, keaslian, dan relevansi bukti pada folder Google Drive peserta.',
    komponen: [
      {
        key: 'pedagogik',
        judul: 'Pengembangan Kompetensi Pedagogik',
        redaksi: 'Menilai keikutsertaan seminar, diklat, workshop, KKG/MGMP, atau sertifikat peningkatan kompetensi pedagogik.',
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

function handleGetRplRubrik_() {
  const settings = getSystemSettingsMap_();
  const raw = settings['Rpl_Rubrik_JSON'];
  if (raw) {
    try {
      return { ok: true, data: JSON.parse(raw) };
    } catch {}
  }
  return { ok: true, data: getDefaultRplRubrik_() };
}

function handleSaveRplRubrik_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengubah rubrik RPL.' };
  const rubrik = payload && payload.rubrik ? payload.rubrik : null;
  if (!rubrik || !Array.isArray(rubrik.komponen)) return { ok: false, message: 'Format rubrik tidak valid.' };
  handleUpdateSystemSettings_(session, { settings: { Rpl_Rubrik_JSON: JSON.stringify(rubrik) } });
  return { ok: true, data: rubrik };
}

function handleListRplForAssessor_(session) {
  if (session.role !== 'admin' && !hasPermission_(session, 'penilaian_rpl')) {
    return { ok: false, message: 'Akses ditolak. Diperlukan izin Penilaian RPL dari Admin.' };
  }
  const ss = getMasterSpreadsheet_();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const rSheet = ss.getSheetByName(SHEETS.RPL);
  const nSheet = ensureSheet_(ss, 'Nilai_RPL', ['No_Akun', 'Scores_JSON', 'Rata_Rata', 'Catatan_Akhir', 'Assessed_By', 'Assessed_At']);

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
    nSheet.getRange(2, 1, nSheet.getLastRow() - 1, 6).getValues().forEach(function(r, idx) {
      const akun = cleanNoPeserta_(r[0]);
      if (!akun) return;
      scoreMap[akun] = {
        rowIdx: idx + 2,
        scores: tryParseJsonSafe_(r[1]) || {},
        rataRata: Number(r[2] || 0),
        catatanAkhir: String(r[3] || ''),
        assessedBy: String(r[4] || ''),
        assessedAt: toWibIso_(r[5]),
      };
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

  const scoresObj = payload.scores || {};
  const rubrikRes = handleGetRplRubrik_();
  const comps = (rubrikRes && rubrikRes.data && Array.isArray(rubrikRes.data.komponen) && rubrikRes.data.komponen.length)
    ? rubrikRes.data.komponen
    : getDefaultRplRubrik_().komponen;
  const totalComps = comps.length || 5;
  let assessedCount = 0;
  let scoreSum = 0;
  comps.forEach(function(c) {
    const raw = scoresObj[c.key] ? scoresObj[c.key].nilai : '';
    if (raw !== '' && raw !== null && raw !== undefined && !isNaN(Number(raw))) {
      assessedCount++;
      scoreSum += Number(raw);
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
      const namaPenilai = String(item.namaPenilai || '').trim().replace(/\s+/g, ' ');
      if (!norm || !namaPenilai) {
        skipped++;
        continue;
      }
      const staffId = ensureStaffForName(namaPenilai);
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
