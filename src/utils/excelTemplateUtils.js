/**
 * ============================================================================
 *  FORMAL EXCEL (.XLSX) EXPORT & IMPORT TEMPLATE UTILITIES
 *  - Output ekspor & template unduhan menggunakan formal Excel (.xlsx)
 *  - Menggunakan Nomor Akun sebagai kunci utama (tanpa NIM)
 *  - Setiap template plotting dipisah langsung sesuai kebutuhan modulnya
 * ============================================================================
 */

import { loadExcelJs, loadXlsx } from './externalLibs';
import { getRplAssessmentProgress, getRplComponents, hasAnyKelasInPeserta, hasRealKelas } from './rplUtils';

export const MASTER_COLUMNS_35 = [
  'No',
  'Nomor Akun',
  'Nama Lengkap',
  'Kategori Peserta',
  'Jenis Kelamin',
  'Tempat Tugas',
  'Mapel',
  'Nama Sesuai Ijazah',
  'Nama Ibu',
  'Email',
  'No Telepon',
  'NPK/NUPTK',
  'NIK',
  'NIP',
  'Status Pegawai',
  'Golongan',
  'Tempat Lahir',
  'Tanggal Lahir',
  'Provinsi',
  'Kabupaten',
  'Kecamatan',
  'Kelurahan',
  'Jalan',
  'RT',
  'RW',
  'Kode Pos',
  'Alamat Tempat Tugas',
  'Provinsi Tempat Tugas',
  'Kabupaten Tempat Tugas',
  'Jenjang',
  'Gelombang',
  'Sumber Dana',
  'Status Guru',
  'Non Aktif Permanen',
];

export const PLOTTING_COLUMNS = [
  'Nomor Akun',
  'Nama Kelas',
  'Nama Wali Kelas',
  'Nomor Wali Kelas',
  'Link Grup Kelas',
];

export const LINIERITAS_TEMPLATE_COLUMNS = [
  'Nomor Akun',
  'Hasil Verifikasi',
];

export const LINIERITAS_PLOTTING_COLUMNS = [
  'Nomor Akun',
  'Nama Lengkap',
  'Mapel Terdaftar',
  'Perguruan Tinggi S1',
  'Program Studi S1',
  'Deteksi Linieritas',
  'Hasil Verifikasi',
  'Alasan Ketidaksesuaian',
  'Verifikator Linieritas (ID/Username/Nama)',
];

export const RPL_TEMPLATE_COLUMNS = [
  'Nomor Akun',
  'Link Pedagogik',
  'Link Perangkat',
  'Link Profesional',
  'Link Administrasi',
  'Link Inovasi',
];

export const RPL_EXPORT_COLUMNS = [
  'Nomor Akun',
  'Nama Lengkap',
  'Kelas',
  'Link Pedagogik',
  'Link Perangkat',
  'Link Profesional',
  'Link Administrasi',
  'Link Inovasi',
  'Nama Penilai RPL',
];

export const RPL_PENILAI_TEMPLATE_COLUMNS = [
  'No. Akun',
  'ID Penilai',
  'Nama Penilai',
];

export const RPL_PENILAI_EXPORT_COLUMNS = [
  'Nomor Akun',
  'Nama Lengkap',
  'Kelas',
  'Nama Penilai',
];

export const PRA_UKIN_TEMPLATE_COLUMNS = [
  'Nomor Akun',
  'Nama Lengkap',
  'Kelas',
  'Link Video UKIN',
  'Link Perangkat UKIN',
  'Hasil Verifikasi Link 1',
  'Hasil Verifikasi Link 2',
  'Penilai Pra UKIN (ID/Username/Nama)',
];

export const STATUS_PESERTA_COLUMNS = [
  'Nomor Akun',
  'Ubah Status (Aktif / Non-Aktif)',
  'Alasan Non-Aktif',
  'Keterangan / Catatan Tambahan',
  'Link Bukti (URL Drive / Dokumen)',
];

/** Header resmi 66 kolom (A1:BN1) sesuai file 5._Gabungan_-_Progres_Lapor_Diri.xlsx */
export const LAPOR_DIRI_IMPORT_COLUMNS_66 = [
  'Time Stamp',
  'Nomor Akun',
  'Nama Lengkap',
  'Nama Sesuai Ijazah',
  'Tempat Lahir',
  'Tanggal Lahir',
  'NPK',
  'NUPTK',
  'NISN',
  'Disabilitas',
  'Status',
  'NIP',
  'Status Perkwainan',
  'Email Pribadi',
  'Nama Ayah',
  'Nama Ibu',
  'Nomor Telepon',
  'Nomor Kontak Darurat',
  'Hubungan dengan Kontak Darurat',
  'Alamat Rumah',
  'RT Rumah',
  'RW Rumah',
  'ID Provinsi Rumah',
  'TX Provinsi Rumah',
  'ID Kabupaten/Kota Rumah',
  'TX Kabupaten/Kota Rumah',
  'ID Kecamatan Rumah',
  'TX Kecamatan Rumah',
  'ID Kelurahan Rumah',
  'TX Kelurahan Rumah',
  'Kode Pos Rumah',
  'Nama Sekolah',
  'Jenjang Sekolah',
  'Alamat Sekolah',
  'RT Sekolah',
  'RW Sekolah',
  'ID Provinsi Sekolah',
  'TX Provinsi Sekolah',
  'ID Kabupaten/Kota Sekolah',
  'TX Kabupaten/Kota Sekolah',
  'ID Kecamatan Sekolah',
  'TX Kecamatan Sekolah',
  'ID Kelurahan Sekolah',
  'TX Kelurahan Sekolah',
  'Kode Pos Sekolah',
  'TMT Mengajar',
  'Honor/Gaji',
  'PT S1',
  'Prodi S1',
  'Tahun Lulus S1',
  'Nomor Ijazah S1',
  'File Ijazah S1',
  'PT S2',
  'Prodi S2',
  'Tahun Lulus S2',
  'Nomor Ijazah S2',
  'File Ijazah S2',
  'File Ijazah S1',
  'Transkrip S1',
  'Surat Izin',
  'SK Pengangkatan',
  'Pakta Integritas',
  'Pas Foto 4x6',
  'KTP',
  'Surat Keterangan Sehat',
  'Status Lapor Diri',
];

export const REKAP_TERPADU_COLUMNS = [
  'No',
  'Nomor Akun',
  'NIM',
  'Nama Lengkap Sesuai Lapor Diri',
  'Nama Lengkap (Master)',
  'Status Keaktifan',
  'Catatan Non-Aktif',
  'Mapel Terdaftar',
  'Kelas',
  'Wali Kelas',
  'Status Lapor Diri',
  'Revisi Lapor Diri',
  'Jenjang Ijazah Acuan',
  'Kategori PT',
  'Perguruan Tinggi S1',
  'Program Studi S1',
  'TMT Mengajar',
  'Deteksi Otomatis Linieritas',
  'Alasan Deteksi Linieritas',
  'Verifikasi Manual Linieritas',
  'Verifikator Linieritas',
  'Penilai Pra UKIN',
  'Penilai RPL',
  'Status Penilaian RPL',
  'Rata-rata Skor RPL',
  'Status Pra UKIN',
];

function cleanNimExport(rawNim, pesertaObj) {
  const v = String(rawNim || pesertaObj?.nim || '').trim();
  return !v || v === '-' ? '' : v;
}

function getNamaLaporDiriExport(item, pesertaObj) {
  return String(
    item?.laporDiri?.namaLengkap ||
      pesertaObj?.laporDiri?.namaLengkap ||
      item?.namaLengkap ||
      item?.nama ||
      pesertaObj?.nama ||
      ''
  ).trim();
}

function buildPesertaLookupMap(pesertaList = []) {
  const m = new Map();
  (pesertaList || []).forEach((p) => {
    const k = String(p.noAkun || '').trim();
    if (k) m.set(k, p);
  });
  return m;
}

function asTextCell(val) {
  return val === null || val === undefined ? '' : String(val);
}

async function triggerXlsxDownload(filename, sheetName, headerRow, dataRows) {
  const XLSX = await loadXlsx();
  const safeRows = (dataRows || []).map((row) => row.map(asTextCell));
  const aoa = [headerRow.map(asTextCell), ...safeRows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Paksa seluruh sel berformat Teks (@) agar Nomor Akun, NIK, NPK, No WA tidak berubah notasi ilmiah / hilang angka 0
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
  for (let R = range.s.r; R <= range.e.r; R++) {
    for (let C = range.s.c; C <= range.e.c; C++) {
      const ref = XLSX.utils.encode_cell({ r: R, c: C });
      if (!ws[ref]) continue;
      ws[ref].t = 's';
      ws[ref].z = '@';
    }
  }

  ws['!cols'] = headerRow.map((h, colIdx) => {
    let maxLen = String(h || '').length;
    safeRows.slice(0, 100).forEach((r) => {
      const l = String(r[colIdx] || '').length;
      if (l > maxLen) maxLen = l;
    });
    return { wch: Math.min(46, Math.max(14, maxLen + 3)) };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, String(sheetName || 'Data').slice(0, 31));
  const outName = filename.endsWith('.xlsx') ? filename : `${filename.replace(/\.csv$/i, '')}.xlsx`;
  XLSX.writeFile(wb, outName);
}

export async function downloadMasterTemplateCsv(includeExample = true) {
  const rows = [];
  if (includeExample) {
    rows.push([
      '1',
      '91000090199001',
      'CONTOH PESERTA BARU, S.Pd.I',
      'GK/Reguler',
      'Laki-laki',
      'MAN 1 Contoh Kota',
      'Pendidikan Agama Islam',
      'CONTOH PESERTA BARU',
      'HJ. SITI',
      'contoh.peserta@gmail.com',
      '081234567899',
      '1234567890123',
      '3201011205920099',
      '-',
      'Non ASN',
      '-',
      'JAKARTA',
      '1992-05-12',
      'DKI JAKARTA',
      'JAKARTA SELATAN',
      'CIPUTAT',
      'CIPUTAT',
      'Jl. Pendidikan No. 1',
      '001',
      '002',
      '15411',
      'Jl. Madrasah No. 10',
      'DKI JAKARTA',
      'JAKARTA SELATAN',
      'MA',
      'Batch 1',
      'APBN',
      'Non ASN',
      'Tidak',
    ]);
  }
  await triggerXlsxDownload(
    'Template_Master_Database_Peserta.xlsx',
    'Database_Peserta',
    MASTER_COLUMNS_35,
    rows
  );
  return rows.length;
}

export async function downloadMasterExportXlsx(pesertaList = []) {
  const exportHeaders = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    ...MASTER_COLUMNS_35.slice(2),
  ];
  const rows = (pesertaList || []).map((p, idx) => [
    String(idx + 1),
    p.noAkun || '',
    cleanNimExport(p.nim, p),
    getNamaLaporDiriExport(p, p),
    p.nama || '',
    p.kategoriPeserta || '',
    p.jk || '',
    p.instansi || '',
    p.mapel || '',
    p.namaIjazah || '',
    p.namaIbu || '',
    p.email || '',
    p.telp || '',
    p.npkNuptk || '',
    p.nik || '',
    p.nip || '',
    p.statusPegawai || '',
    p.golongan || '',
    p.tempatLahir || '',
    p.tanggalLahir || '',
    p.provinsi || '',
    p.kabupaten || '',
    p.kecamatan || '',
    p.kelurahan || '',
    p.jalan || '',
    p.rt || '',
    p.rw || '',
    p.kodePos || '',
    p.alamatTempatTugas || '',
    p.provinsiTugas || '',
    p.kabupatenTugas || '',
    p.jenjang || '',
    p.gelombang || '',
    p.sumberDana || '',
    p.statusGuru || '',
    p.nonAktifPermanen || (p.statusAktif === 'Non-Aktif' ? 'Ya' : 'Tidak'),
  ]);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Database_Peserta_${stamp}.xlsx`,
    'Database_Peserta',
    exportHeaders,
    rows
  );
  return rows.length;
}

export async function downloadActivePlottingTemplateCsv(pesertaList = [], templateOnly = true) {
  if (templateOnly) {
    const sampleRows = [
      [
        '91000090199001',
        'PAI-A',
        'Dr. H. Ahmad Fauzi, M.Ag.',
        '081311223344',
        'https://chat.whatsapp.com/contoh-grup-kelas',
      ],
    ];
    await triggerXlsxDownload(
      'Template_Import_Pembagian_Kelas.xlsx',
      'Pembagian_Kelas',
      PLOTTING_COLUMNS,
      sampleRows
    );
    return sampleRows.length;
  }
  const activeOnly = pesertaList.filter(
    (p) => p.statusAktif === 'Aktif' && String(p.nonAktifPermanen || '').toLowerCase() !== 'ya'
  );
  const exportHeaders = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Bidang Studi',
    'Provinsi Tugas',
    'Kabupaten/Kota Tugas',
    'Nomor Telepon Aktif',
    'Nomor Darurat',
    'Status Kontak Darurat',
    'Nama Kelas',
    'Nama Wali Kelas',
    'Nomor Wali Kelas',
    'Link Grup Kelas',
    'Status Grup WA',
  ];
  const rows = activeOnly.map((p, idx) => {
    const ld = p.laporDiri || {};
    const provTugas = ld.sat_prov_nama || p.provinsiTugas || p.provinsi || '';
    const kabTugas = ld.sat_kab_nama || p.kabupatenTugas || p.kabupaten || '';
    const noPribadi = ld.whatsapp || p.telp || '';
    const noDarurat = ld.kontakDarurat || '';
    const statusDarurat = ld.hubDarurat || '';
    return [
      String(idx + 1),
      p.noAkun || '',
      cleanNimExport(p.nim, p),
      getNamaLaporDiriExport(p, p),
      p.mapel || '',
      provTugas,
      kabTugas,
      noPribadi,
      noDarurat,
      statusDarurat,
      p.kelas === 'Belum Diplot' ? '' : (p.kelas || ''),
      p.waliKelas || '',
      p.waWaliKelas || '',
      p.linkGrupWa || '',
      p.statusGrupWa || '',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Pembagian_Kelas_Peserta_Aktif_${stamp}.xlsx`,
    'Pembagian_Kelas',
    exportHeaders,
    rows
  );
  return activeOnly.length;
}

export async function downloadActivePlottingExportXlsx(pesertaList = []) {
  return downloadActivePlottingTemplateCsv(pesertaList, false);
}

