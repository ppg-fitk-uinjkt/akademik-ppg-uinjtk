/**
 * ============================================================================
 *  SERVICES GENERATE SKL (MAIL MERGE + BARCODE/QR VALID) & DRIVE LOGGING
 *  - Sheet khusus: Data_SKL & Log_File_Drive
 *  - Sumber data prioritas: Verifikasi Identitas Serdik -> Lapor Diri -> Master
 *  - Deteksi otomatis placeholder {{...}} dari Google Docs Template SKL
 *  - Mapping placeholder ke kolom database Google Sheets oleh Admin
 *  - Output PDF (& opsional Word .docx) tertata di folder terstruktur Drive
 * ============================================================================
 */

function getSklHeaders_() {
  return [
    'No_Akun', 'NIM', 'Nama_Final', 'Bidang_Studi', 'Kelas',
    'PISN', 'No_Register', 'No_Seri', 'Sumber_Data', 'Kode_Validasi',
    'Link_PDF', 'Link_Word', 'File_ID_PDF', 'File_ID_Word', 'Folder_Path',
    'Download_Count', 'Generated_At', 'Last_Downloaded_At', 'Updated_By', 'Jenis_PPG',
    'No_Urut_SKL', 'Nomor_Surat_SKL', 'Wali_Kelas'
  ];
}

function getLogFileDriveHeaders_() {
  return [
    'File_ID', 'Timestamp', 'Kategori', 'Folder_Path', 'Nama_File',
    'Tipe_File', 'No_Akun', 'Nama_Peserta', 'Kelas', 'URL_File', 'Dibuat_Oleh'
  ];
}

function ensureSklSheet_(ss) {
  return ensureSheet_(ss, SHEETS.SKL, getSklHeaders_());
}

function ensureLogFileDriveSheet_(ss) {
  return ensureSheet_(ss, SHEETS.LOG_FILE_DRIVE, getLogFileDriveHeaders_());
}

function logDriveFile_(entry) {
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureLogFileDriveSheet_(ss);
    sheet.appendRow([
      String(entry.fileId || ''),
      nowWibText_(),
      safeSheetText_(entry.kategori || 'Sistem'),
      safeSheetText_(entry.folderPath || '/'),
      safeSheetText_(entry.namaFile || ''),
      safeSheetText_(entry.tipeFile || ''),
      entry.noAkun ? "'" + cleanNoPeserta_(entry.noAkun) : '',
      safeSheetText_(entry.namaPeserta || ''),
      safeSheetText_(entry.kelas || ''),
      safeSheetText_(entry.urlFile || ''),
      safeSheetText_(entry.dibuatOleh || 'system'),
    ]);
  } catch (e) {
    // Jangan menggagalkan transaksi utama jika pencatatan sekunder bermasalah
  }
}

function getSklAvailableFields_() {
  return [
    { key: 'namaFinal', label: 'Nama Lengkap (Final)', group: 'Identitas Utama' },
    { key: 'nikFinal', label: 'NIK (Final)', group: 'Identitas Utama' },
    { key: 'tempatLahirFinal', label: 'Tempat Lahir (Final)', group: 'Identitas Utama' },
    { key: 'tanggalLahirFinal', label: 'Tanggal Lahir (Format Indonesia)', group: 'Identitas Utama' },
    { key: 'ttlFinal', label: 'Tempat, Tanggal Lahir (Gabung)', group: 'Identitas Utama' },
    { key: 'jenisKelamin', label: 'Jenis Kelamin', group: 'Identitas Utama' },
    { key: 'noAkun', label: 'Nomor Akun / No Peserta', group: 'Akademik & Sertifikat' },
    { key: 'nim', label: 'NIM PPG', group: 'Akademik & Sertifikat' },
    { key: 'bidangStudi', label: 'Bidang Studi / Prodi', group: 'Akademik & Sertifikat' },
    { key: 'kelas', label: 'Kelas', group: 'Akademik & Sertifikat' },
    { key: 'pisn', label: 'PISN', group: 'Akademik & Sertifikat' },
    { key: 'noRegister', label: 'Nomor Register', group: 'Akademik & Sertifikat' },
    { key: 'noSeri', label: 'Nomor Seri Sertifikat', group: 'Akademik & Sertifikat' },
    { key: 'jenisPpg', label: 'Jenis PPG (mis. Dalam Jabatan)', group: 'Akademik & Sertifikat' },
    { key: 'instansi', label: 'Tempat Tugas / Sekolah', group: 'Akademik & Sertifikat' },
    { key: 'statusGuru', label: 'Status Guru (ASN/Non ASN)', group: 'Akademik & Sertifikat' },
    { key: 'jenjang', label: 'Jenjang Mengajar', group: 'Akademik & Sertifikat' },
    { key: 's1Univ', label: 'Perguruan Tinggi S1', group: 'Riwayat Lapor Diri' },
    { key: 's1Prodi', label: 'Program Studi S1', group: 'Riwayat Lapor Diri' },
    { key: 's1Lulus', label: 'Tanggal Lulus S1', group: 'Riwayat Lapor Diri' },
    { key: 's1NoIjazah', label: 'Nomor Ijazah S1', group: 'Riwayat Lapor Diri' },
    { key: 'provinsi', label: 'Provinsi Domisili (Final)', group: 'Domisili & Kontak' },
    { key: 'kabupaten', label: 'Kabupaten/Kota Domisili (Final)', group: 'Domisili & Kontak' },
    { key: 'kecamatan', label: 'Kecamatan Domisili (Final)', group: 'Domisili & Kontak' },
    { key: 'kelurahan', label: 'Kelurahan/Desa Domisili (Final)', group: 'Domisili & Kontak' },
    { key: 'email', label: 'Email', group: 'Domisili & Kontak' },
    { key: 'telp', label: 'Nomor WhatsApp / Telepon', group: 'Domisili & Kontak' },
    { key: 'qrValidasi', label: 'Barcode / QR Code Validasi Sah (Gambar)', group: 'Validasi & Surat' },
    { key: 'kodeValidasi', label: 'Kode Validasi SKL (Teks)', group: 'Validasi & Surat' },
    { key: 'urlValidasi', label: 'URL Validasi SKL (Teks)', group: 'Validasi & Surat' },
    { key: 'tanggalTerbitSkl', label: 'Tanggal Terbit SKL', group: 'Validasi & Surat' },
    { key: 'tanggalGenerate', label: 'Tanggal Generate (Hari Ini)', group: 'Validasi & Surat' },
    { key: 'nomorSuratSkl', label: 'Nomor Surat SKL (Prefix + Urut)', group: 'Validasi & Surat' },
    { key: 'sumberData', label: 'Sumber Data (Verifikasi/Lapor Diri)', group: 'Validasi & Surat' },
    { key: 'staticText', label: 'Teks Tetap / Manual (Ketik Sendiri)', group: 'Validasi & Surat' },
  ];
}

