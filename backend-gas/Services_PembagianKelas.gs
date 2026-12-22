/**
 * ============================================================================
 *  SERVICES PEMBAGIAN KELAS, WALI KELAS, RESUME & TEMPLATE PLOTTING AKTIF
 *  Migrasi dari Pembagian Kelas/Code.gs (Mahasiswa.html, Dosen.html, Resume.html)
 * ============================================================================
 */

function isKelasPublished_() {
  const moduls = getModulConfigList_();
  const mod = moduls.find(function(m) { return m.moduleKey === 'pembagian-kelas'; });
  if (!mod) return true;
  return String(mod.statusLayanan || 'Buka').toLowerCase() === 'buka';
}

function handleGetKelasMhs_(session, payload) {
  const targetAkun = resolveTargetNoAkun_(session, payload, false);
  const ss = getMasterSpreadsheet_();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const rowIdx = findUniqueNoPesertaRow_(pSheet, targetAkun);
  if (rowIdx === -1) return { ok: false, message: 'Data peserta tidak ditemukan.' };
  const row = pSheet.getRange(rowIdx, 1, 1, Math.max(pSheet.getLastColumn(), 29)).getValues()[0];

  const kelas = String(row[19] || '').trim();
  const dosen = String(row[25] || '').trim();
  const waDosenRaw = cleanNoPeserta_(row[26] || '');
  const linkGrup = String(row[27] || '').trim();
  const statusGrup = String(row[28] || '').trim();

  let waDosenFormatted = waDosenRaw;
  let waDosenDisplay = waDosenRaw;
  if (waDosenRaw.indexOf('0') === 0) {
    waDosenFormatted = '62' + waDosenRaw.substring(1);
  } else if (waDosenRaw.indexOf('8') === 0) {
    waDosenFormatted = '62' + waDosenRaw;
    waDosenDisplay = '0' + waDosenRaw;
  }

  return {
    ok: true,
    data: {
      isOpen: isKelasPublished_(),
      noAkun: cleanNoPeserta_(row[1]),
      nama: String(row[3] || '-'),
      kelas: kelas,
      dosen: dosen,
      waDosenFormatted: waDosenFormatted,
      waDosenDisplay: waDosenDisplay,
      linkGrup: linkGrup,
      statusGrup: statusGrup,
    },
  };
}

function handleGetKelasDosenStudents_(session) {
  if (session.role !== 'admin' && session.role !== 'wali_kelas') {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const ss = getMasterSpreadsheet_();
  const tz = ss.getSpreadsheetTimeZone();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  if (!pSheet || pSheet.getLastRow() < 2) return { ok: true, data: [] };

  const laporMap = {};
  const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  if (lSheet && lSheet.getLastRow() >= 2) {
    const lRows = lSheet.getRange(2, 1, lSheet.getLastRow() - 1, Math.max(lSheet.getLastColumn(), 26)).getValues();
    lRows.forEach(function(r) {
      laporMap[cleanNoPeserta_(r[1])] = {
        waPribadi: cleanNoPeserta_(r[16] || ''),
        waDarurat: cleanNoPeserta_(r[17] || ''),
        relasiDarurat: String(r[18] || ''),
        provinsi: String(r[23] || r[22] || ''),
        kota: String(r[25] || r[24] || ''),
      };
    });
  }

  const pRows = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 35)).getValues();
  const list = [];
  pRows.forEach(function(r) {
    const kelas = String(r[19] || '');
    const statusAktif = String(r[20] || 'Aktif');
    if (statusAktif.toLowerCase() === 'non-aktif') return; // Plotting & Walas hanya untuk peserta aktif
    if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && kelas !== session.kelasBinaan) return;

    const akun = cleanNoPeserta_(r[1]);
    const lapor = laporMap[akun] || {};
    const tglRaw = r[18];
    const tglStr = tglRaw instanceof Date ? Utilities.formatDate(tglRaw, tz, 'dd MMM yyyy') : String(tglRaw || '-');
    list.push({
      noAkun: akun,
      nim: String(r[2] || '-'),
      nama: String(r[3] || ''),
      ttl: (r[17] ? r[17] + ', ' : '') + tglStr,
      bidang: String(r[7] || '-'),
      provinsi: lapor.provinsi || String(r[33] || '-'),
      kota: lapor.kota || String(r[34] || '-'),
      waPribadi: lapor.waPribadi || cleanNoPeserta_(r[11] || ''),
      waDaruratRaw: lapor.waDarurat || '',
      relasiDarurat: lapor.relasiDarurat || '',
      darurat: (lapor.waDarurat ? lapor.waDarurat + (lapor.relasiDarurat ? ' (' + lapor.relasiDarurat + ')' : '') : '-'),
      kelas: kelas || 'Belum Diplot',
      dosen: String(r[25] || ''),
      waDosen: cleanNoPeserta_(r[26] || ''),
      linkGrup: String(r[27] || ''),
      statusGrup: String(r[28] || ''),
    });
  });

  return { ok: true, data: list };
}

