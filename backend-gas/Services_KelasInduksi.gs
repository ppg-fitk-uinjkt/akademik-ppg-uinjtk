/**
 * ============================================================================
 *  SERVICES KELAS INDUKSI — Plotting Kelas & Pengampu Induksi Peserta Aktif
 *  Tanpa fitur Live Konfirmasi Walas; hanya Monitoring, Plotting, & Live Peserta.
 * ============================================================================
 */

function getKelasInduksiHeaders_() {
  return [
    'No_Akun', 'NIM', 'Nama', 'Kelas_Induksi', 'Dosen_Induksi',
    'WA_Dosen', 'Link_Grup_WA', 'Status_Grup_WA', 'Updated_At', 'Updated_By',
    'Bidang_Studi', 'Kelas', 'Wali_Kelas'
  ];
}

function ensureKelasInduksiSheet_(ss) {
  return ensureSheet_(ss, SHEETS.KELAS_INDUKSI, getKelasInduksiHeaders_());
}

function getKelasInduksiMap_(ss) {
  const sheet = ss.getSheetByName(SHEETS.KELAS_INDUKSI);
  const map = {};
  if (!sheet || sheet.getLastRow() < 2) return map;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 10).getValues();
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const norm = normalizeNoPeserta_(r[0]);
    if (!norm) continue;
    map[norm] = {
      rowIdx: i + 2,
      noAkun: cleanNoPeserta_(r[0]),
      nim: String(r[1] || ''),
      nama: String(r[2] || ''),
      kelasInduksi: String(r[3] || ''),
      dosenInduksi: String(r[4] || ''),
      waDosen: String(r[5] || ''),
      linkGrup: String(r[6] || ''),
      statusGrup: String(r[7] || 'BELUM MASUK GRUP'),
      updatedAt: r[8] ? String(r[8]) : '',
      updatedBy: String(r[9] || ''),
    };
  }
  return map;
}

function handleGetInduksiMhs_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, false);
  const ss = getMasterSpreadsheet_();
  const peserta = findPesertaByNoAkun_(ss, noAkun);
  if (!peserta) return { ok: false, message: 'Data peserta tidak ditemukan.' };
  if (peserta.statusAktif === 'Non-Aktif' && session.role === 'user') {
    return { ok: false, message: 'Akun Anda berstatus Non-Aktif.' };
  }

  const induksiMap = getKelasInduksiMap_(ss);
  const rec = induksiMap[normalizeNoPeserta_(noAkun)] || {};
  const lapor = getExistingLaporDataByAkun_(noAkun);

  return {
    ok: true,
    data: {
      noAkun: peserta.noAkun,
      nim: rec.nim || peserta.nim || '',
      nama: (lapor && lapor.namaLengkap) ? lapor.namaLengkap : peserta.nama,
      bidang: peserta.mapel,
      kelasInduksi: rec.kelasInduksi || 'BELUM DIPLOT',
      dosenInduksi: rec.dosenInduksi || 'BELUM DITENTUKAN',
      waDosen: rec.waDosen || '',
      linkGrup: rec.linkGrup || '',
      statusGrup: rec.statusGrup || 'BELUM MASUK GRUP',
      updatedAt: rec.updatedAt || '',
    },
  };
}

function handleUpdateInduksiMhsStatus_(session, payload) {
  const noAkun = resolveTargetNoAkun_(session, payload, true);
  const newStatus = String(payload && payload.status || 'SUDAH MASUK GRUP').trim().toUpperCase();
  const allowed = ['BELUM MASUK GRUP', 'SUDAH MASUK GRUP', 'PROSES PENGAJUAN'];
  if (allowed.indexOf(newStatus) === -1) {
    return { ok: false, message: 'Status grup Kelas Induksi tidak valid.' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureKelasInduksiSheet_(ss);
    const peserta = findPesertaByNoAkun_(ss, noAkun);
    if (!peserta) return { ok: false, message: 'Peserta tidak ditemukan.' };

    const induksiMap = getKelasInduksiMap_(ss);
    const existing = induksiMap[normalizeNoPeserta_(noAkun)];
    const snapInd = resolvePesertaIdentitySnapshot_(ss, noAkun, peserta.nama);
    const nowWib = nowWibText_();

    if (existing) {
      sheet.getRange(existing.rowIdx, 8, 1, 6).setValues([[
        newStatus, nowWib, safeSheetText_(session.nama),
        safeSheetText_(snapInd.bidangStudi || '-'),
        safeSheetText_(snapInd.kelas || '-'),
        safeSheetText_(snapInd.waliKelas || '-')
      ]]);
    } else {
      sheet.appendRow([
        "'" + cleanNoPeserta_(noAkun),
        "'" + (snapInd.nim || '-'),
        safeSheetText_(snapInd.namaLengkap || peserta.nama),
        'BELUM DIPLOT',
        'BELUM DITENTUKAN',
        '',
        '',
        newStatus,
        nowWib,
        safeSheetText_(session.nama),
        safeSheetText_(snapInd.bidangStudi || '-'),
        safeSheetText_(snapInd.kelas || '-'),
        safeSheetText_(snapInd.waliKelas || '-'),
      ]);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: peserta.nama,
      targetSheet: SHEETS.KELAS_INDUKSI,
      actionType: 'UPDATE',
      summary: 'Peserta mengubah status grup WA Kelas Induksi -> ' + newStatus,
      afterData: { statusGrup: newStatus },
    });

    bumpDataVersion_();
    return { ok: true, data: { status: newStatus } };
  } finally {
    lock.releaseLock();
  }
}