function extractGoogleDocId_(urlOrId) {
  const s = String(urlOrId || '').trim();
  if (!s) return '';
  const m1 = s.match(/\/document\/d\/([a-zA-Z0-9-_]+)/);
  if (m1) return m1[1];
  const m2 = s.match(/\/file\/d\/([a-zA-Z0-9-_]+)/);
  if (m2) return m2[1];
  const m3 = s.match(/[?&]id=([a-zA-Z0-9-_]+)/);
  if (m3) return m3[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(s)) return s;
  return '';
}

function getSklConfigFromSettings_(settings) {
  const s = settings || getSystemSettingsMap_();
  let placeholders = [];
  if (s.SKL_Placeholders_JSON) {
    const p = tryParseJsonSafe_(s.SKL_Placeholders_JSON);
    if (Array.isArray(p)) placeholders = p;
  }
  let mapping = {};
  if (s.SKL_Field_Mapping_JSON) {
    const m = tryParseJsonSafe_(s.SKL_Field_Mapping_JSON);
    if (m && typeof m === 'object') mapping = m;
  }
  let staticValues = {};
  if (s.SKL_Static_Values_JSON) {
    const sv = tryParseJsonSafe_(s.SKL_Static_Values_JSON);
    if (sv && typeof sv === 'object') staticValues = sv;
  }
  return {
    templateUrl: String(s.SKL_Template_URL || '').trim(),
    templateDocId: String(s.SKL_Template_Doc_ID || extractGoogleDocId_(s.SKL_Template_URL || '')).trim(),
    templateName: String(s.SKL_Template_Name || '').trim(),
    placeholders: placeholders,
    fieldMapping: mapping,
    staticValues: staticValues,
    saveWordCopy: String(s.SKL_Save_Word_Copy || 'Ya').trim().toLowerCase() !== 'tidak',
    qrBaseUrl: String(s.SKL_QR_Base_URL || '').trim(),
    nomorSuratPrefix: String(s.SKL_Nomor_Surat_Prefix || '').trim(),
    tanggalTerbit: String(s.SKL_Tanggal_Terbit || '').trim(),
    fileNameFormat: String(s.SKL_File_Name_Format || 'SKL_{noAkun}_{nama}').trim(),
    folderInfo: {
      template: '03_Generate_SKL/Template_SKL',
      pdf: '03_Generate_SKL/PDF_Hasil_SKL/{Kelas}',
      word: '03_Generate_SKL/Word_Hasil_SKL/{Kelas}',
    },
    availableFields: getSklAvailableFields_(),
  };
}

function handleGetSklConfig_(session) {
  return { ok: true, data: getSklConfigFromSettings_() };
}

function handleSaveSklConfig_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengubah Pengaturan SKL.' };
  const c = payload || {};
  const templateUrl = String(c.templateUrl || '').trim();
  const templateDocId = String(c.templateDocId || extractGoogleDocId_(templateUrl)).trim();
  const patch = {
    SKL_Template_URL: templateUrl,
    SKL_Template_Doc_ID: templateDocId,
    SKL_Template_Name: String(c.templateName || '').trim(),
    SKL_Save_Word_Copy: c.saveWordCopy === false ? 'Tidak' : 'Ya',
    SKL_QR_Base_URL: String(c.qrBaseUrl || '').trim(),
    SKL_Nomor_Surat_Prefix: String(c.nomorSuratPrefix || '').trim(),
    SKL_Tanggal_Terbit: String(c.tanggalTerbit || '').trim(),
    SKL_File_Name_Format: String(c.fileNameFormat || 'SKL_{noAkun}_{nama}').trim(),
  };
  if (Array.isArray(c.placeholders)) patch.SKL_Placeholders_JSON = JSON.stringify(c.placeholders);
  if (c.fieldMapping && typeof c.fieldMapping === 'object') patch.SKL_Field_Mapping_JSON = JSON.stringify(c.fieldMapping);
  if (c.staticValues && typeof c.staticValues === 'object') patch.SKL_Static_Values_JSON = JSON.stringify(c.staticValues);
  handleUpdateSystemSettings_(session, { settings: patch });
  return { ok: true, data: getSklConfigFromSettings_() };
}

function suggestSklFieldMapping_(token) {
  const norm = String(token || '').replace(/[{}]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!norm) return '';
  if (norm.indexOf('qr') !== -1 || norm.indexOf('barcode') !== -1) return 'qrValidasi';
  if (norm.indexOf('kodevalidasi') !== -1 || norm.indexOf('validasi') !== -1) return 'kodeValidasi';
  if (norm.indexOf('pisn') !== -1) return 'pisn';
  if (norm.indexOf('register') !== -1) return 'noRegister';
  if (norm.indexOf('noseri') !== -1 || norm.indexOf('seri') !== -1) return 'noSeri';
  if (norm.indexOf('jenisppg') !== -1 || norm.indexOf('jenis') !== -1) return 'jenisPpg';
  if (norm.indexOf('nim') !== -1) return 'nim';
  if (norm.indexOf('nik') !== -1) return 'nikFinal';
  if (norm.indexOf('nopeserta') !== -1 || norm.indexOf('noakun') !== -1 || norm.indexOf('nomorakun') !== -1 || norm.indexOf('nomorpeserta') !== -1) return 'noAkun';
  if (norm.indexOf('namalengkap') !== -1 || norm.indexOf('namafinal') !== -1 || norm === 'nama') return 'namaFinal';
  if (norm.indexOf('tempatlahir') !== -1) return 'tempatLahirFinal';
  if (norm.indexOf('tanggallahir') !== -1 || norm.indexOf('tgllahir') !== -1) return 'tanggalLahirFinal';
  if (norm === 'ttl' || norm.indexOf('tempattanggallahir') !== -1) return 'ttlFinal';
  if (norm.indexOf('bidang') !== -1 || norm.indexOf('prodi') !== -1 || norm.indexOf('mapel') !== -1) return 'bidangStudi';
  if (norm.indexOf('kelas') !== -1) return 'kelas';
  if (norm.indexOf('provinsi') !== -1) return 'provinsi';
  if (norm.indexOf('kabupaten') !== -1 || norm.indexOf('kota') !== -1) return 'kabupaten';
  if (norm.indexOf('kecamatan') !== -1) return 'kecamatan';
  if (norm.indexOf('kelurahan') !== -1 || norm.indexOf('desa') !== -1) return 'kelurahan';
  if (norm.indexOf('tanggalterbit') !== -1 || norm.indexOf('tglterbit') !== -1) return 'tanggalTerbitSkl';
  if (norm.indexOf('tanggal') !== -1 || norm.indexOf('tgl') !== -1) return 'tanggalGenerate';
  if (norm.indexOf('nomorsurat') !== -1 || norm.indexOf('nosurat') !== -1) return 'nomorSuratSkl';
  if (norm.indexOf('instansi') !== -1 || norm.indexOf('sekolah') !== -1 || norm.indexOf('madrasah') !== -1) return 'instansi';
  return '';
}

function scanDocPlaceholders_(docId) {
  const doc = DocumentApp.openById(docId);
  const found = {};
  const extract = function(text) {
    if (!text) return;
    const matches = String(text).match(/\{\{[^}]+\}\}/g);
    if (matches) {
      matches.forEach(function(m) {
        const clean = m.trim();
        if (clean) found[clean] = true;
      });
    }
  };
  extract(doc.getBody().getText());
  const header = doc.getHeader();
  if (header) extract(header.getText());
  const footer = doc.getFooter();
  if (footer) extract(footer.getText());
  const name = doc.getName();
  return { name: name, placeholders: Object.keys(found) };
}

