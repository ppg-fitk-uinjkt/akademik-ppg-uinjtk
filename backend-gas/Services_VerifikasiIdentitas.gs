/**
 * ============================================================================
 *  SERVICES VERIFIKASI IDENTITAS SERDIK
 *  - Sheet khusus: Data_Verifikasi_Identitas
 *  - Sumber data awal: Hasil Lapor Diri (fallback Master Data_Peserta)
 *  - 4 komponen wajib verifikasi: NIK, Nama Lengkap, Tempat Lahir, Tanggal Lahir
 *    (Sesuai / Tidak Sesuai + perbaikan + wajib Upload Scan Ijazah S1 jika ada perbaikan)
 *  - Alamat domisili saat ini (Provinsi, Kab/Kota, Kecamatan, Kelurahan)
 *  - Data terkunci setelah submit & data final menjadi acuan utama di seluruh laman web
 * ============================================================================
 */

function getVerifikasiIdentitasHeaders_() {
  return [
    'No_Akun', 'NIM', 'Bidang_Studi', 'Kelas',
    'NIK_Awal', 'NIK_Status', 'NIK_Perbaikan', 'NIK_Final',
    'Nama_Awal', 'Nama_Status', 'Nama_Perbaikan', 'Nama_Final',
    'Tempat_Lahir_Awal', 'Tempat_Lahir_Status', 'Tempat_Lahir_Perbaikan', 'Tempat_Lahir_Final',
    'Tanggal_Lahir_Awal', 'Tanggal_Lahir_Status', 'Tanggal_Lahir_Perbaikan', 'Tanggal_Lahir_Final',
    'Provinsi_Domisili', 'Kabupaten_Domisili', 'Kecamatan_Domisili', 'Kelurahan_Domisili',
    'Ada_Perbaikan', 'Rangkuman_Validasi', 'Link_Ijazah_Perbaikan', 'Folder_Path',
    'Verified_At', 'Verified_By', 'Updated_At', 'Updated_By'
  ];
}

function ensureVerifikasiIdentitasSheet_(ss) {
  return ensureSheet_(ss, SHEETS.VERIFIKASI_IDENTITAS, getVerifikasiIdentitasHeaders_());
}

function formatDateIndoLong_(dateVal) {
  if (!dateVal) return '-';
  const s = String(dateVal).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const parts = s.split('-');
    const mIdx = Number(parts[1]) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      return Number(parts[2]) + ' ' + BULAN_ID_FAST_[mIdx] + ' ' + parts[0];
    }
  }
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (!isNaN(d.getTime())) {
    return d.getDate() + ' ' + BULAN_ID_FAST_[d.getMonth()] + ' ' + d.getFullYear();
  }
  return s || '-';
}

function normalizeDateYmdSafe_(val, tz) {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz || 'Asia/Jakarta', 'yyyy-MM-dd');
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return Utilities.formatDate(d, tz || 'Asia/Jakarta', 'yyyy-MM-dd');
  }
  return s;
}

