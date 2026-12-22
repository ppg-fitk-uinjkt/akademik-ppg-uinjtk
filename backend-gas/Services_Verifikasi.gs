/**
 * ============================================================================
 *  SERVICES HASIL VERIFIKASI LAPOR DIRI
 *  Migrasi dari Hasil Verifikasi Lapor Diri/Code.gs (Result.html & Index.html)
 * ============================================================================
 */

const JUKNIS_VERIF_URL = 'https://drive.google.com/file/d/1gZKpj8VJGP8r1JcDZgPUzAxkWLbnYhiZ/view?usp=sharing';

function isVerifikasiPublished_() {
  const moduls = getModulConfigList_();
  const mod = moduls.find(function(m) { return m.moduleKey === 'verifikasi-lapor-diri'; });
  if (!mod) return true;
  return String(mod.statusLayanan || 'Buka').toLowerCase() === 'buka';
}

function getVerifikasiMap_() {
  const ss = getMasterSpreadsheet_();
  const sheet = ensureSheet_(ss, SHEETS.VERIFIKASI_LAPOR_DIRI, [
    'No_Akun', 'Linearity_Status', 'Linearity_Reason', 'Updated_At', 'Updated_By'
  ]);
  const map = {};
  if (sheet.getLastRow() < 2) return map;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(sheet.getLastColumn(), 5)).getValues();
  const isLegacyLayout = sheet.getLastColumn() >= 11 && String(sheet.getRange(1, 4).getValue()) === 'FullName_Status';
  rows.forEach(function(r, idx) {
    const akun = cleanNoPeserta_(r[0]);
    if (!akun) return;
    map[akun] = {
      rowIdx: idx + 2,
      linearity: { status: String(r[1] || ''), reason: String(r[2] || '') },
      updatedAt: isLegacyLayout
        ? (r[9] instanceof Date ? r[9].toISOString() : String(r[9] || ''))
        : (r[3] instanceof Date ? r[3].toISOString() : String(r[3] || '')),
      updatedBy: isLegacyLayout ? String(r[10] || '') : String(r[4] || ''),
    };
  });
  return map;
}

function deriveOverallVerifStatus_(v) {
  if (!v || !v.linearity) return { status: '', reason: '' };
  if (v.linearity.status === 'Tidak Sesuai') {
    return { status: 'Tidak Sesuai', reason: v.linearity.reason || 'Program studi S1 tidak linier.' };
  }
  if (v.linearity.status === 'Sesuai') {
    return { status: 'Sesuai', reason: '' };
  }
  return { status: '', reason: '' };
}

function handleGetVerifikasiResult_(session, payload) {
  const targetAkun = resolveTargetNoAkun_(session, payload, false);
  const ss = getMasterSpreadsheet_();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const pRowIdx = findUniqueNoPesertaRow_(pSheet, targetAkun);
  const pRow = pRowIdx !== -1 ? pSheet.getRange(pRowIdx, 1, 1, Math.max(pSheet.getLastColumn(), 29)).getValues()[0] : null;
  const lapor = getExistingLaporDataByAkun_(targetAkun);
  const verifMap = getVerifikasiMap_();
  const v = verifMap[targetAkun] || null;
  const derived = deriveOverallVerifStatus_(v);

  if (!lapor) {
    return {
      ok: true,
      data: {
        published: isVerifikasiPublished_(),
        found: false,
        account: targetAkun,
        juknisUrl: JUKNIS_VERIF_URL,
      },
    };
  }

  return {
    ok: true,
    data: {
      published: isVerifikasiPublished_(),
      found: true,
      account: targetAkun,
      fullName: lapor.namaIjazahS1 || (pRow ? String(pRow[3] || '-') : '-'),
      bachelorInstitution: lapor.s1Univ || '-',
      bachelorProgram: lapor.s1Prodi || '-',
      studyField: pRow ? String(pRow[7] || '-') : '-',
      diplomaUrl: lapor.ijazahS1 || '',
      ktpUrl: lapor.ktp || '',
      resultStatus: derived.status,
      resultReason: derived.reason,
      components: v,
      juknisUrl: JUKNIS_VERIF_URL,
    },
  };
}

