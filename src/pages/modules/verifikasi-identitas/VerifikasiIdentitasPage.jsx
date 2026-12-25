import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileCheck2,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { callApi } from '../../../services/apiClient';
import { fetchWilayah } from '../../../services/wilayahService';
import { useAuth } from '../../../context/AuthContext';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../../context/ToastContext';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import StatusBanner from '../../../components/ui/StatusBanner';
import PageTransition from '../../../components/ui/PageTransition';
import FileDropzone from '../../../components/ui/FileDropzone';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import { FormField, Input, Select } from '../../../components/ui/Input';
import ClosedServiceView from '../../../components/shared/ClosedServiceView';
import DrivePreviewModal, { prefetchPreviewUrl } from '../../../components/shared/DrivePreviewModal';

const BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function formatDateIndo(ymd) {
  if (!ymd) return '-';
  const s = String(ymd).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const idx = Number(m[2]) - 1;
    if (idx >= 0 && idx < 12) return `${Number(m[3])} ${BULAN_ID[idx]} ${m[1]}`;
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return `${d.getDate()} ${BULAN_ID[d.getMonth()]} ${d.getFullYear()}`;
  }
  return s;
}

export default function VerifikasiIdentitasPage({ onBack }) {
  const { activePeserta, isBypassMode, devPreviewMode, refreshSession } = useAuth();
  const { bootstrap } = useConfig();
  const { showToast } = useToast();

  const modConfig = (bootstrap.moduls || []).find((m) => m.moduleKey === 'verifikasi-identitas');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [source, setSource] = useState(null);
  const [record, setRecord] = useState(null);
  const [sudahVerifikasi, setSudahVerifikasi] = useState(false);
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  const [form, setForm] = useState({
    nikStatus: 'Sesuai',
    nikPerbaikan: '',
    namaStatus: 'Sesuai',
    namaPerbaikan: '',
    tempatLahirStatus: 'Sesuai',
    tempatLahirPerbaikan: '',
    tanggalLahirStatus: 'Sesuai',
    tanggalLahirPerbaikan: '',
    provId: '',
    provNama: '',
    kabId: '',
    kabNama: '',
    kecId: '',
    kecNama: '',
    kelId: '',
    kelNama: '',
    konfirmasi: false,
  });
  const [fileIjazah, setFileIjazah] = useState(null);

  const [provOpts, setProvOpts] = useState([]);
  const [kabOpts, setKabOpts] = useState([]);
  const [kecOpts, setKecOpts] = useState([]);
  const [kelOpts, setKelOpts] = useState([]);

  const loadData = useCallback(async () => {
    if (!activePeserta?.noAkun) return;
    setLoading(true);
    try {
      const res = await callApi('verifIdentitas.getMhs', { noAkun: activePeserta.noAkun });
      if (res?.ok && res.data) {
        const src = res.data.source || null;
        const rec = res.data.record || null;
        setSource(src);
        setRecord(rec);
        setSudahVerifikasi(Boolean(res.data.sudahVerifikasi));
        setForm((prev) => ({
          ...prev,
          nikStatus: rec?.nikStatus || 'Sesuai',
          nikPerbaikan: rec?.nikPerbaikan || '',
          namaStatus: rec?.namaStatus || 'Sesuai',
          namaPerbaikan: rec?.namaPerbaikan || '',
          tempatLahirStatus: rec?.tempatLahirStatus || 'Sesuai',
          tempatLahirPerbaikan: rec?.tempatLahirPerbaikan || '',
          tanggalLahirStatus: rec?.tanggalLahirStatus || 'Sesuai',
          tanggalLahirPerbaikan: rec?.tanggalLahirPerbaikan || '',
          provNama: rec?.provinsi || src?.provinsi || '',
          kabNama: rec?.kabupaten || src?.kabupaten || '',
          kecNama: rec?.kecamatan || src?.kecamatan || '',
          kelNama: rec?.kelurahan || src?.kelurahan || '',
          konfirmasi: false,
        }));
      }
    } finally {
      setLoading(false);
    }
  }, [activePeserta?.noAkun]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    fetchWilayah(1).then(setProvOpts);
  }, []);

  const anyTidakSesuai = useMemo(
    () =>
      form.nikStatus === 'Tidak Sesuai' ||
      form.namaStatus === 'Tidak Sesuai' ||
      form.tempatLahirStatus === 'Tidak Sesuai' ||
      form.tanggalLahirStatus === 'Tidak Sesuai',
    [form.nikStatus, form.namaStatus, form.tempatLahirStatus, form.tanggalLahirStatus]
  );

  const handleProvChange = async (val, label) => {
    setForm((p) => ({
      ...p,
      provId: val,
      provNama: (label || val || '').toUpperCase(),
      kabId: '',
      kabNama: '',
      kecId: '',
      kecNama: '',
      kelId: '',
      kelNama: '',
    }));
    setKabOpts([]);
    setKecOpts([]);
    setKelOpts([]);
    if (val && /^\d+$/.test(val)) {
      const list = await fetchWilayah(2, val);
      setKabOpts(list);
    }
  };

  const handleKabChange = async (val, label) => {
    setForm((p) => ({
      ...p,
      kabId: val,
      kabNama: (label || val || '').toUpperCase(),
      kecId: '',
      kecNama: '',
      kelId: '',
      kelNama: '',
    }));
    setKecOpts([]);
    setKelOpts([]);
    if (val && /^\d+$/.test(val)) {
      const list = await fetchWilayah(3, val);
      setKecOpts(list);
    }
  };

  const handleKecChange = async (val, label) => {
    setForm((p) => ({
      ...p,
      kecId: val,
      kecNama: (label || val || '').toUpperCase(),
      kelId: '',
      kelNama: '',
    }));
    setKelOpts([]);
    if (val && /^\d+$/.test(val)) {
      const list = await fetchWilayah(4, val);
      setKelOpts(list);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isBypassMode) {
      showToast('info', 'Mode Bypass Preview hanya untuk melihat tampilan peserta.');
      return;
    }
    if (form.nikStatus === 'Tidak Sesuai' && !/^\d{16}$/.test(form.nikPerbaikan.trim())) {
      showToast('error', 'Perbaikan NIK wajib berisi 16 digit angka.');
      return;
    }
    if (form.namaStatus === 'Tidak Sesuai' && !form.namaPerbaikan.trim()) {
      showToast('error', 'Perbaikan Nama Lengkap wajib diisi.');
      return;
    }
    if (form.tempatLahirStatus === 'Tidak Sesuai' && !form.tempatLahirPerbaikan.trim()) {
      showToast('error', 'Perbaikan Tempat Lahir wajib diisi.');
      return;
    }
    if (form.tanggalLahirStatus === 'Tidak Sesuai' && !form.tanggalLahirPerbaikan.trim()) {
      showToast('error', 'Perbaikan Tanggal Lahir wajib diisi.');
      return;
    }
    if (!form.provNama || !form.kabNama || !form.kecNama || !form.kelNama) {
      showToast('error', 'Alamat domisili saat ini (Provinsi, Kab/Kota, Kecamatan, Kelurahan/Desa) wajib lengkap.');
      return;
    }
    if (anyTidakSesuai && !fileIjazah) {
      showToast('error', 'Wajib mengunggah scan Ijazah S1 (PDF/JPG/PNG) jika terdapat perbaikan data.');
      return;
    }
    if (!form.konfirmasi) {
      showToast('error', 'Centang pernyataan konfirmasi kebenaran data sesuai Ijazah S1 terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await callApi('verifIdentitas.submit', {
        noAkun: activePeserta.noAkun,
        nikStatus: form.nikStatus,
        nikPerbaikan: form.nikPerbaikan.trim(),
        namaStatus: form.namaStatus,
        namaPerbaikan: form.namaPerbaikan.trim().toUpperCase(),
        tempatLahirStatus: form.tempatLahirStatus,
        tempatLahirPerbaikan: form.tempatLahirPerbaikan.trim().toUpperCase(),
        tanggalLahirStatus: form.tanggalLahirStatus,
        tanggalLahirPerbaikan: form.tanggalLahirPerbaikan.trim(),
        provinsi: form.provNama,
        kabupaten: form.kabNama,
        kecamatan: form.kecNama,
        kelurahan: form.kelNama,
        fileIjazah,
        konfirmasi: form.konfirmasi,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan verifikasi identitas.');
      showToast('success', res.message || 'Verifikasi Identitas Serdik berhasil disimpan dan dikunci.');
      setSource(res.data?.source || source);
      setRecord(res.data?.record || null);
      setSudahVerifikasi(true);
      setFileIjazah(null);
      if (typeof refreshSession === 'function') {
        refreshSession();
      }
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan verifikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup') {
    return (
      <ClosedServiceView
        title="Mohon Maaf, Verifikasi Identitas Serdik Belum Dibuka"
        message={modConfig.pesanTutup}
        countdownTarget={modConfig.countdownTarget}
        onBack={onBack}
      />
    );
  }

  if (!isBypassMode && activePeserta?.statusAktif === 'Non-Aktif') {
    return (
      <ClosedServiceView
        title="Akses Dibatasi — Status Peserta Non-Aktif"
        message={activePeserta.catatanStatus || 'Status kepesertaan Anda Non-Aktif.'}
        onBack={onBack}
      />
    );
  }

  const isFormClosed = !isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup Form';

  const fieldDefs = [
    {
      key: 'nik',
      label: 'NIK (Sesuai Ijazah S1)',
      awal: sudahVerifikasi ? record?.nikAwal : source?.nik,
      status: sudahVerifikasi ? record?.nikStatus : form.nikStatus,
      perbaikan: sudahVerifikasi ? record?.nikPerbaikan : form.nikPerbaikan,
      finalVal: sudahVerifikasi ? record?.nikFinal : (form.nikStatus === 'Tidak Sesuai' ? form.nikPerbaikan : source?.nik),
      statusField: 'nikStatus',
      fixField: 'nikPerbaikan',
      inputType: 'text',
      placeholder: 'Ketik NIK 16 digit sesuai KTP/Ijazah',
      maxLength: 16,
      uppercase: false,
      mono: true,
    },
    {
      key: 'nama',
      label: 'Nama Lengkap (Sesuai Ijazah S1)',
      awal: sudahVerifikasi ? record?.namaAwal : source?.nama,
      status: sudahVerifikasi ? record?.namaStatus : form.namaStatus,
      perbaikan: sudahVerifikasi ? record?.namaPerbaikan : form.namaPerbaikan,
      finalVal: sudahVerifikasi ? record?.namaFinal : (form.namaStatus === 'Tidak Sesuai' ? form.namaPerbaikan : source?.nama),
      statusField: 'namaStatus',
      fixField: 'namaPerbaikan',
      inputType: 'text',
      placeholder: 'Ketik nama lengkap tanpa gelar sesuai Ijazah S1',
      uppercase: true,
    },
    {
      key: 'tempatLahir',
      label: 'Tempat Lahir (Sesuai Ijazah S1)',
      awal: sudahVerifikasi ? record?.tempatLahirAwal : source?.tempatLahir,
      status: sudahVerifikasi ? record?.tempatLahirStatus : form.tempatLahirStatus,
      perbaikan: sudahVerifikasi ? record?.tempatLahirPerbaikan : form.tempatLahirPerbaikan,
      finalVal: sudahVerifikasi ? record?.tempatLahirFinal : (form.tempatLahirStatus === 'Tidak Sesuai' ? form.tempatLahirPerbaikan : source?.tempatLahir),
      statusField: 'tempatLahirStatus',
      fixField: 'tempatLahirPerbaikan',
      inputType: 'text',
      placeholder: 'Ketik kota/kabupaten tempat lahir',
      uppercase: true,
    },
    {
      key: 'tanggalLahir',
      label: 'Tanggal Lahir (Sesuai Ijazah S1)',
      awal: sudahVerifikasi ? record?.tanggalLahirAwal : source?.tanggalLahir,
      status: sudahVerifikasi ? record?.tanggalLahirStatus : form.tanggalLahirStatus,
      perbaikan: sudahVerifikasi ? record?.tanggalLahirPerbaikan : form.tanggalLahirPerbaikan,
      finalVal: sudahVerifikasi ? record?.tanggalLahirFinal : (form.tanggalLahirStatus === 'Tidak Sesuai' ? form.tanggalLahirPerbaikan : source?.tanggalLahir),
      statusField: 'tanggalLahirStatus',
      fixField: 'tanggalLahirPerbaikan',
      inputType: 'date',
      isDate: true,
    },
  ];

  return (
    <PageTransition className="space-y-5">
      <div className="ppg-header-grad rounded-2xl p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <UserCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">Verifikasi Identitas Sertifikat Pendidik</h2>
              <p className="text-xs sm:text-sm text-white/85">
                Pastikan seluruh data identitas sesuai dengan Ijazah S1 Anda. Data hasil verifikasi akan menjadi acuan utama pada seluruh laman portal dan dokumen SKL.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={loadData}
            className="bg-white text-slate-800 border-white"
          >
            Refresh
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin ppg-text-primary mx-auto mb-2" />
          <p className="text-sm font-semibold">Memuat data identitas peserta dari hasil Lapor Diri...</p>
        </div>
      ) : !source ? (
        <StatusBanner tone="danger" title="Data Peserta Tidak Ditemukan">
          Silakan hubungi Tim Admin PPG untuk memeriksa data akun Anda.
        </StatusBanner>
      ) : sudahVerifikasi && record ? (
        <div className="space-y-5">
          <StatusBanner tone="success" title="Verifikasi Identitas Sudah Selesai & Terkunci">
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
              <span className="inline-flex items-center gap-1 font-bold">
                <Lock className="w-3.5 h-3.5" /> Data hanya dapat dilihat (Terkunci Permanen).
              </span>
              {record.verifiedAt && (
                <span className="opacity-80">
                  Waktu verifikasi: {new Date(record.verifiedAt).toLocaleString('id-ID')}
                </span>
              )}
            </div>
          </StatusBanner>

          <Card
            title="Rangkuman Verifikasi Identitas Serdik"
            icon={ShieldCheck}
            accent="emerald"
            headerRight={
              record.adaPerbaikan ? (
                <Badge tone="warning">Ada Perbaikan Data</Badge>
              ) : (
                <Badge tone="success">Semua Data Sesuai</Badge>
              )
            }
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">Nomor Akun</p>
                <p className="font-mono font-extrabold text-slate-900 text-sm mt-0.5">{source.noAkun}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">NIM</p>
                <p className="font-mono font-extrabold ppg-text-primary text-sm mt-0.5">{source.nim || '-'}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">Bidang Studi</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{source.bidangStudi || '-'}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">Kelas</p>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{source.kelas || '-'}</p>
              </div>
            </div>

            <div className="space-y-3">
              {fieldDefs.map((f) => {
                const isFixed = f.status === 'Tidak Sesuai';
                const awalText = f.isDate ? formatDateIndo(f.awal) : (f.awal || '-');
                const finalText = f.isDate ? formatDateIndo(f.finalVal) : (f.finalVal || '-');
                return (
                  <div
                    key={f.key}
                    className={`p-4 rounded-xl border ${
                      isFixed ? 'bg-amber-50/70 border-amber-200' : 'bg-emerald-50/50 border-emerald-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase text-slate-500">{f.label}</span>
                      <Badge tone={isFixed ? 'warning' : 'success'}>
                        {isFixed ? 'Diperbaiki' : 'Sesuai'}
                      </Badge>
                    </div>
                    <p className={`text-base font-extrabold text-slate-900 mt-1 ${f.mono ? 'font-mono' : ''}`}>
                      {finalText}
                    </p>
                    {isFixed && (
                      <p className="text-xs text-slate-600 mt-1">
                        Data awal: <span className="line-through text-slate-400">{awalText}</span> → Diperbarui sesuai Ijazah S1
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5 mb-2">
                <MapPin className="w-3.5 h-3.5 ppg-text-primary" /> Alamat Domisili Saat Ini
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold">Provinsi</span>
                  <p className="font-bold text-slate-900 mt-0.5">{record.provinsi || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold">Kabupaten/Kota</span>
                  <p className="font-bold text-slate-900 mt-0.5">{record.kabupaten || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold">Kecamatan</span>
                  <p className="font-bold text-slate-900 mt-0.5">{record.kecamatan || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold">Kelurahan/Desa</span>
                  <p className="font-bold text-slate-900 mt-0.5">{record.kelurahan || '-'}</p>
                </div>
              </div>
            </div>

            {record.linkIjazahPerbaikan && (
              <div className="mt-4 p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-5 h-5 text-blue-600 shrink-0" />
                  <div>
                    <p className="text-xs font-extrabold text-blue-950">Scan Ijazah S1 Bukti Perbaikan</p>
                    <p className="text-[11px] text-blue-700">{record.folderPath || 'Tersimpan di Google Drive'}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  icon={Eye}
                  onMouseEnter={() => prefetchPreviewUrl(record.linkIjazahPerbaikan)}
                  onClick={() =>
                    setPreview({
                      open: true,
                      url: record.linkIjazahPerbaikan,
                      title: `Scan Ijazah S1 — ${record.namaFinal}`,
                    })
                  }
                >
                  Lihat Scan Ijazah
                </Button>
              </div>
            )}
          </Card>
        </div>
      ) : isFormClosed ? (
        <StatusBanner tone="warning" title="Masa Pengisian Verifikasi Identitas Telah Berakhir">
          {modConfig?.pesanTutup || 'Pengisian verifikasi identitas sudah ditutup dan Anda belum melakukan konfirmasi.'}
        </StatusBanner>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <StatusBanner tone="info" title={`Sumber Data Awal: ${source.sumberAwal}`}>
            Pilih <strong>Sesuai</strong> jika data sudah tepat berdasarkan Ijazah S1 Anda. Pilih <strong>Tidak Sesuai</strong> apabila terdapat kesalahan penulisan, lalu masukkan data perbaikan dan unggah scan Ijazah S1.
          </StatusBanner>

          <Card title="Identitas Akademik Peserta" accent="blue">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">Nomor Akun</p>
                <p className="font-mono font-extrabold text-slate-900 mt-0.5">{source.noAkun}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">NIM</p>
                <p className="font-mono font-extrabold ppg-text-primary mt-0.5">{source.nim || '-'}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">Bidang Studi</p>
                <p className="font-bold text-slate-900 mt-0.5">{source.bidangStudi || '-'}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-400">Kelas</p>
                <p className="font-bold text-slate-900 mt-0.5">{source.kelas || '-'}</p>
              </div>
            </div>
          </Card>

          <Card title="Pengecekan 4 Komponen Identitas Utama" accent="emerald">
            <div className="space-y-4">
              {fieldDefs.map((f) => {
                const isTidak = form[f.statusField] === 'Tidak Sesuai';
                const displayAwal = f.isDate ? formatDateIndo(f.awal) : (f.awal || '-');
                return (
                  <div
                    key={f.key}
                    className={`p-4 rounded-xl border transition ${
                      isTidak ? 'bg-rose-50/50 border-rose-300' : 'bg-slate-50/70 border-slate-200'
                    }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <div className="sm:col-span-7">
                        <p className="text-[11px] font-bold uppercase text-slate-500">{f.label}</p>
                        <p className={`text-base font-extrabold text-slate-900 mt-0.5 ${f.mono ? 'font-mono' : ''}`}>
                          {displayAwal}
                        </p>
                      </div>
                      <div className="sm:col-span-5">
                        <Select
                          value={form[f.statusField]}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              [f.statusField]: e.target.value,
                            }))
                          }
                          className={
                            isTidak
                              ? 'border-rose-400 text-rose-700 font-bold'
                              : 'border-emerald-400 text-emerald-700 font-bold'
                          }
                        >
                          <option value="Sesuai">Sesuai</option>
                          <option value="Tidak Sesuai">Tidak Sesuai</option>
                        </Select>
                      </div>
                    </div>

                    {isTidak && (
                      <div className="mt-3 pt-3 border-t border-rose-200">
                        <FormField label={`Masukkan ${f.label} yang Sesuai`} required>
                          <Input
                            type={f.inputType}
                            value={form[f.fixField]}
                            maxLength={f.maxLength}
                            placeholder={f.placeholder}
                            className={f.uppercase ? 'uppercase' : f.mono ? 'font-mono' : ''}
                            onChange={(e) => {
                              let v = e.target.value;
                              if (f.key === 'nik') v = v.replace(/\D/g, '').slice(0, 16);
                              if (f.uppercase) v = v.toUpperCase();
                              setForm((p) => ({ ...p, [f.fixField]: v }));
                            }}
                          />
                        </FormField>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          <Card title="Alamat Domisili Saat Ini" icon={MapPin} accent="blue">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Provinsi" required>
                <SearchableSelect
                  options={provOpts}
                  value={form.provId}
                  valueLabel={form.provNama}
                  onChange={handleProvChange}
                  placeholder="Pilih / cari provinsi..."
                  uppercaseOptions
                />
              </FormField>
              <FormField label="Kabupaten / Kota" required>
                <SearchableSelect
                  options={kabOpts}
                  value={form.kabId}
                  valueLabel={form.kabNama}
                  onChange={handleKabChange}
                  placeholder="Pilih / cari kabupaten/kota..."
                  disabled={!form.provId && !form.kabNama}
                  uppercaseOptions
                />
              </FormField>
              <FormField label="Kecamatan" required>
                <SearchableSelect
                  options={kecOpts}
                  value={form.kecId}
                  valueLabel={form.kecNama}
                  onChange={handleKecChange}
                  placeholder="Pilih / cari kecamatan..."
                  disabled={!form.kabId && !form.kecNama}
                  uppercaseOptions
                />
              </FormField>
              <FormField label="Kelurahan / Desa" required>
                <SearchableSelect
                  options={kelOpts}
                  value={form.kelId}
                  valueLabel={form.kelNama}
                  onChange={(val, label) =>
                    setForm((p) => ({ ...p, kelId: val, kelNama: (label || val || '').toUpperCase() }))
                  }
                  placeholder="Pilih / cari kelurahan/desa..."
                  disabled={!form.kecId && !form.kelNama}
                  uppercaseOptions
                />
              </FormField>
            </div>
          </Card>

          {anyTidakSesuai && (
            <Card className="border-2 border-rose-300 bg-rose-50/40" bodyClassName="p-5 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-extrabold text-rose-900">Wajib Upload Scan Ijazah S1 (Bukti Perbaikan)</h4>
                  <p className="text-xs text-rose-700 mt-0.5">
                    Karena Anda memilih <strong>Tidak Sesuai</strong> pada salah satu komponen identitas, silakan unggah scan asli Ijazah S1 (PDF/JPG/PNG, maks 2 MB).
                  </p>
                </div>
              </div>
              <FileDropzone
                label="Scan Ijazah S1"
                required
                accept=".pdf,.jpg,.jpeg,.png"
                allowedExtensions={['pdf', 'jpg', 'jpeg', 'png']}
                maxSizeMB={2}
                selectedFile={fileIjazah}
                onFileSelect={setFileIjazah}
              />
            </Card>
          )}

          <Card bodyClassName="p-5 space-y-4">
            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.konfirmasi}
                onChange={(e) => setForm((p) => ({ ...p, konfirmasi: e.target.checked }))}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs sm:text-sm font-semibold text-slate-800">
                Saya menyatakan bahwa data identitas di atas telah sesuai dengan <strong>Ijazah S1</strong> saya dan memahami bahwa data akan <strong>dikunci permanen</strong> setelah disimpan.
              </span>
            </label>

            <Button
              type="submit"
              variant="emerald"
              className="w-full py-3.5 text-sm font-extrabold"
              icon={CheckCircle2}
              loading={submitting}
              disabled={isBypassMode}
            >
              {isBypassMode ? 'Mode Pratinjau (Tombol Simpan Dinonaktifkan)' : 'Simpan & Kunci Verifikasi Identitas Serdik'}
            </Button>
          </Card>
        </form>
      )}

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />
    </PageTransition>
  );
}