function handleUploadSklTemplate_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengunggah Template SKL.' };
  const fileName = String((payload && payload.fileName) || 'Template_SKL.docx').trim();
  const base64 = String((payload && payload.data) || '').replace(/\s/g, '');
  if (!base64) return { ok: false, message: 'File template kosong.' };

  const folderInfo = getOrCreateFolderPath_(['03_Generate_SKL', 'Template_SKL']);
  const mime = String(payload.mimeType || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  const blob = Utilities.newBlob(Utilities.base64Decode(base64), mime, fileName);

  // Simpan file asli (.docx) terlebih dahulu di folder Template_SKL
  const rawFile = folderInfo.folder.createFile(blob);
  rawFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  logDriveFile_({
    fileId: rawFile.getId(),
    kategori: 'Generate SKL - Template Word',
    folderPath: folderInfo.path,
    namaFile: fileName,
    tipeFile: 'DOCX',
    urlFile: rawFile.getUrl(),
    dibuatOleh: session.nama,
  });

  // Jika Advanced Drive Service diaktifkan, otomatis konversi .docx -> Google Docs agar siap di-mail merge
  let convertedDocId = '';
  let convertedUrl = '';
  let docName = fileName;
  let placeholders = [];
  let suggestedMapping = {};
  try {
    if (typeof Drive !== 'undefined' && Drive.Files && Drive.Files.copy) {
      const resource = {
        name: fileName.replace(/\.docx?$/i, '') + ' (Google Docs Template)',
        mimeType: MimeType.GOOGLE_DOCS,
        parents: [folderInfo.folder.getId()],
      };
      const converted = Drive.Files.copy(resource, rawFile.getId());
      convertedDocId = converted.id;
      convertedUrl = 'https://docs.google.com/document/d/' + convertedDocId + '/edit';
      const scan = scanDocPlaceholders_(convertedDocId);
      docName = scan.name;
      placeholders = scan.placeholders;
      placeholders.forEach(function(tok) {
        suggestedMapping[tok] = suggestSklFieldMapping_(tok);
      });
      logDriveFile_({
        fileId: convertedDocId,
        kategori: 'Generate SKL - Template Google Docs',
        folderPath: folderInfo.path,
        namaFile: docName,
        tipeFile: 'GDOC',
        urlFile: convertedUrl,
        dibuatOleh: session.nama,
      });
    }
  } catch (e) {
    // Jika Advanced Drive Service belum aktif, kembalikan URL file Drive agar admin dapat membuka sebagai Google Docs
  }

  return {
    ok: true,
    data: {
      rawFileId: rawFile.getId(),
      rawFileUrl: rawFile.getUrl(),
      folderPath: folderInfo.path,
      converted: Boolean(convertedDocId),
      templateDocId: convertedDocId,
      templateUrl: convertedUrl || rawFile.getUrl(),
      templateName: docName,
      placeholders: placeholders,
      suggestedMapping: suggestedMapping,
      message: convertedDocId
        ? 'Template Word berhasil diunggah & dikonversi ke Google Docs. Ditemukan ' + placeholders.length + ' placeholder {{...}}.'
        : 'File Word berhasil tersimpan di ' + folderInfo.path + '. Buka file lalu pilih File -> Simpan sebagai Google Dokumen, kemudian tempel tautannya di kolom Template SKL dan klik Scan {{...}}.',
    },
  };
}

function handleScanSklTemplate_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const urlOrId = String((payload && (payload.templateUrl || payload.templateDocId)) || '').trim();
  const docId = extractGoogleDocId_(urlOrId);
  if (!docId) {
    return { ok: false, message: 'Tautan atau ID Google Docs Template SKL tidak valid.' };
  }
  const scan = scanDocPlaceholders_(docId);
  const existingCfg = getSklConfigFromSettings_();
  const fieldMapping = {};
  scan.placeholders.forEach(function(tok) {
    fieldMapping[tok] = (existingCfg.fieldMapping && existingCfg.fieldMapping[tok]) || suggestSklFieldMapping_(tok);
  });

  handleUpdateSystemSettings_(session, {
    settings: {
      SKL_Template_URL: 'https://docs.google.com/document/d/' + docId + '/edit',
      SKL_Template_Doc_ID: docId,
      SKL_Template_Name: scan.name,
      SKL_Placeholders_JSON: JSON.stringify(scan.placeholders),
      SKL_Field_Mapping_JSON: JSON.stringify(fieldMapping),
    },
  });

  return {
    ok: true,
    data: {
      templateDocId: docId,
      templateUrl: 'https://docs.google.com/document/d/' + docId + '/edit',
      templateName: scan.name,
      placeholders: scan.placeholders,
      fieldMapping: fieldMapping,
      availableFields: getSklAvailableFields_(),
    },
  };
}

function mapSklRow_(r, rowIdx) {
  return {
    rowIdx: rowIdx,
    noAkun: cleanNoPeserta_(r[0]),
    nim: cleanNoPeserta_(r[1]),
    namaFinal: String(r[2] || ''),
    bidangStudi: String(r[3] || ''),
    kelas: String(r[4] || ''),
    pisn: String(r[5] || ''),
    noRegister: String(r[6] || ''),
    noSeri: String(r[7] || ''),
    sumberData: String(r[8] || ''),
    kodeValidasi: String(r[9] || ''),
    linkPdf: String(r[10] || ''),
    linkWord: String(r[11] || ''),
    fileIdPdf: String(r[12] || ''),
    fileIdWord: String(r[13] || ''),
    folderPath: String(r[14] || ''),
    downloadCount: Number(r[15] || 0),
    generatedAt: toWibIso_(r[16]),
    lastDownloadedAt: toWibIso_(r[17]),
    updatedBy: String(r[18] || ''),
    jenisPpg: String(r[19] || 'Dalam Jabatan').trim() || 'Dalam Jabatan',
    noUrutSkl: Number(r[20] || 0) || 0,
    nomorSuratSkl: String(r[21] || '').trim(),
    waliKelas: String(r[22] || '-').trim() || '-',
  };
}

function formatNomorSuratSkl_(prefixTemplate, seqNum) {
  const padded = String(Math.max(1, Number(seqNum || 1))).padStart(4, '0');
  const tpl = String(prefixTemplate || '').trim();
  if (!tpl) return '';
  if (/\{\{\s*nomor\s*surat\s*\}\}/i.test(tpl)) {
    return tpl.replace(/\{\{\s*nomor\s*surat\s*\}\}/gi, padded);
  }
  return tpl + '/' + padded;
}

