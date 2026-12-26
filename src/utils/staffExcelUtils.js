import { loadExcelJs, loadXlsx } from './externalLibs';
import { DEFAULT_LINEARITY_MASTER } from './linearityEngine';
import { hasRealKelas } from './rplUtils';

export const STAFF_IMPORT_COLUMNS = [
  'Username',
  'Password',
  'Nama Lengkap',
  'Peran Akun',
  'Status Akun',
  'Plot Kelas',
  'Plot Bidang Studi',
  'Hak Akses Fitur',
];

export const STAFF_EXPORT_COLUMNS = [
  'No',
  'ID Staf',
  'Username',
  'Password (Opsional Reset)',
  'Nama Lengkap',
  'Peran Akun',
  'Status Akun',
  'Plot Kelas',
  'Plot Bidang Studi',
  'Hak Akses Fitur',
];

const PERM_KEYS = [
  'lihat_data_umum',
  'lihat_data_kelas',
  'lihat_kelas_induksi',
  'penilaian_rpl',
  'verifikasi_lapor_diri',
  'verifikasi_pra_ukin',
  'isi_distribusi_serdik',
  'lihat_monitoring',
  'kelola_grup_walas',
  'lihat_rangkuman_lapor_diri',
  'lihat_link_rpl',
  'lihat_link_pra_ukin',
  'lihat_distribusi_serdik',
  'ALL',
];

export const DEFAULT_PERMS_BY_ROLE = {
  admin: ['ALL'],
  wali_kelas: ['lihat_monitoring', 'verifikasi_pra_ukin', 'kelola_grup_walas'],
  verifikator: ['verifikasi_lapor_diri'],
  petugas: ['isi_distribusi_serdik'],
};

/**
 * Mengumpulkan daftar pilihan dropdown yang sudah terdata di sistem
 * (Kelas, Bidang Studi, Peran Akun, Status Akun, dan Hak Akses).
 */
export function collectStaffSystemOptions(pesertaList = [], staffList = []) {
  const kelasSet = new Set();
  (pesertaList || []).forEach((p) => {
    if (hasRealKelas(p?.kelas)) kelasSet.add(String(p.kelas).trim());
  });
  (staffList || []).forEach((s) => {
    if (hasRealKelas(s?.kelasBinaan) && String(s.kelasBinaan).trim().toUpperCase() !== 'ALL') {
      kelasSet.add(String(s.kelasBinaan).trim());
    }
  });
  const sortedKelas = Array.from(kelasSet).sort((a, b) =>
    a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' })
  );

  const bidangSet = new Set();
  (DEFAULT_LINEARITY_MASTER?.bidangStudi || []).forEach((b) => {
    if (b?.nama) bidangSet.add(String(b.nama).trim());
  });
  (pesertaList || []).forEach((p) => {
    const m = String(p?.mapel || '').trim();
    if (m && m !== '-') bidangSet.add(m);
  });
  (staffList || []).forEach((s) => {
    const sc = String(s?.scopeBidang || '').trim();
    if (sc && sc.toUpperCase() !== 'ALL') {
      sc.split(',').forEach((part) => {
        const clean = part.trim();
        if (clean && clean !== '-') bidangSet.add(clean);
      });
    }
  });
  const sortedBidang = Array.from(bidangSet).sort((a, b) =>
    a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' })
  );

  return {
    peran: ['verifikator', 'wali_kelas', 'petugas', 'admin'],
    status: ['Aktif', 'Belum Aktivasi', 'Non-Aktif'],
    kelas: ['ALL', ...sortedKelas],
    bidang: ['ALL', ...sortedBidang],
    permissions: PERM_KEYS,
  };
}

function triggerBlobDownload(filename, buffer) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Menghasilkan file Excel (.xlsx) lengkap dengan sheet kedua `Referensi_Sistem`
 * dan Dropdown Data Validation tertanam pada kolom Peran, Status, Plot Kelas, & Plot Bidang Studi.
 */
