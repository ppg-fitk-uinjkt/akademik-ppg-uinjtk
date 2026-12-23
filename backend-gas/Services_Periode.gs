/**
 * ============================================================================
 *  SERVICES PERIODE AKADEMIK — Pengaturan Periode, Arsip Drive, & Multi-Backup
 * ============================================================================
 */

function getPeriodsMasterHeaders_() {
  return [
    'Period_ID', 'Nama_Periode', 'Tahun', 'Keterangan', 'Status',
    'Created_At', 'Archived_At', 'Snapshot_File_Id', 'Backup_Info', 'Counts_JSON'
  ];
}

function ensurePeriodsSheet_(ss) {
  return ensureSheet_(ss, SHEETS.PERIODS || 'Periods_Master', getPeriodsMasterHeaders_());
}

function getActivePeriodMeta_() {
  const settings = getSystemSettingsMap_();
  const id = String(settings.Active_Period_ID || '').trim() || 'PER-1';
  const nama = String(settings.Active_Period_Name || settings.namaBatch || 'PPG Daljab Batch 1 Tahun 2026').trim();
  const tahun = String(settings.Active_Period_Year || new Date().getFullYear()).trim();
  const keterangan = String(settings.Active_Period_Keterangan || 'Periode aktif portal').trim();
  const createdAt = String(settings.Active_Period_Created_At || new Date().toISOString()).trim();
  return {
    periodId: id,
    namaPeriode: nama,
    tahun: tahun,
    keterangan: keterangan,
    status: 'Aktif',
    createdAt: createdAt,
  };
}

function listArchivedPeriodsFromSheet_(ss) {
  const pSheet = ss.getSheetByName(SHEETS.PERIODS || 'Periods_Master');
  if (!pSheet || pSheet.getLastRow() < 2) return [];
  const rows = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, 10).getValues();
  const list = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const pid = String(r[0] || '').trim();
    if (!pid) continue;
    list.push({
      periodId: pid,
      namaPeriode: String(r[1] || ''),
      tahun: String(r[2] || ''),
      keterangan: String(r[3] || ''),
      status: String(r[4] || 'Arsip'),
      createdAt: r[5] instanceof Date ? r[5].toISOString() : String(r[5] || ''),
      archivedAt: r[6] instanceof Date ? r[6].toISOString() : String(r[6] || ''),
      snapshotFileId: String(r[7] || ''),
      backupInfo: String(r[8] || ''),
      counts: tryParseJsonSafe_(r[9]) || {},
    });
  }
  return list.reverse();
}

function handleListPeriods_(session) {
  if (!session || session.role !== 'admin') {
    return { ok: false, message: 'Akses ditolak. Fitur Periode hanya untuk Admin.' };
  }
  const ss = getMasterSpreadsheet_();
  ensurePeriodsSheet_(ss);
  return {
    ok: true,
    data: {
      activePeriod: getActivePeriodMeta_(),
      periods: listArchivedPeriodsFromSheet_(ss),
    },
  };
}

function buildActivePeriodSnapshotPackage_(session) {
  const ss = getMasterSpreadsheet_();
  const activeMeta = getActivePeriodMeta_();
  const monRes = handleGetMonitoring_(session, {});
  const verRes = handleListVerifikasiAdmin_(session, {});
  const logRes = handleGetAuditLogs_(session, {});
  const backupRes = handleExportBackup_(session);
  const monData = monRes && monRes.ok ? monRes.data : { peserta: [], moduls: [], settings: {}, staff: [] };
  const verRecords = verRes && verRes.ok && verRes.data ? (verRes.data.records || []) : [];
  const logs = logRes && logRes.ok ? (logRes.data || []) : [];
  const counts = backupRes && backupRes.ok && backupRes.data ? (backupRes.data.counts || {}) : {};

  return {
    meta: activeMeta,
    counts: counts,
    peserta: monData.peserta || [],
    moduls: monData.moduls || [],
    settings: monData.settings || {},
    staff: monData.staff || [],
    verifikasiRecords: verRecords,
    logUpdate: logs,
    sheetsSnapshot: backupRes && backupRes.ok && backupRes.data && backupRes.data.snapshot
      ? backupRes.data.snapshot.sheetsSnapshot
      : null,
  };
}

function loadArchivedPeriodSnapshot_(periodId) {
  const ss = getMasterSpreadsheet_();
  const archived = listArchivedPeriodsFromSheet_(ss);
  const match = archived.find(function(p) { return p.periodId === periodId; });
  if (!match || !match.snapshotFileId) return null;
  try {
    const file = DriveApp.getFileById(match.snapshotFileId);
    const parsed = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
    parsed.meta = match;
    return parsed;
  } catch (err) {
    return null;
  }
}

