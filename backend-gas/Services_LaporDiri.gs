/**
 * ============================================================================
 *  SERVICES LAPOR DIRI — Preservasi Penuh Logic 1. Code.gs + Log_Update
 * ============================================================================
 */

function cleanNoPeserta_(value) {
  return String(value === null || value === undefined ? '' : value)
    .trim()
    .replace(/^'/, '')
    .replace(/\s+/g, '');
}

function normalizeNoPeserta_(value) {
  if (value === null || value === undefined || value === '') return '';
  let cleaned = cleanNoPeserta_(value);
  if (!cleaned) return '';
  if (typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value)) {
    cleaned = String(value);
  }
  if (/^[+-]?\d+(?:\.\d+)?e[+-]?\d+$/i.test(cleaned)) {
    const numericValue = Number(cleaned);
    if (Number.isSafeInteger(numericValue)) cleaned = String(numericValue);
  }
  if (/^\d{1,3}(?:,\d{3})+(?:\.0+)?$/.test(cleaned) || /^\d{1,3}(?:\.\d{3})+(?:,0+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/[,.]/g, '');
  } else if (/^\d+\.0+$/.test(cleaned)) {
    cleaned = cleaned.replace(/\.0+$/, '');
  }
  if (/^\d+$/.test(cleaned)) {
    return cleaned.replace(/^0+(?=\d)/, '');
  }
  return cleaned.toUpperCase();
}

function findUniqueNoPesertaRow_(sheet, noPeserta) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const targetRaw = cleanNoPeserta_(noPeserta);
  const targetNormalized = normalizeNoPeserta_(noPeserta);
  if (!targetRaw || !targetNormalized) return -1;

  const storedIds = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
  const exactRows = [];
  const normalizedRows = [];

  for (let i = 0; i < storedIds.length; i++) {
    const cellId = cleanNoPeserta_(storedIds[i][0]);
    if (!cellId) continue;
    const rowNumber = i + 2;
    if (cellId === targetRaw) exactRows.push(rowNumber);
    if (normalizeNoPeserta_(cellId) === targetNormalized) normalizedRows.push(rowNumber);
  }

  const matches = exactRows.length ? exactRows : normalizedRows;
  if (matches.length > 1) {
    throw new Error('Nomor peserta cocok dengan lebih dari satu baris. Hubungi admin.');
  }
  return matches.length === 1 ? matches[0] : -1;
}

function formatDateForInput_(value, timeZone) {
  if (value === null || value === undefined || value === '') return '';
  if (value instanceof Date && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, timeZone || 'Asia/Jakarta', 'yyyy-MM-dd');
  }
  return String(value);
}

function normalizeStoredDigits_(value, length) {
  const digits = String(value === null || value === undefined ? '' : value).replace(/\D/g, '');
  if (!digits) return '0'.repeat(length);
  return digits.length <= length ? digits.padStart(length, '0') : digits;
}

function normalizeStoredRtRw_(value) {
  const digits = String(value === null || value === undefined ? '' : value).replace(/\D/g, '');
  return digits && digits.length <= 3 ? digits.padStart(3, '0') : digits;
}

