/**
 * ============================================================================
 *  SERVICES ADMIN & WALI KELAS — Monitoring, Status Aktif/Non-Aktif + Bukti,
 *  Modul Config Dinamis, Staff Management, & Reset Revisi
 * ============================================================================
 */

function getDefaultCoreModuls_() {
  const now = new Date();
  return [
    ['dashboard', 'Portal Dashboard', 'LayoutDashboard', 'Buka', 'Sembunyikan', 'internal', '/dashboard', 'Layanan portal sedang ditutup sementara.', 0, now, '', 'peserta'],
    // 10 Menu Peserta (urut sesuai alur layanan)
    ['lapor-diri', 'Lapor Diri', 'FileCheck2', 'Buka', 'Muncul', 'internal', '/lapor-diri', 'Lapor Diri ditutup sementara.', 1, now, '', 'peserta'],
    ['verifikasi-lapor-diri', 'Verifikasi Linieritas', 'BadgeCheck', 'Buka', 'Muncul', 'internal', '/verifikasi-lapor-diri', 'Hasil verifikasi linieritas belum dipublikasikan.', 2, now, '', 'peserta'],
    ['rpl', 'RPL', 'BookOpenCheck', 'Buka', 'Muncul', 'internal', '/rpl', 'Portal RPL belum dibuka atau sedang ditutup.', 3, now, '', 'peserta'],
    ['pra-ukin', 'Pra UKIN', 'Video', 'Buka', 'Muncul', 'internal', '/pra-ukin', 'Pra UKIN belum dibuka.', 4, now, '', 'peserta'],
    ['pembagian-kelas', 'Pembagian Kelas', 'UsersRound', 'Buka', 'Muncul', 'internal', '/pembagian-kelas', 'Pengumuman pembagian kelas sedang ditutup sementara.', 5, now, '', 'peserta'],
    ['kelas-induksi', 'Kelas Induksi', 'BookMarked', 'Buka', 'Muncul', 'internal', '/kelas-induksi', 'Informasi Kelas Induksi belum dibuka.', 6, now, '', 'peserta'],
    ['verifikasi-identitas', 'Verifikasi Identitas Serdik', 'UserCheck', 'Buka', 'Muncul', 'internal', '/verifikasi-identitas', 'Layanan Verifikasi Identitas Sertifikat Pendidik belum dibuka.', 7, now, '', 'peserta'],
    ['generate-skl', 'Generate SKL', 'FileText', 'Buka', 'Muncul', 'internal', '/generate-skl', 'Layanan Generate SKL belum dibuka.', 8, now, '', 'peserta'],
    ['sertifikat-pendidik', 'Sertifikat Pendidik', 'Award', 'Buka', 'Muncul', 'internal', '/sertifikat-pendidik', 'Layanan Sertifikat Pendidik belum dibuka.', 9, now, '', 'peserta'],
    ['distribusi-serdik', 'Distribusi Serdik', 'PackageCheck', 'Buka', 'Muncul', 'internal', '/distribusi-serdik', 'Konfirmasi distribusi Sertifikat Pendidik sedang ditutup.', 10, now, '', 'peserta'],
    // Menu Dosen / Wali Kelas / Verifikator / Petugas
    ['staff-data-umum', 'Data Peserta Umum', 'Users', 'Buka', 'Muncul', 'internal', '/staf/data-umum', 'Laman Data Peserta Umum sedang ditutup.', 20, now, '', 'staff_all'],
    ['staff-data-kelas', 'Data Per Kelas', 'GraduationCap', 'Buka', 'Muncul', 'internal', '/staf/data-kelas', 'Laman Data Per Kelas sedang ditutup.', 21, now, '', 'dosen'],
    ['staff-kelas-induksi', 'Data Kelas Induksi', 'BookMarked', 'Buka', 'Muncul', 'internal', '/staf/kelas-induksi', 'Laman Data Kelas Induksi sedang ditutup.', 22, now, '', 'staff_all'],
    ['staff-penilai-rpl', 'RPL (Live Penilaian RPL)', 'BookOpenCheck', 'Buka', 'Muncul', 'internal', '/verifikator/rpl', 'Laman Penilai RPL sedang ditutup.', 23, now, '', 'penilai'],
    ['staff-verif-ukin', 'Pra UKIN (Live Verifikasi Pra UKIN)', 'Video', 'Buka', 'Muncul', 'internal', '/verifikator/pra-ukin', 'Laman Verifikasi Pra UKIN sedang ditutup.', 24, now, '', 'penilai'],
    ['staff-walas-grup', 'Pembagian Kelas (Live Konfirmasi Walas)', 'UsersRound', 'Buka', 'Muncul', 'internal', '/wali-kelas/grup', 'Laman Konfirmasi Wali Kelas sedang ditutup.', 25, now, '', 'dosen'],
    ['staff-verif-linieritas', 'Verifikasi Linieritas', 'BadgeCheck', 'Buka', 'Sembunyikan', 'internal', '/verifikator', 'Laman Verifikator Linieritas sedang ditutup.', 26, now, '', 'verifikator'],
    ['staff-distribusi-serdik', 'Isi Distribusi Serdik', 'PackageCheck', 'Buka', 'Sembunyikan', 'internal', '/petugas/distribusi/isi', 'Laman Petugas Distribusi Serdik sedang ditutup.', 27, now, '', 'petugas'],
  ];
}

function parseCountdownWibMs_(rawVal) {
  const s = String(rawVal === null || rawVal === undefined ? '' : rawVal).trim();
  if (!s) return NaN;
  if (rawVal instanceof Date && !isNaN(rawVal.getTime())) return rawVal.getTime();
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(s)) {
    const norm = s.replace(' ', 'T');
    return new Date(norm + (norm.length === 16 ? ':00' : '') + '+07:00').getTime();
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? NaN : d.getTime();
}

function isCountdownExpiredWib_(rawVal) {
  const ms = parseCountdownWibMs_(rawVal);
  return isFinite(ms) && Date.now() >= ms;
}

function getModulConfigList_() {
  const ss = getMasterSpreadsheet_();
  const sheet = ensureSheet_(ss, SHEETS.MODUL_CONFIG, [
    'Module_Key', 'Nama_Menu', 'Icon_Name', 'Status_Layanan', 'Visibilitas',
    'Tipe', 'Target_Route_Or_URL', 'Pesan_Tutup', 'Urutan', 'Updated_At', 'Countdown_Target', 'Target_Role'
  ]);
  const cols = Math.max(sheet.getLastColumn(), 12);
  let rows = sheet.getLastRow() >= 2 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, cols).getValues() : [];

  const existingKeys = {};
  const seenList = [];
  let legacyRenamed = false;
  let autoOpenedAny = false;
  const sysCache = getSystemSettingsMap_();
  const globalCdFallback = String(sysCache['globalCountdownTarget'] || '').trim();
  for (let ri = 0; ri < rows.length; ri++) {
    const r = rows[ri];
    const mk = String(r[0] || '').trim();
    if (!mk || existingKeys[mk]) continue;
    existingKeys[mk] = true;
    // Upgrade nama bawaan lama staff-walas-grup -> 'Konfirmasi Mahasiswa'
    const walasTitle = String(r[1] || '').trim();
    if (
      mk === 'staff-walas-grup' &&
      (walasTitle === 'Perwalian & Grup WA' ||
        walasTitle === 'Grup WA' ||
        walasTitle === 'Data dan Konfirmasi Mahasiswa Kelas')
    ) {
      r[1] = 'Konfirmasi Mahasiswa';
      r[8] = 21;
      sheet.getRange(ri + 2, 2).setValue('Konfirmasi Mahasiswa');
      sheet.getRange(ri + 2, 9).setValue(21);
      legacyRenamed = true;
    }
    if (mk === 'staff-penilai-rpl' && Number(r[8] || 0) === 21 && legacyRenamed) {
      r[8] = 23;
      sheet.getRange(ri + 2, 9).setValue(23);
    }
    // Auto-buka jika status masih Tutup / Tutup Form dan countdown sudah berakhir (WIB)
    const statusRaw = String(r[3] || 'Buka').trim();
    const cdVal = String(r[10] || '').trim() || (mk === 'dashboard' ? globalCdFallback : '');
    if ((statusRaw === 'Tutup' || statusRaw === 'Tutup Form') && cdVal && isCountdownExpiredWib_(cdVal)) {
      r[3] = 'Buka';
      r[10] = '';
      sheet.getRange(ri + 2, 4).setValue('Buka');
      sheet.getRange(ri + 2, 10).setValue(nowWibText_());
      sheet.getRange(ri + 2, 11).setValue('');
      autoOpenedAny = true;
      if (mk === 'dashboard' && globalCdFallback) {
        try {
          const setSh = ss.getSheetByName(SHEETS.SETTINGS);
          if (setSh && setSh.getLastRow() >= 2) {
            const setRows = setSh.getDataRange().getValues();
            for (let si = 1; si < setRows.length; si++) {
              if (String(setRows[si][0] || '').trim() === 'globalCountdownTarget') {
                setSh.getRange(si + 1, 2).setValue('');
                break;
              }
            }
          }
        } catch (e) {}
      }
      if (mk === 'distribusi-serdik') {
        try {
          const setSh2 = ss.getSheetByName(SHEETS.SETTINGS);
          if (setSh2 && setSh2.getLastRow() >= 2) {
            const setRows2 = setSh2.getDataRange().getValues();
            for (let si2 = 1; si2 < setRows2.length; si2++) {
              if (String(setRows2[si2][0] || '').trim() === 'Serdik_Dist_Form_Open') {
                setSh2.getRange(si2 + 1, 2).setValue('BUKA');
                break;
              }
            }
          }
        } catch (e) {}
      }
    }
    seenList.push(r);
  }
  rows = seenList;
  if (autoOpenedAny) {
    try { bumpDataVersion_(); } catch (e) {}
  }

  const missingDefaults = getDefaultCoreModuls_().filter(function(m) {
    return !existingKeys[m[0]];
  });

  if (missingDefaults.length > 0) {
    const sys = getSystemSettingsMap_();
    const distClosed = String(sys.Serdik_Dist_Form_Open || 'BUKA').trim().toUpperCase() === 'TUTUP';
    const distClosedMsg = String(sys.Serdik_Dist_Closed_Msg || '').trim();
    missingDefaults.forEach(function(m) {
      if (m[0] === 'distribusi-serdik') {
        if (distClosed) m[3] = 'Tutup';
        if (distClosedMsg) m[7] = distClosedMsg;
      }
    });
    const startRow = Math.max(2, sheet.getLastRow() + 1);
    sheet.getRange(startRow, 1, missingDefaults.length, 12).setValues(missingDefaults);
    rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(sheet.getLastColumn(), 12)).getValues();
  }

  return rows.map(function(r) {
    return {
      moduleKey: String(r[0]),
      namaMenu: String(r[1]),
      iconName: String(r[2] || 'Link2'),
      statusLayanan: String(r[3] || 'Buka'),
      visibilitas: String(r[4] || 'Muncul'),
      tipe: String(r[5] || 'internal'),
      targetUrl: String(r[6] || ''),
      pesanTutup: String(r[7] || 'Layanan sedang ditutup.'),
      urutan: Number(r[8] || 0),
      countdownTarget: String(r[10] || ''),
      targetRole: String(r[11] || 'peserta').trim().toLowerCase() || 'peserta',
    };
  }).sort(function(a, b) { return a.urutan - b.urutan; });
}

function getSystemSettingsMap_() {
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.SETTINGS);
  if (!sheet || sheet.getLastRow() < 2) return {};
  const rows = sheet.getDataRange().getValues();
  const map = {};
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0]) map[String(rows[i][0]).trim()] = String(rows[i][1] || '');
  }
  return map;
}

function getPesertaAkunSetByKelas_(kelasBinaan) {
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.PESERTA);
  const set = {};
  if (!sheet || sheet.getLastRow() < 2) return set;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 21).getValues();
  for (let i = 0; i < rows.length; i++) {
    const akun = cleanNoPeserta_(rows[i][1]);
    const kelas = String(rows[i][19] || '');
    if (kelasBinaan === 'ALL' || kelas === kelasBinaan) set[akun] = true;
  }
  return set;
}