export async function downloadLinieritasPlottingTemplateXlsx(pesertaList = [], verifikasiRecords = [], templateOnly = true) {
  if (templateOnly) {
    const sampleRows = [
      ['91000090199001', 'Sesuai'],
    ];
    await triggerXlsxDownload(
      'Template_Import_Verif_Linieritas.xlsx',
      'Verif_Linieritas',
      LINIERITAS_TEMPLATE_COLUMNS,
      sampleRows
    );
    return sampleRows.length;
  }
  const activeOnly = pesertaList.filter(
    (p) => p.statusAktif === 'Aktif' && String(p.nonAktifPermanen || '').toLowerCase() !== 'ya'
  );
  const verMap = new Map();
  (verifikasiRecords || []).forEach((v) => verMap.set(String(v.noAkun || '').trim(), v));

  const exportHeaders = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Mapel Terdaftar',
    'Perguruan Tinggi S1',
    'Program Studi S1',
    'Deteksi Linieritas',
    'Hasil Verifikasi',
    'Alasan Ketidaksesuaian',
    'Verifikator Linieritas (ID/Username/Nama)',
  ];
  const rows = activeOnly.map((p, idx) => {
    const v = verMap.get(String(p.noAkun || '').trim()) || {};
    const ld = p.laporDiri || {};
    return [
      String(idx + 1),
      p.noAkun || '',
      cleanNimExport(p.nim || v.nim, p),
      getNamaLaporDiriExport(p, p),
      p.mapel || '',
      ld.s1Univ || v.bachelorInstitution || '',
      ld.s1Prodi || v.bachelorProgram || '',
      v.autoLinearity?.status || ld.autoLinearityStatus || '',
      v.overallStatus || v.linearity?.status || '',
      v.linearity?.reason || v.overallReason || '',
      p.verifikatorLinieritas || '',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Verif_Linieritas_${stamp}.xlsx`,
    'Verif_Linieritas',
    exportHeaders,
    rows
  );
  return activeOnly.length;
}

export async function downloadLinieritasPlottingExportXlsx(pesertaList = [], verifikasiRecords = []) {
  return downloadLinieritasPlottingTemplateXlsx(pesertaList, verifikasiRecords, false);
}

export async function downloadRplTemplateCsv(pesertaList = [], templateOnly = true, staffList = [], rubrik = null) {
  if (templateOnly) {
    const sampleRows = [
      [
        '91000090199001',
        'https://drive.google.com/drive/folders/contoh-pedagogik',
        'https://drive.google.com/drive/folders/contoh-perangkat',
        'https://drive.google.com/drive/folders/contoh-profesional',
        'https://drive.google.com/drive/folders/contoh-administrasi',
        'https://drive.google.com/drive/folders/contoh-inovasi',
      ],
    ];
    await triggerXlsxDownload(
      'Template_Import_RPL.xlsx',
      'Data_RPL',
      RPL_TEMPLATE_COLUMNS,
      sampleRows
    );
    return sampleRows.length;
  }
  const staffMap = new Map();
  (staffList || []).forEach((s) => {
    if (s.staffId) staffMap.set(String(s.staffId), s.nama || s.staffId);
  });
  const activeOnly = (pesertaList || []).filter((p) => p.statusAktif !== 'Non-Aktif');
  const includeKelas = hasAnyKelasInPeserta(activeOnly);
  const comps = getRplComponents(rubrik);
  const exportHeaders = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Bidang Studi',
    ...(includeKelas ? ['Kelas'] : []),
    'Status Pengumpulan',
    'Kuota Revisi (Maks 3)',
    'Status Penilaian (dari 5)',
    'Persentase Penilaian (%)',
    ...comps.map((c) => `Link ${c.label}`),
    'Rata-Rata Nilai RPL',
    'Nama Penilai RPL',
  ];
  const rows = activeOnly.map((p, idx) => {
    const rpl = p.rpl || {};
    const prog = getRplAssessmentProgress(rpl, rpl.assessment, rubrik);
    const penilaiNama = p.verifikatorRpl ? (staffMap.get(String(p.verifikatorRpl)) || p.verifikatorRpl) : '';
    const revCount = Number(rpl.revisiStatus || 0);
    return [
      String(idx + 1),
      p.noAkun || '',
      cleanNimExport(p.nim, p),
      getNamaLaporDiriExport(p, p),
      p.mapel || '',
      ...(includeKelas ? [hasRealKelas(p.kelas) ? p.kelas : ''] : []),
      rpl.filled ? 'Sudah Mengumpulkan' : 'Belum Mengumpulkan',
      rpl.filled ? `${revCount}/3 (Sisa ${Math.max(0, 3 - revCount)})` : '-',
      rpl.filled ? `${prog.assessedCount}/${prog.total}` : '-',
      rpl.filled ? `${prog.pct}%` : '0%',
      ...comps.map((c) => rpl[c.key] || ''),
      prog.assessedCount > 0 ? String(prog.rataRata.toFixed(2)) : '',
      penilaiNama,
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Data_RPL_Lengkap_${stamp}.xlsx`,
    'Data_RPL',
    exportHeaders,
    rows
  );
  return rows.length;
}

export async function downloadRplExportXlsx(pesertaList = [], staffList = [], rubrik = null) {
  return downloadRplTemplateCsv(pesertaList, false, staffList, rubrik);
}

function excelColLetter(colNumber1Based) {
  let num = colNumber1Based;
  let str = '';
  while (num > 0) {
    const rem = (num - 1) % 26;
    str = String.fromCharCode(65 + rem) + str;
    num = Math.floor((num - 1) / 26);
  }
  return str;
}

function downloadExcelBuffer(buffer, filename) {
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

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

const RPL_GROUP_FILLS = [
  'FFFFF2CC',
  'FFFCE5CD',
  'FFF4CCCC',
  'FFD9EAD3',
  'FFC9DAF8',
  'FFE6E6FA',
  'FFD0E0E3',
];

export function getActiveRplAssessors(staffList = []) {
  return (staffList || []).filter(
    (s) =>
      s &&
      s.role !== 'admin' &&
      String(s.statusAkun || '').toLowerCase() === 'aktif' &&
      Array.isArray(s.permissions) &&
      s.permissions.includes('penilaian_rpl')
  );
}

export async function downloadRplPenilaiTemplateXlsx(pesertaList = [], staffList = [], templateOnly = true) {
  const ExcelJS = await loadExcelJs();
  const wb = new ExcelJS.Workbook();
  const assessors = getActiveRplAssessors(staffList);
  const allRplStaff = (staffList || []).filter(
    (s) => s && s.role !== 'admin' && Array.isArray(s.permissions) && s.permissions.includes('penilaian_rpl')
  );
  const refList = assessors.length > 0 ? assessors : allRplStaff;

  const wsRef = wb.addWorksheet('Referensi_Penilai');
  wsRef.columns = [
    { header: 'ID Penilai', key: 'staffId', width: 16 },
    { header: 'Nama Penilai', key: 'nama', width: 34 },
    { header: 'Username', key: 'username', width: 22 },
    { header: 'Status', key: 'status', width: 16 },
  ];
  const refHead = wsRef.getRow(1);
  refHead.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  refHead.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  refHead.alignment = { vertical: 'middle', horizontal: 'center' };
  refHead.height = 22;
  refList.forEach((s) => {
    const r = wsRef.addRow({
      staffId: String(s.staffId || ''),
      nama: String(s.nama || ''),
      username: String(s.username || ''),
      status: String(s.statusAkun || ''),
    });
    r.getCell(1).numFmt = '@';
  });
  const refLastRow = Math.max(2, refList.length + 1);
  wsRef.views = [{ state: 'frozen', ySplit: 1 }];

  const ws = wb.addWorksheet('Plotting_Penilai_RPL');
  const activeOnly = (pesertaList || []).filter((p) => p.statusAktif !== 'Non-Aktif');

  if (templateOnly) {
    ws.columns = [
      { header: 'No. Akun', key: 'noAkun', width: 22 },
      { header: 'ID Penilai', key: 'staffId', width: 18 },
      { header: 'Nama Penilai', key: 'namaPenilai', width: 34 },
    ];
    const hdr = ws.getRow(1);
    hdr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    hdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    hdr.alignment = { vertical: 'middle', horizontal: 'center' };
    hdr.height = 24;

    const sampleAkunRows = activeOnly.length > 0
      ? activeOnly.map((p) => ({ noAkun: String(p.noAkun || ''), staffId: String(p.verifikatorRpl || '') }))
      : [{ noAkun: '91000090199001', staffId: refList[0]?.staffId || '' }];

    sampleAkunRows.forEach((item, idx) => {
      const excelRow = idx + 2;
      const r = ws.addRow({
        noAkun: item.noAkun,
        staffId: item.staffId,
        namaPenilai: {
          formula: `IF(B${excelRow}="","",IFERROR(VLOOKUP(B${excelRow},Referensi_Penilai!$A$2:$B$${refLastRow},2,FALSE),"ID Tidak Ditemukan"))`,
        },
      });
      r.getCell(1).numFmt = '@';
      r.getCell(2).numFmt = '@';
      r.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      r.eachCell((cell) => { cell.border = THIN_BORDER; });
    });

    const maxValRow = Math.max(sampleAkunRows.length + 30, 100);
    for (let r = 2; r <= maxValRow; r++) {
      if (refList.length > 0) {
        ws.getCell(r, 2).dataValidation = {
          type: 'list',
          allowBlank: true,
          formulae: [`Referensi_Penilai!$A$2:$A$${refLastRow}`],
          showErrorMessage: true,
          errorTitle: 'ID Penilai Tidak Valid',
          error: 'Pilih ID Penilai dari dropdown (lihat sheet Referensi_Penilai).',
        };
      }
      if (r > sampleAkunRows.length + 1) {
        ws.getCell(r, 3).value = {
          formula: `IF(B${r}="","",IFERROR(VLOOKUP(B${r},Referensi_Penilai!$A$2:$B$${refLastRow},2,FALSE),"ID Tidak Ditemukan"))`,
        };
      }
    }
    ws.views = [{ state: 'frozen', ySplit: 1 }];
    const buf = await wb.xlsx.writeBuffer();
    downloadExcelBuffer(buf, 'Template_Import_Penilai_RPL.xlsx');
    return sampleAkunRows.length;
  }

  const includeKelas = hasAnyKelasInPeserta(activeOnly);
  const cols = [
    { header: 'No', width: 6 },
    { header: 'No. Akun', width: 22 },
    { header: 'NIM', width: 16 },
    { header: 'Nama Lengkap Sesuai Lapor Diri', width: 32 },
    { header: 'Bidang Studi', width: 26 },
    ...(includeKelas ? [{ header: 'Kelas', width: 16 }] : []),
    { header: 'ID Penilai', width: 18 },
    { header: 'Nama Penilai', width: 32 },
  ];
  ws.columns = cols;
  const hdr = ws.getRow(1);
  hdr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  hdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
  hdr.alignment = { vertical: 'middle', horizontal: 'center' };
  hdr.height = 24;

  const idColIdx = includeKelas ? 7 : 6;
  const idColLet = excelColLetter(idColIdx);
  const namaPenilaiColIdx = idColIdx + 1;

  activeOnly.forEach((p, idx) => {
    const excelRow = idx + 2;
    const vals = [
      idx + 1,
      String(p.noAkun || ''),
      cleanNimExport(p.nim, p),
      getNamaLaporDiriExport(p, p),
      String(p.mapel || ''),
      ...(includeKelas ? [hasRealKelas(p.kelas) ? String(p.kelas) : ''] : []),
      String(p.verifikatorRpl || ''),
      {
        formula: `IF(${idColLet}${excelRow}="","",IFERROR(VLOOKUP(${idColLet}${excelRow},Referensi_Penilai!$A$2:$B$${refLastRow},2,FALSE),"ID Tidak Ditemukan"))`,
      },
    ];
    const r = ws.addRow(vals);
    r.getCell(2).numFmt = '@';
    r.getCell(3).numFmt = '@';
    r.getCell(idColIdx).numFmt = '@';
    r.getCell(namaPenilaiColIdx).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    if (refList.length > 0) {
      r.getCell(idColIdx).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`Referensi_Penilai!$A$2:$A$${refLastRow}`],
        showErrorMessage: false,
      };
    }
    r.eachCell((cell) => { cell.border = THIN_BORDER; });
  });

  ws.views = [{ state: 'frozen', ySplit: 1 }];
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const buf = await wb.xlsx.writeBuffer();
  downloadExcelBuffer(buf, `Export_Plotting_Penilai_RPL_${stamp}.xlsx`);
  return activeOnly.length;
}

export async function downloadRplPenilaiExportXlsx(pesertaList = [], staffList = []) {
  return downloadRplPenilaiTemplateXlsx(pesertaList, staffList, false);
}

