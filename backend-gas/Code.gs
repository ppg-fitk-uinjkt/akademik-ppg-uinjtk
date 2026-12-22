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
};

const MAX_REVISI = 3;
const COL_LAPOR_STATUS_REVISI = 66; // Kolom BO (0-based)
const COL_RPL_STATUS_REVISI = 8;    // Kolom I (0-based)

function getProp_(key, fallback) {
  const val = PropertiesService.getScriptProperties().getProperty(key);
  return val || fallback || '';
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

function getMasterSpreadsheet_() {
  const id = getProp_('SPREADSHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function getRootDriveFolder_() {
  const id = getProp_('ROOT_DRIVE_FOLDER_ID');
  return id ? DriveApp.getFolderById(id) : DriveApp.getRootFolder();
}

function getOrCreateSubfolder_(name) {
  const root = getRootDriveFolder_();
  const it = root.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return root.createFolder(name);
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

    switch (action) {
      case 'auth.me':
        return jsonOut_(handleGetMe_(session));
      case 'auth.bypassInspect':
        return jsonOut_(handleBypassInspect_(session, payload));

      // Lapor Diri
      case 'laporDiri.get':
        return jsonOut_(handleGetLaporDiri_(session, payload));
      case 'laporDiri.uploadFile':
        return jsonOut_(handleUploadLaporFile_(session, payload));
      case 'laporDiri.submit':
        return jsonOut_(handleSubmitLaporDiri_(session, payload));

      // RPL
      case 'rpl.get':
        return jsonOut_(handleGetRpl_(session, payload));
      case 'rpl.submit':
        return jsonOut_(handleSubmitRpl_(session, payload));
      case 'rpl.getRubrik':
        return jsonOut_(handleGetRplRubrik_());
      case 'rpl.listForAssessor':
        return jsonOut_(handleListRplForAssessor_(session));
      case 'rpl.saveAssessment':
        return jsonOut_(handleSaveRplAssessment_(session, payload));

      // Pra UKIN
      case 'praUkin.get':
        return jsonOut_(handleGetPraUkin_(session, payload));
      case 'praUkin.updateLinks':
        return jsonOut_(handleUpdatePraUkinLinks_(session, payload));
      case 'praUkin.verify':
        return jsonOut_(handleVerifyPraUkin_(session, payload));

      // Hasil Verifikasi Lapor Diri
      case 'verifikasi.getResult':
        return jsonOut_(handleGetVerifikasiResult_(session, payload));
      case 'verifikasi.list':
        return jsonOut_(handleListVerifikasiAdmin_(session, payload));
      case 'verifikasi.save':
        return jsonOut_(handleSaveVerifikasiAdmin_(session, payload));
      case 'linieritas.getMaster':
        return jsonOut_(handleGetLinieritasMaster_());
      case 'admin.saveLinieritasMaster':
        return jsonOut_(handleSaveLinieritasMaster_(session, payload));

      // Pembagian Kelas & Wali Kelas
      case 'kelas.getMhs':
        return jsonOut_(handleGetKelasMhs_(session, payload));
      case 'kelas.getDosenStudents':
        return jsonOut_(handleGetKelasDosenStudents_(session));
      case 'kelas.updateGroupLink':
        return jsonOut_(handleUpdateKelasGroupLink_(session, payload));
      case 'kelas.updateMhsGroupStatus':
        return jsonOut_(handleUpdateKelasMhsStatus_(session, payload));
      case 'kelas.getResume':
        return jsonOut_(handleGetKelasResume_(session));

      // Admin & Wali Kelas
      case 'admin.getMonitoring':
        return jsonOut_(handleGetMonitoring_(session, payload));
      case 'admin.updatePesertaStatus':
        return jsonOut_(handleUpdatePesertaStatus_(session, payload));
      case 'admin.uploadStatusBuktiFile':
        return jsonOut_(handleUploadStatusBuktiFile_(session, payload));
      case 'admin.importStatusPesertaBatch':
        return jsonOut_(handleImportStatusPesertaBatch_(session, payload));
      case 'admin.upsertPeserta':
        return jsonOut_(handleUpsertPeserta_(session, payload));
      case 'admin.upsertModulConfig':
        return jsonOut_(handleUpsertModulConfig_(session, payload));
      case 'admin.deleteModulConfig':
        return jsonOut_(handleDeleteModulConfig_(session, payload));
      case 'admin.upsertStaff':
        return jsonOut_(handleUpsertStaff_(session, payload));
      case 'admin.updateSettings':
        return jsonOut_(handleUpdateSystemSettings_(session, payload));
      case 'admin.resetRevisi':
        return jsonOut_(handleResetRevisi_(session, payload));
      case 'admin.getAuditLogs':
        return jsonOut_(handleGetAuditLogs_(session, payload));
      case 'admin.importPesertaBatch':
        return jsonOut_(handleImportPesertaBatch_(session, payload));
      case 'admin.importLaporDiriBatch':
        return jsonOut_(handleImportLaporDiriBatch_(session, payload));
      case 'admin.importPlottingBatch':
        return jsonOut_(handleImportPlottingBatch_(session, payload));
      case 'admin.importRplBatch':
        return jsonOut_(handleImportRplBatch_(session, payload));
      case 'admin.importPraUkinBatch':
        return jsonOut_(handleImportPraUkinBatch_(session, payload));
      case 'admin.plotVerifikator':
        return jsonOut_(handlePlotVerifikator_(session, payload));
      case 'admin.verifyRpl':
        return jsonOut_(handleVerifyRpl_(session, payload));
      case 'admin.saveRplRubrik':
        return jsonOut_(handleSaveRplRubrik_(session, payload));
      case 'admin.exportBackup':
        return jsonOut_(handleExportBackup_(session));
      case 'admin.restoreDatabase':
        return jsonOut_(handleRestoreDatabase_(session, payload));
      case 'admin.resetDatabase':
        return jsonOut_(handleResetDatabase_(session, payload));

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
    .addItem('🧹 Kosongkan Semua Data (Sisakan 1 Admin)', 'resetAllSheetsKeepAdmin')
    .addToUi();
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
  const ss = getMasterSpreadsheet_();

  ensurePesertaSheetColumns_(ss);

  const staffSheet = ensureSheet_(ss, SHEETS.STAFF, [
    'Staff_ID', 'Username', 'Password_Hash', 'Nama', 'Role', 'Kelas_Binaan', 'Status_Akun', 'Created_At',
    'Scope_Bidang', 'Permissions_JSON'
  ]);
  if (staffSheet.getLastRow() === 1) {
    staffSheet.appendRow(['ADM-01', 'admin', hashPassword_('admin123'), 'Administrator PPG', 'admin', 'ALL', 'Aktif', new Date(), 'ALL', '["ALL"]']);
  }

  const modSheet = ensureSheet_(ss, SHEETS.MODUL_CONFIG, [
    'Module_Key', 'Nama_Menu', 'Icon_Name', 'Status_Layanan', 'Visibilitas',
    'Tipe', 'Target_Route_Or_URL', 'Pesan_Tutup', 'Urutan', 'Updated_At', 'Countdown_Target'
  ]);
  if (modSheet.getLastRow() === 1) {
    modSheet.getRange(2, 1, 6, 11).setValues([
      ['dashboard', 'Portal Dashboard', 'LayoutDashboard', 'Buka', 'Sembunyikan', 'internal', '/dashboard', 'Layanan portal sedang ditutup sementara.', 0, new Date(), ''],
      ['lapor-diri', 'Lapor Diri', 'FileCheck2', 'Buka', 'Muncul', 'internal', '/lapor-diri', 'Lapor Diri ditutup sementara.', 1, new Date(), ''],
      ['rpl', 'Akses RPL', 'BookOpenCheck', 'Buka', 'Muncul', 'internal', '/rpl', 'Portal RPL belum dibuka atau sedang ditutup.', 2, new Date(), ''],
      ['pra-ukin', 'Pra UKIN', 'Video', 'Buka', 'Muncul', 'internal', '/pra-ukin', 'Pra UKIN belum dibuka.', 3, new Date(), ''],
      ['verifikasi-lapor-diri', 'Hasil Verifikasi Linieritas', 'BadgeCheck', 'Buka', 'Muncul', 'internal', '/verifikasi-lapor-diri', 'Hasil verifikasi linieritas belum dipublikasikan.', 4, new Date(), ''],
      ['pembagian-kelas', 'Pembagian Kelas & Walas', 'UsersRound', 'Buka', 'Muncul', 'internal', '/pembagian-kelas', 'Pengumuman pembagian kelas sedang ditutup sementara.', 5, new Date(), ''],
    ]);
  }

  const setSheet = ensureSheet_(ss, SHEETS.SETTINGS, ['Key', 'Value', 'Description', 'Updated_At', 'Updated_By']);
  const defaultSettings = [
    ['namaBatch', 'PPG Daljab Batch 1 Tahun 2026', 'Nama batch aktif'],
    ['templatePakta', 'https://drive.google.com', 'Tautan template Pakta Integritas Lapor Diri'],
    ['contohFoto', 'https://drive.google.com', 'Tautan contoh Pas Foto 4x6 background merah'],
    ['pesanSambutan', 'Selamat datang di Portal PPG Terintegrasi UIN Jakarta', 'Teks banner dashboard'],
    ['globalClosedTitle', 'Portal PPG Sedang Ditutup Sementara', 'Judul layar countdown penutupan portal'],
    ['globalClosedMessage', 'Layanan peserta sedang dipersiapkan oleh Tim LPTK.', 'Pesan layar countdown penutupan portal'],
    ['globalCountdownLabel', 'Portal Dibuka Kembali Dalam', 'Label countdown global'],
    ['rplRequireLaporDiri', 'Ya', 'Wajibkan peserta menyelesaikan Lapor Diri sebelum mengakses RPL (Ya/Tidak)'],
    ['rplLockTitle', 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu', 'Judul pengumuman saat RPL terkunci sebelum Lapor Diri'],
    ['rplLockMessage', 'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.', 'Redaksi pengumuman saat RPL terkunci sebelum Lapor Diri'],
    ['Rpl_Rubrik_JSON', JSON.stringify(getDefaultRplRubrik_()), 'Rubrik penilaian RPL default'],
  ];
  const existingKeys = {};
  if (setSheet.getLastRow() >= 2) {
    setSheet.getRange(2, 1, setSheet.getLastRow() - 1, 1).getValues().forEach(function(r) {
      if (r[0]) existingKeys[String(r[0]).trim()] = true;
    });
  }
  const missingSettingRows = defaultSettings
    .filter(function(item) { return !existingKeys[item[0]]; })
    .map(function(item) { return [item[0], item[1], item[2], new Date(), 'system']; });
  if (missingSettingRows.length > 0) {
    setSheet.getRange(setSheet.getLastRow() + 1, 1, missingSettingRows.length, 5).setValues(missingSettingRows);
  }

  ensureSheet_(ss, SHEETS.LAPOR_DIRI, getLaporDiriSheetHeaders_());

  ensureSheet_(ss, SHEETS.VERIFIKASI_LAPOR_DIRI, [
    'No_Akun', 'Linearity_Status', 'Linearity_Reason', 'Updated_At', 'Updated_By'
  ]);

  ensureSheet_(ss, SHEETS.RPL, [
    'Timestamp', 'No_Peserta', 'Nama_Lengkap', 'Pedagogik', 'Perangkat', 'Profesional', 'Administrasi', 'Inovasi', 'Status_Revisi', 'Verif_Status', 'Catatan_Verifikator'
  ]);

  ensureSheet_(ss, SHEETS.NILAI_RPL, [
    'No_Akun', 'Scores_JSON', 'Rata_Rata', 'Catatan_Akhir', 'Assessed_By', 'Assessed_At'
  ]);

  ensureSheet_(ss, SHEETS.PRA_UKIN, [
    'No_Akun', 'NIM', 'Nama', 'Link_Video', 'Link_Perangkat', 'Verif_Video', 'Verif_Perangkat', 'Catatan_Video', 'Catatan_Perangkat', 'Verifikator', 'Updated_At'
  ]);

  ensureSheet_(ss, SHEETS.LOG_UPDATE, [
    'Log_ID', 'Timestamp', 'Actor_Role', 'Actor_ID', 'Actor_Name', 'Target_No_Akun',
    'Target_Nama', 'Target_Sheet', 'Action_Type', 'Summary', 'Before_Data_JSON',
    'After_Data_JSON', 'Catatan', 'Bukti_URL'
  ]);

  SpreadsheetApp.getUi().alert('Setup Selesai', 'Seluruh 10 sheet master, operasional (Lapor Diri, Verifikasi, RPL, Nilai_RPL, Pra_UKIN), dan Log_Update siap digunakan.', SpreadsheetApp.getUi().ButtonSet.OK);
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