function getExistingLaporDataByAkun_(noPeserta) {
  const ss = getMasterSpreadsheet_();
  const tz = ss.getSpreadsheetTimeZone();
  const sheetLapor = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  if (!sheetLapor) return null;
  const rowNumber = findUniqueNoPesertaRow_(sheetLapor, noPeserta);
  if (rowNumber === -1) return null;

  const rowData = sheetLapor.getRange(rowNumber, 1, 1, Math.max(sheetLapor.getLastColumn(), 70)).getValues()[0];
  const rawStatus = rowData[COL_LAPOR_STATUS_REVISI];
  const currentStatus = (rawStatus !== undefined && rawStatus !== '' && !isNaN(Number(rawStatus))) ? Number(rawStatus) : 0;
  const s1UnivVal = String(rowData[47] || '');
  const s1ProdiVal = String(rowData[48] || '');
  const inferredJenjang = String(rowData[67] || '').trim() || (/\b(d4|d-iv|div)\b/i.test(s1ProdiVal) ? 'D4' : 'S1');
  const inferredJenisPt = String(rowData[68] || '').trim() || (/\b(uin|iain|stain|ptki|ptkin|iai|stai|stais|institut agama|sekolah tinggi agama)\b/i.test(s1UnivVal) ? 'PTKI' : 'Umum');

  return {
    noAkun: cleanNoPeserta_(rowData[1]),
    namaLengkap: rowData[2],
    namaIjazahS1: rowData[3],
    tempatlahir: rowData[4],
    tanggallahir: formatDateForInput_(rowData[5], tz),
    npk: normalizeStoredDigits_(rowData[6], 13),
    nuptk: normalizeStoredDigits_(rowData[7], 16),
    nisn: normalizeStoredDigits_(rowData[8], 10),
    disabilitas: rowData[9],
    statusGuru: rowData[10],
    nip: rowData[11],
    statusKawin: rowData[12],
    nikah: rowData[12],
    emailPribadi: rowData[13],
    namaAyah: String(rowData[14] || '').toUpperCase(),
    namaIbu: String(rowData[15] || '').toUpperCase(),
    whatsapp: cleanNoPeserta_(rowData[16]),
    kontakDarurat: cleanNoPeserta_(rowData[17]),
    hubDarurat: rowData[18],
    dom_jalan: rowData[19],
    dom_rt: normalizeStoredRtRw_(rowData[20]),
    dom_rw: normalizeStoredRtRw_(rowData[21]),
    dom_prov: rowData[22],
    dom_prov_nama: String(rowData[23] || rowData[22] || '').toUpperCase(),
    dom_kab: rowData[24],
    dom_kab_nama: String(rowData[25] || rowData[24] || '').toUpperCase(),
    dom_kec: rowData[26],
    dom_kec_nama: String(rowData[27] || rowData[26] || '').toUpperCase(),
    dom_kel: rowData[28],
    dom_kel_nama: String(rowData[29] || rowData[28] || '').toUpperCase(),
    dom_kodepos: rowData[30],
    satker_nama: rowData[31],
    JenjangMengajar: rowData[32],
    sat_jalan: rowData[33],
    sat_rt: normalizeStoredRtRw_(rowData[34]),
    sat_rw: normalizeStoredRtRw_(rowData[35]),
    sat_prov: rowData[36],
    sat_prov_nama: String(rowData[37] || rowData[36] || '').toUpperCase(),
    sat_kab: rowData[38],
    sat_kab_nama: String(rowData[39] || rowData[38] || '').toUpperCase(),
    sat_kec: rowData[40],
    sat_kec_nama: String(rowData[41] || rowData[40] || '').toUpperCase(),
    sat_kel: rowData[42],
    sat_kel_nama: String(rowData[43] || rowData[42] || '').toUpperCase(),
    sat_kodepos: rowData[44],
    tmtMengajar: formatDateForInput_(rowData[45], tz),
    honor: rowData[46],
    s1Univ: rowData[47],
    s1Prodi: rowData[48],
    s1Lulus: formatDateForInput_(rowData[49], tz),
    s1NoIjazah: rowData[50],
    riwayatS1File: rowData[51],
    s2Univ: rowData[52],
    s2Prodi: rowData[53],
    s2Lulus: formatDateForInput_(rowData[54], tz),
    s2NoIjazah: rowData[55],
    riwayatS2File: rowData[56],
    ijazahS1: rowData[57],
    transkripS1: rowData[58],
    izinSekolah: rowData[59],
    skGuru: rowData[60],
    paktaIntegritas: rowData[61],
    pasFoto: rowData[62],
    ktp: rowData[63],
    ketSehat: rowData[64],
    motivasi: rowData[65],
    jenjangPendidikan: inferredJenjang,
    jenisPt: inferredJenisPt,
    statusLaporDiri: String(rowData[69] || ''),
    revisiStatus: currentStatus,
    sisaRevisi: Math.max(0, MAX_REVISI - currentStatus),
    canRevisi: currentStatus < MAX_REVISI,
    maxRevisi: MAX_REVISI,
  };
}

function handleGetLaporDiri_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, false);
  return { ok: true, data: getExistingLaporDataByAkun_(noAkun) };
}