export async function downloadRplMassScoreTemplateXlsx({
  pesertaList = [],
  staffList = [],
  rubrik = null,
  mode = 'template', // 'template' | 'export'
} = {}) {
  const ExcelJS = await loadExcelJs();
  const wb = new ExcelJS.Workbook();
  const comps = getRplComponents(rubrik);
  const activeAssessors = getActiveRplAssessors(staffList);
  const refList = activeAssessors.length > 0
    ? activeAssessors
    : (staffList || []).filter((s) => s && s.role !== 'admin' && Array.isArray(s.permissions) && s.permissions.includes('penilaian_rpl'));

  const ws = wb.addWorksheet('Nilai RPL');

  // Row 1 & Row 2 Merged Headers
  ws.mergeCells('A1:A2');
  ws.getCell('A1').value = 'No. Akun';
  ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
  ws.getCell('A1').font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  ws.getColumn(1).width = 20;

  ws.mergeCells('B1:B2');
  ws.getCell('B1').value = 'ID Penilai';
  ws.getCell('B1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
  ws.getCell('B1').font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
  ws.getCell('B1').alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  ws.getColumn(2).width = 15;

  let curCol = 3;
  const compRanges = [];
  comps.forEach((comp, cIdx) => {
    const subs = Array.isArray(comp.subIndikator) && comp.subIndikator.length > 0
      ? comp.subIndikator
      : ['Keterbukaan (Aksesibilitas Dokumen)', 'Kelengkapan Dokumen', 'Kualitas dan Kesesuaian Dokumen'];
    const fillHex = RPL_GROUP_FILLS[cIdx % RPL_GROUP_FILLS.length];
    const startCol = curCol;
    const endCol = curCol + subs.length - 1;
    if (endCol > startCol) {
      ws.mergeCells(1, startCol, 1, endCol);
    }
    const gCell = ws.getCell(1, startCol);
    gCell.value = comp.judul || comp.label;
    gCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillHex } };
    gCell.font = { bold: true, color: { argb: 'FF0F172A' }, size: 10 };
    gCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

    subs.forEach((subTitle, sIdx) => {
      const col = startCol + sIdx;
      const sCell = ws.getCell(2, col);
      sCell.value = subTitle;
      sCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillHex } };
      sCell.font = { bold: true, color: { argb: 'FF1E293B' }, size: 9 };
      sCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      ws.getColumn(col).width = 18;
    });

    compRanges.push({ comp, subs, startCol, endCol, fillHex });
    curCol = endCol + 1;
  });

  // Kelompok Nilai Akhir per Indikator
  const naStartCol = curCol;
  const naEndCol = curCol + comps.length - 1;
  if (naEndCol > naStartCol) {
    ws.mergeCells(1, naStartCol, 1, naEndCol);
  }
  const naHdr = ws.getCell(1, naStartCol);
  naHdr.value = 'Nilai Akhir';
  naHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEAD1DC' } };
  naHdr.font = { bold: true, color: { argb: 'FF0F172A' }, size: 10 };
  naHdr.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

  comps.forEach((comp, cIdx) => {
    const col = naStartCol + cIdx;
    const cell = ws.getCell(2, col);
    cell.value = comp.judul || comp.label;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEAD1DC' } };
    cell.font = { bold: true, color: { argb: 'FF1E293B' }, size: 9 };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    ws.getColumn(col).width = 17;
  });

  // Kolom Rata-Rata Akhir
  const avgCol = naEndCol + 1;
  ws.mergeCells(1, avgCol, 2, avgCol);
  const avgHdr = ws.getCell(1, avgCol);
  avgHdr.value = 'Rata-Rata Akhir';
  avgHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D2E9' } };
  avgHdr.font = { bold: true, color: { argb: 'FF0F172A' }, size: 10 };
  avgHdr.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  ws.getColumn(avgCol).width = 16;

  ws.getRow(1).height = 30;
  ws.getRow(2).height = 42;
  for (let r = 1; r <= 2; r++) {
    for (let c = 1; c <= avgCol; c++) {
      ws.getCell(r, c).border = THIN_BORDER;
    }
  }

  // Referensi_Penilai Sheet
  const wsRef = wb.addWorksheet('Referensi_Penilai');
  wsRef.columns = [
    { header: 'ID Penilai', width: 16 },
    { header: 'Nama Penilai', width: 34 },
    { header: 'Username', width: 22 },
    { header: 'Status', width: 16 },
  ];
  const rHdr = wsRef.getRow(1);
  rHdr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  rHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  rHdr.alignment = { vertical: 'middle', horizontal: 'center' };
  refList.forEach((s) => {
    const r = wsRef.addRow([String(s.staffId || ''), String(s.nama || ''), String(s.username || ''), String(s.statusAkun || '')]);
    r.getCell(1).numFmt = '@';
  });
  const refLastRow = Math.max(2, refList.length + 1);
  wsRef.views = [{ state: 'frozen', ySplit: 1 }];

  // Panduan_Rubrik Sheet
  const wsGuide = wb.addWorksheet('Panduan_Rubrik');
  if (rubrik?.lptkMode === 'tabel_bersama' && Array.isArray(rubrik?.sharedTable?.columns) && Array.isArray(rubrik?.sharedTable?.rows)) {
    const tCols = rubrik.sharedTable.columns;
    wsGuide.columns = [
      { header: 'Indikator / Nilai', width: 32 },
      ...tCols.map((c) => ({ header: String(c.nilai ?? ''), width: 38 })),
    ];
    const gHdr = wsGuide.getRow(1);
    gHdr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    gHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
    rubrik.sharedTable.rows.forEach((sr) => {
      const added = wsGuide.addRow([
        sr.label || '',
        ...tCols.map((c) => sr.deskripsi?.[c.id] || ''),
      ]);
      added.eachCell((cell) => {
        cell.alignment = { wrapText: true, vertical: 'top' };
        cell.border = THIN_BORDER;
      });
    });
  } else {
    wsGuide.columns = [
      { header: 'No', width: 6 },
      { header: 'Indikator / Komponen', width: 32 },
      { header: 'Sub-Indikator', width: 32 },
      { header: 'Redaksi / Level & Skor', width: 48 },
    ];
    const gHdr = wsGuide.getRow(1);
    gHdr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    gHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
    const rawComps = Array.isArray(rubrik?.komponen) ? rubrik.komponen : [];
    comps.forEach((comp, idx) => {
      const rawComp = rawComps[idx] || {};
      const levelsText = Array.isArray(rawComp.levels)
        ? rawComp.levels.map((l) => `${l.label} (${l.nilai}): ${l.deskripsi}`).join(' | ')
        : '';
      wsGuide.addRow([
        idx + 1,
        comp.judul,
        comp.subIndikator.join('; '),
        `${rawComp.redaksi || ''}${levelsText ? ` — Skala: ${levelsText}` : ''}`,
      ]);
    });
  }

  // Populate Data Rows starting at Row 3
  const activePeserta = (pesertaList || []).filter((p) => p.statusAktif !== 'Non-Aktif');
  const dataRows = mode === 'export'
    ? activePeserta
    : (activePeserta.length > 0 ? activePeserta : [{ noAkun: '91000090199001', verifikatorRpl: refList[0]?.staffId || '', rpl: {} }]);

  const naStartLet = excelColLetter(naStartCol);
  const naEndLet = excelColLetter(naEndCol);

  dataRows.forEach((p, idx) => {
    const excelRow = idx + 3;
    const cellA = ws.getCell(excelRow, 1);
    cellA.value = String(p.noAkun || '');
    cellA.numFmt = '@';

    const cellB = ws.getCell(excelRow, 2);
    cellB.value = String(p.verifikatorRpl || '');
    cellB.numFmt = '@';
    if (refList.length > 0) {
      cellB.dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`Referensi_Penilai!$A$2:$A$${refLastRow}`],
        showErrorMessage: false,
      };
    }

    const existingScores = p.rpl?.assessment?.scores || {};
    compRanges.forEach((cr, cIdx) => {
      const entry = existingScores[cr.comp.key];
      const subScores = entry?.subScores && typeof entry.subScores === 'object' ? entry.subScores : null;
      cr.subs.forEach((subTitle, sIdx) => {
        const col = cr.startCol + sIdx;
        const c = ws.getCell(excelRow, col);
        const rawSub = subScores ? subScores[subTitle] : undefined;
        if (mode === 'export') {
          if (rawSub !== undefined && rawSub !== '' && rawSub !== null && Number.isFinite(Number(rawSub))) {
            c.value = Number(rawSub);
          } else if (!subScores && entry?.nilai !== undefined && entry?.nilai !== '' && Number.isFinite(Number(entry.nilai))) {
            c.value = Number(entry.nilai);
          }
        }
        c.numFmt = '0.##';
        c.alignment = { horizontal: 'center', vertical: 'middle' };
        c.dataValidation = {
          type: 'decimal',
          operator: 'between',
          allowBlank: true,
          formulae: [0, 100],
          showErrorMessage: true,
          errorTitle: 'Rentang Nilai 0–100',
          error: 'Masukkan nilai angka antara 0 sampai 100.',
        };
      });

      const naCol = naStartCol + cIdx;
      const naCell = ws.getCell(excelRow, naCol);
      const sLet = excelColLetter(cr.startCol);
      const eLet = excelColLetter(cr.endCol);
      naCell.value = {
        formula: `IF(COUNT(${sLet}${excelRow}:${eLet}${excelRow})>0,AVERAGE(${sLet}${excelRow}:${eLet}${excelRow}),"")`,
      };
      naCell.numFmt = '0.00';
      naCell.alignment = { horizontal: 'center', vertical: 'middle' };
      naCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDF2F8' } };
    });

    const avgCell = ws.getCell(excelRow, avgCol);
    avgCell.value = {
      formula: `IF(COUNT(${naStartLet}${excelRow}:${naEndLet}${excelRow})>0,AVERAGE(${naStartLet}${excelRow}:${naEndLet}${excelRow}),"")`,
    };
    avgCell.numFmt = '0.00';
    avgCell.font = { bold: true };
    avgCell.alignment = { horizontal: 'center', vertical: 'middle' };
    avgCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F3FF' } };

    for (let c = 1; c <= avgCol; c++) {
      ws.getCell(excelRow, c).border = THIN_BORDER;
    }
  });

  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 2 }];
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const buf = await wb.xlsx.writeBuffer();
  downloadExcelBuffer(
    buf,
    mode === 'export'
      ? `Export_Input_Massal_Penilaian_RPL_${stamp}.xlsx`
      : `Template_Input_Massal_Penilaian_RPL_${stamp}.xlsx`
  );
  return dataRows.length;
}

export async function parseRplMassScoreImportFile(file, rubrik) {
  const comps = getRplComponents(rubrik);
  const normText = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const buf = await file.arrayBuffer();

  let row1 = [];
  let row2 = [];
  let dataStartIdx = 2;
  let allMatrix = [];

  try {
    const ExcelJS = await loadExcelJs();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);
    const ws = wb.getWorksheet('Nilai RPL') || wb.worksheets[0];
    if (!ws) throw new Error('Sheet nilai RPL tidak ditemukan.');

    const maxCol = Math.max(ws.columnCount || 0, 10);
    const maxRow = ws.rowCount || 0;
    const readCellVal = (rIdx, cIdx) => {
      const cell = ws.getCell(rIdx, cIdx);
      const val = cell ? cell.value : '';
      if (val && typeof val === 'object') {
        if (val.result !== undefined && val.result !== null) return val.result;
        if (Array.isArray(val.richText)) return val.richText.map((rt) => rt.text || '').join('');
        if (val.text !== undefined) return val.text;
        return '';
      }
      return val === null || val === undefined ? '' : val;
    };

    for (let r = 1; r <= maxRow; r++) {
      const arr = [];
      for (let c = 1; c <= maxCol; c++) {
        arr.push(readCellVal(r, c));
      }
      allMatrix.push(arr);
    }
  } catch {
    const XLSX = await loadXlsx();
    const wb = XLSX.read(buf, { type: 'array' });
    const sName = wb.SheetNames.find((n) => n.toLowerCase().includes('nilai')) || wb.SheetNames[0];
    allMatrix = XLSX.utils.sheet_to_json(wb.Sheets[sName], { header: 1, defval: '' });
  }

  if (allMatrix.length < 2) {
    throw new Error('Isi file Excel kosong atau tidak memiliki header indikator & sub-indikator.');
  }

  row1 = [...(allMatrix[0] || [])];
  row2 = [...(allMatrix[1] || [])];

  // Propagasi horizontal header Row 1 yang di-merge
  let lastGroup = '';
  for (let c = 0; c < Math.max(row1.length, row2.length); c++) {
    const v1 = String(row1[c] || '').trim();
    if (v1) {
      lastGroup = v1;
    } else if (lastGroup && String(row2[c] || '').trim()) {
      row1[c] = lastGroup;
    }
  }

  const colCount = Math.max(row1.length, row2.length);
  let akunCol = -1;
  let penilaiCol = -1;
  const mappings = [];

  for (let c = 0; c < colCount; c++) {
    const h1 = normText(row1[c]);
    const h2 = normText(row2[c]);

    if (akunCol === -1 && (h1.includes('no. akun') || h1.includes('no akun') || h1.includes('nomor akun') || h2.includes('no. akun') || h2.includes('nomor akun'))) {
      akunCol = c;
      continue;
    }
    if (penilaiCol === -1 && (h1.includes('id penilai') || h1.includes('kode penilai') || h1 === 'penilai' || h2.includes('id penilai') || h2 === 'penilai')) {
      penilaiCol = c;
      continue;
    }
    if (h1.includes('nilai akhir') || h1.includes('rata-rata akhir') || h1.includes('rata rata')) {
      continue;
    }

    const matchedComp = comps.find(
      (comp) => normText(comp.judul) === h1 || normText(comp.label) === h1 || normText(comp.key) === h1
    );
    if (matchedComp && h2) {
      const matchedSub =
        matchedComp.subIndikator.find((s) => normText(s) === h2) ||
        String(row2[c] || '').trim();
      mappings.push({ colIdx: c, compKey: matchedComp.key, compJudul: matchedComp.judul, subTitle: matchedSub });
    }
  }

  if (akunCol === -1) {
    throw new Error('Kolom "No. Akun" tidak ditemukan pada file Excel.');
  }
  if (mappings.length === 0) {
    throw new Error('Kolom indikator / sub-indikator rubrik tidak sesuai dengan rubrik yang difiksasi. Unduh ulang template terbaru.');
  }

  const rows = [];
  const warnings = [];
  for (let r = dataStartIdx; r < allMatrix.length; r++) {
    const line = allMatrix[r] || [];
    const noAkun = cleanAkunImport(line[akunCol]);
    if (!noAkun) continue;
    const staffId = penilaiCol !== -1 ? String(line[penilaiCol] || '').trim() : '';

    const scores = {};
    let hasAnyScore = false;
    let compSum = 0;
    let compCnt = 0;

    mappings.forEach((m) => {
      const raw = line[m.colIdx];
      if (raw === '' || raw === null || raw === undefined) return;
      const strVal = String(raw).trim().replace(',', '.');
      if (strVal === '') return;
      const num = Number(strVal);
      if (!Number.isFinite(num) || num < 0 || num > 100) {
        warnings.push(`Baris ${r + 1} (${noAkun}): nilai "${raw}" pada ${m.compJudul} - ${m.subTitle} tidak valid (harus 0–100).`);
        return;
      }
      if (!scores[m.compKey]) scores[m.compKey] = { subScores: {}, nilai: '' };
      scores[m.compKey].subScores[m.subTitle] = num;
      hasAnyScore = true;
    });

    if (!hasAnyScore) continue;

    comps.forEach((c) => {
      const entry = scores[c.key];
      if (!entry) return;
      const subNums = Object.values(entry.subScores).filter((v) => Number.isFinite(Number(v))).map(Number);
      if (subNums.length > 0) {
        const avg = Number((subNums.reduce((a, b) => a + b, 0) / subNums.length).toFixed(2));
        entry.nilai = avg;
        compSum += avg;
        compCnt++;
      }
    });

    rows.push({
      noAkun,
      staffId,
      scores,
      assessedCount: compCnt,
      totalComps: comps.length,
      rataRata: compCnt > 0 ? Number((compSum / compCnt).toFixed(2)) : 0,
    });
  }

  return { rows, warnings, mappedColumns: mappings.length };
}

