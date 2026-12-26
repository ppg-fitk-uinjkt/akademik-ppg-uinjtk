/**
 * ============================================================================
 *  WEB OF SERVICES (API GATEWAY & SERVICE TOKEN LINTAS WEB)
 *  Memungkinkan aplikasi web lain membaca data Portal PPG secara aman
 *  menggunakan Service Token (X-Service-Token / Authorization: Bearer WOS-...)
 *  tanpa mengekspos GAS_API_SECRET atau sesi SSO Admin.
 * ============================================================================
 */

const WOS_AVAILABLE_SCOPES = [
  'peserta',
  'lapor_diri',
  'rpl',
  'pra_ukin',
  'verif_identitas',
  'skl',
  'serdik',
  'distribusi_serdik',
  'kelas_induksi',
  'ringkasan',
];

function getWosTokenHeaders_() {
  return [
    'Token_ID', 'Nama_Aplikasi', 'Deskripsi', 'Token_Hash', 'Token_Prefix',
    'Scopes_JSON', 'Status', 'Expires_At', 'Allowed_Origin',
    'Request_Count', 'Last_Used_At', 'Created_At', 'Created_By'
  ];
}

function getWosLogHeaders_() {
  return [
    'Timestamp', 'Token_ID', 'Nama_Aplikasi', 'Dataset', 'Status', 'Origin', 'Jumlah_Data', 'Catatan'
  ];
}

function sha256Hex_(raw) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(raw || ''), Utilities.Charset.UTF_8);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    const v = (bytes[i] + 256) % 256;
    hex += (v < 16 ? '0' : '') + v.toString(16);
  }
  return hex;
}

function generateServiceToken_() {
  const p1 = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  const p2 = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  const plain = 'WOS-' + p1 + '-' + p2;
  const prefix = plain.slice(0, 10) + '••••' + plain.slice(-4);
  return { plain: plain, hash: sha256Hex_(plain), prefix: prefix };
}

function appendWosLog_(entry) {
  try {
    const ss = getMasterSpreadsheet_();
    const sh = ensureSheet_(ss, SHEETS.WOS_LOGS, getWosLogHeaders_());
    sh.appendRow([
      nowWibText_(),
      safeSheetText_(entry.tokenId || '-'),
      safeSheetText_(entry.namaAplikasi || '-'),
      safeSheetText_(entry.dataset || '-'),
      safeSheetText_(entry.status || 'OK'),
      safeSheetText_(entry.origin || '-'),
      Number(entry.rowCount || 0),
      safeSheetText_(entry.catatan || ''),
    ]);
  } catch (err) {}
}

function handleWosListTokens_(session) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin yang dapat mengelola Web Of Services.' };
  const ss = getMasterSpreadsheet_();
  const sh = ensureSheet_(ss, SHEETS.WOS_TOKENS, getWosTokenHeaders_());
  const list = [];
  if (sh.getLastRow() >= 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, getWosTokenHeaders_().length).getValues().forEach(function(r) {
      const id = String(r[0] || '').trim();
      if (!id) return;
      list.push({
        tokenId: id,
        namaAplikasi: String(r[1] || ''),
        deskripsi: String(r[2] || ''),
        tokenPrefix: String(r[4] || ''),
        scopes: tryParseJsonSafe_(r[5]) || [],
        status: String(r[6] || 'Aktif'),
        expiresAt: String(r[7] || ''),
        allowedOrigin: String(r[8] || '*'),
        requestCount: Number(r[9] || 0),
        lastUsedAt: String(r[10] || ''),
        createdAt: String(r[11] || ''),
        createdBy: String(r[12] || ''),
      });
    });
  }
  list.reverse();
  return { ok: true, data: list };
}

