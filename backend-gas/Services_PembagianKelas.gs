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
        provinsi: String(r[23] || r[22] || '').toUpperCase(),
        kota: String(r[25] || r[24] || '').toUpperCase(),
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
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const pSheet = ensurePesertaSheetColumns_(ss);
    const COLS = 48;
    const lastRow = pSheet.getLastRow();
    const pMatrix = lastRow >= 2
      ? pSheet.getRange(2, 1, lastRow - 1, Math.max(pSheet.getLastColumn(), COLS)).getValues().map(function(r) { return padMatrixRow_(r, COLS); })
      : [];
    const indexMap = {};
    for (let i = 0; i < pMatrix.length; i++) {
      const k = normalizeNoPeserta_(pMatrix[i][1]);
      if (k) indexMap[k] = i;
    }

    const newRows = [];
    let inserted = 0;
    let updated = 0;
    let nextSeq = pMatrix.length + 1;

    for (let idx = 0; idx < rows.length; idx++) {
      const item = rows[idx];
      const akun = cleanNoPeserta_(item.noAkun || '');
      const norm = normalizeNoPeserta_(akun);
      if (!norm || !item.nama) continue;

      const nonAktifPerm = String(item.nonAktifPermanen || '').toLowerCase() === 'ya';
      const statusAktif = nonAktifPerm ? 'Non-Aktif' : (item.statusAktif || 'Aktif');
      const existingIdx = indexMap[norm];

      if (existingIdx !== undefined) {
        const target = pMatrix[existingIdx];
        target[2] = "'" + (item.nim || target[2] || '-');
        target[3] = safeSheetText_(item.nama);
        if (item.kategoriPeserta) target[4] = safeSheetText_(item.kategoriPeserta);
        if (item.jk) target[5] = safeSheetText_(item.jk);
        if (item.instansi) target[6] = safeSheetText_(item.instansi);
        if (item.mapel) target[7] = safeSheetText_(item.mapel);
        if (item.namaIjazah) target[8] = safeSheetText_(item.namaIjazah);
        if (item.namaIbu) target[9] = safeSheetText_(item.namaIbu);
        if (item.email) target[10] = safeSheetText_(item.email);
        if (item.telp) target[11] = "'" + cleanNoPeserta_(item.telp);
        if (item.npkNuptk) target[12] = "'" + cleanNoPeserta_(item.npkNuptk);
        if (item.nik) target[13] = "'" + cleanNoPeserta_(item.nik);
        if (item.nip) target[14] = safeSheetText_(item.nip);
        if (item.statusPegawai) target[15] = safeSheetText_(item.statusPegawai);
        if (item.golongan) target[16] = safeSheetText_(item.golongan);
        if (item.tempatLahir) target[17] = safeSheetText_(item.tempatLahir);
        if (item.tanggalLahir) target[18] = safeSheetText_(item.tanggalLahir);
        if (item.kelas !== undefined && item.kelas !== '') target[19] = safeSheetText_(item.kelas);
        if (nonAktifPerm) {
          target[20] = 'Non-Aktif';
          target[21] = 'Non-Aktif Permanen dari Master Import';
        }
        if (item.provinsi) target[32] = safeSheetText_(item.provinsi).toUpperCase();
        if (item.kabupaten) target[33] = safeSheetText_(item.kabupaten).toUpperCase();
        if (item.kecamatan) target[34] = safeSheetText_(item.kecamatan).toUpperCase();
        if (item.kelurahan) target[35] = safeSheetText_(item.kelurahan).toUpperCase();
        if (item.jalan) target[36] = safeSheetText_(item.jalan);
        if (item.rt) target[37] = safeSheetText_(item.rt);
        if (item.rw) target[38] = safeSheetText_(item.rw);
        if (item.kodePos) target[39] = safeSheetText_(item.kodePos);
        if (item.alamatTempatTugas) target[40] = safeSheetText_(item.alamatTempatTugas);
        if (item.provinsiTugas) target[41] = safeSheetText_(item.provinsiTugas).toUpperCase();
        if (item.kabupatenTugas) target[42] = safeSheetText_(item.kabupatenTugas).toUpperCase();
        if (item.jenjang) target[43] = safeSheetText_(item.jenjang);
        if (item.gelombang) target[44] = safeSheetText_(item.gelombang);
        if (item.sumberDana) target[45] = safeSheetText_(item.sumberDana);
        if (item.statusGuru) target[46] = safeSheetText_(item.statusGuru);
        if (item.nonAktifPermanen) target[47] = safeSheetText_(item.nonAktifPermanen);
        updated++;
      } else {
        const row = padMatrixRow_([], COLS);
        row[0] = item.no || nextSeq;
        row[1] = "'" + akun;
        row[2] = "'" + (item.nim || '-');
        row[3] = safeSheetText_(item.nama);
        row[4] = safeSheetText_(item.kategoriPeserta || '');
        row[5] = safeSheetText_(item.jk || 'Laki-laki');
        row[6] = safeSheetText_(item.instansi || '');
        row[7] = safeSheetText_(item.mapel || '');
        row[8] = safeSheetText_(item.namaIjazah || '');
        row[9] = safeSheetText_(item.namaIbu || '');
        row[10] = safeSheetText_(item.email || '');
        row[11] = "'" + cleanNoPeserta_(item.telp || '');
        row[12] = "'" + cleanNoPeserta_(item.npkNuptk || '');
        row[13] = "'" + cleanNoPeserta_(item.nik || akun);
        row[14] = safeSheetText_(item.nip || '');
        row[15] = safeSheetText_(item.statusPegawai || '');
        row[16] = safeSheetText_(item.golongan || '');
        row[17] = safeSheetText_(item.tempatLahir || '');
        row[18] = safeSheetText_(item.tanggalLahir || '');
        row[19] = safeSheetText_(item.kelas || '');
        row[20] = statusAktif;
        row[21] = nonAktifPerm ? 'Non-Aktif Permanen dari Master Import' : 'Import Master Excel';
        row[22] = '';
        row[23] = new Date();
        row[24] = session.nama;
        row[25] = safeSheetText_(item.waliKelas || '');
        row[26] = "'" + cleanNoPeserta_(item.waWaliKelas || '');
        row[27] = safeSheetText_(item.linkGrupWa || '');
        row[32] = safeSheetText_(item.provinsi || '').toUpperCase();
        row[33] = safeSheetText_(item.kabupaten || '').toUpperCase();
        row[34] = safeSheetText_(item.kecamatan || '').toUpperCase();
        row[35] = safeSheetText_(item.kelurahan || '').toUpperCase();
        row[36] = safeSheetText_(item.jalan || '');
        row[37] = safeSheetText_(item.rt || '');
        row[38] = safeSheetText_(item.rw || '');
        row[39] = safeSheetText_(item.kodePos || '');
        row[40] = safeSheetText_(item.alamatTempatTugas || '');
        row[41] = safeSheetText_(item.provinsiTugas || item.provinsi || '').toUpperCase();
        row[42] = safeSheetText_(item.kabupatenTugas || item.kabupaten || '').toUpperCase();
        row[43] = safeSheetText_(item.jenjang || '');
        row[44] = safeSheetText_(item.gelombang || '');
        row[45] = safeSheetText_(item.sumberDana || '');
        row[46] = safeSheetText_(item.statusGuru || '');
        row[47] = safeSheetText_(item.nonAktifPermanen || 'Tidak');
        indexMap[norm] = pMatrix.length + newRows.length;
        newRows.push(row);
        nextSeq++;
        inserted++;
      }
    }

    if (updated > 0 && pMatrix.length > 0) {
      pSheet.getRange(2, 1, pMatrix.length, COLS).setValues(pMatrix);
    }
    if (newRows.length > 0) {
      pSheet.getRange(2 + pMatrix.length, 1, newRows.length, COLS).setValues(newRows);
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role,
        actorId: session.userId,
        actorName: session.nama,
        targetSheet: SHEETS.PESERTA,
        actionType: 'MASTER_IMPORT',
        summary: 'Import Batch Template Master Peserta: ' + inserted + ' baru, ' + updated + ' diperbarui' + (payload.totalRows ? ' (Total ' + payload.totalRows + ' baris)' : ''),
        afterData: { inserted: inserted, updated: updated },
      });
    } else {
      bumpDataVersion_();
    }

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
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const pSheet = ss.getSheetByName(SHEETS.PESERTA);
    const lastRow = pSheet.getLastRow();
    if (lastRow < 2) return { ok: true, data: { updated: 0, skippedNonAktif: 0 } };

    const COLS = 32;
    const pMatrix = pSheet.getRange(2, 1, lastRow - 1, Math.max(pSheet.getLastColumn(), COLS)).getValues().map(function(r) { return padMatrixRow_(r, COLS); });
    const indexMap = {};
    for (let i = 0; i < pMatrix.length; i++) {
      const k = normalizeNoPeserta_(pMatrix[i][1]);
      if (k) indexMap[k] = i;
    }

    let updated = 0;
    let skippedNonAktif = 0;

    for (let idx = 0; idx < rows.length; idx++) {
      const item = rows[idx];
      const norm = normalizeNoPeserta_(item.noAkun || '');
      if (!norm) continue;
      const rowPos = indexMap[norm];
      if (rowPos === undefined) continue;
      const target = pMatrix[rowPos];
      const statusAktif = String(target[20] || 'Aktif').toLowerCase();
      if (statusAktif === 'non-aktif') {
        skippedNonAktif++;
        continue;
      }
      if (item.kelas !== undefined) target[19] = safeSheetText_(item.kelas);
      if (item.waliKelas !== undefined) target[25] = safeSheetText_(item.waliKelas);
      if (item.waWaliKelas !== undefined) target[26] = "'" + cleanNoPeserta_(item.waWaliKelas);
      if (item.linkGrupWa !== undefined) target[27] = safeSheetText_(item.linkGrupWa);
      if (item.verifikatorLinieritas !== undefined) target[29] = safeSheetText_(item.verifikatorLinieritas);
      if (item.verifikatorUkin !== undefined) target[30] = safeSheetText_(item.verifikatorUkin);
      if (item.verifikatorRpl !== undefined) target[31] = safeSheetText_(item.verifikatorRpl);
      updated++;
    }

    if (updated > 0) {
      pSheet.getRange(2, 1, pMatrix.length, COLS).setValues(pMatrix);
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role,
        actorId: session.userId,
        actorName: session.nama,
        targetSheet: SHEETS.PESERTA,
        actionType: 'PLOTTING_BATCH',
        summary: 'Import Plotting Batch (Aktif only): ' + updated + ' diperbarui, ' + skippedNonAktif + ' Non-Aktif dilewati' + (payload.totalRows ? ' (Total ' + payload.totalRows + ' baris)' : ''),
        afterData: { updated: updated, skippedNonAktif: skippedNonAktif },
      });
    } else {
      bumpDataVersion_();
    }

    return { ok: true, data: { updated: updated, skippedNonAktif: skippedNonAktif } };
  } finally {
    lock.releaseLock();
  }
}
