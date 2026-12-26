/**
 * ============================================================================
 *  PORTAL PPG TERINTEGRASI — BACKEND GOOGLE APPS SCRIPT (TERTANAM)
 *  LPTK UIN Syarif Hidayatullah Jakarta
 * ============================================================================
 *  Set Script Properties (Project Settings -> Script Properties):
 *    1. SPREADSHEET_ID         : ID Master Google Spreadsheet
 *    2. GAS_API_SECRET         : Secret yang sama dengan Cloudflare Worker Secret
 *    3. TOKEN_SIGNING_SECRET   : Secret acak untuk tanda tangan token sesi SSO
 *    4. ROOT_DRIVE_FOLDER_ID   : Folder ID Google Drive utama
 * ============================================================================
 */

const SHEETS = {
  PESERTA: 'Data_Peserta',
  STAFF: 'Users_Staff',
  MODUL_CONFIG: 'Modul_Config',
  SETTINGS: 'System_Settings',
  LAPOR_DIRI: 'Data_Lapor_Diri',
  RPL: 'Data_RPL',
  NILAI_RPL: 'Nilai_RPL',
  PRA_UKIN: 'Data_Pra_UKIN',
  VERIFIKASI_LAPOR_DIRI: 'Data_Verifikasi_Lapor_Diri',
  LOG_UPDATE: 'Log_Update',
  WILAYAH: 'Master_Wilayah',
  PERIODS: 'Periods_Master',
  KELAS_INDUKSI: 'Data_Kelas_Induksi',
  VERIFIKASI_IDENTITAS: 'Data_Verifikasi_Identitas',
  SKL: 'Data_SKL',
  LOG_FILE_DRIVE: 'Log_File_Drive',
  SERTIFIKAT_PENDIDIK: 'Data_Serdik',
  DISTRIBUSI_SERDIK: 'Status_Distribusi_Serdik',
  WOS_TOKENS: 'Web_Services_Tokens',
  WOS_LOGS: 'Web_Services_Logs',
};

const MAX_REVISI = 3;
const COL_LAPOR_STATUS_REVISI = 66; // Kolom BO (0-based)
const COL_RPL_STATUS_REVISI = 8;    // Kolom I (0-based)

function nowWibDate_() {
  return new Date();
}

function formatWibText_(val) {
  if (val === null || val === undefined || val === '') return '';
  const d = val instanceof Date ? val : new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return Utilities.formatDate(d, 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss') + ' WIB';
}

function nowWibText_() {
  return Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss') + ' WIB';
}

function toWibIso_(val) {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, 'Asia/Jakarta', "yyyy-MM-dd'T'HH:mm:ss'+07:00'");
  }
  const s = String(val).trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/);
  if (m) return m[1] + 'T' + m[2] + '+07:00';
  return s;
}

function findPesertaByNoAkun_(ss, noAkun) {
  const targetSs = ss || getMasterSpreadsheet_();
  const pSheet = targetSs.getSheetByName(SHEETS.PESERTA);
  if (!pSheet || pSheet.getLastRow() < 2) return null;
  const rowIdx = findUniqueNoPesertaRow_(pSheet, noAkun);
  if (rowIdx === -1) return null;
  const row = pSheet.getRange(rowIdx, 1, 1, Math.max(pSheet.getLastColumn(), 48)).getValues()[0];
  return mapPesertaRowToProfile_(row, targetSs.getSpreadsheetTimeZone());
}

/**
 * Mengambil snapshot identitas standar peserta (No_Akun, NIM, Nama_Lengkap, Bidang_Studi, Kelas, Wali_Kelas)
 * tanpa menimpa sheet sumber Data_Peserta / Data_Lapor_Diri. Nilai kosong otomatis '-'.
 */