/**
 * Setelah peserta memiliki data Lapor Diri, seluruh field profil yang cocok dengan
 * header Lapor Diri otomatis beralih mengikuti data Lapor Diri untuk seluruh menu lainnya.
 * Nomor Akun, NIK (password), dan Mapel (Bidang Studi) tetap mengacu pada master awal.
 */
function applyLaporDiriToProfile_(profile, lapor) {
  if (!profile || !lapor) return profile;
  const out = Object.assign({}, profile);
  if (lapor.namaLengkap) out.nama = lapor.namaLengkap;
  if (lapor.namaIjazahS1) out.namaIjazah = lapor.namaIjazahS1;
  if (lapor.namaIbu) out.namaIbu = lapor.namaIbu;
  if (lapor.satker_nama) out.instansi = lapor.satker_nama;
  if (lapor.emailPribadi) out.email = lapor.emailPribadi;
  if (lapor.whatsapp) out.telp = lapor.whatsapp;
  if (lapor.kontakDarurat) out.kontakDarurat = lapor.kontakDarurat;
  if (lapor.hubDarurat) out.hubDarurat = lapor.hubDarurat;
  if (lapor.tempatlahir) out.tempatLahir = lapor.tempatlahir;
  if (lapor.tanggallahir) out.tanggalLahir = lapor.tanggallahir;
  if (lapor.tempatlahir || lapor.tanggallahir) {
    let tglFormatted = String(lapor.tanggallahir || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(tglFormatted)) {
      const parts = tglFormatted.split('-');
      const mIdx = Number(parts[1]) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        tglFormatted = parts[2] + ' ' + BULAN_ID_FAST_[mIdx] + ' ' + parts[0];
      }
    }
    out.ttl = (lapor.tempatlahir || profile.tempatLahir || '') + ((lapor.tempatlahir || profile.tempatLahir) && tglFormatted ? ', ' : '') + (tglFormatted || '-');
  }
  if (lapor.npk && !/^0+$/.test(lapor.npk)) out.npkNuptk = lapor.npk;
  else if (lapor.nuptk && !/^0+$/.test(lapor.nuptk)) out.npkNuptk = lapor.nuptk;
  if (lapor.nip && lapor.nip !== '-') out.nip = lapor.nip;
  if (lapor.dom_prov_nama) out.provinsi = lapor.dom_prov_nama;
  if (lapor.dom_kab_nama) out.kabupaten = lapor.dom_kab_nama;
  if (lapor.dom_kec_nama) out.kecamatan = lapor.dom_kec_nama;
  if (lapor.dom_kel_nama) out.kelurahan = lapor.dom_kel_nama;
  if (lapor.dom_jalan) out.jalan = lapor.dom_jalan;
  if (lapor.dom_rt) out.rt = lapor.dom_rt;
  if (lapor.dom_rw) out.rw = lapor.dom_rw;
  if (lapor.dom_kodepos) out.kodePos = lapor.dom_kodepos;
  if (lapor.sat_jalan) out.alamatTempatTugas = lapor.sat_jalan;
  if (lapor.sat_prov_nama) out.provinsiTugas = lapor.sat_prov_nama;
  if (lapor.sat_kab_nama) out.kabupatenTugas = lapor.sat_kab_nama;
  if (lapor.JenjangMengajar) out.jenjang = lapor.JenjangMengajar;
  if (lapor.statusGuru) out.statusGuru = lapor.statusGuru;
  return out;
}

/**
 * Pembacaan super-cepat ringkasan Data_Peserta tanpa membaca 70+ kolom Lapor Diri/RPL/Pra-UKIN.
 * Dipakai oleh modul Serdik, Distribusi Serdik, & Kelas Induksi agar muat 5-10x lebih cepat.
 */
function getPesertaSummaryList_(ss, session, withLaporContact) {
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  if (!pSheet || pSheet.getLastRow() < 2) return [];
  const cols = Math.max(pSheet.getLastColumn(), 44);
  const pRows = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, cols).getValues();
  const verifIdMap = getVerifikasiIdentitasMap_(ss);

  const contactMap = {};
  const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  if (lSheet && lSheet.getLastRow() >= 2) {
    const lCols = withLaporContact ? Math.min(Math.max(lSheet.getLastColumn(), 40), 40) : 3;
    const lRows = lSheet.getRange(2, 1, lSheet.getLastRow() - 1, lCols).getValues();
    for (let j = 0; j < lRows.length; j++) {
      const lr = lRows[j];
      const k = normalizeNoPeserta_(lr[1]);
      if (!k) continue;
      contactMap[k] = withLaporContact
        ? {
            namaLengkap: String(lr[2] || '').trim(),
            whatsapp: cleanNoPeserta_(lr[16]),
            kontakDarurat: cleanNoPeserta_(lr[17]),
            hubDarurat: String(lr[18] || '').trim(),
            sat_prov_nama: String(lr[37] || lr[36] || lr[23] || lr[22] || '').toUpperCase(),
            sat_kab_nama: String(lr[39] || lr[38] || lr[25] || lr[24] || '').toUpperCase(),
          }
        : {
            namaLengkap: String(lr[2] || '').trim(),
          };
    }
  }

  const out = [];
  for (let i = 0; i < pRows.length; i++) {
    const r = pRows[i];
    const akun = cleanNoPeserta_(r[1]);
    if (!akun) continue;
    const kelas = String(r[19] || 'Belum Diplot');
    const vUkin = String(r[30] || '');
    const vLin = String(r[29] || '');
    const vRpl = String(r[31] || '');
    if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && kelas !== session.kelasBinaan) {
      continue;
    }
    if (session.role === 'verifikator') {
      const matchPlot = vUkin === session.userId || vLin === session.userId || vRpl === session.userId;
      const matchKelas = session.kelasBinaan === 'ALL' || (session.kelasBinaan && kelas === session.kelasBinaan);
      if (!matchPlot && !matchKelas) continue;
    }
    const normAk = normalizeNoPeserta_(akun);
    const ld = contactMap[normAk] || {};
    const vId = verifIdMap[normAk] || null;
    const item = {
      noAkun: akun,
      nim: String(r[2] || '-'),
      nama: (vId && vId.sudahVerifikasi && vId.namaFinal) ? vId.namaFinal : (ld.namaLengkap || String(r[3] || '')),
      mapel: String(r[7] || ''),
      telp: ld.whatsapp || cleanNoPeserta_(r[11]),
      kontakDarurat: ld.kontakDarurat || '',
      hubDarurat: ld.hubDarurat || '',
      kelas: kelas,
      statusAktif: String(r[20] || 'Aktif'),
      provinsi: (vId && vId.sudahVerifikasi && vId.provinsi) ? vId.provinsi : String(r[32] || ''),
      kabupaten: (vId && vId.sudahVerifikasi && vId.kabupaten) ? vId.kabupaten : String(r[33] || ''),
      provinsiTugas: ld.sat_prov_nama || String(r[41] || r[32] || ''),
      kabupatenTugas: ld.sat_kab_nama || String(r[42] || r[33] || ''),
      identitasVerified: Boolean(vId && vId.sudahVerifikasi),
    };
    if (withLaporContact) {
      item.laporDiri = ld;
    }
    out.push(item);
  }
  return out;
}

function getStaffListForSession_(ss, session) {
  if (!session || session.role !== 'admin') return [];
  const sSheet = ss.getSheetByName(SHEETS.STAFF);
  if (!sSheet || sSheet.getLastRow() < 2) return [];
  return sSheet.getRange(2, 1, sSheet.getLastRow() - 1, Math.max(sSheet.getLastColumn(), 10)).getValues().map(function(r) {
    const parsedPerms = r[9] ? tryParseJsonSafe_(r[9]) : null;
    return {
      staffId: String(r[0]),
      username: String(r[1]),
      nama: String(r[3]),
      role: String(r[4]),
      kelasBinaan: String(r[5]),
      statusAkun: String(r[6] || 'Aktif'),
      scopeBidang: String(r[8] || 'ALL'),
      permissions: Array.isArray(parsedPerms) ? parsedPerms : [],
    };
  });
}