function handleUpdateKelasGroupLink_(session, payload) {
  if (session.role !== 'admin' && session.role !== 'wali_kelas') {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const targetKelas = String(payload.kelas || session.kelasBinaan || '').trim();
  const newLink = String(payload.linkGrup || '').trim();
  if (!newLink) return { ok: false, message: 'Link Grup WA wajib diisi.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    if (!pSheet || pSheet.getLastRow() < 2) return { ok: false, message: 'Data peserta kosong.' };

    const rows = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 29)).getValues();
    let updatedCount = 0;
    for (let i = 0; i < rows.length; i++) {
      const k = String(rows[i][19] || '').trim();
      const aktif = String(rows[i][20] || 'Aktif').toLowerCase() !== 'non-aktif';
      if (aktif && (targetKelas === 'ALL' || k === targetKelas)) {
        pSheet.getRange(i + 2, 28).setValue(safeSheetText_(newLink));
        updatedCount++;
      }
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: SHEETS.PESERTA,
      actionType: 'GROUP_LINK_UPDATE',
      summary: 'Update Link Grup WA untuk kelas ' + targetKelas + ' (' + updatedCount + ' peserta aktif)',
      afterData: { kelas: targetKelas, linkGrup: newLink },
    });

    return { ok: true, updatedCount: updatedCount };
  } finally {
    lock.releaseLock();
  }
}

function handleUpdateKelasMhsStatus_(session, payload) {
  if (session.role !== 'admin' && session.role !== 'wali_kelas') {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  const statusGrup = String(payload.statusGrup || '').trim();
  if (!noAkun) return { ok: false, message: 'No Akun wajib diisi.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const rowIdx = findUniqueNoPesertaRow_(pSheet, noAkun);
    if (rowIdx === -1) return { ok: false, message: 'Peserta tidak ditemukan.' };
    const row = pSheet.getRange(rowIdx, 1, 1, Math.max(pSheet.getLastColumn(), 29)).getValues()[0];
    if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && String(row[19] || '') !== session.kelasBinaan) {
      return { ok: false, message: 'Peserta bukan di kelas binaan Anda.' };
    }
    const prevStatus = String(row[28] || '');
    pSheet.getRange(rowIdx, 29).setValue(safeSheetText_(statusGrup));

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: String(row[3] || ''),
      targetSheet: SHEETS.PESERTA,
      actionType: 'GROUP_STATUS_UPDATE',
      summary: 'Update status grup WA: ' + (statusGrup || 'Dikosongkan'),
      beforeData: { statusGrup: prevStatus },
      afterData: { statusGrup: statusGrup },
    });

    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function handleGetKelasResume_(session) {
  if (session.role !== 'admin' && session.role !== 'wali_kelas') {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const ss = getMasterSpreadsheet_();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  if (!pSheet || pSheet.getLastRow() < 2) return { ok: true, data: [] };

  const rows = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 29)).getValues();
  const summaryMap = {};
  rows.forEach(function(r) {
    const aktif = String(r[20] || 'Aktif').toLowerCase() !== 'non-aktif';
    if (!aktif) return;
    const kelas = String(r[19] || 'Belum Diplot').trim();
    if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && kelas !== session.kelasBinaan) return;
    const dosen = String(r[25] || 'Belum Ditentukan').trim();
    const statusStr = String(r[28] || '').toLowerCase();

    if (!summaryMap[kelas]) {
      summaryMap[kelas] = { kelas: kelas, dosen: dosen, sudah: 0, proses: 0, belum: 0 };
    }
    if (statusStr.indexOf('sudah masuk grup') !== -1) {
      summaryMap[kelas].sudah++;
    } else if (statusStr.indexOf('belum masuk grup') !== -1) {
      summaryMap[kelas].belum++;
    } else {
      summaryMap[kelas].proses++;
    }
  });

  const data = Object.keys(summaryMap).sort().map(function(k) { return summaryMap[k]; });
  return { ok: true, data: data };
}

function handleImportPesertaBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const rows = Array.isArray(payload.rows) ? payload.rows : [];
  if (!rows.length) return { ok: false, message: 'Tidak ada baris peserta untuk diimpor.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = getMasterSpreadsheet_();
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    let inserted = 0;
    let updated = 0;

    rows.forEach(function(item) {
      const akun = cleanNoPeserta_(item.noAkun || '');
      if (!akun || !item.nama) return;
      const existingIdx = findUniqueNoPesertaRow_(pSheet, akun);
      const nonAktifPerm = String(item.nonAktifPermanen || '').toLowerCase() === 'ya';
      const statusAktif = nonAktifPerm ? 'Non-Aktif' : (item.statusAktif || 'Aktif');
      if (existingIdx !== -1) {
        pSheet.getRange(existingIdx, 3, 1, 12).setValues([[
          "'" + (item.nim || ''),
          safeSheetText_(item.nama),
          safeSheetText_(item.kategoriPeserta || ''),
          safeSheetText_(item.jk || 'Laki-laki'),
          safeSheetText_(item.instansi || ''),
          safeSheetText_(item.mapel || ''),
          safeSheetText_(item.namaIjazah || ''),
          safeSheetText_(item.namaIbu || ''),
          safeSheetText_(item.email || ''),
          "'" + (item.telp || ''),
          "'" + (item.npkNuptk || ''),
          "'" + (item.nik || ''),
        ]]);
        updated++;
      } else {
        const nextNo = pSheet.getLastRow();
        pSheet.appendRow([
          item.no || nextNo,
          "'" + akun,
          "'" + (item.nim || ''),
          safeSheetText_(item.nama),
          safeSheetText_(item.kategoriPeserta || 'PPG Daljab 2026'),
          safeSheetText_(item.jk || 'Laki-laki'),
          safeSheetText_(item.instansi || ''),
          safeSheetText_(item.mapel || ''),
          safeSheetText_(item.namaIjazah || ''),
          safeSheetText_(item.namaIbu || ''),
          safeSheetText_(item.email || ''),
          "'" + (item.telp || ''),
          "'" + (item.npkNuptk || ''),
          "'" + (item.nik || ''),
          safeSheetText_(item.nip || ''),
          safeSheetText_(item.statusPegawai || ''),
          safeSheetText_(item.golongan || ''),
          safeSheetText_(item.tempatLahir || ''),
          safeSheetText_(item.tanggalLahir || ''),
          safeSheetText_(item.kelas || ''),
          statusAktif,
          nonAktifPerm ? 'Non-Aktif Permanen dari Master Import' : 'Import Master Excel 35 Kolom',
          '',
          new Date(),
          session.nama,
          safeSheetText_(item.waliKelas || ''),
          "'" + (item.waWaliKelas || ''),
          safeSheetText_(item.linkGrupWa || ''),
          ''
        ]);
        inserted++;
      }
    });

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: SHEETS.PESERTA,
      actionType: 'MASTER_IMPORT',
      summary: 'Import Batch Template Master Peserta: ' + inserted + ' baru, ' + updated + ' diperbarui',
      afterData: { inserted: inserted, updated: updated },
    });

    return { ok: true, data: { inserted: inserted, updated: updated } };
  } finally {
    lock.releaseLock();
  }
}

function handleImportPlottingBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const rows = Array.isArray(payload.rows) ? payload.rows : [];
  if (!rows.length) return { ok: false, message: 'Tidak ada data plotting yang diunggah.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = getMasterSpreadsheet_();
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    let updated = 0;
    let skippedNonAktif = 0;

    rows.forEach(function(item) {
      const akun = cleanNoPeserta_(item.noAkun || '');
      if (!akun) return;
      const idx = findUniqueNoPesertaRow_(pSheet, akun);
      if (idx === -1) return;
      const statusAktif = String(pSheet.getRange(idx, 21).getValue() || 'Aktif').toLowerCase();
      if (statusAktif === 'non-aktif') {
        skippedNonAktif++;
        return; // Hanya peserta Aktif yang diizinkan diplot
      }
      if (item.kelas !== undefined) pSheet.getRange(idx, 20).setValue(safeSheetText_(item.kelas));
      if (item.waliKelas !== undefined) pSheet.getRange(idx, 26).setValue(safeSheetText_(item.waliKelas));
      if (item.waWaliKelas !== undefined) pSheet.getRange(idx, 27).setValue("'" + cleanNoPeserta_(item.waWaliKelas));
      if (item.linkGrupWa !== undefined) pSheet.getRange(idx, 28).setValue(safeSheetText_(item.linkGrupWa));
      if (item.verifikatorLinieritas !== undefined) pSheet.getRange(idx, 30).setValue(safeSheetText_(item.verifikatorLinieritas));
      if (item.verifikatorUkin !== undefined) pSheet.getRange(idx, 31).setValue(safeSheetText_(item.verifikatorUkin));
      if (item.verifikatorRpl !== undefined) pSheet.getRange(idx, 32).setValue(safeSheetText_(item.verifikatorRpl));
      updated++;
    });

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: SHEETS.PESERTA,
      actionType: 'PLOTTING_BATCH',
      summary: 'Import Plotting Batch (Aktif only): ' + updated + ' diperbarui, ' + skippedNonAktif + ' Non-Aktif dilewati',
      afterData: { updated: updated, skippedNonAktif: skippedNonAktif },
    });

    return { ok: true, data: { updated: updated, skippedNonAktif: skippedNonAktif } };
  } finally {
    lock.releaseLock();
  }
}
