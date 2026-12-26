/**
 * ============================================================================
 *  SERVICES AUTH & SSO — Login Peserta, Staf (Admin/Wali Kelas), & Bypass
 * ============================================================================
 */

function hashPassword_(plain) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(plain || ''), Utilities.Charset.UTF_8);
  return bytes.map(function(b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function createSessionToken_(claims) {
  const secret = getProp_('TOKEN_SIGNING_SECRET', 'ppg-uinjkt-default-signing-key');
  const payload = Object.assign({}, claims, {
    iat: Date.now(),
    exp: Date.now() + 8 * 60 * 60 * 1000, // 8 jam
  });
  const encoded = Utilities.base64EncodeWebSafe(JSON.stringify(payload));
  const sigBytes = Utilities.computeHmacSha256Signature(encoded, secret);
  const sig = Utilities.base64EncodeWebSafe(sigBytes);
  return encoded + '.' + sig;
}

function verifySessionToken_(token) {
  if (!token || token.indexOf('.') === -1) return null;
  try {
    const parts = token.split('.');
    const encoded = parts[0];
    const sig = parts[1];
    const secret = getProp_('TOKEN_SIGNING_SECRET', 'ppg-uinjkt-default-signing-key');
    const expectedSig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(encoded, secret));
    if (sig !== expectedSig) return null;
    const json = Utilities.newBlob(Utilities.base64DecodeWebSafe(encoded)).getDataAsString();
    const data = JSON.parse(json);
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function handlePublicBootstrap_() {
  const moduls = getModulConfigList_();
  const settings = getSystemSettingsMap_();
  const dashMod = moduls.find(function(m) { return m.moduleKey === 'dashboard'; });

  return {
    dashboardStatus: dashMod ? dashMod.statusLayanan.toLowerCase() : 'buka',
    pesanTutup: dashMod ? dashMod.pesanTutup : 'Maaf, layanan sedang ditutup.',
    settings: Object.assign({}, settings, {
      namaBatch: settings['namaBatch'] || settings['Nama_Batch'] || 'PPG Daljab Batch 1 Tahun 2026',
      portalLogoUrl: settings['portalLogoUrl'] || '',
      templatePakta: settings['templatePakta'] || settings['Template_Pakta_Integritas'] || '',
      contohFoto: settings['contohFoto'] || settings['Contoh_Pas_Foto'] || '',
      pesanSambutan: settings['pesanSambutan'] || settings['Pesan_Sambutan'] || '',
      globalClosedTitle: settings['globalClosedTitle'] || 'Portal PPG Sedang Ditutup Sementara',
      globalClosedMessage: settings['globalClosedMessage'] || 'Layanan peserta sedang dipersiapkan oleh Tim LPTK.',
      globalCountdownTarget: settings['globalCountdownTarget'] || '',
      globalCountdownLabel: settings['globalCountdownLabel'] || 'Portal Dibuka Kembali Dalam',
      rplRequireLaporDiri: settings['rplRequireLaporDiri'] || 'Ya',
      rplLockTitle: settings['rplLockTitle'] || 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu',
      rplLockMessage: settings['rplLockMessage'] || 'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.',
      juknisVerifikasiUrl: settings['juknisVerifikasiUrl'] || '',
    }),
    moduls: moduls,
  };
}

function handleLoginPeserta_(payload) {
  const moduls = getModulConfigList_();
  const dashMod = moduls.find(function(m) { return m.moduleKey === 'dashboard'; });
  if (dashMod && String(dashMod.statusLayanan || 'Buka').toLowerCase() === 'tutup') {
    return { ok: false, message: dashMod.pesanTutup || 'Portal PPG sedang ditutup sementara.' };
  }
  const username = cleanNoPeserta_(payload.username || '');
  const password = String(payload.password || '').trim();
  if (!username || !password) {
    return { ok: false, message: 'Nomor Akun dan NIK wajib diisi.' };
  }

  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.PESERTA);
  if (!sheet) return { ok: false, message: 'Sheet Data_Peserta belum tersedia.' };

  const rowIdx = findUniqueNoPesertaRow_(sheet, username);
  if (rowIdx === -1) return { ok: false, message: 'Nomor Akun atau NIK salah!' };

  const row = sheet.getRange(rowIdx, 1, 1, Math.max(sheet.getLastColumn(), 25)).getValues()[0];
  const passSheet = cleanNoPeserta_(row[13]);
  if (passSheet !== password) {
    return { ok: false, message: 'Nomor Akun atau NIK salah!' };
  }

  const rawProfile = mapPesertaRowToProfile_(row, ss.getSpreadsheetTimeZone());
  syncPesertaLoginLinearityGuard_(ss, sheet, rowIdx, rawProfile);
  const lapor = getExistingLaporDataByAkun_(rawProfile.noAkun);
  const verifId = getVerifikasiIdentitasByAkun_(ss, rawProfile.noAkun);
  const afterLapor = lapor ? applyLaporDiriToProfile_(rawProfile, lapor) : rawProfile;
  const profile = applyIdentityOverrideToProfile_(afterLapor, verifId);
  const token = createSessionToken_({
    role: 'user',
    userId: profile.noAkun,
    nama: profile.nama,
    kelas: profile.kelas,
    epoch: getSessionEpoch_(),
  });

  return {
    ok: true,
    data: {
      token: token,
      role: 'user',
      user: profile,
      bootstrap: handlePublicBootstrap_(),
    },
  };
}

function handleLoginStaff_(payload) {
  const username = String(payload.username || '').trim();
  const password = String(payload.password || '').trim();
  if (!username || !password) {
    return { ok: false, message: 'Username dan password staf wajib diisi.' };
  }

  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.STAFF);
  if (!sheet) return { ok: false, message: 'Sheet Users_Staff belum tersedia.' };

  const rows = sheet.getDataRange().getValues();
  const hashedInput = hashPassword_(password);

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[1]).trim() === username) {
      const storedPass = String(r[2]).trim();
      const matched = storedPass === hashedInput || storedPass === password;
      if (!matched) break;
      const acctStatus = String(r[6] || 'Aktif').trim().toLowerCase();
      if (acctStatus === 'belum aktivasi') {
        return { ok: false, message: 'Akun Penilai Anda belum diaktivasi oleh Admin di menu Akun & Petugas.' };
      }
      if (acctStatus !== 'aktif') {
        return { ok: false, message: 'Akun staf Anda sedang dinonaktifkan.' };
      }
      const permsRaw = r[9] ? tryParseJsonSafe_(r[9]) : null;
      const roleNormalized = String(r[4]).trim().toLowerCase(); // 'admin' | 'wali_kelas' | 'verifikator' | 'petugas'
      const modulsCheck = getModulConfigList_();
      const dashCheck = modulsCheck.find(function(m) { return m.moduleKey === 'dashboard'; });
      if (roleNormalized !== 'admin' && dashCheck && String(dashCheck.statusLayanan || 'Buka').toLowerCase() === 'tutup') {
        return { ok: false, message: dashCheck.pesanTutup || 'Portal sedang ditutup sementara. Hanya Admin yang dapat masuk melalui /admin.' };
      }
      const defaultPerms = roleNormalized === 'verifikator'
        ? ['verifikasi_lapor_diri']
        : roleNormalized === 'wali_kelas'
          ? ['lihat_monitoring', 'verifikasi_pra_ukin', 'kelola_grup_walas']
          : roleNormalized === 'petugas'
            ? ['isi_distribusi_serdik']
            : ['ALL'];
      const staff = {
        staffId: String(r[0]),
        username: String(r[1]),
        nama: String(r[3]),
        role: roleNormalized,
        kelasBinaan: String(r[5] || ''),
        statusAkun: String(r[6] || 'Aktif'),
        scopeBidang: String(r[8] || 'ALL'),
        permissions: Array.isArray(permsRaw) ? permsRaw : defaultPerms,
      };
      const token = createSessionToken_({
        role: staff.role,
        userId: staff.staffId,
        nama: staff.nama,
        kelasBinaan: staff.kelasBinaan,
        scopeBidang: staff.scopeBidang,
        permissions: staff.permissions,
        epoch: getSessionEpoch_(),
      });
      return {
        ok: true,
        data: {
          token: token,
          role: staff.role,
          user: staff,
          bootstrap: handlePublicBootstrap_(),
        },
      };
    }
  }
  return { ok: false, message: 'Username atau password staf salah!' };
}