function mapVerifIdentitasRow_(r, rowIdx, tz) {
  const nikAwal = cleanNoPeserta_(r[4]);
  const nikStatus = String(r[5] || '').trim();
  const nikPerbaikan = cleanNoPeserta_(r[6]);
  const nikFinal = cleanNoPeserta_(r[7]) || (nikStatus === 'Tidak Sesuai' && nikPerbaikan ? nikPerbaikan : nikAwal);

  const namaAwal = String(r[8] || '').trim().toUpperCase();
  const namaStatus = String(r[9] || '').trim();
  const namaPerbaikan = String(r[10] || '').trim().toUpperCase();
  const namaFinal = String(r[11] || '').trim().toUpperCase() || (namaStatus === 'Tidak Sesuai' && namaPerbaikan ? namaPerbaikan : namaAwal);

  const tmptAwal = String(r[12] || '').trim().toUpperCase();
  const tmptStatus = String(r[13] || '').trim();
  const tmptPerbaikan = String(r[14] || '').trim().toUpperCase();
  const tmptFinal = String(r[15] || '').trim().toUpperCase() || (tmptStatus === 'Tidak Sesuai' && tmptPerbaikan ? tmptPerbaikan : tmptAwal);

  const tglAwal = normalizeDateYmdSafe_(r[16], tz);
  const tglStatus = String(r[17] || '').trim();
  const tglPerbaikan = normalizeDateYmdSafe_(r[18], tz);
  const tglFinal = normalizeDateYmdSafe_(r[19], tz) || (tglStatus === 'Tidak Sesuai' && tglPerbaikan ? tglPerbaikan : tglAwal);

  const hasRangkumanCol = r.length >= 32;
  const adaPerbaikan =
    String(r[24] || '').trim().toLowerCase() === 'ya' ||
    nikStatus === 'Tidak Sesuai' ||
    namaStatus === 'Tidak Sesuai' ||
    tmptStatus === 'Tidak Sesuai' ||
    tglStatus === 'Tidak Sesuai';
  const rangkumanValidasi = hasRangkumanCol
    ? (String(r[25] || '').trim() || (adaPerbaikan ? 'Tidak Sesuai' : 'Sesuai'))
    : (adaPerbaikan ? 'Tidak Sesuai' : 'Sesuai');
  const offset = hasRangkumanCol ? 1 : 0;

  return {
    rowIdx: rowIdx,
    noAkun: cleanNoPeserta_(r[0]),
    nim: cleanNoPeserta_(r[1]),
    bidangStudi: String(r[2] || ''),
    kelas: String(r[3] || ''),
    nikAwal: nikAwal,
    nikStatus: nikStatus,
    nikPerbaikan: nikPerbaikan,
    nikFinal: nikFinal,
    namaAwal: namaAwal,
    namaStatus: namaStatus,
    namaPerbaikan: namaPerbaikan,
    namaFinal: namaFinal,
    tempatLahirAwal: tmptAwal,
    tempatLahirStatus: tmptStatus,
    tempatLahirPerbaikan: tmptPerbaikan,
    tempatLahirFinal: tmptFinal,
    tanggalLahirAwal: tglAwal,
    tanggalLahirStatus: tglStatus,
    tanggalLahirPerbaikan: tglPerbaikan,
    tanggalLahirFinal: tglFinal,
    provinsi: String(r[20] || '').toUpperCase(),
    kabupaten: String(r[21] || '').toUpperCase(),
    kecamatan: String(r[22] || '').toUpperCase(),
    kelurahan: String(r[23] || '').toUpperCase(),
    adaPerbaikan: adaPerbaikan,
    rangkumanValidasi: rangkumanValidasi,
    linkIjazahPerbaikan: String(r[25 + offset] || ''),
    folderPath: String(r[26 + offset] || ''),
    verifiedAt: r[27 + offset] instanceof Date ? r[27 + offset].toISOString() : String(r[27 + offset] || ''),
    verifiedBy: String(r[28 + offset] || ''),
    updatedAt: r[29 + offset] instanceof Date ? r[29 + offset].toISOString() : String(r[29 + offset] || ''),
    updatedBy: String(r[30 + offset] || ''),
    sudahVerifikasi: Boolean(nikStatus && namaStatus && tmptStatus && tglStatus),
  };
}

function getVerifikasiIdentitasMap_(ss) {
  const sheet = ss.getSheetByName(SHEETS.VERIFIKASI_IDENTITAS);
  const map = {};
  if (!sheet || sheet.getLastRow() < 2) return map;
  const tz = ss.getSpreadsheetTimeZone();
  const cols = Math.max(sheet.getLastColumn(), 32);
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, cols).getValues();
  for (let i = 0; i < rows.length; i++) {
    const norm = normalizeNoPeserta_(rows[i][0]);
    if (!norm) continue;
    map[norm] = mapVerifIdentitasRow_(rows[i], i + 2, tz);
  }
  return map;
}

function getVerifikasiIdentitasByAkun_(ss, noAkun) {
  const norm = normalizeNoPeserta_(noAkun);
  if (!norm) return null;
  const sheet = ss.getSheetByName(SHEETS.VERIFIKASI_IDENTITAS);
  if (!sheet || sheet.getLastRow() < 2) return null;
  const tz = ss.getSpreadsheetTimeZone();
  const cols = Math.max(sheet.getLastColumn(), 32);
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, cols).getValues();
  for (let i = 0; i < rows.length; i++) {
    if (normalizeNoPeserta_(rows[i][0]) === norm) {
      return mapVerifIdentitasRow_(rows[i], i + 2, tz);
    }
  }
  return null;
}

