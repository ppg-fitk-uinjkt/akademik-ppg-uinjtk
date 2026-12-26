/**
 * ============================================================================
 *  SERVICES SERTIFIKAT PENDIDIK (SERDIK) & DISTRIBUSI SERTIFIKAT PENDIDIK
 *  - Sertifikat Pendidik: Nomor Akun, NIM, Link Sertifikat
 *  - Distribusi Serdik: Konfirmasi Distribusi (DIAMBIL / DIKIRIM, maks 2x),
 *    Pengaturan Distribusi (tanggal buka-tutup, jadwal pengambilan),
 *    Isi Distribusi Serdik (Admin & Petugas berizin `isi_distribusi_serdik`),
 *    Monitoring Distribusi & Konfirmasi Penerimaan Paket (Pos Resi & Bukti Foto)
 * ============================================================================
 */

const SERDIK_MAX_EDIT_COUNT = 1; // 0 = baru isi 1x (sisa 1x edit), >= 1 = terkunci permanen (total maks 2x)
const SERDIK_PROOF_MAX_BYTES = 5 * 1024 * 1024;
const SERDIK_CONFIRM_STATUS_OK = 'Serdik diterima dengan Aman & Lengkap';
const SERDIK_CONFIRM_STATUS_ISSUE = 'Serdik terdapat Kendala';
const SERDIK_ALLOWED_ISSUES = [
  '[Serdik] Tanda Tangan Serdik Tidak Lengkap',
  '[Transkrip] Tanda Tangan Transkrip Tidak Lengkap',
  '[Transkrip] Transkrip Salah Identitas (Tempat Lahir, Tanggal Lahir, Nama Lengkap)',
  '[Transkrip] Transkrip Kurang Nilai',
  '[Transkrip] Transkrip Tertukar/Bukan Miliknya/NIM Beda dengan Serdik',
  'Lainnya - Isian Manual',
];

function getSerdikHeaders_() {
  return ['No_Akun', 'NIM', 'Nama', 'Link_Sertifikat', 'Updated_At', 'Updated_By'];
}

function getDistribusiSerdikHeaders_() {
  return [
    'No_Akun', 'NIM', 'Nama', 'Bidang_Studi', 'Metode', 'Jadwal_Ambil',
    'Jalan', 'RT', 'RW', 'Kelurahan', 'Kecamatan', 'Kabupaten', 'Provinsi',
    'Kode_Pos', 'Nomor_Telepon', 'Edit_Count', 'Tanggal_Distribusi',
    'Status_Distribusi', 'Nomor_Resi', 'Tracking_URL',
    'Konfirmasi_Status', 'Konfirmasi_Kendala', 'Konfirmasi_Catatan',
    'Konfirmasi_Bukti_URL', 'Updated_At', 'Updated_By',
    'Kelas', 'Wali_Kelas'
  ];
}

function ensureSerdikSheet_(ss) {
  return ensureSheet_(ss, SHEETS.SERTIFIKAT_PENDIDIK, getSerdikHeaders_());
}

function ensureDistribusiSerdikSheet_(ss) {
  return ensureSheet_(ss, SHEETS.DISTRIBUSI_SERDIK, getDistribusiSerdikHeaders_());
}

function buildPosTrackingUrl_(method, trackingNumber) {
  const m = String(method || '').trim().toUpperCase();
  const resi = String(trackingNumber || '').trim();
  if (m !== 'DIKIRIM' || !resi) return '';
  return 'https://www.posindonesia.co.id/id/tracking/' + encodeURIComponent(resi);
}

function getDistribusiConfigFromSettings_(settings) {
  const s = settings || getSystemSettingsMap_();
  const formOpen = String(s.Serdik_Dist_Form_Open || 'BUKA').trim().toUpperCase() === 'BUKA';
  const pickupOpen = String(s.Serdik_Dist_Pickup_Open || 'BUKA').trim().toUpperCase() === 'BUKA';
  const deliveryOpen = String(s.Serdik_Dist_Delivery_Open || 'BUKA').trim().toUpperCase() === 'BUKA';
  const closedMessage = String(s.Serdik_Dist_Closed_Msg || 'PENGISIAN KONFIRMASI DISTRIBUSI SERDIK SEDANG DITUTUP.').trim();
  const startDate = String(s.Serdik_Dist_Start_Date || '').trim();
  const endDate = String(s.Serdik_Dist_End_Date || '').trim();

  let pickupOptions = [];
  if (s.Serdik_Dist_Pickup_Options_JSON) {
    const parsed = tryParseJsonSafe_(s.Serdik_Dist_Pickup_Options_JSON);
    if (Array.isArray(parsed)) pickupOptions = parsed.filter(function(x) { return String(x || '').trim(); });
  }
  if (!pickupOptions.length) {
    pickupOptions = [
      'Senin - Jumat, 09:00 - 15:00 WIB (Loket PPG FITK UIN Jakarta)',
    ];
  }

  // Evaluasi jadwal tanggal mulai & berakhir (jika diisi admin)
  const nowMs = Date.now();
  let effectiveOpen = formOpen;
  let closedReason = formOpen ? '' : closedMessage;

  if (effectiveOpen && startDate) {
    const startMs = new Date(startDate).getTime();
    if (isFinite(startMs) && nowMs < startMs) {
      effectiveOpen = false;
      closedReason = 'Konfirmasi distribusi Serdik baru dibuka mulai ' + startDate.replace('T', ' ') + '.';
    }
  }
  if (effectiveOpen && endDate) {
    const endMs = new Date(endDate).getTime();
    if (isFinite(endMs) && nowMs > endMs) {
      effectiveOpen = false;
      closedReason = 'Batas waktu konfirmasi distribusi Serdik telah berakhir (' + endDate.replace('T', ' ') + ').';
    }
  }

  return {
    formOpen: formOpen,
    effectiveOpen: effectiveOpen,
    closedMessage: closedMessage,
    closedReason: closedReason,
    startDate: startDate,
    endDate: endDate,
    pickupOpen: pickupOpen,
    deliveryOpen: deliveryOpen,
    pickupOptions: pickupOptions,
  };
}