function matchesScopeBidang_(session, studyField) {
  if (!session || session.role === 'admin') return true;
  const scope = String(session.scopeBidang || 'ALL').trim();
  if (!scope || scope.toUpperCase() === 'ALL') return true;
  const allowed = scope.split(',').map(function(s) { return s.trim().toLowerCase(); }).filter(Boolean);
  return allowed.indexOf(String(studyField || '').trim().toLowerCase()) !== -1;
}

function handleListVerifikasiAdmin_(session, payload) {
  if (!hasPermission_(session, 'verifikasi_lapor_diri')) {
    return { ok: false, message: 'Akses ditolak. Diperlukan izin Verifikasi Linieritas dari Admin.' };
  }
  const ss = getMasterSpreadsheet_();
  const tz = ss.getSpreadsheetTimeZone();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  const verifMap = getVerifikasiMap_();

  const laporMap = {};
  if (lSheet && lSheet.getLastRow() >= 2) {
    const lRows = lSheet.getRange(2, 1, lSheet.getLastRow() - 1, Math.max(lSheet.getLastColumn(), 70)).getValues();
    lRows.forEach(function(r) {
      const akun = cleanNoPeserta_(r[1]);
      if (!akun) return;
      const s1UnivVal = String(r[47] || '');
      const s1ProdiVal = String(r[48] || '');
      laporMap[akun] = {
        namaIjazah: String(r[3] || ''),
        tempatLahir: String(r[4] || ''),
        tanggalLahir: formatDateForInput_(r[5], tz),
        provinsiLms: String(r[23] || r[22] || '').toUpperCase(),
        kotaLms: String(r[25] || r[24] || '').toUpperCase(),
        tmtMengajar: formatDateForInput_(r[45], tz),
        ptS1: s1UnivVal,
        prodiS1: s1ProdiVal,
        tanggalLulusS1: formatDateForInput_(r[49], tz),
        nomorIjazahS1: String(r[50] || ''),
        s2Prodi: String(r[53] || ''),
        fileIjazahS1: String(r[57] || ''),
        fileKtp: String(r[63] || ''),
        jenjangPendidikan: String(r[67] || '').trim() || (/\b(d4|d-iv|div)\b/i.test(s1ProdiVal) ? 'D4' : 'S1'),
        jenisPt: String(r[68] || '').trim() || (/\b(uin|iain|stain|ptki|ptkin|iai|stai|stais|institut agama|sekolah tinggi agama)\b/i.test(s1UnivVal) ? 'PTKI' : 'Umum'),
      };
    });
  }

  const pRows = pSheet && pSheet.getLastRow() >= 2
    ? pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 40)).getValues()
    : [];

  const records = [];
  pRows.forEach(function(r) {
    const akun = cleanNoPeserta_(r[1]);
    const kelas = String(r[19] || '');
    const studyField = String(r[7] || '');
    const plottedVerif = String(r[29] || '');
    if (session.role !== 'admin') {
      const matchPlot = plottedVerif && plottedVerif === session.userId;
      const matchScope = !plottedVerif && matchesScopeBidang_(session, studyField);
      if (!matchPlot && !matchScope) return;
    }
    const lapor = laporMap[akun];
    if (!lapor) return; // Hanya peserta yang sudah mengisi Lapor Diri
    const v = verifMap[akun] || {
      linearity: { status: '', reason: '' },
    };
    const derived = deriveOverallVerifStatus_(v);
    records.push({
      noAkun: akun,
      nim: String(r[2] || '-'),
      nama: String(r[3] || ''),
      namaIjazah: lapor.namaIjazah || String(r[3] || ''),
      studyField: String(r[7] || ''),
      kelas: kelas,
      verifikatorLinieritas: plottedVerif,
      statusAktif: String(r[20] || 'Aktif'),
      tempatLahir: lapor.tempatLahir || String(r[17] || ''),
      tanggalLahir: lapor.tanggalLahir,
      provinsiLms: lapor.provinsiLms || String(r[33] || ''),
      kotaLms: lapor.kotaLms || String(r[34] || ''),
      bachelorInstitution: lapor.ptS1,
      bachelorProgram: lapor.prodiS1,
      s2Prodi: lapor.s2Prodi,
      jenjangPendidikan: lapor.jenjangPendidikan,
      jenisPt: lapor.jenisPt,
      tmtMengajar: lapor.tmtMengajar,
      graduationDate: lapor.tanggalLulusS1,
      diplomaNumber: lapor.nomorIjazahS1,
      diplomaUrl: lapor.fileIjazahS1,
      ktpUrl: lapor.fileKtp,
      linearity: v.linearity,
      overallStatus: derived.status,
      overallReason: derived.reason,
      updatedAt: v.updatedAt || '',
      updatedBy: v.updatedBy || '',
    });
  });

  return {
    ok: true,
    data: {
      published: isVerifikasiPublished_(),
      juknisUrl: JUKNIS_VERIF_URL,
      records: records,
    },
  };
}