function handleUploadLaporFile_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, true);
  const labelMap = {
    ktp: 'KTP',
    ijazahS1: 'Ijazah S1',
    transkripS1: 'Transkrip S1',
    paktaIntegritas: 'Pakta Integritas',
    izinSekolah: 'Surat Izin Kepsek',
    skGuru: 'SK Pengangkatan Pertama',
    pasFoto: 'Pas Foto',
    ketSehat: 'Surat Keterangan Sehat',
    riwayatS1File: 'Riwayat S1',
    riwayatS2File: 'Riwayat S2',
  };
  const key = String(payload.fieldKey || '');
  const label = labelMap[key];
  if (!label || !payload.data || !payload.fileName) {
    return { ok: false, message: 'Payload upload berkas tidak valid.' };
  }

  const ext = String(payload.fileName).split('.').pop().toLowerCase();
  const allowed = key === 'pasFoto' ? ['jpg', 'jpeg', 'png'] : ['jpg', 'jpeg', 'png', 'pdf'];
  if (allowed.indexOf(ext) === -1) {
    return { ok: false, message: 'Format berkas ' + label + ' tidak sesuai.' };
  }

  const folderInfo = getOrCreateFolderPath_(['01_Lapor_Diri', 'Berkas_Peserta', label]);
  const folder = folderInfo.folder;
  const fileName = noAkun + ' - ' + label + '.' + ext;
  const oldFiles = folder.getFilesByName(fileName);
  while (oldFiles.hasNext()) {
    const f = oldFiles.next();
    if (f.getName() === fileName) f.setTrashed(true);
  }

  const blob = Utilities.newBlob(Utilities.base64Decode(payload.data), payload.mimeType || 'application/octet-stream', fileName);
  const created = folder.createFile(blob);
  created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  logDriveFile_({
    fileId: created.getId(),
    kategori: 'Lapor Diri - ' + label,
    folderPath: folderInfo.path,
    namaFile: fileName,
    tipeFile: ext.toUpperCase(),
    noAkun: noAkun,
    urlFile: created.getUrl(),
    dibuatOleh: session.nama,
  });
  return { ok: true, data: { url: created.getUrl(), fileName: fileName } };
}