function getSerdikMap_(ss) {
  const sheet = ss.getSheetByName(SHEETS.SERTIFIKAT_PENDIDIK);
  const map = {};
  if (!sheet || sheet.getLastRow() < 2) return map;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues();
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const norm = normalizeNoPeserta_(r[0]);
    if (!norm) continue;
    map[norm] = {
      rowIdx: i + 2,
      noAkun: cleanNoPeserta_(r[0]),
      nim: cleanNoPeserta_(r[1]),
      nama: String(r[2] || ''),
      linkSertifikat: String(r[3] || ''),
      updatedAt: r[4] instanceof Date ? r[4].toISOString() : String(r[4] || ''),
      updatedBy: String(r[5] || ''),
    };
  }
  return map;
}

function mapDistRow_(r, rowIdx) {
  const method = String(r[4] || '').trim().toUpperCase();
  const editCount = Math.max(0, Number(r[15] || 0) || 0);
  const trackingNumber = String(r[18] || '').trim();
  const statusDist = String(r[17] || '').trim();
  const confirmStatus = String(r[20] || '').trim();
  const alreadySubmitted = Boolean(method);
  const canEdit = alreadySubmitted && editCount < SERDIK_MAX_EDIT_COUNT;
  const address = {
    street: String(r[6] || ''),
    rt: String(r[7] || ''),
    rw: String(r[8] || ''),
    village: String(r[9] || ''),
    district: String(r[10] || ''),
    regency: String(r[11] || ''),
    province: String(r[12] || ''),
    postalCode: String(r[13] || ''),
  };
  const addressText = address.street
    ? [
        address.street,
        'RT ' + (address.rt || '-') + ' / RW ' + (address.rw || '-'),
        address.village,
        address.district,
        address.regency,
        address.province,
        address.postalCode,
      ].filter(function(v) { return String(v || '').trim(); }).join(', ')
    : '';

  return {
    rowIdx: rowIdx,
    noAkun: cleanNoPeserta_(r[0]),
    nim: cleanNoPeserta_(r[1]),
    nama: String(r[2] || ''),
    bidangStudi: String(r[3] || ''),
    metode: method,
    jadwalAmbil: String(r[5] || ''),
    address: address,
    addressText: addressText,
    phoneNumber: String(r[14] || ''),
    editCount: editCount,
    submissionCount: alreadySubmitted ? (editCount >= 1 ? 2 : 1) : 0,
    remainingEdits: alreadySubmitted ? Math.max(0, SERDIK_MAX_EDIT_COUNT - editCount) : 2,
    alreadySubmitted: alreadySubmitted,
    canEdit: canEdit,
    tanggalDistribusi: String(r[16] || ''),
    statusDistribusi: statusDist || (method === 'DIAMBIL' ? 'Belum Diambil' : method === 'DIKIRIM' ? 'Menunggu Pengiriman' : ''),
    nomorResi: trackingNumber,
    trackingUrl: String(r[19] || buildPosTrackingUrl_(method, trackingNumber)),
    konfirmasiStatus: confirmStatus,
    konfirmasiKendala: String(r[21] || ''),
    konfirmasiCatatan: String(r[22] || ''),
    konfirmasiBuktiUrl: String(r[23] || ''),
    konfirmasiSubmitted: Boolean(confirmStatus),
    updatedAt: toWibIso_(r[24]),
    updatedBy: String(r[25] || ''),
  };
}

function getDistribusiMap_(ss) {
  const sheet = ss.getSheetByName(SHEETS.DISTRIBUSI_SERDIK);
  const map = {};
  if (!sheet || sheet.getLastRow() < 2) return map;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 26).getValues();
  for (let i = 0; i < rows.length; i++) {
    const norm = normalizeNoPeserta_(rows[i][0]);
    if (!norm) continue;
    map[norm] = mapDistRow_(rows[i], i + 2);
  }
  return map;
}

// ==================== SERTIFIKAT PENDIDIK ====================

function handleGetSerdikMhs_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, false);
  const ss = getMasterSpreadsheet_();
  const peserta = findPesertaByNoAkun_(ss, noAkun);
  if (!peserta) return { ok: false, message: 'Data peserta tidak ditemukan.' };
  const map = getSerdikMap_(ss);
  const rec = map[normalizeNoPeserta_(noAkun)] || {};
  const lapor = getExistingLaporDataByAkun_(noAkun);
  const verifId = getVerifikasiIdentitasByAkun_(ss, noAkun);
  const resolvedNama = (verifId && verifId.sudahVerifikasi && verifId.namaFinal)
    ? verifId.namaFinal
    : ((lapor && lapor.namaLengkap) ? lapor.namaLengkap : peserta.nama);
  return {
    ok: true,
    data: {
      noAkun: peserta.noAkun,
      nim: rec.nim || peserta.nim || '',
      nama: resolvedNama,
      bidang: peserta.mapel || '',
      kelas: peserta.kelas || '',
      linkSertifikat: rec.linkSertifikat || '',
      updatedAt: rec.updatedAt || '',
      updatedBy: rec.updatedBy || '',
    },
  };
}