function handleGetMonitoring_(session, payload) {
  if (session.role !== 'admin' && session.role !== 'wali_kelas' && !hasPermission_(session, 'lihat_monitoring') && !hasPermission_(session, 'lihat_data_umum') && !hasPermission_(session, 'lihat_data_kelas')) {
    return { ok: false, message: 'Akses ditolak.' };
  }
  const ss = getMasterSpreadsheet_();
  const currentVersion = getLiveSpreadsheetFingerprint_(ss);
  if (payload && payload.knownVersion && String(payload.knownVersion) === String(currentVersion)) {
    return { ok: true, data: { unchanged: true, version: currentVersion } };
  }

  const tz = ss.getSpreadsheetTimeZone();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);

  const setIf = function(obj, key, val) {
    if (val !== undefined && val !== null && val !== '') obj[key] = val;
  };

  const laporIndex = {};
  const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  if (lSheet && lSheet.getLastRow() >= 2) {
    const lRows = lSheet.getRange(2, 1, lSheet.getLastRow() - 1, Math.max(lSheet.getLastColumn(), 70)).getValues();
    for (let i = 0; i < lRows.length; i++) {
      const r = lRows[i];
      const akun = normalizeNoPeserta_(r[1]);
      if (!akun) continue;
      const s1UnivVal = String(r[47] || '');
      const s1ProdiVal = String(r[48] || '');
      const obj = {
        filled: true,
        noAkun: cleanNoPeserta_(r[1]),
        revisiStatus: Number(r[COL_LAPOR_STATUS_REVISI] || 0),
        jenjangPendidikan: String(r[67] || '').trim() || (/\b(d4|d-iv|div)\b/i.test(s1ProdiVal) ? 'D4' : 'S1'),
        jenisPt: String(r[68] || '').trim() || (/\b(uin|iain|stain|ptki|ptkin|iai|stai|stais|institut agama|sekolah tinggi agama)\b/i.test(s1UnivVal) ? 'PTKI' : 'Umum'),
      };
      setIf(obj, 'namaLengkap', String(r[2] || ''));
      setIf(obj, 'namaIjazahS1', String(r[3] || ''));
      setIf(obj, 'tempatlahir', String(r[4] || ''));
      setIf(obj, 'tanggallahir', fastDateYmd_(r[5]));
      if (r[6]) setIf(obj, 'npk', normalizeStoredDigits_(r[6], 13));
      if (r[7]) setIf(obj, 'nuptk', normalizeStoredDigits_(r[7], 16));
      if (r[8]) setIf(obj, 'nisn', normalizeStoredDigits_(r[8], 10));
      setIf(obj, 'disabilitas', String(r[9] || ''));
      setIf(obj, 'statusGuru', String(r[10] || ''));
      setIf(obj, 'nip', String(r[11] || ''));
      setIf(obj, 'statusKawin', String(r[12] || ''));
      setIf(obj, 'nikah', String(r[12] || ''));
      setIf(obj, 'emailPribadi', String(r[13] || ''));
      setIf(obj, 'namaAyah', String(r[14] || ''));
      setIf(obj, 'namaIbu', String(r[15] || ''));
      setIf(obj, 'whatsapp', cleanNoPeserta_(r[16]));
      setIf(obj, 'kontakDarurat', cleanNoPeserta_(r[17]));
      setIf(obj, 'hubDarurat', String(r[18] || ''));
      setIf(obj, 'dom_jalan', String(r[19] || ''));
      setIf(obj, 'dom_rt', normalizeStoredRtRw_(r[20]));
      setIf(obj, 'dom_rw', normalizeStoredRtRw_(r[21]));
      setIf(obj, 'dom_prov', String(r[22] || '').toUpperCase());
      setIf(obj, 'dom_prov_nama', String(r[23] || r[22] || '').toUpperCase());
      setIf(obj, 'dom_kab', String(r[24] || '').toUpperCase());
      setIf(obj, 'dom_kab_nama', String(r[25] || r[24] || '').toUpperCase());
      setIf(obj, 'dom_kec', String(r[26] || '').toUpperCase());
      setIf(obj, 'dom_kec_nama', String(r[27] || r[26] || '').toUpperCase());
      setIf(obj, 'dom_kel', String(r[28] || '').toUpperCase());
      setIf(obj, 'dom_kel_nama', String(r[29] || r[28] || '').toUpperCase());
      setIf(obj, 'dom_kodepos', String(r[30] || ''));
      setIf(obj, 'satker_nama', String(r[31] || ''));
      setIf(obj, 'JenjangMengajar', String(r[32] || ''));
      setIf(obj, 'sat_jalan', String(r[33] || ''));
      setIf(obj, 'sat_rt', normalizeStoredRtRw_(r[34]));
      setIf(obj, 'sat_rw', normalizeStoredRtRw_(r[35]));
      setIf(obj, 'sat_prov', String(r[36] || '').toUpperCase());
      setIf(obj, 'sat_prov_nama', String(r[37] || r[36] || '').toUpperCase());
      setIf(obj, 'sat_kab', String(r[38] || '').toUpperCase());
      setIf(obj, 'sat_kab_nama', String(r[39] || r[38] || '').toUpperCase());
      setIf(obj, 'sat_kec', String(r[40] || '').toUpperCase());
      setIf(obj, 'sat_kec_nama', String(r[41] || r[40] || '').toUpperCase());
      setIf(obj, 'sat_kel', String(r[42] || '').toUpperCase());
      setIf(obj, 'sat_kel_nama', String(r[43] || r[42] || '').toUpperCase());
      setIf(obj, 'sat_kodepos', String(r[44] || ''));
      setIf(obj, 'tmtMengajar', fastDateYmd_(r[45]));
      setIf(obj, 'honor', String(r[46] || ''));
      setIf(obj, 's1Univ', s1UnivVal);
      setIf(obj, 's1Prodi', s1ProdiVal);
      setIf(obj, 's1Lulus', fastDateYmd_(r[49]));
      setIf(obj, 's1NoIjazah', String(r[50] || ''));
      setIf(obj, 'riwayatS1File', String(r[51] || ''));
      setIf(obj, 's2Univ', String(r[52] || ''));
      setIf(obj, 's2Prodi', String(r[53] || ''));
      setIf(obj, 's2Lulus', fastDateYmd_(r[54]));
      setIf(obj, 's2NoIjazah', String(r[55] || ''));
      setIf(obj, 'riwayatS2File', String(r[56] || ''));
      setIf(obj, 'ijazahS1', String(r[57] || ''));
      setIf(obj, 'transkripS1', String(r[58] || ''));
      setIf(obj, 'izinSekolah', String(r[59] || ''));
      setIf(obj, 'skGuru', String(r[60] || ''));
      setIf(obj, 'paktaIntegritas', String(r[61] || ''));
      setIf(obj, 'pasFoto', String(r[62] || ''));
      setIf(obj, 'ktp', String(r[63] || ''));
      setIf(obj, 'ketSehat', String(r[64] || ''));
      setIf(obj, 'motivasi', String(r[65] || ''));
      setIf(obj, 'statusLaporDiri', String(r[69] || ''));
      laporIndex[akun] = obj;
    }
  }

  const rplScoreMap = {};
  const nSheet = ss.getSheetByName(SHEETS.NILAI_RPL);
  if (nSheet && nSheet.getLastRow() >= 2) {
    const nRows = nSheet.getRange(2, 1, nSheet.getLastRow() - 1, 6).getValues();
    nRows.forEach(function(r) {
      const key = normalizeNoPeserta_(r[0]);
      if (!key) return;
      rplScoreMap[key] = {
        scores: tryParseJsonSafe_(r[1]) || {},
        rataRata: Number(r[2] || 0),
        catatanAkhir: String(r[3] || ''),
        assessedBy: String(r[4] || ''),
        assessedAt: r[5] instanceof Date ? r[5].toISOString() : String(r[5] || ''),
      };
    });
  }

  const rplIndex = {};
  const rSheet = ss.getSheetByName(SHEETS.RPL);
  if (rSheet && rSheet.getLastRow() >= 2) {
    const rRows = rSheet.getRange(2, 1, rSheet.getLastRow() - 1, 11).getValues();
    rRows.forEach(function(r) {
      const key = normalizeNoPeserta_(r[1]);
      if (!key) return;
      const ped = String(r[3] || '');
      const per = String(r[4] || '');
      const pro = String(r[5] || '');
      const adm = String(r[6] || '');
      const ino = String(r[7] || '');
      if (!ped && !per && !pro && !adm && !ino) return;
      rplIndex[key] = {
        filled: true,
        pedagogik: ped,
        perangkat: per,
        profesional: pro,
        administrasi: adm,
        inovasi: ino,
        revisiStatus: Number(r[COL_RPL_STATUS_REVISI] || 0),
        verifStatus: String(r[9] || 'Menunggu Verifikasi'),
        catatanVerifikator: String(r[10] || ''),
        assessment: rplScoreMap[key] || null,
      };
    });
  }

  const ukinIndex = {};
  const uSheet = ss.getSheetByName(SHEETS.PRA_UKIN);
  if (uSheet && uSheet.getLastRow() >= 2) {
    const uRows = uSheet.getRange(2, 1, uSheet.getLastRow() - 1, 11).getValues();
    uRows.forEach(function(r) {
      const key = normalizeNoPeserta_(r[0]);
      if (!key) return;
      const lv = String(r[3] || '');
      const lp = String(r[4] || '');
      if (!lv && !lp && !String(r[5] || '') && !String(r[6] || '')) return;
      ukinIndex[key] = {
        linkVideo: lv,
        linkPerangkat: lp,
        verifVideo: String(r[5] || 'Belum Dinilai'),
        verifPerangkat: String(r[6] || 'Belum Dinilai'),
        catatanVideo: String(r[7] || ''),
        catatanPerangkat: String(r[8] || ''),
      };
    });
  }

  const verifIdMapMon = getVerifikasiIdentitasMap_(ss);
  const list = [];
  const seenAkun = {};
  if (pSheet && pSheet.getLastRow() >= 2) {
    const pRows = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 48)).getValues();
    for (let i = 0; i < pRows.length; i++) {
      const profile = mapPesertaRowToProfile_(pRows[i], tz);
      if (!profile.noAkun) continue;
      if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && profile.kelas !== session.kelasBinaan) {
        continue;
      }
      if (session.role === 'verifikator') {
        const matchPlot = profile.verifikatorUkin === session.userId || profile.verifikatorLinieritas === session.userId || profile.verifikatorRpl === session.userId;
        const matchKelas = session.kelasBinaan === 'ALL' || (session.kelasBinaan && profile.kelas === session.kelasBinaan);
        if (!matchPlot && !matchKelas) continue;
      }
      const norm = normalizeNoPeserta_(profile.noAkun);
      const laporObj = laporIndex[norm] || { filled: false, revisiStatus: 0 };
      const afterLapor = laporObj.filled ? applyLaporDiriToProfile_(profile, laporObj) : profile;
      const mergedProfile = applyIdentityOverrideToProfile_(afterLapor, verifIdMapMon[norm] || null);
      seenAkun[norm] = true;
      list.push(Object.assign({}, mergedProfile, {
        laporDiri: laporObj,
        rpl: rplIndex[norm] || { filled: false, revisiStatus: 0 },
        praUkin: ukinIndex[norm] || { linkVideo: '', linkPerangkat: '', verifVideo: 'Belum Dinilai', verifPerangkat: 'Belum Dinilai', catatanVideo: '', catatanPerangkat: '' },
      }));
    }
  }

  const staff = getStaffListForSession_(ss, session);

  return {
    ok: true,
    data: {
      unchanged: false,
      version: currentVersion,
      peserta: list,
      moduls: getModulConfigList_(),
      settings: getSystemSettingsMap_(),
      staff: staff,
    },
  };
}

function handleUploadStatusBuktiFile_(session, payload) {
  if (session.role !== 'admin') {
    return { ok: false, message: 'Upload bukti status hanya diperbolehkan untuk Admin.' };
  }
  const buktiFile = payload.buktiFile || payload;
  if (!buktiFile || !buktiFile.data) {
    return { ok: false, message: 'File bukti tidak valid atau kosong.' };
  }
  const folderInfo = getOrCreateFolderPath_(['05_Status_Peserta', 'Bukti_Aktif_NonAktif']);
  const folder = folderInfo.folder;
  const ext = String(buktiFile.fileName || 'pdf').split('.').pop().toLowerCase();
  const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMddHHmmss');
  const prefix = cleanNoPeserta_(payload.noAkun || 'KOLEKTIF') || 'KOLEKTIF';
  const fileName = prefix + '_BUKTI_STATUS_' + stamp + '.' + ext;
  const blob = Utilities.newBlob(
    Utilities.base64Decode(buktiFile.data),
    buktiFile.mimeType || 'application/pdf',
    fileName
  );
  const created = folder.createFile(blob);
  created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  logDriveFile_({
    fileId: created.getId(),
    kategori: 'Status Peserta - Bukti Aktif/Non-Aktif',
    folderPath: folderInfo.path,
    namaFile: fileName,
    tipeFile: ext.toUpperCase(),
    noAkun: prefix,
    urlFile: created.getUrl(),
    dibuatOleh: session.nama,
  });
  return { ok: true, data: { url: created.getUrl(), fileName: fileName } };
}

function handleUpdatePesertaStatus_(session, payload) {
  if (session.role !== 'admin') {
    return { ok: false, message: 'Perubahan status keaktifan peserta hanya dapat dilakukan oleh Admin.' };
  }
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  const newStatus = payload.statusAktif === 'Non-Aktif' ? 'Non-Aktif' : 'Aktif';
  const catatan = String(payload.catatan || '').trim();
  const buktiFile = payload.buktiFile;
  const buktiLink = String(payload.buktiLink || '').trim();

  if (!noAkun || !catatan) {
    return { ok: false, message: 'Nomor Akun, Status, dan Catatan alasan wajib diisi.' };
  }
  const hasFile = Boolean(buktiFile && buktiFile.data);
  const hasLink = /^https?:\/\//i.test(buktiLink) || buktiLink.indexOf('data:') === 0;
  if (!hasFile && !hasLink) {
    return { ok: false, message: 'Bukti pendukung wajib diunggah atau diisi Link URL yang valid.' };
  }

  const ss = getMasterSpreadsheet_();
  const sheet = ensurePesertaSheetColumns_(ss);
  const rowIdx = findUniqueNoPesertaRow_(sheet, noAkun);
  if (payload.isNew && rowIdx !== -1) {
    return { ok: false, message: 'Nomor Akun "' + noAkun + '" sudah terdaftar di database! Tidak dapat membuat data ganda.' };
  }
  if (rowIdx === -1) return { ok: false, message: 'Peserta tidak ditemukan.' };

  const prevRow = sheet.getRange(rowIdx, 1, 1, 25).getValues()[0];
  const prevProfile = mapPesertaRowToProfile_(prevRow, ss.getSpreadsheetTimeZone());
  if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && prevProfile.kelas !== session.kelasBinaan) {
    return { ok: false, message: 'Peserta tidak berada di kelas binaan Anda.' };
  }

  let buktiUrl = buktiLink;
  if (hasFile) {
    const folderInfo = getOrCreateFolderPath_(['05_Status_Peserta', 'Bukti_Aktif_NonAktif']);
    const folder = folderInfo.folder;
    const ext = String(buktiFile.fileName || 'pdf').split('.').pop().toLowerCase();
    const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMddHHmmss');
    const fileName = noAkun + '_STATUS_' + newStatus + '_' + stamp + '.' + ext;
    const blob = Utilities.newBlob(Utilities.base64Decode(buktiFile.data), buktiFile.mimeType || 'application/pdf', fileName);
    const created = folder.createFile(blob);
    created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    buktiUrl = created.getUrl();
    logDriveFile_({
      fileId: created.getId(),
      kategori: 'Status Peserta - Bukti Aktif/Non-Aktif',
      folderPath: folderInfo.path,
      namaFile: fileName,
      tipeFile: ext.toUpperCase(),
      noAkun: noAkun,
      namaPeserta: prevProfile.nama,
      kelas: prevProfile.kelas,
      urlFile: buktiUrl,
      dibuatOleh: session.nama,
    });
  }

  sheet.getRange(rowIdx, 21, 1, 5).setValues([[
    newStatus, safeSheetText_(catatan), buktiUrl, new Date(), session.nama
  ]]);

  appendAuditLog_({
    actorRole: session.role,
    actorId: session.userId,
    actorName: session.nama,
    targetNoAkun: noAkun,
    targetNama: prevProfile.nama,
    targetSheet: SHEETS.PESERTA,
    actionType: 'STATUS_CHANGE',
    summary: 'Ubah status peserta: ' + prevProfile.statusAktif + ' -> ' + newStatus,
    beforeData: { statusAktif: prevProfile.statusAktif, catatanStatus: prevProfile.catatanStatus },
    afterData: { statusAktif: newStatus, catatanStatus: catatan, linkBuktiStatus: buktiUrl },
    catatan: catatan,
    buktiUrl: buktiUrl,
  });

  return { ok: true, data: { statusAktif: newStatus, linkBuktiStatus: buktiUrl } };
}

