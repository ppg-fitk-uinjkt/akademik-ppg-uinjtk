/**
 * ============================================================================
 *  LOCAL PREVIEW DATABASE ENGINE (simulasi Google Sheets + Google Drive)
 *  Digunakan otomatis saat VITE_DATA_MODE=mock (default untuk preview lokal)
 *  sehingga seluruh alur SSO, Lapor Diri, RPL, Pra UKIN, Status Aktif/Non-Aktif,
 *  Bypass Preview, Modul Dinamis, dan Audit Log_Update dapat diuji penuh.
 * ============================================================================
 */

import { DEFAULT_LINEARITY_MASTER, evaluateLinearity } from '../utils/linearityEngine';

const STORAGE_KEY = 'ppg_portal_mock_db_v8';

const JUKNIS_VERIF_URL = 'https://drive.google.com/file/d/1gZKpj8VJGP8r1JcDZgPUzAxkWLbnYhiZ/view?usp=sharing';

const INITIAL_DB = {
  settings: {
    namaBatch: 'PPG Daljab Batch 1 Tahun 2026',
    templatePakta: 'https://drive.google.com/file/d/1examplePaktaTemplate/view',
    contohFoto: 'https://lh3.googleusercontent.com/d/1h0swZk2vFTsnB_P9O1t5hKNYAepsR_ff',
    pesanSambutan: 'Selamat datang di Portal PPG Terintegrasi LPTK UIN Syarif Hidayatullah Jakarta.',
    globalClosedTitle: 'Portal PPG Sedang Ditutup Sementara',
    globalClosedMessage: 'Layanan peserta sedang dipersiapkan oleh Tim LPTK. Silakan pantau hitung mundur berikut untuk jadwal pembukaan.',
    globalCountdownTarget: '',
    globalCountdownLabel: 'Portal Dibuka Kembali Dalam',
    rplRequireLaporDiri: 'Ya',
    rplLockTitle: 'Akses RPL Belum Terbuka — Selesaikan Lapor Diri Terlebih Dahulu',
    rplLockMessage: 'Anda wajib melengkapi dan mengirim formulir Lapor Diri terlebih dahulu sebelum dapat mengakses dan mengisi portofolio RPL.',
    juknisVerifikasiUrl: JUKNIS_VERIF_URL,
    Serdik_Dist_Form_Open: 'BUKA',
    Serdik_Dist_Pickup_Open: 'BUKA',
    Serdik_Dist_Delivery_Open: 'BUKA',
    Serdik_Dist_Closed_Msg: 'PENGISIAN KONFIRMASI DISTRIBUSI SERDIK SEDANG DITUTUP.',
    Serdik_Dist_Start_Date: '',
    Serdik_Dist_End_Date: '',
    Serdik_Dist_Pickup_Options_JSON: JSON.stringify([
      'Senin - Jumat, 09:00 - 15:00 WIB (Loket PPG FITK UIN Jakarta)',
    ]),
  },
  moduls: [
    {
      moduleKey: 'dashboard',
      namaMenu: 'Portal Dashboard',
      iconName: 'LayoutDashboard',
      statusLayanan: 'Buka',
      visibilitas: 'Sembunyikan',
      tipe: 'internal',
      targetUrl: '/dashboard',
      pesanTutup: 'Mohon maaf, Portal Dashboard sedang dalam pemeliharaan.',
      countdownTarget: '',
      urutan: 0,
    },
    {
      moduleKey: 'lapor-diri',
      namaMenu: 'Lapor Diri',
      iconName: 'FileCheck2',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/lapor-diri',
      pesanTutup: 'Lapor Diri ditutup sementara untuk verifikasi berkas tahap 1.',
      urutan: 1,
      targetRole: 'peserta',
    },
    {
      moduleKey: 'verifikasi-lapor-diri',
      namaMenu: 'Verifikasi Linieritas',
      iconName: 'BadgeCheck',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/verifikasi-lapor-diri',
      pesanTutup: 'Hasil verifikasi linieritas belum dipublikasikan.',
      urutan: 2,
      targetRole: 'peserta',
    },
    {
      moduleKey: 'rpl',
      namaMenu: 'Akses RPL',
      iconName: 'BookOpenCheck',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/rpl',
      pesanTutup: 'Portal RPL akan dibuka sesuai jadwal akademik PPG.',
      urutan: 3,
      targetRole: 'peserta',
    },
    {
      moduleKey: 'pra-ukin',
      namaMenu: 'Pra UKIN',
      iconName: 'Video',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/pra-ukin',
      pesanTutup: 'Layanan Pra UKIN saat ini sedang ditutup.',
      urutan: 4,
      targetRole: 'peserta',
    },
    {
      moduleKey: 'pembagian-kelas',
      namaMenu: 'Pembagian Kelas & Walas',
      iconName: 'UsersRound',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/pembagian-kelas',
      pesanTutup: 'Pengumuman pembagian kelas saat ini sedang ditutup.',
      urutan: 5,
      targetRole: 'peserta',
    },
    {
      moduleKey: 'kelas-induksi',
      namaMenu: 'Kelas Induksi',
      iconName: 'BookMarked',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/kelas-induksi',
      pesanTutup: 'Informasi Kelas Induksi saat ini sedang ditutup.',
      urutan: 6,
      targetRole: 'peserta',
    },
    {
      moduleKey: 'verifikasi-identitas',
      namaMenu: 'Verifikasi Identitas Serdik',
      iconName: 'UserCheck',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/verifikasi-identitas',
      pesanTutup: 'Layanan Verifikasi Identitas Sertifikat Pendidik belum dibuka.',
      urutan: 7,
      targetRole: 'peserta',
    },
    {
      moduleKey: 'generate-skl',
      namaMenu: 'Generate SKL',
      iconName: 'FileText',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/generate-skl',
      pesanTutup: 'Layanan Generate SKL belum dibuka.',
      urutan: 8,
      targetRole: 'peserta',
    },
    {
      moduleKey: 'sertifikat-pendidik',
      namaMenu: 'Sertifikat Pendidik',
      iconName: 'Award',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/sertifikat-pendidik',
      pesanTutup: 'Layanan Sertifikat Pendidik saat ini sedang ditutup.',
      urutan: 9,
    },
    {
      moduleKey: 'distribusi-serdik',
      namaMenu: 'Distribusi Serdik',
      iconName: 'PackageCheck',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/distribusi-serdik',
      pesanTutup: 'Konfirmasi distribusi Sertifikat Pendidik saat ini sedang ditutup.',
      urutan: 10,
      targetRole: 'peserta',
    },
    {
      moduleKey: 'staff-data-umum',
      namaMenu: 'Data Peserta Umum',
      iconName: 'Users',
      statusLayanan: 'Tutup',
      visibilitas: 'Sembunyikan',
      tipe: 'internal',
      targetUrl: '/staf/data-umum',
      pesanTutup: 'Laman Data Peserta Umum sedang ditutup.',
      urutan: 1,
      targetRole: 'staff_all',
    },
    {
      moduleKey: 'staff-data-kelas',
      namaMenu: 'Data Per Kelas',
      iconName: 'GraduationCap',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/staf/data-kelas',
      pesanTutup: 'Laman Data Per Kelas sedang ditutup.',
      urutan: 1,
      targetRole: 'staff_all',
    },
    {
      moduleKey: 'staff-walas-grup',
      namaMenu: 'Konfirmasi Mahasiswa',
      iconName: 'UsersRound',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/wali-kelas/grup',
      pesanTutup: 'Laman Wali Kelas sedang ditutup.',
      urutan: 2,
      targetRole: 'staff_all',
    },
    {
      moduleKey: 'staff-kelas-induksi',
      namaMenu: 'Data Kelas Induksi',
      iconName: 'BookMarked',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/staf/kelas-induksi',
      pesanTutup: 'Laman Data Kelas Induksi sedang ditutup.',
      urutan: 5,
      targetRole: 'staff_all',
    },
    {
      moduleKey: 'staff-verif-linieritas',
      namaMenu: 'Verifikasi Linieritas',
      iconName: 'BadgeCheck',
      statusLayanan: 'Buka',
      visibilitas: 'Sembunyikan',
      tipe: 'internal',
      targetUrl: '/verifikator',
      pesanTutup: 'Laman Verifikator Linieritas sedang ditutup.',
      urutan: 20,
      targetRole: 'dosen',
    },
    {
      moduleKey: 'staff-penilai-rpl',
      namaMenu: 'Penilaian RPL',
      iconName: 'BookOpenCheck',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/verifikator/rpl',
      pesanTutup: 'Laman Penilai RPL sedang ditutup.',
      urutan: 21,
      targetRole: 'penilai',
    },
    {
      moduleKey: 'staff-verif-ukin',
      namaMenu: 'Verifikasi Pra UKIN',
      iconName: 'Video',
      statusLayanan: 'Buka',
      visibilitas: 'Muncul',
      tipe: 'internal',
      targetUrl: '/verifikator/pra-ukin',
      pesanTutup: 'Laman Verifikator Pra UKIN sedang ditutup.',
      urutan: 22,
      targetRole: 'penilai',
    },
    {
      moduleKey: 'staff-distribusi-serdik',
      namaMenu: 'Isi Distribusi Serdik',
      iconName: 'PackageCheck',
      statusLayanan: 'Buka',
      visibilitas: 'Sembunyikan',
      tipe: 'internal',
      targetUrl: '/petugas/distribusi/isi',
      pesanTutup: 'Laman Petugas Distribusi Serdik sedang ditutup.',
      urutan: 23,
      targetRole: 'dosen',
    },
  ],
  peserta: [],
  staff: [
    {
      staffId: 'ADM-01',
      username: 'admin',
      password: 'admin123',
      nama: 'Administrator PPG',
      role: 'admin',
      kelasBinaan: 'ALL',
      scopeBidang: 'ALL',
      permissions: ['ALL'],
      statusAkun: 'Aktif',
    },
  ],
  laporDiri: {},
  rpl: {},
  rplRubrik: {
    judul: 'Rubrik Penilaian Portofolio RPL (6 Tahun Terakhir)',
    deskripsi: 'Berikan nilai dan catatan berdasarkan bukti pada folder Google Drive peserta. Nilai & redaksi rubrik dapat diubah sewaktu-waktu oleh Admin.',
    lptkMode: 'per_komponen',
    sharedTable: {
      columns: [
        { id: 'col_90', nilai: 90 },
        { id: 'col_80', nilai: 80 },
        { id: 'col_70', nilai: 70 },
      ],
      rows: [
        {
          id: 'sub_1',
          label: 'Keterbukaan (Aksesibilitas Dokumen)',
          deskripsi: {
            col_90: 'Dokumen dapat dibuka dan seluruh isi dapat diakses dengan baik.',
            col_80: 'Dokumen dapat dibuka, tetapi sebagian isi kosong atau tidak dapat diakses.',
            col_70: 'Dokumen tidak dapat dibuka atau diakses.',
          },
        },
        {
          id: 'sub_2',
          label: 'Kelengkapan Dokumen',
          deskripsi: {
            col_90: 'Seluruh dokumen yang dipersyaratkan tersedia secara lengkap.',
            col_80: 'Sebagian besar dokumen tersedia, tetapi masih ada beberapa yang belum terpenuhi.',
            col_70: 'Sebagian besar dokumen yang dipersyaratkan belum tersedia.',
          },
        },
        {
          id: 'sub_3',
          label: 'Kualitas dan Kesesuaian Dokumen',
          deskripsi: {
            col_90: 'Dokumen berkualitas baik, sesuai ketentuan, tersusun sistematis, dan memiliki informasi yang jelas.',
            col_80: 'Dokumen cukup baik dan sesuai, tetapi masih terdapat beberapa kekurangan.',
            col_70: 'Dokumen kurang berkualitas, tidak sesuai ketentuan, dan memiliki banyak kekurangan.',
          },
        },
      ],
    },
    isFixed: false,
    fixedAt: '',
    fixedVersion: 0,
    komponen: [
      {
        key: 'pedagogik',
        judul: 'Pengembangan Kompetensi Pedagogik',
        redaksi: 'Keikutsertaan seminar, diklat, workshop, KKG/MGMP, atau sertifikat peningkatan kompetensi pedagogik.',
        subIndikator: ['Keterbukaan (Aksesibilitas Dokumen)', 'Kelengkapan Dokumen', 'Kualitas dan Kesesuaian Dokumen'],
        levels: [
          { label: 'Kurang', nilai: 60, deskripsi: 'Bukti belum lengkap atau tidak relevan dengan 6 tahun terakhir.' },
          { label: 'Cukup', nilai: 75, deskripsi: 'Terdapat sebagian bukti kegiatan pedagogik yang valid.' },
          { label: 'Baik', nilai: 85, deskripsi: 'Dokumen lengkap, terstruktur, dan relevan.' },
          { label: 'Sangat Baik', nilai: 95, deskripsi: 'Sangat lengkap, beragam kegiatan bermutu, dan tertata rapi.' },
        ],
      },
      {
        key: 'perangkat',
        judul: 'Penyusunan Perangkat Pembelajaran',
        redaksi: 'Kelengkapan RPP/Modul Ajar, LKPD, media pembelajaran, dan instrumen asesmen autentik.',
        subIndikator: ['Keterbukaan (Aksesibilitas Dokumen)', 'Kelengkapan Dokumen', 'Kualitas dan Kesesuaian Dokumen'],
        levels: [
          { label: 'Kurang', nilai: 60, deskripsi: 'Perangkat pembelajaran tidak lengkap / tidak terbaca.' },
          { label: 'Cukup', nilai: 75, deskripsi: 'Perangkat dasar tersedia namun kurang lengkap komponennya.' },
          { label: 'Baik', nilai: 85, deskripsi: 'RPP/Modul Ajar, bahan ajar, LKPD, dan evaluasi lengkap.' },
          { label: 'Sangat Baik', nilai: 95, deskripsi: 'Perangkat inovatif, komprehensif, dan siap pakai.' },
        ],
      },
      {
        key: 'profesional',
        judul: 'Pengembangan Kompetensi Profesional',
        redaksi: 'Karya tulis ilmiah, PTK, publikasi, modul/buku ajar, atau penguasaan bidang studi.',
        subIndikator: ['Keterbukaan (Aksesibilitas Dokumen)', 'Kelengkapan Dokumen', 'Kualitas dan Kesesuaian Dokumen'],
        levels: [
          { label: 'Kurang', nilai: 60, deskripsi: 'Belum melampirkan bukti pengembangan profesi bidang studi.' },
          { label: 'Cukup', nilai: 75, deskripsi: 'Melampirkan bukti minimal pengembangan keprofesian.' },
          { label: 'Baik', nilai: 85, deskripsi: 'Bukti karya profesional / sertifikasi cukup memadai.' },
          { label: 'Sangat Baik', nilai: 95, deskripsi: 'Memiliki karya profesional bermutu tinggi dan berdampak.' },
        ],
      },
      {
        key: 'administrasi',
        judul: 'Pengelolaan Administrasi Pembelajaran',
        redaksi: 'Program tahunan/semester, daftar nilai, presensi, agenda mengajar, dan bukti pembinaan siswa.',
        subIndikator: ['Keterbukaan (Aksesibilitas Dokumen)', 'Kelengkapan Dokumen', 'Kualitas dan Kesesuaian Dokumen'],
        levels: [
          { label: 'Kurang', nilai: 60, deskripsi: 'Dokumen administrasi pembelajaran sangat minim.' },
          { label: 'Cukup', nilai: 75, deskripsi: 'Sebagian dokumen administrasi guru tersedia.' },
          { label: 'Baik', nilai: 85, deskripsi: 'Administrasi pembelajaran tertib dan terdokumentasi.' },
          { label: 'Sangat Baik', nilai: 95, deskripsi: 'Administrasi sangat lengkap, konsisten 6 tahun, dan rapi.' },
        ],
      },
      {
        key: 'inovasi',
        judul: 'Inovasi Pembelajaran',
        redaksi: 'Media pembelajaran kreatif, pemanfaatan TIK/AI, alat peraga, atau best practice pembelajaran.',
        subIndikator: ['Keterbukaan (Aksesibilitas Dokumen)', 'Kelengkapan Dokumen', 'Kualitas dan Kesesuaian Dokumen'],
        levels: [
          { label: 'Kurang', nilai: 60, deskripsi: 'Belum tampak karya atau praktik inovasi pembelajaran.' },
          { label: 'Cukup', nilai: 75, deskripsi: 'Terdapat inovasi sederhana pada proses pembelajaran.' },
          { label: 'Baik', nilai: 85, deskripsi: 'Karya inovasi pembelajaran jelas manfaat dan implementasinya.' },
          { label: 'Sangat Baik', nilai: 95, deskripsi: 'Inovasi pembelajaran sangat kreatif, orisinal, dan inspiratif.' },
        ],
      },
    ],
  },
  rplScores: {},
  rplScoresPusat: {},
  rplRubrikPusat: {
    judul: 'Rubrik Penilaian RPL Panitia Nasional (Pusat)',
    deskripsi: '',
    isFixed: false,
    fixedAt: '',
    fixedVersion: 0,
    columns: [
      { id: 'col_1', skor: '', bobot: '', ts: '' },
      { id: 'col_2', skor: '', bobot: '', ts: '' },
      { id: 'col_3', skor: '', bobot: '', ts: '' },
      { id: 'col_4', skor: '', bobot: '', ts: '' },
      { id: 'col_5', skor: '', bobot: '', ts: '' },
      { id: 'col_6', skor: '', bobot: '', ts: '' },
    ],
    rows: [
      { key: 'pedagogik', kode: '', mataKuliah: '', sks: '', deskripsi: { col_1: '', col_2: '', col_3: '', col_4: '', col_5: '', col_6: '' } },
      { key: 'perangkat', kode: '', mataKuliah: '', sks: '', deskripsi: { col_1: '', col_2: '', col_3: '', col_4: '', col_5: '', col_6: '' } },
      { key: 'profesional', kode: '', mataKuliah: '', sks: '', deskripsi: { col_1: '', col_2: '', col_3: '', col_4: '', col_5: '', col_6: '' } },
      { key: 'administrasi', kode: '', mataKuliah: '', sks: '', deskripsi: { col_1: '', col_2: '', col_3: '', col_4: '', col_5: '', col_6: '' } },
      { key: 'inovasi', kode: '', mataKuliah: '', sks: '', deskripsi: { col_1: '', col_2: '', col_3: '', col_4: '', col_5: '', col_6: '' } },
    ],
  },
  praUkin: {},
  verifikasiLaporDiri: {},
  laporDiriExtraMeta: {},
  kelasInduksi: {},
  serdik: {},
  distribusiSerdik: {},
  logUpdate: [],
  activePeriod: {
    periodId: 'PER-1',
    namaPeriode: 'PPG Daljab Batch 1 Tahun 2026',
    tahun: '2026',
    keterangan: 'Periode awal sistem',
    status: 'Aktif',
    createdAt: new Date().toISOString(),
  },
  periods: [],
};

function readDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DB));
      return structuredClone(INITIAL_DB);
    }
    const parsed = JSON.parse(raw);
    if (!parsed.kelasInduksi) parsed.kelasInduksi = {};
    if (!parsed.serdik) parsed.serdik = {};
    if (!parsed.distribusiSerdik) parsed.distribusiSerdik = {};
    if (!Array.isArray(parsed.moduls)) parsed.moduls = structuredClone(INITIAL_DB.moduls);
    else {
      let walasUpgraded = false;
      parsed.moduls.forEach((m) => {
        if (
          m.moduleKey === 'staff-walas-grup' &&
          (m.namaMenu === 'Perwalian & Grup WA' ||
            m.namaMenu === 'Grup WA' ||
            m.namaMenu === 'Data dan Konfirmasi Mahasiswa Kelas')
        ) {
          m.namaMenu = 'Konfirmasi Mahasiswa';
          m.urutan = 21;
          walasUpgraded = true;
        }
        if (m.moduleKey === 'staff-penilai-rpl' && m.urutan === 21 && walasUpgraded) {
          m.urutan = 23;
        }
      });
      INITIAL_DB.moduls.forEach((defMod) => {
        if (!parsed.moduls.some((m) => m.moduleKey === defMod.moduleKey)) {
          parsed.moduls.push(structuredClone(defMod));
        }
      });
    }
    parsed.settings = { ...INITIAL_DB.settings, ...(parsed.settings || {}) };
    return parsed;
  } catch {
    return structuredClone(INITIAL_DB);
  }
}