async function downloadStaffWorkbookWithDropdowns({
  filename,
  sheetName,
  headers,
  rows,
  sysOptions,
  colMap,
}) {
  const maxRefLen = Math.max(
    sysOptions.peran.length,
    sysOptions.status.length,
    sysOptions.kelas.length,
    sysOptions.bidang.length,
    sysOptions.permissions.length
  );
  const refHeaders = [
    'Peran Akun',
    'Status Akun',
    'Plot Kelas Terdata',
    'Plot Bidang Studi Terdata',
    'Hak Akses Fitur',
  ];
  const refRows = Array.from({ length: maxRefLen }, (_, idx) => [
    sysOptions.peran[idx] || '',
    sysOptions.status[idx] || '',
    sysOptions.kelas[idx] || '',
    sysOptions.bidang[idx] || '',
    sysOptions.permissions[idx] || '',
  ]);

  try {
    const ExcelJS = await loadExcelJs();
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Portal PPG Terintegrasi UIN Jakarta';
    wb.created = new Date();

    const ws = wb.addWorksheet(sheetName);
    ws.views = [{ state: 'frozen', ySplit: 1 }];

    const hdrRow = ws.addRow(headers);
    hdrRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    hdrRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
      cell.numFmt = '@';
    });

    rows.forEach((r) => {
      const added = ws.addRow(r.map((v) => (v === null || v === undefined ? '' : String(v))));
      added.eachCell({ includeEmpty: true }, (cell) => {
        cell.numFmt = '@';
      });
    });

    ws.columns = headers.map((h, i) => {
      let maxW = String(h || '').length;
      rows.slice(0, 60).forEach((r) => {
        const l = String(r[i] || '').length;
        if (l > maxW) maxW = l;
      });
      return { width: Math.min(44, Math.max(16, maxW + 4)) };
    });

    const refSheet = wb.addWorksheet('Referensi_Sistem');
    refSheet.views = [{ state: 'frozen', ySplit: 1 }];
    const refHdr = refSheet.addRow(refHeaders);
    refHdr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    refHdr.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
      cell.numFmt = '@';
    });
    refRows.forEach((r) => {
      const added = refSheet.addRow(r);
      added.eachCell({ includeEmpty: true }, (cell) => {
        cell.numFmt = '@';
      });
    });
    refSheet.columns = refHeaders.map((h, i) => {
      let maxW = h.length;
      refRows.forEach((r) => {
        if (String(r[i] || '').length > maxW) maxW = String(r[i]).length;
      });
      return { width: Math.min(40, Math.max(18, maxW + 4)) };
    });

    // Tanamkan Data Validation Dropdown pada baris 2 s.d. 300
    const maxDataRows = Math.max(300, rows.length + 50);
    const applyDropdown = (colLetter, refColLetter, listLength, allowManual) => {
      if (!colLetter || listLength < 1) return;
      const formula = `Referensi_Sistem!$${refColLetter}$2:$${refColLetter}$${1 + listLength}`;
      for (let r = 2; r <= maxDataRows; r++) {
        ws.getCell(`${colLetter}${r}`).dataValidation = {
          type: 'list',
          allowBlank: true,
          formulae: [formula],
          showErrorMessage: !allowManual,
          errorStyle: allowManual ? 'warning' : 'stop',
          errorTitle: 'Pilihan Sistem',
          error: 'Pilih salah satu nilai dari dropdown Referensi_Sistem.',
        };
      }
    };

    applyDropdown(colMap.peran, 'A', sysOptions.peran.length, false);
    applyDropdown(colMap.status, 'B', sysOptions.status.length, false);
    applyDropdown(colMap.kelas, 'C', sysOptions.kelas.length, true);
    applyDropdown(colMap.bidang, 'D', sysOptions.bidang.length, true);
    applyDropdown(colMap.permissions, 'E', sysOptions.permissions.length, true);

    const buf = await wb.xlsx.writeBuffer();
    triggerBlobDownload(filename, buf);
    return;
  } catch {
    // Fallback ke SheetJS jika CDN ExcelJS tidak terjangkau
  }

  const XLSX = await loadXlsx();
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const refWs = XLSX.utils.aoa_to_sheet([refHeaders, ...refRows]);
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.utils.book_append_sheet(wb, refWs, 'Referensi_Sistem');
  XLSX.writeFile(wb, filename);
}