function resolvePesertaIdentitySnapshot_(ss, noAkun, fallbackNama) {
  const cleanAkun = cleanNoPeserta_(noAkun || '');
  const norm = normalizeNoPeserta_(cleanAkun);
  const out = {
    noAkun: cleanAkun || '-',
    nim: '-',
    namaLengkap: String(fallbackNama || '').trim() || '-',
    bidangStudi: '-',
    kelas: '-',
    waliKelas: '-',
  };
  if (!ss || !norm) return out;

  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  if (pSheet && pSheet.getLastRow() >= 2) {
    const pRowIdx = findUniqueNoPesertaRow_(pSheet, cleanAkun);
    if (pRowIdx !== -1) {
      const pr = pSheet.getRange(pRowIdx, 1, 1, Math.max(pSheet.getLastColumn(), 26)).getValues()[0];
      const nimP = cleanNoPeserta_(pr[2]);
      const namaP = String(pr[3] || '').trim();
      const mapelP = String(pr[7] || '').trim();
      const kelasP = String(pr[19] || '').trim();
      const walasP = String(pr[25] || '').trim();
      if (nimP && nimP !== '-') out.nim = nimP;
      if (namaP) out.namaLengkap = namaP;
      if (mapelP) out.bidangStudi = mapelP;
      if (kelasP) out.kelas = kelasP;
      if (walasP) out.waliKelas = walasP;
    }
  }

  // Fallback NIM dari Data_Serdik jika masih '-'
  if (out.nim === '-') {
    const sdSheet = ss.getSheetByName(SHEETS.SERTIFIKAT_PENDIDIK);
    if (sdSheet && sdSheet.getLastRow() >= 2) {
      const sdRows = sdSheet.getRange(2, 1, sdSheet.getLastRow() - 1, 2).getValues();
      for (let i = 0; i < sdRows.length; i++) {
        if (normalizeNoPeserta_(sdRows[i][0]) === norm) {
          const nimS = cleanNoPeserta_(sdRows[i][1]);
          if (nimS && nimS !== '-') out.nim = nimS;
          break;
        }
      }
    }
  }

  // Prioritas Nama: Data_Verifikasi_Identitas -> Data_Lapor_Diri -> Data_Peserta
  const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  if (lSheet && lSheet.getLastRow() >= 2) {
    const lRows = lSheet.getRange(2, 1, lSheet.getLastRow() - 1, 3).getValues();
    for (let i = 0; i < lRows.length; i++) {
      if (normalizeNoPeserta_(lRows[i][1]) === norm) {
        const namaL = String(lRows[i][2] || '').trim();
        if (namaL) out.namaLengkap = namaL;
        break;
      }
    }
  }

  const vSheet = ss.getSheetByName(SHEETS.VERIFIKASI_IDENTITAS);
  if (vSheet && vSheet.getLastRow() >= 2) {
    const vRows = vSheet.getRange(2, 1, vSheet.getLastRow() - 1, 12).getValues();
    for (let i = 0; i < vRows.length; i++) {
      if (normalizeNoPeserta_(vRows[i][0]) === norm) {
        const namaV = String(vRows[i][11] || '').trim();
        if (namaV) out.namaLengkap = namaV;
        break;
      }
    }
  }

  return out;
}

function getProp_(key, fallback) {
  const val = PropertiesService.getScriptProperties().getProperty(key);
  return val || fallback || '';
}

function getSessionEpoch_() {
  try {
    const cached = CacheService.getScriptCache().get('SESSION_EPOCH');
    if (cached) return String(cached);
  } catch {}
  return String(getProp_('SESSION_EPOCH', '1'));
}

function bumpSessionEpoch_() {
  const next = String(Date.now());
  try {
    PropertiesService.getScriptProperties().setProperty('SESSION_EPOCH', next);
  } catch {}
  try {
    CacheService.getScriptCache().put('SESSION_EPOCH', next, 21600);
  } catch {}
  return next;
}

function isAdminSessionInvalidatingAction_(action) {
  const a = String(action || '').trim();
  if (!a) return false;
  // Aksi baca / ekspor Admin tidak memicu logout ulang saat reload
  const readOnly = [
    'auth.me',
    'auth.bypassInspect',
    'admin.getMonitoring',
    'admin.getAuditLogs',
    'admin.exportBackup',
    'admin.listPeriods',
    'admin.exportMultiPeriodBackup',
    'verifikasi.list',
    'verifikasi.getResult',
    'rpl.getRubrik',
    'rpl.getRubrikPusat',
    'rpl.listPusatScores',
    'rpl.listForAssessor',
    'linieritas.getMaster',
    'kelas.getMhs',
    'kelas.getDosenStudents',
    'kelas.getResume',
    'induksi.getMhs',
    'induksi.getResume',
    'verifIdentitas.getMhs',
    'verifIdentitas.listAdmin',
    'skl.getConfig',
    'skl.getMhs',
    'skl.listAdmin',
    'skl.getDriveLogs',
    'wos.listTokens',
    'wos.getLogs',
    'wos.adminPreview',
    'serdik.getMhs',
    'serdik.listAdmin',
    'distribusi.getConfig',
    'distribusi.getMhs',
    'distribusi.listAdmin',
    'laporDiri.get',
    'rpl.get',
    'praUkin.get',
    'skl.recordDownload',
  ];
  if (readOnly.indexOf(a) !== -1) return false;
  return (
    a.indexOf('admin.') === 0 ||
    a.indexOf('verifikasi.') === 0 ||
    a.indexOf('skl.') === 0 ||
    a.indexOf('serdik.') === 0 ||
    a.indexOf('distribusi.') === 0 ||
    a.indexOf('induksi.') === 0 ||
    a.indexOf('kelas.') === 0 ||
    a.indexOf('verifIdentitas.') === 0 ||
    a === 'rpl.saveAssessment' ||
    a === 'rpl.importScoresBatch' ||
    a === 'rpl.importScoresPusatBatch' ||
    a === 'praUkin.verify'
  );
}