function handleWosCreateToken_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const namaAplikasi = String(payload.namaAplikasi || '').trim();
  if (!namaAplikasi) return { ok: false, message: 'Nama aplikasi / web tujuan wajib diisi.' };
  const scopes = Array.isArray(payload.scopes) && payload.scopes.length
    ? payload.scopes.filter(function(s) { return WOS_AVAILABLE_SCOPES.indexOf(String(s)) !== -1; })
    : ['peserta', 'ringkasan'];
  if (!scopes.length) return { ok: false, message: 'Pilih minimal 1 scope dataset.' };

  const tokenId = 'WOS-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
  const generated = generateServiceToken_();
  const expiresAt = String(payload.expiresAt || '').trim();
  const allowedOrigin = String(payload.allowedOrigin || '*').trim() || '*';
  const deskripsi = String(payload.deskripsi || '').trim();
  const nowText = nowWibText_();

  const ss = getMasterSpreadsheet_();
  const sh = ensureSheet_(ss, SHEETS.WOS_TOKENS, getWosTokenHeaders_());
  sh.appendRow([
    tokenId,
    safeSheetText_(namaAplikasi),
    safeSheetText_(deskripsi),
    generated.hash,
    generated.prefix,
    JSON.stringify(scopes),
    'Aktif',
    expiresAt,
    allowedOrigin,
    0,
    '',
    nowText,
    session.nama,
  ]);

  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetSheet: SHEETS.WOS_TOKENS, actionType: 'WOS_CREATE_TOKEN',
    summary: 'Membuat Service Token baru untuk "' + namaAplikasi + '" (' + scopes.join(', ') + ')',
  });

  return {
    ok: true,
    data: {
      tokenId: tokenId,
      namaAplikasi: namaAplikasi,
      deskripsi: deskripsi,
      tokenPrefix: generated.prefix,
      plainToken: generated.plain, // hanya ditampilkan 1 kali saat dibuat
      scopes: scopes,
      status: 'Aktif',
      expiresAt: expiresAt,
      allowedOrigin: allowedOrigin,
      requestCount: 0,
      lastUsedAt: '',
      createdAt: nowText,
      createdBy: session.nama,
    },
  };
}

function handleWosUpdateToken_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const tokenId = String(payload.tokenId || '').trim();
  if (!tokenId) return { ok: false, message: 'Token ID wajib diisi.' };

  const ss = getMasterSpreadsheet_();
  const sh = ensureSheet_(ss, SHEETS.WOS_TOKENS, getWosTokenHeaders_());
  if (sh.getLastRow() < 2) return { ok: false, message: 'Token tidak ditemukan.' };
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, getWosTokenHeaders_().length).getValues();
  let rowIdx = -1;
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim() === tokenId) { rowIdx = i + 2; break; }
  }
  if (rowIdx === -1) return { ok: false, message: 'Token tidak ditemukan.' };

  const cur = vals[rowIdx - 2];
  let newPlain = '';
  if (payload.regenerate) {
    const gen = generateServiceToken_();
    cur[3] = gen.hash;
    cur[4] = gen.prefix;
    newPlain = gen.plain;
  }
  if (payload.namaAplikasi !== undefined) cur[1] = safeSheetText_(String(payload.namaAplikasi).trim());
  if (payload.deskripsi !== undefined) cur[2] = safeSheetText_(String(payload.deskripsi).trim());
  if (Array.isArray(payload.scopes)) {
    cur[5] = JSON.stringify(payload.scopes.filter(function(s) { return WOS_AVAILABLE_SCOPES.indexOf(String(s)) !== -1; }));
  }
  if (payload.status !== undefined) {
    cur[6] = String(payload.status) === 'Non-Aktif' ? 'Non-Aktif' : String(payload.status) === 'Dicabut' ? 'Dicabut' : 'Aktif';
  }
  if (payload.expiresAt !== undefined) cur[7] = String(payload.expiresAt || '').trim();
  if (payload.allowedOrigin !== undefined) cur[8] = String(payload.allowedOrigin || '*').trim() || '*';

  sh.getRange(rowIdx, 1, 1, cur.length).setValues([cur]);

  appendAuditLog_({
    actorRole: session.role, actorId: session.userId, actorName: session.nama,
    targetSheet: SHEETS.WOS_TOKENS, actionType: payload.regenerate ? 'WOS_ROTATE_TOKEN' : 'WOS_UPDATE_TOKEN',
    summary: (payload.regenerate ? 'Rotasi token ' : 'Update token ') + cur[1] + ' (Status: ' + cur[6] + ')',
  });

  return {
    ok: true,
    data: {
      tokenId: tokenId,
      tokenPrefix: String(cur[4]),
      plainToken: newPlain,
      status: String(cur[6]),
    },
  };
}