function getNextSklSequence_(ss) {
  const sheet = ss.getSheetByName(SHEETS.SKL);
  let maxSeq = 0;
  if (sheet && sheet.getLastRow() >= 2) {
    const cols = Math.max(sheet.getLastColumn(), 21);
    const rows = sheet.getRange(2, 21, sheet.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < rows.length; i++) {
      const n = Number(rows[i][0] || 0);
      if (isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return maxSeq + 1;
}

function getSklMap_(ss) {
  const sheet = ss.getSheetByName(SHEETS.SKL);
  const map = {};
  if (!sheet || sheet.getLastRow() < 2) return map;
  const cols = Math.max(sheet.getLastColumn(), 22);
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, cols).getValues();
  for (let i = 0; i < rows.length; i++) {
    const norm = normalizeNoPeserta_(rows[i][0]);
    if (!norm) continue;
    map[norm] = mapSklRow_(rows[i], i + 2);
  }
  return map;
}

/**
 * Resolusi data akhir untuk SKL dengan prioritas:
 *   1. Verifikasi Identitas Serdik (jika sudah diverifikasi)
 *   2. Hasil Lapor Diri
 *   3. Master Data_Peserta (+ Data_Serdik)
 */
function buildResolvedSklData_(ss, noAkun, publicOriginOverride) {
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const pRowIdx = findUniqueNoPesertaRow_(pSheet, noAkun);
  if (pRowIdx === -1) return null;
  const tz = ss.getSpreadsheetTimeZone();
  const pRow = pSheet.getRange(pRowIdx, 1, 1, Math.max(pSheet.getLastColumn(), 48)).getValues()[0];
  const pProfile = mapPesertaRowToProfile_(pRow, tz);
  const lapor = getExistingLaporDataByAkun_(noAkun);
  const verif = getVerifikasiIdentitasByAkun_(ss, noAkun);
  const serdik = getSerdikMap_(ss)[normalizeNoPeserta_(noAkun)] || {};
  const existingSkl = getSklMap_(ss)[normalizeNoPeserta_(noAkun)] || null;
  const cfg = getSklConfigFromSettings_();

  const useVerif = Boolean(verif && verif.sudahVerifikasi);
  const sumberData = useVerif ? 'Verifikasi Identitas' : (lapor ? 'Lapor Diri' : 'Master Peserta');

  const nikFinal = (useVerif && verif.nikFinal) || cleanNoPeserta_(pRow[13]);
  const namaFinal = String((useVerif && verif.namaFinal) || (lapor && (lapor.namaIjazahS1 || lapor.namaLengkap)) || pProfile.namaIjazah || pProfile.nama || '').trim().toUpperCase();
  const tempatLahirFinal = String((useVerif && verif.tempatLahirFinal) || (lapor && lapor.tempatlahir) || pProfile.tempatLahir || '').trim().toUpperCase();
  const tglRaw = (useVerif && verif.tanggalLahirFinal) || (lapor && lapor.tanggallahir) || normalizeDateYmdSafe_(pRow[18], tz);
  const tanggalLahirFinal = formatDateIndoLong_(tglRaw);
  const ttlFinal = (tempatLahirFinal ? tempatLahirFinal + ', ' : '') + tanggalLahirFinal;
  const nim = (existingSkl && existingSkl.nim) || serdik.nim || (pProfile.nim && pProfile.nim !== '-' ? pProfile.nim : '');
  const nowIndo = formatDateIndoLong_(new Date());

  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    pProfile.noAkun + '|' + nim + '|' + namaFinal + '|' + nikFinal + '|SKL-PPG-UINJKT'
  );
  const hexCode = digest.slice(0, 6).map(function(b) {
    const v = (b < 0 ? b + 256 : b).toString(16).toUpperCase();
    return v.length === 1 ? '0' + v : v;
  }).join('');
  const kodeValidasi = (existingSkl && existingSkl.kodeValidasi) || ('SKL-' + hexCode);
  const rawBase = String(cfg.qrBaseUrl || publicOriginOverride || '').trim().replace(/\/$/, '');
  const urlValidasi = rawBase
    ? rawBase + '/?verify=' + encodeURIComponent(kodeValidasi) + '&akun=' + encodeURIComponent(pProfile.noAkun)
    : ('VALIDASI SKL PPG FITK UIN JAKARTA | Kode: ' + kodeValidasi + ' | Akun: ' + pProfile.noAkun + ' | Nama: ' + namaFinal + ' | NIM: ' + (nim || '-'));

  const seqNum = (existingSkl && existingSkl.noUrutSkl > 0)
    ? existingSkl.noUrutSkl
    : getNextSklSequence_(ss);
  const nomorSuratSkl = (existingSkl && existingSkl.nomorSuratSkl && !/\{\{\s*nomor\s*surat\s*\}\}/i.test(existingSkl.nomorSuratSkl))
    ? existingSkl.nomorSuratSkl
    : (formatNomorSuratSkl_(cfg.nomorSuratPrefix, seqNum) || kodeValidasi);

  return {
    noAkun: pProfile.noAkun,
    nim: nim || '-',
    nikFinal: nikFinal || '-',
    namaFinal: namaFinal || '-',
    tempatLahirFinal: tempatLahirFinal || '-',
    tanggalLahirFinal: tanggalLahirFinal || '-',
    ttlFinal: ttlFinal || '-',
    jenisKelamin: pProfile.jk || '-',
    bidangStudi: pProfile.mapel || '-',
    kelas: pProfile.kelas || 'Belum Diplot',
    pisn: (existingSkl && existingSkl.pisn) || '-',
    noRegister: (existingSkl && existingSkl.noRegister) || '-',
    noSeri: (existingSkl && existingSkl.noSeri) || '-',
    jenisPpg: (existingSkl && existingSkl.jenisPpg) || 'Dalam Jabatan',
    instansi: (lapor && lapor.satker_nama) || pProfile.instansi || '-',
    statusGuru: (lapor && lapor.statusGuru) || pProfile.statusGuru || '-',
    jenjang: (lapor && lapor.JenjangMengajar) || pProfile.jenjang || '-',
    s1Univ: (lapor && lapor.s1Univ) || '-',
    s1Prodi: (lapor && lapor.s1Prodi) || '-',
    s1Lulus: (lapor && lapor.s1Lulus) ? formatDateIndoLong_(lapor.s1Lulus) : '-',
    s1NoIjazah: (lapor && lapor.s1NoIjazah) || '-',
    provinsi: String((useVerif && verif.provinsi) || (lapor && lapor.dom_prov_nama) || pProfile.provinsi || '-').toUpperCase(),
    kabupaten: String((useVerif && verif.kabupaten) || (lapor && lapor.dom_kab_nama) || pProfile.kabupaten || '-').toUpperCase(),
    kecamatan: String((useVerif && verif.kecamatan) || (lapor && lapor.dom_kec_nama) || pProfile.kecamatan || '-').toUpperCase(),
    kelurahan: String((useVerif && verif.kelurahan) || (lapor && lapor.dom_kel_nama) || pProfile.kelurahan || '-').toUpperCase(),
    email: (lapor && lapor.emailPribadi) || pProfile.email || '-',
    telp: (lapor && lapor.whatsapp) || pProfile.telp || '-',
    kodeValidasi: kodeValidasi,
    urlValidasi: urlValidasi,
    qrValidasi: urlValidasi,
    tanggalGenerate: nowIndo,
    tanggalTerbitSkl: cfg.tanggalTerbit ? formatDateIndoLong_(cfg.tanggalTerbit) : nowIndo,
    nomorSuratSkl: nomorSuratSkl,
    noUrutSkl: seqNum,
    sumberData: sumberData,
    statusAktif: pProfile.statusAktif,
    existingSkl: existingSkl,
  };
}

function handleGetSklMhs_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, false);
  const ss = getMasterSpreadsheet_();
  const resolved = buildResolvedSklData_(ss, noAkun);
  if (!resolved) return { ok: false, message: 'Data peserta tidak ditemukan.' };
  const cfg = getSklConfigFromSettings_();
  return {
    ok: true,
    data: {
      student: resolved,
      skl: resolved.existingSkl,
      templateReady: Boolean(cfg.templateDocId),
      saveWordCopy: cfg.saveWordCopy,
    },
  };
}