function handleGetInduksiResume_(session) {
  if (
    session.role !== 'admin' &&
    session.role !== 'wali_kelas' &&
    !hasPermission_(session, 'lihat_monitoring') &&
    !hasPermission_(session, 'lihat_kelas_induksi') &&
    !hasPermission_(session, 'lihat_data_umum') &&
    !hasPermission_(session, 'lihat_data_kelas')
  ) {
    return { ok: false, message: 'Akses ditolak.' };
  }

  const ss = getMasterSpreadsheet_();
  const pesertaList = getPesertaSummaryList_(ss, session, true);
  const induksiMap = getKelasInduksiMap_(ss);

  const grouped = {};
  const joinedRows = [];

  pesertaList.forEach(function(p) {
    if (p.statusAktif === 'Non-Aktif') return;
    const rec = induksiMap[normalizeNoPeserta_(p.noAkun)] || {};
    const kelasInduksi = rec.kelasInduksi || 'BELUM DIPLOT';
    const dosenInduksi = rec.dosenInduksi || 'Belum Diplot';
    const waDosen = rec.waDosen || '';
    const linkGrup = rec.linkGrup || '';
    const statusGrup = rec.statusGrup || 'BELUM MASUK GRUP';
    const ld = p.laporDiri || {};

    joinedRows.push({
      noAkun: p.noAkun,
      nim: rec.nim || p.nim || '',
      nama: p.nama,
      mapel: p.mapel || '',
      kelasReguler: p.kelas || '',
      kelasInduksi: kelasInduksi,
      dosenInduksi: dosenInduksi,
      waDosen: waDosen,
      linkGrup: linkGrup,
      statusGrup: statusGrup,
      provinsiTugas: ld.sat_prov_nama || p.provinsiTugas || p.provinsi || '',
      kabupatenTugas: ld.sat_kab_nama || p.kabupatenTugas || p.kabupaten || '',
      noPribadi: ld.whatsapp || p.telp || '',
      noDarurat: ld.kontakDarurat || '',
      statusDarurat: ld.hubDarurat || '',
    });

    if (!grouped[kelasInduksi]) {
      grouped[kelasInduksi] = {
        kelas: kelasInduksi,
        dosen: dosenInduksi,
        waDosen: waDosen,
        linkGrup: linkGrup,
        total: 0,
        sudah: 0,
        proses: 0,
        belum: 0,
      };
    }
    const g = grouped[kelasInduksi];
    if (!g.linkGrup && linkGrup) g.linkGrup = linkGrup;
    if ((!g.dosen || g.dosen === 'Belum Diplot') && dosenInduksi) g.dosen = dosenInduksi;
    if (!g.waDosen && waDosen) g.waDosen = waDosen;
    g.total++;
    if (statusGrup === 'SUDAH MASUK GRUP') g.sudah++;
    else if (statusGrup === 'PROSES PENGAJUAN') g.proses++;
    else g.belum++;
  });

  const resume = Object.keys(grouped).sort().map(function(k) { return grouped[k]; });
  return {
    ok: true,
    data: {
      resume: resume,
      rows: joinedRows,
    },
  };
}

function handleUpdateInduksiGroupLink_(session, payload) {
  if (session.role !== 'admin') {
    return { ok: false, message: 'Hanya Admin yang dapat memperbarui link grup Kelas Induksi.' };
  }
  const kelasInduksi = String(payload && payload.kelasInduksi || '').trim();
  const dosenInduksi = String(payload && payload.dosenInduksi || '').trim();
  const waDosen = cleanNoPeserta_(payload && payload.waDosen || '');
  const linkGrup = String(payload && payload.linkGrup || '').trim();
  if (!kelasInduksi) return { ok: false, message: 'Nama Kelas Induksi wajib diisi.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureKelasInduksiSheet_(ss);
    if (sheet.getLastRow() < 2) return { ok: true, data: { updated: 0 } };
    const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 10).getValues();
    let updated = 0;
    const now = new Date();
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][3] || '').trim() === kelasInduksi) {
        if (dosenInduksi) rows[i][4] = safeSheetText_(dosenInduksi);
        if (waDosen !== undefined && payload.waDosen !== undefined) rows[i][5] = waDosen ? "'" + waDosen : '';
        if (payload.linkGrup !== undefined) rows[i][6] = safeSheetText_(linkGrup);
        rows[i][8] = now;
        rows[i][9] = safeSheetText_(session.nama);
        updated++;
      }
    }
    if (updated > 0) {
      sheet.getRange(2, 1, rows.length, 10).setValues(rows);
      appendAuditLog_({
        actorRole: session.role,
        actorId: session.userId,
        actorName: session.nama,
        targetSheet: SHEETS.KELAS_INDUKSI,
        actionType: 'UPDATE',
        summary: 'Update Info/Link Grup Kelas Induksi ' + kelasInduksi + ' (' + updated + ' peserta)',
      });
      bumpDataVersion_();
    }
    return { ok: true, data: { updated: updated } };
  } finally {
    lock.releaseLock();
  }
}