function handleImportStatusPesertaBatch_(session, payload) {
  if (session.role !== 'admin') {
    return { ok: false, message: 'Import perubahan status peserta hanya diperbolehkan untuk Admin.' };
  }
  const rows = Array.isArray(payload.rows) ? payload.rows : [];
  if (!rows.length) return { ok: false, message: 'Tidak ada baris perubahan status untuk diproses.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const pSheet = ensurePesertaSheetColumns_(ss);
    const COLS = 48;
    const lastRow = pSheet.getLastRow();
    if (lastRow < 2) return { ok: false, message: 'Data_Peserta masih kosong.' };

    const pMatrix = pSheet.getRange(2, 1, lastRow - 1, Math.max(pSheet.getLastColumn(), COLS)).getValues().map(function(r) {
      return padMatrixRow_(r, COLS);
    });
    const indexMap = {};
    for (let i = 0; i < pMatrix.length; i++) {
      const norm = normalizeNoPeserta_(pMatrix[i][1]);
      if (norm) indexMap[norm] = i;
    }

    const now = new Date();
    let updated = 0;
    let skipped = 0;

    for (let idx = 0; idx < rows.length; idx++) {
      const item = rows[idx];
      const norm = normalizeNoPeserta_(item.noAkun || '');
      const pos = norm ? indexMap[norm] : undefined;
      if (pos === undefined) {
        skipped++;
        continue;
      }
      const newStatus = item.statusAktif === 'Non-Aktif' ? 'Non-Aktif' : (item.statusAktif === 'Aktif' ? 'Aktif' : '');
      const catatan = String(item.catatan || '').trim();
      const linkBukti = String(item.linkBuktiStatus || '').trim();
      if (!newStatus || !catatan || !linkBukti) {
        skipped++;
        continue;
      }
      const row = pMatrix[pos];
      row[20] = newStatus;
      row[21] = safeSheetText_(catatan);
      row[22] = safeSheetText_(linkBukti);
      row[23] = now;
      row[24] = session.nama;
      if (newStatus === 'Non-Aktif' && String(item.alasanKategori || '').toLowerCase().indexOf('tidak linier') !== -1) {
        row[47] = row[47] || 'Tidak';
      }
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
        actionType: 'STATUS_BATCH_IMPORT',
        summary: 'Import Batch Status Keaktifan Peserta: ' + updated + ' diperbarui' + (skipped ? ', ' + skipped + ' dilewati' : ''),
        afterData: { inserted: 0, updated: updated, skipped: skipped },
      });
    } else {
      bumpDataVersion_();
    }

    return { ok: true, data: { inserted: 0, updated: updated, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}

function handleUpsertPeserta_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengelola master peserta.' };
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  if (!noAkun || !payload.nama) return { ok: false, message: 'No Akun dan Nama wajib diisi.' };

  const ss = getMasterSpreadsheet_();
  const sheet = ensurePesertaSheetColumns_(ss);
  const rowIdx = findUniqueNoPesertaRow_(sheet, noAkun);
  if (payload.isNew && rowIdx !== -1) {
    return { ok: false, message: 'Nomor Akun "' + noAkun + '" sudah terdaftar di database! Tidak dapat membuat data ganda.' };
  }

  if (rowIdx !== -1) {
    const prev = padMatrixRow_(sheet.getRange(rowIdx, 1, 1, Math.max(sheet.getLastColumn(), 48)).getValues()[0], 48);
    // Bidang Studi (col 8 / prev[7]) bersifat permanen & tidak boleh diubah saat edit
    sheet.getRange(rowIdx, 3, 1, 2).setValues([[safeSheetText_(payload.nim || prev[2]), safeSheetText_(payload.nama)]]);
    sheet.getRange(rowIdx, 7).setValue(safeSheetText_(payload.instansi || prev[6]));
    sheet.getRange(rowIdx, 11, 1, 2).setValues([[safeSheetText_(payload.email || prev[10]), "'" + cleanNoPeserta_(payload.telp || prev[11])]]);
    sheet.getRange(rowIdx, 20).setValue(safeSheetText_(payload.kelas || prev[19]));
    if (payload.provinsiTugas !== undefined) sheet.getRange(rowIdx, 42).setValue(safeSheetText_(payload.provinsiTugas).toUpperCase());
    if (payload.kabupatenTugas !== undefined) sheet.getRange(rowIdx, 43).setValue(safeSheetText_(payload.kabupatenTugas).toUpperCase());
    if (payload.jenjang !== undefined) sheet.getRange(rowIdx, 44).setValue(safeSheetText_(payload.jenjang));
    if (payload.gelombang !== undefined) sheet.getRange(rowIdx, 45).setValue(safeSheetText_(payload.gelombang));
    if (payload.sumberDana !== undefined) sheet.getRange(rowIdx, 46).setValue(safeSheetText_(payload.sumberDana));
    if (payload.statusGuru !== undefined) sheet.getRange(rowIdx, 47).setValue(safeSheetText_(payload.statusGuru));

    appendAuditLog_({
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: noAkun, targetNama: payload.nama, targetSheet: SHEETS.PESERTA,
      actionType: 'UPDATE', summary: 'Memperbarui data master peserta',
      beforeData: { nama: prev[3], kelas: prev[19], instansi: prev[6] },
      afterData: { nama: payload.nama, kelas: payload.kelas, instansi: payload.instansi },
    });
  } else {
    const nextNo = Math.max(sheet.getLastRow(), 1);
    const row = padMatrixRow_([], 48);
    row[0] = nextNo;
    row[1] = "'" + noAkun;
    row[2] = "'" + cleanNoPeserta_(payload.nim || noAkun);
    row[3] = safeSheetText_(payload.nama);
    row[4] = safeSheetText_(payload.kategoriPeserta || '');
    row[5] = payload.jk || 'Laki-laki';
    row[6] = safeSheetText_(payload.instansi || '-');
    row[7] = safeSheetText_(payload.mapel || '-');
    row[10] = safeSheetText_(payload.email || '-');
    row[11] = "'" + cleanNoPeserta_(payload.telp || '-');
    row[13] = "'" + cleanNoPeserta_(payload.nik || noAkun);
    row[17] = safeSheetText_(payload.tempatLahir || '-');
    row[18] = payload.tanggalLahir || '';
    row[19] = safeSheetText_(payload.kelas || 'PAI-A');
    row[20] = 'Aktif';
    row[41] = safeSheetText_(payload.provinsiTugas || '').toUpperCase();
    row[42] = safeSheetText_(payload.kabupatenTugas || '').toUpperCase();
    row[43] = safeSheetText_(payload.jenjang || '');
    row[44] = safeSheetText_(payload.gelombang || '');
    row[45] = safeSheetText_(payload.sumberDana || '');
    row[46] = safeSheetText_(payload.statusGuru || '');
    sheet.appendRow(row);

    appendAuditLog_({
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: noAkun, targetNama: payload.nama, targetSheet: SHEETS.PESERTA,
      actionType: 'CREATE', summary: 'Menambahkan peserta baru ke master',
      afterData: { noAkun: noAkun, nama: payload.nama, kelas: row[19] },
    });
  }
  return { ok: true };
}

function handleUpsertModulConfig_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengubah konfigurasi modul.' };
  const key = String(payload.moduleKey || '').trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  if (!key || !payload.namaMenu) return { ok: false, message: 'Key dan Nama Menu wajib diisi.' };

  const ss = getMasterSpreadsheet_();
  const sheet = ensureSheet_(ss, SHEETS.MODUL_CONFIG, [
    'Module_Key', 'Nama_Menu', 'Icon_Name', 'Status_Layanan', 'Visibilitas',
    'Tipe', 'Target_Route_Or_URL', 'Pesan_Tutup', 'Urutan', 'Updated_At', 'Countdown_Target', 'Target_Role'
  ]);
  const rows = sheet.getDataRange().getValues();
  let targetRow = -1;
  let before = null;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === key) {
      targetRow = i + 1;
      before = { statusLayanan: rows[i][3], visibilitas: rows[i][4], namaMenu: rows[i][1] };
      break;
    }
  }

  const statusVal = ['Tutup', 'Tutup Form', 'Buka'].indexOf(payload.statusLayanan) !== -1 ? payload.statusLayanan : 'Buka';
  const values = [
    key,
    safeSheetText_(payload.namaMenu),
    payload.iconName || 'Link2',
    statusVal,
    payload.visibilitas === 'Sembunyikan' ? 'Sembunyikan' : 'Muncul',
    payload.tipe || 'inline',
    payload.targetUrl || '',
    safeSheetText_(payload.pesanTutup || 'Layanan sedang ditutup.'),
    Number(payload.urutan || 99),
    new Date(),
    safeSheetText_(payload.countdownTarget || ''),
    safeSheetText_(String(payload.targetRole || 'peserta').trim().toLowerCase() || 'peserta'),
  ];

  if (targetRow !== -1) {
    sheet.getRange(targetRow, 1, 1, values.length).setValues([values]);
  } else {
    sheet.appendRow(values);
  }

  // Sinkronkan status Distribusi Serdik dengan Pengaturan Distribusi Serdik
  if (key === 'distribusi-serdik') {
    const distOpenVal = values[3] === 'Tutup' ? 'TUTUP' : 'BUKA';
    const settingsPatch = { Serdik_Dist_Form_Open: distOpenVal };
    if (payload.pesanTutup !== undefined && String(payload.pesanTutup).trim()) {
      settingsPatch.Serdik_Dist_Closed_Msg = String(payload.pesanTutup).trim();
    }
    handleUpdateSystemSettings_(session, { settings: settingsPatch });
  }

  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetSheet: SHEETS.MODUL_CONFIG,
    actionType: 'CONFIG_CHANGE',
    summary: (targetRow === -1 ? 'Menambah modul baru: ' : 'Mengubah modul: ') + payload.namaMenu,
    beforeData: before,
    afterData: { moduleKey: key, statusLayanan: values[3], visibilitas: values[4] },
  });

  return { ok: true, data: getModulConfigList_() };
}

function handleResetDefaultModuls_(session) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mereset menu default.' };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSheet_(ss, SHEETS.MODUL_CONFIG, [
      'Module_Key', 'Nama_Menu', 'Icon_Name', 'Status_Layanan', 'Visibilitas',
      'Tipe', 'Target_Route_Or_URL', 'Pesan_Tutup', 'Urutan', 'Updated_At', 'Countdown_Target', 'Target_Role'
    ]);
    if (sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(sheet.getLastColumn(), 12)).clearContent();
    }
    const defaults = getDefaultCoreModuls_();
    sheet.getRange(2, 1, defaults.length, 12).setValues(defaults);
    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: SHEETS.MODUL_CONFIG,
      actionType: 'CONFIG_RESET',
      summary: 'Reset seluruh Modul_Config ke daftar Menu Default (Peserta + Dosen/Walas/Verifikator)',
    });
    bumpDataVersion_();
    return { ok: true, data: getModulConfigList_() };
  } finally {
    lock.releaseLock();
  }
}