export async function downloadPenilaianRplExportXlsx(rplList = [], pesertaList = [], rubrik = null) {
  const pMap = buildPesertaLookupMap(pesertaList);
  const comps = getRplComponents(rubrik);
  const includeKelas = (rplList || []).some((row) => {
    const pObj = pMap.get(String(row.noAkun || '').trim());
    return hasRealKelas(row.kelas) || hasRealKelas(pObj?.kelas);
  });
  const exportHeaders = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Bidang Studi',
    ...(includeKelas ? ['Kelas'] : []),
    'Status Penilaian (dari 5)',
    'Persentase Penilaian (%)',
    ...comps.map((c) => `Skor ${c.judul || c.key}`),
    'Rata-Rata Nilai RPL',
    'Catatan Akhir Penilai',
    'Dinilai Oleh',
    'Waktu Penilaian',
  ];
  const rows = (rplList || []).map((row, idx) => {
    const pObj = pMap.get(String(row.noAkun || '').trim());
    const ass = row.assessment;
    const prog = getRplAssessmentProgress(row.rpl || { filled: true }, ass, rubrik);
    const kVal = hasRealKelas(row.kelas) ? row.kelas : (hasRealKelas(pObj?.kelas) ? pObj.kelas : '');
    return [
      String(idx + 1),
      row.noAkun || '',
      cleanNimExport(row.nim, pObj),
      getNamaLaporDiriExport(row, pObj),
      row.mapel || pObj?.mapel || '',
      ...(includeKelas ? [kVal] : []),
      `${prog.assessedCount}/${prog.total}`,
      `${prog.pct}%`,
      ...comps.map((c) => (ass?.scores?.[c.key]?.nilai !== undefined && ass?.scores?.[c.key]?.nilai !== '' ? String(ass.scores[c.key].nilai) : '')),
      prog.assessedCount > 0 ? String(prog.rataRata.toFixed(2)) : '',
      ass?.catatanAkhir || '',
      ass?.assessedBy || '',
      ass?.assessedAt || '',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Penilaian_RPL_${stamp}.xlsx`,
    'Penilaian_RPL',
    exportHeaders,
    rows
  );
  return rows.length;
}

export async function downloadPraUkinTemplateCsv(pesertaList = [], templateOnly = true) {
  if (templateOnly) {
    const sampleRows = [
      [
        '91000090199001',
        'CONTOH PESERTA, S.Pd.I',
        'PAI-A',
        'https://drive.google.com/file/d/contoh-video-ukin/view',
        'https://drive.google.com/file/d/contoh-perangkat-ukin/view',
        'Belum Dinilai',
        'Belum Dinilai',
        'WL-01',
      ],
    ];
    await triggerXlsxDownload(
      'Template_Import_Pra_UKIN.xlsx',
      'Data_Pra_UKIN',
      PRA_UKIN_TEMPLATE_COLUMNS,
      sampleRows
    );
    return sampleRows.length;
  }
  const exportHeaders = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Bidang Studi',
    'Kelas',
    'Link Video UKIN',
    'Link Perangkat UKIN',
    'Hasil Verifikasi Link 1',
    'Catatan Video',
    'Hasil Verifikasi Link 2',
    'Catatan Perangkat',
    'Penilai Pra UKIN',
  ];
  const activeOnly = (pesertaList || []).filter((p) => p.statusAktif !== 'Non-Aktif');
  const rows = activeOnly.map((p, idx) => {
    const ukin = p.praUkin || {};
    return [
      String(idx + 1),
      p.noAkun || '',
      cleanNimExport(p.nim, p),
      getNamaLaporDiriExport(p, p),
      p.mapel || '',
      p.kelas === 'Belum Diplot' ? '' : (p.kelas || ''),
      ukin.linkVideo || '',
      ukin.linkPerangkat || '',
      ukin.verifVideo || 'Belum Dinilai',
      ukin.catatanVideo || '',
      ukin.verifPerangkat || 'Belum Dinilai',
      ukin.catatanPerangkat || '',
      p.verifikatorUkin || '',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Data_Pra_UKIN_Lengkap_${stamp}.xlsx`,
    'Data_Pra_UKIN',
    exportHeaders,
    rows
  );
  return rows.length;
}

export async function downloadPraUkinExportXlsx(pesertaList = []) {
  return downloadPraUkinTemplateCsv(pesertaList, false);
}

export async function downloadLaporDiriExportCsv(pesertaList = [], verifikasiRecords = []) {
  const verMap = new Map();
  (verifikasiRecords || []).forEach((v) => {
    verMap.set(String(v.noAkun || '').trim(), v);
  });
  const headers = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Nama Lengkap (Master)',
    'Nama Sesuai Ijazah S1',
    'Tempat Lahir',
    'Tanggal Lahir',
    'NPK',
    'NUPTK',
    'NISN',
    'Disabilitas',
    'Status Guru',
    'NIP',
    'Status Kawin',
    'Email Pribadi',
    'Nama Ayah',
    'Nama Ibu',
    'Nomor Pribadi (WA)',
    'Nomor Darurat',
    'Hubungan Darurat',
    'Alamat Domisili',
    'RT Domisili',
    'RW Domisili',
    'Provinsi Domisili',
    'Kabupaten/Kota Domisili',
    'Kecamatan Domisili',
    'Kelurahan Domisili',
    'Kode Pos Domisili',
    'Nama Sekolah/Madrasah',
    'Jenjang Mengajar',
    'Alamat Tempat Tugas',
    'Provinsi Tugas',
    'Kabupaten/Kota Tugas',
    'Kecamatan Tugas',
    'Kelurahan Tugas',
    'Kode Pos Tugas',
    'TMT Mengajar',
    'Honor',
    'Bidang Studi PPG',
    'Jenjang Acuan',
    'Kategori PT',
    'Perguruan Tinggi S1',
    'Program Studi S1',
    'Tahun Lulus S1',
    'No Ijazah S1',
    'Perguruan Tinggi S2',
    'Program Studi S2',
    'Tahun Lulus S2',
    'No Ijazah S2',
    'Deteksi Linieritas',
    'Verifikasi Linieritas',
    'Status Revisi',
    'Motivasi',
    'Link Ijazah S1',
    'Link Transkrip S1',
    'Link Izin Sekolah',
    'Link SK Pertama',
    'Link Pakta Integritas',
    'Link Pas Foto',
    'Link KTP',
    'Link Ket Sehat',
    'Link Riwayat S1',
    'Link Riwayat S2',
  ];
  const activeOnly = (pesertaList || []).filter((p) => p.statusAktif !== 'Non-Aktif');
  const rows = activeOnly.map((p, idx) => {
    const ld = p.laporDiri || {};
    const v = verMap.get(String(p.noAkun || '').trim()) || {};
    return [
      String(idx + 1),
      p.noAkun || '',
      cleanNimExport(p.nim, p),
      getNamaLaporDiriExport(p, p),
      p.nama || '',
      ld.namaIjazahS1 || '',
      ld.tempatlahir || '',
      ld.tanggallahir || '',
      ld.npk || '',
      ld.nuptk || '',
      ld.nisn || '',
      ld.disabilitas || '',
      ld.statusGuru || '',
      ld.nip || '',
      ld.statusKawin || ld.nikah || '',
      ld.emailPribadi || '',
      ld.namaAyah || '',
      ld.namaIbu || '',
      ld.whatsapp || '',
      ld.kontakDarurat || '',
      ld.hubDarurat || '',
      ld.dom_jalan || '',
      ld.dom_rt || '',
      ld.dom_rw || '',
      ld.dom_prov_nama || '',
      ld.dom_kab_nama || '',
      ld.dom_kec_nama || '',
      ld.dom_kel_nama || '',
      ld.dom_kodepos || '',
      ld.satker_nama || '',
      ld.JenjangMengajar || '',
      ld.sat_jalan || '',
      ld.sat_prov_nama || '',
      ld.sat_kab_nama || '',
      ld.sat_kec_nama || '',
      ld.sat_kel_nama || '',
      ld.sat_kodepos || '',
      ld.tmtMengajar || '',
      ld.honor || '',
      p.mapel || '',
      ld.jenjangPendidikan || '',
      ld.jenisPt || '',
      ld.s1Univ || '',
      ld.s1Prodi || '',
      ld.s1Lulus || '',
      ld.s1NoIjazah || '',
      ld.s2Univ || '',
      ld.s2Prodi || '',
      ld.s2Lulus || '',
      ld.s2NoIjazah || '',
      v.autoLinearity?.status || ld.autoLinearityStatus || '',
      v.overallStatus || '',
      ld.filled ? String(ld.revisiStatus ?? 0) : 'Belum Isi',
      ld.motivasi || '',
      ld.ijazahS1 || '',
      ld.transkripS1 || '',
      ld.izinSekolah || '',
      ld.skGuru || '',
      ld.paktaIntegritas || '',
      ld.pasFoto || '',
      ld.ktp || '',
      ld.ketSehat || '',
      ld.riwayatS1File || '',
      ld.riwayatS2File || '',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Hasil_Isian_Lapor_Diri_${stamp}.xlsx`,
    'Hasil_Lapor_Diri',
    headers,
    rows
  );
  return rows.length;
}

export async function downloadLaporDiriTemplateXlsx() {
  const rows = [
    [
      '2026-06-01 09:00:00',
      '91000090199001',
      'CONTOH PESERTA, S.Pd.I',
      'CONTOH PESERTA',
      'JAKARTA',
      '1992-05-12',
      '0000000000000',
      '0000000000000000',
      '0000000000',
      'Tidak Ada',
      'Non ASN',
      '-',
      'Menikah',
      'contoh@gmail.com',
      'H. AHMAD',
      'HJ. SITI',
      '081234567890',
      '081298765432',
      'Suami/Istri',
      'Jl. Pendidikan No. 1',
      '001',
      '002',
      '31',
      'DKI JAKARTA',
      '3174',
      'KOTA ADM. JAKARTA SELATAN',
      '3174010',
      'JAGAKARSA',
      '3174010001',
      'CIPEDAK',
      '12630',
      'MAN 1 JAKARTA',
      'MA',
      'Jl. Madrasah No. 10',
      '003',
      '004',
      '31',
      'DKI JAKARTA',
      '3174',
      'KOTA ADM. JAKARTA SELATAN',
      '3174010',
      'JAGAKARSA',
      '3174010002',
      'SRENGSENG SAWAH',
      '12640',
      '2018-07-01',
      '3500000',
      'UIN SYARIF HIDAYATULLAH JAKARTA',
      'Pendidikan Agama Islam',
      '2015',
      'IJZ-S1-2015-001',
      'https://drive.google.com/file/d/contoh-riwayat-s1/view',
      '',
      '',
      '',
      '',
      '',
      'https://drive.google.com/file/d/contoh-ijazah-s1/view',
      'https://drive.google.com/file/d/contoh-transkrip-s1/view',
      'https://drive.google.com/file/d/contoh-izin/view',
      'https://drive.google.com/file/d/contoh-sk/view',
      'https://drive.google.com/file/d/contoh-pakta/view',
      'https://drive.google.com/file/d/contoh-foto/view',
      'https://drive.google.com/file/d/contoh-ktp/view',
      'https://drive.google.com/file/d/contoh-sehat/view',
      '0',
    ],
  ];

  await triggerXlsxDownload(
    'Template_Import_Lapor_Diri_66_Kolom.xlsx',
    'Lapor_Diri',
    LAPOR_DIRI_IMPORT_COLUMNS_66,
    rows
  );
  return rows.length;
}

export async function downloadIntegratedRekapCsv(pesertaList = [], verifikasiRecords = []) {
  const verMap = new Map();
  (verifikasiRecords || []).forEach((v) => {
    verMap.set(String(v.noAkun || '').trim(), v);
  });
  const activeOnly = (pesertaList || []).filter((p) => p.statusAktif !== 'Non-Aktif');
  const rows = activeOnly.map((p, idx) => {
    const v = verMap.get(String(p.noAkun || '').trim()) || {};
    const ld = p.laporDiri || {};
    const autoLin = v.autoLinearity || {};
    const assessment = p.rpl?.assessment;
    const ukin = p.praUkin || {};
    return [
      String(idx + 1),
      p.noAkun || '',
      cleanNimExport(p.nim, p),
      getNamaLaporDiriExport(p, p),
      p.nama || '',
      p.statusAktif || 'Aktif',
      p.catatanStatus || '',
      p.mapel || '',
      p.kelas || '',
      p.waliKelas || '',
      ld.filled ? 'Sudah Mengisi' : 'Belum Mengisi',
      ld.filled ? String(ld.revisiStatus ?? 0) : '-',
      ld.jenjangPendidikan || v.jenjangPendidikan || '',
      ld.jenisPt || v.jenisPt || '',
      ld.s1Univ || v.bachelorInstitution || '',
      ld.s1Prodi || v.bachelorProgram || '',
      ld.tmtMengajar || v.tmtMengajar || '',
      autoLin.status || ld.autoLinearityStatus || '',
      autoLin.reason || '',
      v.overallStatus || 'Belum',
      p.verifikatorLinieritas || '',
      p.verifikatorUkin || '',
      p.verifikatorRpl || '',
      assessment ? 'Sudah Dinilai' : p.rpl?.filled ? 'Menunggu Nilai' : 'Belum Mengisi',
      assessment ? String(assessment.rataRata ?? '') : '',
      ukin.linkVideo || ukin.linkPerangkat ? `${ukin.verifVideo || '-'} / ${ukin.verifPerangkat || '-'}` : 'Belum Mengisi',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Rekap_Terpadu_Portal_PPG_${stamp}.xlsx`,
    'Rekap_Terpadu',
    REKAP_TERPADU_COLUMNS,
    rows
  );
  return rows.length;
}

function cleanExcelCell(val) {
  let s = String(val || '').trim();
  if (s.startsWith('="') && s.endsWith('"')) {
    s = s.slice(2, -1);
  }
  return s.replace(/""/g, '"').trim();
}

function parseCsvLine(line, delimiter) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(cleanExcelCell(cur));
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cleanExcelCell(cur));
  return out;
}

/** Mendukung copy-paste TSV langsung dari Microsoft Excel atau teks CSV */
export function parseDelimitedText(text) {
  const cleanText = String(text || '').replace(/^\uFEFF/, '').trim();
  if (!cleanText) return { headers: [], rows: [] };
  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (!lines.length) return { headers: [], rows: [] };

  const first = lines[0];
  let delimiter = ',';
  if (first.includes('\t')) delimiter = '\t';
  else if (first.split(';').length > first.split(',').length) delimiter = ';';

  const headers = parseCsvLine(lines[0], delimiter);
  const normHeaders = headers.map((h) => h.trim().toLowerCase());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], delimiter);
    if (cells.every((c) => !c)) continue;
    const obj = { __cells: cells, __headers: normHeaders };
    normHeaders.forEach((h, idx) => {
      obj[h] = cells[idx] !== undefined ? cells[idx] : '';
    });
    rows.push(obj);
  }
  return { headers, rows };
}

/** Membaca file formal Excel (.xlsx / .xls) secara langsung ke array objek */
export async function parseExcelFile(file) {
  const XLSX = await loadXlsx();
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', raw: false });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return { headers: [], rows: [] };
  const ws = wb.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false, blankrows: false });
  if (!matrix.length) return { headers: [], rows: [] };
  const headers = (matrix[0] || []).map((h) => cleanExcelCell(h));
  const normHeaders = headers.map((h) => h.trim().toLowerCase());
  const rows = [];
  for (let i = 1; i < matrix.length; i++) {
    const cells = (matrix[i] || []).map((c) => cleanExcelCell(c));
    if (cells.every((c) => !c)) continue;
    const obj = { __cells: cells, __headers: normHeaders };
    normHeaders.forEach((h, idx) => {
      obj[h] = cells[idx] !== undefined ? cells[idx] : '';
    });
    rows.push(obj);
  }
  return { headers, rows };
}

export function extractRowLinks(rawObj = {}) {
  const found = [];
  if (Array.isArray(rawObj.__cells) && Array.isArray(rawObj.__headers)) {
    rawObj.__cells.forEach((cellVal, idx) => {
      const val = String(cellVal || '').trim();
      if (/^https?:\/\/\S+/i.test(val)) {
        found.push({ key: rawObj.__headers[idx] || `kolom-${idx + 1}`, url: val });
      }
    });
    return found;
  }
  Object.entries(rawObj || {}).forEach(([k, v]) => {
    if (k.startsWith('__')) return;
    const val = String(v || '').trim();
    if (/^https?:\/\/\S+/i.test(val)) {
      found.push({ key: k, url: val });
    }
  });
  return found;
}

function resolveStaffId(rawInput, staffList = []) {
  const val = String(rawInput || '').trim();
  if (!val) return '';
  const low = val.toLowerCase();
  const match = staffList.find(
    (s) =>
      String(s.staffId || '').toLowerCase() === low ||
      String(s.username || '').toLowerCase() === low ||
      String(s.nama || '').toLowerCase() === low
  );
  return match ? match.staffId : val;
}

export function mapRowsToMasterPeserta(parsedRows) {
  return parsedRows
    .map((r) => ({
      __links: extractRowLinks(r),
      no: r['no'] || '',
      noAkun: r['nomor akun'] || r['no akun'] || r['no_akun'] || r['akun'] || '',
      nama: r['nama lengkap'] || r['nama'] || '',
      kategoriPeserta: r['kategori peserta'] || '',
      jk: r['jenis kelamin'] || 'Laki-laki',
      instansi: r['tempat tugas'] || r['instansi'] || r['nama sekolah'] || '',
      mapel: r['bidang studi'] || r['mapel'] || r['mata pelajaran'] || '',
      namaIjazah: r['nama sesuai ijazah'] || '',
      namaIbu: r['nama ibu'] || '',
      email: r['email'] || '',
      telp: r['no telepon'] || r['nomor telepon'] || r['telp'] || '',
      npkNuptk: r['npk/nuptk'] || r['npk'] || r['nuptk'] || '',
      nik: r['nik'] || '',
      nip: r['nip'] || '',
      statusPegawai: r['status pegawai'] || '',
      golongan: r['golongan'] || '',
      tempatLahir: r['tempat lahir'] || '',
      tanggalLahir: r['tanggal lahir'] || '',
      provinsi: r['provinsi'] || '',
      kabupaten: r['kabupaten'] || r['kabupaten/kota'] || '',
      kecamatan: r['kecamatan'] || '',
      kelurahan: r['kelurahan'] || '',
      jalan: r['jalan'] || r['alamat rumah'] || '',
      rt: r['rt'] || '',
      rw: r['rw'] || '',
      kodePos: r['kode pos'] || '',
      alamatTempatTugas: r['alamat tempat tugas'] || '',
      provinsiTugas: r['provinsi tempat tugas'] || r['provinsi tugas'] || r['provinsi'] || '',
      kabupatenTugas: r['kabupaten tempat tugas'] || r['kabupaten/kota tugas'] || r['kabupaten tugas'] || r['kabupaten/kota'] || r['kabupaten'] || '',
      jenjang: r['jenjang'] || r['jenjang sekolah'] || '',
      gelombang: r['gelombang'] || '',
      sumberDana: r['sumber dana'] || r['sumber pembiayaan'] || '',
      statusGuru: r['status guru'] || r['status'] || '',
      nonAktifPermanen: r['non aktif permanen'] || 'Tidak',
    }))
    .filter((x) => x.noAkun && x.nama);
}

export function mapRowsToPlottingWalas(parsedRows, pesertaList = []) {
  const pMap = buildPesertaLookupMap(pesertaList);
  return parsedRows
    .map((r) => {
      const noAkun = cleanAkunImport(r['nomor akun'] || r['no akun'] || r['no_akun'] || '');
      const matched = pMap.get(noAkun);
      const namaRes = getNamaLaporDiriExport({ noAkun, nama: r['nama lengkap'] || r['nama'] || '' }, matched);
      return {
        __links: extractRowLinks(r),
        noAkun,
        nama: namaRes,
        kelas: r['nama kelas'] ?? r['kelas'] ?? '',
        waliKelas:
          r['nama wali kelas'] ||
          r['nama wali kelas (dpa)'] ||
          r['wali kelas'] ||
          r['dosen wali'] ||
          '',
        waWaliKelas:
          r['nomor wali kelas'] || r['no wa wali kelas'] || r['wa wali kelas'] || '',
        linkGrupWa:
          r['link grup kelas'] || r['link grup wa'] || r['link grup'] || '',
      };
    })
    .filter((x) => x.noAkun);
}