/**
 * Menerapkan data hasil Verifikasi Identitas Serdik sebagai data utama
 * di seluruh laman web (profil peserta, monitoring, serdik, distribusi, SKL).
 */
function applyIdentityOverrideToProfile_(profile, verif) {
  if (!profile || !verif || !verif.sudahVerifikasi) return profile;
  const out = Object.assign({}, profile);
  if (verif.namaFinal) {
    out.nama = verif.namaFinal;
    out.namaIjazah = verif.namaFinal;
  }
  if (verif.nikFinal) {
    out.nikFinal = verif.nikFinal;
  }
  if (verif.tempatLahirFinal) {
    out.tempatLahir = verif.tempatLahirFinal;
  }
  if (verif.tanggalLahirFinal) {
    out.tanggalLahir = verif.tanggalLahirFinal;
  }
  if (verif.tempatLahirFinal || verif.tanggalLahirFinal) {
    const tmpt = verif.tempatLahirFinal || out.tempatLahir || '';
    const tglText = verif.tanggalLahirFinal ? formatDateIndoLong_(verif.tanggalLahirFinal) : '';
    out.ttl = tmpt + (tmpt && tglText ? ', ' : '') + (tglText || '-');
  }
  if (verif.provinsi) out.provinsi = verif.provinsi;
  if (verif.kabupaten) out.kabupaten = verif.kabupaten;
  if (verif.kecamatan) out.kecamatan = verif.kecamatan;
  if (verif.kelurahan) out.kelurahan = verif.kelurahan;
  out.identitasVerified = true;
  out.identitasAdaPerbaikan = Boolean(verif.adaPerbaikan);
  return out;
}

function getSourceIdentityForPeserta_(ss, noAkun) {
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const pRowIdx = findUniqueNoPesertaRow_(pSheet, noAkun);
  if (pRowIdx === -1) return null;
  const tz = ss.getSpreadsheetTimeZone();
  const pRow = pSheet.getRange(pRowIdx, 1, 1, Math.max(pSheet.getLastColumn(), 48)).getValues()[0];
  const pProfile = mapPesertaRowToProfile_(pRow, tz);
  const lapor = getExistingLaporDataByAkun_(noAkun);
  const serdikRec = getSerdikMap_(ss)[normalizeNoPeserta_(noAkun)] || {};
  const rawNik = cleanNoPeserta_(pRow[13]);
  const rawTglMaster = normalizeDateYmdSafe_(pRow[18], tz);

  return {
    noAkun: pProfile.noAkun,
    nim: serdikRec.nim || (pProfile.nim && pProfile.nim !== '-' ? pProfile.nim : ''),
    bidangStudi: pProfile.mapel || '',
    kelas: pProfile.kelas || 'Belum Diplot',
    statusAktif: pProfile.statusAktif || 'Aktif',
    nik: rawNik,
    nama: String((lapor && (lapor.namaIjazahS1 || lapor.namaLengkap)) || pProfile.namaIjazah || pProfile.nama || '').trim().toUpperCase(),
    tempatLahir: String((lapor && lapor.tempatlahir) || pProfile.tempatLahir || '').trim().toUpperCase(),
    tanggalLahir: (lapor && lapor.tanggallahir) ? normalizeDateYmdSafe_(lapor.tanggallahir, tz) : rawTglMaster,
    provinsi: String((lapor && lapor.dom_prov_nama) || pProfile.provinsi || '').trim().toUpperCase(),
    kabupaten: String((lapor && lapor.dom_kab_nama) || pProfile.kabupaten || '').trim().toUpperCase(),
    kecamatan: String((lapor && lapor.dom_kec_nama) || pProfile.kecamatan || '').trim().toUpperCase(),
    kelurahan: String((lapor && lapor.dom_kel_nama) || pProfile.kelurahan || '').trim().toUpperCase(),
    sumberAwal: lapor ? 'Hasil Lapor Diri' : 'Master Peserta',
    hasLaporDiri: Boolean(lapor),
    ijazahS1LaporDiri: (lapor && lapor.ijazahS1) || '',
  };
}

