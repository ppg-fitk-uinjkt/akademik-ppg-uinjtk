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
      'Verif_Video', 'Verif_Perangkat', 'Catatan_Video', 'Catatan_Perangkat', 'Verifikator', 'Updated_At'
    ]);
    const existing = getPraUkinByAkun_(noAkun);
    const nextVideo = existing.verifVideo === 'Sesuai' ? existing.linkVideo : videoUrl;
    const nextPerangkat = existing.verifPerangkat === 'Sesuai' ? existing.linkPerangkat : perangkatUrl;

    if (existing.row) {
      sheet.getRange(existing.row, 4, 1, 2).setValues([[nextVideo, nextPerangkat]]);
      sheet.getRange(existing.row, 11).setValue(new Date());
    } else {
      sheet.appendRow([
        "'" + cleanNoPeserta_(noAkun),
        payload.nim || '',
        payload.nama || session.nama,
        nextVideo,
        nextPerangkat,
        'Belum Dinilai',
        'Belum Dinilai',
        '',
        '',
        '',
        new Date(),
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
  if (session.role !== 'admin' && session.role !== 'wali_kelas' && !hasPermission_(session, 'verifikasi_pra_ukin')) {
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
      'Verif_Video', 'Verif_Perangkat', 'Catatan_Video', 'Catatan_Perangkat', 'Verifikator', 'Updated_At'
    ]);
    const existing = getPraUkinByAkun_(noAkun);
    const verifVideo = payload.verifVideo || existing.verifVideo || 'Belum Dinilai';
    const verifPerangkat = payload.verifPerangkat || existing.verifPerangkat || 'Belum Dinilai';
    const catatanVideo = safeSheetText_(payload.catatanVideo || '');
    const catatanPerangkat = safeSheetText_(payload.catatanPerangkat || '');

    if (existing.row) {
      sheet.getRange(existing.row, 6, 1, 6).setValues([[
        verifVideo, verifPerangkat, catatanVideo, catatanPerangkat, session.nama, new Date()
      ]]);
    } else {
      sheet.appendRow([
        "'" + noAkun, payload.nim || '', payload.nama || '', '', '',
        verifVideo, verifPerangkat, catatanVideo, catatanPerangkat, session.nama, new Date()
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
  lock.waitLock(20000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSheet_(ss, SHEETS.PRA_UKIN, [
      'No_Akun', 'NIM', 'Nama', 'Link_Video', 'Link_Perangkat',
      'Verif_Video', 'Verif_Perangkat', 'Catatan_Video', 'Catatan_Perangkat', 'Verifikator', 'Updated_At'
    ]);
    let updated = 0;
    rows.forEach(function(item) {
      const noAkun = cleanNoPeserta_(item.noAkun || '');
      if (!noAkun) return;
      const existing = getPraUkinByAkun_(noAkun);
      const vid = item.linkVideo || existing.linkVideo || '';
      const per = item.linkPerangkat || existing.linkPerangkat || '';
      const v1 = item.verifVideo || existing.verifVideo || 'Belum Dinilai';
      const v2 = item.verifPerangkat || existing.verifPerangkat || 'Belum Dinilai';
      if (existing.row) {
        sheet.getRange(existing.row, 4, 1, 4).setValues([[vid, per, v1, v2]]);
        sheet.getRange(existing.row, 11).setValue(new Date());
      } else {
        sheet.appendRow(["'" + noAkun, '', item.nama || '', vid, per, v1, v2, '', '', session.nama, new Date()]);
      }
      if (item.verifikatorUkin !== undefined) {
        const pSheet = ss.getSheetByName(SHEETS.PESERTA);
        const pIdx = findUniqueNoPesertaRow_(pSheet, noAkun);
        if (pIdx !== -1 && String(pSheet.getRange(pIdx, 21).getValue() || 'Aktif').toLowerCase() !== 'non-aktif') {
          pSheet.getRange(pIdx, 31).setValue(safeSheetText_(item.verifikatorUkin));
        }
      }
      updated++;
    });
    appendAuditLog_({
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: SHEETS.PRA_UKIN, actionType: 'UKIN_IMPORT',
      summary: 'Import Batch Pra UKIN (' + updated + ' peserta)',
    });
    return { ok: true, data: { updated: updated } };
  } finally {
    lock.releaseLock();
  }
}