function handleSaveVerifikasiAdmin_(session, payload) {
  if (!hasPermission_(session, 'verifikasi_lapor_diri')) {
    return { ok: false, message: 'Akses ditolak. Diperlukan izin Verifikasi Linieritas dari Admin.' };
  }
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  if (!noAkun) return { ok: false, message: 'Nomor akun peserta wajib diisi.' };

  const ssCheck = getMasterSpreadsheet_();
  const pCheckSheet = ssCheck.getSheetByName(SHEETS.PESERTA);
  const pCheckIdx = findUniqueNoPesertaRow_(pCheckSheet, noAkun);
  if (pCheckIdx !== -1) {
    const studyField = String(pCheckSheet.getRange(pCheckIdx, 8).getValue() || '');
    const plottedVerif = String(pCheckSheet.getRange(pCheckIdx, 30).getValue() || '');
    const allowedPlot = plottedVerif && plottedVerif === session.userId;
    const allowedScope = !plottedVerif && matchesScopeBidang_(session, studyField);
    if (session.role !== 'admin' && !allowedPlot && !allowedScope) {
      return { ok: false, message: 'Peserta ini bukan bagian plot / lingkup bidang studi verifikasi Anda.' };
    }
  }

  const f = payload.linearity;
  if (!f || (f.status !== 'Sesuai' && f.status !== 'Tidak Sesuai')) {
    return { ok: false, message: 'Status Linieritas Ijazah S1 wajib dipilih (Sesuai / Tidak Sesuai).' };
  }
  if (f.status === 'Tidak Sesuai' && !String(f.reason || '').trim()) {
    return { ok: false, message: 'Alasan ketidaksesuaian linieritas wajib diisi untuk status Tidak Sesuai.' };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSheet_(ss, SHEETS.VERIFIKASI_LAPOR_DIRI, [
      'No_Akun', 'Linearity_Status', 'Linearity_Reason', 'Updated_At', 'Updated_By'
    ]);
    const verifMap = getVerifikasiMap_();
    const existing = verifMap[noAkun];
    const reasonText = safeSheetText_(f.status === 'Tidak Sesuai' ? f.reason : '');
    const rowData = ["'" + noAkun, f.status, reasonText, new Date(), session.nama];

    if (existing && existing.rowIdx) {
      sheet.getRange(existing.rowIdx, 1, 1, 5).setValues([rowData]);
    } else {
      sheet.appendRow(rowData);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: noAkun,
      targetNama: payload.nama || noAkun,
      targetSheet: SHEETS.VERIFIKASI_LAPOR_DIRI,
      actionType: 'VERIFIKASI',
      summary: 'Simpan hasil verifikasi Linieritas Ijazah S1 (' + f.status + ')',
      beforeData: existing ? { linearity: existing.linearity } : null,
      afterData: { linearity: { status: f.status, reason: reasonText } },
    });

    return { ok: true, message: 'Hasil verifikasi linieritas berhasil disimpan & dicatat di Log_Update.' };
  } finally {
    lock.releaseLock();
  }
}

function handleGetLinieritasMaster_() {
  const settings = getSystemSettingsMap_();
  const raw = settings['Linieritas_Master_JSON'];
  if (raw) {
    try {
      return { ok: true, data: JSON.parse(raw) };
    } catch {}
  }
  return { ok: true, data: null };
}

function handleSaveLinieritasMaster_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  if (!payload || !payload.master || !Array.isArray(payload.master.bidangStudi)) {
    return { ok: false, message: 'Format Master Linieritas tidak valid.' };
  }
  handleUpdateSystemSettings_(session, { settings: { Linieritas_Master_JSON: JSON.stringify(payload.master) } });
  return { ok: true, data: payload.master };
}