function handleImportInduksiBatch_(session, payload) {
  if (session.role !== 'admin') {
    return { ok: false, message: 'Hanya Admin yang dapat mengimpor plotting Kelas Induksi.' };
  }
  const rowsInput = Array.isArray(payload && payload.rows) ? payload.rows : [];
  if (!rowsInput.length) return { ok: false, message: 'Data import kosong.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureKelasInduksiSheet_(ss);
    const pesertaSheet = ss.getSheetByName(SHEETS.PESERTA);
    const pesertaByAkun = {};
    if (pesertaSheet && pesertaSheet.getLastRow() >= 2) {
      const pRows = pesertaSheet.getRange(2, 1, pesertaSheet.getLastRow() - 1, 21).getValues();
      pRows.forEach(function(r) {
        const k = normalizeNoPeserta_(r[1]);
        if (k) {
          pesertaByAkun[k] = {
            noAkun: cleanNoPeserta_(r[1]),
            nim: cleanNoPeserta_(r[2]),
            nama: String(r[3] || ''),
            statusAktif: String(r[20] || 'Aktif').trim(),
          };
        }
      });
    }

    const existingRows = sheet.getLastRow() >= 2
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 10).getValues()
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
      const master = pesertaByAkun[norm];
      if (master && master.statusAktif.toLowerCase() === 'non-aktif') {
        skipped++;
        return;
      }
      const kelasInduksi = String(item.kelasInduksi || item.kelas || '').trim();
      const dosenInduksi = String(item.dosenInduksi || item.waliKelas || '').trim();
      const waDosen = cleanNoPeserta_(item.waDosen || item.waWaliKelas || '');
      const linkGrup = String(item.linkGrup || item.linkGrupWa || '').trim();
      const statusGrup = String(item.statusGrup || '').trim().toUpperCase();

      if (indexByNorm[norm] !== undefined) {
        const pos = indexByNorm[norm];
        const row = pos < existingRows.length ? existingRows[pos] : newRows[pos - existingRows.length];
        if (kelasInduksi) row[3] = safeSheetText_(kelasInduksi);
        if (dosenInduksi) row[4] = safeSheetText_(dosenInduksi);
        if (waDosen) row[5] = "'" + waDosen;
        if (linkGrup) row[6] = safeSheetText_(linkGrup);
        if (statusGrup) row[7] = safeSheetText_(statusGrup);
        row[8] = now;
        row[9] = safeSheetText_(session.nama);
        if (pos < existingRows.length) updated++;
      } else if (master) {
        const row = [
          "'" + master.noAkun,
          master.nim ? "'" + master.nim : "'-",
          safeSheetText_(master.nama || item.nama || '-'),
          safeSheetText_(kelasInduksi || 'BELUM DIPLOT'),
          safeSheetText_(dosenInduksi || 'BELUM DITENTUKAN'),
          waDosen ? "'" + waDosen : '',
          safeSheetText_(linkGrup || ''),
          safeSheetText_(statusGrup || 'BELUM MASUK GRUP'),
          nowWibText_(),
          safeSheetText_(session.nama),
          '-',
          '-',
          '-',
        ];
        newRows.push(row);
        indexByNorm[norm] = existingRows.length + newRows.length - 1;
        inserted++;
      } else {
        skipped++;
      }
    });

    if (existingRows.length > 0 && updated > 0) {
      sheet.getRange(2, 1, existingRows.length, 10).setValues(existingRows);
    }
    if (newRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, 13).setValues(newRows);
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      appendAuditLog_({
        actorRole: session.role,
        actorId: session.userId,
        actorName: session.nama,
        targetSheet: SHEETS.KELAS_INDUKSI,
        actionType: 'INDUKSI_IMPORT',
        summary: 'Import Plotting Kelas Induksi: ' + inserted + ' baru, ' + updated + ' diperbarui, ' + skipped + ' dilewati.',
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
