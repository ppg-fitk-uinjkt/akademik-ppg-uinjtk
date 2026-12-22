/**
 * ============================================================================
 *  SERVICES AUDIT — Pencatatan Otomatis Perubahan Data ke Sheet 'Log_Update'
 * ============================================================================
 */

function appendAuditLog_(entry) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSheet_(ss, SHEETS.LOG_UPDATE, [
      'Log_ID', 'Timestamp', 'Actor_Role', 'Actor_ID', 'Actor_Name', 'Target_No_Akun',
      'Target_Nama', 'Target_Sheet', 'Action_Type', 'Summary', 'Before_Data_JSON',
      'After_Data_JSON', 'Catatan', 'Bukti_URL'
    ]);

    const logId = 'LOG-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
    sheet.appendRow([
      logId,
      new Date(),
      entry.actorRole || '',
      "'" + String(entry.actorId || ''),
      entry.actorName || '',
      entry.targetNoAkun ? "'" + String(entry.targetNoAkun) : '',
      entry.targetNama || '',
      entry.targetSheet || '',
      entry.actionType || 'UPDATE',
      entry.summary || '',
      entry.beforeData ? JSON.stringify(entry.beforeData) : '',
      entry.afterData ? JSON.stringify(entry.afterData) : '',
      safeSheetText_(entry.catatan || ''),
      entry.buktiUrl || ''
    ]);
    bumpDataVersion_();
  } finally {
    lock.releaseLock();
  }
}

function handleGetAuditLogs_(session, payload) {
  if (session.role !== 'admin' && session.role !== 'wali_kelas' && session.role !== 'verifikator') {
    return { ok: false, message: 'Akses ditolak.' };
  }

  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.LOG_UPDATE);
  if (!sheet || sheet.getLastRow() < 2) {
    return { ok: true, data: [] };
  }

  const allowedNoAkun = session.role === 'wali_kelas'
    ? getPesertaAkunSetByKelas_(session.kelasBinaan)
    : null;

  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 14).getValues();
  const targetFilter = payload && payload.targetNoAkun ? String(payload.targetNoAkun).trim() : '';
  const sheetFilter = payload && payload.targetSheet ? String(payload.targetSheet).trim() : '';

  const logs = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    const targetAkun = cleanNoPeserta_(r[5]);
    if (session.role === 'verifikator') {
      const sheetName = String(r[7] || '');
      const allowedSheets = [
        SHEETS.VERIFIKASI_LAPOR_DIRI,
        SHEETS.RPL,
        SHEETS.NILAI_RPL,
        SHEETS.PRA_UKIN,
      ];
      if (allowedSheets.indexOf(sheetName) === -1 && cleanNoPeserta_(r[3]) !== session.userId) continue;
    }
    if (allowedNoAkun && targetAkun && !allowedNoAkun[targetAkun]) continue;
    if (targetFilter && targetAkun !== targetFilter) continue;
    if (sheetFilter && String(r[7]) !== sheetFilter) continue;

    logs.push({
      logId: String(r[0]),
      timestamp: r[1] instanceof Date ? r[1].toISOString() : String(r[1]),
      actorRole: String(r[2]),
      actorId: cleanNoPeserta_(r[3]),
      actorName: String(r[4]),
      targetNoAkun: targetAkun,
      targetNama: String(r[6]),
      targetSheet: String(r[7]),
      actionType: String(r[8]),
      summary: String(r[9]),
      beforeData: tryParseJson_(r[10]),
      afterData: tryParseJson_(r[11]),
      catatan: String(r[12] || ''),
      buktiUrl: String(r[13] || ''),
    });
    if (logs.length >= 300) break;
  }

  return { ok: true, data: logs };
}

function tryParseJson_(val) {
  if (!val) return null;
  try {
    return JSON.parse(String(val));
  } catch {
    return String(val);
  }
}