function escapeRegexForReplace_(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceTokenWithQrImage_(container, token, qrPayloadUrl) {
  try {
    const qrApiUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=4&data=' + encodeURIComponent(qrPayloadUrl);
    const resp = UrlFetchApp.fetch(qrApiUrl, { muteHttpExceptions: true });
    if (resp.getResponseCode() !== 200) {
      container.replaceText(escapeRegexForReplace_(token), qrPayloadUrl);
      return false;
    }
    const imgBlob = resp.getBlob();
    let found = container.findText(escapeRegexForReplace_(token));
    let inserted = false;
    while (found) {
      const elem = found.getElement();
      const start = found.getStartOffset();
      const end = found.getEndOffsetInclusive();
      const textElem = elem.asText();
      textElem.deleteText(start, end);
      const parent = textElem.getParent();
      if (parent && parent.getType() === DocumentApp.ElementType.PARAGRAPH) {
        const para = parent.asParagraph();
        const img = para.insertInlineImage(para.getChildIndex(textElem) + (textElem.getText().length > 0 ? 1 : 0), imgBlob);
        img.setWidth(78);
        img.setHeight(78);
        inserted = true;
      }
      found = container.findText(escapeRegexForReplace_(token));
    }
    return inserted;
  } catch (e) {
    container.replaceText(escapeRegexForReplace_(token), qrPayloadUrl);
    return false;
  }
}

function handleGenerateSkl_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, true);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const cfg = getSklConfigFromSettings_();
    if (!cfg.templateDocId) {
      return { ok: false, message: 'Template SKL belum dikonfigurasi oleh Admin pada menu Pengaturan SKL.' };
    }

    const resolved = buildResolvedSklData_(ss, noAkun, payload && payload.publicOrigin ? String(payload.publicOrigin) : '');
    if (!resolved) return { ok: false, message: 'Data peserta tidak ditemukan.' };

    const kelasSafe = sanitizeDriveSegment_(resolved.kelas || 'Umum');
    const pdfFolderInfo = getOrCreateFolderPath_(['03_Generate_SKL', 'PDF_Hasil_SKL', kelasSafe]);
    const wordFolderInfo = cfg.saveWordCopy
      ? getOrCreateFolderPath_(['03_Generate_SKL', 'Word_Hasil_SKL', kelasSafe])
      : null;

    const baseFileName = sanitizeDriveSegment_(
      (cfg.fileNameFormat || 'SKL_{noAkun}_{nama}')
        .replace(/\{noAkun\}/gi, resolved.noAkun)
        .replace(/\{nim\}/gi, resolved.nim || '-')
        .replace(/\{nama\}/gi, resolved.namaFinal)
        .replace(/\{kelas\}/gi, kelasSafe)
    );

    const templateFile = DriveApp.getFileById(cfg.templateDocId);
    const tempCopy = templateFile.makeCopy('TEMP_' + baseFileName, pdfFolderInfo.folder);
    const doc = DocumentApp.openById(tempCopy.getId());

    const containers = [doc.getBody()];
    if (doc.getHeader()) containers.push(doc.getHeader());
    if (doc.getFooter()) containers.push(doc.getFooter());

    const tokens = Array.isArray(cfg.placeholders) && cfg.placeholders.length
      ? cfg.placeholders
      : Object.keys(cfg.fieldMapping || {});

    tokens.forEach(function(tok) {
      const mappedKey = (cfg.fieldMapping && cfg.fieldMapping[tok]) || suggestSklFieldMapping_(tok);
      if (!mappedKey) return;
      if (mappedKey === 'qrValidasi') {
        containers.forEach(function(c) {
          replaceTokenWithQrImage_(c, tok, resolved.urlValidasi);
        });
      } else if (mappedKey === 'staticText') {
        const staticVal = (cfg.staticValues && cfg.staticValues[tok]) || '';
        containers.forEach(function(c) {
          c.replaceText(escapeRegexForReplace_(tok), String(staticVal));
        });
      } else {
        const val = resolved[mappedKey] !== undefined && resolved[mappedKey] !== null ? String(resolved[mappedKey]) : '-';
        containers.forEach(function(c) {
          c.replaceText(escapeRegexForReplace_(tok), val);
        });
      }
    });

    doc.saveAndClose();

    // Export PDF
    const pdfBlob = tempCopy.getAs(MimeType.PDF).setName(baseFileName + '.pdf');
    const oldPdf = pdfFolderInfo.folder.getFilesByName(baseFileName + '.pdf');
    while (oldPdf.hasNext()) oldPdf.next().setTrashed(true);
    const pdfFile = pdfFolderInfo.folder.createFile(pdfBlob);
    pdfFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    const pdfUrl = pdfFile.getUrl();
    logDriveFile_({
      fileId: pdfFile.getId(),
      kategori: 'Generate SKL - PDF',
      folderPath: pdfFolderInfo.path,
      namaFile: baseFileName + '.pdf',
      tipeFile: 'PDF',
      noAkun: resolved.noAkun,
      namaPeserta: resolved.namaFinal,
      kelas: resolved.kelas,
      urlFile: pdfUrl,
      dibuatOleh: session.nama,
    });

    // Opsional: Simpan salinan Word (.docx)
    let wordUrl = '';
    let wordFileId = '';
    if (cfg.saveWordCopy && wordFolderInfo) {
      try {
        const docxMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        const exportUrl = 'https://www.googleapis.com/drive/v3/files/' + tempCopy.getId() + '/export?mimeType=' + encodeURIComponent(docxMime);
        const resp = UrlFetchApp.fetch(exportUrl, {
          headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
          muteHttpExceptions: true,
        });
        if (resp.getResponseCode() === 200) {
          const docxBlob = resp.getBlob().setName(baseFileName + '.docx');
          const oldW = wordFolderInfo.folder.getFilesByName(baseFileName + '.docx');
          while (oldW.hasNext()) oldW.next().setTrashed(true);
          const wordFile = wordFolderInfo.folder.createFile(docxBlob);
          wordFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
          wordUrl = wordFile.getUrl();
          wordFileId = wordFile.getId();
          logDriveFile_({
            fileId: wordFileId,
            kategori: 'Generate SKL - Word',
            folderPath: wordFolderInfo.path,
            namaFile: baseFileName + '.docx',
            tipeFile: 'DOCX',
            noAkun: resolved.noAkun,
            namaPeserta: resolved.namaFinal,
            kelas: resolved.kelas,
            urlFile: wordUrl,
            dibuatOleh: session.nama,
          });
        }
      } catch (e) {
        // Fallback tanpa memblokir PDF
      }
    }

    tempCopy.setTrashed(true);

    // Simpan metadata ke sheet Data_SKL
    const sheet = ensureSklSheet_(ss);
    const existing = resolved.existingSkl;
    const nextDlCount = existing ? Number(existing.downloadCount || 0) : 0;
    const snapSkl = resolvePesertaIdentitySnapshot_(ss, resolved.noAkun, resolved.namaFinal);
    const now = nowWibText_();
    const rowValues = [
      "'" + resolved.noAkun,
      resolved.nim && resolved.nim !== '-' ? "'" + resolved.nim : "'-",
      safeSheetText_(resolved.namaFinal || '-'),
      safeSheetText_(resolved.bidangStudi || '-'),
      safeSheetText_(resolved.kelas || '-'),
      safeSheetText_(resolved.pisn && resolved.pisn !== '-' ? resolved.pisn : ''),
      safeSheetText_(resolved.noRegister && resolved.noRegister !== '-' ? resolved.noRegister : ''),
      safeSheetText_(resolved.noSeri && resolved.noSeri !== '-' ? resolved.noSeri : ''),
      safeSheetText_(resolved.sumberData),
      safeSheetText_(resolved.kodeValidasi),
      safeSheetText_(pdfUrl),
      safeSheetText_(wordUrl || (existing ? existing.linkWord : '')),
      safeSheetText_(pdfFile.getId()),
      safeSheetText_(wordFileId || (existing ? existing.fileIdWord : '')),
      safeSheetText_(pdfFolderInfo.path),
      nextDlCount,
      now,
      existing ? existing.lastDownloadedAt : '',
      safeSheetText_(session.nama),
      safeSheetText_(resolved.jenisPpg || 'Dalam Jabatan'),
      resolved.noUrutSkl || getNextSklSequence_(ss),
      safeSheetText_(resolved.nomorSuratSkl || ''),
      safeSheetText_(snapSkl.waliKelas || '-'),
    ];

    if (existing && existing.rowIdx) {
      sheet.getRange(existing.rowIdx, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: resolved.noAkun,
      targetNama: resolved.namaFinal,
      targetSheet: SHEETS.SKL,
      actionType: 'GENERATE_SKL',
      summary: 'Generate SKL (' + resolved.sumberData + ') — Kode: ' + resolved.kodeValidasi,
      afterData: { linkPdf: pdfUrl, linkWord: wordUrl, folderPath: pdfFolderInfo.path },
      buktiUrl: pdfUrl,
    });
    bumpDataVersion_();

    const updated = getSklMap_(ss)[normalizeNoPeserta_(resolved.noAkun)];
    return {
      ok: true,
      message: 'SKL berhasil di-generate menggunakan data terbaru (' + resolved.sumberData + ').',
      data: {
        student: buildResolvedSklData_(ss, resolved.noAkun),
        skl: updated,
      },
    };
  } finally {
    lock.releaseLock();
  }
}