export async function downloadStaffTemplateXlsx(pesertaList = [], staffList = []) {
  const sysOptions = collectStaffSystemOptions(pesertaList, staffList);
  const sampleKelas = sysOptions.kelas.find((k) => k !== 'ALL') || 'PAI-A';
  const sampleBidang = sysOptions.bidang.find((b) => b !== 'ALL') || 'Pendidikan Agama Islam';

  const sampleRows = [
    [
      'walas_contoh',
      'walas123',
      'Dr. H. Ahmad Fauzi, M.Ag.',
      'wali_kelas',
      'Aktif',
      sampleKelas,
      'ALL',
      'lihat_monitoring, verifikasi_pra_ukin, kelola_grup_walas',
    ],
    [
      'verifikator_contoh',
      'verif123',
      'Dra. Hj. Siti Aminah, M.Pd.',
      'verifikator',
      'Aktif',
      'ALL',
      sampleBidang,
      'verifikasi_lapor_diri, penilaian_rpl',
    ],
    [
      'petugas_serdik_contoh',
      'petugas123',
      'Budi Santoso, S.Pd.',
      'petugas',
      'Aktif',
      'ALL',
      'ALL',
      'isi_distribusi_serdik',
    ],
  ];

  await downloadStaffWorkbookWithDropdowns({
    filename: 'Template_Import_Akun_Petugas.xlsx',
    sheetName: 'Template_Akun_Petugas',
    headers: STAFF_IMPORT_COLUMNS,
    rows: sampleRows,
    sysOptions,
    colMap: {
      peran: 'D',
      status: 'E',
      kelas: 'F',
      bidang: 'G',
      permissions: 'H',
    },
  });
  return sampleRows.length;
}

export async function downloadStaffExportXlsx(staffList = [], pesertaList = []) {
  const sysOptions = collectStaffSystemOptions(pesertaList, staffList);
  const rows = (staffList || []).map((s, idx) => [
    String(idx + 1),
    s.staffId || '',
    s.username || '',
    '', // Password dikosongkan demi keamanan; isi hanya jika ingin mereset saat re-impor
    s.nama || '',
    s.role || 'wali_kelas',
    s.statusAkun || 'Aktif',
    s.kelasBinaan || 'ALL',
    s.scopeBidang || 'ALL',
    Array.isArray(s.permissions) ? s.permissions.join(', ') : '',
  ]);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await downloadStaffWorkbookWithDropdowns({
    filename: `Export_Akun_Petugas_${stamp}.xlsx`,
    sheetName: 'Data_Akun_Petugas',
    headers: STAFF_EXPORT_COLUMNS,
    rows,
    sysOptions,
    colMap: {
      peran: 'F',
      status: 'G',
      kelas: 'H',
      bidang: 'I',
      permissions: 'J',
    },
  });
  return rows.length;
}

function normalizeImportedRole(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (!v) return 'wali_kelas';
  if (v === 'admin' || v.includes('administrator')) return 'admin';
  if (v.includes('verif') || v.includes('penilai rpl')) return 'verifikator';
  if (v.includes('petugas') || v.includes('serdik')) return 'petugas';
  if (v.includes('wali') || v.includes('walas') || v.includes('dosen')) return 'wali_kelas';
  return 'wali_kelas';
}

function normalizeImportedStatus(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (!v) return 'Aktif';
  if (v.includes('non') || v === 'tidak aktif') return 'Non-Aktif';
  if (v.includes('belum') || v.includes('draft')) return 'Belum Aktivasi';
  return 'Aktif';
}