function handleWosDeleteToken_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const tokenId = String(payload.tokenId || '').trim();
  const ss = getMasterSpreadsheet_();
  const sh = ensureSheet_(ss, SHEETS.WOS_TOKENS, getWosTokenHeaders_());
  if (sh.getLastRow() < 2) return { ok: false, message: 'Token tidak ditemukan.' };
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === tokenId) {
      sh.deleteRow(i + 2);
      appendAuditLog_({
        actorRole: session.role, actorId: session.userId, actorName: session.nama,
        targetSheet: SHEETS.WOS_TOKENS, actionType: 'WOS_DELETE_TOKEN',
        summary: 'Menghapus Service Token ' + tokenId,
      });
      return { ok: true };
    }
  }
  return { ok: false, message: 'Token tidak ditemukan.' };
}

function handleWosGetLogs_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const ss = getMasterSpreadsheet_();
  const sh = ensureSheet_(ss, SHEETS.WOS_LOGS, getWosLogHeaders_());
  const limit = Math.min(200, Math.max(10, Number(payload.limit || 50)));
  const logs = [];
  if (sh.getLastRow() >= 2) {
    const startRow = Math.max(2, sh.getLastRow() - limit + 1);
    const numRows = sh.getLastRow() - startRow + 1;
    sh.getRange(startRow, 1, numRows, 8).getValues().forEach(function(r) {
      logs.push({
        timestamp: String(r[0] || ''),
        tokenId: String(r[1] || ''),
        namaAplikasi: String(r[2] || ''),
        dataset: String(r[3] || ''),
        status: String(r[4] || ''),
        origin: String(r[5] || ''),
        rowCount: Number(r[6] || 0),
        catatan: String(r[7] || ''),
      });
    });
  }
  logs.reverse();
  return { ok: true, data: logs };
}

function verifyServiceToken_(plainToken) {
  const clean = String(plainToken || '').trim();
  if (!clean || clean.indexOf('WOS-') !== 0) return null;
  const hash = sha256Hex_(clean);
  const ss = getMasterSpreadsheet_();
  const sh = ensureSheet_(ss, SHEETS.WOS_TOKENS, getWosTokenHeaders_());
  if (sh.getLastRow() < 2) return null;

  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, getWosTokenHeaders_().length).getValues();
  for (let i = 0; i < vals.length; i++) {
    const r = vals[i];
    if (String(r[3] || '') === hash) {
      const status = String(r[6] || 'Aktif');
      if (status !== 'Aktif') return { valid: false, reason: 'Token berstatus ' + status + '.' };
      const exp = String(r[7] || '').trim();
      if (exp) {
        const expMs = new Date(exp.indexOf('T') !== -1 ? exp : exp + 'T23:59:59+07:00').getTime();
        if (isFinite(expMs) && Date.now() > expMs) {
          return { valid: false, reason: 'Token sudah kedaluwarsa pada ' + exp + '.' };
        }
      }
      return {
        valid: true,
        rowIdx: i + 2,
        tokenId: String(r[0]),
        namaAplikasi: String(r[1]),
        scopes: tryParseJsonSafe_(r[5]) || [],
        allowedOrigin: String(r[8] || '*'),
        requestCount: Number(r[9] || 0),
      };
    }
  }
  return null;
}