export function mapRowsToLinieritasPlotting(parsedRows, staffList = [], pesertaList = []) {
  const nameByAkun = new Map();
  (pesertaList || []).forEach((p) => {
    const ak = String(p.noAkun || '').trim();
    if (ak) nameByAkun.set(ak, p.nama || '');
  });
  return parsedRows
    .map((r) => {
      const noAkun = cleanAkunImport(r['nomor akun'] || r['no akun'] || r['no_akun'] || '');
      const rawVerif = String(
        r['hasil verifikasi'] ??
          r['status verifikasi'] ??
          r['verifikasi linieritas'] ??
          r['hasil'] ??
          ''
      ).trim();
      let hasilVerifikasi = '';
      if (/^(tidak sesuai|tidak linier|ditolak|non-?aktif)$/i.test(rawVerif)) {
        hasilVerifikasi = 'Tidak Sesuai';
      } else if (/^(sesuai|linier|acc|disetujui|valid)$/i.test(rawVerif)) {
        hasilVerifikasi = 'Sesuai';
      }
      return {
        __links: extractRowLinks(r),
        noAkun,
        nama: r['nama lengkap'] || r['nama'] || nameByAkun.get(noAkun) || '',
        hasilVerifikasi,
        alasan: String(r['alasan ketidaksesuaian'] ?? r['alasan'] ?? r['catatan'] ?? '').trim(),
        verifikatorLinieritas: resolveStaffId(
          r['verifikator linieritas (id/username/nama)'] ?? r['verifikator linieritas'] ?? r['verifikator_linieritas'],
          staffList
        ),
      };
    })
    .filter((x) => x.noAkun && (x.hasilVerifikasi || x.verifikatorLinieritas));
}

export function mapRowsToRplImport(parsedRows, staffList = [], pesertaList = []) {
  const mapByAkun = new Map();
  (pesertaList || []).forEach((p) => {
    const ak = String(p.noAkun || '').trim();
    if (ak) mapByAkun.set(ak, p);
  });
  return parsedRows
    .map((r) => {
      const noAkun = cleanAkunImport(r['nomor akun'] || r['no akun'] || r['no_akun'] || '');
      const matched = mapByAkun.get(noAkun);
      return {
        __links: extractRowLinks(r),
        noAkun,
        nama: r['nama lengkap'] || r['nama'] || matched?.nama || '',
        pedagogik: r['link pedagogik'] || r['pedagogik'] || '',
        perangkat: r['link perangkat'] || r['perangkat'] || '',
        profesional: r['link profesional'] || r['profesional'] || '',
        administrasi: r['link administrasi'] || r['administrasi'] || '',
        inovasi: r['link inovasi'] || r['inovasi'] || '',
      };
    })
    .filter((x) => x.noAkun);
}

export function mapRowsToRplPenilaiImport(parsedRows, staffList = [], pesertaList = []) {
  const mapByAkun = new Map();
  (pesertaList || []).forEach((p) => {
    const ak = String(p.noAkun || '').trim();
    if (ak) mapByAkun.set(ak, p);
  });
  const staffById = new Map();
  const staffByLookup = new Map();
  (staffList || []).forEach((s) => {
    if (s.staffId) {
      staffById.set(String(s.staffId).trim().toLowerCase(), s);
      staffByLookup.set(String(s.staffId).trim().toLowerCase(), s);
    }
    if (s.username) staffByLookup.set(String(s.username).trim().toLowerCase(), s);
    if (s.nama) staffByLookup.set(String(s.nama).trim().toLowerCase().replace(/\s+/g, ' '), s);
  });

  return parsedRows
    .map((r) => {
      const noAkun = cleanAkunImport(
        r['no. akun'] || r['no akun'] || r['nomor akun'] || r['no_akun'] || ''
      );
      const staffIdRaw = String(
        r['id penilai'] ??
          r['id_penilai'] ??
          r['kode user penilai'] ??
          r['kode penilai'] ??
          r['staff_id'] ??
          r['staffid'] ??
          ''
      ).trim();
      const namaPenilaiRaw = String(
        r['nama penilai'] ??
          r['nama penilai rpl'] ??
          r['penilai rpl'] ??
          r['penilai'] ??
          r['penilai rpl (id/username/nama)'] ??
          ''
      )
        .trim()
        .replace(/\s+/g, ' ');
      const matchedPeserta = mapByAkun.get(noAkun);
      const matchedById = staffIdRaw ? staffById.get(staffIdRaw.toLowerCase()) : null;
      const matchedStaff = matchedById || (namaPenilaiRaw ? staffByLookup.get(namaPenilaiRaw.toLowerCase()) : null) || null;
      const cleanNama =
        namaPenilaiRaw && !/id tidak ditemukan/i.test(namaPenilaiRaw)
          ? namaPenilaiRaw
          : matchedStaff?.nama || '';
      return {
        __links: extractRowLinks(r),
        noAkun,
        nama: r['nama lengkap'] || matchedPeserta?.nama || '',
        staffId: matchedStaff?.staffId || staffIdRaw,
        namaPenilai: cleanNama,
        matchedStaffId: matchedStaff?.staffId || '',
        isNewStaff: Boolean(!matchedStaff && cleanNama),
      };
    })
    .filter((x) => x.noAkun && (x.staffId || x.namaPenilai));
}

export function mapRowsToPraUkinImport(parsedRows, staffList = []) {
  return parsedRows
    .map((r) => ({
      __links: extractRowLinks(r),
      noAkun: r['nomor akun'] || r['no akun'] || r['no_akun'] || '',
      nama: r['nama lengkap'] || r['nama'] || '',
      kelas: r['kelas'] || '',
      linkVideo: r['link video ukin'] || r['link video'] || r['video'] || '',
      linkPerangkat: r['link perangkat ukin'] || r['link perangkat'] || r['perangkat'] || '',
      verifVideo: r['hasil verifikasi link 1'] || r['verifikasi video'] || r['verif video'] || '',
      verifPerangkat: r['hasil verifikasi link 2'] || r['verifikasi perangkat'] || r['verif perangkat'] || '',
      verifikatorUkin: resolveStaffId(
        r['penilai pra ukin (id/username/nama)'] ?? r['penilai pra ukin'] ?? r['verifikator ukin'],
        staffList
      ),
    }))
    .filter((x) => x.noAkun);
}

function readLaporCell(r, preferredIdx, aliases) {
  const cells = Array.isArray(r.__cells) ? r.__cells : null;
  const headers = Array.isArray(r.__headers) ? r.__headers : null;
  if (cells && headers && preferredIdx >= 0 && preferredIdx < headers.length) {
    const h = String(headers[preferredIdx] || '').trim().toLowerCase();
    if (aliases.includes(h)) {
      return cells[preferredIdx] !== undefined ? cells[preferredIdx] : '';
    }
  }
  for (let i = 0; i < aliases.length; i++) {
    const val = r[aliases[i]];
    if (val !== undefined && val !== '') return val;
  }
  return '';
}

function parseLaporRevisiStatus(rawStatus) {
  const raw = String(rawStatus || '').trim();
  if (!raw) return 0;
  if (/^\d+$/.test(raw)) return Math.min(3, Math.max(0, Number(raw)));
  const m = raw.match(/revisi[^0-9]*([0-9])/i) || raw.match(/([0-9])\s*\/\s*3/);
  if (m) return Math.min(3, Math.max(0, Number(m[1])));
  return 0;
}

const KNOWN_NON_AKTIF_REASONS = [
  'Mengundurkan diri',
  'Meninggal',
  'Sakit Keras',
  'Sudah PPG',
  'Tidak Linier',
];

function parseStatusReasonAndDetail(rawCatatan) {
  const raw = String(rawCatatan || '').trim();
  if (!raw) return { alasan: '', keterangan: '' };
  const matched = KNOWN_NON_AKTIF_REASONS.find((r) => raw.toLowerCase().startsWith(r.toLowerCase()));
  if (!matched) return { alasan: '', keterangan: raw };
  const rest = raw.slice(matched.length).replace(/^\s*[—\-–:|]+\s*/, '').trim();
  return { alasan: matched, keterangan: rest };
}

export function mapRowsToStatusPesertaImport(parsedRows, pesertaList = []) {
  const nameByAkun = new Map();
  (pesertaList || []).forEach((p) => {
    const ak = String(p.noAkun || '').trim();
    if (ak) nameByAkun.set(ak, p.nama || '');
  });

  return parsedRows
    .map((r) => {
      const noAkun = String(r['nomor akun'] || r['no akun'] || r['no_akun'] || '').trim();
      if (!noAkun) return null;

      const rawStatus = String(
        r['ubah status (aktif / non-aktif)'] ??
          r['ubah status'] ??
          r['trigger ubah status'] ??
          r['status baru'] ??
          r['status keaktifan'] ??
          r['status'] ??
          ''
      ).trim();

      const alasanKategori = String(
        r['alasan non-aktif'] ??
          r['trigger alasan non-aktif'] ??
          r['alasan non-aktif (mengundurkan diri / meninggal / sakit keras / sudah ppg / tidak linier)'] ??
          r['alasan'] ??
          ''
      ).trim();

      const isNonAktif =
        /non[-\s]?aktif|tidak aktif|mengundurkan|meninggal|sakit|sudah ppg|tidak linier/i.test(rawStatus) ||
        (!rawStatus && /mengundurkan|meninggal|sakit|sudah ppg|tidak linier/i.test(alasanKategori));
      const statusAktif = isNonAktif ? 'Non-Aktif' : /^aktif$/i.test(rawStatus) ? 'Aktif' : '';
      if (!statusAktif) return null;

      const keterangan = String(
        r['keterangan / catatan tambahan'] ?? r['keterangan'] ?? r['catatan tambahan'] ?? r['catatan'] ?? ''
      ).trim();
      const linkBuktiStatus = String(
        r['link bukti (url drive / dokumen)'] ?? r['link bukti'] ?? r['url bukti'] ?? r['bukti'] ?? ''
      ).trim();

      const finalCatatan =
        statusAktif === 'Non-Aktif'
          ? alasanKategori && keterangan && !keterangan.toLowerCase().startsWith(alasanKategori.toLowerCase())
            ? `${alasanKategori} — ${keterangan}`
            : keterangan || alasanKategori
          : keterangan || alasanKategori;

      return {
        __links: extractRowLinks(r),
        noAkun,
        nama: r['nama lengkap'] || r['nama'] || nameByAkun.get(noAkun) || '',
        statusAktif,
        alasanKategori,
        keterangan,
        catatan: finalCatatan,
        linkBuktiStatus,
      };
    })
    .filter(Boolean);
}

export async function downloadStatusPesertaTemplateXlsx(pesertaList = [], modeType = 'template_sample') {
  const mode = typeof modeType === 'boolean' ? (modeType ? 'template_accounts' : 'template_sample') : modeType;
  let rows = [];
  let filename = 'Template_NonAktif_Peserta.xlsx';

  let exportHeaders = STATUS_PESERTA_COLUMNS;
  if (mode === 'export_non_aktif' || mode === 'export_all') {
    const source =
      mode === 'export_non_aktif'
        ? (pesertaList || []).filter((p) => p.statusAktif === 'Non-Aktif')
        : pesertaList || [];
    exportHeaders = [
      'No',
      'Nomor Akun',
      'NIM',
      'Nama Lengkap Sesuai Lapor Diri',
      'Status Keaktifan',
      'Alasan Non-Aktif',
      'Keterangan / Catatan Tambahan',
      'Link Bukti (URL Drive / Dokumen)',
    ];
    rows = source.map((p, idx) => {
      const { alasan, keterangan } = parseStatusReasonAndDetail(p.catatanStatus);
      return [
        String(idx + 1),
        p.noAkun || '',
        cleanNimExport(p.nim, p),
        getNamaLaporDiriExport(p, p),
        p.statusAktif || 'Aktif',
        alasan,
        keterangan,
        p.linkBuktiStatus || '',
      ];
    });
    filename = mode === 'export_non_aktif' ? 'Export_Peserta_NonAktif.xlsx' : 'Export_Status_Keaktifan_Peserta.xlsx';
  } else if (mode === 'template_accounts') {
    rows = (pesertaList || []).map((p) => {
      const isNonAktif = p.statusAktif === 'Non-Aktif';
      const { alasan, keterangan } = isNonAktif ? parseStatusReasonAndDetail(p.catatanStatus) : { alasan: '', keterangan: '' };
      return [
        p.noAkun || '',
        isNonAktif ? 'Non-Aktif' : '',
        alasan,
        keterangan,
        isNonAktif ? (p.linkBuktiStatus || '') : '',
      ];
    });
    filename = 'Template_Status_Daftar_Akun.xlsx';
  } else {
    rows = [
      [
        '317300000001',
        'Non-Aktif',
        'Mengundurkan diri',
        'Surat pengunduran diri No. 01/PPG/2026 (Link boleh kosong bila upload file di web)',
        'https://drive.google.com/file/d/CONTOH_FILE_ID/view',
      ],
    ];
    filename = 'Template_NonAktif_Peserta.xlsx';
  }

  await triggerXlsxDownload(
    filename,
    'Status_Peserta',
    exportHeaders,
    rows
  );
  return rows.length;
}

