/**
 * ============================================================================
 *  SERVICES PRA UKIN — Preservasi Logic 3. Code.gs + Verifikasi + Log_Update
 * ============================================================================
 */

function getPraUkinByAkun_(noAkun) {
  const ss = getMasterSpreadsheet_();
  const sheetUkin = ss.getSheetByName(SHEETS.PRA_UKIN);
  if (!sheetUkin || sheetUkin.getLastRow() < 2) {
    return {
      linkVideo: '',
      linkPerangkat: '',
      verifVideo: 'Belum Dinilai',
      verifPerangkat: 'Belum Dinilai',
      catatanVideo: '',
      catatanPerangkat: '',
      verifikator: '',
    };
  }

  const rows = sheetUkin.getRange(2, 1, sheetUkin.getLastRow() - 1, 11).getValues();
  const normTarget = normalizeNoPeserta_(noAkun);
  for (let i = 0; i < rows.length; i++) {
    if (normalizeNoPeserta_(rows[i][0]) === normTarget) {
      return {
        row: i + 2,
        linkVideo: String(rows[i][3] || ''),
        linkPerangkat: String(rows[i][4] || ''),
        verifVideo: String(rows[i][5] || 'Belum Dinilai'),
        verifPerangkat: String(rows[i][6] || 'Belum Dinilai'),
        catatanVideo: String(rows[i][7] || ''),
        catatanPerangkat: String(rows[i][8] || ''),
        verifikator: String(rows[i][9] || ''),
      };
    }
  }
  return {
    linkVideo: '',
    linkPerangkat: '',
    verifVideo: 'Belum Dinilai',
    verifPerangkat: 'Belum Dinilai',
    catatanVideo: '',
    catatanPerangkat: '',
    verifikator: '',
  };
}

function handleGetPraUkin_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, false);
  return { ok: true, data: getPraUkinByAkun_(noAkun) };
}

function handleUpdatePraUkinLinks_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, true);
  const videoUrl = String(payload.videoUrl || '').trim();
  const perangkatUrl = String(payload.perangkatUrl || '').trim();

  if (!videoUrl || !perangkatUrl) {
    return { ok: false, message: 'Kedua link (Video & Perangkat) wajib diisi!' };
  }
  if (videoUrl.indexOf('drive.google.com/') === -1 || perangkatUrl.indexOf('drive.google.com/') === -1) {
    return { ok: false, message: 'Harap masukkan Link Google Drive yang benar!' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSheet_(ss, SHEETS.PRA_UKIN, [
      'No_Akun', 'NIM', 'Nama', 'Link_Video', 'Link_Perangkat',
      'Verif_Video', 'Verif_Perangkat', 'Catatan_Video', 'Catatan_Perangkat', 'Verifikator', 'Updated_At',
      'Bidang_Studi', 'Kelas', 'Wali_Kelas'
    ]);
    const existing = getPraUkinByAkun_(noAkun);
    const snapUkin = resolvePesertaIdentitySnapshot_(ss, noAkun, payload.nama || session.nama);
    const nextVideo = existing.verifVideo === 'Sesuai' ? existing.linkVideo : videoUrl;
    const nextPerangkat = existing.verifPerangkat === 'Sesuai' ? existing.linkPerangkat : perangkatUrl;
    const wibNow = nowWibText_();

    if (existing.row) {
      sheet.getRange(existing.row, 2, 1, 2).setValues([["'" + (snapUkin.nim || '-'), safeSheetText_(snapUkin.namaLengkap || '-')]]);
      sheet.getRange(existing.row, 4, 1, 2).setValues([[nextVideo, nextPerangkat]]);
      sheet.getRange(existing.row, 11, 1, 4).setValues([[
        wibNow,
        safeSheetText_(snapUkin.bidangStudi || '-'),
        safeSheetText_(snapUkin.kelas || '-'),
        safeSheetText_(snapUkin.waliKelas || '-'),
      ]]);
    } else {
      sheet.appendRow([
        "'" + cleanNoPeserta_(noAkun),
        "'" + (snapUkin.nim || '-'),
        safeSheetText_(snapUkin.namaLengkap || '-'),
        nextVideo,
        nextPerangkat,
        'Belum Dinilai',
        'Belum Dinilai',
        '',
        '',
        '',
        wibNow,
        safeSheetText_(snapUkin.bidangStudi || '-'),
        safeSheetText_(snapUkin.kelas || '-'),
        safeSheetText_(snapUkin.waliKelas || '-'),
      ]);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: payload.nama || session.nama,
      targetSheet: SHEETS.PRA_UKIN,
      actionType: existing.row ? 'UPDATE' : 'CREATE',
      summary: 'Memperbarui link Video & Perangkat Pra UKIN',
      beforeData: { linkVideo: existing.linkVideo, linkPerangkat: existing.linkPerangkat },
      afterData: { linkVideo: nextVideo, linkPerangkat: nextPerangkat },
    });

    return {
      ok: true,
      data: {
        message: 'Data UKIN berhasil disimpan!',
        praUkin: getPraUkinByAkun_(noAkun),
      },
    };
  } finally {
    lock.releaseLock();
  }
}