function handleGetMe_(session) {
  const currentEpoch = getSessionEpoch_();
  if (session.role !== 'admin' && String(session.epoch || '') !== String(currentEpoch)) {
    return {
      ok: false,
      code: 'SESSION_INVALIDATED',
      message: 'Terdapat perubahan terbaru dari Admin. Silakan masuk kembali.',
    };
  }
  const ss = getMasterSpreadsheet_();
  if (session.role === 'user') {
    const sheet = ss.getSheetByName(SHEETS.PESERTA);
    const rowIdx = findUniqueNoPesertaRow_(sheet, session.userId);
    if (rowIdx === -1) return { ok: false, message: 'Peserta tidak ditemukan.' };
    const row = sheet.getRange(rowIdx, 1, 1, Math.max(sheet.getLastColumn(), 25)).getValues()[0];
    const rawProfile = mapPesertaRowToProfile_(row, ss.getSpreadsheetTimeZone());
    syncPesertaLoginLinearityGuard_(ss, sheet, rowIdx, rawProfile);
    const lapor = getExistingLaporDataByAkun_(rawProfile.noAkun);
    const verifId = getVerifikasiIdentitasByAkun_(ss, rawProfile.noAkun);
    const profile = applyIdentityOverrideToProfile_(
      lapor ? applyLaporDiriToProfile_(rawProfile, lapor) : rawProfile,
      verifId
    );
    return {
      ok: true,
      data: {
        role: 'user',
        user: profile,
        bootstrap: handlePublicBootstrap_(),
      },
    };
  }
  const sSheet = ss.getSheetByName(SHEETS.STAFF);
  if (sSheet && sSheet.getLastRow() >= 2) {
    const sRows = sSheet.getRange(2, 1, sSheet.getLastRow() - 1, Math.max(sSheet.getLastColumn(), 10)).getValues();
    for (let i = 0; i < sRows.length; i++) {
      const r = sRows[i];
      if (String(r[0]) === String(session.userId)) {
        if (String(r[6] || 'Aktif').toLowerCase() === 'non-aktif') {
          return { ok: false, message: 'Akun staf Anda sedang dinonaktifkan.' };
        }
        const permsRaw = r[9] ? tryParseJsonSafe_(r[9]) : null;
        const roleNormalized = String(r[4]).trim().toLowerCase();
        const defaultPerms = roleNormalized === 'verifikator'
          ? ['verifikasi_lapor_diri']
          : roleNormalized === 'wali_kelas'
            ? ['lihat_monitoring', 'verifikasi_pra_ukin', 'kelola_grup_walas']
            : ['ALL'];
        return {
          ok: true,
          data: {
            role: roleNormalized,
            user: {
              staffId: String(r[0]),
              username: String(r[1]),
              nama: String(r[3]),
              role: roleNormalized,
              kelasBinaan: String(r[5] || ''),
              statusAkun: String(r[6] || 'Aktif'),
              scopeBidang: String(r[8] || 'ALL'),
              permissions: Array.isArray(permsRaw) ? permsRaw : defaultPerms,
            },
            bootstrap: handlePublicBootstrap_(),
          },
        };
      }
    }
  }
  return {
    ok: true,
    data: {
      role: session.role,
      user: {
        staffId: session.userId,
        nama: session.nama,
        role: session.role,
        kelasBinaan: session.kelasBinaan || '',
        scopeBidang: session.scopeBidang || 'ALL',
        permissions: session.permissions || [],
      },
      bootstrap: handlePublicBootstrap_(),
    },
  };
}