function handleListSerdikAdmin_(session) {
  if (session.role !== 'admin' && !hasPermission_(session, 'isi_distribusi_serdik') && !hasPermission_(session, 'lihat_monitoring')) {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const ss = getMasterSpreadsheet_();
  const pesertaList = getPesertaSummaryList_(ss, session, false);
  const serdikMap = getSerdikMap_(ss);

  const rows = pesertaList.map(function(p) {
    const rec = serdikMap[normalizeNoPeserta_(p.noAkun)] || {};
    return {
      noAkun: p.noAkun,
      nim: rec.nim || p.nim || '',
      nama: p.nama,
      bidang: p.mapel || '',
      kelas: p.kelas || '',
      statusAktif: p.statusAktif || 'Aktif',
      linkSertifikat: rec.linkSertifikat || '',
      updatedAt: rec.updatedAt || '',
    };
  });

  return { ok: true, data: rows };
}

function handleUpsertSerdik_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengubah data Sertifikat Pendidik.' };
  const noAkun = cleanNoPeserta_(payload && payload.noAkun || '');
  const nim = cleanNoPeserta_(payload && payload.nim || '');
  const linkSertifikat = String(payload && payload.linkSertifikat || '').trim();
  if (!noAkun) return { ok: false, message: 'Nomor Akun wajib diisi.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSerdikSheet_(ss);
    const pesertaSheet = ss.getSheetByName(SHEETS.PESERTA);
    const peserta = findPesertaByNoAkun_(ss, noAkun);
    const map = getSerdikMap_(ss);
    const norm = normalizeNoPeserta_(noAkun);
    const existing = map[norm];
    const now = new Date();
    const resolvedNama = (peserta && peserta.nama) || (existing && existing.nama) || String(payload.nama || '');

    if (existing) {
      sheet.getRange(existing.rowIdx, 2, 1, 5).setValues([[
        nim ? "'" + nim : '',
        safeSheetText_(resolvedNama),
        safeSheetText_(linkSertifikat),
        now,
        safeSheetText_(session.nama),
      ]]);
    } else {
      sheet.appendRow([
        "'" + noAkun,
        nim ? "'" + nim : '',
        safeSheetText_(resolvedNama),
        safeSheetText_(linkSertifikat),
        now,
        safeSheetText_(session.nama),
      ]);
    }

    if (pesertaSheet && nim) {
      const pRow = findUniqueNoPesertaRow_(pesertaSheet, noAkun);
      if (pRow !== -1) pesertaSheet.getRange(pRow, 3).setValue("'" + nim);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: resolvedNama,
      targetSheet: SHEETS.SERTIFIKAT_PENDIDIK,
      actionType: 'UPSERT_SERDIK',
      summary: 'Update NIM & Link Sertifikat Pendidik',
      afterData: { nim: nim, linkSertifikat: linkSertifikat },
    });
    bumpDataVersion_();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function handleImportSerdikBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengimpor data Sertifikat Pendidik.' };
  const rowsInput = Array.isArray(payload && payload.rows) ? payload.rows : [];
  if (!rowsInput.length) return { ok: false, message: 'Data import kosong.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSerdikSheet_(ss);
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const pIndexMap = {};
    const pData = pSheet && pSheet.getLastRow() >= 2
      ? pSheet.getRange(2, 1, pSheet.getLastRow() - 1, 21).getValues()
      : [];
    pData.forEach(function(r, idx) {
      const k = normalizeNoPeserta_(r[1]);
      if (k) pIndexMap[k] = { rowIdx: idx + 2, nama: String(r[3] || ''), nim: cleanNoPeserta_(r[2]), statusAktif: String(r[20] || 'Aktif').trim() };
    });

    const existingRows = sheet.getLastRow() >= 2
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues()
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
    let pUpdated = 0;
    const now = new Date();

    rowsInput.forEach(function(item) {
      const cleanAkun = cleanNoPeserta_(item.noAkun || '');
      const norm = normalizeNoPeserta_(cleanAkun);
      if (!norm) {
        skipped++;
        return;
      }
      const nim = cleanNoPeserta_(item.nim || '');
      const link = String(item.linkSertifikat || '').trim();
      const pMeta = pIndexMap[norm];
      if (pMeta && pMeta.statusAktif.toLowerCase() === 'non-aktif') {
        skipped++;
        return;
      }
      const nama = (pMeta && pMeta.nama) || String(item.nama || '');

      if (pMeta && nim && pData[pMeta.rowIdx - 2]) {
        pData[pMeta.rowIdx - 2][2] = "'" + nim;
        pUpdated++;
      }

      if (indexByNorm[norm] !== undefined) {
        const pos = indexByNorm[norm];
        const row = pos < existingRows.length ? existingRows[pos] : newRows[pos - existingRows.length];
        if (nim) row[1] = "'" + nim;
        if (nama) row[2] = safeSheetText_(nama);
        if (link !== '') row[3] = safeSheetText_(link);
        row[4] = now;
        row[5] = safeSheetText_(session.nama);
        if (pos < existingRows.length) updated++;
      } else {
        newRows.push([
          "'" + cleanAkun,
          nim ? "'" + nim : '',
          safeSheetText_(nama),
          safeSheetText_(link),
          now,
          safeSheetText_(session.nama),
        ]);
        indexByNorm[norm] = existingRows.length + newRows.length - 1;
        inserted++;
      }
    });

    if (pSheet && pUpdated > 0) {
      pSheet.getRange(2, 1, pData.length, 21).setValues(pData);
    }
    if (existingRows.length > 0 && updated > 0) {
      sheet.getRange(2, 1, existingRows.length, 6).setValues(existingRows);
    }
    if (newRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, 6).setValues(newRows);
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role,
        actorId: session.userId,
        actorName: session.nama,
        targetSheet: SHEETS.SERTIFIKAT_PENDIDIK,
        actionType: 'SERDIK_IMPORT',
        summary: 'Import Sertifikat Pendidik: ' + inserted + ' baru, ' + updated + ' diperbarui, ' + skipped + ' dilewati.',
        afterData: { inserted: inserted, updated: updated, skipped: skipped },
      });
    } else {
      bumpDataVersion_();
    }
    return { ok: true, data: { inserted: inserted, updated: updated, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}

// ==================== DISTRIBUSI SERTIFIKAT PENDIDIK ====================

function handleGetDistribusiConfig_(session) {
  return { ok: true, data: getDistribusiConfigFromSettings_() };
}

function handleSaveDistribusiConfig_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengubah pengaturan distribusi Serdik.' };
  const c = payload || {};
  const pickupList = Array.isArray(c.pickupOptions)
    ? c.pickupOptions.map(function(x) { return String(x || '').trim(); }).filter(Boolean)
    : [];
  const formOpenStr = c.formOpen === false || String(c.formOpen).toUpperCase() === 'TUTUP' ? 'TUTUP' : 'BUKA';
  const closedMsgStr = String(c.closedMessage || '');

  handleUpdateSystemSettings_(session, {
    settings: {
      Serdik_Dist_Form_Open: formOpenStr,
      Serdik_Dist_Pickup_Open: c.pickupOpen === false || String(c.pickupOpen).toUpperCase() === 'TUTUP' ? 'TUTUP' : 'BUKA',
      Serdik_Dist_Delivery_Open: c.deliveryOpen === false || String(c.deliveryOpen).toUpperCase() === 'TUTUP' ? 'TUTUP' : 'BUKA',
      Serdik_Dist_Closed_Msg: closedMsgStr,
      Serdik_Dist_Start_Date: String(c.startDate || ''),
      Serdik_Dist_End_Date: String(c.endDate || ''),
      Serdik_Dist_Pickup_Options_JSON: JSON.stringify(pickupList),
    },
  });

  // Sinkronkan dua arah ke Modul_Config ('distribusi-serdik') agar Kelola Menu ikut berubah
  const ss = getMasterSpreadsheet_();
  const mSheet = ss.getSheetByName(SHEETS.MODUL_CONFIG);
  if (mSheet && mSheet.getLastRow() >= 2) {
    const mRows = mSheet.getDataRange().getValues();
    for (let i = 1; i < mRows.length; i++) {
      if (String(mRows[i][0]).trim() === 'distribusi-serdik') {
        mSheet.getRange(i + 1, 4).setValue(formOpenStr === 'TUTUP' ? 'Tutup' : 'Buka');
        if (closedMsgStr.trim()) {
          mSheet.getRange(i + 1, 8).setValue(safeSheetText_(closedMsgStr));
        }
        mSheet.getRange(i + 1, 10).setValue(nowWibText_());
        break;
      }
    }
  }

  return {
    ok: true,
    data: Object.assign({}, getDistribusiConfigFromSettings_(), {
      moduls: getModulConfigList_(),
    }),
  };
}