function getDataVersion_() {
  try {
    const cached = CacheService.getScriptCache().get('DATA_VERSION');
    if (cached) return cached;
  } catch {}
  return getProp_('DATA_VERSION', '1');
}

function bumpDataVersion_() {
  const v = String(Date.now());
  try {
    CacheService.getScriptCache().put('DATA_VERSION', v, 21600);
  } catch {}
  try {
    PropertiesService.getScriptProperties().setProperty('DATA_VERSION', v);
  } catch {}
  return v;
}

function onEdit(e) {
  try { bumpDataVersion_(); } catch (err) {}
}

function onChange(e) {
  try { bumpDataVersion_(); } catch (err) {}
}

/**
 * Sidik jari cepat kondisi live Google Sheets (mendeteksi hapus baris, tekan Delete, atau edit manual
 * langsung di Google Sheets meskipun tidak melalui API web).
 */
function getLiveSpreadsheetFingerprint_(ss) {
  const sheetSpecs = [
    [SHEETS.PESERTA, 2, 21],
    [SHEETS.STAFF, 1, 7],
    [SHEETS.MODUL_CONFIG, 1, 5],
    [SHEETS.SETTINGS, 1, 2],
    [SHEETS.LAPOR_DIRI, 2, 67],
    [SHEETS.RPL, 2, 4],
    [SHEETS.NILAI_RPL, 1, 3],
    [SHEETS.PRA_UKIN, 1, 4],
    [SHEETS.VERIFIKASI_LAPOR_DIRI, 1, 2],
    [SHEETS.KELAS_INDUKSI, 1, 4],
    [SHEETS.VERIFIKASI_IDENTITAS, 1, 8],
    [SHEETS.SKL, 1, 16],
    [SHEETS.SERTIFIKAT_PENDIDIK, 1, 4],
    [SHEETS.DISTRIBUSI_SERDIK, 1, 5],
  ];
  const parts = [String(getDataVersion_())];
  for (let i = 0; i < sheetSpecs.length; i++) {
    const spec = sheetSpecs[i];
    const sh = ss.getSheetByName(spec[0]);
    if (!sh) {
      parts.push('0');
      continue;
    }
    const lr = sh.getLastRow();
    if (lr < 2) {
      parts.push(String(lr));
      continue;
    }
    const keyCol = spec[1];
    const valCol = spec[2];
    const keyVals = sh.getRange(2, keyCol, lr - 1, 1).getValues();
    const extraVals = valCol !== keyCol ? sh.getRange(2, valCol, lr - 1, 1).getValues() : null;
    let nonEmpty = 0;
    let hash = 0;
    for (let r = 0; r < keyVals.length; r++) {
      const s = String(keyVals[r][0] === null || keyVals[r][0] === undefined ? '' : keyVals[r][0]).trim();
      if (s) {
        nonEmpty++;
        hash = ((hash << 5) - hash + s.length + s.charCodeAt(0) + s.charCodeAt(s.length - 1)) | 0;
      }
      if (extraVals) {
        const ex = String(extraVals[r][0] === null || extraVals[r][0] === undefined ? '' : extraVals[r][0]).trim();
        if (ex) {
          hash = ((hash << 5) - hash + ex.length + ex.charCodeAt(0)) | 0;
        }
      }
    }
    parts.push(lr + ':' + nonEmpty + ':' + hash);
  }
  return parts.join('|');
}

function fastDateYmd_(val) {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = val.getMonth() + 1;
    const d = val.getDate();
    return y + '-' + (m < 10 ? '0' + m : m) + '-' + (d < 10 ? '0' + d : d);
  }
  return String(val);
}