function handleGetVerifIdentitasMhs_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, false);
  const ss = getMasterSpreadsheet_();
  const source = getSourceIdentityForPeserta_(ss, noAkun);
  if (!source) return { ok: false, message: 'Data peserta tidak ditemukan.' };
  const record = getVerifikasiIdentitasByAkun_(ss, noAkun);
  return {
    ok: true,
    data: {
      source: source,
      record: record,
      sudahVerifikasi: Boolean(record && record.sudahVerifikasi),
    },
  };
}

function handleSubmitVerifIdentitas_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, true);
  if (!payload || payload.konfirmasi !== true) {
    return { ok: false, message: 'Anda wajib mencentang konfirmasi kebenaran data sesuai Ijazah S1.' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureVerifikasiIdentitasSheet_(ss);
    const existing = getVerifikasiIdentitasByAkun_(ss, noAkun);
    if (existing && existing.sudahVerifikasi) {
      return { ok: false, message: 'Identitas Anda sudah diverifikasi dan terkunci permanen.' };
    }

    const source = getSourceIdentityForPeserta_(ss, noAkun);
    if (!source) return { ok: false, message: 'Data peserta tidak ditemukan.' };

    const validSt = function(v) {
      return v === 'Tidak Sesuai' ? 'Tidak Sesuai' : 'Sesuai';
    };
    const nikStatus = validSt(payload.nikStatus);
    const namaStatus = validSt(payload.namaStatus);
    const tmptStatus = validSt(payload.tempatLahirStatus);
    const tglStatus = validSt(payload.tanggalLahirStatus);

    const nikPerbaikan = nikStatus === 'Tidak Sesuai' ? cleanNoPeserta_(payload.nikPerbaikan || '') : '';
    const namaPerbaikan = namaStatus === 'Tidak Sesuai' ? String(payload.namaPerbaikan || '').trim().toUpperCase() : '';
    const tmptPerbaikan = tmptStatus === 'Tidak Sesuai' ? String(payload.tempatLahirPerbaikan || '').trim().toUpperCase() : '';
    const tglPerbaikan = tglStatus === 'Tidak Sesuai' ? normalizeDateYmdSafe_(payload.tanggalLahirPerbaikan || '', ss.getSpreadsheetTimeZone()) : '';

    if (nikStatus === 'Tidak Sesuai' && !/^\d{16}$/.test(nikPerbaikan)) {
      return { ok: false, message: 'Perbaikan NIK wajib berupa 16 digit angka.' };
    }
    if (namaStatus === 'Tidak Sesuai' && !namaPerbaikan) {
      return { ok: false, message: 'Perbaikan Nama Lengkap wajib diisi.' };
    }
    if (tmptStatus === 'Tidak Sesuai' && !tmptPerbaikan) {
      return { ok: false, message: 'Perbaikan Tempat Lahir wajib diisi.' };
    }
    if (tglStatus === 'Tidak Sesuai' && !tglPerbaikan) {
      return { ok: false, message: 'Perbaikan Tanggal Lahir wajib diisi.' };
    }

    const prov = String(payload.provinsi || '').trim().toUpperCase();
    const kab = String(payload.kabupaten || '').trim().toUpperCase();
    const kec = String(payload.kecamatan || '').trim().toUpperCase();
    const kel = String(payload.kelurahan || '').trim().toUpperCase();
    if (!prov || !kab || !kec || !kel) {
      return { ok: false, message: 'Alamat domisili saat ini (Provinsi, Kab/Kota, Kecamatan, Kelurahan/Desa) wajib lengkap.' };
    }

    const adaPerbaikan =
      nikStatus === 'Tidak Sesuai' ||
      namaStatus === 'Tidak Sesuai' ||
      tmptStatus === 'Tidak Sesuai' ||
      tglStatus === 'Tidak Sesuai';

    let fileUrl = '';
    let folderPath = '';
    const fileData = payload.fileIjazah;
    if (adaPerbaikan) {
      const hasUpload = Boolean(fileData && fileData.data);
      const hasExistingLink = Boolean(payload.linkIjazahPerbaikan && /^https?:\/\//i.test(payload.linkIjazahPerbaikan));
      if (!hasUpload && !hasExistingLink) {
        return { ok: false, message: 'Wajib mengunggah scan Ijazah S1 (PDF/JPG/PNG) jika terdapat perbaikan data.' };
      }
      if (hasUpload) {
        const kelasSafe = sanitizeDriveSegment_(source.kelas || 'Umum');
        const folderInfo = getOrCreateFolderPath_(['02_Verifikasi_Identitas_Serdik', 'Scan_Ijazah_Perbaikan', kelasSafe]);
        folderPath = folderInfo.path;
        const ext = String(fileData.fileName || 'pdf').split('.').pop().toLowerCase();
        const allowed = ['pdf', 'jpg', 'jpeg', 'png'];
        if (allowed.indexOf(ext) === -1) {
          return { ok: false, message: 'Format scan Ijazah S1 harus PDF, JPG, JPEG, atau PNG.' };
        }
        const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd_HHmmss');
        const fileName = source.noAkun + '_IJAZAH_PERBAIKAN_' + sanitizeDriveSegment_(namaPerbaikan || source.nama) + '_' + stamp + '.' + ext;
        const blob = Utilities.newBlob(
          Utilities.base64Decode(String(fileData.data).replace(/\s/g, '')),
          fileData.mimeType || (ext === 'pdf' ? 'application/pdf' : 'image/jpeg'),
          fileName
        );
        const created = folderInfo.folder.createFile(blob);
        created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        fileUrl = created.getUrl();
        logDriveFile_({
          fileId: created.getId(),
          kategori: 'Verifikasi Identitas - Scan Ijazah',
          folderPath: folderPath,
          namaFile: fileName,
          tipeFile: ext.toUpperCase(),
          noAkun: source.noAkun,
          namaPeserta: namaPerbaikan || source.nama,
          kelas: source.kelas,
          urlFile: fileUrl,
          dibuatOleh: session.nama,
        });
      } else {
        fileUrl = String(payload.linkIjazahPerbaikan).trim();
      }
    }

    const nikFinal = nikStatus === 'Tidak Sesuai' ? nikPerbaikan : source.nik;
    const namaFinal = namaStatus === 'Tidak Sesuai' ? namaPerbaikan : source.nama;
    const tmptFinal = tmptStatus === 'Tidak Sesuai' ? tmptPerbaikan : source.tempatLahir;
    const tglFinal = tglStatus === 'Tidak Sesuai' ? tglPerbaikan : source.tanggalLahir;
    const now = new Date();

    const rowValues = [
      "'" + source.noAkun,
      source.nim ? "'" + source.nim : '',
      safeSheetText_(source.bidangStudi),
      safeSheetText_(source.kelas),
      source.nik ? "'" + source.nik : '',
      nikStatus,
      nikPerbaikan ? "'" + nikPerbaikan : '',
      nikFinal ? "'" + nikFinal : '',
      safeSheetText_(source.nama),
      namaStatus,
      safeSheetText_(namaPerbaikan),
      safeSheetText_(namaFinal),
      safeSheetText_(source.tempatLahir),
      tmptStatus,
      safeSheetText_(tmptPerbaikan),
      safeSheetText_(tmptFinal),
      source.tanggalLahir ? "'" + source.tanggalLahir : '',
      tglStatus,
      tglPerbaikan ? "'" + tglPerbaikan : '',
      tglFinal ? "'" + tglFinal : '',
      safeSheetText_(prov),
      safeSheetText_(kab),
      safeSheetText_(kec),
      safeSheetText_(kel),
      adaPerbaikan ? 'Ya' : 'Tidak',
      adaPerbaikan ? 'Tidak Sesuai' : 'Sesuai',
      safeSheetText_(fileUrl),
      safeSheetText_(folderPath),
      now,
      safeSheetText_(session.nama),
      now,
      safeSheetText_(session.nama),
    ];

    if (existing && existing.rowIdx) {
      sheet.getRange(existing.rowIdx, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    // Sinkronkan identitas final ke Data_Peserta agar langsung menjadi data utama
    // (Kolom NIK [14] sengaja tetap dipertahankan atau tidak merusak login jika diubah)
    const pSheet = ensurePesertaSheetColumns_(ss);
    const pRowIdx = findUniqueNoPesertaRow_(pSheet, source.noAkun);
    if (pRowIdx !== -1) {
      if (namaFinal) {
        pSheet.getRange(pRowIdx, 4).setValue(safeSheetText_(namaFinal));
        pSheet.getRange(pRowIdx, 9).setValue(safeSheetText_(namaFinal));
      }
      if (tmptFinal) pSheet.getRange(pRowIdx, 18).setValue(safeSheetText_(tmptFinal));
      if (tglFinal) pSheet.getRange(pRowIdx, 19).setValue("'" + tglFinal);
      pSheet.getRange(pRowIdx, 33, 1, 4).setValues([[
        safeSheetText_(prov),
        safeSheetText_(kab),
        safeSheetText_(kec),
        safeSheetText_(kel),
      ]]);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: source.noAkun,
      targetNama: namaFinal,
      targetSheet: SHEETS.VERIFIKASI_IDENTITAS,
      actionType: 'VERIFIKASI_IDENTITAS',
      summary: 'Verifikasi Identitas Serdik terkunci (' + (adaPerbaikan ? 'Ada Perbaikan Data' : 'Semua Sesuai') + ')',
      beforeData: {
        nik: source.nik, nama: source.nama, tempatLahir: source.tempatLahir, tanggalLahir: source.tanggalLahir,
      },
      afterData: {
        nikFinal: nikFinal, namaFinal: namaFinal, tempatLahirFinal: tmptFinal, tanggalLahirFinal: tglFinal,
        provinsi: prov, kabupaten: kab, kecamatan: kec, kelurahan: kel, adaPerbaikan: adaPerbaikan,
      },
      buktiUrl: fileUrl,
    });
    bumpDataVersion_();

    const saved = getVerifikasiIdentitasByAkun_(ss, source.noAkun);
    return {
      ok: true,
      message: 'Verifikasi Identitas Serdik berhasil disimpan dan dikunci.',
      data: {
        source: getSourceIdentityForPeserta_(ss, source.noAkun),
        record: saved,
        sudahVerifikasi: true,
      },
    };
  } finally {
    lock.releaseLock();
  }
}

function handleListVerifIdentitasAdmin_(session, payload) {
  if (session.role !== 'admin' && !hasPermission_(session, 'lihat_monitoring')) {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const ss = getMasterSpreadsheet_();
  const tz = ss.getSpreadsheetTimeZone();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const verifMap = getVerifikasiIdentitasMap_(ss);
  const serdikMap = getSerdikMap_(ss);

  const laporMap = {};
  const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  if (lSheet && lSheet.getLastRow() >= 2) {
    const lRows = lSheet.getRange(2, 1, lSheet.getLastRow() - 1, Math.min(Math.max(lSheet.getLastColumn(), 30), 30)).getValues();
    for (let i = 0; i < lRows.length; i++) {
      const lr = lRows[i];
      const k = normalizeNoPeserta_(lr[1]);
      if (!k) continue;
      laporMap[k] = {
        namaIjazah: String(lr[3] || lr[2] || '').trim().toUpperCase(),
        tempatLahir: String(lr[4] || '').trim().toUpperCase(),
        tanggalLahir: normalizeDateYmdSafe_(lr[5], tz),
        provinsi: String(lr[23] || lr[22] || '').trim().toUpperCase(),
        kabupaten: String(lr[25] || lr[24] || '').trim().toUpperCase(),
        kecamatan: String(lr[27] || lr[26] || '').trim().toUpperCase(),
        kelurahan: String(lr[29] || lr[28] || '').trim().toUpperCase(),
      };
    }
  }

  const rows = [];
  if (pSheet && pSheet.getLastRow() >= 2) {
    const pRows = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 40)).getValues();
    for (let i = 0; i < pRows.length; i++) {
      const pr = pRows[i];
      const noAkun = cleanNoPeserta_(pr[1]);
      const norm = normalizeNoPeserta_(noAkun);
      if (!norm) continue;
      const statusAktif = String(pr[20] || 'Aktif').trim().toLowerCase() === 'non-aktif' ? 'Non-Aktif' : 'Aktif';
      const kelas = String(pr[19] || 'Belum Diplot');
      if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && kelas !== session.kelasBinaan) continue;

      const v = verifMap[norm] || null;
      const ld = laporMap[norm] || null;
      const sd = serdikMap[norm] || {};
      const nim = (v && v.nim) || sd.nim || (pr[2] ? cleanNoPeserta_(pr[2]) : '');
      const rawNik = cleanNoPeserta_(pr[13]);

      rows.push({
        noAkun: noAkun,
        nim: nim,
        bidangStudi: String(pr[7] || ''),
        kelas: kelas,
        statusAktif: statusAktif,
        hasLaporDiri: Boolean(ld),
        sudahVerifikasi: Boolean(v && v.sudahVerifikasi),
        adaPerbaikan: Boolean(v && v.adaPerbaikan),
        rangkumanValidasi: v ? (v.rangkumanValidasi || (v.adaPerbaikan ? 'Tidak Sesuai' : 'Sesuai')) : '',
        nikAwal: v ? v.nikAwal : rawNik,
        nikStatus: v ? v.nikStatus : '',
        nikPerbaikan: v ? v.nikPerbaikan : '',
        nikFinal: v ? v.nikFinal : rawNik,
        namaAwal: v ? v.namaAwal : ((ld && ld.namaIjazah) || String(pr[3] || '').toUpperCase()),
        namaStatus: v ? v.namaStatus : '',
        namaPerbaikan: v ? v.namaPerbaikan : '',
        namaFinal: v ? v.namaFinal : ((ld && ld.namaIjazah) || String(pr[3] || '').toUpperCase()),
        tempatLahirAwal: v ? v.tempatLahirAwal : ((ld && ld.tempatLahir) || String(pr[17] || '').toUpperCase()),
        tempatLahirStatus: v ? v.tempatLahirStatus : '',
        tempatLahirPerbaikan: v ? v.tempatLahirPerbaikan : '',
        tempatLahirFinal: v ? v.tempatLahirFinal : ((ld && ld.tempatLahir) || String(pr[17] || '').toUpperCase()),
        tanggalLahirAwal: v ? v.tanggalLahirAwal : ((ld && ld.tanggalLahir) || normalizeDateYmdSafe_(pr[18], tz)),
        tanggalLahirStatus: v ? v.tanggalLahirStatus : '',
        tanggalLahirPerbaikan: v ? v.tanggalLahirPerbaikan : '',
        tanggalLahirFinal: v ? v.tanggalLahirFinal : ((ld && ld.tanggalLahir) || normalizeDateYmdSafe_(pr[18], tz)),
        provinsi: v ? v.provinsi : ((ld && ld.provinsi) || String(pr[32] || '').toUpperCase()),
        kabupaten: v ? v.kabupaten : ((ld && ld.kabupaten) || String(pr[33] || '').toUpperCase()),
        kecamatan: v ? v.kecamatan : ((ld && ld.kecamatan) || String(pr[34] || '').toUpperCase()),
        kelurahan: v ? v.kelurahan : ((ld && ld.kelurahan) || String(pr[35] || '').toUpperCase()),
        linkIjazahPerbaikan: v ? v.linkIjazahPerbaikan : '',
        verifiedAt: v ? v.verifiedAt : '',
        verifiedBy: v ? v.verifiedBy : '',
      });
    }
  }

  return { ok: true, data: { rows: rows } };
}