function handleGetDistribusiMhs_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, false);
  const ss = getMasterSpreadsheet_();
  const peserta = findPesertaByNoAkun_(ss, noAkun);
  if (!peserta) return { ok: false, message: 'Peserta tidak ditemukan.' };

  const serdikMap = getSerdikMap_(ss);
  const distMap = getDistribusiMap_(ss);
  const serdikRec = serdikMap[normalizeNoPeserta_(noAkun)] || {};
  const existing = distMap[normalizeNoPeserta_(noAkun)] || null;
  const lapor = getExistingLaporDataByAkun_(noAkun);
  const verifId = getVerifikasiIdentitasByAkun_(ss, noAkun);
  const config = getDistribusiConfigFromSettings_();

  return {
    ok: true,
    data: {
      config: config,
      student: {
        noAkun: peserta.noAkun,
        nim:
          (existing && existing.nim && existing.nim !== '-' ? existing.nim : '') ||
          (serdikRec.nim && serdikRec.nim !== '-' ? serdikRec.nim : '') ||
          (peserta.nim && peserta.nim !== '-' ? peserta.nim : '') ||
          '-',
        nama: (verifId && verifId.sudahVerifikasi && verifId.namaFinal)
          ? verifId.namaFinal
          : ((lapor && lapor.namaLengkap) ? lapor.namaLengkap : peserta.nama),
        bidangStudi: peserta.mapel || '-',
        kelas: peserta.kelas || '-',
      },
      record: existing,
    },
  };
}