function handleRecordSklDownload_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, false);
  const ss = getMasterSpreadsheet_();
  const sheet = ensureSklSheet_(ss);
  const existing = getSklMap_(ss)[normalizeNoPeserta_(noAkun)];
  if (!existing) return { ok: false, message: 'SKL belum di-generate.' };
  const nextCount = Number(existing.downloadCount || 0) + 1;
  const now = nowWibText_();
  sheet.getRange(existing.rowIdx, 16).setValue(nextCount);
  sheet.getRange(existing.rowIdx, 18).setValue(now);
  bumpDataVersion_();
  return { ok: true, data: { downloadCount: nextCount, lastDownloadedAt: toWibIso_(now) } };
}

function handleListSklAdmin_(session) {
  if (session.role !== 'admin' && !hasPermission_(session, 'lihat_monitoring')) {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const ss = getMasterSpreadsheet_();
  const tz = ss.getSpreadsheetTimeZone();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const pesertaList = getPesertaSummaryList_(ss, session, false);
  const verifMap = getVerifikasiIdentitasMap_(ss);
  const sklMap = getSklMap_(ss);
  const serdikMap = getSerdikMap_(ss);

  const pExtraMap = {};
  if (pSheet && pSheet.getLastRow() >= 2) {
    pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 20)).getValues().forEach(function(r) {
      const k = normalizeNoPeserta_(r[1]);
      if (k) pExtraMap[k] = {
        nik: cleanNoPeserta_(r[13]),
        tempatLahir: String(r[17] || '').trim().toUpperCase(),
        tanggalLahir: normalizeDateYmdSafe_(r[18], tz),
      };
    });
  }

  const laporMap = {};
  const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  if (lSheet && lSheet.getLastRow() >= 2) {
    lSheet.getRange(2, 1, lSheet.getLastRow() - 1, Math.min(Math.max(lSheet.getLastColumn(), 10), 10)).getValues().forEach(function(lr) {
      const k = normalizeNoPeserta_(lr[1]);
      if (k) laporMap[k] = {
        nama: String(lr[3] || lr[2] || '').trim().toUpperCase(),
        tempatLahir: String(lr[4] || '').trim().toUpperCase(),
        tanggalLahir: normalizeDateYmdSafe_(lr[5], tz),
      };
    });
  }

  const rows = pesertaList.map(function(p) {
    const norm = normalizeNoPeserta_(p.noAkun);
    const v = verifMap[norm] || null;
    const ld = laporMap[norm] || null;
    const px = pExtraMap[norm] || {};
    const s = sklMap[norm] || null;
    const sd = serdikMap[norm] || {};
    const useVerif = Boolean(v && v.sudahVerifikasi);
    const resolvedSumber = useVerif ? 'Verifikasi Identitas' : (ld ? 'Lapor Diri' : 'Master Peserta');
    return {
      noAkun: p.noAkun,
      nim: (s && s.nim) || sd.nim || (p.nim && p.nim !== '-' ? p.nim : ''),
      nama: (useVerif && v.namaFinal) ? v.namaFinal : ((ld && ld.nama) || p.nama),
      nikFinal: (useVerif && v.nikFinal) || px.nik || '',
      tempatLahirFinal: (useVerif && v.tempatLahirFinal) || (ld && ld.tempatLahir) || px.tempatLahir || '',
      tanggalLahirFinal: formatDateIndoLong_((useVerif && v.tanggalLahirFinal) || (ld && ld.tanggalLahir) || px.tanggalLahir || ''),
      bidangStudi: p.mapel || '',
      kelas: p.kelas || 'Belum Diplot',
      statusAktif: p.statusAktif || 'Aktif',
      identitasVerified: useVerif,
      hasLaporDiri: Boolean(ld),
      resolvedSumberData: resolvedSumber,
      pisn: s ? s.pisn : '',
      noRegister: s ? s.noRegister : '',
      noSeri: s ? s.noSeri : '',
      jenisPpg: s ? (s.jenisPpg || 'Dalam Jabatan') : 'Dalam Jabatan',
      sudahGenerate: Boolean(s && s.linkPdf),
      sudahDownload: Boolean(s && Number(s.downloadCount || 0) > 0),
      downloadCount: s ? Number(s.downloadCount || 0) : 0,
      sumberData: (s && s.sumberData) ? s.sumberData : resolvedSumber,
      kodeValidasi: s ? s.kodeValidasi : '',
      linkPdf: s ? s.linkPdf : '',
      linkWord: s ? s.linkWord : '',
      folderPath: s ? s.folderPath : '',
      generatedAt: s ? s.generatedAt : '',
      lastDownloadedAt: s ? s.lastDownloadedAt : '',
    };
  });

  return {
    ok: true,
    data: {
      config: getSklConfigFromSettings_(),
      rows: rows,
    },
  };
}