function handleDeleteModulConfig_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Akses ditolak.' };
  const key = String(payload.moduleKey || '').trim();
  if (['dashboard', 'lapor-diri', 'rpl', 'pra-ukin'].indexOf(key) !== -1) {
    return { ok: false, message: 'Modul inti tidak dapat dihapus (gunakan Sembunyikan / Tutup).' };
  }
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.MODUL_CONFIG);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === key) {
      sheet.deleteRow(i + 1);
      appendAuditLog_({
        actorRole: session.role, actorId: session.userId, actorName: session.nama,
        targetSheet: SHEETS.MODUL_CONFIG, actionType: 'DELETE',
        summary: 'Menghapus menu tambahan: ' + key,
      });
      break;
    }
  }
  return { ok: true, data: getModulConfigList_() };
}

function handleUpsertStaff_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.STAFF);
  const rows = sheet.getDataRange().getValues();
  const username = String(payload.username || '').trim();
  if (!username || !payload.nama) return { ok: false, message: 'Username dan nama wajib diisi.' };

  let targetRow = -1;
  if (payload.staffId) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(payload.staffId)) {
        targetRow = i + 1;
        break;
      }
    }
  }
  if (targetRow === -1) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][1]).trim().toLowerCase() === username.toLowerCase()) {
        targetRow = i + 1;
        break;
      }
    }
  }
  for (let i = 1; i < rows.length; i++) {
    if ((i + 1) !== targetRow && String(rows[i][1]).trim().toLowerCase() === username.toLowerCase()) {
      return { ok: false, message: 'Username "' + username + '" sudah dipakai oleh akun lain.' };
    }
  }

  const roleVal = String(payload.role || 'wali_kelas').trim().toLowerCase();
  if (targetRow !== -1 && String(rows[targetRow - 1][0]) === session.userId) {
    if (roleVal !== 'admin' || payload.statusAkun === 'Non-Aktif') {
      return { ok: false, message: 'Tidak dapat menonaktifkan atau mengubah peran akun Admin yang sedang aktif.' };
    }
  }
  const scopeVal = safeSheetText_(payload.scopeBidang || 'ALL');
  const permsJson = JSON.stringify(Array.isArray(payload.permissions) ? payload.permissions : []);

  if (targetRow !== -1) {
    const passHash = payload.password ? hashPassword_(payload.password) : rows[targetRow - 1][2];
    sheet.getRange(targetRow, 2, 1, 9).setValues([[
      username, passHash, safeSheetText_(payload.nama), roleVal,
      safeSheetText_(payload.kelasBinaan || ''), payload.statusAkun || 'Aktif',
      rows[targetRow - 1][7] || new Date(), scopeVal, permsJson
    ]]);
  } else {
    const prefix = roleVal === 'admin' ? 'ADM-' : roleVal === 'verifikator' ? 'VER-' : 'WL-';
    const id = prefix + Math.floor(Math.random() * 900 + 100);
    sheet.appendRow([
      id, username, hashPassword_(payload.password || '123456'),
      safeSheetText_(payload.nama), roleVal,
      safeSheetText_(payload.kelasBinaan || ''), payload.statusAkun || 'Aktif', new Date(),
      scopeVal, permsJson
    ]);
  }

  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetSheet: SHEETS.STAFF, actionType: 'STAFF_UPDATE',
    summary: 'Memperbarui akun staf/admin: ' + payload.nama + ' (' + username + ' / ' + roleVal + ')',
  });

  return { ok: true };
}

function handleImportStaffBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengimpor akun & petugas.' };
  const rowsInput = Array.isArray(payload && payload.rows) ? payload.rows : [];
  if (!rowsInput.length) return { ok: false, message: 'Tidak ada baris akun staf/petugas untuk diimpor.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const sheet = ensureSheet_(ss, SHEETS.STAFF, [
      'Staff_ID', 'Username', 'Password_Hash', 'Nama', 'Role',
      'Kelas_Binaan', 'Status_Akun', 'Created_At', 'Scope_Bidang', 'Permissions_JSON'
    ]);
    const S_COLS = 10;
    const lastRow = sheet.getLastRow();
    const sMatrix = lastRow >= 2
      ? sheet.getRange(2, 1, lastRow - 1, Math.max(sheet.getLastColumn(), S_COLS)).getValues().map(function(r) {
          return padMatrixRow_(r, S_COLS);
        })
      : [];

    const byId = {};
    const byUser = {};
    const byPendingNama = {};
    const usedIds = {};

    for (let i = 0; i < sMatrix.length; i++) {
      const id = String(sMatrix[i][0] || '').trim();
      const uname = String(sMatrix[i][1] || '').trim().toLowerCase();
      const nama = String(sMatrix[i][3] || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const stAkun = String(sMatrix[i][6] || '').trim().toLowerCase();
      if (id) {
        usedIds[id] = true;
        byId[id.toLowerCase()] = i;
      }
      if (uname) byUser[uname] = i;
      if (nama && stAkun === 'belum aktivasi') byPendingNama[nama] = i;
    }

    const defaultPermsByRole = {
      admin: ['ALL'],
      wali_kelas: ['lihat_monitoring', 'verifikasi_pra_ukin', 'kelola_grup_walas'],
      verifikator: ['verifikasi_lapor_diri'],
      petugas: ['isi_distribusi_serdik'],
    };

    const newRows = [];
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const now = new Date();

    const makeUniqueId = function(roleVal) {
      const prefix = roleVal === 'admin' ? 'ADM-' : roleVal === 'verifikator' ? 'VER-' : roleVal === 'petugas' ? 'PTG-' : 'WL-';
      let seq = 101;
      while (usedIds[prefix + seq]) seq++;
      const candidate = prefix + seq;
      usedIds[candidate] = true;
      return candidate;
    };

    for (let idx = 0; idx < rowsInput.length; idx++) {
      const item = rowsInput[idx];
      const staffIdIn = String(item.staffId || '').trim();
      const usernameIn = String(item.username || '').trim();
      const namaIn = String(item.nama || '').trim().replace(/\s+/g, ' ');
      if (!usernameIn || !namaIn) {
        skipped++;
        continue;
      }

      const normUser = usernameIn.toLowerCase();
      const normNama = namaIn.toLowerCase();
      let targetIdx = -1;
      if (staffIdIn && byId[staffIdIn.toLowerCase()] !== undefined) {
        targetIdx = byId[staffIdIn.toLowerCase()];
      } else if (byUser[normUser] !== undefined) {
        targetIdx = byUser[normUser];
      } else if (byPendingNama[normNama] !== undefined) {
        targetIdx = byPendingNama[normNama];
      }

      // Cek bentrok username dengan baris staf lain
      if (byUser[normUser] !== undefined && byUser[normUser] !== targetIdx) {
        skipped++;
        continue;
      }

      const rawRole = String(item.role || 'wali_kelas').trim().toLowerCase();
      const roleVal = ['admin', 'wali_kelas', 'verifikator', 'petugas'].indexOf(rawRole) !== -1 ? rawRole : 'wali_kelas';
      const statusAkun = String(item.statusAkun || 'Aktif').trim() || 'Aktif';
      const kelasBinaan = String(item.kelasBinaan || (roleVal === 'wali_kelas' ? '' : 'ALL')).trim() || 'ALL';
      const scopeBidang = String(item.scopeBidang || 'ALL').trim() || 'ALL';
      const perms = Array.isArray(item.permissions) && item.permissions.length
        ? item.permissions
        : (defaultPermsByRole[roleVal] || []);
      const permsJson = JSON.stringify(perms);

      if (targetIdx !== -1) {
        const curRow = targetIdx < sMatrix.length ? sMatrix[targetIdx] : newRows[targetIdx - sMatrix.length];
        if (String(curRow[0]) === String(session.userId) && (roleVal !== 'admin' || statusAkun.toLowerCase() === 'non-aktif')) {
          skipped++;
          continue;
        }
        const prevUserLower = String(curRow[1] || '').trim().toLowerCase();
        if (prevUserLower && prevUserLower !== normUser && byUser[prevUserLower] === targetIdx) {
          delete byUser[prevUserLower];
        }
        curRow[1] = usernameIn;
        if (item.password && String(item.password).trim()) {
          curRow[2] = hashPassword_(String(item.password).trim());
        }
        curRow[3] = safeSheetText_(namaIn);
        curRow[4] = roleVal;
        curRow[5] = safeSheetText_(kelasBinaan);
        curRow[6] = statusAkun;
        curRow[7] = curRow[7] || now;
        curRow[8] = safeSheetText_(scopeBidang);
        curRow[9] = permsJson;
        byUser[normUser] = targetIdx;
        if (targetIdx < sMatrix.length) updated++;
      } else {
        const newId = staffIdIn && !usedIds[staffIdIn] ? staffIdIn : makeUniqueId(roleVal);
        usedIds[newId] = true;
        const passHash = hashPassword_(String(item.password || '').trim() || '123456');
        const rowData = [
          newId,
          usernameIn,
          passHash,
          safeSheetText_(namaIn),
          roleVal,
          safeSheetText_(kelasBinaan),
          statusAkun,
          now,
          safeSheetText_(scopeBidang),
          permsJson,
        ];
        const newPos = sMatrix.length + newRows.length;
        newRows.push(rowData);
        byId[newId.toLowerCase()] = newPos;
        byUser[normUser] = newPos;
        inserted++;
      }
    }

    if (updated > 0 && sMatrix.length > 0) {
      sheet.getRange(2, 1, sMatrix.length, S_COLS).setValues(sMatrix);
    }
    if (newRows.length > 0) {
      sheet.getRange(2 + sMatrix.length, 1, newRows.length, S_COLS).setValues(newRows);
    }

    appendAuditLog_({
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: SHEETS.STAFF,
      actionType: 'STAFF_BATCH_IMPORT',
      summary: 'Import Akun & Petugas: ' + inserted + ' baru, ' + updated + ' diperbarui' + (skipped ? ', ' + skipped + ' dilewati' : ''),
      afterData: { inserted: inserted, updated: updated, skipped: skipped },
    });
    bumpDataVersion_();

    return { ok: true, data: { inserted: inserted, updated: updated, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}

function saveSettingImageIfOversized_(key, val) {
  const s = String(val || '');
  if (s.indexOf('data:image/') !== 0 || s.length <= 40000) return val;
  const m = s.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
  if (!m) return val;
  const mime = m[1];
  const ext = mime.indexOf('png') !== -1 ? 'png' : mime.indexOf('webp') !== -1 ? 'webp' : 'jpg';
  const folderInfo = getOrCreateFolderPath_(['06_Portal_Assets', 'Pengaturan_Gambar']);
  const folder = folderInfo.folder;
  const fileName = 'setting_' + String(key || 'asset').replace(/[^a-zA-Z0-9_-]/g, '') + '.' + ext;
  const old = folder.getFilesByName(fileName);
  while (old.hasNext()) old.next().setTrashed(true);
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), mime, fileName);
  const created = folder.createFile(blob);
  created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  logDriveFile_({
    fileId: created.getId(),
    kategori: 'Portal Assets',
    folderPath: folderInfo.path,
    namaFile: fileName,
    tipeFile: ext.toUpperCase(),
    urlFile: 'https://lh3.googleusercontent.com/d/' + created.getId(),
    dibuatOleh: 'admin',
  });
  return 'https://lh3.googleusercontent.com/d/' + created.getId();
}

function handleUpdateSystemSettings_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const ss = getMasterSpreadsheet_();
  const sheet = ss.getSheetByName(SHEETS.SETTINGS);
  const rows = sheet.getDataRange().getValues();
  const entries = payload.settings || {};
  const savedSummary = {};

  Object.keys(entries).forEach(function(k) {
    const cleanVal = saveSettingImageIfOversized_(k, entries[k]);
    savedSummary[k] = cleanVal;
    let found = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === k) { found = i + 1; break; }
    }
    if (found !== -1) {
      sheet.getRange(found, 2, 1, 4).setValues([[safeSheetText_(cleanVal), rows[found - 1][2], new Date(), session.nama]]);
    } else {
      sheet.appendRow([k, safeSheetText_(cleanVal), '', new Date(), session.nama]);
    }
  });

  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetSheet: SHEETS.SETTINGS, actionType: 'CONFIG_CHANGE',
    summary: 'Memperbarui System Settings global',
    afterData: savedSummary,
  });

  return { ok: true, data: getSystemSettingsMap_() };
}