function padMatrixRow_(row, len) {
  const out = Array.isArray(row) ? row.slice(0, len) : [];
  while (out.length < len) out.push('');
  return out;
}

var __cachedMasterSS = {};

function getMasterSpreadsheet_() {
  const id = getProp_('SPREADSHEET_ID') || '__active__';
  if (__cachedMasterSS[id]) return __cachedMasterSS[id];
  const ss = id !== '__active__' ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  try {
    if (ss.getSpreadsheetTimeZone() !== 'Asia/Jakarta') {
      ss.setSpreadsheetTimeZone('Asia/Jakarta');
    }
  } catch (e) {}
  __cachedMasterSS[id] = ss;
  return ss;
}

function getRootDriveFolder_() {
  const id = getProp_('ROOT_DRIVE_FOLDER_ID');
  return id ? DriveApp.getFolderById(id) : DriveApp.getRootFolder();
}

function sanitizeDriveSegment_(seg) {
  return String(seg || 'Umum')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, '_')
    .trim()
    .slice(0, 80) || 'Umum';
}

function getOrCreateFolderPath_(segments) {
  let current = getRootDriveFolder_();
  const cleanParts = [];
  const list = Array.isArray(segments) ? segments : String(segments || '').split('/');
  for (let i = 0; i < list.length; i++) {
    const part = String(list[i] || '').trim();
    if (!part) continue;
    cleanParts.push(part);
    const it = current.getFoldersByName(part);
    current = it.hasNext() ? it.next() : current.createFolder(part);
  }
  return { folder: current, path: '/' + cleanParts.join('/') };
}

function getOrCreateSubfolder_(name) {
  return getOrCreateFolderPath_(String(name || '').split('/')).folder;
}