function handleExportMultiPeriodBackup_(session, payload) {
  if (!session || session.role !== 'admin') {
    return { ok: false, message: 'Akses ditolak. Hanya Admin yang dapat membackup periode.' };
  }
  const activeMeta = getActivePeriodMeta_();
  const requestedIds = Array.isArray(payload && payload.periodIds) && payload.periodIds.length
    ? payload.periodIds.map(function(id) { return String(id || '').trim(); }).filter(Boolean)
    : [activeMeta.periodId];

  const ss = getMasterSpreadsheet_();
  const archivedList = listArchivedPeriodsFromSheet_(ss);
  const outPeriods = [];

  requestedIds.forEach(function(pid) {
    if (pid === activeMeta.periodId) {
      outPeriods.push(buildActivePeriodSnapshotPackage_(session));
    } else {
      const snap = loadArchivedPeriodSnapshot_(pid);
      if (snap) {
        outPeriods.push(snap);
      } else {
        const meta = archivedList.find(function(a) { return a.periodId === pid; });
        if (meta) outPeriods.push({ meta: meta, counts: meta.counts || {}, peserta: [], logUpdate: [] });
      }
    }
  });

  return {
    ok: true,
    data: {
      exportedAt: new Date().toISOString(),
      portalVersion: '2.0',
      periodsCount: outPeriods.length,
      periods: outPeriods,
    },
  };
}

function handleCreatePeriod_(session, payload) {
  if (!session || session.role !== 'admin') {
    return { ok: false, message: 'Akses ditolak. Hanya Admin yang dapat membuat periode baru.' };
  }
  const namaPeriode = String(payload && payload.namaPeriode || '').trim();
  const tahun = String(payload && payload.tahun || new Date().getFullYear()).trim();
  const keterangan = String(payload && payload.keterangan || '').trim();
  const backupFileName = String(payload && payload.backupFileName || '').trim();
  const backedUpPeriodIds = Array.isArray(payload && payload.backedUpPeriodIds) ? payload.backedUpPeriodIds : [];

  if (!namaPeriode) {
    return { ok: false, message: 'Nama periode baru wajib diisi.' };
  }
  if (!backupFileName || backedUpPeriodIds.length === 0) {
    return {
      ok: false,
      message: 'Syarat pembuatan periode baru: wajib memilih dan mengunduh file backup periode terlebih dahulu.',
    };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const pSheet = ensurePeriodsSheet_(ss);
    const prevMeta = getActivePeriodMeta_();
    const prevSnapshot = buildActivePeriodSnapshotPackage_(session);

    const folder = getOrCreateSubfolder_('Arsip_Periode_PPG');
    const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd_HHmmss');
    const safeName = prevMeta.namaPeriode.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40);
    const driveFileName = prevMeta.periodId + '_' + safeName + '_' + stamp + '.json';
    const createdFile = folder.createFile(driveFileName, JSON.stringify(prevSnapshot), MimeType.PLAIN_TEXT);
    const snapshotFileId = createdFile.getId();

    const now = new Date();
    pSheet.appendRow([
      prevMeta.periodId,
      safeSheetText_(prevMeta.namaPeriode),
      safeSheetText_(prevMeta.tahun),
      safeSheetText_(prevMeta.keterangan || ''),
      'Arsip',
      prevMeta.createdAt || now,
      now,
      snapshotFileId,
      safeSheetText_('Backup sebelum ' + namaPeriode + ': ' + backupFileName),
      JSON.stringify(prevSnapshot.counts || {}),
    ]);

    // Kosongkan sheet operasional untuk periode baru (pertahankan Staff, Modul_Config, Settings, Rubrik, Master Linieritas)
    const clearRowsOnly = function(sheetName) {
      const sh = ss.getSheetByName(sheetName);
      if (sh && sh.getLastRow() > 1) {
        sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
      }
    };
    clearRowsOnly(SHEETS.PESERTA);
    clearRowsOnly(SHEETS.LAPOR_DIRI);
    clearRowsOnly(SHEETS.VERIFIKASI_LAPOR_DIRI);
    clearRowsOnly(SHEETS.RPL);
    clearRowsOnly(SHEETS.NILAI_RPL);
    clearRowsOnly(SHEETS.PRA_UKIN);
    clearRowsOnly(SHEETS.KELAS_INDUKSI);
    clearRowsOnly(SHEETS.SERTIFIKAT_PENDIDIK);
    clearRowsOnly(SHEETS.DISTRIBUSI_SERDIK);
    clearRowsOnly(SHEETS.LOG_UPDATE);

    const newPeriodId = 'PER-' + Date.now();
    const newCreatedAt = now.toISOString();
    handleUpdateSystemSettings_(session, {
      settings: {
        Active_Period_ID: newPeriodId,
        Active_Period_Name: namaPeriode,
        Active_Period_Year: tahun,
        Active_Period_Keterangan: keterangan || ('Periode akademik ' + namaPeriode),
        Active_Period_Created_At: newCreatedAt,
        namaBatch: namaPeriode,
      },
    });

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: SHEETS.PERIODS || 'Periods_Master',
      actionType: 'CREATE_PERIOD',
      summary: 'Membuka Periode Baru "' + namaPeriode + '" (Arsip periode sebelumnya: ' + prevMeta.namaPeriode + ')',
      afterData: {
        newPeriodId: newPeriodId,
        archivedPeriodId: prevMeta.periodId,
        backupFileName: backupFileName,
        backedUpCount: backedUpPeriodIds.length,
      },
    });

    bumpDataVersion_();

    return {
      ok: true,
      data: {
        activePeriod: getActivePeriodMeta_(),
        periods: listArchivedPeriodsFromSheet_(ss),
      },
    };
  } finally {
    lock.releaseLock();
  }
}