function handleResetVerifIdentitas_(session, payload) {
  if (session.role !== 'admin') {
    return { ok: false, message: 'Hanya Admin yang dapat membuka kunci Verifikasi Identitas Serdik.' };
  }
  const noAkun = cleanNoPeserta_(payload && payload.noAkun || '');
  if (!noAkun) return { ok: false, message: 'Nomor Akun wajib diisi.' };
  const catatan = String((payload && payload.catatan) || 'Dibuka kembali oleh Admin untuk perbaikan ulang').trim();

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureVerifikasiIdentitasSheet_(ss);
    const existing = getVerifikasiIdentitasByAkun_(ss, noAkun);
    if (!existing) return { ok: false, message: 'Peserta belum memiliki data Verifikasi Identitas.' };
    sheet.deleteRow(existing.rowIdx);

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: existing.namaFinal || existing.namaAwal,
      targetSheet: SHEETS.VERIFIKASI_IDENTITAS,
      actionType: 'RESET_VERIFIKASI_IDENTITAS',
      summary: 'Membuka kunci Verifikasi Identitas Serdik untuk pengisian ulang',
      beforeData: existing,
      catatan: catatan,
    });
    bumpDataVersion_();
    return { ok: true, message: 'Kunci Verifikasi Identitas berhasil dibuka.' };
  } finally {
    lock.releaseLock();
  }
}