function doGet() {
  return jsonOut_({
    ok: true,
    service: 'Portal PPG Terintegrasi API',
    version: '2.0.0',
    time: new Date().toISOString(),
  });
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const req = JSON.parse(raw);

    const expectedSecret = getProp_('GAS_API_SECRET');
    if (expectedSecret && req.internalSecret !== expectedSecret) {
      return jsonOut_({ ok: false, message: 'Unauthorized gateway secret.' });
    }

    const action = String(req.action || '').trim();
    const payload = req.payload || {};
    const token = String(req.token || '').trim();

    // Public endpoints (tanpa token)
    if (action === 'public.bootstrap') {
      return jsonOut_({ ok: true, data: handlePublicBootstrap_() });
    }
    if (action === 'public.verifySkl') {
      return jsonOut_(handlePublicVerifySkl_(payload));
    }
    if (action === 'wos.fetchData') {
      const svcTok = String(req.serviceToken || payload.serviceToken || token || '').trim();
      return jsonOut_(handleWosExternalFetch_(svcTok, payload, String(req.origin || '')));
    }
    if (action === 'auth.loginPeserta') {
      return jsonOut_(handleLoginPeserta_(payload));
    }
    if (action === 'auth.loginStaff') {
      return jsonOut_(handleLoginStaff_(payload));
    }

    // Protected endpoints (wajib session token valid)
    const session = verifySessionToken_(token);
    if (!session) {
      return jsonOut_({ ok: false, code: 'UNAUTHORIZED', message: 'Sesi telah berakhir. Silakan login kembali.' });
    }

    // Jika Admin sedang melihat Arsip Periode sebelumnya (_periodId != Active_Period_ID), arahkan read ke snapshot Drive & blokir mutasi
    const reqPeriodId = String(payload._periodId || '').trim();
    if (reqPeriodId && session.role === 'admin' && reqPeriodId !== getActivePeriodMeta_().periodId) {
      if (action === 'admin.getMonitoring') return jsonOut_(handleGetArchivedMonitoring_(session, reqPeriodId));
      if (action === 'verifikasi.list') return jsonOut_(handleGetArchivedVerifikasiList_(session, reqPeriodId));
      if (action === 'rpl.listForAssessor') return jsonOut_(handleGetArchivedRplList_(session, reqPeriodId));
      if (action === 'kelas.getResume') return jsonOut_(handleGetArchivedKelasResume_(session, reqPeriodId));
      if (action === 'admin.getAuditLogs') return jsonOut_(handleGetArchivedAuditLogs_(session, reqPeriodId));
      if (action === 'admin.exportBackup') return jsonOut_(handleGetArchivedExportBackup_(session, reqPeriodId));
      const allowedArchiveReads = [
        'auth.me', 'admin.listPeriods', 'admin.exportMultiPeriodBackup', 'admin.createPeriod',
        'linieritas.getMaster', 'rpl.getRubrik'
      ];
      if (allowedArchiveReads.indexOf(action) === -1) {
        return jsonOut_({
          ok: false,
          message: 'Anda sedang melihat Arsip Periode sebelumnya (Mode Lihat Saja). Kembali ke Periode Aktif untuk mengubah data.',
        });
      }
    }

    const respond_ = function(res) {
      if (
        res &&
        res.ok === true &&
        session.role === 'admin' &&
        isAdminSessionInvalidatingAction_(action)
      ) {
        bumpSessionEpoch_();
      }
      return jsonOut_(res);
    };

    switch (action) {
      case 'auth.me':
        return respond_(handleGetMe_(session));
      case 'auth.bypassInspect':
        return respond_(handleBypassInspect_(session, payload));

      // Lapor Diri
      case 'laporDiri.get':
        return respond_(handleGetLaporDiri_(session, payload));
      case 'laporDiri.uploadFile':
        return respond_(handleUploadLaporFile_(session, payload));
      case 'laporDiri.submit':
        return respond_(handleSubmitLaporDiri_(session, payload));

      // RPL
      case 'rpl.get':
        return respond_(handleGetRpl_(session, payload));
      case 'rpl.submit':
        return respond_(handleSubmitRpl_(session, payload));
      case 'rpl.getRubrik':
        return respond_(handleGetRplRubrik_());
      case 'rpl.getRubrikPusat':
        return respond_(handleGetRplRubrikPusat_());
      case 'rpl.listPusatScores':
        return respond_(handleListRplPusatScores_(session));
      case 'rpl.listForAssessor':
        return respond_(handleListRplForAssessor_(session, payload));
      case 'rpl.saveAssessment':
        return respond_(handleSaveRplAssessment_(session, payload));
      case 'rpl.importScoresBatch':
        return respond_(handleImportRplScoresBatch_(session, payload));
      case 'rpl.importScoresPusatBatch':
        return respond_(handleImportRplScoresPusatBatch_(session, payload));

      // Pra UKIN
      case 'praUkin.get':
        return respond_(handleGetPraUkin_(session, payload));
      case 'praUkin.updateLinks':
        return respond_(handleUpdatePraUkinLinks_(session, payload));
      case 'praUkin.verify':
        return respond_(handleVerifyPraUkin_(session, payload));

      // Hasil Verifikasi Lapor Diri
      case 'verifikasi.getResult':
        return respond_(handleGetVerifikasiResult_(session, payload));
      case 'verifikasi.list':
        return respond_(handleListVerifikasiAdmin_(session, payload));
      case 'verifikasi.save':
        return respond_(handleSaveVerifikasiAdmin_(session, payload));
      case 'verifikasi.saveBatch':
        return respond_(handleSaveVerifikasiBatchAdmin_(session, payload));
      case 'linieritas.getMaster':
        return respond_(handleGetLinieritasMaster_());
      case 'admin.saveLinieritasMaster':
        return respond_(handleSaveLinieritasMaster_(session, payload));

      // Pembagian Kelas & Wali Kelas
      case 'kelas.getMhs':
        return respond_(handleGetKelasMhs_(session, payload));
      case 'kelas.getDosenStudents':
        return respond_(handleGetKelasDosenStudents_(session));
      case 'kelas.updateGroupLink':
        return respond_(handleUpdateKelasGroupLink_(session, payload));
      case 'kelas.updateMhsGroupStatus':
        return respond_(handleUpdateKelasMhsStatus_(session, payload));
      case 'kelas.importKonfirmasiWalasBatch':
        return respond_(handleImportKonfirmasiWalasBatch_(session, payload));
      case 'kelas.getResume':
        return respond_(handleGetKelasResume_(session));

      // Kelas Induksi
      case 'induksi.getMhs':
        return respond_(handleGetInduksiMhs_(session, payload));
      case 'induksi.updateMhsGroupStatus':
        return respond_(handleUpdateInduksiMhsStatus_(session, payload));
      case 'induksi.getResume':
        return respond_(handleGetInduksiResume_(session));
      case 'induksi.updateGroupLink':
        return respond_(handleUpdateInduksiGroupLink_(session, payload));
      case 'induksi.importBatch':
        return respond_(handleImportInduksiBatch_(session, payload));

      // Verifikasi Identitas Serdik
      case 'verifIdentitas.getMhs':
        return respond_(handleGetVerifIdentitasMhs_(session, payload));
      case 'verifIdentitas.submit':
        return respond_(handleSubmitVerifIdentitas_(session, payload));
      case 'verifIdentitas.listAdmin':
        return respond_(handleListVerifIdentitasAdmin_(session, payload));
      case 'verifIdentitas.reset':
        return respond_(handleResetVerifIdentitas_(session, payload));

      // Generate SKL
      case 'skl.getConfig':
        return respond_(handleGetSklConfig_(session));
      case 'skl.saveConfig':
        return respond_(handleSaveSklConfig_(session, payload));
      case 'skl.uploadTemplate':
        return respond_(handleUploadSklTemplate_(session, payload));
      case 'skl.scanTemplate':
        return respond_(handleScanSklTemplate_(session, payload));
      case 'skl.getMhs':
        return respond_(handleGetSklMhs_(session, payload));
      case 'skl.generate':
        return respond_(handleGenerateSkl_(session, payload));
      case 'skl.recordDownload':
        return respond_(handleRecordSklDownload_(session, payload));
      case 'skl.listAdmin':
        return respond_(handleListSklAdmin_(session));
      case 'skl.saveMeta':
        return respond_(handleSaveSklMeta_(session, payload));
      case 'skl.importMetaBatch':
        return respond_(handleImportSklMetaBatch_(session, payload));
      case 'skl.getDriveLogs':
        return respond_(handleGetDriveLogs_(session));

      // Sertifikat Pendidik
      case 'serdik.getMhs':
        return respond_(handleGetSerdikMhs_(session, payload));
      case 'serdik.listAdmin':
        return respond_(handleListSerdikAdmin_(session));
      case 'serdik.upsert':
        return respond_(handleUpsertSerdik_(session, payload));
      case 'serdik.importBatch':
        return respond_(handleImportSerdikBatch_(session, payload));

      // Distribusi Sertifikat Pendidik
      case 'distribusi.getConfig':
        return respond_(handleGetDistribusiConfig_(session));
      case 'distribusi.saveConfig':
        return respond_(handleSaveDistribusiConfig_(session, payload));
      case 'distribusi.getMhs':
        return respond_(handleGetDistribusiMhs_(session, payload));
      case 'distribusi.submitMhs':
        return respond_(handleSubmitDistribusiMhs_(session, payload));
      case 'distribusi.confirmReceipt':
        return respond_(handleConfirmDistribusiReceipt_(session, payload));
      case 'distribusi.listAdmin':
        return respond_(handleListDistribusiAdmin_(session));
      case 'distribusi.saveStatusAdmin':
        return respond_(handleSaveDistribusiStatusAdmin_(session, payload));
      case 'distribusi.importStatusBatch':
        return respond_(handleImportDistribusiStatusBatch_(session, payload));

      // Admin & Wali Kelas
      case 'admin.getMonitoring':
        return respond_(handleGetMonitoring_(session, payload));
      case 'admin.updatePesertaStatus':
        return respond_(handleUpdatePesertaStatus_(session, payload));
      case 'admin.uploadStatusBuktiFile':
        return respond_(handleUploadStatusBuktiFile_(session, payload));
      case 'admin.importStatusPesertaBatch':
        return respond_(handleImportStatusPesertaBatch_(session, payload));
      case 'admin.upsertPeserta':
        return respond_(handleUpsertPeserta_(session, payload));
      case 'admin.upsertModulConfig':
        return respond_(handleUpsertModulConfig_(session, payload));
      case 'admin.resetDefaultModuls':
        return respond_(handleResetDefaultModuls_(session));
      case 'admin.deleteModulConfig':
        return respond_(handleDeleteModulConfig_(session, payload));
      case 'admin.upsertStaff':
        return respond_(handleUpsertStaff_(session, payload));
      case 'admin.importStaffBatch':
        return respond_(handleImportStaffBatch_(session, payload));
      case 'admin.updateSettings':
        return respond_(handleUpdateSystemSettings_(session, payload));
      case 'admin.resetRevisi':
        return respond_(handleResetRevisi_(session, payload));
      case 'admin.getAuditLogs':
        return respond_(handleGetAuditLogs_(session, payload));
      case 'admin.importPesertaBatch':
        return respond_(handleImportPesertaBatch_(session, payload));
      case 'admin.importNimBatch':
        return respond_(handleImportNimBatch_(session, payload));
      case 'admin.importLaporDiriBatch':
        return respond_(handleImportLaporDiriBatch_(session, payload));
      case 'admin.importPlottingBatch':
        return respond_(handleImportPlottingBatch_(session, payload));
      case 'admin.importRplBatch':
        return respond_(handleImportRplBatch_(session, payload));
      case 'admin.importRplPenilaiBatch':
        return respond_(handleImportRplPenilaiBatch_(session, payload));
      case 'admin.importPraUkinBatch':
        return respond_(handleImportPraUkinBatch_(session, payload));
      case 'admin.plotVerifikator':
        return respond_(handlePlotVerifikator_(session, payload));
      case 'admin.verifyRpl':
        return respond_(handleVerifyRpl_(session, payload));
      case 'admin.saveRplRubrik':
        return respond_(handleSaveRplRubrik_(session, payload));
      case 'admin.saveRplRubrikPusat':
        return respond_(handleSaveRplRubrikPusat_(session, payload));
      case 'admin.exportBackup':
        return respond_(handleExportBackup_(session));
      case 'admin.restoreDatabase':
        return respond_(handleRestoreDatabase_(session, payload));
      case 'admin.resetDatabase':
        return respond_(handleResetDatabase_(session, payload));
      case 'admin.listPeriods':
        return respond_(handleListPeriods_(session));
      case 'admin.exportMultiPeriodBackup':
        return respond_(handleExportMultiPeriodBackup_(session, payload));
      case 'admin.createPeriod':
        return respond_(handleCreatePeriod_(session, payload));

      // Web Of Services (Admin)
      case 'wos.listTokens':
        return respond_(handleWosListTokens_(session));
      case 'wos.createToken':
        return respond_(handleWosCreateToken_(session, payload));
      case 'wos.updateToken':
        return respond_(handleWosUpdateToken_(session, payload));
      case 'wos.deleteToken':
        return respond_(handleWosDeleteToken_(session, payload));
      case 'wos.getLogs':
        return respond_(handleWosGetLogs_(session, payload));
      case 'wos.adminPreview':
        return respond_(handleWosAdminPreview_(session, payload));

      default:
        return jsonOut_({ ok: false, message: 'Action tidak dikenal: ' + action });
    }
  } catch (err) {
    return jsonOut_({ ok: false, message: err && err.message ? err.message : String(err) });
  }
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Sanitasi nilai sebelum disimpan ke spreadsheet agar aman dari formula injection. */
function safeSheetText_(val) {
  const s = val === null || val === undefined ? '' : String(val);
  if (/^[=+\-@]/.test(s)) return "'" + s;
  return s;
}