function handleSaveSklMeta_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const noAkun = cleanNoPeserta_(payload && payload.noAkun || '');
  if (!noAkun) return { ok: false, message: 'Nomor Akun wajib diisi.' };
  const ss = getMasterSpreadsheet_();
  const sheet = ensureSklSheet_(ss);
  const existing = getSklMap_(ss)[normalizeNoPeserta_(noAkun)];
  const p = findPesertaByNoAkun_(ss, noAkun);
  const resolved = buildResolvedSklData_(ss, noAkun);
  const nimIn = cleanNoPeserta_(payload.nim || '');
  const pisn = String(payload.pisn || '').trim();
  const noRegister = String(payload.noRegister || '').trim();
  const noSeri = String(payload.noSeri || '').trim();
  const jenisPpg = String(payload.jenisPpg || 'Dalam Jabatan').trim() || 'Dalam Jabatan';
  const resolvedNama = (resolved && resolved.namaFinal && resolved.namaFinal !== '-') ? resolved.namaFinal : (p ? p.nama : '');
  const resolvedSumber = (resolved && resolved.sumberData) || 'Master Peserta';
  if (existing) {
    if (nimIn) sheet.getRange(existing.rowIdx, 2).setValue("'" + nimIn);
    if (resolvedNama) sheet.getRange(existing.rowIdx, 3).setValue(safeSheetText_(resolvedNama));
    sheet.getRange(existing.rowIdx, 6, 1, 4).setValues([[
      safeSheetText_(pisn), safeSheetText_(noRegister), safeSheetText_(noSeri), safeSheetText_(resolvedSumber)
    ]]);
    sheet.getRange(existing.rowIdx, 20).setValue(safeSheetText_(jenisPpg));
  } else {
    const row = new Array(22).fill('');
    row[0] = "'" + noAkun;
    row[1] = (nimIn || (p && p.nim && p.nim !== '-')) ? "'" + (nimIn || cleanNoPeserta_(p.nim)) : '';
    row[2] = safeSheetText_(resolvedNama);
    row[3] = safeSheetText_(p ? p.mapel : '');
    row[4] = safeSheetText_(p ? p.kelas : '');
    row[5] = safeSheetText_(pisn);
    row[6] = safeSheetText_(noRegister);
    row[7] = safeSheetText_(noSeri);
    row[8] = safeSheetText_(resolvedSumber);
    row[15] = 0;
    row[18] = safeSheetText_(session.nama);
    row[19] = safeSheetText_(jenisPpg);
    sheet.appendRow(row);
  }
  bumpDataVersion_();
  return { ok: true };
}

function handleImportSklMetaBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengimpor metadata SKL.' };
  const rowsInput = Array.isArray(payload && payload.rows) ? payload.rows : [];
  if (!rowsInput.length) return { ok: false, message: 'Data import kosong.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSklSheet_(ss);
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const verifMap = getVerifikasiIdentitasMap_(ss);
    const laporNamaMap = {};
    const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
    if (lSheet && lSheet.getLastRow() >= 2) {
      lSheet.getRange(2, 1, lSheet.getLastRow() - 1, 5).getValues().forEach(function(lr) {
        const k = normalizeNoPeserta_(lr[1]);
        if (k) laporNamaMap[k] = String(lr[3] || lr[2] || '').trim().toUpperCase();
      });
    }
    const pByNorm = {};
    if (pSheet && pSheet.getLastRow() >= 2) {
      pSheet.getRange(2, 1, pSheet.getLastRow() - 1, 21).getValues().forEach(function(r) {
        const k = normalizeNoPeserta_(r[1]);
        if (k) pByNorm[k] = {
          noAkun: cleanNoPeserta_(r[1]),
          nim: cleanNoPeserta_(r[2]),
          nama: String(r[3] || ''),
          mapel: String(r[7] || ''),
          kelas: String(r[19] || ''),
        };
      });
    }

    const existingRows = sheet.getLastRow() >= 2
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 22).getValues().map(function(r) {
          return padMatrixRow_(r, 22);
        })
      : [];
    const indexByNorm = {};
    existingRows.forEach(function(r, idx) {
      const k = normalizeNoPeserta_(r[0]);
      if (k) indexByNorm[k] = idx;
    });

    const newRows = [];
    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    rowsInput.forEach(function(item) {
      const cleanAkun = cleanNoPeserta_(item.noAkun || '');
      const norm = normalizeNoPeserta_(cleanAkun);
      if (!norm) { skipped++; return; }
      const pMeta = pByNorm[norm];
      const vRec = verifMap[norm] || null;
      const useVerif = Boolean(vRec && vRec.sudahVerifikasi);
      const laporNama = laporNamaMap[norm] || '';
      // Prioritas penarikan identitas: Verifikasi Identitas -> Lapor Diri -> Master Peserta
      // Tanpa menimpa sheet Data_Lapor_Diri maupun Data_Peserta!
      const resolvedSumber = useVerif ? 'Verifikasi Identitas' : (laporNama ? 'Lapor Diri' : 'Master Peserta');
      const resolvedNama = (useVerif && vRec.namaFinal) || laporNama || (pMeta ? pMeta.nama : (item.nama || ''));
      const pisn = String(item.pisn || '').trim();
      const noRegister = String(item.noRegister || '').trim();
      const noSeri = String(item.noSeri || '').trim();
      const jenisPpg = String(item.jenisPpg || '').trim();
      const nimIn = cleanNoPeserta_(item.nim || '');

      if (indexByNorm[norm] !== undefined) {
        const pos = indexByNorm[norm];
        const row = pos < existingRows.length ? existingRows[pos] : newRows[pos - existingRows.length];
        if (nimIn) row[1] = "'" + nimIn;
        if (resolvedNama) row[2] = safeSheetText_(resolvedNama);
        if (pMeta && pMeta.mapel) row[3] = safeSheetText_(pMeta.mapel);
        if (pMeta && pMeta.kelas) row[4] = safeSheetText_(pMeta.kelas);
        if (pisn !== '') row[5] = safeSheetText_(pisn);
        if (noRegister !== '') row[6] = safeSheetText_(noRegister);
        if (noSeri !== '') row[7] = safeSheetText_(noSeri);
        row[8] = safeSheetText_(resolvedSumber);
        if (jenisPpg !== '') row[19] = safeSheetText_(jenisPpg);
        row[18] = safeSheetText_(session.nama);
        if (pos < existingRows.length) updated++;
      } else {
        const row = new Array(22).fill('');
        row[0] = "'" + cleanAkun;
        row[1] = (nimIn || (pMeta && pMeta.nim)) ? "'" + (nimIn || pMeta.nim) : '';
        row[2] = safeSheetText_(resolvedNama);
        row[3] = safeSheetText_(pMeta ? pMeta.mapel : '');
        row[4] = safeSheetText_(pMeta ? pMeta.kelas : '');
        row[5] = safeSheetText_(pisn);
        row[6] = safeSheetText_(noRegister);
        row[7] = safeSheetText_(noSeri);
        row[8] = safeSheetText_(resolvedSumber);
        row[15] = 0;
        row[18] = safeSheetText_(session.nama);
        row[19] = safeSheetText_(jenisPpg || 'Dalam Jabatan');
        newRows.push(row);
        indexByNorm[norm] = existingRows.length + newRows.length - 1;
        inserted++;
      }
    });

    if (existingRows.length > 0 && updated > 0) {
      sheet.getRange(2, 1, existingRows.length, 22).setValues(existingRows);
    }
    if (newRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, 22).setValues(newRows);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: SHEETS.SKL,
      actionType: 'SKL_META_IMPORT',
      summary: 'Import Metadata SKL (PISN/No.Register/No.Seri/Jenis PPG): ' + inserted + ' baru, ' + updated + ' diperbarui, ' + skipped + ' dilewati.',
      afterData: { inserted: inserted, updated: updated, skipped: skipped },
    });
    bumpDataVersion_();
    return { ok: true, data: { inserted: inserted, updated: updated, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}

function handleGetDriveLogs_(session) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.LOG_FILE_DRIVE);
  if (!sheet || sheet.getLastRow() < 2) return { ok: true, data: [] };
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 11).getValues();
  const out = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    out.push({
      fileId: String(r[0] || ''),
      timestamp: r[1] instanceof Date ? r[1].toISOString() : String(r[1] || ''),
      kategori: String(r[2] || ''),
      folderPath: String(r[3] || ''),
      namaFile: String(r[4] || ''),
      tipeFile: String(r[5] || ''),
      noAkun: cleanNoPeserta_(r[6]),
      namaPeserta: String(r[7] || ''),
      kelas: String(r[8] || ''),
      urlFile: String(r[9] || ''),
      dibuatOleh: String(r[10] || ''),
    });
    if (out.length >= 250) break;
  }
  return { ok: true, data: out };
}