// ==================== ROUTING MODE ARSIP PERIODE (READ-ONLY) ====================

function handleGetArchivedMonitoring_(session, periodId) {
  const snap = loadArchivedPeriodSnapshot_(periodId);
  if (!snap) return { ok: false, message: 'Snapshot arsip periode tidak ditemukan di Drive.' };
  return {
    ok: true,
    data: {
      unchanged: false,
      version: 'ARCHIVE-' + periodId,
      isArchivedPeriod: true,
      periodMeta: snap.meta || {},
      peserta: snap.peserta || [],
      moduls: snap.moduls || getModulConfigList_(),
      settings: snap.settings || getSystemSettingsMap_(),
      staff: snap.staff || [],
    },
  };
}

function handleGetArchivedVerifikasiList_(session, periodId) {
  const snap = loadArchivedPeriodSnapshot_(periodId);
  if (!snap) return { ok: false, message: 'Snapshot arsip periode tidak ditemukan.' };
  return {
    ok: true,
    data: {
      published: true,
      juknisUrl: JUKNIS_VERIF_URL,
      records: snap.verifikasiRecords || [],
    },
  };
}

function handleGetArchivedRplList_(session, periodId) {
  const snap = loadArchivedPeriodSnapshot_(periodId);
  if (!snap) return { ok: false, message: 'Snapshot arsip periode tidak ditemukan.' };
  const list = [];
  (snap.peserta || []).forEach(function(p) {
    if (p.rpl && p.rpl.filled) {
      list.push({
        noAkun: p.noAkun,
        nama: p.nama,
        kelas: p.kelas,
        mapel: p.mapel,
        verifikatorRpl: p.verifikatorRpl || '',
        rpl: p.rpl,
        assessment: p.rpl.assessment || null,
      });
    }
  });
  return { ok: true, data: list };
}

function handleGetArchivedKelasResume_(session, periodId) {
  const snap = loadArchivedPeriodSnapshot_(periodId);
  if (!snap) return { ok: false, message: 'Snapshot arsip periode tidak ditemukan.' };
  const byKelas = {};
  (snap.peserta || []).forEach(function(p) {
    if (String(p.statusAktif || 'Aktif').toLowerCase() === 'non-aktif') return;
    const k = p.kelas || 'Belum Diplot';
    if (!byKelas[k]) {
      byKelas[k] = {
        kelas: k,
        dosen: p.waliKelas || '-',
        waDosen: p.waWaliKelas || '-',
        linkGrup: p.linkGrupWa || '',
        total: 0,
        sudahGrup: 0,
        belumGrup: 0,
      };
    }
    byKelas[k].total++;
    if (p.statusGrupWa === 'Sudah Masuk') byKelas[k].sudahGrup++;
    else byKelas[k].belumGrup++;
  });
  return { ok: true, data: Object.keys(byKelas).sort().map(function(k) { return byKelas[k]; }) };
}

function handleGetArchivedAuditLogs_(session, periodId) {
  const snap = loadArchivedPeriodSnapshot_(periodId);
  if (!snap) return { ok: false, message: 'Snapshot arsip periode tidak ditemukan.' };
  return { ok: true, data: snap.logUpdate || [] };
}

function handleGetArchivedExportBackup_(session, periodId) {
  const snap = loadArchivedPeriodSnapshot_(periodId);
  if (!snap) return { ok: false, message: 'Snapshot arsip periode tidak ditemukan.' };
  return {
    ok: true,
    data: {
      counts: snap.counts || {},
      snapshot: snap,
    },
  };
}
