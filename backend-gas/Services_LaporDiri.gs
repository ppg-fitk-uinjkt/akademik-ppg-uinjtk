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
    dom_prov_nama: rowData[23] || rowData[22],
    dom_kab: rowData[24],
    dom_kab_nama: rowData[25] || rowData[24],
    dom_kec: rowData[26],
    dom_kec_nama: rowData[27] || rowData[26],
    dom_kel: rowData[28],
    dom_kel_nama: rowData[29] || rowData[28],
    dom_kodepos: rowData[30],
    satker_nama: rowData[31],
    JenjangMengajar: rowData[32],
    sat_jalan: rowData[33],
    sat_rt: normalizeStoredRtRw_(rowData[34]),
    sat_rw: normalizeStoredRtRw_(rowData[35]),
    sat_prov: rowData[36],
    sat_prov_nama: rowData[37] || rowData[36],
    sat_kab: rowData[38],
    sat_kab_nama: rowData[39] || rowData[38],
    sat_kec: rowData[40],
    sat_kec_nama: rowData[41] || rowData[40],
    sat_kel: rowData[42],
    sat_kel_nama: rowData[43] || rowData[42],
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

  const folder = getOrCreateSubfolder_('Lapor_Diri_Berkas');
  const fileName = noAkun + ' - ' + label + '.' + ext;
  const oldFiles = folder.getFilesByName(fileName);
  while (oldFiles.hasNext()) {
    const f = oldFiles.next();
    if (f.getName() === fileName) f.setTrashed(true);
  }

  const blob = Utilities.newBlob(Utilities.base64Decode(payload.data), payload.mimeType || 'application/octet-stream', fileName);
  const created = folder.createFile(blob);
  created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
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

    const rowData = [
      new Date(),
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
      formData.dom_prov, formData.dom_prov_nama,
      formData.dom_kab, formData.dom_kab_nama,
      formData.dom_kec, formData.dom_kec_nama,
      formData.dom_kel, formData.dom_kel_nama,
      formData.dom_kodepos,
      safeSheetText_(formData.satker_nama),
      formData.JenjangMengajar,
      safeSheetText_(formData.sat_jalan),
      "'" + normalizeStoredRtRw_(formData.sat_rt),
      "'" + normalizeStoredRtRw_(formData.sat_rw),
      formData.sat_prov, formData.sat_prov_nama,
      formData.sat_kab, formData.sat_kab_nama,
      formData.sat_kec, formData.sat_kec_nama,
      formData.sat_kel, formData.sat_kel_nama,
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
    ];

    if (targetRow !== -1) {
      sheetLapor.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);
    } else {
      sheetLapor.appendRow(rowData);
    }

    // Sinkronkan pembaruan biodata peserta ke Data_Peserta agar Profil Peserta selalu terupdate
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const pIdx = findUniqueNoPesertaRow_(pSheet, noAkun);
    if (pIdx !== -1) {
      if (formData.satker_nama) pSheet.getRange(pIdx, 7).setValue(safeSheetText_(formData.satker_nama));
      if (formData.emailPribadi) pSheet.getRange(pIdx, 11).setValue(safeSheetText_(formData.emailPribadi));
      if (formData.whatsapp) pSheet.getRange(pIdx, 12).setValue("'" + cleanNoPeserta_(formData.whatsapp));
      if (formData.tempatlahir) pSheet.getRange(pIdx, 18).setValue(safeSheetText_(String(formData.tempatlahir).toUpperCase()));
      if (formData.tanggallahir) pSheet.getRange(pIdx, 19).setValue(formData.tanggallahir);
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
    'Motivasi', 'Status_Revisi', 'Jenjang_Pendidikan', 'Kategori_PT', 'Status_Lapor_Diri'
  ];
}

function handleImportLaporDiriBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const rows = Array.isArray(payload.rows) ? payload.rows : [];
  if (!rows.length) return { ok: false, message: 'Tidak ada baris Lapor Diri untuk diimpor.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = getMasterSpreadsheet_();
    const lSheet = ensureSheet_(ss, SHEETS.LAPOR_DIRI, getLaporDiriSheetHeaders_());
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    let inserted = 0;
    let updated = 0;

    rows.forEach(function(item) {
      const noAkun = cleanNoPeserta_(item.noAkun || '');
      if (!noAkun) return;
      const targetRow = findUniqueNoPesertaRow_(lSheet, noAkun);
      const prev = targetRow !== -1 ? getExistingLaporDataByAkun_(noAkun) : null;
      const pick = function(key) {
        const val = item[key];
        if (val !== undefined && val !== null && String(val).trim() !== '') return val;
        return prev && prev[key] !== undefined ? prev[key] : '';
      };

      const rawRev = item.revisiStatus !== undefined && item.revisiStatus !== '' ? Number(item.revisiStatus) : (prev ? prev.revisiStatus : 0);
      const revStatus = isNaN(rawRev) ? 0 : Math.min(MAX_REVISI, Math.max(0, rawRev));
      const rowData = [
        item.timestamp ? item.timestamp : new Date(),
        "'" + noAkun,
        safeSheetText_(pick('namaLengkap')),
        safeSheetText_(String(pick('namaIjazahS1') || '').toUpperCase()),
        safeSheetText_(String(pick('tempatlahir') || '').toUpperCase()),
        pick('tanggallahir'),
        "'" + normalizeStoredDigits_(pick('npk'), 13),
        "'" + normalizeStoredDigits_(pick('nuptk'), 16),
        "'" + normalizeStoredDigits_(pick('nisn'), 10),
        safeSheetText_(pick('disabilitas')),
        safeSheetText_(pick('statusGuru')),
        safeSheetText_(pick('nip')),
        safeSheetText_(item.statusKawin || item.nikah || (prev ? prev.statusKawin : '') || ''),
        safeSheetText_(pick('emailPribadi')),
        safeSheetText_(String(pick('namaAyah') || '').toUpperCase()),
        safeSheetText_(String(pick('namaIbu') || '').toUpperCase()),
        "'" + cleanNoPeserta_(pick('whatsapp')),
        "'" + cleanNoPeserta_(pick('kontakDarurat')),
        safeSheetText_(pick('hubDarurat')),
        safeSheetText_(pick('dom_jalan')),
        "'" + normalizeStoredRtRw_(pick('dom_rt')),
        "'" + normalizeStoredRtRw_(pick('dom_rw')),
        safeSheetText_(pick('dom_prov')), safeSheetText_(pick('dom_prov_nama')),
        safeSheetText_(pick('dom_kab')), safeSheetText_(pick('dom_kab_nama')),
        safeSheetText_(pick('dom_kec')), safeSheetText_(pick('dom_kec_nama')),
        safeSheetText_(pick('dom_kel')), safeSheetText_(pick('dom_kel_nama')),
        safeSheetText_(pick('dom_kodepos')),
        safeSheetText_(pick('satker_nama')),
        safeSheetText_(pick('JenjangMengajar')),
        safeSheetText_(pick('sat_jalan')),
        "'" + normalizeStoredRtRw_(pick('sat_rt')),
        "'" + normalizeStoredRtRw_(pick('sat_rw')),
        safeSheetText_(pick('sat_prov')), safeSheetText_(pick('sat_prov_nama')),
        safeSheetText_(pick('sat_kab')), safeSheetText_(pick('sat_kab_nama')),
        safeSheetText_(pick('sat_kec')), safeSheetText_(pick('sat_kec_nama')),
        safeSheetText_(pick('sat_kel')), safeSheetText_(pick('sat_kel_nama')),
        safeSheetText_(pick('sat_kodepos')),
        pick('tmtMengajar'),
        safeSheetText_(pick('honor')),
        safeSheetText_(pick('s1Univ')),
        safeSheetText_(pick('s1Prodi')),
        pick('s1Lulus'),
        safeSheetText_(pick('s1NoIjazah')),
        safeSheetText_(pick('riwayatS1File')),
        safeSheetText_(pick('s2Univ')),
        safeSheetText_(pick('s2Prodi')),
        pick('s2Lulus'),
        safeSheetText_(pick('s2NoIjazah')),
        safeSheetText_(pick('riwayatS2File')),
        safeSheetText_(pick('ijazahS1')),
        safeSheetText_(pick('transkripS1')),
        safeSheetText_(pick('izinSekolah')),
        safeSheetText_(pick('skGuru')),
        safeSheetText_(pick('paktaIntegritas')),
        safeSheetText_(pick('pasFoto')),
        safeSheetText_(pick('ktp')),
        safeSheetText_(pick('ketSehat')),
        safeSheetText_(pick('motivasi')),
        revStatus,
        safeSheetText_(pick('jenjangPendidikan') || 'S1'),
        safeSheetText_(pick('jenisPt') || 'Umum'),
        safeSheetText_(pick('statusLaporDiri') || (revStatus === 0 ? 'Sudah Mengisi' : 'Revisi Ke-' + revStatus)),
      ];

      if (targetRow !== -1) {
        lSheet.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);
        updated++;
      } else {
        lSheet.appendRow(rowData);
        inserted++;
      }

      if (pSheet) {
        const pIdx = findUniqueNoPesertaRow_(pSheet, noAkun);
        if (pIdx !== -1) {
          if (rowData[31]) pSheet.getRange(pIdx, 7).setValue(rowData[31]);
          if (rowData[3]) pSheet.getRange(pIdx, 9).setValue(rowData[3]);
          if (rowData[13]) pSheet.getRange(pIdx, 11).setValue(rowData[13]);
          if (rowData[16] && rowData[16] !== "'") pSheet.getRange(pIdx, 12).setValue(rowData[16]);
          if (rowData[4]) pSheet.getRange(pIdx, 18).setValue(rowData[4]);
          if (rowData[5]) pSheet.getRange(pIdx, 19).setValue(rowData[5]);
        } else {
          const nextNo = Math.max(pSheet.getLastRow(), 1);
          pSheet.appendRow([
            nextNo,
            "'" + noAkun,
            '-',
            rowData[2] || ('Peserta ' + noAkun),
            'PPG Daljab 2026',
            'Laki-laki',
            rowData[31] || '-',
            'Pendidikan Agama Islam',
            rowData[3] || '',
            rowData[15] || '',
            rowData[13] || '',
            rowData[16] && rowData[16] !== "'" ? rowData[16] : '',
            rowData[6] && rowData[6] !== "'" ? rowData[6] : '',
            "'" + noAkun,
            rowData[11] || '',
            rowData[10] || '',
            '',
            rowData[4] || '',
            rowData[5] || '',
            '',
            'Aktif',
            'Auto-registrasi dari Import Lapor Diri',
            '',
            new Date(),
            session.nama,
          ]);
        }
      }
    });

    appendAuditLog_({
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: SHEETS.LAPOR_DIRI, actionType: 'LAPOR_DIRI_IMPORT',
      summary: 'Import Batch Data Lapor Diri 66-Kolom: ' + inserted + ' baru, ' + updated + ' diperbarui',
      afterData: { inserted: inserted, updated: updated },
    });

    return { ok: true, data: { inserted: inserted, updated: updated } };
  } finally {
    lock.releaseLock();
  }
}