/**
 * Jalankan fungsi ini SEKALI dari Editor Apps Script (pilih `authorizeSklPermissions` -> Run)
 * agar Google menampilkan popup izin ("Review permissions" -> Allow) untuk:
 *   - DocumentApp (baca & mail merge Template Google Docs SKL)
 *   - DriveApp (buat folder terstruktur & simpan PDF/Word)
 *   - UrlFetchApp (generate QR/Barcode & ekspor salinan Word .docx)
 * Setelah berhasil diizinkan, lakukan Deploy -> Manage deployments -> Edit -> New version.
 */
function authorizeSklPermissions() {
  // 1. Uji nyata DocumentApp (wajib agar Google memicu izin https://www.googleapis.com/auth/documents)
  const tempDoc = DocumentApp.create('TEMP_CEK_IZIN_SKL_PPG');
  const tempDocId = tempDoc.getId();
  DocumentApp.openById(tempDocId).getBody().getText();
  DriveApp.getFileById(tempDocId).setTrashed(true);

  // 2. Uji nyata UrlFetchApp (wajib agar Google memicu izin script.external_request untuk QR & ekspor Word)
  const qrRes = UrlFetchApp.fetch('https://api.qrserver.com/v1/create-qr-code/?size=40x40&data=PPG-OK', {
    muteHttpExceptions: true,
  });

  // 3. Uji Drive & Spreadsheet
  const info = {
    drive: DriveApp.getRootFolder().getName(),
    spreadsheet: getMasterSpreadsheet_().getName(),
    docsTest: 'OK (temp doc dibuat lalu dipindah ke Sampah)',
    qrFetchHttpStatus: qrRes.getResponseCode(),
    time: new Date().toISOString(),
  };
  Logger.log('Otorisasi LENGKAP berhasil: ' + JSON.stringify(info));
  return info;
}

function maskNikPublic_(nik) {
  const s = String(nik || '').replace(/\D/g, '');
  if (s.length < 10) return s ? '******' : '';
  return s.slice(0, 6) + '******' + s.slice(-4);
}

/**
 * Endpoint PUBLIK (tanpa login) untuk verifikasi barcode/QR Code SKL.
 * Langsung mengembalikan data pengesahan resmi berdasarkan Kode_Validasi.
 */
function handlePublicVerifySkl_(payload) {
  const code = String((payload && (payload.code || payload.kodeValidasi)) || '').trim().toUpperCase();
  const akunFilter = cleanNoPeserta_((payload && payload.noAkun) || '');
  if (!code) {
    return { ok: false, message: 'Kode validasi SKL tidak disertakan.' };
  }
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.SKL);
  if (!sheet || sheet.getLastRow() < 2) {
    return { ok: false, message: 'Belum ada data SKL yang terdaftar di sistem.' };
  }
  const cols = Math.max(sheet.getLastColumn(), 22);
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, cols).getValues();
  let matched = null;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rowCode = String(r[9] || '').trim().toUpperCase();
    const rowAkun = cleanNoPeserta_(r[0]);
    if (rowCode === code && (!akunFilter || normalizeNoPeserta_(rowAkun) === normalizeNoPeserta_(akunFilter))) {
      matched = mapSklRow_(r, i + 2);
      break;
    }
  }
  if (!matched) {
    return { ok: false, message: 'Dokumen SKL dengan kode validasi "' + code + '" tidak ditemukan atau tidak sah.' };
  }
  const resolved = buildResolvedSklData_(ss, matched.noAkun);
  if (!resolved) {
    return { ok: false, message: 'Data peserta untuk kode validasi ini tidak ditemukan.' };
  }
  return {
    ok: true,
    data: {
      kodeValidasi: matched.kodeValidasi,
      nomorSuratSkl: matched.nomorSuratSkl || resolved.nomorSuratSkl,
      tanggalTerbitSkl: resolved.tanggalTerbitSkl,
      noAkun: resolved.noAkun,
      nim: resolved.nim,
      namaFinal: resolved.namaFinal,
      tempatLahirFinal: resolved.tempatLahirFinal,
      tanggalLahirFinal: resolved.tanggalLahirFinal,
      ttlFinal: resolved.ttlFinal,
      bidangStudi: resolved.bidangStudi,
      kelas: resolved.kelas,
      jenisPpg: resolved.jenisPpg || 'Dalam Jabatan',
      pisn: (matched.pisn && String(matched.pisn).trim()) ? String(matched.pisn).trim() : '-',
      noRegister: matched.noRegister || resolved.noRegister || '-',
      noSeri: matched.noSeri || resolved.noSeri || '-',
      linkPdf: matched.linkPdf || '',
      generatedAt: matched.generatedAt || '',
    },
  };
}