/**
 * BYPASS INSPECT: Admin / Wali Kelas melihat proses peserta tertentu
 * dalam mode Read-Only tanpa perlu NIK peserta. Tercatat di Log_Update.
 */
function handleBypassInspect_(session, payload) {
  if (session.role !== 'admin' && session.role !== 'wali_kelas') {
    return { ok: false, message: 'Hanya Admin atau Wali Kelas yang dapat menggunakan Bypass Preview.' };
  }
  const targetNoAkun = cleanNoPeserta_(payload.noAkun || '');
  if (!targetNoAkun) return { ok: false, message: 'Nomor akun peserta wajib diisi.' };

  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.PESERTA);
  const rowIdx = findUniqueNoPesertaRow_(sheet, targetNoAkun);
  if (rowIdx === -1) return { ok: false, message: 'Peserta tidak ditemukan.' };

  const row = sheet.getRange(rowIdx, 1, 1, Math.max(sheet.getLastColumn(), 25)).getValues()[0];
  const rawProfile = mapPesertaRowToProfile_(row, ss.getSpreadsheetTimeZone());
  const laporBypass = getExistingLaporDataByAkun_(rawProfile.noAkun);
  const verifIdBypass = getVerifikasiIdentitasByAkun_(ss, rawProfile.noAkun);
  const profile = applyIdentityOverrideToProfile_(
    laporBypass ? applyLaporDiriToProfile_(rawProfile, laporBypass) : rawProfile,
    verifIdBypass
  );

  if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && profile.kelas !== session.kelasBinaan) {
    return { ok: false, message: 'Peserta tidak berada di kelas binaan Anda.' };
  }

  appendAuditLog_({
    actorRole: session.role,
    actorId: session.userId,
    actorName: session.nama,
    targetNoAkun: profile.noAkun,
    targetNama: profile.nama,
    targetSheet: SHEETS.PESERTA,
    actionType: 'BYPASS_VIEW',
    summary: 'Membuka Bypass Preview proses peserta ' + profile.nama,
    catatan: 'Inspeksi proses peserta melalui Panel ' + session.role,
  });

  return {
    ok: true,
    data: {
      peserta: profile,
      laporDiri: getExistingLaporDataByAkun_(profile.noAkun),
      rpl: getExistingRplByAkun_(profile.noAkun),
      praUkin: getPraUkinByAkun_(profile.noAkun),
    },
  };
}