export function mapRowsToLaporDiriImport(parsedRows) {
  return parsedRows
    .map((r) => {
      const noAkun = readLaporCell(r, 1, ['nomor akun', 'no akun', 'no_akun', 'akun']);
      const s1Univ = readLaporCell(r, 47, ['pt s1', 'perguruan tinggi s1', 's1univ']);
      const s1Prodi = readLaporCell(r, 48, ['prodi s1', 'program studi s1', 's1prodi']);
      const statusRaw = readLaporCell(r, 65, ['status lapor diri', 'status_revisi', 'status revisi']);
      const statusKawinVal = readLaporCell(r, 12, ['status perkwainan', 'status perkawinan', 'status kawin', 'nikah']);
      const jenjangPendidikan = /\b(d4|d-iv|div)\b/i.test(`${s1Prodi} ${s1Univ}`) ? 'D4' : 'S1';
      const jenisPt = /\b(uin|iain|stain|ptki|ptkin|iai|stai|stais|institut agama|sekolah tinggi agama)\b/i.test(s1Univ)
        ? 'PTKI'
        : 'Umum';

      return {
        __links: extractRowLinks(r),
        timestamp: readLaporCell(r, 0, ['time stamp', 'timestamp', 'waktu']),
        noAkun,
        namaLengkap: readLaporCell(r, 2, ['nama lengkap', 'nama']),
        namaIjazahS1: readLaporCell(r, 3, ['nama sesuai ijazah', 'nama sesuai ijazah s1']),
        tempatlahir: readLaporCell(r, 4, ['tempat lahir']),
        tanggallahir: readLaporCell(r, 5, ['tanggal lahir']),
        npk: readLaporCell(r, 6, ['npk']),
        nuptk: readLaporCell(r, 7, ['nuptk']),
        nisn: readLaporCell(r, 8, ['nisn']),
        disabilitas: readLaporCell(r, 9, ['disabilitas']),
        statusGuru: readLaporCell(r, 10, ['status', 'status guru']),
        nip: readLaporCell(r, 11, ['nip']),
        statusKawin: statusKawinVal,
        nikah: statusKawinVal,
        emailPribadi: readLaporCell(r, 13, ['email pribadi', 'email']),
        namaAyah: readLaporCell(r, 14, ['nama ayah']),
        namaIbu: readLaporCell(r, 15, ['nama ibu']),
        whatsapp: readLaporCell(r, 16, ['nomor telepon', 'nomor pribadi (wa)', 'whatsapp']),
        kontakDarurat: readLaporCell(r, 17, ['nomor kontak darurat', 'nomor darurat']),
        hubDarurat: readLaporCell(r, 18, ['hubungan dengan kontak darurat', 'hubungan darurat']),
        dom_jalan: readLaporCell(r, 19, ['alamat rumah', 'alamat domisili']),
        dom_rt: readLaporCell(r, 20, ['rt rumah', 'rt domisili']),
        dom_rw: readLaporCell(r, 21, ['rw rumah', 'rw domisili']),
        dom_prov: readLaporCell(r, 22, ['id provinsi rumah']),
        dom_prov_nama: readLaporCell(r, 23, ['tx provinsi rumah', 'provinsi domisili']),
        dom_kab: readLaporCell(r, 24, ['id kabupaten/kota rumah']),
        dom_kab_nama: readLaporCell(r, 25, ['tx kabupaten/kota rumah', 'kabupaten/kota domisili']),
        dom_kec: readLaporCell(r, 26, ['id kecamatan rumah']),
        dom_kec_nama: readLaporCell(r, 27, ['tx kecamatan rumah', 'kecamatan domisili']),
        dom_kel: readLaporCell(r, 28, ['id kelurahan rumah']),
        dom_kel_nama: readLaporCell(r, 29, ['tx kelurahan rumah', 'kelurahan domisili']),
        dom_kodepos: readLaporCell(r, 30, ['kode pos rumah', 'kode pos domisili']),
        satker_nama: readLaporCell(r, 31, ['nama sekolah', 'nama sekolah/madrasah']),
        JenjangMengajar: readLaporCell(r, 32, ['jenjang sekolah', 'jenjang mengajar']),
        sat_jalan: readLaporCell(r, 33, ['alamat sekolah', 'alamat tempat tugas']),
        sat_rt: readLaporCell(r, 34, ['rt sekolah']),
        sat_rw: readLaporCell(r, 35, ['rw sekolah']),
        sat_prov: readLaporCell(r, 36, ['id provinsi sekolah']),
        sat_prov_nama: readLaporCell(r, 37, ['tx provinsi sekolah', 'provinsi tugas']),
        sat_kab: readLaporCell(r, 38, ['id kabupaten/kota sekolah']),
        sat_kab_nama: readLaporCell(r, 39, ['tx kabupaten/kota sekolah', 'kabupaten/kota tugas']),
        sat_kec: readLaporCell(r, 40, ['id kecamatan sekolah']),
        sat_kec_nama: readLaporCell(r, 41, ['tx kecamatan sekolah', 'kecamatan tugas']),
        sat_kel: readLaporCell(r, 42, ['id kelurahan sekolah']),
        sat_kel_nama: readLaporCell(r, 43, ['tx kelurahan sekolah', 'kelurahan tugas']),
        sat_kodepos: readLaporCell(r, 44, ['kode pos sekolah', 'kode pos tugas']),
        tmtMengajar: readLaporCell(r, 45, ['tmt mengajar']),
        honor: readLaporCell(r, 46, ['honor/gaji', 'honor']),
        jenjangPendidikan,
        jenisPt,
        s1Univ,
        s1Prodi,
        s1Lulus: readLaporCell(r, 49, ['tahun lulus s1']),
        s1NoIjazah: readLaporCell(r, 50, ['nomor ijazah s1', 'no ijazah s1']),
        riwayatS1File: readLaporCell(r, 51, ['file ijazah s1', 'link riwayat s1']),
        s2Univ: readLaporCell(r, 52, ['pt s2', 'perguruan tinggi s2']),
        s2Prodi: readLaporCell(r, 53, ['prodi s2', 'program studi s2']),
        s2Lulus: readLaporCell(r, 54, ['tahun lulus s2']),
        s2NoIjazah: readLaporCell(r, 55, ['nomor ijazah s2', 'no ijazah s2']),
        riwayatS2File: readLaporCell(r, 56, ['file ijazah s2', 'link riwayat s2']),
        ijazahS1: readLaporCell(r, 57, ['file ijazah s1', 'link ijazah s1']),
        transkripS1: readLaporCell(r, 58, ['transkrip s1', 'link transkrip s1']),
        izinSekolah: readLaporCell(r, 59, ['surat izin', 'link izin sekolah']),
        skGuru: readLaporCell(r, 60, ['sk pengangkatan', 'link sk pertama']),
        paktaIntegritas: readLaporCell(r, 61, ['pakta integritas', 'link pakta integritas']),
        pasFoto: readLaporCell(r, 62, ['pas foto 4x6', 'link pas foto']),
        ktp: readLaporCell(r, 63, ['ktp', 'link ktp']),
        ketSehat: readLaporCell(r, 64, ['surat keterangan sehat', 'link ket sehat']),
        statusLaporDiri: statusRaw,
        revisiStatus: parseLaporRevisiStatus(statusRaw),
      };
    })
    .filter((x) => x.noAkun);
}

// ==================== HELPER AMAN BACA KOLOM TEMPLATE BARU ====================
function pickFirstCell(r, aliases = []) {
  for (let i = 0; i < aliases.length; i++) {
    const val = r[aliases[i]];
    if (val !== undefined && val !== '') return String(val).trim();
  }
  return '';
}

function cleanAkunImport(raw) {
  return String(raw || '').trim().replace(/^'/, '');
}

// ==================== KELAS INDUKSI TEMPLATE & EKSPOR (.XLSX) ====================
export const INDUKSI_HEADERS = [
  'No',
  'Nomor Akun',
  'Nama Lengkap',
  'Bidang Studi PPG',
  'Kelas Reguler',
  'Kelas Induksi',
  'Dosen / Pengampu Induksi',
  'WA Dosen Induksi',
  'Link Grup Kelas Induksi',
  'Status Grup Induksi',
];

export async function downloadInduksiTemplateXlsx(rowsData = [], templateOnly = true, pesertaList = []) {
  if (templateOnly) {
    const sampleRows = [
      [
        '1',
        '91000090199001',
        'CONTOH PESERTA, S.Pd.I',
        'Pendidikan Agama Islam',
        'PAI-A',
        'INDUKSI-A',
        'Dr. H. Ahmad Fauzi, M.Ag.',
        '081311223344',
        'https://chat.whatsapp.com/contoh-induksi',
        'BELUM MASUK GRUP',
      ],
    ];
    await triggerXlsxDownload(
      'Template_Import_Kelas_Induksi.xlsx',
      'Plotting_Kelas_Induksi',
      INDUKSI_HEADERS,
      sampleRows
    );
    return sampleRows.length;
  }
  const pMap = buildPesertaLookupMap(pesertaList);
  const exportHeaders = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Bidang Studi PPG',
    'Kelas Reguler',
    'Kelas Induksi',
    'Dosen / Pengampu Induksi',
    'WA Dosen Induksi',
    'Link Grup Kelas Induksi',
    'Status Grup Induksi',
  ];
  const active = (rowsData || []).filter((p) => p.statusAktif !== 'Non-Aktif');
  const dataRows = active.map((p, idx) => {
    const pObj = pMap.get(String(p.noAkun || '').trim());
    return [
      String(idx + 1),
      p.noAkun || '',
      cleanNimExport(p.nim, pObj),
      getNamaLaporDiriExport(p, pObj),
      p.mapel || pObj?.mapel || '',
      p.kelasReguler || p.kelas || pObj?.kelas || '',
      p.kelasInduksi && p.kelasInduksi !== 'BELUM DIPLOT' ? p.kelasInduksi : 'INDUKSI-A',
      p.dosenInduksi && p.dosenInduksi !== 'Belum Diplot' ? p.dosenInduksi : '',
      p.waDosen || '',
      p.linkGrup || '',
      p.statusGrup || 'BELUM MASUK GRUP',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Plotting_Kelas_Induksi_${stamp}.xlsx`,
    'Plotting_Kelas_Induksi',
    exportHeaders,
    dataRows
  );
  return dataRows.length;
}

export async function downloadInduksiExportXlsx(rowsData = [], pesertaList = []) {
  return downloadInduksiTemplateXlsx(rowsData, false, pesertaList);
}

export function mapRowsToInduksiImport(rows) {
  return rows
    .map((r) => ({
      __links: extractRowLinks(r),
      noAkun: cleanAkunImport(pickFirstCell(r, ['nomor akun', 'no akun', 'no_akun'])),
      nama: pickFirstCell(r, ['nama lengkap', 'nama']),
      kelasInduksi: pickFirstCell(r, ['kelas induksi', 'kelas']),
      dosenInduksi: pickFirstCell(r, ['dosen / pengampu induksi', 'dosen induksi', 'wali kelas']),
      waDosen: cleanAkunImport(pickFirstCell(r, ['wa dosen induksi', 'wa dosen', 'nomor wali kelas'])),
      linkGrup: pickFirstCell(r, ['link grup kelas induksi', 'link grup kelas', 'link grup']),
      statusGrup: pickFirstCell(r, ['status grup induksi', 'status grup']),
    }))
    .filter((x) => x.noAkun);
}

// ==================== SERTIFIKAT PENDIDIK TEMPLATE & EKSPOR (.XLSX) ====================
export const SERDIK_HEADERS = [
  'Nomor Akun',
  'NIM',
  'Link Sertifikat',
];

export const SERDIK_EXPORT_HEADERS = [
  'No',
  'Nomor Akun',
  'NIM',
  'Nama Lengkap Sesuai Lapor Diri',
  'Bidang Studi',
  'Kelas',
  'Link Sertifikat',
];

export async function downloadSerdikTemplateXlsx() {
  const sampleRows = [
    ['91000090199001', '2126010001', 'https://drive.google.com/file/d/contoh/view'],
  ];
  await triggerXlsxDownload(
    'Template_Import_Sertifikat_Pendidik.xlsx',
    'Sertifikat_Pendidik',
    SERDIK_HEADERS,
    sampleRows
  );
  return sampleRows.length;
}

export async function downloadSerdikExportXlsx(serdikRows = [], pesertaList = []) {
  const pMap = buildPesertaLookupMap(pesertaList);
  const activeOnly = (serdikRows || []).filter((r) => r.statusAktif !== 'Non-Aktif');
  const dataRows = activeOnly.map((r, idx) => {
    const pObj = pMap.get(String(r.noAkun || '').trim());
    return [
      String(idx + 1),
      r.noAkun || '',
      cleanNimExport(r.nim, pObj),
      getNamaLaporDiriExport(r, pObj),
      r.bidang || r.mapel || pObj?.mapel || '',
      r.kelas || pObj?.kelas || '',
      r.linkSertifikat || '',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Sertifikat_Pendidik_${stamp}.xlsx`,
    'Sertifikat_Pendidik',
    SERDIK_EXPORT_HEADERS,
    dataRows
  );
  return dataRows.length;
}

export function mapRowsToSerdikImport(rows) {
  return rows
    .map((r) => ({
      __links: extractRowLinks(r),
      noAkun: cleanAkunImport(pickFirstCell(r, ['nomor akun', 'no akun', 'no_akun'])),
      nim: cleanAkunImport(pickFirstCell(r, ['nim'])),
      linkSertifikat: pickFirstCell(r, ['link sertifikat', 'link serdik', 'url sertifikat']),
    }))
    .filter((x) => x.noAkun);
}

// ==================== DISTRIBUSI SERDIK TEMPLATE & EKSPOR (.XLSX) ====================
export const DISTRIBUSI_HEADERS = [
  'Nomor Akun',
  'NIM',
  'Nama Lengkap',
  'Bidang Studi',
  'Metode (DIAMBIL/DIKIRIM)',
  'Jadwal / Alamat',
  'Nomor Telepon',
  'Tanggal Distribusi',
  'Status Distribusi',
  'Nomor Resi (Pos)',
  'Konfirmasi Penerimaan',
  'Jenis Kendala',
];

export async function downloadDistribusiTemplateXlsx(distRows = [], templateOnly = true, pesertaList = []) {
  if (templateOnly) {
    const sampleRows = [
      [
        '91000090199001',
        '2126010001',
        'CONTOH PESERTA, S.Pd.I',
        'Pendidikan Agama Islam',
        'DIKIRIM',
        'Jl. Ir. H. Juanda No. 95',
        '081234567890',
        'Senin, 10 Agustus 2026',
        'Dikirim dengan nomor resi P260810001',
        'P260810001',
        '',
        '',
      ],
    ];
    await triggerXlsxDownload(
      'Template_Import_Status_Distribusi_Serdik.xlsx',
      'Status_Distribusi_Serdik',
      DISTRIBUSI_HEADERS,
      sampleRows
    );
    return sampleRows.length;
  }
  const pMap = buildPesertaLookupMap(pesertaList);
  const exportHeaders = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Bidang Studi',
    'Metode (DIAMBIL/DIKIRIM)',
    'Jadwal / Alamat',
    'Nomor Telepon',
    'Tanggal Distribusi',
    'Status Distribusi',
    'Nomor Resi (Pos)',
    'Konfirmasi Penerimaan',
    'Jenis Kendala',
  ];
  const activeOnly = (distRows || []).filter((r) => r.statusAktif !== 'Non-Aktif');
  const dataRows = activeOnly.map((r, idx) => {
    const pObj = pMap.get(String(r.noAkun || '').trim());
    return [
      String(idx + 1),
      r.noAkun || '',
      cleanNimExport(r.nim, pObj),
      getNamaLaporDiriExport(r, pObj),
      r.bidangStudi || r.mapel || pObj?.mapel || '',
      r.metode || '',
      r.metode === 'DIKIRIM' ? (r.addressText || '') : (r.jadwalAmbil || ''),
      r.phoneNumber || '',
      r.tanggalDistribusi || '',
      r.statusDistribusi || '',
      r.nomorResi || '',
      r.konfirmasiStatus || '',
      r.konfirmasiKendala || '',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Status_Distribusi_Serdik_${stamp}.xlsx`,
    'Status_Distribusi_Serdik',
    exportHeaders,
    dataRows
  );
  return dataRows.length;
}

export async function downloadDistribusiExportXlsx(distRows = [], pesertaList = []) {
  return downloadDistribusiTemplateXlsx(distRows, false, pesertaList);
}

export function mapRowsToDistribusiImport(rows) {
  return rows
    .map((r) => ({
      __links: extractRowLinks(r),
      noAkun: cleanAkunImport(pickFirstCell(r, ['nomor akun', 'no akun', 'no_akun'])),
      nama: pickFirstCell(r, ['nama lengkap', 'nama']),
      metode: pickFirstCell(r, ['metode (diambil/dikirim)', 'metode']),
      tanggalDistribusi: pickFirstCell(r, ['tanggal distribusi', 'hari/tanggal distribusi']),
      statusDistribusi: pickFirstCell(r, ['status distribusi']),
      nomorResi: cleanAkunImport(pickFirstCell(r, ['nomor resi (pos)', 'nomor resi', 'resi'])),
    }))
    .filter((x) => x.noAkun);
}

// ==================== TEMPLATE & UPLOAD NIM PESERTA (.XLSX) ====================
export const NIM_HEADERS = ['Nomor Akun', 'NIM'];
export const NIM_EXPORT_HEADERS = ['No', 'Nomor Akun', 'NIM', 'Nama Lengkap Sesuai Lapor Diri', 'Bidang Studi'];

export async function downloadNimTemplateXlsx() {
  const sampleRows = [['91000090199001', '2126010001']];
  await triggerXlsxDownload(
    'Template_Upload_NIM_Peserta.xlsx',
    'Upload_NIM',
    NIM_HEADERS,
    sampleRows
  );
  return sampleRows.length;
}

export async function downloadNimExportXlsx(pesertaList = []) {
  const dataRows = (pesertaList || []).map((p, idx) => [
    String(idx + 1),
    p.noAkun || '',
    cleanNimExport(p.nim, p),
    getNamaLaporDiriExport(p, p),
    p.mapel || '',
  ]);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_NIM_Peserta_${stamp}.xlsx`,
    'Data_NIM_Peserta',
    NIM_EXPORT_HEADERS,
    dataRows
  );
  return dataRows.length;
}

// ==================== EKSPOR SEMUA PROSES, PROGRES LAPOR DIRI & PERWALIAN ====================
export async function downloadOverviewExportXlsx(pesertaList = []) {
  const headers = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Bidang Studi',
    'Kelas',
    'Status Keaktifan',
    'Alasan / Catatan Status',
    'Status Lapor Diri',
    'Status RPL',
    'Verif Video UKIN',
    'Verif Perangkat UKIN',
  ];
  const dataRows = (pesertaList || []).map((p, idx) => [
    String(idx + 1),
    p.noAkun || '',
    cleanNimExport(p.nim, p),
    getNamaLaporDiriExport(p, p),
    p.mapel || '',
    p.kelas || '',
    p.statusAktif || 'Aktif',
    p.catatanStatus || '',
    p.laporDiri?.filled ? `Sudah (${p.laporDiri.revisiStatus || 0}/3)` : 'Belum',
    p.rpl?.filled ? (p.rpl.verifStatus || 'Sudah Isi') : 'Belum',
    p.praUkin?.verifVideo || 'Belum Dinilai',
    p.praUkin?.verifPerangkat || 'Belum Dinilai',
  ]);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Semua_Proses_PPG_${stamp}.xlsx`,
    'Monitoring_Proses',
    headers,
    dataRows
  );
  return dataRows.length;
}

export async function downloadProgresLaporDiriExportXlsx(rows = [], pesertaList = []) {
  const pMap = buildPesertaLookupMap(pesertaList);
  const headers = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Bidang Studi',
    'Tempat Tugas',
    'Provinsi Tugas',
    'Kabupaten/Kota Tugas',
    'Nomor Telepon',
    'Status Keaktifan',
    'Status Lapor Diri',
    'Time Stamp Lapor Diri',
  ];
  const dataRows = (rows || []).map((r, idx) => {
    const pObj = pMap.get(String(r.account || r.noAkun || '').trim());
    return [
      String(idx + 1),
      r.account || r.noAkun || '',
      cleanNimExport(pObj?.nim, pObj),
      getNamaLaporDiriExport(pObj, pObj) || r.name || '',
      r.subject || pObj?.mapel || '',
      r.workplace || '',
      r.province || '',
      r.district || '',
      r.phone || '',
      r.statusAktif || 'Aktif',
      r.done ? 'SUDAH LAPOR DIRI' : 'BELUM LAPOR DIRI',
      r.timestamp || '',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Progres_Lapor_Diri_${stamp}.xlsx`,
    'Progres_Lapor_Diri',
    headers,
    dataRows
  );
  return dataRows.length;
}

export async function downloadDosenKelasExportXlsx(students = [], pesertaList = []) {
  const pMap = buildPesertaLookupMap(pesertaList);
  const headers = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap Sesuai Lapor Diri',
    'Bidang Studi',
    'Kelas',
    'Wali Kelas',
    'Provinsi Domisili',
    'Kabupaten/Kota Domisili',
    'WA Pribadi',
    'Kontak Darurat',
    'Status Grup WA',
  ];
  const dataRows = (students || []).map((s, idx) => {
    const pObj = pMap.get(String(s.noAkun || '').trim());
    return [
      String(idx + 1),
      s.noAkun || '',
      cleanNimExport(s.nim, pObj),
      getNamaLaporDiriExport(pObj, pObj) || s.nama || '',
      s.bidang || pObj?.mapel || '',
      s.kelas || '',
      s.dosen || '',
      s.provinsi || '',
      s.kota || '',
      s.waPribadi || '',
      s.darurat || '',
      s.statusGrup || '',
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Perwalian_Grup_Kelas_${stamp}.xlsx`,
    'Perwalian_Kelas',
    headers,
    dataRows
  );
  return dataRows.length;
}

export function mapRowsToNimImport(rows, pesertaList = []) {
  const mapByAkun = new Map();
  (pesertaList || []).forEach((p) => {
    const ak = String(p.noAkun || '').trim();
    if (ak) mapByAkun.set(ak, p);
  });
  return rows
    .map((r) => {
      const noAkun = cleanAkunImport(pickFirstCell(r, ['nomor akun', 'no akun', 'no_akun']));
      const matched = mapByAkun.get(noAkun);
      return {
        __links: extractRowLinks(r),
        noAkun,
        nim: cleanAkunImport(pickFirstCell(r, ['nim'])),
        nama: pickFirstCell(r, ['nama lengkap', 'nama']) || matched?.nama || '',
        mapel: matched?.mapel || '',
      };
    })
    .filter((x) => x.noAkun && x.nim);
}

export async function downloadVerifikasiIdentitasExportXlsx(rows = []) {
  const headers = [
    'No',
    'Nomor Akun',
    'NIM',
    'Bidang Studi',
    'Kelas',
    'Status Verifikasi',
    'Ada Perbaikan',
    'Rangkuman Validasi',
    'NIK Awal',
    'Status NIK',
    'NIK Perbaikan',
    'NIK Final',
    'Nama Awal',
    'Status Nama',
    'Nama Perbaikan',
    'Nama Final',
    'Tempat Lahir Awal',
    'Status Tempat Lahir',
    'Tempat Lahir Perbaikan',
    'Tempat Lahir Final',
    'Tanggal Lahir Awal',
    'Status Tanggal Lahir',
    'Tanggal Lahir Perbaikan',
    'Tanggal Lahir Final',
    'Provinsi Domisili',
    'Kabupaten/Kota Domisili',
    'Kecamatan Domisili',
    'Kelurahan/Desa Domisili',
    'Link Scan Ijazah Perbaikan',
    'Waktu Verifikasi',
  ];
  const dataRows = (rows || []).map((r, idx) => [
    String(idx + 1),
    r.noAkun || '',
    r.nim || '',
    r.bidangStudi || '',
    r.kelas || '',
    r.sudahVerifikasi ? 'Sudah Verifikasi' : 'Belum Verifikasi',
    r.adaPerbaikan ? 'Ya' : 'Tidak',
    r.sudahVerifikasi ? (r.rangkumanValidasi || (r.adaPerbaikan ? 'Tidak Sesuai' : 'Sesuai')) : '',
    r.nikAwal || '',
    r.nikStatus || '',
    r.nikPerbaikan || '',
    r.nikFinal || '',
    r.namaAwal || '',
    r.namaStatus || '',
    r.namaPerbaikan || '',
    r.namaFinal || '',
    r.tempatLahirAwal || '',
    r.tempatLahirStatus || '',
    r.tempatLahirPerbaikan || '',
    r.tempatLahirFinal || '',
    r.tanggalLahirAwal || '',
    r.tanggalLahirStatus || '',
    r.tanggalLahirPerbaikan || '',
    r.tanggalLahirFinal || '',
    r.provinsi || '',
    r.kabupaten || '',
    r.kecamatan || '',
    r.kelurahan || '',
    r.linkIjazahPerbaikan || '',
    r.verifiedAt || '',
  ]);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Verifikasi_Identitas_Serdik_${stamp}.xlsx`,
    'Verifikasi_Identitas',
    headers,
    dataRows
  );
  return dataRows.length;
}

export async function downloadSklMonitoringExportXlsx(rows = []) {
  const headers = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Final (Tarik Otomatis)',
    'NIK Final',
    'TTL Final',
    'Bidang Studi',
    'Kelas',
    'PISN',
    'Nomor Register',
    'Nomor Seri',
    'Jenis PPG',
    'Status Generate',
    'Status Unduh',
    'Jumlah Unduh',
    'Sumber Data',
    'Kode Validasi',
    'Folder Drive',
    'Link PDF SKL',
    'Link Word SKL',
    'Waktu Generate',
    'Terakhir Diunduh',
  ];
  const dataRows = (rows || []).map((r, idx) => [
    String(idx + 1),
    r.noAkun || '',
    r.nim || '',
    r.nama || '',
    r.nikFinal || '',
    `${r.tempatLahirFinal || ''}${r.tempatLahirFinal && r.tanggalLahirFinal ? ', ' : ''}${r.tanggalLahirFinal || ''}`,
    r.bidangStudi || '',
    r.kelas || '',
    r.pisn || '',
    r.noRegister || '',
    r.noSeri || '',
    r.jenisPpg || 'Dalam Jabatan',
    r.sudahGenerate ? 'Sudah Generate' : 'Belum',
    r.sudahDownload ? 'Sudah Unduh' : 'Belum Unduh',
    String(r.downloadCount || 0),
    r.sumberData || '',
    r.kodeValidasi || '',
    r.folderPath || '',
    r.linkPdf || '',
    r.linkWord || '',
    r.generatedAt || '',
    r.lastDownloadedAt || '',
  ]);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Monitoring_SKL_${stamp}.xlsx`,
    'Monitoring_SKL',
    headers,
    dataRows
  );
  return dataRows.length;
}

export async function downloadSklMetaTemplateXlsx(rows = []) {
  const headers = [
    'Nomor Akun',
    'NIM',
    'PISN',
    'NO. REGISTER (Opsional)',
    'Nomor Seri (Opsional)',
    'JENIS PPG (Opsional)',
  ];
  const dataRows = (rows || []).map((r) => [
    r.noAkun || '',
    r.nim || '',
    r.pisn || '',
    r.noRegister || '',
    r.noSeri || '',
    r.jenisPpg || 'Dalam Jabatan',
  ]);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Template_SKL_Akun_NIM_PISN_${stamp}.xlsx`,
    'Template_SKL',
    headers,
    dataRows.length ? dataRows : [['20618103186001', '4250017723', '201001869022026200327', '', '', 'Dalam Jabatan']]
  );
  return dataRows.length;
}