function fetchWosDataset_(ss, dataset, filters) {
  const f = filters || {};
  const q = String(f.search || '').trim().toLowerCase();
  const kelasFilter = String(f.kelas || '').trim().toLowerCase();
  const akunFilter = cleanNoPeserta_(f.noAkun || '');
  const limit = Math.min(5000, Math.max(1, Number(f.limit || 500)));
  const offset = Math.max(0, Number(f.offset || 0));

  const filterRows = function(arr) {
    let out = arr;
    if (akunFilter) {
      const norm = normalizeNoPeserta_(akunFilter);
      out = out.filter(function(item) { return normalizeNoPeserta_(item.noAkun) === norm; });
    }
    if (kelasFilter) {
      out = out.filter(function(item) { return String(item.kelas || '').trim().toLowerCase() === kelasFilter; });
    }
    if (q) {
      out = out.filter(function(item) {
        return (String(item.noAkun || '') + ' ' + String(item.nim || '') + ' ' + String(item.nama || item.namaFinal || '') + ' ' + String(item.bidangStudi || item.mapel || '')).toLowerCase().indexOf(q) !== -1;
      });
    }
    const total = out.length;
    return { total: total, items: out.slice(offset, offset + limit) };
  };

  if (dataset === 'ping') {
    return { total: 1, items: [{ status: 'OK', time: nowWibText_(), serverTimeIso: toWibIso_(new Date()) }] };
  }

  if (dataset === 'peserta') {
    const sh = ss.getSheetByName(SHEETS.PESERTA);
    const list = [];
    if (sh && sh.getLastRow() >= 2) {
      sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 32)).getValues().forEach(function(r) {
        const ak = cleanNoPeserta_(r[1]);
        if (!ak) return;
        list.push({
          noAkun: ak,
          nim: cleanNoPeserta_(r[2]) || '-',
          nama: String(r[3] || ''),
          kategoriPeserta: String(r[4] || ''),
          jk: String(r[5] || ''),
          instansi: String(r[6] || ''),
          bidangStudi: String(r[7] || ''),
          email: String(r[10] || ''),
          telp: String(r[11] || ''),
          kelas: String(r[19] || ''),
          statusAktif: String(r[20] || 'Aktif'),
          waliKelas: String(r[25] || ''),
          waWaliKelas: String(r[26] || ''),
          statusGrupWa: String(r[28] || ''),
          verifikatorRpl: String(r[31] || ''),
        });
      });
    }
    return filterRows(list);
  }

  if (dataset === 'lapor_diri') {
    const sh = ss.getSheetByName(SHEETS.LAPOR_DIRI);
    const list = [];
    if (sh && sh.getLastRow() >= 2) {
      sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 74)).getValues().forEach(function(r) {
        const ak = cleanNoPeserta_(r[1]);
        if (!ak) return;
        list.push({
          timestamp: String(r[0] || ''),
          noAkun: ak,
          nama: String(r[2] || ''),
          nim: String(r[70] || '-'),
          bidangStudi: String(r[71] || '-'),
          kelas: String(r[72] || '-'),
          waliKelas: String(r[73] || '-'),
          ptS1: String(r[47] || ''),
          prodiS1: String(r[48] || ''),
          statusRevisi: Number(r[66] || 0),
        });
      });
    }
    return filterRows(list);
  }

  if (dataset === 'rpl') {
    const rSh = ss.getSheetByName(SHEETS.RPL);
    const nLptk = ss.getSheetByName(SHEETS.NILAI_RPL);
    const nPusat = ss.getSheetByName('Nilai_RPL_Pusat');
    const lptkMap = {};
    if (nLptk && nLptk.getLastRow() >= 2) {
      nLptk.getRange(2, 1, nLptk.getLastRow() - 1, 6).getValues().forEach(function(r) {
        lptkMap[normalizeNoPeserta_(r[0])] = { rataRata: Number(r[2] || 0), scores: tryParseJsonSafe_(r[1]) || {}, assessedBy: String(r[4] || ''), assessedAt: String(r[5] || '') };
      });
    }
    const pusatMap = {};
    if (nPusat && nPusat.getLastRow() >= 2) {
      nPusat.getRange(2, 1, nPusat.getLastRow() - 1, 7).getValues().forEach(function(r) {
        pusatMap[normalizeNoPeserta_(r[0])] = { rataRata: Number(r[2] || 0), bobotRataRata: Number(r[3] || 0), scores: tryParseJsonSafe_(r[1]) || {}, assessedBy: String(r[5] || ''), assessedAt: String(r[6] || '') };
      });
    }
    const list = [];
    if (rSh && rSh.getLastRow() >= 2) {
      rSh.getRange(2, 1, rSh.getLastRow() - 1, Math.max(rSh.getLastColumn(), 15)).getValues().forEach(function(r) {
        const ak = cleanNoPeserta_(r[1]);
        if (!ak) return;
        const k = normalizeNoPeserta_(ak);
        list.push({
          noAkun: ak,
          nama: String(r[2] || ''),
          nim: String(r[11] || '-'),
          bidangStudi: String(r[12] || '-'),
          kelas: String(r[13] || '-'),
          waliKelas: String(r[14] || '-'),
          pedagogik: String(r[3] || ''),
          perangkat: String(r[4] || ''),
          profesional: String(r[5] || ''),
          administrasi: String(r[6] || ''),
          inovasi: String(r[7] || ''),
          verifStatus: String(r[9] || ''),
          nilaiLptk: lptkMap[k] || null,
          nilaiPusat: pusatMap[k] || null,
        });
      });
    }
    return filterRows(list);
  }

  if (dataset === 'pra_ukin') {
    const sh = ss.getSheetByName(SHEETS.PRA_UKIN);
    const list = [];
    if (sh && sh.getLastRow() >= 2) {
      sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 14)).getValues().forEach(function(r) {
        const ak = cleanNoPeserta_(r[0]);
        if (!ak) return;
        list.push({
          noAkun: ak,
          nim: String(r[1] || '-'),
          nama: String(r[2] || ''),
          linkVideo: String(r[3] || ''),
          linkPerangkat: String(r[4] || ''),
          verifVideo: String(r[5] || ''),
          verifPerangkat: String(r[6] || ''),
          bidangStudi: String(r[11] || '-'),
          kelas: String(r[12] || '-'),
          waliKelas: String(r[13] || '-'),
        });
      });
    }
    return filterRows(list);
  }

  if (dataset === 'verif_identitas') {
    const sh = ss.getSheetByName(SHEETS.VERIFIKASI_IDENTITAS);
    const list = [];
    if (sh && sh.getLastRow() >= 2) {
      sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 34)).getValues().forEach(function(r) {
        const ak = cleanNoPeserta_(r[0]);
        if (!ak) return;
        list.push({
          noAkun: ak,
          nim: String(r[1] || '-'),
          bidangStudi: String(r[2] || '-'),
          kelas: String(r[3] || '-'),
          namaFinal: String(r[11] || ''),
          tempatLahirFinal: String(r[15] || ''),
          tanggalLahirFinal: String(r[19] || ''),
          provinsi: String(r[20] || ''),
          kabupaten: String(r[21] || ''),
          adaPerbaikan: String(r[24] || '') === 'Ya',
          verifiedAt: String(r[26] || ''),
        });
      });
    }
    return filterRows(list);
  }

  if (dataset === 'skl') {
    const sh = ss.getSheetByName(SHEETS.SKL);
    const list = [];
    if (sh && sh.getLastRow() >= 2) {
      sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 23)).getValues().forEach(function(r) {
        const ak = cleanNoPeserta_(r[0]);
        if (!ak) return;
        list.push({
          noAkun: ak,
          nim: String(r[1] || '-'),
          nama: String(r[2] || ''),
          bidangStudi: String(r[3] || '-'),
          kelas: String(r[4] || '-'),
          pisn: String(r[5] || ''),
          noRegister: String(r[6] || ''),
          noSeri: String(r[7] || ''),
          kodeValidasi: String(r[10] || ''),
          linkPdf: String(r[11] || ''),
          downloadCount: Number(r[14] || 0),
          generatedAt: String(r[15] || ''),
          nomorSuratSkl: String(r[21] || ''),
        });
      });
    }
    return filterRows(list);
  }

  if (dataset === 'serdik') {
    const sh = ss.getSheetByName(SHEETS.SERTIFIKAT_PENDIDIK);
    const list = [];
    if (sh && sh.getLastRow() >= 2) {
      sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 4)).getValues().forEach(function(r) {
        const ak = cleanNoPeserta_(r[0]);
        if (!ak) return;
        list.push({ noAkun: ak, nim: String(r[1] || '-'), nama: String(r[2] || ''), linkSertifikat: String(r[3] || '') });
      });
    }
    return filterRows(list);
  }

  if (dataset === 'distribusi_serdik') {
    const sh = ss.getSheetByName(SHEETS.DISTRIBUSI_SERDIK);
    const list = [];
    if (sh && sh.getLastRow() >= 2) {
      sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 28)).getValues().forEach(function(r) {
        const ak = cleanNoPeserta_(r[0]);
        if (!ak) return;
        list.push({
          noAkun: ak,
          nim: String(r[1] || '-'),
          nama: String(r[2] || ''),
          bidangStudi: String(r[3] || ''),
          metode: String(r[4] || ''),
          statusDistribusi: String(r[18] || ''),
          nomorResi: String(r[19] || ''),
          konfirmasiStatus: String(r[21] || ''),
          kelas: String(r[26] || '-'),
        });
      });
    }
    return filterRows(list);
  }

  if (dataset === 'kelas_induksi') {
    const sh = ss.getSheetByName(SHEETS.KELAS_INDUKSI);
    const list = [];
    if (sh && sh.getLastRow() >= 2) {
      sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 13)).getValues().forEach(function(r) {
        const ak = cleanNoPeserta_(r[0]);
        if (!ak) return;
        list.push({
          noAkun: ak,
          nim: String(r[1] || '-'),
          nama: String(r[2] || ''),
          kelasInduksi: String(r[3] || ''),
          dosenInduksi: String(r[4] || ''),
          linkGrup: String(r[6] || ''),
          statusGrup: String(r[7] || ''),
          bidangStudi: String(r[10] || '-'),
          kelas: String(r[11] || '-'),
        });
      });
    }
    return filterRows(list);
  }

  if (dataset === 'ringkasan') {
    const countRows = function(name) {
      const sh = ss.getSheetByName(name);
      return sh && sh.getLastRow() >= 2 ? sh.getLastRow() - 1 : 0;
    };
    return {
      total: 1,
      items: [{
        waktuWib: nowWibText_(),
        peserta: countRows(SHEETS.PESERTA),
        laporDiri: countRows(SHEETS.LAPOR_DIRI),
        rpl: countRows(SHEETS.RPL),
        nilaiRplLptk: countRows(SHEETS.NILAI_RPL),
        nilaiRplPusat: countRows('Nilai_RPL_Pusat'),
        praUkin: countRows(SHEETS.PRA_UKIN),
        verifIdentitas: countRows(SHEETS.VERIFIKASI_IDENTITAS),
        skl: countRows(SHEETS.SKL),
        serdik: countRows(SHEETS.SERTIFIKAT_PENDIDIK),
        distribusiSerdik: countRows(SHEETS.DISTRIBUSI_SERDIK),
        kelasInduksi: countRows(SHEETS.KELAS_INDUKSI),
      }],
    };
  }

  throw new Error('Dataset tidak dikenal: ' + dataset);
}