function handleResetRevisi_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  const modul = payload.modul === 'rpl' ? 'rpl' : 'lapor-diri';
  const catatan = String(payload.catatan || 'Pengaturan kuota revisi oleh Admin').trim();
  let nextRevisi = Number(payload.targetRevisi);
  if (isNaN(nextRevisi) || payload.targetRevisi === undefined || payload.targetRevisi === null || payload.targetRevisi === '') {
    nextRevisi = 0;
  }
  nextRevisi = Math.max(0, Math.min(MAX_REVISI, Math.floor(nextRevisi)));

  const ss = getMasterSpreadsheet_();
  const sheetName = modul === 'rpl' ? SHEETS.RPL : SHEETS.LAPOR_DIRI;
  const colIdx = modul === 'rpl' ? COL_RPL_STATUS_REVISI + 1 : COL_LAPOR_STATUS_REVISI + 1;
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return { ok: false, message: 'Sheet belum ada.' };

  const rowIdx = findUniqueNoPesertaRow_(sheet, noAkun);
  if (rowIdx === -1) return { ok: false, message: 'Peserta belum memiliki data pada modul ini.' };

  const beforeVal = sheet.getRange(rowIdx, colIdx).getValue();
  sheet.getRange(rowIdx, colIdx).setValue(nextRevisi);

  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetNoAkun: noAkun, targetSheet: sheetName, actionType: 'RESET_REVISI',
    summary: 'Mengatur kuota revisi ' + modul + ' menjadi ' + nextRevisi + '/' + MAX_REVISI + ' (Sisa ' + (MAX_REVISI - nextRevisi) + 'x edit)',
    beforeData: { revisiStatus: beforeVal },
    afterData: { revisiStatus: nextRevisi },
    catatan: catatan,
  });

  return { ok: true };
}

function handlePlotVerifikator_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  const type = payload.type === 'ukin' ? 'ukin' : payload.type === 'rpl' ? 'rpl' : 'linieritas';
  const staffId = String(payload.staffId || '').trim();
  const ss = getMasterSpreadsheet_();
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  const rowIdx = findUniqueNoPesertaRow_(pSheet, noAkun);
  if (rowIdx === -1) return { ok: false, message: 'Peserta tidak ditemukan.' };
  const col = type === 'ukin' ? 31 : type === 'rpl' ? 32 : 30;
  pSheet.getRange(rowIdx, col).setValue(safeSheetText_(staffId));
  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetNoAkun: noAkun, targetSheet: SHEETS.PESERTA, actionType: 'PLOTTING_VERIFIKATOR',
    summary: 'Plotting ' + type + ' -> ' + (staffId || 'Auto'),
    afterData: { type: type, staffId: staffId },
  });
  return { ok: true };
}

function handleVerifyRpl_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const noAkun = cleanNoPeserta_(payload.noAkun || '');
  const ss = getMasterSpreadsheet_();
  const rSheet = ss.getSheetByName(SHEETS.RPL);
  const rowIdx = findUniqueNoPesertaRow_(rSheet, noAkun);
  if (rowIdx === -1) return { ok: false, message: 'Peserta belum mengisi RPL.' };
  rSheet.getRange(rowIdx, 10, 1, 2).setValues([[
    safeSheetText_(payload.verifStatus || 'Menunggu Verifikasi'),
    safeSheetText_(payload.catatanVerifikator || '')
  ]]);
  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetNoAkun: noAkun, targetSheet: SHEETS.RPL, actionType: 'VERIFIKASI',
    summary: 'Verifikasi RPL: ' + (payload.verifStatus || ''),
    catatan: payload.catatanVerifikator || '',
  });
  return { ok: true };
}

function handleExportBackup_(session) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const ss = getMasterSpreadsheet_();
  const readSheet = function(name) {
    const sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 1) return [];
    return sh.getDataRange().getValues();
  };
  const sheetsSnapshot = {
    pesertaRaw: readSheet(SHEETS.PESERTA),
    staffRaw: readSheet(SHEETS.STAFF),
    modulRaw: readSheet(SHEETS.MODUL_CONFIG),
    settingsRaw: readSheet(SHEETS.SETTINGS),
    laporDiriRaw: readSheet(SHEETS.LAPOR_DIRI),
    rplRaw: readSheet(SHEETS.RPL),
    nilaiRplRaw: readSheet(SHEETS.NILAI_RPL),
    praUkinRaw: readSheet(SHEETS.PRA_UKIN),
    verifikasiRaw: readSheet(SHEETS.VERIFIKASI_LAPOR_DIRI),
    induksiRaw: readSheet(SHEETS.KELAS_INDUKSI),
    verifikasiIdentitasRaw: readSheet(SHEETS.VERIFIKASI_IDENTITAS),
    sklRaw: readSheet(SHEETS.SKL),
    logFileDriveRaw: readSheet(SHEETS.LOG_FILE_DRIVE),
    serdikRaw: readSheet(SHEETS.SERTIFIKAT_PENDIDIK),
    distribusiRaw: readSheet(SHEETS.DISTRIBUSI_SERDIK),
    logUpdateRaw: readSheet(SHEETS.LOG_UPDATE),
  };
  const mon = handleGetMonitoring_(session, {});
  const list = mon.ok ? mon.data.peserta : [];
  const laporMap = {};
  const rplMap = {};
  const praMap = {};
  list.forEach(function(p) {
    if (p.laporDiri && p.laporDiri.filled) laporMap[p.noAkun] = p.laporDiri;
    if (p.rpl && p.rpl.filled) rplMap[p.noAkun] = p.rpl;
    if (p.praUkin && (p.praUkin.linkVideo || p.praUkin.linkPerangkat)) praMap[p.noAkun] = p.praUkin;
  });
  return {
    ok: true,
    data: {
      counts: {
        peserta: list.length,
        laporDiri: Object.keys(laporMap).length,
        verifikasi: Math.max(0, sheetsSnapshot.verifikasiRaw.length - 1),
        rpl: Object.keys(rplMap).length,
        praUkin: Object.keys(praMap).length,
        staff: mon.ok ? mon.data.staff.length : 0,
        logUpdate: Math.max(0, sheetsSnapshot.logUpdateRaw.length - 1),
      },
      snapshot: {
        peserta: list,
        laporDiri: laporMap,
        rpl: rplMap,
        praUkin: praMap,
        staff: mon.ok ? mon.data.staff : [],
        sheetsSnapshot: sheetsSnapshot,
      },
    },
  };
}

function handleRestoreDatabase_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const snap = payload && payload.snapshot ? payload.snapshot : null;
  if (!snap || !snap.sheetsSnapshot) {
    return { ok: false, message: 'File backup tidak berisi snapshot worksheet GAS.' };
  }
  const ss = getMasterSpreadsheet_();
  const mapping = [
    [SHEETS.PESERTA, snap.sheetsSnapshot.pesertaRaw],
    [SHEETS.LAPOR_DIRI, snap.sheetsSnapshot.laporDiriRaw],
    [SHEETS.RPL, snap.sheetsSnapshot.rplRaw],
    [SHEETS.NILAI_RPL, snap.sheetsSnapshot.nilaiRplRaw],
    [SHEETS.PRA_UKIN, snap.sheetsSnapshot.praUkinRaw],
    [SHEETS.VERIFIKASI_LAPOR_DIRI, snap.sheetsSnapshot.verifikasiRaw],
    [SHEETS.KELAS_INDUKSI, snap.sheetsSnapshot.induksiRaw],
    [SHEETS.VERIFIKASI_IDENTITAS, snap.sheetsSnapshot.verifikasiIdentitasRaw],
    [SHEETS.SKL, snap.sheetsSnapshot.sklRaw],
    [SHEETS.LOG_FILE_DRIVE, snap.sheetsSnapshot.logFileDriveRaw],
    [SHEETS.SERTIFIKAT_PENDIDIK, snap.sheetsSnapshot.serdikRaw],
    [SHEETS.DISTRIBUSI_SERDIK, snap.sheetsSnapshot.distribusiRaw],
    [SHEETS.MODUL_CONFIG, snap.sheetsSnapshot.modulRaw],
    [SHEETS.SETTINGS, snap.sheetsSnapshot.settingsRaw],
  ];
  mapping.forEach(function(pair) {
    const sh = ss.getSheetByName(pair[0]);
    const data = pair[1];
    if (sh && Array.isArray(data) && data.length > 0 && Array.isArray(data[0]) && data[0].length > 0) {
      sh.clearContents();
      sh.getRange(1, 1, data.length, data[0].length).setValues(data);
    }
  });
  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetSheet: 'System_Backup', actionType: 'RESTORE_DB',
    summary: 'Restore worksheet master dari file backup JSON',
  });
  return { ok: true };
}

function handleResetDatabase_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  if (!payload || !payload.backupFileName) {
    return { ok: false, message: 'Wajib mengunduh file backup sebelum menjalankan reset.' };
  }
  const ss = getMasterSpreadsheet_();
  const clearRowsOnly = function(sheetName) {
    const sh = ss.getSheetByName(sheetName);
    if (sh && sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
    }
  };
  const scope = String(payload.scope || '');
  if (scope === 'lapor-diri') {
    clearRowsOnly(SHEETS.LAPOR_DIRI);
    clearRowsOnly(SHEETS.VERIFIKASI_LAPOR_DIRI);
  } else if (scope === 'rpl') {
    clearRowsOnly(SHEETS.RPL);
    clearRowsOnly(SHEETS.NILAI_RPL);
  } else if (scope === 'pra-ukin') {
    clearRowsOnly(SHEETS.PRA_UKIN);
  } else if (scope === 'peserta' || scope === 'all') {
    clearRowsOnly(SHEETS.PESERTA);
    clearRowsOnly(SHEETS.LAPOR_DIRI);
    clearRowsOnly(SHEETS.VERIFIKASI_LAPOR_DIRI);
    clearRowsOnly(SHEETS.RPL);
    clearRowsOnly(SHEETS.NILAI_RPL);
    clearRowsOnly(SHEETS.PRA_UKIN);
    clearRowsOnly(SHEETS.KELAS_INDUKSI);
    clearRowsOnly(SHEETS.VERIFIKASI_IDENTITAS);
    clearRowsOnly(SHEETS.SKL);
    clearRowsOnly(SHEETS.SERTIFIKAT_PENDIDIK);
    clearRowsOnly(SHEETS.DISTRIBUSI_SERDIK);
  } else {
    return { ok: false, message: 'Scope reset tidak dikenal.' };
  }
  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetSheet: 'System_Backup', actionType: 'RESET_DB',
    summary: 'Reset database [' + scope + '] dengan backup: ' + payload.backupFileName,
  });
  return { ok: true };
}

// ==================== NON-DESTRUCTIVE DATABASE SCHEMA MIGRATOR ====================

function normalizeSchemaHeader_(h) {
  return String(h === null || h === undefined ? '' : h)
    .trim()
    .toLowerCase()
    .replace(/[\s_./-]+/g, '');
}