export async function parseSklMetaImportFile(file) {
  const XLSX = await loadXlsx();
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames.includes('GABUNGAN') ? 'GABUNGAN' : wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  if (!matrix.length) return [];

  // Deteksi baris header otomatis (kompatibel baik row 1 maupun row 3 seperti Excel GABUNGAN lama)
  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(matrix.length, 6); i++) {
    const joined = (matrix[i] || []).map((c) => String(c || '').toLowerCase()).join(' ');
    if (joined.includes('nomor peserta') || joined.includes('nomor akun') || joined.includes('no akun') || joined.includes('no_akun')) {
      headerRowIdx = i;
      break;
    }
  }
  const headers = (matrix[headerRowIdx] || []).map((h) =>
    String(h || '').trim().toLowerCase().replace(/\s+/g, ' ')
  );
  const colIdx = (aliases) => {
    for (const a of aliases) {
      const idx = headers.findIndex((h) => h === a || h.includes(a));
      if (idx !== -1) return idx;
    }
    return -1;
  };
  const iAkun = colIdx(['nomor peserta', 'nomor akun', 'no akun', 'no_akun', 'no peserta']);
  const iNim = colIdx(['nim']);
  const iNama = colIdx(['nama final', 'nama lengkap', 'nama']);
  const iPisn = colIdx(['pisn']);
  const iReg = colIdx(['no. register', 'no register', 'nomor register', 'no_register']);
  const iSeri = colIdx(['nomor seri', 'no seri', 'no_seri']);
  const iJenis = colIdx(['jenis ppg', 'jenis_ppg']);

  if (iAkun === -1) {
    throw new Error('Kolom "Nomor Peserta" / "Nomor Akun" tidak ditemukan pada file Excel.');
  }

  const out = [];
  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const row = matrix[r] || [];
    const noAkun = cleanAkunImport(row[iAkun]);
    if (!noAkun) continue;
    out.push({
      noAkun,
      nim: iNim !== -1 ? cleanAkunImport(row[iNim]) : '',
      nama: iNama !== -1 ? String(row[iNama] || '').trim() : '',
      pisn: iPisn !== -1 ? String(row[iPisn] || '').trim() : '',
      noRegister: iReg !== -1 ? String(row[iReg] || '').trim() : '',
      noSeri: iSeri !== -1 ? String(row[iSeri] || '').trim() : '',
      jenisPpg: iJenis !== -1 ? String(row[iJenis] || '').trim() : '',
    });
  }
  return out;
}