function handleSubmitDistribusiMhs_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, true);
  if (!payload || payload.agreement !== true) {
    return { ok: false, message: 'Anda wajib menyetujui pernyataan kebenaran data terlebih dahulu.' };
  }
  const method = String(payload.method || '').trim().toUpperCase();
  if (method !== 'DIAMBIL' && method !== 'DIKIRIM') {
    return { ok: false, message: 'Silakan pilih metode DIAMBIL atau DIKIRIM.' };
  }
  const phoneNumber = String(payload.phoneNumber || '').trim();
  if (!/^0\d{8,14}$/.test(phoneNumber)) {
    return { ok: false, message: 'Nomor telepon harus diawali angka 0 dan terdiri dari 9-15 digit.' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = getMasterSpreadsheet_();
    const config = getDistribusiConfigFromSettings_();
    if (!config.effectiveOpen) {
      return { ok: false, message: config.closedReason || config.closedMessage };
    }
    if (method === 'DIAMBIL' && !config.pickupOpen) {
      return { ok: false, message: 'Metode pengambilan langsung (DIAMBIL) sedang ditutup.' };
    }
    if (method === 'DIKIRIM' && !config.deliveryOpen) {
      return { ok: false, message: 'Metode pengiriman ekspedisi (DIKIRIM) sedang ditutup.' };
    }

    const peserta = findPesertaByNoAkun_(ss, noAkun);
    if (!peserta) return { ok: false, message: 'Peserta tidak ditemukan.' };
    const serdikMap = getSerdikMap_(ss);
    const serdikRec = serdikMap[normalizeNoPeserta_(noAkun)] || {};
    const resolvedNim = serdikRec.nim || peserta.nim || '';

    const sheet = ensureDistribusiSerdikSheet_(ss);
    const distMap = getDistribusiMap_(ss);
    const existing = distMap[normalizeNoPeserta_(noAkun)];

    const isEdit = Boolean(existing && existing.alreadySubmitted);
    if (isEdit && existing.editCount >= SERDIK_MAX_EDIT_COUNT) {
      return { ok: false, message: 'Batas pengisian & edit maksimal 2 kali sudah digunakan. Data terkunci permanen.' };
    }

    let pickupSchedule = '';
    let addr = { street: '', rt: '', rw: '', village: '', district: '', regency: '', province: '', postalCode: '' };
    if (method === 'DIAMBIL') {
      pickupSchedule = String(payload.pickupSchedule || '').trim();
      if (!pickupSchedule) return { ok: false, message: 'Silakan pilih jadwal pengambilan.' };
    } else {
      const a = payload.address || {};
      addr = {
        street: String(a.street || '').trim().toUpperCase(),
        rt: String(a.rt || '').trim(),
        rw: String(a.rw || '').trim(),
        village: String(a.village || '').trim().toUpperCase(),
        district: String(a.district || '').trim().toUpperCase(),
        regency: String(a.regency || '').trim().toUpperCase(),
        province: String(a.province || '').trim().toUpperCase(),
        postalCode: String(a.postalCode || '').trim(),
      };
      if (!addr.street || !addr.rt || !addr.rw || !addr.village || !addr.district || !addr.regency || !addr.province || !addr.postalCode) {
        return { ok: false, message: 'Seluruh kolom alamat pengiriman (Jalan, RT, RW, Desa, Kec, Kab/Kota, Provinsi, Kode Pos) wajib diisi.' };
      }
      if (!/^\d{1,3}$/.test(addr.rt) || !/^\d{1,3}$/.test(addr.rw)) {
        return { ok: false, message: 'RT dan RW harus berupa 1-3 digit angka.' };
      }
      if (!/^\d{5}$/.test(addr.postalCode)) {
        return { ok: false, message: 'Kode pos harus 5 digit angka.' };
      }
    }

    const nextEditCount = isEdit ? SERDIK_MAX_EDIT_COUNT : 0;
    const defaultStatusDist = existing && existing.statusDistribusi && !isEdit
      ? existing.statusDistribusi
      : (method === 'DIAMBIL' ? 'Belum Diambil' : 'Menunggu Pengiriman');
    const snapDist = resolvePesertaIdentitySnapshot_(ss, noAkun, peserta.nama);
    const now = nowWibText_();

    const rowValues = [
      "'" + peserta.noAkun,
      resolvedNim ? "'" + resolvedNim : "'-",
      safeSheetText_(snapDist.namaLengkap || peserta.nama || '-'),
      safeSheetText_(snapDist.bidangStudi || peserta.mapel || '-'),
      method,
      safeSheetText_(pickupSchedule),
      safeSheetText_(addr.street),
      safeSheetText_(addr.rt),
      safeSheetText_(addr.rw),
      safeSheetText_(addr.village),
      safeSheetText_(addr.district),
      safeSheetText_(addr.regency),
      safeSheetText_(addr.province),
      safeSheetText_(addr.postalCode),
      "'" + phoneNumber,
      nextEditCount,
      existing ? (existing.tanggalDistribusi || '') : '',
      existing && existing.nomorResi && method === 'DIKIRIM' ? existing.statusDistribusi : defaultStatusDist,
      existing && method === 'DIKIRIM' ? (existing.nomorResi || '') : '',
      existing && method === 'DIKIRIM' ? buildPosTrackingUrl_('DIKIRIM', existing.nomorResi) : '',
      existing ? (existing.konfirmasiStatus || '') : '',
      existing ? (existing.konfirmasiKendala || '') : '',
      existing ? (existing.konfirmasiCatatan || '') : '',
      existing ? (existing.konfirmasiBuktiUrl || '') : '',
      now,
      safeSheetText_(session.nama),
      safeSheetText_(snapDist.kelas || '-'),
      safeSheetText_(snapDist.waliKelas || '-'),
    ];

    if (existing) {
      sheet.getRange(existing.rowIdx, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: peserta.noAkun,
      targetNama: peserta.nama,
      targetSheet: SHEETS.DISTRIBUSI_SERDIK,
      actionType: isEdit ? 'UPDATE' : 'CREATE',
      summary: 'Konfirmasi Distribusi Serdik (' + method + ')' + (isEdit ? ' [Edit 2/2 Terkunci]' : ' [Isian 1/2]'),
      afterData: { method: method, editCount: nextEditCount },
    });
    bumpDataVersion_();

    const updatedMap = getDistribusiMap_(ss);
    return {
      ok: true,
      edited: isEdit,
      message: isEdit
        ? 'Perubahan ke-2 berhasil disimpan. Kesempatan edit sudah habis & data terkunci permanen.'
        : 'Konfirmasi distribusi berhasil dikirim. Anda masih memiliki 1 kesempatan edit (maksimal 2x pengisian).',
      data: updatedMap[normalizeNoPeserta_(noAkun)],
    };
  } finally {
    lock.releaseLock();
  }
}