const BULAN_ID_FAST_ = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function syncPesertaLoginLinearityGuard_(ss, pSheet, rowIdx, profile) {
  if (!profile || !profile.noAkun) return;
  const lapor = getExistingLaporDataByAkun_(profile.noAkun);
  if (!lapor) return;

  const verifMap = getVerifikasiMap_();
  const v = verifMap[profile.noAkun];
  const officialStatus = v && v.linearity ? v.linearity.status : '';
  const officialReason = v && v.linearity ? v.linearity.reason : '';

  if (officialStatus === 'Sesuai') {
    if (profile.statusAktif === 'Non-Aktif' && isAutoLinearityReasonText_(profile.catatanStatus, profile.statusUpdatedBy)) {
      const now = new Date();
      const note = 'Aktif — Disahkan Sesuai pada Verifikasi Linieritas';
      pSheet.getRange(rowIdx, 21, 1, 5).setValues([['Aktif', note, '', now, v.updatedBy || 'Tim Verifikasi']]);
      profile.statusAktif = 'Aktif';
      profile.catatanStatus = note;
      profile.statusUpdatedAt = now.toISOString();
      profile.statusUpdatedBy = v.updatedBy || 'Tim Verifikasi';
    }
    return;
  }

  if (officialStatus === 'Tidak Sesuai') {
    if (profile.statusAktif !== 'Non-Aktif') {
      const now = new Date();
      const note = 'Tidak Linier — ' + (officialReason || 'Program studi S1 tidak linier.');
      pSheet.getRange(rowIdx, 21, 1, 5).setValues([['Non-Aktif', safeSheetText_(note), profile.linkBuktiStatus || '', now, v.updatedBy || 'Tim Verifikasi']]);
      profile.statusAktif = 'Non-Aktif';
      profile.catatanStatus = note;
      profile.statusUpdatedAt = now.toISOString();
      profile.statusUpdatedBy = v.updatedBy || 'Tim Verifikasi';
    }
    return;
  }

  // Belum disahkan secara resmi -> cek hasil sementara sistem
  const evalRes = evaluateLinearityGas_({
    bidangStudi: profile.mapel || '',
    jenjang: lapor.jenjangPendidikan || 'S1',
    prodiS1: lapor.s1Prodi || '',
    prodiS2: lapor.s2Prodi || '',
    tmtPendidik: lapor.tmtMengajar || '',
    jenisPt: lapor.jenisPt || 'Umum',
    ptName: lapor.s1Univ || '',
  });
  if (evalRes.status === 'TIDAK LINIER' && profile.statusAktif !== 'Non-Aktif') {
    const now = new Date();
    const note = 'Tidak Linier — ' + evalRes.reason;
    pSheet.getRange(rowIdx, 21, 1, 5).setValues([['Non-Aktif', safeSheetText_(note), '', now, 'Sistem Deteksi Otomatis']]);
    profile.statusAktif = 'Non-Aktif';
    profile.catatanStatus = note;
    profile.statusUpdatedAt = now.toISOString();
    profile.statusUpdatedBy = 'Sistem Deteksi Otomatis';
  }
}