export async function downloadKonfirmasiWalasTemplateXlsx(students = []) {
  const ExcelJS = await loadExcelJs();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Konfirmasi_Walas');

  ws.columns = [
    { header: 'Nomor Akun', key: 'noAkun', width: 22 },
    { header: 'Keterangan', key: 'keterangan', width: 36 },
  ];

  // Gaya header
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E3A8A' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
  headerRow.height = 24;

  const list = Array.isArray(students) && students.length > 0
    ? students
    : [{ noAkun: '20618103186001', statusGrup: 'Sudah Masuk Grup' }];

  list.forEach((s) => {
    const row = ws.addRow({
      noAkun: String(s.noAkun || '').trim(),
      keterangan: String(s.statusGrup || '').trim(),
    });
    row.getCell(1).numFmt = '@';
    row.getCell(2).numFmt = '@';
  });

  // Tanamkan Data Validation Dropdown Excel pada kolom Keterangan (B2..B{maxRow})
  const maxRow = Math.max(list.length + 50, 200);
  for (let r = 2; r <= maxRow; r++) {
    ws.getCell(r, 2).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"Sudah Masuk Grup,Belum Masuk Grup"'],
      showErrorMessage: false,
      promptTitle: 'Pilihan Keterangan',
      prompt: 'Pilih "Sudah Masuk Grup", "Belum Masuk Grup", atau ketik alasan (mis: Belum masuk grup, nomor tidak aktif).',
    };
  }

  ws.views = [{ state: 'frozen', ySplit: 1 }];

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  a.href = url;
  a.download = `Template_Import_Konfirmasi_Walas_${stamp}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return list.length;
}

export async function parseKonfirmasiWalasImportFile(file) {
  const XLSX = await loadXlsx();
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  if (!matrix.length) return [];

  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(matrix.length, 5); i++) {
    const joined = (matrix[i] || []).map((c) => String(c || '').toLowerCase()).join(' ');
    if (joined.includes('nomor akun') || joined.includes('no akun') || joined.includes('no_akun') || joined.includes('nomor peserta')) {
      headerRowIdx = i;
      break;
    }
  }
  const headers = (matrix[headerRowIdx] || []).map((h) => String(h || '').trim().toLowerCase());
  const iAkun = headers.findIndex((h) => h.includes('nomor akun') || h.includes('no akun') || h.includes('no_akun') || h.includes('nomor peserta'));
  const iKet = headers.findIndex((h) => h.includes('keterangan') || h.includes('status'));
  if (iAkun === -1) {
    throw new Error('Kolom "Nomor Akun" tidak ditemukan pada file Excel.');
  }
  if (iKet === -1) {
    throw new Error('Kolom "Keterangan" tidak ditemukan pada file Excel.');
  }

  const out = [];
  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const row = matrix[r] || [];
    const noAkun = cleanAkunImport(row[iAkun]);
    if (!noAkun) continue;
    out.push({
      noAkun,
      keterangan: String(row[iKet] || '').trim(),
    });
  }
  return out;
}

export async function downloadKonfirmasiWalasExportXlsx(students = []) {
  const headers = [
    'No',
    'Nomor Akun',
    'Nama Lengkap',
    'Bidang Studi',
    'Kelas',
    'Nama Wali Kelas',
    'Status',
    'Keterangan',
  ];
  const dataRows = (students || []).map((s, idx) => {
    const raw = String(s.statusGrup || '').trim();
    const low = raw.toLowerCase();
    let status = 'Belum Diisi';
    let ket = '-';
    if (low.includes('sudah masuk grup')) {
      status = 'Sudah Masuk Grup';
      ket = raw;
    } else if (low.includes('belum masuk grup')) {
      status = 'Belum Masuk Grup';
      const parts = raw.split(',');
      ket = parts.length > 1 ? parts.slice(1).join(',').trim() : raw;
    } else if (raw) {
      status = raw;
      ket = raw;
    }
    return [
      String(idx + 1),
      s.noAkun || '',
      s.nama || '',
      s.bidang || '',
      s.kelas || '',
      s.dosen || '',
      status,
      ket,
    ];
  });
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  await triggerXlsxDownload(
    `Export_Data_Konfirmasi_Walas_${stamp}.xlsx`,
    'Data_Konfirmasi_Walas',
    headers,
    dataRows
  );
  return dataRows.length;
}

export async function downloadStaffPesertaDataExportXlsx({
  rows = [],
  distMap = {},
  mode = 'kelas',
  kelasLabel = 'Semua_Kelas',
  permissions = {},
} = {}) {
  const {
    canViewLapor = false,
    canViewRpl = false,
    canViewUkin = false,
    canViewDist = false,
  } = permissions;

  const headers = [
    'No',
    'Nomor Akun',
    'NIM',
    'Nama Lengkap',
    'Bidang Studi',
    'Kelas',
    'Wali Kelas',
    'Lapor Diri',
    ...(canViewLapor ? ['Revisi Lapor Diri'] : []),
    'RPL',
    ...(canViewRpl ? ['Revisi RPL', 'Link Pedagogik', 'Link Perangkat', 'Link Profesional', 'Link Administrasi', 'Link Inovasi'] : []),
    'Pra UKIN (Video)',
    'Pra UKIN (Perangkat)',
    ...(canViewUkin ? ['Verifikasi Video', 'Verifikasi Perangkat', 'Link Video UKIN', 'Link Perangkat UKIN'] : []),
    'Konfirmasi Distribusi Serdik',
    ...(canViewDist ? ['Metode Distribusi', 'Status Distribusi', 'Status Penerimaan Paket'] : []),
  ];

  const dataRows = (rows || []).map((r, idx) => {
    const dist = distMap[r.noAkun];
    const laporFilled = Boolean(r.laporDiri?.filled);
    const rplFilled = Boolean(r.rpl?.filled);
    const hasVid = Boolean(r.praUkin?.linkVideo);
    const hasPer = Boolean(r.praUkin?.linkPerangkat);
    const distOk = Boolean(dist?.alreadySubmitted);

    return [
      String(idx + 1),
      String(r.noAkun || ''),
      String(r.nim || '-'),
      String(r.nama || ''),
      String(r.mapel || '-'),
      String(r.kelas || 'Belum Diplot'),
      String(r.waliKelas || '-'),
      laporFilled ? 'Sudah' : 'Belum',
      ...(canViewLapor ? [laporFilled ? `Rev ${r.laporDiri?.revisiStatus || 0}/3` : '-'] : []),
      rplFilled ? 'Sudah' : 'Belum',
      ...(canViewRpl
        ? [
            rplFilled ? `Rev ${r.rpl?.revisiStatus || 0}/3` : '-',
            r.rpl?.pedagogik || '',
            r.rpl?.perangkat || '',
            r.rpl?.profesional || '',
            r.rpl?.administrasi || '',
            r.rpl?.inovasi || '',
          ]
        : []),
      hasVid ? 'Sudah' : 'Belum',
      hasPer ? 'Sudah' : 'Belum',
      ...(canViewUkin
        ? [
            r.praUkin?.verifVideo || 'Belum Dinilai',
            r.praUkin?.verifPerangkat || 'Belum Dinilai',
            r.praUkin?.linkVideo || '',
            r.praUkin?.linkPerangkat || '',
          ]
        : []),
      distOk ? 'Sudah' : 'Belum',
      ...(canViewDist
        ? [
            dist?.metode || '-',
            dist?.statusDistribusi || '-',
            dist?.konfirmasiStatus || '-',
          ]
        : []),
    ];
  });

  const safeKelas = String(kelasLabel || 'Semua_Kelas')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 40);
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = mode === 'umum' ? 'Export_Data_Peserta_Umum' : 'Export_Data_Per_Kelas';
  await triggerXlsxDownload(
    `${prefix}_${safeKelas}_${stamp}.xlsx`,
    mode === 'umum' ? 'Data_Peserta_Umum' : 'Data_Per_Kelas',
    headers,
    dataRows
  );
  return dataRows.length;
}


// ==================== RUBRIK RPL PANITIA NASIONAL (PUSAT) EXCEL ====================
export async function downloadRplPusatMassScoreTemplateXlsx({
  pesertaList = [],
  staffList = [],
  rubrikPusat = null,
  scoresMap = {},
  mode = 'template',
} = {}) {
  const ExcelJS = await loadExcelJs();
  const wb = new ExcelJS.Workbook();
  const colsDef = Array.isArray(rubrikPusat?.columns) ? rubrikPusat.columns : [];
  const rowsDef = Array.isArray(rubrikPusat?.rows) ? rubrikPusat.rows : [];
  const activeAssessors = getActiveRplAssessors(staffList);
  const refList = activeAssessors.length > 0
    ? activeAssessors
    : (staffList || []).filter((s) => s && s.role !== 'admin' && Array.isArray(s.permissions) && s.permissions.includes('penilaian_rpl'));

  const validSkorCols = colsDef.filter((c) => String(c.skor ?? '').trim() !== '' && Number.isFinite(Number(c.skor)));

  // Sheet 1: Nilai RPL Pusat
  const ws = wb.addWorksheet('Nilai RPL Pusat');
  const headers = [
    'No. Akun',
    'ID Penilai',
    ...rowsDef.map((r) => {
      const k = String(r.kode || '').trim();
      const n = String(r.mataKuliah || r.key || '').trim();
      return k && n ? `${k} - ${n}` : (k || n);
    }),
    'Rata-Rata Skor',
    'Rata-Rata Bobot',
  ];
  ws.columns = headers.map((h, i) => ({ header: h, width: i === 0 ? 20 : i === 1 ? 15 : 22 }));
  const hdr = ws.getRow(1);
  hdr.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
  hdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B2F63' } };
  hdr.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  hdr.height = 34;

  // Sheet 2: Referensi_Skor (for VLOOKUP Bobot formula)
  const wsSkor = wb.addWorksheet('Referensi_Skor');
  wsSkor.columns = [
    { header: 'Skor', width: 12 },
    { header: 'Bobot', width: 12 },
    { header: 'Tahun Studi (TS)', width: 18 },
  ];
  const sHdr = wsSkor.getRow(1);
  sHdr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
  validSkorCols.forEach((c) => {
    const numB = Number(String(c.bobot || '').replace(',', '.'));
    wsSkor.addRow([
      Math.round(Number(c.skor)),
      Number.isFinite(numB) ? numB : '',
      String(c.ts || ''),
    ]);
  });
  const skorLastRow = Math.max(2, validSkorCols.length + 1);

  // Sheet 3: Rubrik_Pusat (display copy matching web table)
  const wsRub = wb.addWorksheet('Rubrik_Pusat');
  wsRub.mergeCells('A1:A3');
  wsRub.getCell('A1').value = 'Mata kuliah RPL';
  wsRub.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };
  wsRub.getCell('A1').font = { bold: true };
  wsRub.getCell('B1').value = 'Skor';
  wsRub.getCell('B2').value = 'Bobot';
  wsRub.getCell('B3').value = 'Tahun Studi (TS)';
  colsDef.forEach((c, idx) => {
    wsRub.getCell(1, 3 + idx).value = c.skor;
    wsRub.getCell(2, 3 + idx).value = c.bobot;
    wsRub.getCell(3, 3 + idx).value = c.ts;
    wsRub.getColumn(3 + idx).width = 28;
  });
  wsRub.getColumn(1).width = 26;
  wsRub.getColumn(2).width = 16;
  rowsDef.forEach((r, rIdx) => {
    const exR = 4 + rIdx;
    wsRub.getCell(exR, 1).value = [r.kode, r.mataKuliah, r.sks ? `(${r.sks})` : ''].filter(Boolean).join(' ');
    wsRub.getCell(exR, 2).value = 'Deskripsi';
    colsDef.forEach((c, cIdx) => {
      wsRub.getCell(exR, 3 + cIdx).value = r.deskripsi?.[c.id] || '';
      wsRub.getCell(exR, 3 + cIdx).alignment = { wrapText: true, vertical: 'top' };
    });
  });

  // Sheet 4: Referensi_Penilai
  const wsRef = wb.addWorksheet('Referensi_Penilai');
  wsRef.columns = [
    { header: 'ID Penilai', width: 16 },
    { header: 'Nama Penilai', width: 32 },
    { header: 'Username', width: 20 },
    { header: 'Status', width: 14 },
  ];
  const rHdr = wsRef.getRow(1);
  rHdr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  rHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  refList.forEach((s) => {
    const r = wsRef.addRow([String(s.staffId || ''), String(s.nama || ''), String(s.username || ''), String(s.statusAkun || '')]);
    r.getCell(1).numFmt = '@';
  });
  const refLastRow = Math.max(2, refList.length + 1);

  const activePeserta = (pesertaList || []).filter((p) => p.statusAktif !== 'Non-Aktif');
  const dataList = mode === 'export'
    ? activePeserta
    : (activePeserta.length > 0 ? activePeserta : [{ noAkun: '91000090199001', verifikatorRpl: refList[0]?.staffId || '' }]);

  const mkStartCol = 3;
  const mkEndCol = 2 + rowsDef.length;
  const mkStartLet = excelColLetter(mkStartCol);
  const mkEndLet = excelColLetter(mkEndCol);
  const avgSkorCol = mkEndCol + 1;
  const avgBobotCol = mkEndCol + 2;

  dataList.forEach((p, idx) => {
    const exR = idx + 2;
    const cA = ws.getCell(exR, 1);
    cA.value = String(p.noAkun || '');
    cA.numFmt = '@';
    const cB = ws.getCell(exR, 2);
    cB.value = String(p.verifikatorRpl || '');
    cB.numFmt = '@';
    if (refList.length > 0) {
      cB.dataValidation = { type: 'list', allowBlank: true, formulae: [`Referensi_Penilai!$A$2:$A$${refLastRow}`], showErrorMessage: false };
    }

    const existing = scoresMap?.[p.noAkun]?.scores || {};
    const bobotParts = [];
    rowsDef.forEach((rd, rIdx) => {
      const col = mkStartCol + rIdx;
      const cell = ws.getCell(exR, col);
      const colLet = excelColLetter(col);
      if (mode === 'export' && existing[rd.key]?.nilai !== undefined && existing[rd.key]?.nilai !== '') {
        cell.value = Math.round(Number(existing[rd.key].nilai));
      }
      cell.numFmt = '0';
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      if (validSkorCols.length > 0) {
        cell.dataValidation = {
          type: 'list',
          allowBlank: true,
          formulae: [`Referensi_Skor!$A$2:$A$${skorLastRow}`],
          showErrorMessage: false,
        };
      }
      bobotParts.push(`IFERROR(VLOOKUP(${colLet}${exR},Referensi_Skor!$A$2:$B$${skorLastRow},2,FALSE),0)`);
    });

    const cAvg = ws.getCell(exR, avgSkorCol);
    cAvg.value = { formula: `IF(COUNT(${mkStartLet}${exR}:${mkEndLet}${exR})>0,AVERAGE(${mkStartLet}${exR}:${mkEndLet}${exR}),"")` };
    cAvg.numFmt = '0.00';
    cAvg.alignment = { horizontal: 'center', vertical: 'middle' };
    cAvg.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F3FF' } };

    const cBob = ws.getCell(exR, avgBobotCol);
    cBob.value = {
      formula: `IF(COUNT(${mkStartLet}${exR}:${mkEndLet}${exR})>0,(${bobotParts.join('+')})/COUNT(${mkStartLet}${exR}:${mkEndLet}${exR}),"")`,
    };
    cBob.numFmt = '0.00';
    cBob.alignment = { horizontal: 'center', vertical: 'middle' };
    cBob.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };

    for (let c = 1; c <= avgBobotCol; c++) ws.getCell(exR, c).border = THIN_BORDER;
  });

  ws.views = [{ state: 'frozen', xSplit: 2, ySplit: 1 }];
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const buf = await wb.xlsx.writeBuffer();
  downloadExcelBuffer(
    buf,
    mode === 'export' ? `Export_Nilai_RPL_Pusat_${stamp}.xlsx` : `Template_Input_Massal_Nilai_RPL_Pusat_${stamp}.xlsx`
  );
  return dataList.length;
}

export async function parseRplPusatMassScoreImportFile(file, rubrikPusat) {
  const rowsDef = Array.isArray(rubrikPusat?.rows) ? rubrikPusat.rows : [];
  const colsDef = Array.isArray(rubrikPusat?.columns) ? rubrikPusat.columns : [];
  const bobotBySkor = new Map();
  colsDef.forEach((c) => {
    if (String(c.skor ?? '').trim() !== '' && Number.isFinite(Number(c.skor))) {
      const bNum = Number(String(c.bobot || '').replace(',', '.'));
      bobotBySkor.set(Math.round(Number(c.skor)), Number.isFinite(bNum) ? bNum : NaN);
    }
  });

  const buf = await file.arrayBuffer();
  let matrix = [];
  try {
    const ExcelJS = await loadExcelJs();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);
    const ws = wb.getWorksheet('Nilai RPL Pusat') || wb.worksheets[0];
    for (let r = 1; r <= ws.rowCount; r++) {
      const arr = [];
      for (let c = 1; c <= ws.columnCount; c++) {
        const val = ws.getCell(r, c).value;
        arr.push(val && typeof val === 'object' ? (val.result ?? '') : (val ?? ''));
      }
      matrix.push(arr);
    }
  } catch {
    const XLSX = await loadXlsx();
    const wb = XLSX.read(buf, { type: 'array' });
    matrix = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
  }

  if (matrix.length < 2) throw new Error('File Excel kosong.');
  const norm = (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const headers = (matrix[0] || []).map(norm);
  const akunCol = headers.findIndex((h) => h.includes('no. akun') || h.includes('no akun') || h.includes('nomor akun'));
  const penilaiCol = headers.findIndex((h) => h.includes('id penilai') || h.includes('kode penilai'));
  if (akunCol === -1) throw new Error('Kolom "No. Akun" tidak ditemukan.');

  const mkMappings = [];
  headers.forEach((h, cIdx) => {
    if (cIdx === akunCol || cIdx === penilaiCol || h.includes('rata-rata')) return;
    const matched = rowsDef.find((rd) => {
      const full = norm([rd.kode, rd.mataKuliah].filter(Boolean).join(' - '));
      return (full && h === full) || (rd.kode && h.includes(norm(rd.kode))) || (rd.mataKuliah && h.includes(norm(rd.mataKuliah))) || h === norm(rd.key);
    });
    if (matched) mkMappings.push({ colIdx: cIdx, key: matched.key });
  });
  if (!mkMappings.length) throw new Error('Kolom Mata Kuliah RPL tidak cocok dengan Rubrik Pusat yang difiksasi.');

  const rows = [];
  const warnings = [];
  for (let r = 1; r < matrix.length; r++) {
    const line = matrix[r] || [];
    const noAkun = cleanAkunImport(line[akunCol]);
    if (!noAkun) continue;
    const staffId = penilaiCol !== -1 ? String(line[penilaiCol] || '').trim() : '';
    const scores = {};
    let cnt = 0; let sumSkor = 0; let sumBobot = 0; let bCnt = 0;
    mkMappings.forEach((m) => {
      const raw = line[m.colIdx];
      if (raw === '' || raw === null || raw === undefined) return;
      const num = Math.round(Number(String(raw).replace(',', '.')));
      if (!Number.isFinite(num) || num < 0 || num > 100) {
        warnings.push(`Baris ${r + 1} (${noAkun}): nilai "${raw}" tidak valid.`);
        return;
      }
      if (bobotBySkor.size > 0 && !bobotBySkor.has(num)) {
        warnings.push(`Baris ${r + 1} (${noAkun}): skor ${num} tidak ada di kolom Rubrik Pusat.`);
      }
      const bVal = bobotBySkor.get(num);
      scores[m.key] = { nilai: num, bobot: Number.isFinite(bVal) ? bVal : '' };
      cnt++; sumSkor += num;
      if (Number.isFinite(bVal)) { sumBobot += bVal; bCnt++; }
    });
    if (!cnt) continue;
    rows.push({
      noAkun,
      staffId,
      scores,
      rataRata: Number((sumSkor / cnt).toFixed(2)),
      bobotRataRata: bCnt > 0 ? Number((sumBobot / bCnt).toFixed(2)) : 0,
    });
  }
  return { rows, warnings };
}