function parseImportedPermissions(raw, role) {
  const txt = String(raw || '').trim();
  if (!txt) return DEFAULT_PERMS_BY_ROLE[role] || [];
  const labelToKey = [
    { match: /data\s*peserta\s*umum|lihat_data_umum/i, key: 'lihat_data_umum' },
    { match: /data\s*per\s*kelas|lihat_data_kelas/i, key: 'lihat_data_kelas' },
    { match: /kelas\s*induksi|lihat_kelas_induksi/i, key: 'lihat_kelas_induksi' },
    { match: /konfirmasi\s*distribusi|lihat_distribusi_serdik/i, key: 'lihat_distribusi_serdik' },
    { match: /rangkuman\s*lapor\s*diri|lihat_rangkuman_lapor_diri/i, key: 'lihat_rangkuman_lapor_diri' },
    { match: /link\s*rpl|lihat_link_rpl/i, key: 'lihat_link_rpl' },
    { match: /link\s*(pra\s*)?ukin|lihat_link_pra_ukin/i, key: 'lihat_link_pra_ukin' },
    { match: /rpl/i, key: 'penilaian_rpl' },
    { match: /linier|lapor\s*diri/i, key: 'verifikasi_lapor_diri' },
    { match: /ukin/i, key: 'verifikasi_pra_ukin' },
    { match: /distribusi|serdik/i, key: 'isi_distribusi_serdik' },
    { match: /monitoring/i, key: 'lihat_monitoring' },
    { match: /grup|walas|perwalian|konfirmasi/i, key: 'kelola_grup_walas' },
  ];
  const out = new Set();
  txt
    .split(/[,;]+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .forEach((token) => {
      if (PERM_KEYS.includes(token)) {
        out.add(token);
        return;
      }
      if (token.toUpperCase() === 'ALL') {
        out.add('ALL');
        return;
      }
      const matched = labelToKey.find((item) => item.match.test(token));
      if (matched) out.add(matched.key);
    });
  return out.size > 0 ? Array.from(out) : (DEFAULT_PERMS_BY_ROLE[role] || []);
}

export function mapRowsToStaffImport(parsedRows = [], existingStaffList = []) {
  const byId = new Map();
  const byUser = new Map();
  const pendingByNama = new Map();

  (existingStaffList || []).forEach((s) => {
    if (s.staffId) byId.set(String(s.staffId).trim().toLowerCase(), s);
    if (s.username) byUser.set(String(s.username).trim().toLowerCase(), s);
    if (s.statusAkun === 'Belum Aktivasi' && s.nama) {
      pendingByNama.set(String(s.nama).trim().toLowerCase().replace(/\s+/g, ' '), s);
    }
  });

  const seenUsers = new Set();
  return parsedRows
    .map((r) => {
      const staffId = String(r['id staf'] || r['staff_id'] || r['staff id'] || r['id'] || '').trim();
      const username = String(r['username'] || r['user'] || '').trim();
      const password = String(
        r['password'] ?? r['password (opsional reset)'] ?? r['password baru'] ?? ''
      ).trim();
      const nama = String(r['nama lengkap'] || r['nama staf'] || r['nama'] || '')
        .trim()
        .replace(/\s+/g, ' ');
      const role = normalizeImportedRole(r['peran akun'] || r['peran'] || r['role']);
      const statusAkun = normalizeImportedStatus(r['status akun'] || r['status']);
      const kelasBinaan = String(
        r['plot kelas'] ?? r['kelas binaan'] ?? r['kelas'] ?? (role === 'wali_kelas' ? '' : 'ALL')
      ).trim() || 'ALL';
      const scopeBidang = String(
        r['plot bidang studi'] ?? r['bidang studi'] ?? r['scope bidang'] ?? 'ALL'
      ).trim() || 'ALL';
      const permissions = parseImportedPermissions(
        r['hak akses fitur'] || r['hak akses'] || r['permissions'],
        role
      );

      if (!username || !nama) return null;
      const userKey = username.toLowerCase();
      let __statusTag = 'BARU';
      if (seenUsers.has(userKey)) {
        __statusTag = 'GANDA_FILE';
      } else {
        seenUsers.add(userKey);
        const matchById = staffId ? byId.get(staffId.toLowerCase()) : null;
        const matchByUser = byUser.get(userKey);
        const matchPending = pendingByNama.get(nama.toLowerCase());
        if (matchById?.statusAkun === 'Belum Aktivasi' || matchPending) {
          __statusTag = 'AKTIVASI';
        } else if (matchById || matchByUser) {
          __statusTag = 'UPDATE';
        }
      }

      return {
        staffId,
        username,
        password,
        nama,
        role,
        statusAkun,
        kelasBinaan,
        scopeBidang,
        permissions,
        __statusTag,
      };
    })
    .filter(Boolean);
}