function writeDb(db) {
  db.__version = String(Date.now());
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function appendLog(db, entry) {
  const now = new Date().toISOString();
  db.logUpdate.unshift({
    logId: `LOG-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    timestamp: now,
    actorRole: entry.actorRole,
    actorId: entry.actorId,
    actorName: entry.actorName,
    targetNoAkun: entry.targetNoAkun || '',
    targetNama: entry.targetNama || '',
    targetSheet: entry.targetSheet,
    actionType: entry.actionType,
    summary: entry.summary,
    beforeData: entry.beforeData || null,
    afterData: entry.afterData || null,
    catatan: entry.catatan || '',
    buktiUrl: entry.buktiUrl || '',
  });
}

function makeSession(claims) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(claims))));
}

function parseSession(token) {
  if (!token) return null;
  try {
    return JSON.parse(decodeURIComponent(escape(atob(token))));
  } catch {
    return null;
  }
}

function fileToDataUrl(payload) {
  if (!payload?.data) return '';
  return `data:${payload.mimeType || 'application/octet-stream'};base64,${payload.data}`;
}

function hasPermission(session, perm) {
  if (!session) return false;
  if (session.role === 'admin') return true;
  const perms = Array.isArray(session.permissions) ? session.permissions : [];
  if (perms.includes('ALL') || perms.includes(perm)) return true;
  if (session.role === 'verifikator' && perms.length === 0 && perm === 'verifikasi_lapor_diri') return true;
  return false;
}

function matchesScopeBidang(session, studyField) {
  if (!session || session.role === 'admin') return true;
  const scope = String(session.scopeBidang || 'ALL').trim();
  if (!scope || scope.toUpperCase() === 'ALL') return true;
  const allowed = scope.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return allowed.includes(String(studyField || '').trim().toLowerCase());
}

function mergeLaporDiriProfile(db, p) {
  if (!p || !p.noAkun) return p;
  const l = db.laporDiri?.[p.noAkun] || db.laporDiriExtraMeta?.[p.noAkun] || {};
  const vId = db.verifIdentitas?.[p.noAkun];
  if (!Object.keys(l).length && !vId?.sudahVerifikasi) return p;
  const out = { ...p };
  if (l.namaLengkap) out.nama = l.namaLengkap;
  if (l.namaIjazahS1) out.namaIjazah = l.namaIjazahS1;
  if (l.namaIbu) out.namaIbu = l.namaIbu;
  if (l.satker_nama) out.instansi = l.satker_nama;
  if (l.emailPribadi) out.email = l.emailPribadi;
  if (l.whatsapp) out.telp = l.whatsapp;
  if (l.kontakDarurat) out.kontakDarurat = l.kontakDarurat;
  if (l.hubDarurat) out.hubDarurat = l.hubDarurat;
  if (l.tempatlahir) out.tempatLahir = l.tempatlahir;
  if (l.tanggallahir) out.tanggalLahir = l.tanggallahir;
  if (l.tempatlahir || l.tanggallahir) {
    out.ttl = `${l.tempatlahir || p.tempatLahir || ''}${(l.tempatlahir || p.tempatLahir) && l.tanggallahir ? ', ' : ''}${l.tanggallahir || '-'}`;
  }
  if (l.dom_prov_nama) out.provinsi = l.dom_prov_nama;
  if (l.dom_kab_nama) out.kabupaten = l.dom_kab_nama;
  if (l.sat_prov_nama) out.provinsiTugas = l.sat_prov_nama;
  if (l.sat_kab_nama) out.kabupatenTugas = l.sat_kab_nama;
  if (l.JenjangMengajar) out.jenjang = l.JenjangMengajar;
  if (l.statusGuru) out.statusGuru = l.statusGuru;
  if (vId?.sudahVerifikasi) {
    if (vId.namaFinal) {
      out.nama = vId.namaFinal;
      out.namaIjazah = vId.namaFinal;
    }
    if (vId.nikFinal) out.nikFinal = vId.nikFinal;
    if (vId.tempatLahirFinal) out.tempatLahir = vId.tempatLahirFinal;
    if (vId.tanggalLahirFinal) out.tanggalLahir = vId.tanggalLahirFinal;
    if (vId.tempatLahirFinal || vId.tanggalLahirFinal) {
      out.ttl = `${vId.tempatLahirFinal || out.tempatLahir || ''}${(vId.tempatLahirFinal || out.tempatLahir) && vId.tanggalLahirFinal ? ', ' : ''}${vId.tanggalLahirFinal || '-'}`;
    }
    if (vId.provinsi) out.provinsi = vId.provinsi;
    if (vId.kabupaten) out.kabupaten = vId.kabupaten;
    if (vId.kecamatan) out.kecamatan = vId.kecamatan;
    if (vId.kelurahan) out.kelurahan = vId.kelurahan;
    out.identitasVerified = true;
  }
  return out;
}

function isAutoLinearityNote(catatan, updatedBy) {
  const c = String(catatan || '').trim();
  const by = String(updatedBy || '').trim();
  return !c || /tidak\s*linier|belum\s*linier|sistem\s*deteksi/i.test(c) || by === 'Sistem Deteksi Otomatis';
}

function syncPesertaLinearityGuard(db, p) {
  if (!p || !p.noAkun) return false;
  const lapor = db.laporDiri?.[p.noAkun] || db.laporDiriExtraMeta?.[p.noAkun];
  if (!lapor) return false;

  const v = db.verifikasiLaporDiri?.[p.noAkun];
  const officialStatus = v?.linearity?.status || '';
  const officialReason = v?.linearity?.reason || '';

  if (officialStatus === 'Sesuai') {
    if (p.statusAktif === 'Non-Aktif' && isAutoLinearityNote(p.catatanStatus, p.statusUpdatedBy)) {
      p.statusAktif = 'Aktif';
      p.catatanStatus = 'Aktif — Disahkan Sesuai pada Verifikasi Linieritas';
      p.statusUpdatedAt = new Date().toISOString();
      p.statusUpdatedBy = v.updatedBy || 'Tim Verifikasi';
      return true;
    }
    return false;
  }

  if (officialStatus === 'Tidak Sesuai') {
    if (p.statusAktif !== 'Non-Aktif') {
      p.statusAktif = 'Non-Aktif';
      p.catatanStatus = `Tidak Linier — ${officialReason || 'Program studi S1 tidak linier.'}`;
      p.statusUpdatedAt = new Date().toISOString();
      p.statusUpdatedBy = v.updatedBy || 'Tim Verifikasi';
      return true;
    }
    return false;
  }

  const evalRes = evaluateLinearity(
    {
      bidangStudi: p.mapel || '',
      jenjang: lapor.jenjangPendidikan || 'S1',
      prodiS1: lapor.s1Prodi || lapor.prodiS1 || '',
      prodiS2: lapor.s2Prodi || '',
      tmtPendidik: lapor.tmtMengajar || '',
      jenisPt: lapor.jenisPt || 'Umum',
      ptName: lapor.s1Univ || lapor.ptS1 || '',
    },
    db.linieritasMaster || DEFAULT_LINEARITY_MASTER
  );
  if (evalRes.status === 'TIDAK LINIER' && p.statusAktif !== 'Non-Aktif') {
    p.statusAktif = 'Non-Aktif';
    p.catatanStatus = `Tidak Linier — ${evalRes.reason}`;
    p.statusUpdatedAt = new Date().toISOString();
    p.statusUpdatedBy = 'Sistem Deteksi Otomatis';
    return true;
  }
  return false;
}

export function resetMockDatabase() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DB));
  return structuredClone(INITIAL_DB);
}

const ADMIN_READ_ONLY_ACTIONS = new Set([
  'auth.me',
  'auth.bypassInspect',
  'admin.getMonitoring',
  'admin.getAuditLogs',
  'admin.exportBackup',
  'admin.listPeriods',
  'admin.exportMultiPeriodBackup',
  'verifikasi.list',
  'verifikasi.getResult',
  'rpl.getRubrik',
  'rpl.getRubrikPusat',
  'rpl.listPusatScores',
  'rpl.listForAssessor',
  'linieritas.getMaster',
  'kelas.getMhs',
  'kelas.getDosenStudents',
  'kelas.getResume',
  'induksi.getMhs',
  'induksi.getResume',
  'verifIdentitas.getMhs',
  'verifIdentitas.listAdmin',
  'skl.getConfig',
  'skl.getMhs',
  'skl.listAdmin',
  'skl.getDriveLogs',
  'serdik.getMhs',
  'serdik.listAdmin',
  'distribusi.getConfig',
  'distribusi.getMhs',
  'distribusi.listAdmin',
  'laporDiri.get',
  'rpl.get',
  'praUkin.get',
  'skl.recordDownload',
]);

function isMockAdminMutation(action) {
  const a = String(action || '');
  if (!a || ADMIN_READ_ONLY_ACTIONS.has(a)) return false;
  return (
    a.startsWith('admin.') ||
    a.startsWith('verifikasi.') ||
    a.startsWith('skl.') ||
    a.startsWith('serdik.') ||
    a.startsWith('distribusi.') ||
    a.startsWith('induksi.') ||
    a.startsWith('kelas.') ||
    a.startsWith('verifIdentitas.') ||
    a === 'rpl.saveAssessment' ||
    a === 'rpl.importScoresBatch' ||
    a === 'rpl.importScoresPusatBatch' ||
    a === 'praUkin.verify'
  );
}

export async function mockCall(action, payload = {}, token = '') {
  const res = await mockCallInner(action, payload, token);
  if (res?.ok && isMockAdminMutation(action)) {
    const sess = parseSession(token);
    if (sess?.role === 'admin') {
      const latestDb = readDb();
      latestDb.sessionEpoch = String(Date.now());
      writeDb(latestDb);
    }
  }
  return res;
}

async function mockCallInner(action, payload = {}, token = '') {
  await new Promise((r) => setTimeout(r, 180)); // Simulasi network latency realistis
  const db = readDb();

  // Pastikan modul baru otomatis muncul untuk browser yang menyimpan mock DB lama
  let modAdded = false;
  const existingKeys = new Set((db.moduls || []).map((m) => m.moduleKey));
  INITIAL_DB.moduls.forEach((defMod) => {
    if (!existingKeys.has(defMod.moduleKey)) {
      db.moduls.push(structuredClone(defMod));
      modAdded = true;
    }
  });
  // Auto-buka modul yang countdown-nya sudah berakhir (WIB)
  let autoOpened = false;
  (db.moduls || []).forEach((m) => {
    const rawCd = m.countdownTarget || (m.moduleKey === 'dashboard' ? db.settings?.globalCountdownTarget : '');
    if ((m.statusLayanan === 'Tutup' || m.statusLayanan === 'Tutup Form') && rawCd) {
      const s = String(rawCd).trim();
      const ms = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(s)
        ? new Date(`${s.replace(' ', 'T')}${s.length === 16 ? ':00' : ''}+07:00`).getTime()
        : new Date(s).getTime();
      if (Number.isFinite(ms) && Date.now() >= ms) {
        m.statusLayanan = 'Buka';
        m.countdownTarget = '';
        if (m.moduleKey === 'dashboard' && db.settings) db.settings.globalCountdownTarget = '';
        if (m.moduleKey === 'distribusi-serdik' && db.settings) db.settings.Serdik_Dist_Form_Open = 'BUKA';
        autoOpened = true;
      }
    }
  });
  if (modAdded || autoOpened) writeDb(db);

  if (action === 'public.bootstrap') {
    const dashMod = db.moduls.find((m) => m.moduleKey === 'dashboard');
    return {
      ok: true,
      data: {
        dashboardStatus: dashMod ? dashMod.statusLayanan.toLowerCase() : 'buka',
        pesanTutup: dashMod ? dashMod.pesanTutup : '',
        settings: db.settings,
        moduls: [...db.moduls].sort((a, b) => a.urutan - b.urutan),
      },
    };
  }

  if (action === 'public.verifySkl') {
    const code = String(payload.code || payload.kodeValidasi || '').trim().toUpperCase();
    const akunFilter = String(payload.noAkun || '').trim();
    if (!code) return { ok: false, message: 'Kode validasi SKL tidak disertakan.' };
    const sklMap = db.skl || {};
    const entry = Object.values(sklMap).find(
      (rec) =>
        String(rec.kodeValidasi || '').trim().toUpperCase() === code &&
        (!akunFilter || String(rec.noAkun || '') === akunFilter)
    );
    if (!entry) return { ok: false, message: `Dokumen SKL dengan kode "${code}" tidak ditemukan.` };
    const p = db.peserta.find((x) => x.noAkun === entry.noAkun) || {};
    const ld = (db.laporDiri && db.laporDiri[entry.noAkun]) || null;
    const v = (db.verifIdentitas && db.verifIdentitas[entry.noAkun]) || null;
    const useVerif = Boolean(v?.sudahVerifikasi);
    const tmpt = (useVerif && v.tempatLahirFinal) || (ld && ld.tempatlahir) || p.tempatLahir || '-';
    const tgl = (useVerif && v.tanggalLahirFinal) || (ld && ld.tanggallahir) || p.tanggalLahir || '-';
    return {
      ok: true,
      data: {
        kodeValidasi: entry.kodeValidasi,
        nomorSuratSkl: entry.nomorSuratSkl || entry.kodeValidasi,
        tanggalTerbitSkl: new Date(entry.generatedAt || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
        noAkun: entry.noAkun,
        nim: entry.nim || p.nim || '-',
        namaFinal: (useVerif && v.namaFinal) || entry.namaFinal || p.nama || '-',
        ttlFinal: `${tmpt}, ${tgl}`,
        bidangStudi: entry.bidangStudi || p.mapel || '-',
        kelas: entry.kelas || p.kelas || '-',
        jenisPpg: entry.jenisPpg || 'Dalam Jabatan',
        pisn: entry.pisn && String(entry.pisn).trim() ? String(entry.pisn).trim() : '-',
        noRegister: entry.noRegister || '-',
        noSeri: entry.noSeri || '-',
        linkPdf: entry.linkPdf || '',
      },
    };
  }

  if (action === 'auth.loginPeserta') {
    const dashMod = (db.moduls || []).find((m) => m.moduleKey === 'dashboard');
    if (dashMod && String(dashMod.statusLayanan || 'Buka').toLowerCase() === 'tutup') {
      return { ok: false, message: dashMod.pesanTutup || 'Portal PPG sedang ditutup sementara.' };
    }
    const username = String(payload.username || '').trim();
    const password = String(payload.password || '').trim();
    const p = db.peserta.find((x) => x.noAkun === username && x.nik === password);
    if (!p) return { ok: false, message: 'Nomor Akun atau NIK salah!' };
    if (syncPesertaLinearityGuard(db, p)) {
      writeDb(db);
    }
    const mergedUser = mergeLaporDiriProfile(db, p);
    const newToken = makeSession({
      role: 'user',
      userId: p.noAkun,
      nama: mergedUser.nama,
      kelas: p.kelas,
      epoch: String(db.sessionEpoch || '1'),
    });
    return {
      ok: true,
      data: {
        token: newToken,
        role: 'user',
        user: mergedUser,
        bootstrap: (await mockCall('public.bootstrap')).data,
      },
    };
  }

  if (action === 'auth.loginStaff') {
    const username = String(payload.username || '').trim();
    const password = String(payload.password || '').trim();
    const s = db.staff.find((x) => x.username === username && x.password === password);
    if (!s) return { ok: false, message: 'Username atau password staf salah!' };
    if (s.statusAkun === 'Belum Aktivasi') {
      return { ok: false, message: 'Akun Anda belum diaktivasi oleh Admin di menu Akun & Petugas.' };
    }
    if (s.statusAkun !== 'Aktif') return { ok: false, message: 'Akun staf sedang dinonaktifkan.' };
    const dashCheck = (db.moduls || []).find((m) => m.moduleKey === 'dashboard');
    if (s.role !== 'admin' && dashCheck && String(dashCheck.statusLayanan || 'Buka').toLowerCase() === 'tutup') {
      return { ok: false, message: dashCheck.pesanTutup || 'Portal sedang ditutup sementara. Hanya Admin yang dapat masuk melalui /admin.' };
    }
    const defaultPerms = s.role === 'verifikator'
      ? ['verifikasi_lapor_diri']
      : s.role === 'wali_kelas'
        ? ['lihat_monitoring', 'verifikasi_pra_ukin', 'kelola_grup_walas']
        : s.role === 'petugas'
          ? ['isi_distribusi_serdik']
          : ['ALL'];
    const permissions = Array.isArray(s.permissions) ? s.permissions : defaultPerms;
    const newToken = makeSession({
      role: s.role,
      userId: s.staffId,
      nama: s.nama,
      kelasBinaan: s.kelasBinaan,
      scopeBidang: s.scopeBidang || 'ALL',
      permissions,
      epoch: String(db.sessionEpoch || '1'),
    });
    return {
      ok: true,
      data: {
        token: newToken,
        role: s.role,
        user: s,
        bootstrap: (await mockCall('public.bootstrap')).data,
      },
    };
  }

  const session = parseSession(token);
  if (!session) return { ok: false, code: 'UNAUTHORIZED', message: 'Sesi berakhir. Silakan login ulang.' };

  if (!db.activePeriod) {
    db.activePeriod = {
      periodId: 'PER-1',
      namaPeriode: db.settings?.namaBatch || 'PPG Daljab Batch 1 Tahun 2026',
      tahun: String(new Date().getFullYear()),
      keterangan: 'Periode aktif portal',
      status: 'Aktif',
      createdAt: new Date().toISOString(),
    };
  }
  if (!Array.isArray(db.periods)) db.periods = [];

  // Mode Arsip Periode (hanya Admin) — redirect baca data ke arsip periode terkait & blokir mutasi
  const reqPeriodId = String(payload?._periodId || '').trim();
  if (reqPeriodId && session.role === 'admin' && reqPeriodId !== db.activePeriod.periodId) {
    const archived = db.periods.find((per) => per.periodId === reqPeriodId);
    if (!archived) return { ok: false, message: 'Arsip periode tidak ditemukan.' };
    const snap = archived.data || {};
    if (action === 'admin.getMonitoring') {
      const list = (snap.peserta || []).map((p) => {
        const laporRaw = snap.laporDiri?.[p.noAkun];
        const rplRaw = snap.rpl?.[p.noAkun];
        return {
          ...p,
          laporDiri: laporRaw ? { ...laporRaw, filled: true } : { filled: false, revisiStatus: 0 },
          rpl: rplRaw ? { ...rplRaw, filled: true, assessment: snap.rplScores?.[p.noAkun] || null } : { filled: false, revisiStatus: 0 },
          praUkin: snap.praUkin?.[p.noAkun] || { linkVideo: '', linkPerangkat: '', verifVideo: 'Belum Dinilai', verifPerangkat: 'Belum Dinilai', catatanVideo: '', catatanPerangkat: '' },
        };
      });
      return {
        ok: true,
        data: {
          unchanged: false,
          version: `ARCHIVE-${reqPeriodId}`,
          isArchivedPeriod: true,
          periodMeta: archived,
          peserta: list,
          moduls: db.moduls,
          settings: snap.settings || db.settings,
          staff: db.staff,
        },
      };
    }
    if (action === 'verifikasi.list') {
      const records = [];
      (snap.peserta || []).forEach((p) => {
        const lapor = snap.laporDiri?.[p.noAkun];
        if (!lapor) return;
        const v = snap.verifikasiLaporDiri?.[p.noAkun] || { linearity: { status: '', reason: '' } };
        records.push({
          noAkun: p.noAkun,
          nim: p.nim,
          nama: p.nama,
          namaIjazah: lapor.namaIjazahS1 || p.nama,
          studyField: p.mapel,
          kelas: p.kelas,
          verifikatorLinieritas: p.verifikatorLinieritas || '',
          statusAktif: p.statusAktif,
          provinsiLms: lapor.dom_prov_nama || p.provinsi || '-',
          kotaLms: lapor.dom_kab_nama || p.kabupaten || '-',
          bachelorInstitution: lapor.s1Univ || '-',
          bachelorProgram: lapor.s1Prodi || '-',
          s2Prodi: lapor.s2Prodi || '',
          jenjangPendidikan: lapor.jenjangPendidikan || 'S1',
          jenisPt: lapor.jenisPt || 'Umum',
          tmtMengajar: lapor.tmtMengajar || '',
          autoLinearity: evaluateLinearity(
            {
              bidangStudi: p.mapel,
              jenjang: lapor.jenjangPendidikan || 'S1',
              prodiS1: lapor.s1Prodi || '',
              prodiS2: lapor.s2Prodi || '',
              tmtPendidik: lapor.tmtMengajar || '',
              jenisPt: lapor.jenisPt || 'Umum',
              ptName: lapor.s1Univ || '',
            },
            db.linieritasMaster || DEFAULT_LINEARITY_MASTER
          ),
          graduationDate: lapor.s1Lulus || '-',
          diplomaNumber: lapor.s1NoIjazah || '-',
          diplomaUrl: lapor.ijazahS1 || '',
          ktpUrl: lapor.ktp || '',
          linearity: v.linearity,
          overallStatus: v.linearity?.status || '',
          updatedAt: v.updatedAt || '',
          updatedBy: v.updatedBy || '',
        });
      });
      return { ok: true, data: { published: true, juknisUrl: JUKNIS_VERIF_URL, records } };
    }
    if (action === 'rpl.listForAssessor') {
      const list = [];
      (snap.peserta || []).forEach((p) => {
        const r = snap.rpl?.[p.noAkun];
        if (!r) return;
        list.push({
          noAkun: p.noAkun,
          nama: p.nama,
          kelas: p.kelas,
          mapel: p.mapel,
          verifikatorRpl: p.verifikatorRpl || '',
          rpl: { ...r, filled: true },
          assessment: snap.rplScores?.[p.noAkun] || null,
        });
      });
      return { ok: true, data: list };
    }
    if (action === 'kelas.getResume') {
      const map = new Map();
      (snap.peserta || []).forEach((p) => {
        if (p.statusAktif === 'Non-Aktif') return;
        const k = p.kelas || 'Belum Diplot';
        if (!map.has(k)) {
          map.set(k, { kelas: k, dosen: p.waliKelas || '-', waDosen: p.waWaliKelas || '-', linkGrup: p.linkGrupWa || '', total: 0, sudahGrup: 0, belumGrup: 0 });
        }
        const entry = map.get(k);
        entry.total++;
        if (p.statusGrupWa === 'Sudah Masuk') entry.sudahGrup++;
        else entry.belumGrup++;
      });
      return { ok: true, data: Array.from(map.values()) };
    }
    if (action === 'admin.getAuditLogs') {
      return { ok: true, data: snap.logUpdate || [] };
    }
    if (action === 'admin.exportBackup') {
      return { ok: true, data: { counts: archived.counts || {}, snapshot: snap } };
    }
    const allowedArchiveReads = [
      'auth.me', 'admin.listPeriods', 'admin.exportMultiPeriodBackup', 'admin.createPeriod',
      'linieritas.getMaster', 'rpl.getRubrik',
    ];
    if (!allowedArchiveReads.includes(action)) {
      return { ok: false, message: 'Anda sedang melihat Arsip Periode sebelumnya (Mode Lihat Saja). Kembali ke Periode Aktif untuk mengubah data.' };
    }
  }

  if (action === 'auth.me') {
    if (session.role !== 'admin' && String(session.epoch || '') !== String(db.sessionEpoch || '1')) {
      return {
        ok: false,
        code: 'SESSION_INVALIDATED',
        message: 'Terdapat perubahan terbaru dari Admin. Silakan masuk kembali.',
      };
    }
    if (session.role === 'user') {
      const p = db.peserta.find((x) => x.noAkun === session.userId);
      if (!p) return { ok: false, message: 'Peserta tidak ditemukan.' };
      if (syncPesertaLinearityGuard(db, p)) {
        writeDb(db);
      }
      return { ok: true, data: { role: 'user', user: mergeLaporDiriProfile(db, p), bootstrap: (await mockCall('public.bootstrap')).data } };
    }
    const s = db.staff.find((x) => x.staffId === session.userId) || session;
    return { ok: true, data: { role: session.role, user: s, bootstrap: (await mockCall('public.bootstrap')).data } };
  }

  if (action === 'auth.bypassInspect') {
    if (session.role !== 'admin' && session.role !== 'wali_kelas') {
      return { ok: false, message: 'Akses Bypass Preview hanya untuk Admin atau Wali Kelas.' };
    }
    const p = db.peserta.find((x) => x.noAkun === payload.noAkun);
    if (!p) return { ok: false, message: 'Peserta tidak ditemukan.' };
    if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && p.kelas !== session.kelasBinaan) {
      return { ok: false, message: 'Peserta bukan di kelas binaan Anda.' };
    }
    appendLog(db, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: p.noAkun,
      targetNama: p.nama,
      targetSheet: 'Data_Peserta',
      actionType: 'BYPASS_VIEW',
      summary: `Membuka Bypass Preview proses peserta ${p.nama}`,
      catatan: `Inspeksi proses peserta oleh ${session.role}`,
    });
    writeDb(db);
    return {
      ok: true,
      data: {
        peserta: p,
        laporDiri: db.laporDiri[p.noAkun] || null,
        rpl: db.rpl[p.noAkun] || null,
        praUkin: db.praUkin[p.noAkun] || {
          linkVideo: '', linkPerangkat: '', verifVideo: 'Belum Dinilai', verifPerangkat: 'Belum Dinilai', catatanVideo: '', catatanPerangkat: '',
        },
      },
    };
  }

  // Resolve target noAkun
  const targetAkun = session.role === 'user' ? session.userId : (payload.noAkun || '');

  // Lapor Diri
  if (action === 'laporDiri.get') {
    return { ok: true, data: db.laporDiri[targetAkun] || null };
  }

  if (action === 'laporDiri.uploadFile') {
    const p = db.peserta.find((x) => x.noAkun === targetAkun);
    if (p?.statusAktif === 'Non-Aktif') return { ok: false, message: 'Peserta berstatus Non-Aktif.' };
    return { ok: true, data: { url: fileToDataUrl(payload), fileName: payload.fileName } };
  }

  if (action === 'laporDiri.submit') {
    const p = db.peserta.find((x) => x.noAkun === targetAkun);
    if (p?.statusAktif === 'Non-Aktif') {
      return { ok: false, message: `Akses dikunci karena status Non-Aktif: ${p.catatanStatus}` };
    }
    const existing = db.laporDiri[targetAkun];
    const currentStatus = existing ? existing.revisiStatus : 0;
    if (existing && currentStatus >= 3) {
      return { ok: false, message: 'Maaf, batas maksimal revisi (3x) telah tercapai.' };
    }
    const newStatus = existing ? currentStatus + 1 : 0;
    const upperRegionPayload = {
      dom_prov: /^\d+$/.test(String(payload.dom_prov || '').trim()) ? String(payload.dom_prov).trim() : String(payload.dom_prov || '').trim().toUpperCase(),
      dom_prov_nama: String(payload.dom_prov_nama || payload.dom_prov || '').trim().toUpperCase(),
      dom_kab: /^\d+$/.test(String(payload.dom_kab || '').trim()) ? String(payload.dom_kab).trim() : String(payload.dom_kab || '').trim().toUpperCase(),
      dom_kab_nama: String(payload.dom_kab_nama || payload.dom_kab || '').trim().toUpperCase(),
      dom_kec: /^\d+$/.test(String(payload.dom_kec || '').trim()) ? String(payload.dom_kec).trim() : String(payload.dom_kec || '').trim().toUpperCase(),
      dom_kec_nama: String(payload.dom_kec_nama || payload.dom_kec || '').trim().toUpperCase(),
      dom_kel: /^\d+$/.test(String(payload.dom_kel || '').trim()) ? String(payload.dom_kel).trim() : String(payload.dom_kel || '').trim().toUpperCase(),
      dom_kel_nama: String(payload.dom_kel_nama || payload.dom_kel || '').trim().toUpperCase(),
      sat_prov: /^\d+$/.test(String(payload.sat_prov || '').trim()) ? String(payload.sat_prov).trim() : String(payload.sat_prov || '').trim().toUpperCase(),
      sat_prov_nama: String(payload.sat_prov_nama || payload.sat_prov || '').trim().toUpperCase(),
      sat_kab: /^\d+$/.test(String(payload.sat_kab || '').trim()) ? String(payload.sat_kab).trim() : String(payload.sat_kab || '').trim().toUpperCase(),
      sat_kab_nama: String(payload.sat_kab_nama || payload.sat_kab || '').trim().toUpperCase(),
      sat_kec: /^\d+$/.test(String(payload.sat_kec || '').trim()) ? String(payload.sat_kec).trim() : String(payload.sat_kec || '').trim().toUpperCase(),
      sat_kec_nama: String(payload.sat_kec_nama || payload.sat_kec || '').trim().toUpperCase(),
      sat_kel: /^\d+$/.test(String(payload.sat_kel || '').trim()) ? String(payload.sat_kel).trim() : String(payload.sat_kel || '').trim().toUpperCase(),
      sat_kel_nama: String(payload.sat_kel_nama || payload.sat_kel || '').trim().toUpperCase(),
    };
    db.laporDiri[targetAkun] = {
      ...(existing || {}),
      ...payload,
      ...upperRegionPayload,
      statusKawin: payload.statusKawin || payload.nikah || existing?.statusKawin || '',
      nikah: payload.nikah || payload.statusKawin || existing?.nikah || '',
      revisiStatus: newStatus,
      sisaRevisi: Math.max(0, 3 - newStatus),
      canRevisi: newStatus < 3,
      maxRevisi: 3,
    };
    if (p) {
      if (payload.satker_nama) p.instansi = payload.satker_nama;
      if (payload.emailPribadi) p.email = payload.emailPribadi;
      if (payload.whatsapp) p.telp = payload.whatsapp;
      if (payload.tempatlahir) p.tempatLahir = String(payload.tempatlahir).toUpperCase();
      if (payload.tempatlahir || payload.tanggallahir) {
        p.ttl = `${String(payload.tempatlahir || p.tempatLahir || '').toUpperCase()}, ${payload.tanggallahir || '-'}`;
      }
      if (payload.namaIjazahS1) p.namaIjazah = String(payload.namaIjazahS1).toUpperCase();
      if (upperRegionPayload.dom_prov_nama) p.provinsi = upperRegionPayload.dom_prov_nama;
      if (upperRegionPayload.dom_kab_nama) p.kabupaten = upperRegionPayload.dom_kab_nama;
      if (upperRegionPayload.sat_prov_nama) p.provinsiTugas = upperRegionPayload.sat_prov_nama;
      if (upperRegionPayload.sat_kab_nama) p.kabupatenTugas = upperRegionPayload.sat_kab_nama;
      if (String(payload.autoLinearityStatus || '').trim().toUpperCase() === 'TIDAK LINIER') {
        const autoReason = `Tidak Linier — ${String(payload.autoLinearityReason || '').trim() || 'Program Studi S1/D4 tidak linier dengan Bidang Studi PPG terdaftar.'}`;
        p.statusAktif = 'Non-Aktif';
        p.catatanStatus = autoReason;
        p.statusUpdatedAt = new Date().toISOString();
        p.statusUpdatedBy = 'Sistem Deteksi Otomatis';
      }
    }
    appendLog(db, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: targetAkun,
      targetNama: p?.nama || payload.namaLengkap,
      targetSheet: 'Data_Lapor_Diri',
      actionType: existing ? 'UPDATE' : 'CREATE',
      summary: existing ? `Melakukan revisi Lapor Diri ke-${newStatus}` : 'Mengirim isian awal Lapor Diri',
      beforeData: existing ? { revisiStatus: existing.revisiStatus, satker_nama: existing.satker_nama } : null,
      afterData: { revisiStatus: newStatus, satker_nama: payload.satker_nama },
    });
    writeDb(db);
    return {
      ok: true,
      data: {
        success: true,
        message: existing ? `Sukses! Data diperbarui (Revisi ke-${newStatus}).` : 'Sukses! Data berhasil dikirim (Isian Awal).',
        status: newStatus,
        sisaRevisi: Math.max(0, 3 - newStatus),
        canRevisi: newStatus < 3,
        isRevisi: Boolean(existing),
        maxRevisi: 3,
      },
    };
  }

  // RPL
  if (action === 'rpl.get') {
    const raw = db.rpl[targetAkun] || null;
    if (!raw) return { ok: true, data: null };
    if (session.role === 'user') {
      // Hasil penilaian tidak terlihat di peserta
      const { verifStatus: _vs, catatanVerifikator: _cv, assessment: _as, ...safeUserRpl } = raw;
      return { ok: true, data: { ...safeUserRpl, verifStatus: 'Terkirim', catatanVerifikator: '' } };
    }
    return { ok: true, data: raw };
  }

  if (action === 'rpl.submit') {
    const p = db.peserta.find((x) => x.noAkun === targetAkun);
    if (p?.statusAktif === 'Non-Aktif') {
      return { ok: false, message: `Akses dikunci karena status Non-Aktif: ${p.catatanStatus}` };
    }
    const requireLapor = String(db.settings?.rplRequireLaporDiri ?? 'Ya') !== 'Tidak';
    if (session.role === 'user' && requireLapor && !db.laporDiri[targetAkun]) {
      return {
        ok: false,
        message:
          db.settings?.rplLockMessage ||
          'Anda wajib menyelesaikan Lapor Diri terlebih dahulu sebelum mengisi RPL.',
      };
    }
    const existing = db.rpl[targetAkun];
    const currentStatus = existing ? existing.revisiStatus : 0;
    if (existing && currentStatus >= 3) {
      return { ok: false, message: 'Batas maksimal revisi RPL (3x) telah tercapai.' };
    }
    const newStatus = existing ? currentStatus + 1 : 0;
    db.rpl[targetAkun] = {
      pedagogik: payload.pedagogik,
      perangkat: payload.perangkat,
      profesional: payload.profesional,
      administrasi: payload.administrasi,
      inovasi: payload.inovasi,
      revisiStatus: newStatus,
      sisaRevisi: Math.max(0, 3 - newStatus),
      canRevisi: newStatus < 3,
      maxRevisi: 3,
      verifStatus: existing?.verifStatus || 'Menunggu Verifikasi',
      catatanVerifikator: existing?.catatanVerifikator || '',
    };
    appendLog(db, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: targetAkun,
      targetNama: p?.nama || payload.namaLengkap,
      targetSheet: 'Data_RPL',
      actionType: existing ? 'UPDATE' : 'CREATE',
      summary: existing ? `Melakukan revisi RPL ke-${newStatus}` : 'Mengirim isian awal RPL',
      beforeData: existing || null,
      afterData: db.rpl[targetAkun],
    });
    writeDb(db);
    return {
      ok: true,
      data: {
        status: 'SUCCESS',
        message: existing ? `DATA BERHASIL DIPERBARUI! (Revisi ke-${newStatus})` : 'DATA BERHASIL DISIMPAN!',
        revisiStatus: newStatus,
        sisaRevisi: Math.max(0, 3 - newStatus),
        canRevisi: newStatus < 3,
        isRevisi: Boolean(existing),
        maxRevisi: 3,
      },
    };
  }

  // Pra UKIN
  if (action === 'praUkin.get') {
    return {
      ok: true,
      data: db.praUkin[targetAkun] || {
        linkVideo: '', linkPerangkat: '', verifVideo: 'Belum Dinilai', verifPerangkat: 'Belum Dinilai', catatanVideo: '', catatanPerangkat: '',
      },
    };
  }

  if (action === 'praUkin.updateLinks') {
    const p = db.peserta.find((x) => x.noAkun === targetAkun);
    if (p?.statusAktif === 'Non-Aktif') return { ok: false, message: 'Akun peserta Non-Aktif.' };
    const existing = db.praUkin[targetAkun] || {
      linkVideo: '', linkPerangkat: '', verifVideo: 'Belum Dinilai', verifPerangkat: 'Belum Dinilai', catatanVideo: '', catatanPerangkat: '',
    };
    const next = {
      ...existing,
      linkVideo: existing.verifVideo === 'Sesuai' ? existing.linkVideo : payload.videoUrl,
      linkPerangkat: existing.verifPerangkat === 'Sesuai' ? existing.linkPerangkat : payload.perangkatUrl,
    };
    db.praUkin[targetAkun] = next;
    appendLog(db, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: targetAkun,
      targetNama: p?.nama || '',
      targetSheet: 'Data_Pra_UKIN',
      actionType: existing.linkVideo ? 'UPDATE' : 'CREATE',
      summary: 'Memperbarui link Video & Perangkat Pra UKIN',
      beforeData: { linkVideo: existing.linkVideo, linkPerangkat: existing.linkPerangkat },
      afterData: { linkVideo: next.linkVideo, linkPerangkat: next.linkPerangkat },
    });
    writeDb(db);
    return { ok: true, data: { message: 'Data UKIN berhasil disimpan!', praUkin: next } };
  }

  if (action === 'praUkin.verify') {
    if (session.role !== 'admin' && !hasPermission(session, 'verifikasi_pra_ukin')) {
      return { ok: false, message: 'Akses ditolak. Diperlukan izin Verifikasi Pra UKIN.' };
    }
    const p = db.peserta.find((x) => x.noAkun === payload.noAkun);
    const existing = db.praUkin[payload.noAkun] || {
      linkVideo: '', linkPerangkat: '', verifVideo: 'Belum Dinilai', verifPerangkat: 'Belum Dinilai', catatanVideo: '', catatanPerangkat: '',
    };
    const next = {
      ...existing,
      verifVideo: payload.verifVideo,
      verifPerangkat: payload.verifPerangkat,
      catatanVideo: payload.catatanVideo || '',
      catatanPerangkat: payload.catatanPerangkat || '',
      verifikator: session.nama,
    };
    db.praUkin[payload.noAkun] = next;
    appendLog(db, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: payload.noAkun,
      targetNama: p?.nama || '',
      targetSheet: 'Data_Pra_UKIN',
      actionType: 'VERIFIKASI',
      summary: `Verifikasi Pra UKIN (${next.verifVideo} / ${next.verifPerangkat})`,
      beforeData: { verifVideo: existing.verifVideo, verifPerangkat: existing.verifPerangkat },
      afterData: { verifVideo: next.verifVideo, verifPerangkat: next.verifPerangkat },
      catatan: `Video: ${next.catatanVideo || '-'} | Perangkat: ${next.catatanPerangkat || '-'}`,
    });
    writeDb(db);
    return { ok: true, data: next };
  }

  // Admin & Wali Kelas endpoints
  if (action === 'admin.getMonitoring') {
    if (session.role !== 'admin' && session.role !== 'wali_kelas' && !hasPermission(session, 'lihat_monitoring')) {
      return { ok: false, message: 'Akses ditolak.' };
    }
    const currentVersion = String(db.__version || '1');
    if (payload?.knownVersion && String(payload.knownVersion) === currentVersion) {
      return { ok: true, data: { unchanged: true, version: currentVersion } };
    }
    const list = db.peserta
      .filter((p) => {
        if (session.role === 'admin') return true;
        if (session.role === 'wali_kelas') return session.kelasBinaan === 'ALL' || p.kelas === session.kelasBinaan;
        if (session.role === 'verifikator') {
          const matchPlot =
            p.verifikatorUkin === session.userId ||
            p.verifikatorLinieritas === session.userId ||
            p.verifikatorRpl === session.userId;
          const matchKelas = session.kelasBinaan === 'ALL' || (session.kelasBinaan && p.kelas === session.kelasBinaan);
          return matchPlot || matchKelas;
        }
        return false;
      })
      .map((p) => {
        const laporRaw = db.laporDiri[p.noAkun];
        const rplRaw = db.rpl[p.noAkun];
        const merged = laporRaw ? mergeLaporDiriProfile(db, p) : p;
        return {
          ...merged,
          laporDiri: laporRaw
            ? {
                ...laporRaw,
                filled: true,
                revisiStatus: laporRaw.revisiStatus ?? 0,
                statusKawin: laporRaw.statusKawin || laporRaw.nikah || '',
                nikah: laporRaw.nikah || laporRaw.statusKawin || '',
                jenjangPendidikan: laporRaw.jenjangPendidikan || 'S1',
                jenisPt: laporRaw.jenisPt || 'Umum',
                recommendedBidang: laporRaw.recommendedBidang || '',
                autoLinearity: evaluateLinearity(
                  {
                    bidangStudi: p.mapel,
                    jenjang: laporRaw.jenjangPendidikan || 'S1',
                    prodiS1: laporRaw.s1Prodi,
                    prodiS2: laporRaw.s2Prodi,
                    tmtPendidik: laporRaw.tmtMengajar,
                    jenisPt: laporRaw.jenisPt || 'Umum',
                    ptName: laporRaw.s1Univ,
                  },
                  db.linieritasMaster || DEFAULT_LINEARITY_MASTER
                ),
              }
            : { filled: false, revisiStatus: 0 },
          rpl: rplRaw
            ? {
                filled: true,
                revisiStatus: rplRaw.revisiStatus,
                pedagogik: rplRaw.pedagogik,
                perangkat: rplRaw.perangkat,
                profesional: rplRaw.profesional,
                administrasi: rplRaw.administrasi,
                inovasi: rplRaw.inovasi,
                verifStatus: rplRaw.verifStatus || 'Menunggu Verifikasi',
                catatanVerifikator: rplRaw.catatanVerifikator || '',
                assessment: db.rplScores?.[p.noAkun] || null,
              }
            : { filled: false, revisiStatus: 0 },
          praUkin: db.praUkin[p.noAkun] || {
            linkVideo: '', linkPerangkat: '', verifVideo: 'Belum Dinilai', verifPerangkat: 'Belum Dinilai', catatanVideo: '', catatanPerangkat: '',
          },
        };
      });
    return {
      ok: true,
      data: {
        unchanged: false,
        version: currentVersion,
        peserta: list,
        moduls: [...db.moduls].sort((a, b) => a.urutan - b.urutan),
        settings: db.settings,
        staff: session.role === 'admin' ? db.staff.map(({ password, ...rest }) => rest) : [],
      },
    };
  }

  if (action === 'admin.plotVerifikator') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const p = db.peserta.find((x) => x.noAkun === payload.noAkun);
    if (!p) return { ok: false, message: 'Peserta tidak ditemukan.' };
    const field = payload.type === 'ukin' ? 'verifikatorUkin' : payload.type === 'rpl' ? 'verifikatorRpl' : 'verifikatorLinieritas';
    const prev = p[field] || '';
    p[field] = payload.staffId || '';
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: p.noAkun, targetNama: p.nama,
      targetSheet: 'Data_Peserta', actionType: 'PLOTTING_VERIFIKATOR',
      summary: `Plotting ${payload.type}: ${p[field] || 'Belum Diplot'}`,
      beforeData: { [field]: prev }, afterData: { [field]: p[field] },
    });
    writeDb(db);
    return { ok: true };
  }

  const normalizeMockRubrik = (raw) => {
    const defSubs = ['Keterbukaan (Aksesibilitas Dokumen)', 'Kelengkapan Dokumen', 'Kualitas dan Kesesuaian Dokumen'];
    const base = raw && typeof raw === 'object' ? raw : INITIAL_DB.rplRubrik;
    const lptkMode = base.lptkMode === 'tabel_bersama' ? 'tabel_bersama' : 'per_komponen';
    const sharedTable = base.sharedTable && Array.isArray(base.sharedTable.columns) && Array.isArray(base.sharedTable.rows)
      ? base.sharedTable
      : INITIAL_DB.rplRubrik.sharedTable;
    const sharedLabels = sharedTable.rows.map((r) => String(r.label || '').trim()).filter(Boolean);
    return {
      ...base,
      lptkMode,
      sharedTable,
      isFixed: Boolean(base.isFixed),
      fixedAt: String(base.fixedAt || ''),
      fixedVersion: Number(base.fixedVersion || 0),
      komponen: (Array.isArray(base.komponen) && base.komponen.length ? base.komponen : INITIAL_DB.rplRubrik.komponen).map((c) => ({
        ...c,
        subIndikator: lptkMode === 'tabel_bersama' && sharedLabels.length
          ? [...sharedLabels]
          : Array.isArray(c.subIndikator) && c.subIndikator.length
          ? c.subIndikator.map((s) => String(s || '').trim()).filter(Boolean)
          : [...defSubs],
      })),
    };
  };

  if (action === 'rpl.getRubrik') {
    return { ok: true, data: normalizeMockRubrik(db.rplRubrik || INITIAL_DB.rplRubrik) };
  }

  if (action === 'admin.saveRplRubrik') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const prev = normalizeMockRubrik(db.rplRubrik || INITIAL_DB.rplRubrik);
    const next = normalizeMockRubrik(payload.rubrik || prev);
    let clearedScores = 0;

    if (payload.action === 'fix') {
      next.isFixed = true;
      next.fixedAt = new Date().toISOString();
      next.fixedVersion = Number(prev.fixedVersion || 0) + 1;
      if (payload.clearScores) {
        clearedScores = Object.keys(db.rplScores || {}).length;
        db.rplScores = {};
        Object.keys(db.rpl || {}).forEach((ak) => {
          if (db.rpl[ak]) {
            db.rpl[ak].verifStatus = 'Menunggu Verifikasi';
            db.rpl[ak].catatanVerifikator = '';
          }
        });
      }
    } else if (prev.isFixed) {
      clearedScores = Object.keys(db.rplScores || {}).length;
      db.rplScores = {};
      Object.keys(db.rpl || {}).forEach((ak) => {
        if (db.rpl[ak]) {
          db.rpl[ak].verifStatus = 'Menunggu Verifikasi';
          db.rpl[ak].catatanVerifikator = '';
        }
      });
      next.isFixed = false;
      next.fixedAt = '';
      next.fixedVersion = Number(prev.fixedVersion || 0);
    }

    db.rplRubrik = next;
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: payload.action === 'fix' ? 'System_Settings' : clearedScores > 0 ? 'Nilai_RPL' : 'System_Settings',
      actionType: payload.action === 'fix' ? 'RPL_RUBRIK_FIXED' : clearedScores > 0 ? 'RPL_RUBRIK_RESET_SCORES' : 'RUBRIK_RPL_UPDATE',
      summary: payload.action === 'fix'
        ? `Fixasi Rubrik RPL versi ${next.fixedVersion} (${next.komponen.length} komponen)`
        : clearedScores > 0
        ? `Rubrik RPL diubah setelah fixasi — ${clearedScores} nilai RPL dikosongkan otomatis`
        : `Memperbarui rubrik & redaksi nilai RPL (${next.komponen.length} komponen)`,
      beforeData: prev, afterData: db.rplRubrik,
    });
    writeDb(db);
    return { ok: true, data: db.rplRubrik, meta: { clearedScores } };
  }

  if (action === 'rpl.importScoresBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rub = normalizeMockRubrik(db.rplRubrik || INITIAL_DB.rplRubrik);
    if (!rub.isFixed) {
      return { ok: false, message: 'Rubrik RPL belum difiksasi. Silakan fixasi rubrik terlebih dahulu di menu Rubrik & Redaksi Nilai.' };
    }
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    if (!rows.length) return { ok: false, message: 'Tidak ada baris nilai RPL.' };
    if (!db.rplScores) db.rplScores = {};
    const comps = rub.komponen || [];
    const totalComps = comps.length || 5;
    let inserted = 0; let updated = 0; let skipped = 0;
    const staffById = new Map();
    db.staff.forEach((s) => { if (s.staffId) staffById.set(String(s.staffId).toLowerCase(), s); });
    const nowIso = new Date().toISOString();

    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      if (!noAkun) { skipped++; return; }
      const p = db.peserta.find((x) => x.noAkun === noAkun);
      if (p && p.statusAktif === 'Non-Aktif') { skipped++; return; }
      const rawScores = item.scores && typeof item.scores === 'object' ? item.scores : {};
      const cleanScores = {};
      let assessedCount = 0;
      let scoreSum = 0;
      comps.forEach((c) => {
        const entry = rawScores[c.key];
        if (!entry || typeof entry !== 'object') return;
        const subOut = {};
        let subSum = 0;
        let subCnt = 0;
        if (entry.subScores && typeof entry.subScores === 'object') {
          Object.entries(entry.subScores).forEach(([sk, rv]) => {
            if (rv !== '' && rv !== null && rv !== undefined && Number.isFinite(Number(rv))) {
              const num = Math.max(0, Math.min(100, Number(rv)));
              subOut[sk] = num;
              subSum += num;
              subCnt++;
            }
          });
        }
        let compNilai = '';
        if (subCnt > 0) compNilai = Number((subSum / subCnt).toFixed(2));
        else if (entry.nilai !== '' && entry.nilai !== null && entry.nilai !== undefined && Number.isFinite(Number(entry.nilai))) {
          compNilai = Math.max(0, Math.min(100, Number(entry.nilai)));
        }
        if (compNilai !== '') {
          assessedCount++;
          scoreSum += Number(compNilai);
          cleanScores[c.key] = { nilai: compNilai, label: subCnt > 0 ? 'Rubrik Massal' : 'Input Massal', subScores: subOut, catatan: String(entry.catatan || '') };
        }
      });
      if (assessedCount === 0) { skipped++; return; }
      const pct = Math.min(100, Math.round((assessedCount / totalComps) * 100));
      const rataRata = Number((scoreSum / assessedCount).toFixed(2));
      const stKey = String(item.staffId || item.idPenilai || '').trim().toLowerCase();
      const matchedStaff = stKey ? staffById.get(stKey) : null;
      const existed = Boolean(db.rplScores[noAkun]);
      db.rplScores[noAkun] = {
        scores: cleanScores,
        rataRata,
        catatanAkhir: item.catatanAkhir || '',
        assessedBy: matchedStaff ? `${matchedStaff.nama} (${matchedStaff.staffId})` : (item.staffId || session.nama),
        assessedAt: nowIso,
      };
      if (db.rpl[noAkun]) {
        db.rpl[noAkun].verifStatus = assessedCount >= totalComps
          ? `Sudah Dinilai (${rataRata.toFixed(1)})`
          : `Proses (${assessedCount}/${totalComps} • ${pct}%)`;
      }
      if (matchedStaff && p) p.verifikatorRpl = matchedStaff.staffId;
      if (existed) updated++; else inserted++;
    });

    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Nilai_RPL', actionType: 'RPL_SCORES_IMPORT_BATCH',
      summary: `Input Massal Penilaian RPL: ${inserted} baru, ${updated} diperbarui, ${skipped} dilewati`,
      afterData: { inserted, updated, skipped },
    });
    writeDb(db);
    return { ok: true, data: { inserted, updated, skipped } };
  }

  if (action === 'rpl.getRubrikPusat') {
    const defPusat = INITIAL_DB.rplRubrikPusat;
    return { ok: true, data: db.rplRubrikPusat ? { ...defPusat, ...db.rplRubrikPusat } : structuredClone(defPusat) };
  }

  if (action === 'admin.saveRplRubrikPusat') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const prev = db.rplRubrikPusat ? { ...INITIAL_DB.rplRubrikPusat, ...db.rplRubrikPusat } : structuredClone(INITIAL_DB.rplRubrikPusat);
    const next = structuredClone(payload.rubrik || prev);
    let clearedScores = 0;
    if (payload.action === 'fix') {
      const validCols = (next.columns || []).filter((c) => String(c.skor || '').trim() !== '' && Number.isFinite(Number(c.skor)));
      if (!validCols.length) {
        return { ok: false, message: 'Isi minimal 1 nilai Skor bulat pada kolom rubrik sebelum memfixasi.' };
      }
      next.isFixed = true;
      next.fixedAt = new Date().toISOString();
      next.fixedVersion = Number(prev.fixedVersion || 0) + 1;
      if (payload.clearScores) {
        clearedScores = Object.keys(db.rplScoresPusat || {}).length;
        db.rplScoresPusat = {};
      }
    } else if (prev.isFixed) {
      clearedScores = Object.keys(db.rplScoresPusat || {}).length;
      db.rplScoresPusat = {};
      next.isFixed = false;
      next.fixedAt = '';
      next.fixedVersion = Number(prev.fixedVersion || 0);
    }
    db.rplRubrikPusat = next;
    writeDb(db);
    return { ok: true, data: db.rplRubrikPusat, meta: { clearedScores } };
  }

  if (action === 'rpl.listPusatScores') {
    if (session.role !== 'admin' && !hasPermission(session, 'penilaian_rpl')) return { ok: false, message: 'Akses ditolak.' };
    return { ok: true, data: db.rplScoresPusat || {} };
  }

  if (action === 'rpl.importScoresPusatBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rubP = db.rplRubrikPusat || INITIAL_DB.rplRubrikPusat;
    if (!rubP.isFixed) return { ok: false, message: 'Rubrik RPL (Pusat) belum difiksasi.' };
    if (!db.rplScoresPusat) db.rplScoresPusat = {};
    const rowsIn = Array.isArray(payload.rows) ? payload.rows : [];
    const bobotBySkor = {};
    (rubP.columns || []).forEach((c) => {
      if (String(c.skor || '').trim() !== '' && Number.isFinite(Number(c.skor))) {
        bobotBySkor[String(Math.round(Number(c.skor)))] = Number(String(c.bobot || '').replace(',', '.'));
      }
    });
    let inserted = 0; let updated = 0; let skipped = 0;
    const nowIso = new Date().toISOString();
    rowsIn.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      if (!noAkun) { skipped++; return; }
      const p = db.peserta.find((x) => x.noAkun === noAkun);
      if (p && p.statusAktif === 'Non-Aktif') { skipped++; return; }
      const cleanScores = {};
      let cnt = 0; let sumSkor = 0; let sumBobot = 0; let bCnt = 0;
      (rubP.rows || []).forEach((rd) => {
        const entry = item.scores?.[rd.key];
        if (!entry || entry.nilai === '' || entry.nilai === null || entry.nilai === undefined || !Number.isFinite(Number(entry.nilai))) return;
        const skorNum = Math.round(Number(entry.nilai));
        const bVal = bobotBySkor[String(skorNum)];
        cleanScores[rd.key] = { nilai: skorNum, bobot: Number.isFinite(bVal) ? bVal : '', catatan: entry.catatan || '' };
        cnt++; sumSkor += skorNum;
        if (Number.isFinite(bVal)) { sumBobot += bVal; bCnt++; }
      });
      if (cnt === 0) { skipped++; return; }
      const existed = Boolean(db.rplScoresPusat[noAkun]);
      db.rplScoresPusat[noAkun] = {
        scores: cleanScores,
        rataRata: Number((sumSkor / cnt).toFixed(2)),
        bobotRataRata: bCnt > 0 ? Number((sumBobot / bCnt).toFixed(2)) : 0,
        catatanAkhir: item.catatanAkhir || '',
        assessedBy: item.staffId || session.nama,
        assessedAt: nowIso,
      };
      if (item.staffId && p) p.verifikatorRpl = item.staffId;
      if (existed) updated++; else inserted++;
    });
    writeDb(db);
    return { ok: true, data: { inserted, updated, skipped } };
  }

  if (action === 'rpl.listForAssessor') {
    if (session.role !== 'admin' && !hasPermission(session, 'penilaian_rpl')) {
      return { ok: false, message: 'Akses ditolak. Diperlukan izin Penilaian RPL dari Admin.' };
    }
    const rType = String(payload?.rubrikType || db.settings?.rplActiveRubrikType || 'lptk').toLowerCase();
    const scoreStore = rType === 'pusat' ? (db.rplScoresPusat || {}) : (db.rplScores || {});
    const list = db.peserta
      .filter((p) => db.rpl[p.noAkun])
      .filter((p) => session.role === 'admin' || p.verifikatorRpl === session.userId)
      .map((p) => ({
        noAkun: p.noAkun,
        nim: p.nim,
        nama: p.nama,
        namaLaporDiri: db.laporDiri?.[p.noAkun]?.namaLengkap || p.nama,
        mapel: p.mapel,
        kelas: p.kelas,
        verifikatorRpl: p.verifikatorRpl || '',
        rpl: db.rpl[p.noAkun],
        assessment: scoreStore[p.noAkun] || null,
      }));
    return { ok: true, data: list };
  }

  if (action === 'rpl.saveAssessment') {
    if (session.role !== 'admin' && !hasPermission(session, 'penilaian_rpl')) {
      return { ok: false, message: 'Akses ditolak. Diperlukan izin Penilaian RPL.' };
    }
    const p = db.peserta.find((x) => x.noAkun === payload.noAkun);
    if (!p || !db.rpl[payload.noAkun]) return { ok: false, message: 'Data RPL peserta tidak ditemukan.' };
    if (session.role !== 'admin' && p.verifikatorRpl !== session.userId) {
      return { ok: false, message: 'Peserta ini bukan bagian plot Penilaian RPL Anda.' };
    }
    const rType = String(payload?.rubrikType || db.settings?.rplActiveRubrikType || 'lptk').toLowerCase();
    if (rType === 'pusat') {
      if (!db.rplScoresPusat) db.rplScoresPusat = {};
      const rubP = db.rplRubrikPusat || INITIAL_DB.rplRubrikPusat;
      let cnt = 0; let sumSkor = 0; let sumBobot = 0; let bCnt = 0;
      const cleanScores = {};
      (rubP.rows || []).forEach((rd) => {
        const entry = payload.scores?.[rd.key];
        if (!entry || entry.nilai === '' || entry.nilai === null || entry.nilai === undefined || !Number.isFinite(Number(entry.nilai))) return;
        const skorNum = Math.round(Number(entry.nilai));
        const bVal = Number(String(entry.bobot ?? '').replace(',', '.'));
        cleanScores[rd.key] = { nilai: skorNum, bobot: Number.isFinite(bVal) ? bVal : '', colId: entry.colId || '', catatan: entry.catatan || '' };
        cnt++; sumSkor += skorNum;
        if (Number.isFinite(bVal)) { sumBobot += bVal; bCnt++; }
      });
      const rec = {
        scores: cleanScores,
        rataRata: cnt > 0 ? Number((sumSkor / cnt).toFixed(2)) : 0,
        bobotRataRata: bCnt > 0 ? Number((sumBobot / bCnt).toFixed(2)) : 0,
        catatanAkhir: payload.catatanAkhir || '',
        assessedBy: session.nama,
        assessedAt: new Date().toISOString(),
      };
      db.rplScoresPusat[payload.noAkun] = rec;
      writeDb(db);
      return { ok: true, data: rec };
    }
    if (!db.rplScores) db.rplScores = {};
    const prev = db.rplScores[payload.noAkun] || null;
    const comps = db.rplRubrik?.komponen?.length ? db.rplRubrik.komponen : INITIAL_DB.rplRubrik.komponen;
    const totalComps = comps.length || 5;
    const scoresObj = payload.scores || {};
    let assessedCount = 0;
    let scoreSum = 0;
    comps.forEach((c) => {
      const entry = scoresObj[c.key];
      let v = entry?.nilai;
      if (entry?.subScores && typeof entry.subScores === 'object') {
        const subNums = Object.values(entry.subScores)
          .filter((sv) => sv !== '' && sv !== null && sv !== undefined && Number.isFinite(Number(sv)))
          .map((sv) => Number(sv));
        if (subNums.length > 0) {
          v = Number((subNums.reduce((a, b) => a + b, 0) / subNums.length).toFixed(2));
          entry.nilai = v;
        }
      }
      if (v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v))) {
        assessedCount++;
        scoreSum += Number(v);
      }
    });
    const pct = totalComps > 0 ? Math.min(100, Math.round((assessedCount / totalComps) * 100)) : 0;
    const rataRata = assessedCount > 0 ? Number((scoreSum / assessedCount).toFixed(2)) : Number(payload.rataRata || 0);
    db.rplScores[payload.noAkun] = {
      scores: scoresObj,
      rataRata,
      catatanAkhir: payload.catatanAkhir || '',
      assessedBy: session.nama,
      assessedAt: new Date().toISOString(),
    };
    db.rpl[payload.noAkun].verifStatus =
      assessedCount === 0
        ? 'Menunggu Verifikasi'
        : assessedCount < totalComps
        ? `Proses (${assessedCount}/${totalComps} • ${pct}%)`
        : `Sudah Dinilai (${rataRata.toFixed(1)})`;
    db.rpl[payload.noAkun].catatanVerifikator = payload.catatanAkhir || '';
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: p.noAkun, targetNama: p.nama,
      targetSheet: 'Nilai_RPL', actionType: 'PENILAIAN_RPL',
      summary: `Simpan Nilai RPL ${assessedCount}/${totalComps} (${pct}%, Rata-rata: ${rataRata.toFixed(1)})`,
      beforeData: prev, afterData: db.rplScores[payload.noAkun],
      catatan: payload.catatanAkhir || '',
    });
    writeDb(db);
    return { ok: true, data: db.rplScores[payload.noAkun] };
  }

  if (action === 'admin.verifyRpl') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const r = db.rpl[payload.noAkun];
    if (!r) return { ok: false, message: 'Peserta belum mengisi RPL.' };
    const prev = { verifStatus: r.verifStatus, catatanVerifikator: r.catatanVerifikator };
    r.verifStatus = payload.verifStatus || 'Menunggu Verifikasi';
    r.catatanVerifikator = payload.catatanVerifikator || '';
    const p = db.peserta.find((x) => x.noAkun === payload.noAkun);
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: payload.noAkun, targetNama: p?.nama || payload.noAkun,
      targetSheet: 'Data_RPL', actionType: 'VERIFIKASI',
      summary: `Verifikasi RPL: ${r.verifStatus}`,
      beforeData: prev, afterData: { verifStatus: r.verifStatus, catatanVerifikator: r.catatanVerifikator },
    });
    writeDb(db);
    return { ok: true };
  }

  if (action === 'admin.uploadStatusBuktiFile') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    if (!payload?.data) return { ok: false, message: 'File bukti tidak valid.' };
    return { ok: true, data: { url: fileToDataUrl(payload), fileName: payload.fileName || 'bukti.pdf' } };
  }

  if (action === 'admin.updatePesertaStatus') {
    if (session.role !== 'admin') return { ok: false, message: 'Perubahan status keaktifan peserta hanya diperbolehkan untuk Admin.' };
    const idx = db.peserta.findIndex((p) => p.noAkun === payload.noAkun);
    if (idx === -1) return { ok: false, message: 'Peserta tidak ditemukan.' };
    const prev = db.peserta[idx];
    const hasFile = Boolean(payload.buktiFile?.data);
    const linkVal = String(payload.buktiLink || '').trim();
    const hasLink = /^https?:\/\//i.test(linkVal) || linkVal.startsWith('data:');
    if (!payload.catatan?.trim() || (!hasFile && !hasLink)) {
      return { ok: false, message: 'Catatan dan bukti (upload file atau link URL) wajib diisi!' };
    }
    const buktiUrl = hasFile ? fileToDataUrl(payload.buktiFile) : linkVal;
    const updated = {
      ...prev,
      statusAktif: payload.statusAktif,
      catatanStatus: payload.catatan.trim(),
      linkBuktiStatus: buktiUrl,
      statusUpdatedAt: new Date().toISOString(),
      statusUpdatedBy: session.nama,
    };
    db.peserta[idx] = updated;
    appendLog(db, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetNoAkun: prev.noAkun,
      targetNama: prev.nama,
      targetSheet: 'Data_Peserta',
      actionType: 'STATUS_CHANGE',
      summary: `Ubah status peserta: ${prev.statusAktif} -> ${updated.statusAktif}`,
      beforeData: { statusAktif: prev.statusAktif, catatanStatus: prev.catatanStatus },
      afterData: { statusAktif: updated.statusAktif, catatanStatus: updated.catatanStatus, linkBuktiStatus: buktiUrl },
      catatan: updated.catatanStatus,
      buktiUrl: hasFile ? `[File: ${payload.buktiFile.fileName}]` : buktiUrl,
    });
    writeDb(db);
    return { ok: true, data: updated };
  }

  if (action === 'admin.importStatusPesertaBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    if (!rows.length) return { ok: false, message: 'Tidak ada baris perubahan status.' };
    let updated = 0;
    let skipped = 0;
    const nowIso = new Date().toISOString();
    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      const p = db.peserta.find((x) => x.noAkun === noAkun);
      const newStatus = item.statusAktif === 'Non-Aktif' ? 'Non-Aktif' : item.statusAktif === 'Aktif' ? 'Aktif' : '';
      const catatan = String(item.catatan || '').trim();
      const linkBukti = String(item.linkBuktiStatus || '').trim();
      if (!p || !newStatus || !catatan || !linkBukti) {
        skipped++;
        return;
      }
      p.statusAktif = newStatus;
      p.catatanStatus = catatan;
      p.linkBuktiStatus = linkBukti;
      p.statusUpdatedAt = nowIso;
      p.statusUpdatedBy = session.nama;
      updated++;
    });
    appendLog(db, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: 'Data_Peserta',
      actionType: 'STATUS_BATCH_IMPORT',
      summary: `Import Batch Status Keaktifan: ${updated} diperbarui${skipped ? `, ${skipped} dilewati` : ''}`,
      afterData: { updated, skipped },
    });
    writeDb(db);
    return { ok: true, data: { inserted: 0, updated, skipped } };
  }

  if (action === 'admin.upsertPeserta') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const cleanAkun = String(payload.noAkun || '').trim();
    const idx = db.peserta.findIndex((p) => String(p.noAkun || '').trim() === cleanAkun);
    if (payload.isNew && idx !== -1) {
      return { ok: false, message: `Nomor Akun "${cleanAkun}" sudah terdaftar di database! Tidak dapat membuat data ganda.` };
    }
    if (idx !== -1) {
      const prev = db.peserta[idx];
      // Bidang studi (mapel) bersifat permanen & tidak boleh diubah saat edit
      const { mapel: _ignoredMapel, ...restPayload } = payload;
      db.peserta[idx] = { ...prev, ...restPayload, mapel: prev.mapel };
      appendLog(db, {
        actorRole: session.role, actorId: session.userId, actorName: session.nama,
        targetNoAkun: payload.noAkun, targetNama: payload.nama, targetSheet: 'Data_Peserta',
        actionType: 'UPDATE', summary: 'Memperbarui data master peserta',
        beforeData: { nama: prev.nama, kelas: prev.kelas, instansi: prev.instansi },
        afterData: { nama: payload.nama, kelas: payload.kelas, instansi: payload.instansi },
      });
    } else {
      const newPeserta = {
        noAkun: payload.noAkun,
        nik: payload.nik || payload.noAkun,
        nim: payload.nim || payload.noAkun,
        nama: payload.nama,
        jk: payload.jk || 'Laki-laki',
        instansi: payload.instansi || '-',
        mapel: payload.mapel || 'Pendidikan Agama Islam',
        email: payload.email || '-',
        telp: payload.telp || '-',
        tempatLahir: payload.tempatLahir || 'JAKARTA',
        ttl: payload.ttl || 'JAKARTA, 01 Januari 1995',
        kelas: payload.kelas || 'PAI-A',
        statusAktif: 'Aktif',
        catatanStatus: 'Peserta baru ditambahkan oleh Admin',
        linkBuktiStatus: '',
        statusUpdatedAt: new Date().toISOString(),
        statusUpdatedBy: session.nama,
      };
      db.peserta.push(newPeserta);
      appendLog(db, {
        actorRole: session.role, actorId: session.userId, actorName: session.nama,
        targetNoAkun: newPeserta.noAkun, targetNama: newPeserta.nama, targetSheet: 'Data_Peserta',
        actionType: 'CREATE', summary: 'Menambahkan peserta baru ke master',
        afterData: { noAkun: newPeserta.noAkun, nama: newPeserta.nama, kelas: newPeserta.kelas },
      });
    }
    writeDb(db);
    return { ok: true };
  }

  if (action === 'admin.upsertModulConfig') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const idx = db.moduls.findIndex((m) => m.moduleKey === payload.moduleKey);
    const prev = idx !== -1 ? db.moduls[idx] : null;
    if (idx !== -1) {
      db.moduls[idx] = {
        ...db.moduls[idx],
        ...payload,
        targetRole: payload.targetRole || db.moduls[idx].targetRole || 'peserta',
      };
    } else {
      db.moduls.push({
        ...payload,
        targetRole: payload.targetRole || 'peserta',
        urutan: Number(payload.urutan || db.moduls.length + 1),
      });
    }
    if (payload.moduleKey === 'distribusi-serdik') {
      db.settings = {
        ...db.settings,
        Serdik_Dist_Form_Open: payload.statusLayanan === 'Tutup' ? 'TUTUP' : 'BUKA',
        ...(payload.pesanTutup !== undefined && String(payload.pesanTutup).trim()
          ? { Serdik_Dist_Closed_Msg: String(payload.pesanTutup).trim() }
          : {}),
      };
    }
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Modul_Config', actionType: 'CONFIG_CHANGE',
      summary: `${prev ? 'Mengubah' : 'Menambah'} modul: ${payload.namaMenu}`,
      beforeData: prev ? { statusLayanan: prev.statusLayanan, visibilitas: prev.visibilitas } : null,
      afterData: { statusLayanan: payload.statusLayanan, visibilitas: payload.visibilitas },
    });
    writeDb(db);
    return { ok: true, data: [...db.moduls].sort((a, b) => a.urutan - b.urutan) };
  }

  if (action === 'admin.deleteModulConfig') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    if (['dashboard', 'lapor-diri', 'rpl', 'pra-ukin', 'verifikasi-lapor-diri', 'pembagian-kelas'].includes(payload.moduleKey)) {
      return { ok: false, message: 'Modul inti tidak dapat dihapus (gunakan Non-Aktif / Sembunyikan).' };
    }
    db.moduls = db.moduls.filter((m) => m.moduleKey !== payload.moduleKey);
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Modul_Config', actionType: 'DELETE',
      summary: `Menghapus menu tambahan: ${payload.moduleKey}`,
    });
    writeDb(db);
    return { ok: true, data: [...db.moduls].sort((a, b) => a.urutan - b.urutan) };
  }

  if (action === 'admin.upsertStaff') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const cleanUser = String(payload.username || '').trim();
    if (!cleanUser || !String(payload.nama || '').trim()) {
      return { ok: false, message: 'Username dan nama lengkap wajib diisi.' };
    }
    const idx = payload.staffId
      ? db.staff.findIndex((s) => s.staffId === payload.staffId)
      : db.staff.findIndex((s) => s.username.toLowerCase() === cleanUser.toLowerCase());
    const dup = db.staff.some((s, i) => i !== idx && s.username.toLowerCase() === cleanUser.toLowerCase());
    if (dup) return { ok: false, message: `Username "${cleanUser}" sudah digunakan oleh akun lain.` };

    const roleVal = payload.role || 'wali_kelas';
    if (idx !== -1 && db.staff[idx].staffId === session.userId) {
      if (roleVal !== 'admin' || payload.statusAkun === 'Non-Aktif') {
        return { ok: false, message: 'Tidak dapat menonaktifkan atau menurunkan peran akun Admin yang sedang digunakan.' };
      }
    }

    const prefix = roleVal === 'admin' ? 'ADM-' : roleVal === 'verifikator' ? 'VER-' : 'WL-';
    if (idx !== -1) {
      db.staff[idx] = {
        ...db.staff[idx],
        ...payload,
        username: cleanUser,
        role: roleVal,
        scopeBidang: payload.scopeBidang ?? db.staff[idx].scopeBidang ?? 'ALL',
        permissions: Array.isArray(payload.permissions) ? payload.permissions : (db.staff[idx].permissions || []),
        password: payload.password || db.staff[idx].password,
      };
    } else {
      db.staff.push({
        staffId: prefix + Math.floor(Math.random() * 900 + 100),
        username: cleanUser,
        password: payload.password || '123456',
        nama: payload.nama,
        role: roleVal,
        kelasBinaan: payload.kelasBinaan || (roleVal === 'verifikator' ? 'ALL' : 'PAI-A'),
        scopeBidang: payload.scopeBidang || 'ALL',
        permissions: Array.isArray(payload.permissions)
          ? payload.permissions
          : roleVal === 'verifikator'
            ? ['verifikasi_lapor_diri']
            : roleVal === 'admin'
              ? ['ALL']
              : ['lihat_monitoring', 'verifikasi_pra_ukin', 'kelola_grup_walas'],
        statusAkun: payload.statusAkun || 'Aktif',
      });
    }
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Users_Staff', actionType: 'STAFF_UPDATE',
      summary: `Memperbarui akun staf: ${payload.nama} (${payload.role})`,
    });
    writeDb(db);
    return { ok: true };
  }

  if (action === 'admin.importStaffBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rowsInput = Array.isArray(payload?.rows) ? payload.rows : [];
    if (!rowsInput.length) return { ok: false, message: 'Tidak ada data akun staf/petugas untuk diimpor.' };

    const defaultPerms = {
      admin: ['ALL'],
      wali_kelas: ['lihat_monitoring', 'verifikasi_pra_ukin', 'kelola_grup_walas'],
      verifikator: ['verifikasi_lapor_diri'],
      petugas: ['isi_distribusi_serdik'],
    };
    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    rowsInput.forEach((item) => {
      const cleanUser = String(item.username || '').trim();
      const cleanNama = String(item.nama || '').trim().replace(/\s+/g, ' ');
      if (!cleanUser || !cleanNama) {
        skipped++;
        return;
      }
      const staffIdIn = String(item.staffId || '').trim();
      let idx = -1;
      if (staffIdIn) idx = db.staff.findIndex((s) => s.staffId.toLowerCase() === staffIdIn.toLowerCase());
      if (idx === -1) idx = db.staff.findIndex((s) => s.username.toLowerCase() === cleanUser.toLowerCase());
      if (idx === -1) {
        idx = db.staff.findIndex(
          (s) => s.statusAkun === 'Belum Aktivasi' && s.nama.trim().toLowerCase().replace(/\s+/g, ' ') === cleanNama.toLowerCase()
        );
      }

      const dup = db.staff.some((s, i) => i !== idx && s.username.toLowerCase() === cleanUser.toLowerCase());
      if (dup) {
        skipped++;
        return;
      }

      const roleVal = ['admin', 'wali_kelas', 'verifikator', 'petugas'].includes(String(item.role || '').toLowerCase())
        ? String(item.role).toLowerCase()
        : 'wali_kelas';
      const statusAkun = item.statusAkun || 'Aktif';
      if (idx !== -1 && db.staff[idx].staffId === session.userId && (roleVal !== 'admin' || statusAkun === 'Non-Aktif')) {
        skipped++;
        return;
      }
      const perms = Array.isArray(item.permissions) && item.permissions.length
        ? item.permissions
        : (defaultPerms[roleVal] || []);
      const kelasBinaan = String(item.kelasBinaan || (roleVal === 'wali_kelas' ? '' : 'ALL')).trim() || 'ALL';
      const scopeBidang = String(item.scopeBidang || 'ALL').trim() || 'ALL';

      if (idx !== -1) {
        db.staff[idx] = {
          ...db.staff[idx],
          username: cleanUser,
          nama: cleanNama,
          role: roleVal,
          statusAkun,
          kelasBinaan,
          scopeBidang,
          permissions: perms,
          password: item.password ? String(item.password).trim() : db.staff[idx].password,
        };
        updated++;
      } else {
        const prefix = roleVal === 'admin' ? 'ADM-' : roleVal === 'verifikator' ? 'VER-' : roleVal === 'petugas' ? 'PTG-' : 'WL-';
        db.staff.push({
          staffId: staffIdIn || `${prefix}${Math.floor(Math.random() * 900 + 100)}`,
          username: cleanUser,
          password: item.password ? String(item.password).trim() : '123456',
          nama: cleanNama,
          role: roleVal,
          kelasBinaan,
          scopeBidang,
          permissions: perms,
          statusAkun,
        });
        inserted++;
      }
    });

    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Users_Staff', actionType: 'STAFF_BATCH_IMPORT',
      summary: `Import Batch Akun & Petugas: ${inserted} baru, ${updated} diperbarui${skipped ? `, ${skipped} dilewati` : ''}`,
      afterData: { inserted, updated, skipped },
    });
    writeDb(db);
    return { ok: true, data: { inserted, updated, skipped } };
  }

  if (action === 'admin.updateSettings') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const prev = { ...db.settings };
    db.settings = { ...db.settings, ...(payload.settings || {}) };
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'System_Settings', actionType: 'CONFIG_CHANGE',
      summary: 'Memperbarui System Settings global',
      beforeData: prev,
      afterData: db.settings,
    });
    writeDb(db);
    return { ok: true, data: db.settings };
  }

  if (action === 'admin.resetRevisi') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const target = payload.modul === 'rpl' ? db.rpl : db.laporDiri;
    const item = target[payload.noAkun];
    if (!item) return { ok: false, message: 'Peserta belum memiliki data pada modul tersebut.' };
    const prevVal = item.revisiStatus;
    const rawTarget = payload.targetRevisi;
    const nextRevisi =
      rawTarget === undefined || rawTarget === null || rawTarget === '' || Number.isNaN(Number(rawTarget))
        ? 0
        : Math.max(0, Math.min(3, Math.floor(Number(rawTarget))));
    item.revisiStatus = nextRevisi;
    item.sisaRevisi = Math.max(0, 3 - nextRevisi);
    item.canRevisi = nextRevisi < 3;
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: payload.noAkun,
      targetSheet: payload.modul === 'rpl' ? 'Data_RPL' : 'Data_Lapor_Diri',
      actionType: 'RESET_REVISI',
      summary: `Mengatur kuota revisi ${payload.modul} menjadi ${nextRevisi}/3 (Sisa ${Math.max(0, 3 - nextRevisi)}x)`,
      beforeData: { revisiStatus: prevVal },
      afterData: { revisiStatus: nextRevisi },
      catatan: payload.catatan || 'Pengaturan kuota oleh Admin',
    });
    writeDb(db);
    return { ok: true };
  }

  if (action === 'admin.getAuditLogs') {
    if (session.role !== 'admin') return { ok: false, message: 'Akses ditolak. Log Update hanya dapat diakses oleh Admin.' };
    const logs = db.logUpdate.filter((l) => {
      if (payload.targetNoAkun && l.targetNoAkun !== payload.targetNoAkun) return false;
      if (payload.targetSheet && l.targetSheet !== payload.targetSheet) return false;
      return true;
    });
    return { ok: true, data: logs };
  }

  if (action === 'linieritas.getMaster') {
    return { ok: true, data: db.linieritasMaster || DEFAULT_LINEARITY_MASTER };
  }

  if (action === 'admin.saveLinieritasMaster') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const prev = db.linieritasMaster || DEFAULT_LINEARITY_MASTER;
    db.linieritasMaster = payload.master;
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'System_Settings', actionType: 'MASTER_LINIERITAS_UPDATE',
      summary: `Memperbarui Master Referensi Linieritas (${payload.master?.bidangStudi?.length || 0} bidang studi)`,
      beforeData: { version: prev.version }, afterData: { version: db.linieritasMaster?.version },
    });
    writeDb(db);
    return { ok: true, data: db.linieritasMaster };
  }

  // ================= HASIL VERIFIKASI LAPOR DIRI =================
  if (action === 'verifikasi.getResult') {
    const targetAkun = session.role === 'user' ? session.userId : (payload.noAkun || session.userId);
    const p = db.peserta.find((x) => x.noAkun === targetAkun);
    const lapor = db.laporDiri[targetAkun] || db.laporDiriExtraMeta?.[targetAkun];
    const mod = db.moduls.find((m) => m.moduleKey === 'verifikasi-lapor-diri');
    const published = !mod || String(mod.statusLayanan).toLowerCase() === 'buka';

    if (!lapor) {
      return { ok: true, data: { published, found: false, account: targetAkun, juknisUrl: db.settings?.juknisVerifikasiUrl || JUKNIS_VERIF_URL } };
    }
    const v = db.verifikasiLaporDiri?.[targetAkun] || null;
    const resultStatus = v?.linearity?.status || '';
    const resultReason = resultStatus === 'Tidak Sesuai' ? (v?.linearity?.reason || 'Program studi S1 tidak linier.') : '';
    return {
      ok: true,
      data: {
        published,
        found: true,
        account: targetAkun,
        fullName: lapor.namaIjazah || p?.nama || '-',
        bachelorInstitution: lapor.s1Univ || lapor.ptS1 || '-',
        bachelorProgram: lapor.s1Prodi || lapor.prodiS1 || '-',
        studyField: p?.mapel || '-',
        diplomaUrl: lapor.ijazahS1 || '',
        ktpUrl: lapor.ktp || '',
        resultStatus,
        resultReason,
        juknisUrl: db.settings?.juknisVerifikasiUrl || JUKNIS_VERIF_URL,
      },
    };
  }

  if (action === 'verifikasi.list') {
    if (!hasPermission(session, 'verifikasi_lapor_diri')) {
      return { ok: false, message: 'Akses ditolak. Diperlukan izin Verifikasi Linieritas dari Admin.' };
    }
    const normKey = (v) => {
      const s = String(v == null ? '' : v).trim().replace(/^'+/, '').replace(/\s+/g, '').toUpperCase();
      return /^\d+$/.test(s) ? String(Number(s)) : s;
    };
    const laporNormMap = {};
    Object.entries(db.laporDiri || {}).forEach(([k, val]) => {
      if (val) laporNormMap[normKey(k)] = val;
    });
    Object.entries(db.laporDiriExtraMeta || {}).forEach(([k, val]) => {
      const nk = normKey(k);
      if (val && !laporNormMap[nk]) laporNormMap[nk] = val;
    });
    const verifNormMap = {};
    Object.entries(db.verifikasiLaporDiri || {}).forEach(([k, val]) => {
      if (val) verifNormMap[normKey(k)] = val;
    });

    const mod = db.moduls.find((m) => m.moduleKey === 'verifikasi-lapor-diri');
    const published = !mod || String(mod.statusLayanan).toLowerCase() === 'buka';
    const records = [];
    const seenNorm = {};
    db.peserta.forEach((p) => {
      const nk = normKey(p.noAkun);
      seenNorm[nk] = true;
      if (session.role !== 'admin') {
        const matchPlot = p.verifikatorLinieritas && p.verifikatorLinieritas === session.userId;
        const matchScope = !p.verifikatorLinieritas && matchesScopeBidang(session, p.mapel);
        if (!matchPlot && !matchScope) return;
      }
      const lapor = laporNormMap[nk];
      if (!lapor) return;
      const v = verifNormMap[nk] || {
        linearity: { status: '', reason: '' },
      };
      const overallStatus = v.linearity?.status || '';
      records.push({
        noAkun: p.noAkun,
        nim: p.nim,
        nama: p.nama,
        namaIjazah: lapor.namaIjazah || p.nama,
        studyField: p.mapel,
        kelas: p.kelas,
        verifikatorLinieritas: p.verifikatorLinieritas || '',
        statusAktif: p.statusAktif,
        provinsiLms: lapor.dom_prov_nama || lapor.provinsiLms || p.provinsi || '-',
        kotaLms: lapor.dom_kab_nama || lapor.kotaLms || p.kabupaten || '-',
        bachelorInstitution: lapor.s1Univ || lapor.ptS1 || '-',
        bachelorProgram: lapor.s1Prodi || lapor.prodiS1 || '-',
        s2Prodi: lapor.s2Prodi || '',
        jenjangPendidikan: lapor.jenjangPendidikan || 'S1',
        jenisPt: lapor.jenisPt || 'Umum',
        tmtMengajar: lapor.tmtMengajar || '',
        recommendedBidang: lapor.recommendedBidang || '',
        autoLinearity: evaluateLinearity(
          {
            bidangStudi: p.mapel,
            jenjang: lapor.jenjangPendidikan || 'S1',
            prodiS1: lapor.s1Prodi || lapor.prodiS1 || '',
            prodiS2: lapor.s2Prodi || '',
            tmtPendidik: lapor.tmtMengajar || '',
            jenisPt: lapor.jenisPt || 'Umum',
            ptName: lapor.s1Univ || lapor.ptS1 || '',
          },
          db.linieritasMaster || DEFAULT_LINEARITY_MASTER
        ),
        graduationDate: lapor.s1Lulus || '-',
        diplomaNumber: lapor.s1NoIjazah || '-',
        diplomaUrl: lapor.ijazahS1 || '',
        ktpUrl: lapor.ktp || '',
        linearity: v.linearity,
        overallStatus,
        updatedAt: v.updatedAt || '',
        updatedBy: v.updatedBy || '',
      });
    });

    return { ok: true, data: { published, juknisUrl: JUKNIS_VERIF_URL, records } };
  }

  if (action === 'verifikasi.save') {
    if (!hasPermission(session, 'verifikasi_lapor_diri')) {
      return { ok: false, message: 'Akses ditolak. Diperlukan izin Verifikasi Linieritas dari Admin.' };
    }
    const { noAkun, linearity } = payload;
    const targetPCheck = db.peserta.find((x) => x.noAkun === noAkun);
    if (session.role !== 'admin' && targetPCheck) {
      const matchPlot = targetPCheck.verifikatorLinieritas && targetPCheck.verifikatorLinieritas === session.userId;
      const matchScope = !targetPCheck.verifikatorLinieritas && matchesScopeBidang(session, targetPCheck.mapel);
      if (!matchPlot && !matchScope) {
        return { ok: false, message: 'Peserta ini bukan bagian plot / lingkup bidang studi verifikasi Anda.' };
      }
    }
    if (!linearity || (linearity.status !== 'Sesuai' && linearity.status !== 'Tidak Sesuai')) {
      return { ok: false, message: 'Status Linieritas Ijazah S1 wajib dipilih (Sesuai / Tidak Sesuai).' };
    }
    if (linearity.status === 'Tidak Sesuai' && !String(linearity.reason || '').trim()) {
      return { ok: false, message: 'Alasan ketidaksesuaian linieritas wajib diisi untuk status Tidak Sesuai.' };
    }
    if (!db.verifikasiLaporDiri) db.verifikasiLaporDiri = {};
    const prev = db.verifikasiLaporDiri[noAkun] || null;
    db.verifikasiLaporDiri[noAkun] = {
      linearity: { status: linearity.status, reason: linearity.status === 'Tidak Sesuai' ? linearity.reason.trim() : '' },
      updatedAt: new Date().toISOString(),
      updatedBy: session.nama,
    };
    const targetP = db.peserta.find((x) => x.noAkun === noAkun);
    if (targetP) {
      if (linearity.status === 'Sesuai') {
        if (targetP.statusAktif === 'Non-Aktif' && isAutoLinearityNote(targetP.catatanStatus, targetP.statusUpdatedBy)) {
          targetP.statusAktif = 'Aktif';
          targetP.catatanStatus = 'Aktif — Disahkan Sesuai pada Verifikasi Linieritas';
          targetP.statusUpdatedAt = new Date().toISOString();
          targetP.statusUpdatedBy = session.nama;
        }
      } else if (linearity.status === 'Tidak Sesuai') {
        targetP.statusAktif = 'Non-Aktif';
        targetP.catatanStatus = `Tidak Linier — ${linearity.reason.trim()}`;
        targetP.statusUpdatedAt = new Date().toISOString();
        targetP.statusUpdatedBy = session.nama;
      }
    }
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: noAkun, targetNama: targetP?.nama || noAkun,
      targetSheet: 'Data_Verifikasi_Lapor_Diri', actionType: 'VERIFIKASI',
      summary: `Simpan verifikasi Linieritas Ijazah S1 (${linearity.status})`,
      beforeData: prev, afterData: db.verifikasiLaporDiri[noAkun],
    });
    writeDb(db);
    return { ok: true, message: 'Verifikasi linieritas berhasil disimpan & dicatat di Log_Update.' };
  }

  if (action === 'verifikasi.saveBatch') {
    if (!hasPermission(session, 'verifikasi_lapor_diri')) {
      return { ok: false, message: 'Akses ditolak. Diperlukan izin Verifikasi Linieritas dari Admin.' };
    }
    const items = Array.isArray(payload.items) ? payload.items : [];
    if (!items.length) return { ok: false, message: 'Pilih minimal 1 peserta untuk disahkan.' };
    const defaultStatus = payload.status === 'Tidak Sesuai' ? 'Tidak Sesuai' : 'Sesuai';
    const defaultReason = String(payload.reason || '').trim();
    if (defaultStatus === 'Tidak Sesuai' && !defaultReason) {
      return { ok: false, message: 'Alasan wajib diisi untuk pengesahan Tidak Sesuai.' };
    }
    if (!db.verifikasiLaporDiri) db.verifikasiLaporDiri = {};
    const nowIso = new Date().toISOString();
    let saved = 0;
    let skipped = 0;
    const skipNonAktif = Boolean(payload.skipNonAktif);
    items.forEach((rawItem) => {
      const noAkun = String(typeof rawItem === 'string' ? rawItem : rawItem?.noAkun || '').trim();
      if (!noAkun) { skipped++; return; }
      const pCheck = db.peserta.find((x) => x.noAkun === noAkun);
      if (skipNonAktif && pCheck?.statusAktif === 'Non-Aktif') { skipped++; return; }
      if (session.role !== 'admin' && pCheck) {
        const matchPlot = pCheck.verifikatorLinieritas && pCheck.verifikatorLinieritas === session.userId;
        const matchScope = !pCheck.verifikatorLinieritas && matchesScopeBidang(session, pCheck.mapel);
        if (!matchPlot && !matchScope) { skipped++; return; }
      }
      const st = (typeof rawItem === 'object' && rawItem?.status) || defaultStatus;
      const rs = st === 'Tidak Sesuai'
        ? ((typeof rawItem === 'object' && rawItem?.reason) || defaultReason || 'Tidak Sesuai (Impor Excel Verifikasi Linieritas)')
        : '';
      db.verifikasiLaporDiri[noAkun] = {
        linearity: { status: st, reason: rs },
        updatedAt: nowIso,
        updatedBy: session.nama,
      };
      if (pCheck) {
        if (st === 'Sesuai') {
          if (pCheck.statusAktif === 'Non-Aktif' && isAutoLinearityNote(pCheck.catatanStatus, pCheck.statusUpdatedBy)) {
            pCheck.statusAktif = 'Aktif';
            pCheck.catatanStatus = 'Aktif — Disahkan Sesuai pada Verifikasi Linieritas';
            pCheck.statusUpdatedAt = nowIso;
            pCheck.statusUpdatedBy = session.nama;
          }
        } else if (st === 'Tidak Sesuai') {
          pCheck.statusAktif = 'Non-Aktif';
          pCheck.catatanStatus = `Tidak Linier — ${rs}`;
          pCheck.statusUpdatedAt = nowIso;
          pCheck.statusUpdatedBy = session.nama;
        }
      }
      saved++;
    });
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Data_Verifikasi_Lapor_Diri', actionType: 'VERIFIKASI_BATCH',
      summary: `Pengesahan Massal Linieritas (${defaultStatus}): ${saved} peserta${skipped ? `, ${skipped} dilewati` : ''}`,
      afterData: { status: defaultStatus, saved, skipped },
    });
    writeDb(db);
    return { ok: true, data: { saved, skipped } };
  }

  // ================= PEMBAGIAN KELAS & WALI KELAS =================
  if (action === 'kelas.getMhs') {
    const targetAkun = session.role === 'user' ? session.userId : (payload.noAkun || session.userId);
    const p = db.peserta.find((x) => x.noAkun === targetAkun);
    if (!p) return { ok: false, message: 'Peserta tidak ditemukan.' };
    const mod = db.moduls.find((m) => m.moduleKey === 'pembagian-kelas');
    const isOpen = !mod || String(mod.statusLayanan).toLowerCase() === 'buka';
    const rawWa = String(p.waWaliKelas || '').replace(/\D/g, '');
    let waDosenFormatted = rawWa;
    let waDosenDisplay = rawWa;
    if (rawWa.startsWith('0')) waDosenFormatted = `62${rawWa.slice(1)}`;
    else if (rawWa.startsWith('8')) { waDosenFormatted = `62${rawWa}`; waDosenDisplay = `0${rawWa}`; }
    const lapor = db.laporDiri[p.noAkun];
    return {
      ok: true,
      data: {
        isOpen,
        noAkun: p.noAkun,
        nama: lapor?.namaLengkap || p.nama,
        kelas: p.kelas === 'Belum Diplot' ? '' : (p.kelas || ''),
        dosen: p.waliKelas || '',
        waDosenFormatted,
        waDosenDisplay,
        linkGrup: p.linkGrupWa || '',
        statusGrup: p.statusGrupWa || '',
      },
    };
  }

  if (action === 'kelas.getDosenStudents') {
    if (session.role !== 'admin' && !hasPermission(session, 'kelola_grup_walas') && !hasPermission(session, 'lihat_monitoring')) {
      return { ok: false, message: 'Akses ditolak.' };
    }
    const list = db.peserta
      .filter((p) => p.statusAktif !== 'Non-Aktif')
      .filter((p) => session.role === 'admin' || session.kelasBinaan === 'ALL' || p.kelas === session.kelasBinaan)
      .map((p) => {
        const lapor = db.laporDiri[p.noAkun];
        return {
          noAkun: p.noAkun,
          nim: p.nim,
          nama: lapor?.namaLengkap || p.nama,
          ttl: p.ttl || '-',
          bidang: p.mapel || '-',
          provinsi: lapor?.sat_prov_nama || lapor?.dom_prov_nama || p.provinsiTugas || p.provinsi || '-',
          kota: lapor?.sat_kab_nama || lapor?.dom_kab_nama || p.kabupatenTugas || p.kabupaten || '-',
          waPribadi: lapor?.whatsapp || p.telp || '',
          waDaruratRaw: lapor?.kontakDarurat || '',
          relasiDarurat: lapor?.hubDarurat || '',
          darurat: lapor?.kontakDarurat ? `${lapor.kontakDarurat} (${lapor.hubDarurat || '-'})` : '-',
          kelas: p.kelas || 'Belum Diplot',
          dosen: p.waliKelas || '',
          waDosen: p.waWaliKelas || '',
          linkGrup: p.linkGrupWa || '',
          statusGrup: p.statusGrupWa || '',
        };
      });
    return { ok: true, data: list };
  }

  if (action === 'kelas.updateGroupLink') {
    if (session.role !== 'admin' && !hasPermission(session, 'kelola_grup_walas')) {
      return { ok: false, message: 'Akses ditolak. Diperlukan izin Kelola Grup WA & Perwalian.' };
    }
    const targetKelas = String(payload.kelas || session.kelasBinaan || '').trim();
    const newLink = String(payload.linkGrup || '').trim();
    if (!newLink) return { ok: false, message: 'Link Grup WA wajib diisi.' };
    let count = 0;
    db.peserta.forEach((p) => {
      if (p.statusAktif !== 'Non-Aktif' && (targetKelas === 'ALL' || p.kelas === targetKelas)) {
        p.linkGrupWa = newLink;
        count++;
      }
    });
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Data_Peserta', actionType: 'GROUP_LINK_UPDATE',
      summary: `Update Link Grup WA kelas ${targetKelas} (${count} peserta aktif)`,
      afterData: { kelas: targetKelas, linkGrupWa: newLink },
    });
    writeDb(db);
    return { ok: true, updatedCount: count };
  }

  if (action === 'kelas.updateMhsGroupStatus') {
    if (session.role !== 'admin' && !hasPermission(session, 'kelola_grup_walas')) {
      return { ok: false, message: 'Akses ditolak. Diperlukan izin Kelola Grup WA & Perwalian.' };
    }
    const p = db.peserta.find((x) => x.noAkun === payload.noAkun);
    if (!p) return { ok: false, message: 'Peserta tidak ditemukan.' };
    if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && p.kelas !== session.kelasBinaan) {
      return { ok: false, message: 'Peserta bukan di kelas binaan Anda.' };
    }
    const prev = p.statusGrupWa || '';
    p.statusGrupWa = String(payload.statusGrup || '').trim();
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: p.noAkun, targetNama: p.nama,
      targetSheet: 'Data_Peserta', actionType: 'GROUP_STATUS_UPDATE',
      summary: `Update status grup WA: ${p.statusGrupWa || 'Kosong'}`,
      beforeData: { statusGrupWa: prev }, afterData: { statusGrupWa: p.statusGrupWa },
    });
    writeDb(db);
    return { ok: true };
  }

  if (action === 'kelas.getResume') {
    if (session.role !== 'admin' && !hasPermission(session, 'kelola_grup_walas') && !hasPermission(session, 'lihat_monitoring')) {
      return { ok: false, message: 'Akses ditolak.' };
    }
    const summaryMap = {};
    db.peserta.forEach((p) => {
      if (p.statusAktif === 'Non-Aktif') return;
      const kelas = p.kelas || 'Belum Diplot';
      if (session.role === 'wali_kelas' && session.kelasBinaan !== 'ALL' && kelas !== session.kelasBinaan) return;
      if (!summaryMap[kelas]) {
        summaryMap[kelas] = { kelas, dosen: p.waliKelas || 'Belum Ditentukan', sudah: 0, proses: 0, belum: 0 };
      }
      const st = String(p.statusGrupWa || '').toLowerCase();
      if (st.includes('sudah masuk grup')) summaryMap[kelas].sudah++;
      else if (st.includes('belum masuk grup')) summaryMap[kelas].belum++;
      else summaryMap[kelas].proses++;
    });
    return { ok: true, data: Object.values(summaryMap).sort((a, b) => a.kelas.localeCompare(b.kelas)) };
  }

  if (action === 'admin.importPesertaBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    if (!rows.length) return { ok: false, message: 'Tidak ada data peserta.' };
    const normAkun = (v) => {
      const cleaned = String(v || '').trim().replace(/^'/, '').replace(/\s+/g, '');
      return /^\d+$/.test(cleaned) ? cleaned.replace(/^0+(?=\d)/, '') : cleaned.toUpperCase();
    };
    const existingSet = new Set(db.peserta.map((p) => normAkun(p.noAkun)).filter(Boolean));
    let inserted = 0;
    let skipped = 0;
    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      const norm = normAkun(noAkun);
      if (!norm || !item.nama) return;
      if (existingSet.has(norm)) {
        skipped++;
        return;
      }
      existingSet.add(norm);
      const nonAktifPerm = String(item.nonAktifPermanen || '').toLowerCase() === 'ya';
      const record = {
        noAkun,
        nik: String(item.nik || '').trim() || noAkun,
        nim: String(item.nim || '').trim() || '-',
        nama: item.nama,
        jk: item.jk || 'Laki-laki',
        instansi: item.instansi || '-',
        mapel: item.mapel || 'Pendidikan Agama Islam',
        email: item.email || '',
        telp: item.telp || '',
        tempatLahir: item.tempatLahir || '',
        ttl: `${item.tempatLahir || '-'}, ${item.tanggalLahir || '-'}`,
        kelas: item.kelas || '',
        waliKelas: item.waliKelas || '',
        waWaliKelas: item.waWaliKelas || '',
        linkGrupWa: item.linkGrupWa || '',
        statusGrupWa: '',
        kategoriPeserta: item.kategoriPeserta || '',
        namaIjazah: item.namaIjazah || item.nama,
        namaIbu: item.namaIbu || '',
        npkNuptk: item.npkNuptk || '',
        provinsi: String(item.provinsi || '').toUpperCase(),
        kabupaten: String(item.kabupaten || '').toUpperCase(),
        provinsiTugas: String(item.provinsiTugas || '').toUpperCase(),
        kabupatenTugas: String(item.kabupatenTugas || '').toUpperCase(),
        jenjang: item.jenjang || '',
        gelombang: item.gelombang || '',
        sumberDana: item.sumberDana || '',
        statusGuru: item.statusGuru || '',
        nonAktifPermanen: item.nonAktifPermanen || 'Tidak',
        statusAktif: nonAktifPerm ? 'Non-Aktif' : 'Aktif',
        catatanStatus: nonAktifPerm ? 'Non-Aktif Permanen dari Master Import' : 'Import Master Excel 35 Kolom',
        linkBuktiStatus: '',
        statusUpdatedAt: new Date().toISOString(),
        statusUpdatedBy: session.nama,
      };
      db.peserta.push(record);
      inserted++;
    });
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Data_Peserta', actionType: 'MASTER_IMPORT',
      summary: `Import Batch Master Peserta (Anti-Duplikat): ${inserted} baru${skipped ? `, ${skipped} sudah ada dilewati` : ''}`,
      afterData: { inserted, updated: 0, skipped },
    });
    writeDb(db);
    return { ok: true, data: { inserted, updated: 0, skipped } };
  }

  if (action === 'admin.getActiveForPlotting') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const active = db.peserta.filter((p) => p.statusAktif === 'Aktif' && String(p.nonAktifPermanen || '').toLowerCase() !== 'ya');
    return { ok: true, data: active };
  }

  if (action === 'admin.importPlottingBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    if (!rows.length) return { ok: false, message: 'Tidak ada data plotting.' };
    let updated = 0;
    let skippedNonAktif = 0;
    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      const p = db.peserta.find((x) => x.noAkun === noAkun);
      if (!p) return;
      if (p.statusAktif === 'Non-Aktif') {
        skippedNonAktif++;
        return;
      }
      if (item.kelas !== undefined) p.kelas = item.kelas;
      if (item.waliKelas !== undefined) p.waliKelas = item.waliKelas;
      if (item.waWaliKelas !== undefined) p.waWaliKelas = item.waWaliKelas;
      if (item.linkGrupWa !== undefined) p.linkGrupWa = item.linkGrupWa;
      if (item.verifikatorLinieritas !== undefined) p.verifikatorLinieritas = item.verifikatorLinieritas;
      if (item.verifikatorUkin !== undefined) p.verifikatorUkin = item.verifikatorUkin;
      if (item.verifikatorRpl !== undefined) p.verifikatorRpl = item.verifikatorRpl;
      updated++;
    });
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Data_Peserta', actionType: 'PLOTTING_BATCH',
      summary: `Import Plotting Batch (Peserta Aktif): ${updated} diperbarui, ${skippedNonAktif} Non-Aktif dilewati`,
      afterData: { updated, skippedNonAktif },
    });
    writeDb(db);
    return { ok: true, data: { updated, skippedNonAktif } };
  }

  if (action === 'admin.importRplBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    let updated = 0;
    let skipped = 0;
    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      if (!noAkun) { skipped++; return; }
      const tp = db.peserta.find((x) => x.noAkun === noAkun);
      if (tp && tp.statusAktif === 'Non-Aktif') { skipped++; return; }
      const prev = db.rpl[noAkun] || { revisiStatus: 0, sisaRevisi: 3, canRevisi: true, maxRevisi: 3, verifStatus: 'Menunggu Penilaian' };
      db.rpl[noAkun] = {
        ...prev,
        pedagogik: item.pedagogik ?? prev.pedagogik ?? '',
        perangkat: item.perangkat ?? prev.perangkat ?? '',
        profesional: item.profesional ?? prev.profesional ?? '',
        administrasi: item.administrasi ?? prev.administrasi ?? '',
        inovasi: item.inovasi ?? prev.inovasi ?? '',
      };
      if (item.verifikatorRpl !== undefined && tp) {
        tp.verifikatorRpl = item.verifikatorRpl;
      }
      updated++;
    });
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Data_RPL', actionType: 'RPL_IMPORT',
      summary: `Import Batch Data RPL (${updated} peserta, ${skipped} dilewati)`,
    });
    writeDb(db);
    return { ok: true, data: { updated, skipped } };
  }

  if (action === 'admin.importRplPenilaiBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    if (!rows.length) return { ok: false, message: 'Tidak ada data plotting penilai RPL.' };

    const staffByLookup = new Map();
    const usedIds = new Set();
    const usedUsers = new Set();
    db.staff.forEach((s) => {
      if (s.staffId) {
        usedIds.add(s.staffId);
        staffByLookup.set(String(s.staffId).trim().toLowerCase(), s);
      }
      if (s.username) {
        usedUsers.add(String(s.username).trim().toLowerCase());
        staffByLookup.set(String(s.username).trim().toLowerCase(), s);
      }
      if (s.nama) {
        staffByLookup.set(String(s.nama).trim().toLowerCase().replace(/\s+/g, ' '), s);
      }
    });

    let insertedStaff = 0;
    let updated = 0;
    let skipped = 0;
    let seq = 101;

    const ensureStaffForName = (rawName) => {
      const cleanName = String(rawName || '').trim().replace(/\s+/g, ' ');
      if (!cleanName) return '';
      const existing = staffByLookup.get(cleanName.toLowerCase());
      if (existing) {
        if (existing.role !== 'admin') {
          const perms = Array.isArray(existing.permissions) ? existing.permissions : [];
          if (!perms.includes('penilaian_rpl')) existing.permissions = [...perms, 'penilaian_rpl'];
        }
        return existing.staffId;
      }
      while (usedIds.has(`RPL-${seq}`)) seq++;
      const newId = `RPL-${seq++}`;
      usedIds.add(newId);
      const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'penilai';
      let draftUser = `draft_${slug}`;
      let suf = 1;
      while (usedUsers.has(draftUser)) draftUser = `draft_${slug}${suf++}`;
      usedUsers.add(draftUser);

      const newStaff = {
        staffId: newId,
        username: draftUser,
        password: Math.random().toString(36).slice(2) + Date.now().toString(36),
        nama: cleanName,
        role: 'verifikator',
        kelasBinaan: 'ALL',
        scopeBidang: 'ALL',
        permissions: ['penilaian_rpl'],
        statusAkun: 'Belum Aktivasi',
      };
      db.staff.push(newStaff);
      staffByLookup.set(cleanName.toLowerCase(), newStaff);
      staffByLookup.set(newId.toLowerCase(), newStaff);
      staffByLookup.set(draftUser, newStaff);
      insertedStaff++;
      return newId;
    };

    const pesertaMap = new Map();
    db.peserta.forEach((p) => {
      const ak = String(p.noAkun || '').trim().replace(/^0+(?=\d)/, '');
      if (ak) pesertaMap.set(ak, p);
    });

    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim().replace(/^0+(?=\d)/, '');
      const rawStaffId = String(item.staffId || item.idPenilai || '').trim();
      const namaPenilai = String(item.namaPenilai || '').trim().replace(/\s+/g, ' ');
      if (!noAkun || (!rawStaffId && !namaPenilai)) {
        skipped++;
        return;
      }
      let staffId = '';
      if (rawStaffId && staffByLookup.has(rawStaffId.toLowerCase())) {
        const existing = staffByLookup.get(rawStaffId.toLowerCase());
        if (existing.role !== 'admin') {
          const perms = Array.isArray(existing.permissions) ? existing.permissions : [];
          if (!perms.includes('penilaian_rpl')) existing.permissions = [...perms, 'penilaian_rpl'];
        }
        staffId = existing.staffId;
      } else if (namaPenilai) {
        staffId = ensureStaffForName(namaPenilai);
      }
      const p = pesertaMap.get(noAkun);
      if (!staffId || !p || p.statusAktif === 'Non-Aktif') {
        skipped++;
        return;
      }
      p.verifikatorRpl = staffId;
      updated++;
    });

    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Data_Peserta', actionType: 'PLOTTING_RPL_BATCH',
      summary: `Import Plotting Penilai RPL: ${updated} peserta diplotting, ${insertedStaff} akun penilai baru menunggu aktivasi`,
      afterData: { inserted: insertedStaff, updated, skipped },
    });
    writeDb(db);
    return { ok: true, data: { inserted: insertedStaff, updated, skipped } };
  }

  if (action === 'admin.importPraUkinBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    let updated = 0;
    let skipped = 0;
    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      if (!noAkun) { skipped++; return; }
      const tp = db.peserta.find((x) => x.noAkun === noAkun);
      if (tp && tp.statusAktif === 'Non-Aktif') { skipped++; return; }
      const prev = db.praUkin[noAkun] || {
        linkVideo: '', linkPerangkat: '', verifVideo: 'Belum Dinilai', verifPerangkat: 'Belum Dinilai', catatanVideo: '', catatanPerangkat: '',
      };
      db.praUkin[noAkun] = {
        ...prev,
        linkVideo: item.linkVideo || prev.linkVideo || '',
        linkPerangkat: item.linkPerangkat || prev.linkPerangkat || '',
        verifVideo: item.verifVideo || prev.verifVideo || 'Belum Dinilai',
        verifPerangkat: item.verifPerangkat || prev.verifPerangkat || 'Belum Dinilai',
      };
      if (item.verifikatorUkin !== undefined && tp) {
        tp.verifikatorUkin = item.verifikatorUkin;
      }
      updated++;
    });
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Data_Pra_UKIN', actionType: 'UKIN_IMPORT',
      summary: `Import Batch Data Pra UKIN (${updated} peserta, ${skipped} dilewati)`,
    });
    writeDb(db);
    return { ok: true, data: { updated, skipped } };
  }

  if (action === 'admin.importLaporDiriBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    if (!rows.length) return { ok: false, message: 'Tidak ada data Lapor Diri untuk diimpor.' };
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      if (!noAkun) { skipped++; return; }
      const pCheck = db.peserta.find((x) => x.noAkun === noAkun);
      if (pCheck && pCheck.statusAktif === 'Non-Aktif') { skipped++; return; }
      const existing = db.laporDiri[noAkun];
      const revisiStatus = Math.min(3, Math.max(0, Number(item.revisiStatus ?? existing?.revisiStatus ?? 0)));
      const merged = {
        ...(existing || {}),
        ...item,
        noAkun,
        dom_prov_nama: String(item.dom_prov_nama || existing?.dom_prov_nama || '').toUpperCase(),
        dom_kab_nama: String(item.dom_kab_nama || existing?.dom_kab_nama || '').toUpperCase(),
        dom_kec_nama: String(item.dom_kec_nama || existing?.dom_kec_nama || '').toUpperCase(),
        dom_kel_nama: String(item.dom_kel_nama || existing?.dom_kel_nama || '').toUpperCase(),
        sat_prov_nama: String(item.sat_prov_nama || existing?.sat_prov_nama || '').toUpperCase(),
        sat_kab_nama: String(item.sat_kab_nama || existing?.sat_kab_nama || '').toUpperCase(),
        sat_kec_nama: String(item.sat_kec_nama || existing?.sat_kec_nama || '').toUpperCase(),
        sat_kel_nama: String(item.sat_kel_nama || existing?.sat_kel_nama || '').toUpperCase(),
        timestamp: item.timestamp || existing?.timestamp || new Date().toISOString(),
        statusKawin: item.statusKawin || item.nikah || existing?.statusKawin || '',
        nikah: item.nikah || item.statusKawin || existing?.nikah || '',
        revisiStatus,
        sisaRevisi: Math.max(0, 3 - revisiStatus),
        canRevisi: revisiStatus < 3,
        maxRevisi: 3,
      };
      db.laporDiri[noAkun] = merged;
      if (existing) updated++;
      else inserted++;

      const p = db.peserta.find((x) => x.noAkun === noAkun);
      if (p) {
        if (merged.satker_nama) p.instansi = merged.satker_nama;
        if (merged.emailPribadi) p.email = merged.emailPribadi;
        if (merged.whatsapp) p.telp = merged.whatsapp;
        if (merged.tempatlahir) p.tempatLahir = String(merged.tempatlahir).toUpperCase();
        if (merged.tempatlahir || merged.tanggallahir) {
          p.ttl = `${String(merged.tempatlahir || p.tempatLahir || '').toUpperCase()}, ${merged.tanggallahir || '-'}`;
        }
        if (merged.namaIjazahS1) p.namaIjazah = String(merged.namaIjazahS1).toUpperCase();
        if (merged.dom_prov_nama) p.provinsi = merged.dom_prov_nama;
        if (merged.dom_kab_nama) p.kabupaten = merged.dom_kab_nama;
        if (merged.sat_prov_nama) p.provinsiTugas = merged.sat_prov_nama;
        if (merged.sat_kab_nama) p.kabupatenTugas = merged.sat_kab_nama;
        syncPesertaLinearityGuard(db, p);
      } else {
        const newPes = {
          noAkun,
          nik: noAkun,
          nim: '-',
          nama: merged.namaLengkap || `Peserta ${noAkun}`,
          jk: 'Laki-laki',
          instansi: merged.satker_nama || '-',
          mapel: 'Pendidikan Agama Islam',
          email: merged.emailPribadi || '',
          telp: merged.whatsapp || '',
          tempatLahir: String(merged.tempatlahir || '').toUpperCase(),
          ttl: `${String(merged.tempatlahir || '-').toUpperCase()}, ${merged.tanggallahir || '-'}`,
          kelas: '',
          statusAktif: 'Aktif',
          catatanStatus: 'Auto-registrasi dari Import Lapor Diri',
          linkBuktiStatus: '',
          statusUpdatedAt: new Date().toISOString(),
          statusUpdatedBy: session.nama,
          namaIjazah: String(merged.namaIjazahS1 || '').toUpperCase(),
          provinsi: merged.dom_prov_nama || '',
          kabupaten: merged.dom_kab_nama || '',
          provinsiTugas: merged.sat_prov_nama || '',
          kabupatenTugas: merged.sat_kab_nama || '',
        };
        syncPesertaLinearityGuard(db, newPes);
        db.peserta.push(newPes);
      }
    });
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Data_Lapor_Diri', actionType: 'LAPOR_DIRI_IMPORT',
      summary: `Import Batch Data Lapor Diri 66-Kolom: ${inserted} baru, ${updated} diperbarui`,
      afterData: { inserted, updated, skipped },
    });
    writeDb(db);
    return { ok: true, data: { inserted, updated, skipped } };
  }

  // ================= BACKUP, RESTORE & RESET =================
  if (action === 'admin.exportBackup') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    return {
      ok: true,
      data: {
        counts: {
          peserta: db.peserta?.length || 0,
          laporDiri: Object.keys(db.laporDiri || {}).length,
          verifikasi: Object.keys(db.verifikasiLaporDiri || {}).length,
          rpl: Object.keys(db.rpl || {}).length,
          praUkin: Object.keys(db.praUkin || {}).length,
          staff: db.staff?.length || 0,
          logUpdate: db.logUpdate?.length || 0,
        },
        snapshot: structuredClone(db),
      },
    };
  }

  if (action === 'admin.restoreDatabase') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const snap = payload.snapshot;
    if (!snap || typeof snap !== 'object' || !Array.isArray(snap.peserta)) {
      return { ok: false, message: 'Format snapshot backup tidak valid.' };
    }
    const restored = structuredClone(snap);
    if (!Array.isArray(restored.logUpdate)) restored.logUpdate = [];
    appendLog(restored, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: 'System_Backup',
      actionType: 'RESTORE_DB',
      summary: `Memulihkan database dari backup (${restored.peserta.length} peserta)`,
    });
    writeDb(restored);
    return { ok: true };
  }

  if (action === 'admin.resetDatabase') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const scope = payload.scope || '';
    if (!payload.backupFileName) {
      return { ok: false, message: 'Wajib mengunduh file backup terlebih dahulu sebelum reset.' };
    }
    if (scope === 'lapor-diri') {
      db.laporDiri = {};
      db.laporDiriExtraMeta = {};
      db.verifikasiLaporDiri = {};
    } else if (scope === 'rpl') {
      db.rpl = {};
      db.rplScores = {};
    } else if (scope === 'pra-ukin') {
      db.praUkin = {};
    } else if (scope === 'peserta') {
      db.peserta = [];
      db.laporDiri = {};
      db.laporDiriExtraMeta = {};
      db.verifikasiLaporDiri = {};
      db.rpl = {};
      db.rplScores = {};
      db.praUkin = {};
      db.kelasInduksi = {};
      db.serdik = {};
      db.distribusiSerdik = {};
    } else if (scope === 'all') {
      const fresh = resetMockDatabase();
      appendLog(fresh, {
        actorRole: session.role,
        actorId: session.userId,
        actorName: session.nama,
        targetSheet: 'System_Backup',
        actionType: 'RESET_ALL',
        summary: `Reset total database setelah backup (${payload.backupFileName})`,
      });
      writeDb(fresh);
      return { ok: true };
    } else {
      return { ok: false, message: 'Scope reset tidak valid.' };
    }
    appendLog(db, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: 'System_Backup',
      actionType: 'RESET_PARTIAL',
      summary: `Reset data [${scope}] setelah mengunduh backup ${payload.backupFileName}`,
    });
    writeDb(db);
    return { ok: true };
  }

  // ================= MANAJEMEN PERIODE AKADEMIK & ARSIP =================
  if (action === 'admin.listPeriods') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const archivedMeta = (db.periods || []).map(({ data: _omit, ...meta }) => meta).reverse();
    return {
      ok: true,
      data: {
        activePeriod: db.activePeriod,
        periods: archivedMeta,
      },
    };
  }

  if (action === 'admin.exportMultiPeriodBackup') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const requestedIds = Array.isArray(payload.periodIds) && payload.periodIds.length
      ? payload.periodIds
      : [db.activePeriod.periodId];
    const periodsOut = [];
    requestedIds.forEach((pid) => {
      if (pid === db.activePeriod.periodId) {
        periodsOut.push({
          meta: db.activePeriod,
          counts: {
            peserta: db.peserta?.length || 0,
            laporDiri: Object.keys(db.laporDiri || {}).length,
            verifikasi: Object.keys(db.verifikasiLaporDiri || {}).length,
            rpl: Object.keys(db.rpl || {}).length,
            praUkin: Object.keys(db.praUkin || {}).length,
            logUpdate: db.logUpdate?.length || 0,
          },
          peserta: structuredClone(db.peserta || []),
          laporDiri: structuredClone(db.laporDiri || {}),
          verifikasiLaporDiri: structuredClone(db.verifikasiLaporDiri || {}),
          rpl: structuredClone(db.rpl || {}),
          rplScores: structuredClone(db.rplScores || {}),
          praUkin: structuredClone(db.praUkin || {}),
          settings: structuredClone(db.settings || {}),
          logUpdate: structuredClone(db.logUpdate || []),
        });
      } else {
        const found = (db.periods || []).find((x) => x.periodId === pid);
        if (found) {
          const { data: snapData, ...meta } = found;
          periodsOut.push({ meta, counts: found.counts || {}, ...(structuredClone(snapData || {})) });
        }
      }
    });
    return {
      ok: true,
      data: {
        exportedAt: new Date().toISOString(),
        portalVersion: '2.0',
        periodsCount: periodsOut.length,
        periods: periodsOut,
      },
    };
  }

  if (action === 'admin.createPeriod') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const namaPeriode = String(payload.namaPeriode || '').trim();
    const tahun = String(payload.tahun || new Date().getFullYear()).trim();
    const keterangan = String(payload.keterangan || '').trim();
    const backupFileName = String(payload.backupFileName || '').trim();
    const backedUpPeriodIds = Array.isArray(payload.backedUpPeriodIds) ? payload.backedUpPeriodIds : [];
    if (!namaPeriode) return { ok: false, message: 'Nama periode baru wajib diisi.' };
    if (!backupFileName || backedUpPeriodIds.length === 0) {
      return { ok: false, message: 'Syarat pembuatan periode: wajib memilih dan mengunduh backup periode terlebih dahulu.' };
    }

    const prevMeta = db.activePeriod;
    const nowIso = new Date().toISOString();
    const archivedRecord = {
      ...prevMeta,
      status: 'Arsip',
      archivedAt: nowIso,
      backupInfo: `Backup sebelum ${namaPeriode}: ${backupFileName}`,
      counts: {
        peserta: db.peserta?.length || 0,
        laporDiri: Object.keys(db.laporDiri || {}).length,
        verifikasi: Object.keys(db.verifikasiLaporDiri || {}).length,
        rpl: Object.keys(db.rpl || {}).length,
        praUkin: Object.keys(db.praUkin || {}).length,
        logUpdate: db.logUpdate?.length || 0,
      },
      data: {
        peserta: structuredClone(db.peserta || []),
        laporDiri: structuredClone(db.laporDiri || {}),
        laporDiriExtraMeta: structuredClone(db.laporDiriExtraMeta || {}),
        verifikasiLaporDiri: structuredClone(db.verifikasiLaporDiri || {}),
        rpl: structuredClone(db.rpl || {}),
        rplScores: structuredClone(db.rplScores || {}),
        praUkin: structuredClone(db.praUkin || {}),
        kelasInduksi: structuredClone(db.kelasInduksi || {}),
        serdik: structuredClone(db.serdik || {}),
        distribusiSerdik: structuredClone(db.distribusiSerdik || {}),
        settings: structuredClone(db.settings || {}),
        logUpdate: structuredClone(db.logUpdate || []),
      },
    };
    db.periods.push(archivedRecord);

    // Mulai periode baru dengan data operasional bersih (Pengaturan, Staff, Modul, Rubrik, Master Linieritas tetap terjaga)
    db.peserta = [];
    db.laporDiri = {};
    db.laporDiriExtraMeta = {};
    db.verifikasiLaporDiri = {};
    db.rpl = {};
    db.rplScores = {};
    db.praUkin = {};
    db.kelasInduksi = {};
    db.serdik = {};
    db.distribusiSerdik = {};
    db.logUpdate = [];

    db.activePeriod = {
      periodId: `PER-${Date.now()}`,
      namaPeriode,
      tahun,
      keterangan: keterangan || `Periode akademik ${namaPeriode}`,
      status: 'Aktif',
      createdAt: nowIso,
    };
    db.settings = { ...db.settings, namaBatch: namaPeriode };

    appendLog(db, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: 'Periods_Master',
      actionType: 'CREATE_PERIOD',
      summary: `Membuka Periode Baru "${namaPeriode}" (Arsip periode sebelumnya: ${prevMeta.namaPeriode})`,
      afterData: {
        newPeriodId: db.activePeriod.periodId,
        archivedPeriodId: prevMeta.periodId,
        backupFileName,
      },
    });
    writeDb(db);
    const archivedMeta = db.periods.map(({ data: _omit, ...meta }) => meta).reverse();
    return {
      ok: true,
      data: {
        activePeriod: db.activePeriod,
        periods: archivedMeta,
      },
    };
  }

  // ================= KELAS INDUKSI =================
  if (action === 'induksi.getMhs') {
    const noAkun = payload.noAkun || session.noAkun;
    const p = db.peserta.find((x) => x.noAkun === noAkun);
    if (!p) return { ok: false, message: 'Data peserta tidak ditemukan.' };
    const rec = db.kelasInduksi[noAkun] || {};
    return {
      ok: true,
      data: {
        noAkun: p.noAkun,
        nim: rec.nim || p.nim || '',
        nama: p.nama,
        bidang: p.mapel || '-',
        kelasInduksi: rec.kelasInduksi || 'BELUM DIPLOT',
        dosenInduksi: rec.dosenInduksi || 'BELUM DITENTUKAN',
        waDosen: rec.waDosen || '',
        linkGrup: rec.linkGrup || '',
        statusGrup: rec.statusGrup || 'BELUM MASUK GRUP',
        updatedAt: rec.updatedAt || '',
      },
    };
  }

  if (action === 'induksi.updateMhsGroupStatus') {
    const noAkun = payload.noAkun || session.noAkun;
    const status = String(payload.status || 'SUDAH MASUK GRUP').trim().toUpperCase();
    const prev = db.kelasInduksi[noAkun] || {};
    db.kelasInduksi[noAkun] = { ...prev, statusGrup: status, updatedAt: new Date().toISOString() };
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: noAkun, targetSheet: 'Data_Kelas_Induksi', actionType: 'UPDATE',
      summary: `Peserta ubah status grup Kelas Induksi -> ${status}`,
    });
    writeDb(db);
    return { ok: true, data: { status } };
  }

  if (action === 'induksi.getResume') {
    const grouped = {};
    const rows = [];
    db.peserta.forEach((p) => {
      if (p.statusAktif === 'Non-Aktif') return;
      const rec = db.kelasInduksi[p.noAkun] || {};
      const ld = db.laporDiri[p.noAkun] || {};
      const kelasInduksi = rec.kelasInduksi || 'BELUM DIPLOT';
      const dosenInduksi = rec.dosenInduksi || 'Belum Diplot';
      const waDosen = rec.waDosen || '';
      const linkGrup = rec.linkGrup || '';
      const statusGrup = rec.statusGrup || 'BELUM MASUK GRUP';
      rows.push({
        noAkun: p.noAkun,
        nim: rec.nim || p.nim || '',
        nama: ld.namaLengkap || p.nama,
        mapel: p.mapel || '',
        kelasReguler: p.kelas || '',
        kelasInduksi,
        dosenInduksi,
        waDosen,
        linkGrup,
        statusGrup,
        provinsiTugas: ld.sat_prov_nama || p.provinsiTugas || p.provinsi || '',
        kabupatenTugas: ld.sat_kab_nama || p.kabupatenTugas || p.kabupaten || '',
        noPribadi: ld.whatsapp || p.telp || '',
        noDarurat: ld.kontakDarurat || '',
        statusDarurat: ld.hubDarurat || '',
      });
      if (!grouped[kelasInduksi]) {
        grouped[kelasInduksi] = { kelas: kelasInduksi, dosen: dosenInduksi, waDosen, linkGrup, total: 0, sudah: 0, proses: 0, belum: 0 };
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
    const resume = Object.keys(grouped).sort().map((k) => grouped[k]);
    return { ok: true, data: { resume, rows } };
  }

  if (action === 'induksi.updateGroupLink') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const { kelasInduksi, dosenInduksi, waDosen, linkGrup } = payload;
    let updated = 0;
    db.peserta.forEach((p) => {
      const rec = db.kelasInduksi[p.noAkun];
      if (rec && rec.kelasInduksi === kelasInduksi) {
        db.kelasInduksi[p.noAkun] = {
          ...rec,
          ...(dosenInduksi ? { dosenInduksi } : {}),
          ...(waDosen !== undefined ? { waDosen } : {}),
          ...(linkGrup !== undefined ? { linkGrup } : {}),
          updatedAt: new Date().toISOString(),
        };
        updated++;
      }
    });
    writeDb(db);
    return { ok: true, data: { updated } };
  }

  if (action === 'induksi.importBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    let inserted = 0; let updated = 0; let skipped = 0;
    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      const master = db.peserta.find((x) => x.noAkun === noAkun);
      if (!noAkun || !master || master.statusAktif === 'Non-Aktif') { skipped++; return; }
      const existing = db.kelasInduksi[noAkun];
      db.kelasInduksi[noAkun] = {
        noAkun,
        nim: master.nim || '',
        nama: master.nama,
        kelasInduksi: item.kelasInduksi || existing?.kelasInduksi || 'BELUM DIPLOT',
        dosenInduksi: item.dosenInduksi || existing?.dosenInduksi || 'BELUM DITENTUKAN',
        waDosen: item.waDosen !== undefined ? item.waDosen : (existing?.waDosen || ''),
        linkGrup: item.linkGrup !== undefined ? item.linkGrup : (existing?.linkGrup || ''),
        statusGrup: (item.statusGrup || existing?.statusGrup || 'BELUM MASUK GRUP').toUpperCase(),
        updatedAt: new Date().toISOString(),
      };
      if (existing) updated++; else inserted++;
    });
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Data_Kelas_Induksi', actionType: 'INDUKSI_IMPORT',
      summary: `Import Plotting Kelas Induksi: ${inserted} baru, ${updated} diperbarui, ${skipped} dilewati.`,
    });
    writeDb(db);
    return { ok: true, data: { inserted, updated, skipped } };
  }

  // ================= SERTIFIKAT PENDIDIK =================
  if (action === 'serdik.getMhs') {
    const noAkun = payload.noAkun || session.noAkun;
    const p = db.peserta.find((x) => x.noAkun === noAkun);
    if (!p) return { ok: false, message: 'Peserta tidak ditemukan.' };
    const rec = db.serdik[noAkun] || {};
    const lapor = db.laporDiri[noAkun];
    return {
      ok: true,
      data: {
        noAkun: p.noAkun,
        nim: rec.nim || p.nim || '',
        nama: lapor?.namaLengkap || p.nama,
        bidang: p.mapel || '',
        kelas: p.kelas || '',
        linkSertifikat: rec.linkSertifikat || '',
        updatedAt: rec.updatedAt || '',
      },
    };
  }

  if (action === 'serdik.listAdmin') {
    if (session.role !== 'admin' && !hasPermission(session, 'isi_distribusi_serdik') && !hasPermission(session, 'lihat_monitoring')) {
      return { ok: false, message: 'Akses ditolak.' };
    }
    const rows = db.peserta.map((p) => {
      const rec = db.serdik[p.noAkun] || {};
      const lapor = db.laporDiri[p.noAkun];
      return {
        noAkun: p.noAkun,
        nim: rec.nim || p.nim || '',
        nama: lapor?.namaLengkap || p.nama,
        bidang: p.mapel || '',
        kelas: p.kelas || '',
        statusAktif: p.statusAktif || 'Aktif',
        linkSertifikat: rec.linkSertifikat || '',
        updatedAt: rec.updatedAt || '',
      };
    });
    return { ok: true, data: rows };
  }

  if (action === 'serdik.upsert') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const noAkun = String(payload.noAkun || '').trim();
    const nim = String(payload.nim || '').trim();
    const linkSertifikat = String(payload.linkSertifikat || '').trim();
    if (!noAkun) return { ok: false, message: 'Nomor Akun wajib diisi.' };
    const p = db.peserta.find((x) => x.noAkun === noAkun);
    if (p && nim) p.nim = nim;
    db.serdik[noAkun] = {
      noAkun,
      nim,
      nama: p?.nama || payload.nama || '',
      linkSertifikat,
      updatedAt: new Date().toISOString(),
    };
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: noAkun, targetSheet: 'Data_Serdik', actionType: 'UPSERT_SERDIK',
      summary: `Update Sertifikat Pendidik (${nim || '-'})`,
    });
    writeDb(db);
    return { ok: true };
  }

  if (action === 'serdik.importBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    let inserted = 0; let updated = 0; let skipped = 0;
    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      if (!noAkun) { skipped++; return; }
      const p = db.peserta.find((x) => x.noAkun === noAkun);
      if (p && p.statusAktif === 'Non-Aktif') { skipped++; return; }
      const nim = String(item.nim || '').trim();
      const linkSertifikat = String(item.linkSertifikat || '').trim();
      if (p && nim) p.nim = nim;
      const existing = db.serdik[noAkun];
      db.serdik[noAkun] = {
        noAkun,
        nim: nim || existing?.nim || '',
        nama: p?.nama || item.nama || existing?.nama || '',
        linkSertifikat: linkSertifikat || existing?.linkSertifikat || '',
        updatedAt: new Date().toISOString(),
      };
      if (existing) updated++; else inserted++;
    });
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Data_Serdik', actionType: 'SERDIK_IMPORT',
      summary: `Import Sertifikat Pendidik: ${inserted} baru, ${updated} diperbarui, ${skipped} dilewati.`,
    });
    writeDb(db);
    return { ok: true, data: { inserted, updated, skipped } };
  }

  // ================= DISTRIBUSI SERTIFIKAT PENDIDIK =================
  const getMockDistConfig = () => {
    const s = db.settings || {};
    const formOpen = String(s.Serdik_Dist_Form_Open || 'BUKA').toUpperCase() === 'BUKA';
    const pickupOpen = String(s.Serdik_Dist_Pickup_Open || 'BUKA').toUpperCase() === 'BUKA';
    const deliveryOpen = String(s.Serdik_Dist_Delivery_Open || 'BUKA').toUpperCase() === 'BUKA';
    const closedMessage = String(s.Serdik_Dist_Closed_Msg || 'PENGISIAN KONFIRMASI DISTRIBUSI SERDIK SEDANG DITUTUP.');
    const startDate = String(s.Serdik_Dist_Start_Date || '');
    const endDate = String(s.Serdik_Dist_End_Date || '');
    let pickupOptions = [];
    try { pickupOptions = JSON.parse(s.Serdik_Dist_Pickup_Options_JSON || '[]'); } catch {}
    if (!Array.isArray(pickupOptions) || !pickupOptions.length) {
      pickupOptions = ['Senin - Jumat, 09:00 - 15:00 WIB (Loket PPG FITK UIN Jakarta)'];
    }
    let effectiveOpen = formOpen;
    let closedReason = formOpen ? '' : closedMessage;
    const now = Date.now();
    if (effectiveOpen && startDate && isFinite(new Date(startDate).getTime()) && now < new Date(startDate).getTime()) {
      effectiveOpen = false;
      closedReason = `Konfirmasi distribusi Serdik baru dibuka mulai ${startDate.replace('T', ' ')}.`;
    }
    if (effectiveOpen && endDate && isFinite(new Date(endDate).getTime()) && now > new Date(endDate).getTime()) {
      effectiveOpen = false;
      closedReason = `Batas waktu konfirmasi distribusi Serdik berakhir (${endDate.replace('T', ' ')}).`;
    }
    return { formOpen, effectiveOpen, closedMessage, closedReason, startDate, endDate, pickupOpen, deliveryOpen, pickupOptions };
  };

  if (action === 'distribusi.getConfig') {
    return { ok: true, data: getMockDistConfig() };
  }

  if (action === 'distribusi.saveConfig') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const isClosed = payload.formOpen === false || String(payload.formOpen).toUpperCase() === 'TUTUP';
    const closedMsg = String(payload.closedMessage || '');
    db.settings = {
      ...db.settings,
      Serdik_Dist_Form_Open: isClosed ? 'TUTUP' : 'BUKA',
      Serdik_Dist_Pickup_Open: payload.pickupOpen === false || String(payload.pickupOpen).toUpperCase() === 'TUTUP' ? 'TUTUP' : 'BUKA',
      Serdik_Dist_Delivery_Open: payload.deliveryOpen === false || String(payload.deliveryOpen).toUpperCase() === 'TUTUP' ? 'TUTUP' : 'BUKA',
      Serdik_Dist_Closed_Msg: closedMsg,
      Serdik_Dist_Start_Date: String(payload.startDate || ''),
      Serdik_Dist_End_Date: String(payload.endDate || ''),
      Serdik_Dist_Pickup_Options_JSON: JSON.stringify((payload.pickupOptions || []).map((x) => String(x || '').trim()).filter(Boolean)),
    };
    const modIdx = db.moduls.findIndex((m) => m.moduleKey === 'distribusi-serdik');
    if (modIdx !== -1) {
      db.moduls[modIdx] = {
        ...db.moduls[modIdx],
        statusLayanan: isClosed ? 'Tutup' : 'Buka',
        ...(closedMsg.trim() ? { pesanTutup: closedMsg.trim() } : {}),
      };
    }
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'System_Settings', actionType: 'UPDATE_DISTRIBUSI_CONFIG',
      summary: 'Memperbarui Pengaturan Distribusi Sertifikat Pendidik',
    });
    writeDb(db);
    return { ok: true, data: { ...getMockDistConfig(), moduls: [...db.moduls].sort((a, b) => a.urutan - b.urutan) } };
  }

  if (action === 'distribusi.getMhs') {
    const noAkun = payload.noAkun || session.noAkun;
    const p = db.peserta.find((x) => x.noAkun === noAkun);
    if (!p) return { ok: false, message: 'Peserta tidak ditemukan.' };
    const sRec = db.serdik[noAkun] || {};
    const existing = db.distribusiSerdik[noAkun] || null;
    const lapor = db.laporDiri[noAkun];
    return {
      ok: true,
      data: {
        config: getMockDistConfig(),
        student: {
          noAkun: p.noAkun,
          nim: existing?.nim || sRec.nim || p.nim || '',
          nama: lapor?.namaLengkap || p.nama,
          bidangStudi: p.mapel || '-',
          kelas: p.kelas || '-',
        },
        record: existing,
      },
    };
  }

  if (action === 'distribusi.submitMhs') {
    const noAkun = payload.noAkun || session.noAkun;
    if (payload.agreement !== true) return { ok: false, message: 'Wajib menyetujui pernyataan kebenaran data.' };
    const method = String(payload.method || '').toUpperCase();
    if (method !== 'DIAMBIL' && method !== 'DIKIRIM') return { ok: false, message: 'Pilih DIAMBIL atau DIKIRIM.' };
    const phoneNumber = String(payload.phoneNumber || '').trim();
    if (!/^0\d{8,14}$/.test(phoneNumber)) return { ok: false, message: 'No. HP wajib diawali 0 dan 9-15 digit.' };

    const config = getMockDistConfig();
    if (!config.effectiveOpen) return { ok: false, message: config.closedReason || config.closedMessage };
    if (method === 'DIAMBIL' && !config.pickupOpen) return { ok: false, message: 'Metode DIAMBIL sedang ditutup.' };
    if (method === 'DIKIRIM' && !config.deliveryOpen) return { ok: false, message: 'Metode DIKIRIM sedang ditutup.' };

    const p = db.peserta.find((x) => x.noAkun === noAkun);
    if (!p) return { ok: false, message: 'Peserta tidak ditemukan.' };
    const existing = db.distribusiSerdik[noAkun];
    const isEdit = Boolean(existing?.alreadySubmitted);
    if (isEdit && (existing.editCount || 0) >= 1) {
      return { ok: false, message: 'Batas pengisian & edit maksimal 2 kali sudah digunakan. Data terkunci permanen.' };
    }

    let address = { street: '', rt: '', rw: '', village: '', district: '', regency: '', province: '', postalCode: '' };
    let pickupSchedule = '';
    if (method === 'DIAMBIL') {
      pickupSchedule = String(payload.pickupSchedule || '').trim();
      if (!pickupSchedule) return { ok: false, message: 'Pilih jadwal pengambilan.' };
    } else {
      const a = payload.address || {};
      address = {
        street: String(a.street || '').trim().toUpperCase(),
        rt: String(a.rt || '').trim(),
        rw: String(a.rw || '').trim(),
        village: String(a.village || '').trim().toUpperCase(),
        district: String(a.district || '').trim().toUpperCase(),
        regency: String(a.regency || '').trim().toUpperCase(),
        province: String(a.province || '').trim().toUpperCase(),
        postalCode: String(a.postalCode || '').trim(),
      };
      if (!address.street || !address.rt || !address.rw || !address.village || !address.district || !address.regency || !address.province || !address.postalCode) {
        return { ok: false, message: 'Seluruh kolom alamat pengiriman wajib diisi.' };
      }
      if (!/^\d{5}$/.test(address.postalCode)) return { ok: false, message: 'Kode pos harus 5 digit.' };
    }

    const addressText = method === 'DIKIRIM'
      ? `${address.street}, RT ${address.rt} / RW ${address.rw}, ${address.village}, ${address.district}, ${address.regency}, ${address.province}, ${address.postalCode}`
      : '';
    const nextEditCount = isEdit ? 1 : 0;
    const sRec = db.serdik[noAkun] || {};
    const record = {
      ...(existing || {}),
      noAkun,
      nim: sRec.nim || p.nim || '',
      nama: p.nama,
      bidangStudi: p.mapel || '-',
      metode: method,
      jadwalAmbil: pickupSchedule,
      address,
      addressText,
      phoneNumber,
      editCount: nextEditCount,
      submissionCount: isEdit ? 2 : 1,
      remainingEdits: isEdit ? 0 : 1,
      alreadySubmitted: true,
      canEdit: !isEdit,
      tanggalDistribusi: existing?.tanggalDistribusi || '',
      statusDistribusi: existing?.nomorResi && method === 'DIKIRIM'
        ? existing.statusDistribusi
        : (method === 'DIAMBIL' ? 'Belum Diambil' : 'Menunggu Pengiriman'),
      nomorResi: method === 'DIKIRIM' ? (existing?.nomorResi || '') : '',
      trackingUrl: method === 'DIKIRIM' && existing?.nomorResi
        ? `https://www.posindonesia.co.id/id/tracking/${encodeURIComponent(existing.nomorResi)}`
        : '',
      updatedAt: new Date().toISOString(),
      updatedBy: session.nama,
    };
    db.distribusiSerdik[noAkun] = record;
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: noAkun, targetNama: p.nama, targetSheet: 'Status_Distribusi_Serdik',
      actionType: isEdit ? 'UPDATE' : 'CREATE',
      summary: `Konfirmasi Distribusi Serdik (${method}) [${isEdit ? '2/2 Terkunci' : '1/2'}]`,
    });
    writeDb(db);
    return {
      ok: true,
      edited: isEdit,
      message: isEdit
        ? 'Perubahan ke-2 disimpan. Kesempatan edit habis & data terkunci permanen.'
        : 'Data berhasil dikirim. Anda masih memiliki 1 kesempatan edit (maks 2x).',
      data: record,
    };
  }

  if (action === 'distribusi.confirmReceipt') {
    const noAkun = payload.noAkun || session.noAkun;
    const existing = db.distribusiSerdik[noAkun];
    if (!existing) return { ok: false, message: 'Data distribusi belum diisi.' };
    if (existing.metode !== 'DIKIRIM') return { ok: false, message: 'Hanya untuk metode DIKIRIM.' };
    if (existing.konfirmasiSubmitted) return { ok: false, message: 'Konfirmasi penerimaan sudah terkunci.' };
    const status = String(payload.confirmationStatus || '').trim();
    const issue = status === 'Serdik terdapat Kendala' ? String(payload.confirmationIssue || '').trim() : '';
    const note = String(payload.confirmationNote || '').trim();
    if (!status || !note) return { ok: false, message: 'Status & keterangan wajib diisi.' };
    let proofUrl = String(payload.proofUrl || '').trim();
    if (payload.proof?.base64) {
      proofUrl = `data:${payload.proof.mimeType || 'image/jpeg'};base64,${payload.proof.base64}`;
    }
    if (!proofUrl) return { ok: false, message: 'Bukti foto wajib diunggah.' };

    db.distribusiSerdik[noAkun] = {
      ...existing,
      konfirmasiStatus: status,
      konfirmasiKendala: issue,
      konfirmasiCatatan: note,
      konfirmasiBuktiUrl: proofUrl,
      konfirmasiSubmitted: true,
      updatedAt: new Date().toISOString(),
    };
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: noAkun, targetSheet: 'Status_Distribusi_Serdik',
      actionType: 'CONFIRM_SERDIK_RECEIPT',
      summary: `Konfirmasi Penerimaan Serdik: ${status}`,
      catatan: note,
      buktiUrl: proofUrl.startsWith('data:') ? 'Uploaded Foto Bukti (Local)' : proofUrl,
    });
    writeDb(db);
    return { ok: true, message: 'Terima kasih, konfirmasi penerimaan paket Serdik tersimpan.', data: db.distribusiSerdik[noAkun] };
  }

  if (action === 'distribusi.listAdmin') {
    if (session.role !== 'admin' && !hasPermission(session, 'isi_distribusi_serdik') && !hasPermission(session, 'lihat_monitoring')) {
      return { ok: false, message: 'Akses ditolak.' };
    }
    const rows = db.peserta.map((p) => {
      const sRec = db.serdik[p.noAkun] || {};
      const dRec = db.distribusiSerdik[p.noAkun] || null;
      const lapor = db.laporDiri[p.noAkun];
      return {
        noAkun: p.noAkun,
        nim: dRec?.nim || sRec.nim || p.nim || '',
        nama: lapor?.namaLengkap || p.nama,
        bidangStudi: p.mapel || '',
        kelas: p.kelas || '',
        statusAktif: p.statusAktif || 'Aktif',
        linkSertifikat: sRec.linkSertifikat || '',
        metode: dRec?.metode || '',
        jadwalAmbil: dRec?.jadwalAmbil || '',
        addressText: dRec?.addressText || '',
        phoneNumber: dRec?.phoneNumber || lapor?.whatsapp || p.telp || '',
        editCount: dRec?.editCount || 0,
        alreadySubmitted: Boolean(dRec?.alreadySubmitted),
        tanggalDistribusi: dRec?.tanggalDistribusi || '',
        statusDistribusi: dRec?.statusDistribusi || '',
        nomorResi: dRec?.nomorResi || '',
        trackingUrl: dRec?.trackingUrl || '',
        konfirmasiStatus: dRec?.konfirmasiStatus || '',
        konfirmasiKendala: dRec?.konfirmasiKendala || '',
        konfirmasiCatatan: dRec?.konfirmasiCatatan || '',
        konfirmasiBuktiUrl: dRec?.konfirmasiBuktiUrl || '',
        konfirmasiSubmitted: Boolean(dRec?.konfirmasiSubmitted),
      };
    });
    return { ok: true, data: { config: getMockDistConfig(), rows } };
  }

  if (action === 'distribusi.saveStatusAdmin') {
    if (session.role !== 'admin' && !hasPermission(session, 'isi_distribusi_serdik')) {
      return { ok: false, message: 'Akses ditolak.' };
    }
    const noAkun = String(payload.noAkun || '').trim();
    const act = String(payload.action || '').toUpperCase();
    const dateStr = String(payload.distributionDate || '').trim();
    const p = db.peserta.find((x) => x.noAkun === noAkun);
    const existing = db.distribusiSerdik[noAkun] || {};
    let statusText = '';
    let trackingNumber = '';
    let nextMethod = existing.metode || String(payload.metode || '').toUpperCase();

    if (act === 'OWN') {
      statusText = 'Diambil Oleh Yang Bersangkutan';
      nextMethod = nextMethod || 'DIAMBIL';
    } else if (act === 'AUTHORIZED') {
      statusText = `Diambil melalui Surat Kuasa oleh ${String(payload.authorizedName || '').trim()}`;
      nextMethod = nextMethod || 'DIAMBIL';
    } else if (act === 'SHIPPED') {
      trackingNumber = String(payload.trackingNumber || '').trim();
      statusText = `Dikirim dengan nomor resi ${trackingNumber}`;
      nextMethod = 'DIKIRIM';
    } else if (act === 'CUSTOM') {
      statusText = String(payload.statusDistribusi || '').trim();
      trackingNumber = String(payload.trackingNumber || '').trim();
    }
    const trackingUrl = nextMethod === 'DIKIRIM' && trackingNumber
      ? `https://www.posindonesia.co.id/id/tracking/${encodeURIComponent(trackingNumber)}`
      : '';

    db.distribusiSerdik[noAkun] = {
      ...existing,
      noAkun,
      nim: existing.nim || db.serdik[noAkun]?.nim || p?.nim || '',
      nama: p?.nama || existing.nama || '',
      bidangStudi: p?.mapel || existing.bidangStudi || '',
      metode: nextMethod,
      tanggalDistribusi: dateStr,
      statusDistribusi: statusText,
      nomorResi: trackingNumber,
      trackingUrl,
      updatedAt: new Date().toISOString(),
      updatedBy: session.nama,
    };
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: noAkun, targetSheet: 'Status_Distribusi_Serdik',
      actionType: 'UPDATE_DISTRIBUSI_STATUS',
      summary: `Isi Status Distribusi Serdik: ${statusText}`,
    });
    writeDb(db);
    return { ok: true };
  }

  if (action === 'distribusi.importStatusBatch') {
    if (session.role !== 'admin' && !hasPermission(session, 'isi_distribusi_serdik')) {
      return { ok: false, message: 'Akses ditolak.' };
    }
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    let inserted = 0; let updated = 0; let skipped = 0;
    rows.forEach((item) => {
      const noAkun = String(item.noAkun || '').trim();
      if (!noAkun) { skipped++; return; }
      const p = db.peserta.find((x) => x.noAkun === noAkun);
      if (p && p.statusAktif === 'Non-Aktif') { skipped++; return; }
      const existing = db.distribusiSerdik[noAkun];
      const metode = String(item.metode || existing?.metode || '').toUpperCase();
      const resi = String(item.nomorResi || existing?.nomorResi || '').trim();
      const effectiveMethod = metode || (resi ? 'DIKIRIM' : '');
      const status = String(item.statusDistribusi || existing?.statusDistribusi || (resi ? `Dikirim dengan nomor resi ${resi}` : '')).trim();
      const trackingUrl = effectiveMethod === 'DIKIRIM' && resi
        ? `https://www.posindonesia.co.id/id/tracking/${encodeURIComponent(resi)}`
        : '';
      db.distribusiSerdik[noAkun] = {
        ...(existing || {}),
        noAkun,
        nim: existing?.nim || db.serdik[noAkun]?.nim || p?.nim || '',
        nama: p?.nama || item.nama || existing?.nama || '',
        bidangStudi: p?.mapel || existing?.bidangStudi || '',
        metode: effectiveMethod,
        tanggalDistribusi: String(item.tanggalDistribusi || existing?.tanggalDistribusi || '').trim(),
        statusDistribusi: status,
        nomorResi: resi,
        trackingUrl,
        updatedAt: new Date().toISOString(),
        updatedBy: session.nama,
      };
      if (existing) updated++; else inserted++;
    });
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetSheet: 'Status_Distribusi_Serdik', actionType: 'DISTRIBUSI_IMPORT',
      summary: `Import Status Distribusi Serdik: ${inserted} baru, ${updated} diperbarui, ${skipped} dilewati.`,
    });
    writeDb(db);
    return { ok: true, data: { inserted, updated, skipped } };
  }

  if (action === 'admin.importNimBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    if (!rows.length) return { ok: false, message: 'Data NIM kosong.' };
    const normAkun = (v) => {
      const cleaned = String(v || '').trim().replace(/^'/, '').replace(/\s+/g, '');
      return /^\d+$/.test(cleaned) ? cleaned.replace(/^0+(?=\d)/, '') : cleaned.toUpperCase();
    };
    const byNorm = new Map();
    db.peserta.forEach((p) => {
      const k = normAkun(p.noAkun);
      if (k) byNorm.set(k, p);
    });
    let updated = 0;
    let skipped = 0;
    rows.forEach((item) => {
      const k = normAkun(item.noAkun);
      const nim = String(item.nim || '').trim();
      const target = k ? byNorm.get(k) : null;
      if (!target || !nim || target.statusAktif === 'Non-Aktif') {
        skipped++;
        return;
      }
      target.nim = nim;
      if (db.serdik[target.noAkun]) {
        db.serdik[target.noAkun].nim = nim;
      }
      updated++;
    });
    appendLog(db, {
      actorRole: session.role,
      actorId: session.userId,
      actorName: session.nama,
      targetSheet: 'Data_Peserta',
      actionType: 'NIM_IMPORT',
      summary: `Upload Batch NIM Peserta (kunci Nomor Akun): ${updated} diperbarui, ${skipped} dilewati.`,
    });
    writeDb(db);
    return { ok: true, data: { inserted: 0, updated, skipped } };
  }

  // ==================== VERIFIKASI IDENTITAS SERDIK (MOCK) ====================
  if (!db.verifIdentitas) db.verifIdentitas = {};
  if (!db.skl) db.skl = {};
  if (!db.sklConfig) {
    db.sklConfig = {
      templateUrl: 'https://docs.google.com/document/d/1exampleTemplateSKL/edit',
      templateDocId: '1exampleTemplateSKL',
      templateName: 'Template_SKL_PPG_UIN_Jakarta.gdoc',
      placeholders: ['{{NAMA LENGKAP}}', '{{TEMPAT LAHIR}}', '{{TANGGAL LAHIR}}', '{{NIM}}', '{{BIDANG STUDI}}', '{{PISN}}', '{{BARCODE_VALIDASI}}'],
      fieldMapping: {
        '{{NAMA LENGKAP}}': 'namaFinal',
        '{{TEMPAT LAHIR}}': 'tempatLahirFinal',
        '{{TANGGAL LAHIR}}': 'tanggalLahirFinal',
        '{{NIM}}': 'nim',
        '{{BIDANG STUDI}}': 'bidangStudi',
        '{{PISN}}': 'pisn',
        '{{BARCODE_VALIDASI}}': 'qrValidasi',
      },
      staticValues: {},
      saveWordCopy: true,
      qrBaseUrl: '',
      nomorSuratPrefix: 'B-PPG/FITK/SKL/2026',
      tanggalTerbit: '',
      fileNameFormat: 'SKL_{noAkun}_{nama}',
      folderInfo: {
        template: '03_Generate_SKL/Template_SKL',
        pdf: '03_Generate_SKL/PDF_Hasil_SKL/{Kelas}',
        word: '03_Generate_SKL/Word_Hasil_SKL/{Kelas}',
      },
      availableFields: [
        { key: 'namaFinal', label: 'Nama Lengkap (Final)', group: 'Identitas Utama' },
        { key: 'nikFinal', label: 'NIK (Final)', group: 'Identitas Utama' },
        { key: 'tempatLahirFinal', label: 'Tempat Lahir (Final)', group: 'Identitas Utama' },
        { key: 'tanggalLahirFinal', label: 'Tanggal Lahir (Format Indonesia)', group: 'Identitas Utama' },
        { key: 'ttlFinal', label: 'Tempat, Tanggal Lahir (Gabung)', group: 'Identitas Utama' },
        { key: 'noAkun', label: 'Nomor Akun / No Peserta', group: 'Akademik & Sertifikat' },
        { key: 'nim', label: 'NIM PPG', group: 'Akademik & Sertifikat' },
        { key: 'bidangStudi', label: 'Bidang Studi / Prodi', group: 'Akademik & Sertifikat' },
        { key: 'kelas', label: 'Kelas', group: 'Akademik & Sertifikat' },
        { key: 'pisn', label: 'PISN', group: 'Akademik & Sertifikat' },
        { key: 'noRegister', label: 'Nomor Register', group: 'Akademik & Sertifikat' },
        { key: 'noSeri', label: 'Nomor Seri Sertifikat', group: 'Akademik & Sertifikat' },
        { key: 'jenisPpg', label: 'Jenis PPG (mis. Dalam Jabatan)', group: 'Akademik & Sertifikat' },
        { key: 'provinsi', label: 'Provinsi Domisili (Final)', group: 'Domisili & Kontak' },
        { key: 'kabupaten', label: 'Kabupaten/Kota Domisili (Final)', group: 'Domisili & Kontak' },
        { key: 'kecamatan', label: 'Kecamatan Domisili (Final)', group: 'Domisili & Kontak' },
        { key: 'kelurahan', label: 'Kelurahan/Desa Domisili (Final)', group: 'Domisili & Kontak' },
        { key: 'qrValidasi', label: 'Barcode / QR Code Validasi Sah (Gambar)', group: 'Validasi & Surat' },
        { key: 'kodeValidasi', label: 'Kode Validasi SKL (Teks)', group: 'Validasi & Surat' },
        { key: 'tanggalTerbitSkl', label: 'Tanggal Terbit SKL', group: 'Validasi & Surat' },
        { key: 'nomorSuratSkl', label: 'Nomor Surat SKL', group: 'Validasi & Surat' },
        { key: 'staticText', label: 'Teks Tetap / Manual', group: 'Validasi & Surat' },
      ],
    };
  }
  if (!db.driveLogs) db.driveLogs = [];

  const getMockSourceIdentity = (noAkun) => {
    const p = db.peserta.find((x) => x.noAkun === noAkun);
    if (!p) return null;
    const ld = (db.laporDiri && db.laporDiri[noAkun]) || null;
    const sd = (db.serdik && db.serdik[noAkun]) || {};
    return {
      noAkun: p.noAkun,
      nim: sd.nim || (p.nim && p.nim !== '-' ? p.nim : ''),
      bidangStudi: p.mapel || '',
      kelas: p.kelas || 'Belum Diplot',
      statusAktif: p.statusAktif || 'Aktif',
      nik: p.nik || '',
      nama: String((ld && (ld.namaIjazahS1 || ld.namaLengkap)) || p.namaIjazah || p.nama || '').toUpperCase(),
      tempatLahir: String((ld && ld.tempatlahir) || p.tempatLahir || '').toUpperCase(),
      tanggalLahir: (ld && ld.tanggallahir) || p.tanggalLahir || '1990-01-01',
      provinsi: String((ld && ld.dom_prov_nama) || p.provinsi || '').toUpperCase(),
      kabupaten: String((ld && ld.dom_kab_nama) || p.kabupaten || '').toUpperCase(),
      kecamatan: String((ld && ld.dom_kec_nama) || p.kecamatan || '').toUpperCase(),
      kelurahan: String((ld && ld.dom_kel_nama) || p.kelurahan || '').toUpperCase(),
      sumberAwal: ld ? 'Hasil Lapor Diri' : 'Master Peserta',
      hasLaporDiri: Boolean(ld),
      ijazahS1LaporDiri: (ld && ld.ijazahS1) || '',
    };
  };

  if (action === 'verifIdentitas.getMhs') {
    const targetAkun = session.role === 'user' ? session.userId : payload.noAkun;
    const source = getMockSourceIdentity(targetAkun);
    if (!source) return { ok: false, message: 'Data peserta tidak ditemukan.' };
    const record = db.verifIdentitas[targetAkun] || null;
    return { ok: true, data: { source, record, sudahVerifikasi: Boolean(record && record.sudahVerifikasi) } };
  }

  if (action === 'verifIdentitas.submit') {
    const targetAkun = session.role === 'user' ? session.userId : payload.noAkun;
    const source = getMockSourceIdentity(targetAkun);
    if (!source) return { ok: false, message: 'Data peserta tidak ditemukan.' };
    if (db.verifIdentitas[targetAkun]?.sudahVerifikasi) {
      return { ok: false, message: 'Identitas Anda sudah diverifikasi dan terkunci permanen.' };
    }
    const nikStatus = payload.nikStatus === 'Tidak Sesuai' ? 'Tidak Sesuai' : 'Sesuai';
    const namaStatus = payload.namaStatus === 'Tidak Sesuai' ? 'Tidak Sesuai' : 'Sesuai';
    const tempatLahirStatus = payload.tempatLahirStatus === 'Tidak Sesuai' ? 'Tidak Sesuai' : 'Sesuai';
    const tanggalLahirStatus = payload.tanggalLahirStatus === 'Tidak Sesuai' ? 'Tidak Sesuai' : 'Sesuai';
    const adaPerbaikan = [nikStatus, namaStatus, tempatLahirStatus, tanggalLahirStatus].includes('Tidak Sesuai');
    const nikFinal = nikStatus === 'Tidak Sesuai' ? String(payload.nikPerbaikan || '') : source.nik;
    const namaFinal = (namaStatus === 'Tidak Sesuai' ? String(payload.namaPerbaikan || '') : source.nama).toUpperCase();
    const tempatLahirFinal = (tempatLahirStatus === 'Tidak Sesuai' ? String(payload.tempatLahirPerbaikan || '') : source.tempatLahir).toUpperCase();
    const tanggalLahirFinal = tanggalLahirStatus === 'Tidak Sesuai' ? String(payload.tanggalLahirPerbaikan || '') : source.tanggalLahir;
    const linkIjazahPerbaikan = adaPerbaikan
      ? (payload.fileIjazah ? `https://drive.google.com/file/d/mock-ijazah-${targetAkun}/view` : payload.linkIjazahPerbaikan || '')
      : '';
    const rec = {
      noAkun: targetAkun,
      nim: source.nim,
      bidangStudi: source.bidangStudi,
      kelas: source.kelas,
      nikAwal: source.nik, nikStatus, nikPerbaikan: nikStatus === 'Tidak Sesuai' ? nikFinal : '', nikFinal,
      namaAwal: source.nama, namaStatus, namaPerbaikan: namaStatus === 'Tidak Sesuai' ? namaFinal : '', namaFinal,
      tempatLahirAwal: source.tempatLahir, tempatLahirStatus, tempatLahirPerbaikan: tempatLahirStatus === 'Tidak Sesuai' ? tempatLahirFinal : '', tempatLahirFinal,
      tanggalLahirAwal: source.tanggalLahir, tanggalLahirStatus, tanggalLahirPerbaikan: tanggalLahirStatus === 'Tidak Sesuai' ? tanggalLahirFinal : '', tanggalLahirFinal,
      provinsi: String(payload.provinsi || source.provinsi).toUpperCase(),
      kabupaten: String(payload.kabupaten || source.kabupaten).toUpperCase(),
      kecamatan: String(payload.kecamatan || source.kecamatan).toUpperCase(),
      kelurahan: String(payload.kelurahan || source.kelurahan).toUpperCase(),
      adaPerbaikan,
      rangkumanValidasi: adaPerbaikan ? 'Tidak Sesuai' : 'Sesuai',
      linkIjazahPerbaikan,
      folderPath: adaPerbaikan ? `/02_Verifikasi_Identitas_Serdik/Scan_Ijazah_Perbaikan/${source.kelas}` : '',
      verifiedAt: new Date().toISOString(),
      verifiedBy: session.nama,
      sudahVerifikasi: true,
    };
    db.verifIdentitas[targetAkun] = rec;
    // Data_Peserta & Data_Lapor_Diri TIDAK ditimpa agar masing-masing tetap memiliki rumah terpisah.
    if (adaPerbaikan) {
      db.driveLogs.unshift({
        fileId: `mock-ijazah-${targetAkun}`,
        timestamp: new Date().toISOString(),
        kategori: 'Verifikasi Identitas - Scan Ijazah',
        folderPath: rec.folderPath,
        namaFile: `${targetAkun}_IJAZAH_PERBAIKAN.pdf`,
        tipeFile: 'PDF',
        noAkun: targetAkun,
        namaPeserta: namaFinal,
        kelas: source.kelas,
        urlFile: linkIjazahPerbaikan,
        dibuatOleh: session.nama,
      });
    }
    appendLog(db, {
      actorRole: session.role, actorId: session.userId, actorName: session.nama,
      targetNoAkun: targetAkun, targetNama: namaFinal, targetSheet: 'Data_Verifikasi_Identitas',
      actionType: 'VERIFIKASI_IDENTITAS',
      summary: `Verifikasi Identitas Serdik terkunci (${adaPerbaikan ? 'Ada Perbaikan' : 'Semua Sesuai'})`,
    });
    writeDb(db);
    return { ok: true, message: 'Verifikasi Identitas berhasil disimpan & dikunci.', data: { source: getMockSourceIdentity(targetAkun), record: rec, sudahVerifikasi: true } };
  }

  if (action === 'verifIdentitas.listAdmin') {
    const rows = db.peserta.map((p) => {
      const s = getMockSourceIdentity(p.noAkun);
      const v = db.verifIdentitas[p.noAkun] || null;
      return {
        noAkun: p.noAkun,
        nim: s?.nim || '',
        bidangStudi: p.mapel || '',
        kelas: p.kelas || 'Belum Diplot',
        statusAktif: p.statusAktif || 'Aktif',
        hasLaporDiri: Boolean(s?.hasLaporDiri),
        sudahVerifikasi: Boolean(v?.sudahVerifikasi),
        adaPerbaikan: Boolean(v?.adaPerbaikan),
        rangkumanValidasi: v ? (v.rangkumanValidasi || (v.adaPerbaikan ? 'Tidak Sesuai' : 'Sesuai')) : '',
        nikAwal: v ? v.nikAwal : s?.nik || '',
        nikStatus: v?.nikStatus || '',
        nikPerbaikan: v?.nikPerbaikan || '',
        nikFinal: v ? v.nikFinal : s?.nik || '',
        namaAwal: v ? v.namaAwal : s?.nama || '',
        namaStatus: v?.namaStatus || '',
        namaPerbaikan: v?.namaPerbaikan || '',
        namaFinal: v ? v.namaFinal : s?.nama || '',
        tempatLahirAwal: v ? v.tempatLahirAwal : s?.tempatLahir || '',
        tempatLahirStatus: v?.tempatLahirStatus || '',
        tempatLahirPerbaikan: v?.tempatLahirPerbaikan || '',
        tempatLahirFinal: v ? v.tempatLahirFinal : s?.tempatLahir || '',
        tanggalLahirAwal: v ? v.tanggalLahirAwal : s?.tanggalLahir || '',
        tanggalLahirStatus: v?.tanggalLahirStatus || '',
        tanggalLahirPerbaikan: v?.tanggalLahirPerbaikan || '',
        tanggalLahirFinal: v ? v.tanggalLahirFinal : s?.tanggalLahir || '',
        provinsi: v ? v.provinsi : s?.provinsi || '',
        kabupaten: v ? v.kabupaten : s?.kabupaten || '',
        kecamatan: v ? v.kecamatan : s?.kecamatan || '',
        kelurahan: v ? v.kelurahan : s?.kelurahan || '',
        linkIjazahPerbaikan: v?.linkIjazahPerbaikan || '',
        verifiedAt: v?.verifiedAt || '',
        verifiedBy: v?.verifiedBy || '',
      };
    });
    return { ok: true, data: { rows } };
  }

  if (action === 'verifIdentitas.reset') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    delete db.verifIdentitas[payload.noAkun];
    writeDb(db);
    return { ok: true, message: 'Kunci Verifikasi Identitas berhasil dibuka.' };
  }

  // ==================== GENERATE SKL (MOCK) ====================
  if (action === 'skl.getConfig') {
    return { ok: true, data: db.sklConfig };
  }

  if (action === 'skl.saveConfig') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    db.sklConfig = { ...db.sklConfig, ...payload };
    writeDb(db);
    return { ok: true, data: db.sklConfig };
  }

  if (action === 'skl.uploadTemplate') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const docId = `mock-gdoc-${Date.now()}`;
    const url = `https://docs.google.com/document/d/${docId}/edit`;
    db.driveLogs.unshift({
      fileId: docId,
      timestamp: new Date().toISOString(),
      kategori: 'Generate SKL - Template Word',
      folderPath: '/03_Generate_SKL/Template_SKL',
      namaFile: payload.fileName || 'Template_SKL.docx',
      tipeFile: 'DOCX',
      noAkun: '',
      namaPeserta: '',
      kelas: '',
      urlFile: url,
      dibuatOleh: session.nama,
    });
    writeDb(db);
    return {
      ok: true,
      data: {
        converted: true,
        templateDocId: docId,
        templateUrl: url,
        templateName: payload.fileName || 'Template_SKL.docx',
        folderPath: '/03_Generate_SKL/Template_SKL',
        placeholders: db.sklConfig.placeholders,
        suggestedMapping: db.sklConfig.fieldMapping,
        message: 'Template berhasil diunggah ke /03_Generate_SKL/Template_SKL (Simulasi Lokal).',
      },
    };
  }

  if (action === 'skl.scanTemplate') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const docId = String(payload.templateUrl || db.sklConfig.templateDocId || '1exampleTemplateSKL');
    db.sklConfig.templateUrl = payload.templateUrl || db.sklConfig.templateUrl;
    db.sklConfig.templateDocId = docId;
    writeDb(db);
    return {
      ok: true,
      data: {
        templateDocId: docId,
        templateUrl: db.sklConfig.templateUrl,
        templateName: db.sklConfig.templateName,
        placeholders: db.sklConfig.placeholders,
        fieldMapping: db.sklConfig.fieldMapping,
        availableFields: db.sklConfig.availableFields,
      },
    };
  }

  const buildMockSklStudent = (noAkun) => {
    const p = db.peserta.find((x) => x.noAkun === noAkun);
    if (!p) return null;
    const ld = (db.laporDiri && db.laporDiri[noAkun]) || null;
    const v = db.verifIdentitas[noAkun] || null;
    const sd = (db.serdik && db.serdik[noAkun]) || {};
    const existingSkl = db.skl[noAkun] || null;
    const useVerif = Boolean(v?.sudahVerifikasi);
    const sumberData = useVerif ? 'Verifikasi Identitas' : ld ? 'Lapor Diri' : 'Master Peserta';
    const kodeValidasi = existingSkl?.kodeValidasi || `SKL-${noAkun.slice(-6)}`;
    return {
      noAkun: p.noAkun,
      nim: existingSkl?.nim || sd.nim || p.nim || '-',
      nikFinal: (useVerif && v.nikFinal) || p.nik || '-',
      namaFinal: (useVerif && v.namaFinal) || (ld && (ld.namaIjazahS1 || ld.namaLengkap)) || p.nama || '-',
      tempatLahirFinal: (useVerif && v.tempatLahirFinal) || (ld && ld.tempatlahir) || p.tempatLahir || '-',
      tanggalLahirFinal: (useVerif && v.tanggalLahirFinal) || (ld && ld.tanggallahir) || p.tanggalLahir || '-',
      bidangStudi: p.mapel || '-',
      kelas: p.kelas || 'Belum Diplot',
      pisn: existingSkl?.pisn || '-',
      noRegister: existingSkl?.noRegister || '-',
      noSeri: existingSkl?.noSeri || '-',
      sumberData,
      kodeValidasi,
      existingSkl,
    };
  };

  if (action === 'skl.getMhs') {
    const targetAkun = session.role === 'user' ? session.userId : payload.noAkun;
    const student = buildMockSklStudent(targetAkun);
    if (!student) return { ok: false, message: 'Peserta tidak ditemukan.' };
    return { ok: true, data: { student, skl: student.existingSkl, templateReady: Boolean(db.sklConfig.templateDocId), saveWordCopy: db.sklConfig.saveWordCopy } };
  }

  if (action === 'skl.generate') {
    const targetAkun = session.role === 'user' ? session.userId : payload.noAkun;
    const student = buildMockSklStudent(targetAkun);
    if (!student) return { ok: false, message: 'Peserta tidak ditemukan.' };
    const folderPath = `/03_Generate_SKL/PDF_Hasil_SKL/${student.kelas}`;
    const pdfUrl = `https://drive.google.com/file/d/mock-skl-${targetAkun}/view`;
    const wordUrl = db.sklConfig.saveWordCopy ? `https://drive.google.com/file/d/mock-skl-word-${targetAkun}/view` : '';
    const existingSkl = db.skl[targetAkun];
    const maxSeq = Object.values(db.skl).reduce((m, rec) => Math.max(m, Number(rec.noUrutSkl || 0)), 0);
    const seqNum = existingSkl?.noUrutSkl > 0 ? existingSkl.noUrutSkl : maxSeq + 1;
    const seq4 = String(seqNum).padStart(4, '0');
    const tplPrefix = String(db.sklConfig.nomorSuratPrefix || '').trim();
    const nomorSuratSkl = existingSkl?.nomorSuratSkl || (
      tplPrefix
        ? (/\{\{\s*nomor\s*surat\s*\}\}/i.test(tplPrefix) ? tplPrefix.replace(/\{\{\s*nomor\s*surat\s*\}\}/gi, seq4) : `${tplPrefix}/${seq4}`)
        : student.kodeValidasi
    );
    const sklRec = {
      noAkun: student.noAkun,
      nim: student.nim,
      namaFinal: student.namaFinal,
      bidangStudi: student.bidangStudi,
      kelas: student.kelas,
      pisn: student.pisn === '-' ? '' : student.pisn,
      noRegister: student.noRegister === '-' ? '' : student.noRegister,
      noSeri: student.noSeri === '-' ? '' : student.noSeri,
      sumberData: student.sumberData,
      kodeValidasi: student.kodeValidasi,
      noUrutSkl: seqNum,
      nomorSuratSkl,
      linkPdf: pdfUrl,
      linkWord: wordUrl,
      folderPath,
      downloadCount: db.skl[targetAkun]?.downloadCount || 0,
      generatedAt: new Date().toISOString(),
      lastDownloadedAt: db.skl[targetAkun]?.lastDownloadedAt || '',
    };
    db.skl[targetAkun] = sklRec;
    db.driveLogs.unshift({
      fileId: `mock-skl-${targetAkun}`,
      timestamp: new Date().toISOString(),
      kategori: 'Generate SKL - PDF',
      folderPath,
      namaFile: `SKL_${targetAkun}_${student.namaFinal}.pdf`,
      tipeFile: 'PDF',
      noAkun: targetAkun,
      namaPeserta: student.namaFinal,
      kelas: student.kelas,
      urlFile: pdfUrl,
      dibuatOleh: session.nama,
    });
    writeDb(db);
    return { ok: true, message: `SKL berhasil di-generate (${student.sumberData}).`, data: { student: buildMockSklStudent(targetAkun), skl: sklRec } };
  }

  if (action === 'skl.recordDownload') {
    const targetAkun = session.role === 'user' ? session.userId : payload.noAkun;
    if (!db.skl[targetAkun]) return { ok: false, message: 'SKL belum di-generate.' };
    db.skl[targetAkun].downloadCount = Number(db.skl[targetAkun].downloadCount || 0) + 1;
    db.skl[targetAkun].lastDownloadedAt = new Date().toISOString();
    writeDb(db);
    return { ok: true, data: { downloadCount: db.skl[targetAkun].downloadCount, lastDownloadedAt: db.skl[targetAkun].lastDownloadedAt } };
  }

  if (action === 'skl.listAdmin') {
    const rows = db.peserta.map((p) => {
      const ld = (db.laporDiri && db.laporDiri[p.noAkun]) || null;
      const v = db.verifIdentitas[p.noAkun] || null;
      const s = db.skl[p.noAkun] || null;
      const sd = (db.serdik && db.serdik[p.noAkun]) || {};
      const useVerif = Boolean(v?.sudahVerifikasi);
      const resolvedSumber = useVerif ? 'Verifikasi Identitas' : ld ? 'Lapor Diri' : 'Master Peserta';
      return {
        noAkun: p.noAkun,
        nim: s?.nim || sd.nim || p.nim || '',
        nama: (useVerif && v.namaFinal) || (ld && (ld.namaIjazahS1 || ld.namaLengkap)) || p.nama,
        nikFinal: (useVerif && v.nikFinal) || p.nik || '',
        tempatLahirFinal: (useVerif && v.tempatLahirFinal) || (ld && ld.tempatlahir) || p.tempatLahir || '',
        tanggalLahirFinal: (useVerif && v.tanggalLahirFinal) || (ld && ld.tanggallahir) || p.tanggalLahir || '',
        bidangStudi: p.mapel || '',
        kelas: p.kelas || 'Belum Diplot',
        statusAktif: p.statusAktif || 'Aktif',
        identitasVerified: useVerif,
        hasLaporDiri: Boolean(ld),
        resolvedSumberData: resolvedSumber,
        pisn: s?.pisn || '',
        noRegister: s?.noRegister || '',
        noSeri: s?.noSeri || '',
        jenisPpg: s?.jenisPpg || 'Dalam Jabatan',
        sudahGenerate: Boolean(s?.linkPdf),
        sudahDownload: Boolean(s && Number(s.downloadCount || 0) > 0),
        downloadCount: s ? Number(s.downloadCount || 0) : 0,
        sumberData: s?.sumberData || resolvedSumber,
        kodeValidasi: s?.kodeValidasi || '',
        linkPdf: s?.linkPdf || '',
        linkWord: s?.linkWord || '',
        folderPath: s?.folderPath || '',
        generatedAt: s?.generatedAt || '',
        lastDownloadedAt: s?.lastDownloadedAt || '',
      };
    });
    return { ok: true, data: { config: db.sklConfig, rows } };
  }

  if (action === 'skl.saveMeta') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    if (!db.skl[payload.noAkun]) {
      db.skl[payload.noAkun] = { noAkun: payload.noAkun, downloadCount: 0 };
    }
    db.skl[payload.noAkun].pisn = payload.pisn || '';
    db.skl[payload.noAkun].noRegister = payload.noRegister || '';
    db.skl[payload.noAkun].noSeri = payload.noSeri || '';
    db.skl[payload.noAkun].jenisPpg = payload.jenisPpg || 'Dalam Jabatan';
    writeDb(db);
    return { ok: true };
  }

  if (action === 'skl.importMetaBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    let inserted = 0; let updated = 0; let skipped = 0;
    rows.forEach((item) => {
      const ak = String(item.noAkun || '').trim();
      if (!ak) { skipped++; return; }
      const existed = Boolean(db.skl[ak]);
      if (!existed) db.skl[ak] = { noAkun: ak, downloadCount: 0 };
      const ld = (db.laporDiri && db.laporDiri[ak]) || null;
      const v = db.verifIdentitas?.[ak] || null;
      const useVerif = Boolean(v?.sudahVerifikasi);
      const pObj = db.peserta.find((x) => x.noAkun === ak);
      if (item.nim) db.skl[ak].nim = item.nim;
      db.skl[ak].namaFinal = (useVerif && v.namaFinal) || (ld && (ld.namaIjazahS1 || ld.namaLengkap)) || pObj?.nama || item.nama || '';
      db.skl[ak].sumberData = useVerif ? 'Verifikasi Identitas' : ld ? 'Lapor Diri' : 'Master Peserta';
      if (item.pisn) db.skl[ak].pisn = item.pisn;
      if (item.noRegister) db.skl[ak].noRegister = item.noRegister;
      if (item.noSeri) db.skl[ak].noSeri = item.noSeri;
      if (item.jenisPpg) db.skl[ak].jenisPpg = item.jenisPpg;
      if (existed) updated++; else inserted++;
    });
    writeDb(db);
    return { ok: true, data: { inserted, updated, skipped } };
  }

  if (action === 'skl.getDriveLogs') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    return { ok: true, data: db.driveLogs || [] };
  }

  if (action === 'admin.resetDefaultModuls') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    db.moduls = structuredClone(INITIAL_DB.moduls);
    writeDb(db);
    return { ok: true, data: db.moduls };
  }

  if (action === 'kelas.importKonfirmasiWalasBatch') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    let updated = 0; let skipped = 0;
    rows.forEach((item) => {
      const ak = String(item.noAkun || '').trim();
      const target = db.peserta.find((p) => p.noAkun === ak && p.statusAktif !== 'Non-Aktif');
      if (!target) { skipped++; return; }
      const rawKet = String(item.keterangan || '').trim();
      let val = rawKet;
      if (/^sudah(\s+masuk\s+grup)?$/i.test(rawKet)) val = 'Sudah Masuk Grup';
      else if (/^belum(\s+masuk\s+grup)?$/i.test(rawKet)) val = 'Belum masuk grup';
      else if (/^belum\s+masuk\s+grup\s*[,:-]?\s*(.+)$/i.test(rawKet)) {
        const m = rawKet.match(/^belum\s+masuk\s+grup\s*[,:-]?\s*(.+)$/i);
        val = `Belum masuk grup, ${m[1].trim()}`;
      }
      target.statusGrupWa = val;
      updated++;
    });
    writeDb(db);
    return { ok: true, data: { updated, skipped } };
  }

  // ==================== WEB OF SERVICES (MOCK) ====================
  if (!Array.isArray(db.wosTokens)) db.wosTokens = [];
  if (!Array.isArray(db.wosLogs)) db.wosLogs = [];

  const mockWosDataset = (dataset, filters = {}) => {
    const q = String(filters.search || '').trim().toLowerCase();
    const limit = Math.min(20, Math.max(1, Number(filters.limit || 5)));
    if (dataset === 'ping') return { total: 1, items: [{ status: 'OK', time: new Date().toISOString() }] };
    if (dataset === 'ringkasan') {
      return {
        total: 1,
        items: [{
          peserta: db.peserta?.length || 0,
          laporDiri: Object.keys(db.laporDiri || {}).length,
          rpl: Object.keys(db.rpl || {}).length,
          nilaiRplLptk: Object.keys(db.rplScores || {}).length,
          nilaiRplPusat: Object.keys(db.rplScoresPusat || {}).length,
          praUkin: Object.keys(db.praUkin || {}).length,
          verifIdentitas: Object.keys(db.verifIdentitas || {}).length,
          skl: Object.keys(db.skl || {}).length,
          serdik: Object.keys(db.serdik || {}).length,
          distribusiSerdik: Object.keys(db.distribusiSerdik || {}).length,
          kelasInduksi: Object.keys(db.kelasInduksi || {}).length,
        }],
      };
    }
    let arr = [];
    if (dataset === 'peserta') {
      arr = (db.peserta || []).map((p) => ({
        noAkun: p.noAkun, nim: p.nim || '-', nama: p.nama, bidangStudi: p.mapel || '-', kelas: p.kelas || '-', statusAktif: p.statusAktif || 'Aktif', waliKelas: p.waliKelas || '-',
      }));
    } else if (dataset === 'lapor_diri') {
      arr = Object.entries(db.laporDiri || {}).map(([noAkun, d]) => ({ noAkun, nama: d.namaLengkap || '-', ptS1: d.s1Univ || '-', prodiS1: d.s1Prodi || '-', statusRevisi: d.revisiStatus || 0 }));
    } else if (dataset === 'rpl') {
      arr = Object.entries(db.rpl || {}).map(([noAkun, d]) => ({ noAkun, verifStatus: d.verifStatus || '-', nilaiLptk: db.rplScores?.[noAkun] || null, nilaiPusat: db.rplScoresPusat?.[noAkun] || null }));
    } else if (dataset === 'pra_ukin') {
      arr = Object.entries(db.praUkin || {}).map(([noAkun, d]) => ({ noAkun, ...d }));
    } else if (dataset === 'skl') {
      arr = Object.entries(db.skl || {}).map(([noAkun, d]) => ({ noAkun, nim: d.nim || '-', pisn: d.pisn || '', kodeValidasi: d.kodeValidasi || '', linkPdf: d.linkPdf || '' }));
    } else if (dataset === 'serdik') {
      arr = Object.entries(db.serdik || {}).map(([noAkun, d]) => ({ noAkun, ...d }));
    } else if (dataset === 'distribusi_serdik') {
      arr = Object.entries(db.distribusiSerdik || {}).map(([noAkun, d]) => ({ noAkun, ...d }));
    } else if (dataset === 'verif_identitas') {
      arr = Object.entries(db.verifIdentitas || {}).map(([noAkun, d]) => ({ noAkun, namaFinal: d.namaFinal || '', adaPerbaikan: Boolean(d.adaPerbaikan) }));
    } else if (dataset === 'kelas_induksi') {
      arr = Object.entries(db.kelasInduksi || {}).map(([noAkun, d]) => ({ noAkun, ...d }));
    }
    if (q) arr = arr.filter((x) => JSON.stringify(x).toLowerCase().includes(q));
    return { total: arr.length, items: arr.slice(0, limit) };
  };

  if (action === 'wos.listTokens') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    return { ok: true, data: [...db.wosTokens].reverse().map(({ plainToken: _p, ...rest }) => rest) };
  }

  if (action === 'wos.createToken') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const namaAplikasi = String(payload.namaAplikasi || '').trim();
    if (!namaAplikasi) return { ok: false, message: 'Nama aplikasi wajib diisi.' };
    const rnd = `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    const plain = `WOS-${rnd}`;
    const rec = {
      tokenId: `WOS-${Date.now()}`,
      namaAplikasi,
      deskripsi: String(payload.deskripsi || '').trim(),
      tokenPrefix: `${plain.slice(0, 10)}••••${plain.slice(-4)}`,
      scopes: Array.isArray(payload.scopes) && payload.scopes.length ? payload.scopes : ['peserta', 'ringkasan'],
      status: 'Aktif',
      expiresAt: String(payload.expiresAt || ''),
      allowedOrigin: String(payload.allowedOrigin || '*'),
      requestCount: 0,
      lastUsedAt: '',
      createdAt: new Date().toISOString(),
      createdBy: session.nama,
    };
    db.wosTokens.push(rec);
    writeDb(db);
    return { ok: true, data: { ...rec, plainToken: plain } };
  }

  if (action === 'wos.updateToken') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const idx = db.wosTokens.findIndex((t) => t.tokenId === payload.tokenId);
    if (idx === -1) return { ok: false, message: 'Token tidak ditemukan.' };
    const cur = db.wosTokens[idx];
    let plainToken = '';
    if (payload.regenerate) {
      plainToken = `WOS-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      cur.tokenPrefix = `${plainToken.slice(0, 10)}••••${plainToken.slice(-4)}`;
    }
    if (payload.namaAplikasi !== undefined) cur.namaAplikasi = String(payload.namaAplikasi).trim();
    if (payload.deskripsi !== undefined) cur.deskripsi = String(payload.deskripsi).trim();
    if (Array.isArray(payload.scopes)) cur.scopes = payload.scopes;
    if (payload.status !== undefined) cur.status = payload.status;
    if (payload.expiresAt !== undefined) cur.expiresAt = payload.expiresAt;
    if (payload.allowedOrigin !== undefined) cur.allowedOrigin = payload.allowedOrigin || '*';
    writeDb(db);
    return { ok: true, data: { tokenId: cur.tokenId, tokenPrefix: cur.tokenPrefix, plainToken, status: cur.status } };
  }

  if (action === 'wos.deleteToken') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    db.wosTokens = db.wosTokens.filter((t) => t.tokenId !== payload.tokenId);
    writeDb(db);
    return { ok: true };
  }

  if (action === 'wos.getLogs') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    return { ok: true, data: db.wosLogs.slice(0, 50) };
  }

  if (action === 'wos.adminPreview') {
    if (session.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    const res = mockWosDataset(payload.dataset || 'ringkasan', payload);
    return { ok: true, meta: { dataset: payload.dataset || 'ringkasan', total: res.total, returned: res.items.length }, data: res.items };
  }

  return { ok: false, message: `Action mock tidak dikenal: ${action}` };
}