function handleConfirmDistribusiReceipt_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, true);
  const confirmationStatus = String(payload && payload.confirmationStatus || '').trim();
  const confirmationIssue = String(payload && payload.confirmationIssue || '').trim();
  const rawNote = String(payload && payload.confirmationNote || '');
  if (/\r|\n/.test(rawNote)) {
    return { ok: false, message: 'Keterangan tidak boleh menggunakan Enter atau baris baru.' };
  }
  const confirmationNote = rawNote.trim();
  if (confirmationStatus !== SERDIK_CONFIRM_STATUS_OK && confirmationStatus !== SERDIK_CONFIRM_STATUS_ISSUE) {
    return { ok: false, message: 'Silakan pilih status penerimaan Serdik.' };
  }
  if (!confirmationNote || confirmationNote.length > 500) {
    return { ok: false, message: 'Keterangan wajib diisi (maksimal 500 karakter).' };
  }
  if (confirmationStatus === SERDIK_CONFIRM_STATUS_ISSUE && SERDIK_ALLOWED_ISSUES.indexOf(confirmationIssue) === -1) {
    return { ok: false, message: 'Silakan pilih jenis kendala Serdik.' };
  }

  const proof = payload && payload.proof;
  const buktiLink = String(payload && payload.proofUrl || '').trim();
  const hasFile = Boolean(proof && proof.base64);
  if (!hasFile && !/^https?:\/\//i.test(buktiLink)) {
    return { ok: false, message: 'Bukti foto penerimaan paket Serdik wajib diupload.' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureDistribusiSerdikSheet_(ss);
    const distMap = getDistribusiMap_(ss);
    const existing = distMap[normalizeNoPeserta_(noAkun)];
    if (!existing) return { ok: false, message: 'Data pengisian distribusi belum ditemukan.' };
    if (existing.metode !== 'DIKIRIM') {
      return { ok: false, message: 'Konfirmasi penerimaan paket hanya tersedia untuk metode DIKIRIM.' };
    }
    if (existing.konfirmasiSubmitted) {
      return { ok: false, message: 'Konfirmasi paket Serdik sudah pernah dikirim dan terkunci permanen.' };
    }

    let finalProofUrl = buktiLink;
    if (hasFile) {
      const folderInfo = getOrCreateFolderPath_(['04_Distribusi_Serdik', 'Bukti_Penerimaan_Paket']);
      const folder = folderInfo.folder;
      const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd_HHmmss');
      const safeName = cleanNoPeserta_(noAkun) + '_' + stamp + '_' + String(proof.fileName || 'bukti.jpg').replace(/[^0-9A-Za-z._-]/g, '_');
      const blob = Utilities.newBlob(
        Utilities.base64Decode(String(proof.base64).replace(/\s/g, '')),
        proof.mimeType || 'image/jpeg',
        safeName
      );
      const created = folder.createFile(blob);
      created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      finalProofUrl = created.getUrl();
      logDriveFile_({
        fileId: created.getId(),
        kategori: 'Distribusi Serdik - Bukti Terima',
        folderPath: folderInfo.path,
        namaFile: safeName,
        tipeFile: String(safeName.split('.').pop() || 'JPG').toUpperCase(),
        noAkun: existing.noAkun,
        namaPeserta: existing.nama,
        urlFile: finalProofUrl,
        dibuatOleh: session.nama,
      });
    }

    const issueVal = confirmationStatus === SERDIK_CONFIRM_STATUS_ISSUE ? confirmationIssue : '';
    const now = nowWibText_();
    sheet.getRange(existing.rowIdx, 21, 1, 6).setValues([[
      safeSheetText_(confirmationStatus),
      safeSheetText_(issueVal),
      safeSheetText_(confirmationNote),
      safeSheetText_(finalProofUrl),
      now,
      safeSheetText_(session.nama),
    ]]);

    const statusCell = sheet.getRange(existing.rowIdx, 21);
    if (confirmationStatus === SERDIK_CONFIRM_STATUS_OK) {
      statusCell.setBackground('#d9ead3').setFontColor('#274e13').setFontWeight('bold');
    } else {
      statusCell.setBackground('#f4cccc').setFontColor('#990000').setFontWeight('bold');
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: existing.noAkun,
      targetNama: existing.nama,
      targetSheet: SHEETS.DISTRIBUSI_SERDIK,
      actionType: 'CONFIRM_SERDIK_RECEIPT',
      summary: 'Konfirmasi Penerimaan Serdik: ' + confirmationStatus,
      catatan: confirmationNote,
      buktiUrl: finalProofUrl,
    });
    bumpDataVersion_();

    const refreshed = getDistribusiMap_(ss)[normalizeNoPeserta_(noAkun)];
    return {
      ok: true,
      message: 'Terima kasih, konfirmasi penerimaan Serdik berhasil direkam.',
      data: refreshed,
    };
  } finally {
    lock.releaseLock();
  }
}