function handleVerifyPraUkin_(session, payload) {
  if (session.role !== 'admin' && !hasPermission_(session, 'verifikasi_pra_ukin')) {
    return { ok: false, message: 'Akses ditolak. Diperlukan izin Verifikasi Pra UKIN.' };
  }
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  if (!noAkun) return { ok: false, message: 'No Akun wajib diisi.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSheet_(ss, SHEETS.PRA_UKIN, [
      'No_Akun', 'NIM', 'Nama', 'Link_Video', 'Link_Perangkat',
      'Verif_Video', 'Verif_Perangkat', 'Catatan_Video', 'Catatan_Perangkat', 'Verifikator', 'Updated_At',
      'Bidang_Studi', 'Kelas', 'Wali_Kelas'
    ]);
    const existing = getPraUkinByAkun_(noAkun);
    const snapV = resolvePesertaIdentitySnapshot_(ss, noAkun, payload.nama || '');
    const verifVideo = payload.verifVideo || existing.verifVideo || 'Belum Dinilai';
    const verifPerangkat = payload.verifPerangkat || existing.verifPerangkat || 'Belum Dinilai';
    const catatanVideo = safeSheetText_(payload.catatanVideo || '');
    const catatanPerangkat = safeSheetText_(payload.catatanPerangkat || '');
    const wibNowV = nowWibText_();

    if (existing.row) {
      sheet.getRange(existing.row, 6, 1, 9).setValues([[
        verifVideo, verifPerangkat, catatanVideo, catatanPerangkat, session.nama, wibNowV,
        safeSheetText_(snapV.bidangStudi || '-'),
        safeSheetText_(snapV.kelas || '-'),
        safeSheetText_(snapV.waliKelas || '-')
      ]]);
    } else {
      sheet.appendRow([
        "'" + noAkun, "'" + (snapV.nim || '-'), safeSheetText_(snapV.namaLengkap || '-'), '', '',
        verifVideo, verifPerangkat, catatanVideo, catatanPerangkat, session.nama, wibNowV,
        safeSheetText_(snapV.bidangStudi || '-'),
        safeSheetText_(snapV.kelas || '-'),
        safeSheetText_(snapV.waliKelas || '-')
      ]);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: payload.nama || '',
      targetSheet: SHEETS.PRA_UKIN,
      actionType: 'VERIFIKASI',
      summary: 'Verifikasi Pra UKIN (' + verifVideo + ' / ' + verifPerangkat + ')',
      beforeData: { verifVideo: existing.verifVideo, verifPerangkat: existing.verifPerangkat },
      afterData: { verifVideo: verifVideo, verifPerangkat: verifPerangkat },
      catatan: 'Video: ' + catatanVideo + ' | Perangkat: ' + catatanPerangkat,
    });

    return { ok: true, data: getPraUkinByAkun_(noAkun) };
  } finally {
    lock.releaseLock();
  }
}

function handleImportPraUkinBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const rows = Array.isArray(payload.rows) ? payload.rows : [];
  if (!rows.length) return { ok: false, message: 'Tidak ada baris Pra UKIN.' };
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSheet_(ss, SHEETS.PRA_UKIN, [
      'No_Akun', 'NIM', 'Nama', 'Link_Video', 'Link_Perangkat',
      'Verif_Video', 'Verif_Perangkat', 'Catatan_Video', 'Catatan_Perangkat', 'Verifikator', 'Updated_At',
      'Bidang_Studi', 'Kelas', 'Wali_Kelas'
    ]);
    const U_COLS = 14;
    const uLast = sheet.getLastRow();
    const uMatrix = uLast >= 2
      ? sheet.getRange(2, 1, uLast - 1, Math.max(sheet.getLastColumn(), U_COLS)).getValues().map(function(r) { return padMatrixRow_(r, U_COLS); })
      : [];
    const uMap = {};
    for (let i = 0; i < uMatrix.length; i++) {
      const k = normalizeNoPeserta_(uMatrix[i][0]);
      if (k) uMap[k] = i;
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

    const newURows = [];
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

      const uPos = uMap[norm];
      const pRef = pMap[norm] !== undefined ? pMatrix[pMap[norm]] : null;
      if (uPos !== undefined) {
        const target = uPos < uMatrix.length ? uMatrix[uPos] : newURows[uPos - uMatrix.length];
        if (pRef && pRef[2]) target[1] = "'" + cleanNoPeserta_(pRef[2]);
        if (item.linkVideo) target[3] = safeSheetText_(item.linkVideo);
        if (item.linkPerangkat) target[4] = safeSheetText_(item.linkPerangkat);
        if (item.verifVideo) target[5] = safeSheetText_(item.verifVideo);
        if (item.verifPerangkat) target[6] = safeSheetText_(item.verifPerangkat);
        target[10] = nowWibText_();
        if (pRef) {
          target[11] = safeSheetText_(pRef[7] || '-');
          target[12] = safeSheetText_(pRef[19] || '-');
          target[13] = safeSheetText_(pRef[25] || '-');
        }
        if (uPos < uMatrix.length) updatedExisting++;
      } else {
        uMap[norm] = uMatrix.length + newURows.length;
        newURows.push([
          "'" + noAkun,
          "'" + ((pRef && pRef[2] ? cleanNoPeserta_(pRef[2]) : '') || '-'),
          safeSheetText_(item.nama || (pRef ? pRef[3] : '') || '-'),
          safeSheetText_(item.linkVideo || ''), safeSheetText_(item.linkPerangkat || ''),
          safeSheetText_(item.verifVideo || 'Belum Dinilai'), safeSheetText_(item.verifPerangkat || 'Belum Dinilai'),
          '', '', session.nama, nowWibText_(),
          safeSheetText_((pRef && pRef[7] ? String(pRef[7]) : '') || '-'),
          safeSheetText_((pRef && pRef[19] ? String(pRef[19]) : '') || '-'),
          safeSheetText_((pRef && pRef[25] ? String(pRef[25]) : '') || '-')
        ]);
      }

      if (item.verifikatorUkin !== undefined && pMap[norm] !== undefined) {
        const pt = pMatrix[pMap[norm]];
        if (String(pt[20] || 'Aktif').toLowerCase() !== 'non-aktif') {
          pt[30] = safeSheetText_(item.verifikatorUkin);
          pUpdated++;
        }
      }
      total++;
    }

    if (updatedExisting > 0 && uMatrix.length > 0) {
      sheet.getRange(2, 1, uMatrix.length, U_COLS).setValues(uMatrix);
    }
    if (newURows.length > 0) {
      sheet.getRange(2 + uMatrix.length, 1, newURows.length, U_COLS).setValues(newURows);
    }
    if (pUpdated > 0 && pMatrix.length > 0 && pSheet) {
      pSheet.getRange(2, 1, pMatrix.length, P_COLS).setValues(pMatrix);
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role, actorId: session.userId, actorName: session.nama,
        targetSheet: SHEETS.PRA_UKIN, actionType: 'UKIN_IMPORT',
        summary: 'Import Batch Pra UKIN (' + total + ' peserta diproses' + (payload.totalRows ? ' dari ' + payload.totalRows : '') + ')',
      });
    } else {
      bumpDataVersion_();
    }
    return { ok: true, data: { updated: total, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}