function getCanonicalDatabaseSchemas_() {
  return [
    {
      name: SHEETS.PESERTA,
      headers: getPesertaSheetHeaders_(),
      aliases: {
        nomorakun: 'noakun',
        nopeserta: 'noakun',
        namalengkap: 'nama',
        tempattugas: 'tempattugas',
        notelepon: 'telp',
        hp: 'telp',
        provinsitugas: 'provinsitempattugas',
        kabupatentugas: 'kabupatentempattugas',
      },
      textIdHeaders: ['No_Akun', 'NIM', 'Telp', 'NPK_NUPTK', 'NIK', 'NIP', 'WA_Wali_Kelas', 'RT', 'RW', 'Kode_Pos'],
    },
    {
      name: SHEETS.STAFF,
      headers: [
        'Staff_ID', 'Username', 'Password_Hash', 'Nama', 'Role', 'Kelas_Binaan', 'Status_Akun', 'Created_At',
        'Scope_Bidang', 'Permissions_JSON'
      ],
      aliases: {},
      textIdHeaders: ['Staff_ID'],
    },
    {
      name: SHEETS.MODUL_CONFIG,
      headers: [
        'Module_Key', 'Nama_Menu', 'Icon_Name', 'Status_Layanan', 'Visibilitas',
        'Tipe', 'Target_Route_Or_URL', 'Pesan_Tutup', 'Urutan', 'Updated_At', 'Countdown_Target', 'Target_Role'
      ],
      aliases: {},
      textIdHeaders: ['Module_Key'],
    },
    {
      name: SHEETS.SETTINGS,
      headers: ['Key', 'Value', 'Description', 'Updated_At', 'Updated_By'],
      aliases: {},
      textIdHeaders: ['Key'],
    },
    {
      name: SHEETS.LAPOR_DIRI,
      headers: getLaporDiriSheetHeaders_(),
      aliases: {
        noakun: 'nomorakun',
        nopeserta: 'nomorakun',
        statusperkawinan: 'statusperkwainan',
        namasesuaiijazahs1: 'namasesuaiijazah',
      },
      textIdHeaders: [
        'Nomor Akun', 'NPK', 'NUPTK', 'NISN', 'NIP', 'Nomor Telepon', 'Nomor Kontak Darurat',
        'RT Rumah', 'RW Rumah', 'Kode Pos Rumah', 'RT Sekolah', 'RW Sekolah', 'Kode Pos Sekolah'
      ],
    },
    {
      name: SHEETS.VERIFIKASI_LAPOR_DIRI,
      headers: ['No_Akun', 'Linearity_Status', 'Linearity_Reason', 'Updated_At', 'Updated_By'],
      aliases: { nopeserta: 'noakun', nomorakun: 'noakun' },
      textIdHeaders: ['No_Akun'],
    },
    {
      name: SHEETS.RPL,
      headers: [
        'Timestamp', 'No_Peserta', 'Nama_Lengkap', 'Pedagogik', 'Perangkat',
        'Profesional', 'Administrasi', 'Inovasi', 'Status_Revisi', 'Verif_Status', 'Catatan_Verifikator',
        'NIM', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
      ],
      aliases: { noakun: 'nopeserta', nomorakun: 'nopeserta' },
      textIdHeaders: ['No_Peserta', 'NIM'],
    },
    {
      name: SHEETS.NILAI_RPL,
      headers: [
        'No_Akun', 'Scores_JSON', 'Rata_Rata', 'Catatan_Akhir', 'Assessed_By', 'Assessed_At',
        'NIM', 'Nama_Lengkap', 'Bidang_Studi', 'Kelas', 'Wali_Kelas'
      ],
      aliases: { nopeserta: 'noakun', nomorakun: 'noakun' },
      textIdHeaders: ['No_Akun', 'NIM'],
    },
    {
      name: SHEETS.PRA_UKIN,
      headers: [
        'No_Akun', 'NIM', 'Nama', 'Link_Video', 'Link_Perangkat',
        'Verif_Video', 'Verif_Perangkat', 'Catatan_Video', 'Catatan_Perangkat', 'Verifikator', 'Updated_At',
        'Bidang_Studi', 'Kelas', 'Wali_Kelas'
      ],
      aliases: { nopeserta: 'noakun', nomorakun: 'noakun' },
      textIdHeaders: ['No_Akun', 'NIM'],
    },
    {
      name: SHEETS.LOG_UPDATE,
      headers: [
        'Log_ID', 'Timestamp', 'Actor_Role', 'Actor_ID', 'Actor_Name', 'Target_No_Akun',
        'Target_Nama', 'Target_Sheet', 'Action_Type', 'Summary', 'Before_Data_JSON',
        'After_Data_JSON', 'Catatan', 'Bukti_URL'
      ],
      aliases: {},
      textIdHeaders: ['Log_ID', 'Target_No_Akun'],
    },
    {
      name: SHEETS.PERIODS || 'Periods_Master',
      headers: getPeriodsMasterHeaders_(),
      aliases: {},
      textIdHeaders: ['Period_ID'],
    },
    {
      name: SHEETS.KELAS_INDUKSI,
      headers: getKelasInduksiHeaders_(),
      aliases: { nopeserta: 'noakun', nomorakun: 'noakun' },
      textIdHeaders: ['No_Akun', 'NIM', 'WA_Dosen'],
    },
    {
      name: SHEETS.VERIFIKASI_IDENTITAS,
      headers: getVerifikasiIdentitasHeaders_(),
      aliases: { nopeserta: 'noakun', nomorakun: 'noakun' },
      textIdHeaders: ['No_Akun', 'NIM', 'NIK_Awal', 'NIK_Perbaikan', 'NIK_Final'],
    },
    {
      name: SHEETS.SKL,
      headers: getSklHeaders_(),
      aliases: { nopeserta: 'noakun', nomorakun: 'noakun' },
      textIdHeaders: ['No_Akun', 'NIM', 'PISN', 'No_Register', 'No_Seri'],
    },
    {
      name: SHEETS.LOG_FILE_DRIVE,
      headers: getLogFileDriveHeaders_(),
      aliases: {},
      textIdHeaders: ['File_ID', 'No_Akun'],
    },
    {
      name: SHEETS.SERTIFIKAT_PENDIDIK,
      headers: getSerdikHeaders_(),
      aliases: { nopeserta: 'noakun', nomorakun: 'noakun' },
      textIdHeaders: ['No_Akun', 'NIM'],
    },
    {
      name: SHEETS.DISTRIBUSI_SERDIK,
      headers: getDistribusiSerdikHeaders_(),
      aliases: { nopeserta: 'noakun', nomorakun: 'noakun' },
      textIdHeaders: ['No_Akun', 'NIM', 'Nomor_Telepon', 'RT', 'RW', 'Kode_Pos', 'Nomor_Resi'],
    },
  ];
}

function reconcileSheetSchema_(ss, spec) {
  const name = spec.name;
  const canonical = spec.headers;
  const aliases = spec.aliases || {};
  const textIdSet = {};
  (spec.textIdHeaders || []).forEach(function(h) {
    textIdSet[normalizeSchemaHeader_(h)] = true;
  });

  const canonicalKey = function(h) {
    const n = normalizeSchemaHeader_(h);
    return aliases[n] || n;
  };

  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, canonical.length).setValues([canonical]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return {
      sheetName: name,
      status: 'CREATED',
      addedColumns: canonical.slice(),
      shifted: false,
      preservedRows: 0,
      extraColumnsKept: 0,
    };
  }

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow === 0 || lastCol === 0) {
    sheet.getRange(1, 1, 1, canonical.length).setValues([canonical]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return {
      sheetName: name,
      status: 'INITIALIZED_HEADER',
      addedColumns: canonical.slice(),
      shifted: false,
      preservedRows: 0,
      extraColumnsKept: 0,
    };
  }

  const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  let alreadyExact = lastCol >= canonical.length;
  if (alreadyExact) {
    for (let c = 0; c < canonical.length; c++) {
      if (canonicalKey(headerRow[c]) !== normalizeSchemaHeader_(canonical[c])) {
        alreadyExact = false;
        break;
      }
    }
  }

  if (alreadyExact) {
    return {
      sheetName: name,
      status: 'UP_TO_DATE',
      addedColumns: [],
      shifted: false,
      preservedRows: Math.max(0, lastRow - 1),
      extraColumnsKept: Math.max(0, lastCol - canonical.length),
    };
  }

  // Petakan indeks kolom lama berdasarkan urutan kemunculan header (aman untuk header duplikat seperti File Ijazah S1)
  const queueByNorm = {};
  for (let oldCol = 0; oldCol < headerRow.length; oldCol++) {
    const k = canonicalKey(headerRow[oldCol]);
    if (!k) continue;
    if (!queueByNorm[k]) queueByNorm[k] = [];
    queueByNorm[k].push(oldCol);
  }

  const usedOldCol = {};
  const mappedOldCols = [];
  const addedColumns = [];
  let shifted = false;

  for (let c = 0; c < canonical.length; c++) {
    const targetNorm = normalizeSchemaHeader_(canonical[c]);
    const pool = queueByNorm[targetNorm];
    if (pool && pool.length > 0) {
      const srcCol = pool.shift();
      usedOldCol[srcCol] = true;
      mappedOldCols.push(srcCol);
      if (srcCol !== c) shifted = true;
    } else {
      mappedOldCols.push(-1);
      addedColumns.push(canonical[c]);
      if (c < lastCol) shifted = true;
    }
  }

  // Pertahankan seluruh kolom tambahan non-kanonik yang sudah terisi agar tidak ada data yang terbuang
  const extraHeaders = [];
  for (let oldCol = 0; oldCol < headerRow.length; oldCol++) {
    if (usedOldCol[oldCol]) continue;
    const rawH = String(headerRow[oldCol] || '').trim();
    if (!rawH) continue;
    extraHeaders.push(rawH);
    mappedOldCols.push(oldCol);
  }

  const finalHeaders = canonical.concat(extraHeaders);
  const matrix = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const displayMatrix = lastRow > 1 ? sheet.getRange(1, 1, lastRow, lastCol).getDisplayValues() : [];
  const outMatrix = [finalHeaders];

  for (let r = 1; r < matrix.length; r++) {
    const oldRow = matrix[r];
    const oldDispRow = displayMatrix[r] || [];
    const newRow = [];
    for (let dstCol = 0; dstCol < mappedOldCols.length; dstCol++) {
      const srcCol = mappedOldCols[dstCol];
      if (srcCol === -1) {
        newRow.push('');
        continue;
      }
      const val = oldRow[srcCol];
      const dstNorm = normalizeSchemaHeader_(finalHeaders[dstCol]);
      if (textIdSet[dstNorm] && val !== '' && val !== null && val !== undefined) {
        const disp = String(oldDispRow[srcCol] || val).trim();
        newRow.push(/^0\d+$/.test(disp) || /^\d{11,}$/.test(disp) || /^[=+\-@]/.test(disp) ? "'" + disp : disp);
      } else {
        newRow.push(val);
      }
    }
    outMatrix.push(newRow);
  }

  if (lastCol > finalHeaders.length) {
    sheet.getRange(1, finalHeaders.length + 1, lastRow, lastCol - finalHeaders.length).clearContent();
  }
  sheet.getRange(1, 1, outMatrix.length, finalHeaders.length).setValues(outMatrix);
  sheet.getRange(1, 1, 1, finalHeaders.length).setFontWeight('bold');
  sheet.setFrozenRows(1);

  return {
    sheetName: name,
    status: 'MIGRATED',
    addedColumns: addedColumns,
    shifted: shifted,
    preservedRows: Math.max(0, lastRow - 1),
    extraColumnsKept: extraHeaders.length,
  };
}