function handleListDistribusiAdmin_(session) {
  if (
    session.role !== 'admin' &&
    !hasPermission_(session, 'isi_distribusi_serdik') &&
    !hasPermission_(session, 'lihat_monitoring') &&
    !hasPermission_(session, 'lihat_distribusi_serdik') &&
    !hasPermission_(session, 'lihat_data_umum') &&
    !hasPermission_(session, 'lihat_data_kelas')
  ) {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const ss = getMasterSpreadsheet_();
  const pesertaList = getPesertaSummaryList_(ss, session, false);
  const serdikMap = getSerdikMap_(ss);
  const distMap = getDistribusiMap_(ss);

  const rows = pesertaList.map(function(p) {
    const norm = normalizeNoPeserta_(p.noAkun);
    const sRec = serdikMap[norm] || {};
    const dRec = distMap[norm] || null;
    return {
      noAkun: p.noAkun,
      nim: (dRec && dRec.nim) || sRec.nim || p.nim || '',
      nama: p.nama,
      bidangStudi: p.mapel || '',
      kelas: p.kelas || '',
      statusAktif: p.statusAktif || 'Aktif',
      linkSertifikat: sRec.linkSertifikat || '',
      metode: dRec ? dRec.metode : '',
      jadwalAmbil: dRec ? dRec.jadwalAmbil : '',
      addressText: dRec ? dRec.addressText : '',
      phoneNumber: dRec ? dRec.phoneNumber : (p.telp || ''),
      editCount: dRec ? dRec.editCount : 0,
      alreadySubmitted: Boolean(dRec && dRec.alreadySubmitted),
      tanggalDistribusi: dRec ? dRec.tanggalDistribusi : '',
      statusDistribusi: dRec ? dRec.statusDistribusi : '',
      nomorResi: dRec ? dRec.nomorResi : '',
      trackingUrl: dRec ? dRec.trackingUrl : '',
      konfirmasiStatus: dRec ? dRec.konfirmasiStatus : '',
      konfirmasiKendala: dRec ? dRec.konfirmasiKendala : '',
      konfirmasiCatatan: dRec ? dRec.konfirmasiCatatan : '',
      konfirmasiBuktiUrl: dRec ? dRec.konfirmasiBuktiUrl : '',
      konfirmasiSubmitted: Boolean(dRec && dRec.konfirmasiSubmitted),
    };
  });

  return {
    ok: true,
    data: {
      config: getDistribusiConfigFromSettings_(),
      rows: rows,
    },
  };
}

function handleSaveDistribusiStatusAdmin_(session, payload) {
  if (session.role !== 'admin' && !hasPermission_(session, 'isi_distribusi_serdik')) {
    return { ok: false, message: 'Akses ditolak. Hanya Admin atau Petugas Distribusi Serdik yang berhak mengisi status.' };
  }
  const noAkun = cleanNoPeserta_(payload && payload.noAkun || '');
  const action = String(payload && payload.action || '').trim().toUpperCase();
  const dateStr = String(payload && payload.distributionDate || '').trim();
  if (!noAkun) return { ok: false, message: 'Nomor Akun wajib diisi.' };

  let statusText = '';
  let trackingNumber = '';
  let nextMethod = String(payload && payload.metode || '').trim().toUpperCase();

  if (action === 'OWN') {
    statusText = 'Diambil Oleh Yang Bersangkutan';
    nextMethod = nextMethod || 'DIAMBIL';
  } else if (action === 'AUTHORIZED') {
    const authName = String(payload.authorizedName || '').trim();
    if (!authName) return { ok: false, message: 'Nama penerima melalui Surat Kuasa wajib diisi.' };
    statusText = 'Diambil melalui Surat Kuasa oleh ' + authName;
    nextMethod = nextMethod || 'DIAMBIL';
  } else if (action === 'SHIPPED') {
    trackingNumber = String(payload.trackingNumber || '').trim();
    if (!trackingNumber) return { ok: false, message: 'Nomor resi pengiriman wajib diisi.' };
    statusText = 'Dikirim dengan nomor resi ' + trackingNumber;
    nextMethod = 'DIKIRIM';
  } else if (action === 'CUSTOM') {
    statusText = String(payload.statusDistribusi || '').trim();
    trackingNumber = String(payload.trackingNumber || '').trim();
  } else {
    return { ok: false, message: 'Aksi status distribusi tidak valid.' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureDistribusiSerdikSheet_(ss);
    const peserta = findPesertaByNoAkun_(ss, noAkun);
    const serdikMap = getSerdikMap_(ss);
    const distMap = getDistribusiMap_(ss);
    const norm = normalizeNoPeserta_(noAkun);
    const existing = distMap[norm];
    const resolvedNim = (existing && existing.nim) || (serdikMap[norm] && serdikMap[norm].nim) || (peserta && peserta.nim) || '';
    const resolvedNama = (peserta && peserta.nama) || (existing && existing.nama) || '';
    const effectiveMethod = nextMethod || (existing && existing.metode) || '';
    const trackingUrl = buildPosTrackingUrl_(effectiveMethod, trackingNumber);
    const now = nowWibText_();
    const snapAdmDist = resolvePesertaIdentitySnapshot_(ss, noAkun, resolvedNama);

    if (existing) {
      if (effectiveMethod && !existing.metode) {
        sheet.getRange(existing.rowIdx, 5).setValue(effectiveMethod);
      }
      sheet.getRange(existing.rowIdx, 17, 1, 4).setValues([[
        safeSheetText_(dateStr),
        safeSheetText_(statusText),
        safeSheetText_(trackingNumber),
        safeSheetText_(trackingUrl),
      ]]);
      sheet.getRange(existing.rowIdx, 25, 1, 4).setValues([[
        now, safeSheetText_(session.nama),
        safeSheetText_(snapAdmDist.kelas || '-'),
        safeSheetText_(snapAdmDist.waliKelas || '-')
      ]]);
    } else {
      const row = new Array(28).fill('');
      row[0] = "'" + noAkun;
      row[1] = resolvedNim ? "'" + resolvedNim : "'-";
      row[2] = safeSheetText_(snapAdmDist.namaLengkap || resolvedNama || '-');
      row[3] = safeSheetText_(snapAdmDist.bidangStudi || (peserta ? peserta.mapel : '-'));
      row[4] = effectiveMethod;
      row[15] = 0;
      row[16] = safeSheetText_(dateStr);
      row[17] = safeSheetText_(statusText);
      row[18] = safeSheetText_(trackingNumber);
      row[19] = safeSheetText_(trackingUrl);
      row[24] = now;
      row[25] = safeSheetText_(session.nama);
      row[26] = safeSheetText_(snapAdmDist.kelas || '-');
      row[27] = safeSheetText_(snapAdmDist.waliKelas || '-');
      sheet.appendRow(row);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: resolvedNama,
      targetSheet: SHEETS.DISTRIBUSI_SERDIK,
      actionType: 'UPDATE_DISTRIBUSI_STATUS',
      summary: 'Isi Status Distribusi Serdik: ' + statusText,
      afterData: { date: dateStr, status: statusText, trackingNumber: trackingNumber },
    });
    bumpDataVersion_();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function handleImportDistribusiStatusBatch_(session, payload) {
  if (session.role !== 'admin' && !hasPermission_(session, 'isi_distribusi_serdik')) {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const rowsInput = Array.isArray(payload && payload.rows) ? payload.rows : [];
  if (!rowsInput.length) return { ok: false, message: 'Data import kosong.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureDistribusiSerdikSheet_(ss);
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const pesertaByAkun = {};
    if (pSheet && pSheet.getLastRow() >= 2) {
      pSheet.getRange(2, 1, pSheet.getLastRow() - 1, 21).getValues().forEach(function(r) {
        const k = normalizeNoPeserta_(r[1]);
        if (k) pesertaByAkun[k] = { noAkun: cleanNoPeserta_(r[1]), nim: cleanNoPeserta_(r[2]), nama: String(r[3] || ''), mapel: String(r[7] || ''), statusAktif: String(r[20] || 'Aktif').trim() };
      });
    }

    const existingRows = sheet.getLastRow() >= 2
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 26).getValues()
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
    const now = new Date();

    rowsInput.forEach(function(item) {
      const cleanAkun = cleanNoPeserta_(item.noAkun || '');
      const norm = normalizeNoPeserta_(cleanAkun);
      if (!norm) {
        skipped++;
        return;
      }
      const pMeta = pesertaByAkun[norm];
      if (pMeta && pMeta.statusAktif.toLowerCase() === 'non-aktif') {
        skipped++;
        return;
      }
      const metode = String(item.metode || '').trim().toUpperCase();
      const tanggal = String(item.tanggalDistribusi || '').trim();
      const status = String(item.statusDistribusi || '').trim();
      const resi = String(item.nomorResi || '').trim();

      if (indexByNorm[norm] !== undefined) {
        const pos = indexByNorm[norm];
        const row = pos < existingRows.length ? existingRows[pos] : newRows[pos - existingRows.length];
        const effectiveMethod = metode || String(row[4] || '').trim().toUpperCase();
        if (metode) row[4] = metode;
        if (tanggal) row[16] = safeSheetText_(tanggal);
        if (status) row[17] = safeSheetText_(status);
        if (resi !== '') row[18] = safeSheetText_(resi);
        row[19] = buildPosTrackingUrl_(effectiveMethod, resi !== '' ? resi : row[18]);
        row[24] = now;
        row[25] = safeSheetText_(session.nama);
        if (pos < existingRows.length) updated++;
      } else {
        const row = new Array(26).fill('');
        row[0] = "'" + cleanAkun;
        row[1] = pMeta && pMeta.nim ? "'" + pMeta.nim : '';
        row[2] = safeSheetText_(pMeta ? pMeta.nama : (item.nama || ''));
        row[3] = safeSheetText_(pMeta ? pMeta.mapel : '');
        row[4] = metode;
        row[15] = 0;
        row[16] = safeSheetText_(tanggal);
        row[17] = safeSheetText_(status || (resi ? ('Dikirim dengan nomor resi ' + resi) : ''));
        row[18] = safeSheetText_(resi);
        row[19] = buildPosTrackingUrl_(metode || (resi ? 'DIKIRIM' : ''), resi);
        row[24] = now;
        row[25] = safeSheetText_(session.nama);
        newRows.push(row);
        indexByNorm[norm] = existingRows.length + newRows.length - 1;
        inserted++;
      }
    });

    if (existingRows.length > 0 && updated > 0) {
      sheet.getRange(2, 1, existingRows.length, 26).setValues(existingRows);
    }
    if (newRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, 26).setValues(newRows);
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role,
        actorId: session.userId,
        actorName: session.nama,
        targetSheet: SHEETS.DISTRIBUSI_SERDIK,
        actionType: 'DISTRIBUSI_IMPORT',
        summary: 'Import Status Distribusi Serdik: ' + inserted + ' baru, ' + updated + ' diperbarui, ' + skipped + ' dilewati.',
        afterData: { inserted: inserted, updated: updated, skipped: skipped },
      });
    } else {
      bumpDataVersion_();
    }
    return { ok: true, data: { inserted: inserted, updated: updated, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}