function handleSubmitLaporDiri_(session, formData) {
  const noAkun = resolveTargetNoAkun_(session, formData, true);
  formData.noPeserta = noAkun;

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheetLapor = ss.getSheetByName(SHEETS.LAPOR_DIRI) || ss.insertSheet(SHEETS.LAPOR_DIRI);
    const targetRow = findUniqueNoPesertaRow_(sheetLapor, noAkun);

    let beforeData = null;
    let currentStatus = 0;
    if (targetRow !== -1) {
      beforeData = getExistingLaporDataByAkun_(noAkun);
      currentStatus = beforeData ? beforeData.revisiStatus : 0;
      if (currentStatus >= MAX_REVISI) {
        return { ok: false, message: 'Batas maksimal revisi (3x) telah tercapai.' };
      }
    }

    const newStatus = targetRow === -1 ? 0 : currentStatus + 1;
    const fileUrl = function(key) {
      return formData[key] || (beforeData ? beforeData[key] : '') || '';
    };

    const snapLd = resolvePesertaIdentitySnapshot_(ss, noAkun, formData.namaLengkap || session.nama);
    const rowData = [
      nowWibText_(),
      "'" + cleanNoPeserta_(noAkun),
      safeSheetText_(formData.namaLengkap),
      safeSheetText_(String(formData.namaIjazahS1 || '').toUpperCase()),
      safeSheetText_(String(formData.tempatlahir || '').toUpperCase()),
      formData.tanggallahir,
      "'" + normalizeStoredDigits_(formData.npk, 13),
      "'" + normalizeStoredDigits_(formData.nuptk, 16),
      "'" + normalizeStoredDigits_(formData.nisn, 10),
      formData.disabilitas,
      formData.statusGuru,
      formData.statusGuru === 'ASN' ? safeSheetText_(formData.nip) : '-',
      formData.statusKawin || formData.nikah || '',
      formData.emailPribadi,
      safeSheetText_(String(formData.namaAyah || '').toUpperCase()),
      safeSheetText_(String(formData.namaIbu || '').toUpperCase()),
      "'" + cleanNoPeserta_(formData.whatsapp),
      "'" + cleanNoPeserta_(formData.kontakDarurat),
      formData.hubDarurat,
      safeSheetText_(formData.dom_jalan),
      "'" + normalizeStoredRtRw_(formData.dom_rt),
      "'" + normalizeStoredRtRw_(formData.dom_rw),
      formData.dom_prov, safeSheetText_(String(formData.dom_prov_nama || formData.dom_prov || '').toUpperCase()),
      formData.dom_kab, safeSheetText_(String(formData.dom_kab_nama || formData.dom_kab || '').toUpperCase()),
      formData.dom_kec, safeSheetText_(String(formData.dom_kec_nama || formData.dom_kec || '').toUpperCase()),
      formData.dom_kel, safeSheetText_(String(formData.dom_kel_nama || formData.dom_kel || '').toUpperCase()),
      formData.dom_kodepos,
      safeSheetText_(formData.satker_nama),
      formData.JenjangMengajar,
      safeSheetText_(formData.sat_jalan),
      "'" + normalizeStoredRtRw_(formData.sat_rt),
      "'" + normalizeStoredRtRw_(formData.sat_rw),
      formData.sat_prov, safeSheetText_(String(formData.sat_prov_nama || formData.sat_prov || '').toUpperCase()),
      formData.sat_kab, safeSheetText_(String(formData.sat_kab_nama || formData.sat_kab || '').toUpperCase()),
      formData.sat_kec, safeSheetText_(String(formData.sat_kec_nama || formData.sat_kec || '').toUpperCase()),
      formData.sat_kel, safeSheetText_(String(formData.sat_kel_nama || formData.sat_kel || '').toUpperCase()),
      formData.sat_kodepos,
      formData.tmtMengajar,
      formData.honor,
      safeSheetText_(formData.s1Univ),
      safeSheetText_(formData.s1Prodi),
      formData.s1Lulus,
      safeSheetText_(formData.s1NoIjazah),
      fileUrl('riwayatS1File'),
      safeSheetText_(formData.s2Univ || ''),
      safeSheetText_(formData.s2Prodi || ''),
      formData.s2Lulus || '',
      safeSheetText_(formData.s2NoIjazah || ''),
      fileUrl('riwayatS2File'),
      fileUrl('ijazahS1'),
      fileUrl('transkripS1'),
      fileUrl('izinSekolah'),
      fileUrl('skGuru'),
      fileUrl('paktaIntegritas'),
      fileUrl('pasFoto'),
      fileUrl('ktp'),
      fileUrl('ketSehat'),
      safeSheetText_(String(formData.motivasi || '').replace(/[\r\n]+/g, ' ').trim()),
      newStatus,
      safeSheetText_(formData.jenjangPendidikan || 'S1'),
      safeSheetText_(formData.jenisPt || 'Umum'),
      safeSheetText_(newStatus === 0 ? 'Isian Awal' : 'Revisi Ke-' + newStatus),
      "'" + (snapLd.nim || '-'),
      safeSheetText_(snapLd.bidangStudi || '-'),
      safeSheetText_(snapLd.kelas || '-'),
      safeSheetText_(snapLd.waliKelas || '-'),
    ];

    if (targetRow !== -1) {
      sheetLapor.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);
    } else {
      sheetLapor.appendRow(rowData);
    }

    // Sinkronkan pembaruan biodata peserta ke Data_Peserta agar Profil Peserta selalu terupdate
    const pSheet = ensurePesertaSheetColumns_(ss);
    const pIdx = findUniqueNoPesertaRow_(pSheet, noAkun);
    if (pIdx !== -1) {
      if (formData.satker_nama) pSheet.getRange(pIdx, 7).setValue(safeSheetText_(formData.satker_nama));
      if (formData.namaIjazahS1) pSheet.getRange(pIdx, 9).setValue(safeSheetText_(String(formData.namaIjazahS1).toUpperCase()));
      if (formData.emailPribadi) pSheet.getRange(pIdx, 11).setValue(safeSheetText_(formData.emailPribadi));
      if (formData.whatsapp) pSheet.getRange(pIdx, 12).setValue("'" + cleanNoPeserta_(formData.whatsapp));
      if (formData.tempatlahir) pSheet.getRange(pIdx, 18).setValue(safeSheetText_(String(formData.tempatlahir).toUpperCase()));
      if (formData.tanggallahir) pSheet.getRange(pIdx, 19).setValue(formData.tanggallahir);
      if (formData.dom_prov_nama) pSheet.getRange(pIdx, 33).setValue(safeSheetText_(String(formData.dom_prov_nama).toUpperCase()));
      if (formData.dom_kab_nama) pSheet.getRange(pIdx, 34).setValue(safeSheetText_(String(formData.dom_kab_nama).toUpperCase()));
      if (formData.sat_prov_nama) pSheet.getRange(pIdx, 42).setValue(safeSheetText_(String(formData.sat_prov_nama).toUpperCase()));
      if (formData.sat_kab_nama) pSheet.getRange(pIdx, 43).setValue(safeSheetText_(String(formData.sat_kab_nama).toUpperCase()));
      if (formData.JenjangMengajar) pSheet.getRange(pIdx, 44).setValue(safeSheetText_(formData.JenjangMengajar));
      if (formData.statusGuru) pSheet.getRange(pIdx, 47).setValue(safeSheetText_(formData.statusGuru));

      const bidangPeserta = String(pSheet.getRange(pIdx, 8).getValue() || '');
      const verifExisting = getVerifikasiMap_()[noAkun];
      const verifOfficial = verifExisting && verifExisting.linearity ? verifExisting.linearity.status : '';
      const serverEval = evaluateLinearityGas_({
        bidangStudi: bidangPeserta,
        jenjang: formData.jenjangPendidikan || 'S1',
        prodiS1: formData.s1Prodi || '',
        prodiS2: formData.s2Prodi || '',
        tmtPendidik: formData.tmtMengajar || '',
        jenisPt: formData.jenisPt || 'Umum',
        ptName: formData.s1Univ || '',
      });
      const detectedStatus = serverEval.status || String(formData.autoLinearityStatus || '').trim().toUpperCase();
      const detectedReason = serverEval.reason || String(formData.autoLinearityReason || '').trim();

      if (verifOfficial !== 'Sesuai' && detectedStatus === 'TIDAK LINIER') {
        const prevStatusP = String(pSheet.getRange(pIdx, 21).getValue() || 'Aktif');
        const autoReason = 'Tidak Linier — ' + (detectedReason || 'Program Studi S1/D4 tidak linier dengan Bidang Studi PPG terdaftar.');
        pSheet.getRange(pIdx, 21, 1, 5).setValues([[
          'Non-Aktif',
          safeSheetText_(autoReason),
          '',
          new Date(),
          'Sistem Deteksi Otomatis'
        ]]);
        appendAuditLog_({
          actorRole: 'system',
          actorId: 'AUTO_LINEARITY',
          actorName: 'Sistem Deteksi Otomatis',
          targetNoAkun: noAkun,
          targetNama: formData.namaLengkap || noAkun,
          targetSheet: SHEETS.PESERTA,
          actionType: 'STATUS_CHANGE',
          summary: 'Non-Aktif otomatis saat Lapor Diri (' + prevStatusP + ' -> Non-Aktif): Tidak Linier',
          catatan: autoReason,
        });
      }
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: formData.namaLengkap,
      targetSheet: SHEETS.LAPOR_DIRI,
      actionType: targetRow === -1 ? 'CREATE' : 'UPDATE',
      summary: targetRow === -1 ? 'Mengirim isian awal Lapor Diri' : 'Melakukan revisi Lapor Diri ke-' + newStatus,
      beforeData: beforeData,
      afterData: { revisiStatus: newStatus, emailPribadi: formData.emailPribadi, satker_nama: formData.satker_nama },
    });

    return {
      ok: true,
      data: {
        success: true,
        message: targetRow === -1 ? 'Sukses! Data berhasil dikirim (Isian Awal).' : 'Sukses! Data diperbarui (Revisi ke-' + newStatus + ').',
        status: newStatus,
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

function getLaporDiriSheetHeaders_() {
  return [
    'Time Stamp', 'Nomor Akun', 'Nama Lengkap', 'Nama Sesuai Ijazah', 'Tempat Lahir', 'Tanggal Lahir',
    'NPK', 'NUPTK', 'NISN', 'Disabilitas', 'Status', 'NIP', 'Status Perkwainan', 'Email Pribadi',
    'Nama Ayah', 'Nama Ibu', 'Nomor Telepon', 'Nomor Kontak Darurat', 'Hubungan dengan Kontak Darurat',
    'Alamat Rumah', 'RT Rumah', 'RW Rumah', 'ID Provinsi Rumah', 'TX Provinsi Rumah',
    'ID Kabupaten/Kota Rumah', 'TX Kabupaten/Kota Rumah', 'ID Kecamatan Rumah', 'TX Kecamatan Rumah',
    'ID Kelurahan Rumah', 'TX Kelurahan Rumah', 'Kode Pos Rumah',
    'Nama Sekolah', 'Jenjang Sekolah', 'Alamat Sekolah', 'RT Sekolah', 'RW Sekolah',
    'ID Provinsi Sekolah', 'TX Provinsi Sekolah', 'ID Kabupaten/Kota Sekolah', 'TX Kabupaten/Kota Sekolah',
    'ID Kecamatan Sekolah', 'TX Kecamatan Sekolah', 'ID Kelurahan Sekolah', 'TX Kelurahan Sekolah',
    'Kode Pos Sekolah', 'TMT Mengajar', 'Honor/Gaji',
    'PT S1', 'Prodi S1', 'Tahun Lulus S1', 'Nomor Ijazah S1', 'File Ijazah S1',
    'PT S2', 'Prodi S2', 'Tahun Lulus S2', 'Nomor Ijazah S2', 'File Ijazah S2',
    'File Ijazah S1', 'Transkrip S1', 'Surat Izin', 'SK Pengangkatan',
    'Pakta Integritas', 'Pas Foto 4x6', 'KTP', 'Surat Keterangan Sehat',
    'Motivasi', 'Status_Revisi', 'Jenjang_Pendidikan', 'Kategori_PT', 'Status_Lapor_Diri',
    'NIM', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
  ];
}

function handleImportLaporDiriBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const rows = Array.isArray(payload.rows) ? payload.rows : [];
  if (!rows.length) return { ok: false, message: 'Tidak ada baris Lapor Diri untuk diimpor.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const lSheet = ensureSheet_(ss, SHEETS.LAPOR_DIRI, getLaporDiriSheetHeaders_());
    const pSheet = ensurePesertaSheetColumns_(ss);

    const L_COLS = 74;
    const lLast = lSheet.getLastRow();
    const lMatrix = lLast >= 2
      ? lSheet.getRange(2, 1, lLast - 1, Math.max(lSheet.getLastColumn(), L_COLS)).getValues().map(function(r) { return padMatrixRow_(r, L_COLS); })
      : [];
    const lMap = {};
    for (let i = 0; i < lMatrix.length; i++) {
      const k = normalizeNoPeserta_(lMatrix[i][1]);
      if (k) lMap[k] = i;
    }

    const P_COLS = 48;
    const pLast = pSheet ? pSheet.getLastRow() : 0;
    const pMatrix = pSheet && pLast >= 2
      ? pSheet.getRange(2, 1, pLast - 1, Math.max(pSheet.getLastColumn(), P_COLS)).getValues().map(function(r) { return padMatrixRow_(r, P_COLS); })
      : [];
    const pMap = {};
    for (let i = 0; i < pMatrix.length; i++) {
      const k = normalizeNoPeserta_(pMatrix[i][1]);
      if (k) pMap[k] = i;
    }

    const masterLinGas = getLinearityMasterDataGas_();
    const verifMapGas = getVerifikasiMap_();

    const newLRows = [];
    const newPRows = [];
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    let pUpdatedCount = 0;
    let pNextNo = pMatrix.length + 1;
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

      const existingPos = lMap[norm];
      const prevRow = existingPos !== undefined ? lMatrix[existingPos] : null;
      const pick = function(key, colIdx) {
        const val = item[key];
        if (val !== undefined && val !== null && String(val).trim() !== '') return val;
        return prevRow ? prevRow[colIdx] : '';
      };

      const rawRev = item.revisiStatus !== undefined && item.revisiStatus !== ''
        ? Number(item.revisiStatus)
        : (prevRow ? Number(prevRow[66] || 0) : 0);
      const revStatus = isNaN(rawRev) ? 0 : Math.min(MAX_REVISI, Math.max(0, rawRev));
      const kawinVal = item.statusKawin || item.nikah || (prevRow ? prevRow[12] : '') || '';

      const rowData = [
        item.timestamp ? item.timestamp : (prevRow ? prevRow[0] : now),
        "'" + noAkun,
        safeSheetText_(pick('namaLengkap', 2)),
        safeSheetText_(String(pick('namaIjazahS1', 3) || '').toUpperCase()),
        safeSheetText_(String(pick('tempatlahir', 4) || '').toUpperCase()),
        pick('tanggallahir', 5),
        "'" + normalizeStoredDigits_(pick('npk', 6), 13),
        "'" + normalizeStoredDigits_(pick('nuptk', 7), 16),
        "'" + normalizeStoredDigits_(pick('nisn', 8), 10),
        safeSheetText_(pick('disabilitas', 9)),
        safeSheetText_(pick('statusGuru', 10)),
        safeSheetText_(pick('nip', 11)),
        safeSheetText_(kawinVal),
        safeSheetText_(pick('emailPribadi', 13)),
        safeSheetText_(String(pick('namaAyah', 14) || '').toUpperCase()),
        safeSheetText_(String(pick('namaIbu', 15) || '').toUpperCase()),
        "'" + cleanNoPeserta_(pick('whatsapp', 16)),
        "'" + cleanNoPeserta_(pick('kontakDarurat', 17)),
        safeSheetText_(pick('hubDarurat', 18)),
        safeSheetText_(pick('dom_jalan', 19)),
        "'" + normalizeStoredRtRw_(pick('dom_rt', 20)),
        "'" + normalizeStoredRtRw_(pick('dom_rw', 21)),
        safeSheetText_(pick('dom_prov', 22)), safeSheetText_(String(pick('dom_prov_nama', 23) || '').toUpperCase()),
        safeSheetText_(pick('dom_kab', 24)), safeSheetText_(String(pick('dom_kab_nama', 25) || '').toUpperCase()),
        safeSheetText_(pick('dom_kec', 26)), safeSheetText_(String(pick('dom_kec_nama', 27) || '').toUpperCase()),
        safeSheetText_(pick('dom_kel', 28)), safeSheetText_(String(pick('dom_kel_nama', 29) || '').toUpperCase()),
        safeSheetText_(pick('dom_kodepos', 30)),
        safeSheetText_(pick('satker_nama', 31)),
        safeSheetText_(pick('JenjangMengajar', 32)),
        safeSheetText_(pick('sat_jalan', 33)),
        "'" + normalizeStoredRtRw_(pick('sat_rt', 34)),
        "'" + normalizeStoredRtRw_(pick('sat_rw', 35)),
        safeSheetText_(pick('sat_prov', 36)), safeSheetText_(String(pick('sat_prov_nama', 37) || '').toUpperCase()),
        safeSheetText_(pick('sat_kab', 38)), safeSheetText_(String(pick('sat_kab_nama', 39) || '').toUpperCase()),
        safeSheetText_(pick('sat_kec', 40)), safeSheetText_(String(pick('sat_kec_nama', 41) || '').toUpperCase()),
        safeSheetText_(pick('sat_kel', 42)), safeSheetText_(String(pick('sat_kel_nama', 43) || '').toUpperCase()),
        safeSheetText_(pick('sat_kodepos', 44)),
        pick('tmtMengajar', 45),
        safeSheetText_(pick('honor', 46)),
        safeSheetText_(pick('s1Univ', 47)),
        safeSheetText_(pick('s1Prodi', 48)),
        pick('s1Lulus', 49),
        safeSheetText_(pick('s1NoIjazah', 50)),
        safeSheetText_(pick('riwayatS1File', 51)),
        safeSheetText_(pick('s2Univ', 52)),
        safeSheetText_(pick('s2Prodi', 53)),
        pick('s2Lulus', 54),
        safeSheetText_(pick('s2NoIjazah', 55)),
        safeSheetText_(pick('riwayatS2File', 56)),
        safeSheetText_(pick('ijazahS1', 57)),
        safeSheetText_(pick('transkripS1', 58)),
        safeSheetText_(pick('izinSekolah', 59)),
        safeSheetText_(pick('skGuru', 60)),
        safeSheetText_(pick('paktaIntegritas', 61)),
        safeSheetText_(pick('pasFoto', 62)),
        safeSheetText_(pick('ktp', 63)),
        safeSheetText_(pick('ketSehat', 64)),
        safeSheetText_(pick('motivasi', 65)),
        revStatus,
        safeSheetText_(pick('jenjangPendidikan', 67) || 'S1'),
        safeSheetText_(pick('jenisPt', 68) || 'Umum'),
        safeSheetText_(pick('statusLaporDiri', 69) || (revStatus === 0 ? 'Sudah Mengisi' : 'Revisi Ke-' + revStatus)),
        "'" + ((pMap[norm] !== undefined && pMatrix[pMap[norm]][2] ? cleanNoPeserta_(pMatrix[pMap[norm]][2]) : '') || (prevRow && prevRow[70] ? cleanNoPeserta_(prevRow[70]) : '-')),
        safeSheetText_((pMap[norm] !== undefined && pMatrix[pMap[norm]][7] ? String(pMatrix[pMap[norm]][7]) : '') || (prevRow && prevRow[71] ? String(prevRow[71]) : '-')),
        safeSheetText_((pMap[norm] !== undefined && pMatrix[pMap[norm]][19] ? String(pMatrix[pMap[norm]][19]) : '') || (prevRow && prevRow[72] ? String(prevRow[72]) : '-')),
        safeSheetText_((pMap[norm] !== undefined && pMatrix[pMap[norm]][25] ? String(pMatrix[pMap[norm]][25]) : '') || (prevRow && prevRow[73] ? String(prevRow[73]) : '-')),
      ];

      if (existingPos !== undefined) {
        if (existingPos < lMatrix.length) {
          lMatrix[existingPos] = rowData;
          updated++;
        } else {
          newLRows[existingPos - lMatrix.length] = rowData;
        }
      } else {
        lMap[norm] = lMatrix.length + newLRows.length;
        newLRows.push(rowData);
        inserted++;
      }

      if (pSheet) {
        const pPos = pMap[norm];
        const verRec = verifMapGas[noAkun];
        const officialVerif = verRec && verRec.linearity ? verRec.linearity.status : '';
        if (pPos !== undefined) {
          const pRow = pPos < pMatrix.length ? pMatrix[pPos] : newPRows[pPos - pMatrix.length];
          if (rowData[31]) pRow[6] = rowData[31];
          if (rowData[3]) pRow[8] = rowData[3];
          if (rowData[13]) pRow[10] = rowData[13];
          if (rowData[16] && rowData[16] !== "'") pRow[11] = rowData[16];
          if (rowData[4]) pRow[17] = rowData[4];
          if (rowData[5]) pRow[18] = rowData[5];
          if (rowData[23]) pRow[32] = rowData[23];
          if (rowData[25]) pRow[33] = rowData[25];
          if (rowData[37]) pRow[41] = rowData[37];
          if (rowData[39]) pRow[42] = rowData[39];
          if (rowData[32]) pRow[43] = rowData[32];
          if (rowData[10]) pRow[46] = rowData[10];

          const impEval = evaluateLinearityGas_({
            bidangStudi: String(pRow[7] || 'Pendidikan Agama Islam'),
            jenjang: String(rowData[67] || 'S1'),
            prodiS1: String(rowData[48] || ''),
            prodiS2: String(rowData[53] || ''),
            tmtPendidik: String(rowData[45] || ''),
            jenisPt: String(rowData[68] || 'Umum'),
            ptName: String(rowData[47] || ''),
          }, masterLinGas);
          if (officialVerif !== 'Sesuai' && impEval.status === 'TIDAK LINIER') {
            pRow[20] = 'Non-Aktif';
            pRow[21] = safeSheetText_('Tidak Linier — ' + impEval.reason);
            pRow[23] = now;
            pRow[24] = 'Sistem Deteksi Otomatis';
          }
          pUpdatedCount++;
        } else {
          const impEvalNew = evaluateLinearityGas_({
            bidangStudi: 'Pendidikan Agama Islam',
            jenjang: String(rowData[67] || 'S1'),
            prodiS1: String(rowData[48] || ''),
            prodiS2: String(rowData[53] || ''),
            tmtPendidik: String(rowData[45] || ''),
            jenisPt: String(rowData[68] || 'Umum'),
            ptName: String(rowData[47] || ''),
          }, masterLinGas);
          const isImpNonLinier = officialVerif !== 'Sesuai' && impEvalNew.status === 'TIDAK LINIER';
          const pRowNew = padMatrixRow_([], P_COLS);
          pRowNew[0] = pNextNo++;
          pRowNew[1] = "'" + noAkun;
          pRowNew[2] = '-';
          pRowNew[3] = rowData[2] || ('Peserta ' + noAkun);
          pRowNew[4] = '';
          pRowNew[5] = 'Laki-laki';
          pRowNew[6] = rowData[31] || '-';
          pRowNew[7] = 'Pendidikan Agama Islam';
          pRowNew[8] = rowData[3] || '';
          pRowNew[9] = rowData[15] || '';
          pRowNew[10] = rowData[13] || '';
          pRowNew[11] = rowData[16] && rowData[16] !== "'" ? rowData[16] : '';
          pRowNew[12] = rowData[6] && rowData[6] !== "'" ? rowData[6] : '';
          pRowNew[13] = "'" + noAkun;
          pRowNew[14] = rowData[11] || '';
          pRowNew[15] = rowData[10] || '';
          pRowNew[17] = rowData[4] || '';
          pRowNew[18] = rowData[5] || '';
          pRowNew[20] = isImpNonLinier ? 'Non-Aktif' : 'Aktif';
          pRowNew[21] = isImpNonLinier ? safeSheetText_('Tidak Linier — ' + impEvalNew.reason) : 'Auto-registrasi dari Import Lapor Diri';
          pRowNew[22] = '';
          pRowNew[23] = now;
          pRowNew[24] = isImpNonLinier ? 'Sistem Deteksi Otomatis' : session.nama;
          pRowNew[32] = rowData[23] || '';
          pRowNew[33] = rowData[25] || '';
          pRowNew[41] = rowData[37] || '';
          pRowNew[42] = rowData[39] || '';
          pRowNew[43] = rowData[32] || '';
          pRowNew[46] = rowData[10] || '';
          pMap[norm] = pMatrix.length + newPRows.length;
          newPRows.push(pRowNew);
        }
      }
    }

    if (updated > 0 && lMatrix.length > 0) {
      lSheet.getRange(2, 1, lMatrix.length, L_COLS).setValues(lMatrix);
    }
    if (newLRows.length > 0) {
      lSheet.getRange(2 + lMatrix.length, 1, newLRows.length, L_COLS).setValues(newLRows);
    }
    if (pSheet) {
      if (pUpdatedCount > 0 && pMatrix.length > 0) {
        pSheet.getRange(2, 1, pMatrix.length, P_COLS).setValues(pMatrix);
      }
      if (newPRows.length > 0) {
        pSheet.getRange(2 + pMatrix.length, 1, newPRows.length, P_COLS).setValues(newPRows);
      }
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role, actorId: session.userId, actorName: session.nama,
        targetSheet: SHEETS.LAPOR_DIRI, actionType: 'LAPOR_DIRI_IMPORT',
        summary: 'Import Batch Data Lapor Diri 66-Kolom: ' + inserted + ' baru, ' + updated + ' diperbarui' + (payload.totalRows ? ' (Total ' + payload.totalRows + ' baris)' : ''),
        afterData: { inserted: inserted, updated: updated },
      });
    } else {
      bumpDataVersion_();
    }

    return { ok: true, data: { inserted: inserted, updated: updated, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}