function runDatabaseSchemaMigration_(preserveDefaultModulsAndSettings) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    try { ss.setSpreadsheetTimeZone('Asia/Jakarta'); } catch (e) {}
    const schemas = getCanonicalDatabaseSchemas_();
    const results = schemas.map(function(spec) {
      return reconcileSheetSchema_(ss, spec);
    });
    // Sinkronkan kolom identitas standar (No_Akun, NIM, Nama_Lengkap, Bidang_Studi, Kelas, Wali_Kelas) di seluruh sheet operasional
    // tanpa menimpa sheet sumber Data_Peserta maupun Data_Lapor_Diri.
    syncChildSheetsIdentityAll_(ss);

    // Pastikan minimal ada 1 admin bila Users_Staff kosong (tidak menimpa staf yang ada)
    const staffSheet = ss.getSheetByName(SHEETS.STAFF);
    if (staffSheet && staffSheet.getLastRow() === 1) {
      staffSheet.appendRow(['ADM-01', 'admin', hashPassword_('admin123'), 'Administrator PPG', 'admin', 'ALL', 'Aktif', new Date(), 'ALL', '["ALL"]']);
    }

    // Tambahkan hanya modul inti yang belum ada (tidak menimpa pengaturan modul yang sudah diubah admin)
    const modSheet = ss.getSheetByName(SHEETS.MODUL_CONFIG);
    const defaultMods = getDefaultCoreModuls_();
    if (modSheet) {
      const existingModKeys = {};
      if (modSheet.getLastRow() >= 2) {
        modSheet.getRange(2, 1, modSheet.getLastRow() - 1, 1).getValues().forEach(function(r) {
          if (r[0]) existingModKeys[String(r[0]).trim()] = true;
        });
      }
      const missingMods = defaultMods.filter(function(m) { return !existingModKeys[m[0]]; });
      if (missingMods.length > 0 && preserveDefaultModulsAndSettings !== false) {
        modSheet.getRange(modSheet.getLastRow() + 1, 1, missingMods.length, 12).setValues(missingMods);
      }
    }

    // Tambahkan hanya key System_Settings yang belum ada (tidak menimpa konfigurasi yang sudah disimpan admin)
    const setSheet = ss.getSheetByName(SHEETS.SETTINGS);
    const defaultSettings = [
      ['namaBatch', 'PPG Daljab Batch 1 Tahun 2026', 'Nama batch aktif'],
      ['templatePakta', 'https://drive.google.com', 'Tautan template Pakta Integritas Lapor Diri'],
      ['contohFoto', 'https://drive.google.com', 'Tautan contoh Pas Foto 4x6 background merah'],
      ['pesanSambutan', 'Selamat datang di Portal PPG Terintegrasi UIN Jakarta', 'Teks banner dashboard'],
      ['globalClosedTitle', 'Portal PPG Sedang Ditutup Sementara', 'Judul layar countdown penutupan portal'],
      ['globalClosedMessage', 'Layanan peserta sedang dipersiapkan oleh Tim LPTK.', 'Pesan layar countdown penutupan portal'],
      ['globalCountdownLabel', 'Portal Dibuka Kembali Dalam', 'Label countdown global'],
      ['rplRequireLaporDiri', 'Ya', 'Wajibkan peserta menyelesaikan Lapor Diri sebelum mengakses RPL (Ya/Tidak)'],
      ['rplLockTitle', 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu', 'Judul pengumuman saat RPL terkunci sebelum Lapor Diri'],
      ['rplLockMessage', 'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.', 'Redaksi pengumuman saat RPL terkunci sebelum Lapor Diri'],
      ['juknisVerifikasiUrl', 'https://drive.google.com/file/d/1gZKpj8VJGP8r1JcDZgPUzAxkWLbnYhiZ/view?usp=sharing', 'Tautan Juknis Verifikasi Linieritas peserta'],
      ['Rpl_Rubrik_JSON', JSON.stringify(getDefaultRplRubrik_()), 'Rubrik penilaian RPL default'],
    ];
    if (setSheet) {
      const existingKeys = {};
      if (setSheet.getLastRow() >= 2) {
        setSheet.getRange(2, 1, setSheet.getLastRow() - 1, 1).getValues().forEach(function(r) {
          if (r[0]) existingKeys[String(r[0]).trim()] = true;
        });
      }
      const missingSettingRows = defaultSettings
        .filter(function(item) { return !existingKeys[item[0]]; })
        .map(function(item) { return [item[0], item[1], item[2], new Date(), 'system']; });
      if (missingSettingRows.length > 0) {
        setSheet.getRange(setSheet.getLastRow() + 1, 1, missingSettingRows.length, 5).setValues(missingSettingRows);
      }
    }

    bumpDataVersion_();
    return results;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mengisi / memperbarui otomatis kolom identitas standar (NIM, Nama_Lengkap, Bidang_Studi, Kelas, Wali_Kelas)
 * pada sheet-sheet yang diisi peserta maupun petugas. Nilai yang belum ada diisi '-'.
 * TIDAK PERNAH menimpa Data_Peserta maupun data isi Data_Lapor_Diri.
 */
function syncChildSheetsIdentityAll_(ss) {
  const pSheet = ss.getSheetByName(SHEETS.PESERTA);
  if (!pSheet || pSheet.getLastRow() < 2) return;
  const pRows = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, Math.max(pSheet.getLastColumn(), 26)).getValues();
  const master = {};
  for (let i = 0; i < pRows.length; i++) {
    const k = normalizeNoPeserta_(pRows[i][1]);
    if (!k) continue;
    master[k] = {
      nim: cleanNoPeserta_(pRows[i][2]) || '-',
      nama: String(pRows[i][3] || '').trim() || '-',
      bidang: String(pRows[i][7] || '').trim() || '-',
      kelas: String(pRows[i][19] || '').trim() || '-',
      walas: String(pRows[i][25] || '').trim() || '-',
    };
  }

  // Fallback NIM dari Data_Serdik
  const sdSheet = ss.getSheetByName(SHEETS.SERTIFIKAT_PENDIDIK);
  if (sdSheet && sdSheet.getLastRow() >= 2) {
    const sdRows = sdSheet.getRange(2, 1, sdSheet.getLastRow() - 1, 2).getValues();
    for (let i = 0; i < sdRows.length; i++) {
      const k = normalizeNoPeserta_(sdRows[i][0]);
      const nimS = cleanNoPeserta_(sdRows[i][1]);
      if (k && master[k] && (!master[k].nim || master[k].nim === '-') && nimS) {
        master[k].nim = nimS;
      }
    }
  }

  // Prioritas Nama: Verifikasi Identitas -> Lapor Diri -> Data_Peserta
  const lSheet = ss.getSheetByName(SHEETS.LAPOR_DIRI);
  if (lSheet && lSheet.getLastRow() >= 2) {
    const lRows = lSheet.getRange(2, 1, lSheet.getLastRow() - 1, 3).getValues();
    for (let i = 0; i < lRows.length; i++) {
      const k = normalizeNoPeserta_(lRows[i][1]);
      const nm = String(lRows[i][2] || '').trim();
      if (k && master[k] && nm) master[k].nama = nm;
    }
  }
  const vSheet = ss.getSheetByName(SHEETS.VERIFIKASI_IDENTITAS);
  if (vSheet && vSheet.getLastRow() >= 2) {
    const vRows = vSheet.getRange(2, 1, vSheet.getLastRow() - 1, 12).getValues();
    for (let i = 0; i < vRows.length; i++) {
      const k = normalizeNoPeserta_(vRows[i][0]);
      const nm = String(vRows[i][11] || '').trim();
      if (k && master[k] && nm) master[k].nama = nm;
    }
  }

  const syncSheetCols = function(sheetName, keyCol1, mapping) {
    const sh = ss.getSheetByName(sheetName);
    if (!sh || sh.getLastRow() < 2) return;
    const totalRows = sh.getLastRow() - 1;
    const maxCol = Math.max.apply(null, [keyCol1].concat(Object.values(mapping)));
    if (sh.getLastColumn() < maxCol) {
      // Pastikan kolom sudah ada (migrasi header sudah jalan sebelumnya)
      return;
    }
    const keys = sh.getRange(2, keyCol1, totalRows, 1).getValues();
    const colsData = {};
    Object.keys(mapping).forEach(function(field) {
      const col = mapping[field];
      colsData[field] = sh.getRange(2, col, totalRows, 1).getValues();
    });
    let changed = false;
    for (let r = 0; r < totalRows; r++) {
      const k = normalizeNoPeserta_(keys[r][0]);
      const m = k ? master[k] : null;
      if (!m) continue;
      Object.keys(mapping).forEach(function(field) {
        const nextVal = field === 'nim' ? ("'" + (m.nim || '-')) : safeSheetText_(m[field] || '-');
        const curRaw = String(colsData[field][r][0] === null || colsData[field][r][0] === undefined ? '' : colsData[field][r][0]);
        const compareTarget = field === 'nim' ? (m.nim || '-') : (m[field] || '-');
        if (curRaw !== compareTarget) {
          colsData[field][r][0] = nextVal;
          changed = true;
        }
      });
    }
    if (changed) {
      Object.keys(mapping).forEach(function(field) {
        sh.getRange(2, mapping[field], totalRows, 1).setValues(colsData[field]);
      });
    }
  };

  // Sinkronkan hanya kolom metadata identitas (NIM, Bidang_Studi, Kelas, Wali_Kelas, atau Nama_Lengkap di sheet turunan)
  syncSheetCols(SHEETS.LAPOR_DIRI, 2, { nim: 71, bidang: 72, kelas: 73, walas: 74 });
  syncSheetCols(SHEETS.RPL, 2, { nama: 3, nim: 12, bidang: 13, kelas: 14, walas: 15 });
  syncSheetCols(SHEETS.NILAI_RPL, 1, { nim: 7, nama: 8, bidang: 9, kelas: 10, walas: 11 });
  syncSheetCols(SHEETS.PRA_UKIN, 1, { nim: 2, nama: 3, bidang: 12, kelas: 13, walas: 14 });
  syncSheetCols(SHEETS.KELAS_INDUKSI, 1, { nim: 2, nama: 3, bidang: 11, kelas: 12, walas: 13 });
  syncSheetCols(SHEETS.VERIFIKASI_IDENTITAS, 1, { nim: 2, bidang: 3, kelas: 4, nama: 33, walas: 34 });
  syncSheetCols(SHEETS.SKL, 1, { nim: 2, nama: 3, bidang: 4, kelas: 5, walas: 23 });
  syncSheetCols(SHEETS.DISTRIBUSI_SERDIK, 1, { nim: 2, nama: 3, bidang: 4, kelas: 27, walas: 28 });
}

function handleImportNimBatch_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengunggah NIM.' };
  const rowsInput = Array.isArray(payload && payload.rows) ? payload.rows : [];
  if (!rowsInput.length) return { ok: false, message: 'Data NIM kosong.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = getMasterSpreadsheet_();
    const pSheet = ensurePesertaSheetColumns_(ss);
    const lastRow = pSheet.getLastRow();
    if (lastRow < 2) return { ok: false, message: 'Data_Peserta masih kosong.' };

    const pData = pSheet.getRange(2, 1, lastRow - 1, 21).getValues();
    const indexMap = {};
    for (let i = 0; i < pData.length; i++) {
      const k = normalizeNoPeserta_(pData[i][1]);
      if (k) indexMap[k] = i;
    }

    const serdikSheet = ss.getSheetByName(SHEETS.SERTIFIKAT_PENDIDIK);
    const serdikData = serdikSheet && serdikSheet.getLastRow() >= 2
      ? serdikSheet.getRange(2, 1, serdikSheet.getLastRow() - 1, 2).getValues()
      : [];
    const serdikMap = {};
    for (let i = 0; i < serdikData.length; i++) {
      const k = normalizeNoPeserta_(serdikData[i][0]);
      if (k) serdikMap[k] = i;
    }

    let updated = 0;
    let skipped = 0;
    let serdikSynced = 0;

    rowsInput.forEach(function(item) {
      const norm = normalizeNoPeserta_(item.noAkun || '');
      const nim = cleanNoPeserta_(item.nim || '');
      if (!norm || !nim || indexMap[norm] === undefined) {
        skipped++;
        return;
      }
      const pRowRef = pData[indexMap[norm]];
      if (String(pRowRef[20] || 'Aktif').trim().toLowerCase() === 'non-aktif') {
        skipped++;
        return;
      }
      pRowRef[2] = "'" + nim;
      updated++;
      if (serdikMap[norm] !== undefined) {
        serdikData[serdikMap[norm]][1] = "'" + nim;
        serdikSynced++;
      }
    });

    if (updated > 0) {
      pSheet.getRange(2, 1, pData.length, 21).setValues(pData);
    }
    if (serdikSheet && serdikSynced > 0) {
      serdikSheet.getRange(2, 1, serdikData.length, 2).setValues(serdikData);
    }

    if (!payload.isChunk || payload.isFinalChunk) {
      try { syncChildSheetsIdentityAll_(ss); } catch (e) {}
      appendAuditLog_({
        actorRole: session.role,
        actorId: session.userId,
        actorName: session.nama,
        targetSheet: SHEETS.PESERTA,
        actionType: 'NIM_IMPORT',
        summary: 'Upload Batch NIM (Acuan Nomor Akun): ' + updated + ' diperbarui' + (skipped ? ', ' + skipped + ' dilewati' : ''),
        afterData: { inserted: 0, updated: updated, skipped: skipped },
      });
    } else {
      bumpDataVersion_();
    }

    return { ok: true, data: { inserted: 0, updated: updated, skipped: skipped } };
  } finally {
    lock.releaseLock();
  }
}