/** Menu Spreadsheet untuk inisialisasi sheet terintegrasi dalam 1 klik */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('⚙️ Portal PPG Master')
    .addItem('🚀 Setup / Sinkronisasi Semua Sheet', 'setupAllSheets')
    .addItem('🔄 Update / Migrasi Struktur Database (Aman Data)', 'runDatabaseMigrationFromMenu')
    .addItem('🧹 Kosongkan Semua Data (Sisakan 1 Admin)', 'resetAllSheetsKeepAdmin')
    .addToUi();
}

function runDatabaseMigrationFromMenu() {
  const results = runDatabaseSchemaMigration_(true);
  const changed = results.filter(function(r) { return r.status !== 'UP_TO_DATE'; });
  const detailLines = results.map(function(r) {
    if (r.status === 'CREATED') return '• ' + r.sheetName + ': Sheet baru dibuat (' + r.addedColumns.length + ' kolom)';
    if (r.status === 'MIGRATED') {
      return '• ' + r.sheetName + ': Diperbarui (' + r.preservedRows + ' baris data aman, +' + r.addedColumns.length + ' kolom baru' + (r.shifted ? ', kolom digeser sesuai header' : '') + ')';
    }
    return '• ' + r.sheetName + ': Sudah sesuai (' + r.preservedRows + ' baris)';
  });
  Logger.log('Update Struktur Database Selesai (' + changed.length + ' perubahan):\n' + detailLines.join('\n'));
  try {
    SpreadsheetApp.getUi().alert(
      'Update Struktur Database Selesai (' + changed.length + ' perubahan)',
      detailLines.join('\n'),
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  } catch (e) {
    // Abaikan jika dijalankan dari Trigger waktu/Apps Script Editor tanpa UI Sheet
  }
}

function getPesertaSheetHeaders_() {
  return [
    'No', 'No_Akun', 'NIM', 'Nama', 'Kategori_Peserta', 'Jenis_Kelamin', 'Tempat_Tugas',
    'Mapel', 'Nama_Ijazah', 'Nama_Ibu', 'Email', 'Telp', 'NPK_NUPTK', 'NIK', 'NIP', 'Status_Pegawai',
    'Golongan', 'Tempat_Lahir', 'Tanggal_Lahir', 'Kelas', 'Status_Aktif', 'Catatan_Status',
    'Link_Bukti_Status', 'Status_Updated_At', 'Status_Updated_By',
    'Wali_Kelas', 'WA_Wali_Kelas', 'Link_Grup_WA', 'Status_Grup_WA',
    'Verifikator_Linieritas', 'Verifikator_UKIN', 'Verifikator_RPL',
    'Provinsi', 'Kabupaten', 'Kecamatan', 'Kelurahan', 'Jalan', 'RT', 'RW', 'Kode_Pos',
    'Alamat_Tempat_Tugas', 'Provinsi_Tempat_Tugas', 'Kabupaten_Tempat_Tugas',
    'Jenjang', 'Gelombang', 'Sumber_Dana', 'Status_Guru', 'Non_Aktif_Permanen'
  ];
}

function ensurePesertaSheetColumns_(ss) {
  const headers = getPesertaSheetHeaders_();
  const sheet = ensureSheet_(ss, SHEETS.PESERTA, headers);
  if (sheet.getLastColumn() < headers.length) {
    const startCol = sheet.getLastColumn() + 1;
    const missingHeaders = headers.slice(startCol - 1);
    if (missingHeaders.length > 0) {
      sheet.getRange(1, startCol, 1, missingHeaders.length).setValues([missingHeaders]).setFontWeight('bold');
    }
  }
  return sheet;
}

function setupAllSheets() {
  runDatabaseSchemaMigration_(true);
  Logger.log('Setup & Sinkronisasi Selesai: Seluruh sheet master, operasional, Log_Update, dan Periods_Master diselaraskan aman-data.');
  try {
    SpreadsheetApp.getUi().alert('Setup & Sinkronisasi Selesai', 'Seluruh sheet master, operasional (Lapor Diri, Verifikasi, RPL, Nilai_RPL, Pra_UKIN), Log_Update, dan Periods_Master telah dicek & diselaraskan tanpa menimpa data yang sudah ada.', SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    // Aman bila dijalankan lewat Trigger / Editor Apps Script
  }
}

/** Mengosongkan seluruh data dummy/operasional dan menyisakan 1 akun Admin awal untuk persiapan Go-Live */
function resetAllSheetsKeepAdmin() {
  const ui = SpreadsheetApp.getUi();
  const confirm = ui.alert(
    'Kosongkan Semua Data (Go-Live)?',
    'Seluruh data Peserta, Lapor Diri, Verifikasi, RPL, Nilai RPL, Pra UKIN, Log_Update, serta akun Staf non-Admin akan dihapus dan hanya disisakan 1 Admin (admin / admin123). Lanjutkan?',
    ui.ButtonSet.YES_NO
  );
  if (confirm !== ui.Button.YES) return;

  setupAllSheets();
  const ss = getMasterSpreadsheet_();
  const targets = [
    SHEETS.PESERTA,
    SHEETS.LAPOR_DIRI,
    SHEETS.VERIFIKASI_LAPOR_DIRI,
    SHEETS.RPL,
    SHEETS.NILAI_RPL,
    SHEETS.PRA_UKIN,
    SHEETS.KELAS_INDUKSI,
    SHEETS.VERIFIKASI_IDENTITAS,
    SHEETS.SKL,
    SHEETS.LOG_FILE_DRIVE,
    SHEETS.SERTIFIKAT_PENDIDIK,
    SHEETS.DISTRIBUSI_SERDIK,
    SHEETS.LOG_UPDATE,
    SHEETS.STAFF,
  ];
  targets.forEach(function(name) {
    const sh = ss.getSheetByName(name);
    if (sh && sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
    }
  });
  const staffSheet = ss.getSheetByName(SHEETS.STAFF);
  if (staffSheet) {
    staffSheet.appendRow(['ADM-01', 'admin', hashPassword_('admin123'), 'Administrator PPG', 'admin', 'ALL', 'Aktif', new Date(), 'ALL', '["ALL"]']);
  }
  ui.alert('Database Kosong & Siap Live', 'Seluruh data dummy/operasional dibersihkan. Login Admin awal: username "admin", password "admin123". Segera ubah setelah login.', ui.ButtonSet.OK);
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}