function mapPesertaRowToProfile_(row, tz) {
  const tglRaw = row[18];
  let ttlDate = '-';
  if (tglRaw instanceof Date && !isNaN(tglRaw.getTime())) {
    const d = tglRaw.getDate();
    ttlDate = (d < 10 ? '0' + d : d) + ' ' + BULAN_ID_FAST_[tglRaw.getMonth()] + ' ' + tglRaw.getFullYear();
  } else if (tglRaw) {
    ttlDate = String(tglRaw);
  }
  const statusAktifRaw = String(row[20] || 'Aktif').trim();
  const statusAktif = statusAktifRaw.toLowerCase() === 'non-aktif' ? 'Non-Aktif' : 'Aktif';

  return {
    noAkun: cleanNoPeserta_(row[1]),
    nim: String(row[2] || '-'),
    nama: String(row[3] || '-'),
    kategoriPeserta: String(row[4] || ''),
    jk: String(row[5] || '-'),
    instansi: String(row[6] || '-'),
    mapel: String(row[7] || '-'),
    namaIjazah: String(row[8] || ''),
    namaIbu: String(row[9] || ''),
    email: String(row[10] || '-'),
    telp: String(row[11] || '-'),
    npkNuptk: String(row[12] || ''),
    nip: String(row[14] || ''),
    statusPegawai: String(row[15] || ''),
    golongan: String(row[16] || ''),
    tempatLahir: String(row[17] || ''),
    ttl: (row[17] ? row[17] + ', ' : '') + ttlDate,
    kelas: String(row[19] || 'Belum Diplot'),
    statusAktif: statusAktif,
    catatanStatus: String(row[21] || ''),
    linkBuktiStatus: String(row[22] || ''),
    statusUpdatedAt: row[23] instanceof Date ? row[23].toISOString() : String(row[23] || ''),
    statusUpdatedBy: String(row[24] || ''),
    waliKelas: String(row[25] || ''),
    waWaliKelas: cleanNoPeserta_(row[26] || ''),
    linkGrupWa: String(row[27] || ''),
    statusGrupWa: String(row[28] || ''),
    verifikatorLinieritas: String(row[29] || ''),
    verifikatorUkin: String(row[30] || ''),
    verifikatorRpl: String(row[31] || ''),
    provinsi: String(row[32] || '').toUpperCase(),
    kabupaten: String(row[33] || '').toUpperCase(),
    kecamatan: String(row[34] || '').toUpperCase(),
    kelurahan: String(row[35] || '').toUpperCase(),
    jalan: String(row[36] || ''),
    rt: String(row[37] || ''),
    rw: String(row[38] || ''),
    kodePos: String(row[39] || ''),
    alamatTempatTugas: String(row[40] || ''),
    provinsiTugas: String(row[41] || '').toUpperCase(),
    kabupatenTugas: String(row[42] || '').toUpperCase(),
    jenjang: String(row[43] || ''),
    gelombang: String(row[44] || ''),
    sumberDana: String(row[45] || ''),
    statusGuru: String(row[46] || ''),
    nonAktifPermanen: String(row[47] || 'Tidak'),
  };
}

/** Cek izin fitur dinamis per staf yang diatur Admin */
function hasPermission_(session, perm) {
  if (!session) return false;
  if (session.role === 'admin') return true;
  const perms = Array.isArray(session.permissions) ? session.permissions : [];
  if (perms.indexOf('ALL') !== -1 || perms.indexOf(perm) !== -1) return true;
  if (session.role === 'verifikator' && perms.length === 0 && perm === 'verifikasi_lapor_diri') return true;
  return false;
}

function tryParseJsonSafe_(val) {
  try {
    return JSON.parse(String(val));
  } catch {
    return null;
  }
}

/** Validasi peserta aktif sebelum peserta dapat mengubah data modul */
function assertPesertaAktif_(noAkun) {
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.PESERTA);
  const rowIdx = findUniqueNoPesertaRow_(sheet, noAkun);
  if (rowIdx === -1) throw new Error('Data peserta tidak ditemukan.');
  const statusRaw = String(sheet.getRange(rowIdx, 21).getValue() || 'Aktif').trim().toLowerCase();
  if (statusRaw === 'non-aktif') {
    const catatan = sheet.getRange(rowIdx, 22).getValue() || 'Silakan hubungi Admin PPG.';
    throw new Error('Akun peserta berstatus Non-Aktif. Layanan dikunci. Catatan: ' + catatan);
  }
}

/** Helper resolusi target No Akun (mendukung peserta langsung atau preview admin) */
function resolveTargetNoAkun_(session, payload, isWrite) {
  if (session.role === 'user') {
    if (isWrite) assertPesertaAktif_(session.userId);
    return session.userId;
  }
  if ((session.role === 'admin' || session.role === 'wali_kelas') && !isWrite && payload && payload.noAkun) {
    return cleanNoPeserta_(payload.noAkun);
  }
  if (session.role === 'admin' && isWrite && payload && payload.noAkun) {
    return cleanNoPeserta_(payload.noAkun);
  }
  throw new Error('Akses atau target nomor akun tidak valid.');
}