function handleWosExternalFetch_(plainToken, payload, originHeader) {
  const dataset = String((payload && payload.dataset) || 'ping').trim().toLowerCase();
  const tokenInfo = verifyServiceToken_(plainToken);
  if (!tokenInfo) {
    appendWosLog_({ dataset: dataset, status: 'DENIED', origin: originHeader || '-', catatan: 'Token tidak ditemukan / format salah' });
    return { ok: false, code: 'INVALID_SERVICE_TOKEN', message: 'Service Token tidak valid atau tidak ditemukan.' };
  }
  if (!tokenInfo.valid) {
    appendWosLog_({ tokenId: tokenInfo.tokenId, namaAplikasi: tokenInfo.namaAplikasi, dataset: dataset, status: 'DENIED', origin: originHeader || '-', catatan: tokenInfo.reason });
    return { ok: false, code: 'TOKEN_INACTIVE', message: tokenInfo.reason };
  }
  if (dataset !== 'ping' && tokenInfo.scopes.indexOf(dataset) === -1) {
    appendWosLog_({ tokenId: tokenInfo.tokenId, namaAplikasi: tokenInfo.namaAplikasi, dataset: dataset, status: 'FORBIDDEN', origin: originHeader || '-', catatan: 'Scope tidak diizinkan' });
    return { ok: false, code: 'SCOPE_FORBIDDEN', message: 'Token ini tidak memiliki izin untuk mengakses dataset "' + dataset + '".' };
  }

  const ss = getMasterSpreadsheet_();
  const res = fetchWosDataset_(ss, dataset, payload);

  // Update counter & last used time
  try {
    const sh = ensureSheet_(ss, SHEETS.WOS_TOKENS, getWosTokenHeaders_());
    sh.getRange(tokenInfo.rowIdx, 10, 1, 2).setValues([[tokenInfo.requestCount + 1, nowWibText_()]]);
  } catch (err) {}

  appendWosLog_({
    tokenId: tokenInfo.tokenId,
    namaAplikasi: tokenInfo.namaAplikasi,
    dataset: dataset,
    status: 'OK',
    origin: originHeader || '-',
    rowCount: res.items.length,
    catatan: 'Total cocok: ' + res.total,
  });

  return {
    ok: true,
    meta: {
      dataset: dataset,
      aplikasi: tokenInfo.namaAplikasi,
      total: res.total,
      returned: res.items.length,
      waktuWib: nowWibText_(),
    },
    data: res.items,
  };
}

function handleWosAdminPreview_(session, payload) {
  if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
  const dataset = String(payload.dataset || 'ringkasan').trim().toLowerCase();
  const ss = getMasterSpreadsheet_();
  const res = fetchWosDataset_(ss, dataset, {
    search: payload.search || '',
    kelas: payload.kelas || '',
    noAkun: payload.noAkun || '',
    limit: Math.min(20, Math.max(1, Number(payload.limit || 5))),
    offset: 0,
  });
  return {
    ok: true,
    meta: { dataset: dataset, total: res.total, returned: res.items.length, waktuWib: nowWibText_() },
    data: res.items,
  };
}
