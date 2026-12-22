import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  HelpCircle,
  Loader2,
  Send,
} from 'lucide-react';
import { fetchWilayah } from '../../../services/wilayahService';
import { callApi } from '../../../services/apiClient';
import { useToast } from '../../../context/ToastContext';
import { useConfig } from '../../../context/ConfigContext';
import {
  DEFAULT_LINEARITY_MASTER,
  getDeduplicatedProdiList,
  evaluateLinearity,
} from '../../../utils/linearityEngine';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import StatusBanner from '../../../components/ui/StatusBanner';
import FileDropzone from '../../../components/ui/FileDropzone';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import { FormField, Input, Select } from '../../../components/ui/Input';
import { prefetchPreviewUrl } from '../../../components/shared/DrivePreviewModal';

const REQUIRED_UPLOADS = [
  'riwayatS1File',
  'ijazahS1',
  'transkripS1',
  'izinSekolah',
  'skGuru',
  'paktaIntegritas',
  'pasFoto',
  'ktp',
  'ketSehat',
];

const ALL_UPLOAD_KEYS = [...REQUIRED_UPLOADS, 'riwayatS2File'];

const filterDigits = (v, max) => String(v || '').replace(/\D/g, '').slice(0, max);
const padZeros = (v, len) => {
  const d = filterDigits(v, len);
  return d ? d : '0'.repeat(len);
};
const padRtRw = (v) => {
  const d = filterDigits(v, 3);
  return d ? d.padStart(3, '0') : '';
};
const formatHonorDisplay = (raw) => {
  const d = String(raw || '').replace(/\D/g, '');
  return d ? d.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
};

export default function LaporDiriForm({
  peserta,
  existingData,
  onSuccess,
  onPreviewFile,
  readOnly = false,
}) {
  const { showToast } = useToast();
  const { bootstrap } = useConfig();

  const [form, setForm] = useState({
    noPeserta: peserta?.noAkun || '',
    namaLengkap: peserta?.nama || '',
    namaIjazahS1: '',
    tempatlahir: '',
    tanggallahir: '',
    npk: '',
    nuptk: '',
    nisn: '',
    disabilitas: '',
    statusGuru: '',
    nip: '',
    statusKawin: '',
    emailPribadi: '',
    namaAyah: '',
    namaIbu: '',
    whatsapp: '',
    kontakDarurat: '',
    hubDarurat: '',
    dom_jalan: '',
    dom_rt: '',
    dom_rw: '',
    dom_prov: '',
    dom_prov_nama: '',
    dom_kab: '',
    dom_kab_nama: '',
    dom_kec: '',
    dom_kec_nama: '',
    dom_kel: '',
    dom_kel_nama: '',
    dom_kodepos: '',
    satker_nama: '',
    JenjangMengajar: '',
    sat_jalan: '',
    sat_rt: '',
    sat_rw: '',
    sat_prov: '',
    sat_prov_nama: '',
    sat_kab: '',
    sat_kab_nama: '',
    sat_kec: '',
    sat_kec_nama: '',
    sat_kel: '',
    sat_kel_nama: '',
    sat_kodepos: '',
    tmtMengajar: '',
    honor: '',
    jenjangPendidikan: 'S1',
    jenisPt: 'Umum',
    recommendedBidang: '',
    s1Univ: '',
    s1Prodi: '',
    s1Lulus: '',
    s1NoIjazah: '',
    s2Univ: '',
    s2Prodi: '',
    s2Lulus: '',
    s2NoIjazah: '',
    motivasi: '',
  });

  const [newFiles, setNewFiles] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [linearityMaster, setLinearityMaster] = useState(DEFAULT_LINEARITY_MASTER);
  const [sudahS2, setSudahS2] = useState('Belum');

  // Region options
  const [provList, setProvList] = useState([]);
  const [domKab, setDomKab] = useState([]);
  const [domKec, setDomKec] = useState([]);
  const [domKel, setDomKel] = useState([]);
  const [satKab, setSatKab] = useState([]);
  const [satKec, setSatKec] = useState([]);
  const [satKel, setSatKel] = useState([]);

  useEffect(() => {
    fetchWilayah(1).then(setProvList);
    callApi('linieritas.getMaster').then((res) => {
      if (res?.ok && res.data?.bidangStudi?.length) {
        setLinearityMaster(res.data);
      }
    });
  }, []);

  const prodiOptions = useMemo(
    () => getDeduplicatedProdiList(linearityMaster).map((p) => ({ value: p, label: p })),
    [linearityMaster]
  );

  const liveLinearity = useMemo(
    () =>
      evaluateLinearity(
        {
          bidangStudi: peserta?.mapel || '',
          jenjang: form.jenjangPendidikan,
          prodiS1: form.s1Prodi,
          prodiS2: form.s2Prodi,
          tmtPendidik: form.tmtMengajar,
          jenisPt: form.jenisPt,
          ptName: form.s1Univ,
        },
        linearityMaster
      ),
    [
      linearityMaster,
      peserta?.mapel,
      form.jenjangPendidikan,
      form.s1Prodi,
      form.s2Prodi,
      form.tmtMengajar,
      form.jenisPt,
      form.s1Univ,
    ]
  );

  useEffect(() => {
    if (!existingData) {
      setForm((prev) => ({
        ...prev,
        noPeserta: peserta?.noAkun || '',
        namaLengkap: peserta?.nama || '',
      }));
      return;
    }

    const normRegCode = (v) => (/^\d+$/.test(String(v || '').trim()) ? String(v).trim() : String(v || '').trim().toUpperCase());
    setForm((prev) => ({
      ...prev,
      ...existingData,
      dom_prov: normRegCode(existingData.dom_prov),
      dom_prov_nama: String(existingData.dom_prov_nama || '').toUpperCase(),
      dom_kab: normRegCode(existingData.dom_kab),
      dom_kab_nama: String(existingData.dom_kab_nama || '').toUpperCase(),
      dom_kec: normRegCode(existingData.dom_kec),
      dom_kec_nama: String(existingData.dom_kec_nama || '').toUpperCase(),
      dom_kel: normRegCode(existingData.dom_kel),
      dom_kel_nama: String(existingData.dom_kel_nama || '').toUpperCase(),
      sat_prov: normRegCode(existingData.sat_prov),
      sat_prov_nama: String(existingData.sat_prov_nama || '').toUpperCase(),
      sat_kab: normRegCode(existingData.sat_kab),
      sat_kab_nama: String(existingData.sat_kab_nama || '').toUpperCase(),
      sat_kec: normRegCode(existingData.sat_kec),
      sat_kec_nama: String(existingData.sat_kec_nama || '').toUpperCase(),
      sat_kel: normRegCode(existingData.sat_kel),
      sat_kel_nama: String(existingData.sat_kel_nama || '').toUpperCase(),
      jenjangPendidikan: existingData.jenjangPendidikan === 'D4' ? 'D4' : 'S1',
      noPeserta: peserta?.noAkun || '',
      namaLengkap: existingData.namaLengkap || peserta?.nama || '',
      honor: String(existingData.honor || '').replace(/\D/g, ''),
    }));
    if (existingData.s2Univ || existingData.s2Prodi || existingData.s2NoIjazah) {
      setSudahS2('Sudah');
    } else {
      setSudahS2('Belum');
    }

    if (existingData.dom_prov) fetchWilayah(2, existingData.dom_prov).then(setDomKab);
    if (existingData.dom_kab) fetchWilayah(3, existingData.dom_kab).then(setDomKec);
    if (existingData.dom_kec) fetchWilayah(4, existingData.dom_kec).then(setDomKel);
    if (existingData.sat_prov) fetchWilayah(2, existingData.sat_prov).then(setSatKab);
    if (existingData.sat_kab) fetchWilayah(3, existingData.sat_kab).then(setSatKec);
    if (existingData.sat_kec) fetchWilayah(4, existingData.sat_kec).then(setSatKel);
  }, [existingData, peserta]);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleRegionChange = async (prefix, level, val, label) => {
    const upperLabel = String(label || '').trim().toUpperCase();
    const cleanVal = /^\d+$/.test(String(val || '').trim())
      ? String(val).trim()
      : String(val || '').trim().toUpperCase();
    if (level === 1) {
      setForm((p) => ({
        ...p,
        [`${prefix}_prov`]: cleanVal,
        [`${prefix}_prov_nama`]: upperLabel,
        [`${prefix}_kab`]: '',
        [`${prefix}_kab_nama`]: '',
        [`${prefix}_kec`]: '',
        [`${prefix}_kec_nama`]: '',
        [`${prefix}_kel`]: '',
        [`${prefix}_kel_nama`]: '',
      }));
      const kabs = cleanVal ? await fetchWilayah(2, cleanVal) : [];
      if (prefix === 'dom') {
        setDomKab(kabs);
        setDomKec([]);
        setDomKel([]);
      } else {
        setSatKab(kabs);
        setSatKec([]);
        setSatKel([]);
      }
    } else if (level === 2) {
      setForm((p) => ({
        ...p,
        [`${prefix}_kab`]: cleanVal,
        [`${prefix}_kab_nama`]: upperLabel,
        [`${prefix}_kec`]: '',
        [`${prefix}_kec_nama`]: '',
        [`${prefix}_kel`]: '',
        [`${prefix}_kel_nama`]: '',
      }));
      const kecs = cleanVal ? await fetchWilayah(3, cleanVal) : [];
      if (prefix === 'dom') {
        setDomKec(kecs);
        setDomKel([]);
      } else {
        setSatKec(kecs);
        setSatKel([]);
      }
    } else if (level === 3) {
      setForm((p) => ({
        ...p,
        [`${prefix}_kec`]: cleanVal,
        [`${prefix}_kec_nama`]: upperLabel,
        [`${prefix}_kel`]: '',
        [`${prefix}_kel_nama`]: '',
      }));
      const kels = cleanVal ? await fetchWilayah(4, cleanVal) : [];
      if (prefix === 'dom') setDomKel(kels);
      else setSatKel(kels);
    } else {
      setForm((p) => ({
        ...p,
        [`${prefix}_kel`]: cleanVal,
        [`${prefix}_kel_nama`]: upperLabel,
      }));
    }
  };

  const revisiStatus = existingData?.revisiStatus;
  const canRevisi = existingData ? existingData.canRevisi : true;
  const sisaRevisi = existingData?.sisaRevisi ?? 3;

  const validateAndSubmit = async (e) => {
    e.preventDefault();
    if (readOnly) return;

    if (existingData && !canRevisi) {
      showToast('error', 'Batas maksimal revisi (3x) telah tercapai.');
      return;
    }

    const ijazahName = String(form.namaIjazahS1 || '').trim().toUpperCase();
    const prepared = {
      ...form,
      noAkun: peserta?.noAkun || form.noPeserta || '',
      noPeserta: peserta?.noAkun || form.noPeserta || '',
      namaLengkap: peserta?.nama || form.namaLengkap || ijazahName,
      recommendedBidang: '',
      autoLinearityStatus: liveLinearity.status,
      npk: padZeros(form.npk, 13),
      nuptk: padZeros(form.nuptk, 16),
      nisn: padZeros(form.nisn, 10),
      dom_rt: padRtRw(form.dom_rt),
      dom_rw: padRtRw(form.dom_rw),
      sat_rt: padRtRw(form.sat_rt),
      sat_rw: padRtRw(form.sat_rw),
      namaIjazahS1: ijazahName,
      tempatlahir: String(form.tempatlahir || '').trim().toUpperCase(),
      namaAyah: String(form.namaAyah || '').trim().toUpperCase(),
      namaIbu: String(form.namaIbu || '').trim().toUpperCase(),
      dom_prov_nama: String(form.dom_prov_nama || form.dom_prov || '').trim().toUpperCase(),
      dom_kab_nama: String(form.dom_kab_nama || form.dom_kab || '').trim().toUpperCase(),
      dom_kec_nama: String(form.dom_kec_nama || form.dom_kec || '').trim().toUpperCase(),
      dom_kel_nama: String(form.dom_kel_nama || form.dom_kel || '').trim().toUpperCase(),
      sat_prov_nama: String(form.sat_prov_nama || form.sat_prov || '').trim().toUpperCase(),
      sat_kab_nama: String(form.sat_kab_nama || form.sat_kab || '').trim().toUpperCase(),
      sat_kec_nama: String(form.sat_kec_nama || form.sat_kec || '').trim().toUpperCase(),
      sat_kel_nama: String(form.sat_kel_nama || form.sat_kel || '').trim().toUpperCase(),
      motivasi: String(form.motivasi || '').replace(/[\r\n]+/g, ' ').trim(),
    };

    const mustFill = [
      ['namaIjazahS1', 'Nama Lengkap (Sesuai Ijazah S1/S2)'],
      ['tempatlahir', 'Tempat Lahir'],
      ['tanggallahir', 'Tanggal Lahir'],
      ['disabilitas', 'Disabilitas'],
      ['statusGuru', 'Status Guru'],
      ['statusKawin', 'Status Kawin'],
      ['emailPribadi', 'Email Pribadi'],
      ['namaAyah', 'Nama Ayah'],
      ['namaIbu', 'Nama Ibu'],
      ['whatsapp', 'No. WhatsApp'],
      ['kontakDarurat', 'Nomor Kontak Darurat'],
      ['hubDarurat', 'Hubungan Kontak Darurat'],
      ['dom_jalan', 'Alamat Jalan Domisili'],
      ['dom_prov', 'Provinsi Domisili'],
      ['dom_kab', 'Kabupaten/Kota Domisili'],
      ['dom_kec', 'Kecamatan Domisili'],
      ['dom_kel', 'Kelurahan/Desa Domisili'],
      ['dom_kodepos', 'Kode Pos Domisili'],
      ['satker_nama', 'Nama Sekolah'],
      ['JenjangMengajar', 'Jenjang Mengajar'],
      ['sat_jalan', 'Alamat Jalan Tempat Tugas'],
      ['sat_prov', 'Provinsi Tempat Tugas'],
      ['sat_kab', 'Kabupaten/Kota Tempat Tugas'],
      ['sat_kec', 'Kecamatan Tempat Tugas'],
      ['sat_kel', 'Kelurahan/Desa Tempat Tugas'],
      ['sat_kodepos', 'Kode Pos Tempat Tugas'],
      ['tmtMengajar', 'TMT Mengajar'],
      ['honor', 'Honor'],
      ['s1Univ', 'Perguruan Tinggi S1'],
      ['s1Prodi', 'Program Studi S1'],
      ['s1Lulus', 'Tahun Lulus S1'],
      ['s1NoIjazah', 'Nomor Ijazah S1'],
      ['motivasi', 'Motivasi Mengikuti PPG'],
    ];

    for (const [k, label] of mustFill) {
      if (!String(prepared[k] || '').trim()) {
        showToast('error', `${label} wajib diisi.`);
        return;
      }
    }

    if (!/^[A-Z0-9._%+-]+@gmail\.com$/i.test(prepared.emailPribadi)) {
      showToast('error', 'Email pribadi wajib menggunakan alamat Gmail (@gmail.com).');
      return;
    }

    if (prepared.statusGuru === 'ASN' && !String(prepared.nip || '').trim()) {
      showToast('error', 'NIP wajib diisi untuk status guru ASN.');
      return;
    }
    if (prepared.statusGuru !== 'ASN') prepared.nip = '-';

    for (const rtKey of ['dom_rt', 'dom_rw', 'sat_rt', 'sat_rw']) {
      if (!/^[0-9]{3}$/.test(prepared[rtKey])) {
        showToast('error', 'RT/RW domisili dan tempat tugas wajib 3 digit angka.');
        return;
      }
    }

    for (const reqUpload of REQUIRED_UPLOADS) {
      if (!newFiles[reqUpload] && !existingData?.[reqUpload]) {
        showToast('error', `Berkas wajib belum diunggah: ${reqUpload}`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const uploadedUrls = {};
      for (const key of ALL_UPLOAD_KEYS) {
        if (newFiles[key]) {
          setUploadProgress(`Mengunggah ${newFiles[key].fileName}...`);
          const upRes = await callApi('laporDiri.uploadFile', {
            noAkun: peserta.noAkun,
            fieldKey: key,
            fileName: newFiles[key].fileName,
            mimeType: newFiles[key].mimeType,
            data: newFiles[key].data,
          });
          if (!upRes?.ok) throw new Error(upRes?.message || `Gagal upload ${key}`);
          uploadedUrls[key] = upRes.data.url;
        } else if (existingData?.[key]) {
          uploadedUrls[key] = existingData[key];
        } else {
          uploadedUrls[key] = '';
        }
      }

      setUploadProgress('Menyimpan formulir Lapor Diri...');
      const submitRes = await callApi('laporDiri.submit', {
        ...prepared,
        ...uploadedUrls,
      });
      if (!submitRes?.ok) throw new Error(submitRes?.message || 'Gagal mengirim Lapor Diri.');
      showToast('success', submitRes.data.message);
      onSuccess?.(submitRes.data);
    } catch (err) {
      showToast('error', err?.message || 'Terjadi kesalahan saat menyimpan.');
    } finally {
      setSubmitting(false);
      setUploadProgress('');
    }
  };

  const SectionHeader = ({ children }) => (
    <div className="px-4 py-3 rounded-xl ppg-section-bar text-white font-extrabold text-sm shadow-sm mt-6 mb-4">
      {children}
    </div>
  );

  return (
    <Card className="border-t-4 ppg-border-top-theme" bodyClassName="p-5 sm:p-8">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-extrabold ppg-text-primary uppercase tracking-tight">Lapor Diri PPG</h2>
        <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">
          LPTK UIN SYARIF HIDAYATULLAH JAKARTA
        </p>
      </div>

      {existingData && (
        <div className="mb-5">
          {!canRevisi ? (
            <StatusBanner tone="danger" title="BATAS MAKSIMAL REVISI TERCAPAI">
              Anda telah mencapai batas maksimal revisi (3x revisi + 1x isian awal = 4x total). Tidak dapat melakukan revisi lagi.
            </StatusBanner>
          ) : (
            <StatusBanner tone="warning" title={`REVISI KE-${revisiStatus + 1}`}>
              Anda sedang melakukan perbaikan data. Sisa kuota revisi setelah pengiriman ini:{' '}
              <strong>{Math.max(0, sisaRevisi - 1)}x</strong>.
            </StatusBanner>
          )}
        </div>
      )}

      <form onSubmit={validateAndSubmit} noValidate>
        <SectionHeader>A. IDENTITAS DIRI</SectionHeader>
        <div className="grid grid-cols-1 gap-4">
          <FormField
            label="Nama Lengkap (Sesuai Ijazah S1/S2)"
            required
            hint="TANPA GELAR, DAN DILARANG MENCANTUMKAN GELAR HAJI (H ATAU HJ) — OTOMATIS KAPITAL"
          >
            <Input
              value={form.namaIjazahS1}
              onChange={(e) => setField('namaIjazahS1', e.target.value.toUpperCase())}
              disabled={readOnly}
              className="uppercase"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <FormField label="Tempat Lahir (Sesuai Ijazah S1)" required>
            <Input
              value={form.tempatlahir}
              onChange={(e) => setField('tempatlahir', e.target.value.toUpperCase())}
              disabled={readOnly}
              className="uppercase"
            />
          </FormField>
          <FormField label="Tanggal Lahir (Sesuai Ijazah S1)" required>
            <Input
              type="date"
              value={form.tanggallahir}
              onChange={(e) => setField('tanggallahir', e.target.value)}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="NPK (Nomor Pendidik Kemenag)" required hint="13 digit; otomatis 0000000000000 jika kosong">
            <Input
              value={form.npk}
              maxLength={13}
              inputMode="numeric"
              onChange={(e) => setField('npk', filterDigits(e.target.value, 13))}
              onBlur={(e) => setField('npk', padZeros(e.target.value, 13))}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="NUPTK" required hint="16 digit; otomatis 16x nol jika kosong">
            <Input
              value={form.nuptk}
              maxLength={16}
              inputMode="numeric"
              onChange={(e) => setField('nuptk', filterDigits(e.target.value, 16))}
              onBlur={(e) => setField('nuptk', padZeros(e.target.value, 16))}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="NISN saat SMA" required hint="Wajib 10 digit. Isi 0000000000 jika tidak ada.">
            <Input
              value={form.nisn}
              maxLength={10}
              inputMode="numeric"
              onChange={(e) => setField('nisn', filterDigits(e.target.value, 10))}
              onBlur={(e) => setField('nisn', padZeros(e.target.value, 10))}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="Disabilitas" required>
            <Select
              value={form.disabilitas}
              onChange={(e) => setField('disabilitas', e.target.value)}
              disabled={readOnly}
            >
              <option value="">-- Pilih --</option>
              <option value="Tidak Ada">Tidak Ada</option>
              <option value="Tunanetra">Tunanetra</option>
              <option value="Tunadaksa">Tunadaksa</option>
              <option value="Tunagrahita">Tunagrahita</option>
              <option value="Tunalaras">Tunalaras</option>
              <option value="Tunawicara">Tunawicara</option>
              <option value="Tunarungu">Tunarungu</option>
              <option value="ADHD/Autisme">ADHD/Autisme</option>
            </Select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <FormField label="Status Guru" required>
            <Select
              value={form.statusGuru}
              onChange={(e) => setField('statusGuru', e.target.value)}
              disabled={readOnly}
            >
              <option value="">-- Pilih --</option>
              <option value="ASN">ASN</option>
              <option value="Non ASN">Non ASN</option>
            </Select>
          </FormField>
          {form.statusGuru === 'ASN' && (
            <FormField label="NIP" required>
              <Input
                value={form.nip}
                onChange={(e) => setField('nip', filterDigits(e.target.value, 20))}
                disabled={readOnly}
              />
            </FormField>
          )}
          <FormField label="Status Kawin" required>
            <Select
              value={form.statusKawin}
              onChange={(e) => setField('statusKawin', e.target.value)}
              disabled={readOnly}
            >
              <option value="">-- Pilih --</option>
              <option value="Kawin">Kawin</option>
              <option value="Belum Kawin">Belum Kawin</option>
            </Select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <FormField label="Email Pribadi (Hanya @gmail.com)" required>
            <Input
              type="email"
              value={form.emailPribadi}
              onChange={(e) => setField('emailPribadi', e.target.value)}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="Nama Ayah" required>
            <Input
              value={form.namaAyah}
              onChange={(e) => setField('namaAyah', e.target.value.toUpperCase())}
              disabled={readOnly}
              className="uppercase"
            />
          </FormField>
          <FormField label="Nama Ibu" required>
            <Input
              value={form.namaIbu}
              onChange={(e) => setField('namaIbu', e.target.value.toUpperCase())}
              disabled={readOnly}
              className="uppercase"
            />
          </FormField>
        </div>

        <SectionHeader>B. ALAMAT & KONTAK</SectionHeader>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField label="No. WhatsApp" required>
            <Input
              value={form.whatsapp}
              inputMode="numeric"
              onChange={(e) => setField('whatsapp', filterDigits(e.target.value, 16))}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="Nomor Kontak Darurat" required>
            <Input
              value={form.kontakDarurat}
              inputMode="numeric"
              onChange={(e) => setField('kontakDarurat', filterDigits(e.target.value, 16))}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="Hubungan dengan Kontak Darurat" required>
            <Select
              value={form.hubDarurat}
              onChange={(e) => setField('hubDarurat', e.target.value)}
              disabled={readOnly}
            >
              <option value="">-- Pilih --</option>
              {['Suami', 'Istri', 'Ayah', 'Ibu', 'Anak', 'Adik', 'Kakak'].map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="mt-4">
          <FormField label="Alamat Jalan (Domisili)" required>
            <Input
              value={form.dom_jalan}
              onChange={(e) => setField('dom_jalan', e.target.value)}
              disabled={readOnly}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
          <FormField label="RT Domisili" required hint="Otomatis 3 digit (1 -> 001)">
            <Input
              value={form.dom_rt}
              maxLength={3}
              onChange={(e) => setField('dom_rt', filterDigits(e.target.value, 3))}
              onBlur={(e) => setField('dom_rt', padRtRw(e.target.value))}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="RW Domisili" required hint="Otomatis 3 digit (1 -> 001)">
            <Input
              value={form.dom_rw}
              maxLength={3}
              onChange={(e) => setField('dom_rw', filterDigits(e.target.value, 3))}
              onBlur={(e) => setField('dom_rw', padRtRw(e.target.value))}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="Provinsi Domisili" required className="md:col-span-2">
            <SearchableSelect
              options={provList}
              value={form.dom_prov}
              valueLabel={form.dom_prov_nama}
              disabled={readOnly}
              alwaysShowOtherOption={true}
              otherOptionLabel="Provinsi lainnya (isi manual)"
              otherPrefixLabel="Provinsi lainnya"
              manualInputPlaceholder="KETIK NAMA PROVINSI..."
              uppercaseOptions={true}
              placeholder="Pilih Provinsi..."
              onChange={(val, label) => handleRegionChange('dom', 1, val, label)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
          <FormField label="Kabupaten/Kota Domisili" required>
            <SearchableSelect
              options={domKab}
              value={form.dom_kab}
              valueLabel={form.dom_kab_nama}
              disabled={readOnly || !form.dom_prov}
              alwaysShowOtherOption={true}
              otherOptionLabel="Kabupaten/Kota lainnya (isi manual)"
              otherPrefixLabel="Kabupaten/Kota lainnya"
              manualInputPlaceholder="KETIK NAMA KABUPATEN/KOTA..."
              uppercaseOptions={true}
              placeholder="Pilih Kabupaten/Kota..."
              onChange={(val, label) => handleRegionChange('dom', 2, val, label)}
            />
          </FormField>
          <FormField label="Kecamatan Domisili" required>
            <SearchableSelect
              options={domKec}
              value={form.dom_kec}
              valueLabel={form.dom_kec_nama}
              disabled={readOnly || !form.dom_kab}
              alwaysShowOtherOption={true}
              otherOptionLabel="Kecamatan lainnya (isi manual)"
              otherPrefixLabel="Kecamatan lainnya"
              manualInputPlaceholder="KETIK NAMA KECAMATAN..."
              uppercaseOptions={true}
              placeholder="Pilih Kecamatan..."
              onChange={(val, label) => handleRegionChange('dom', 3, val, label)}
            />
          </FormField>
          <FormField label="Kelurahan/Desa Domisili" required>
            <SearchableSelect
              options={domKel}
              value={form.dom_kel}
              valueLabel={form.dom_kel_nama}
              disabled={readOnly || !form.dom_kec}
              alwaysShowOtherOption={true}
              otherOptionLabel="Kelurahan/Desa lainnya (isi manual)"
              otherPrefixLabel="Kelurahan/Desa lainnya"
              manualInputPlaceholder="KETIK NAMA KELURAHAN/DESA..."
              uppercaseOptions={true}
              placeholder="Pilih Kelurahan/Desa..."
              onChange={(val, label) => handleRegionChange('dom', 4, val, label)}
            />
          </FormField>
          <FormField label="Kode Pos Domisili" required>
            <Input
              value={form.dom_kodepos}
              maxLength={5}
              onChange={(e) => setField('dom_kodepos', filterDigits(e.target.value, 5))}
              disabled={readOnly}
            />
          </FormField>
        </div>

        <SectionHeader>C. DATA TEMPAT TUGAS</SectionHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Nama Sekolah" required>
            <Input
              value={form.satker_nama}
              onChange={(e) => setField('satker_nama', e.target.value)}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="Jenjang Mengajar" required>
            <Select
              value={form.JenjangMengajar}
              onChange={(e) => setField('JenjangMengajar', e.target.value)}
              disabled={readOnly}
            >
              <option value="">-- Pilih --</option>
              <option value="TK/RA">TK/RA</option>
              <option value="SD/MI sederajat">SD/MI sederajat</option>
              <option value="SMP/MTs sederajat">SMP/MTs sederajat</option>
              <option value="SMA/MA sederajat">SMA/MA sederajat</option>
            </Select>
          </FormField>
        </div>

        <div className="mt-4">
          <FormField label="Alamat Jalan Tempat Tugas" required>
            <Input
              value={form.sat_jalan}
              onChange={(e) => setField('sat_jalan', e.target.value)}
              disabled={readOnly}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
          <FormField label="RT Tempat Tugas" required>
            <Input
              value={form.sat_rt}
              maxLength={3}
              onChange={(e) => setField('sat_rt', filterDigits(e.target.value, 3))}
              onBlur={(e) => setField('sat_rt', padRtRw(e.target.value))}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="RW Tempat Tugas" required>
            <Input
              value={form.sat_rw}
              maxLength={3}
              onChange={(e) => setField('sat_rw', filterDigits(e.target.value, 3))}
              onBlur={(e) => setField('sat_rw', padRtRw(e.target.value))}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="Provinsi Tempat Tugas" required className="md:col-span-2">
            <SearchableSelect
              options={provList}
              value={form.sat_prov}
              valueLabel={form.sat_prov_nama}
              disabled={readOnly}
              alwaysShowOtherOption={true}
              otherOptionLabel="Provinsi lainnya (isi manual)"
              otherPrefixLabel="Provinsi lainnya"
              manualInputPlaceholder="KETIK NAMA PROVINSI..."
              uppercaseOptions={true}
              placeholder="Pilih Provinsi..."
              onChange={(val, label) => handleRegionChange('sat', 1, val, label)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <FormField label="Kabupaten/Kota Tempat Tugas" required>
            <SearchableSelect
              options={satKab}
              value={form.sat_kab}
              valueLabel={form.sat_kab_nama}
              disabled={readOnly || !form.sat_prov}
              alwaysShowOtherOption={true}
              otherOptionLabel="Kabupaten/Kota lainnya (isi manual)"
              otherPrefixLabel="Kabupaten/Kota lainnya"
              manualInputPlaceholder="KETIK NAMA KABUPATEN/KOTA..."
              uppercaseOptions={true}
              placeholder="Pilih Kabupaten/Kota..."
              onChange={(val, label) => handleRegionChange('sat', 2, val, label)}
            />
          </FormField>
          <FormField label="Kecamatan Tempat Tugas" required>
            <SearchableSelect
              options={satKec}
              value={form.sat_kec}
              valueLabel={form.sat_kec_nama}
              disabled={readOnly || !form.sat_kab}
              alwaysShowOtherOption={true}
              otherOptionLabel="Kecamatan lainnya (isi manual)"
              otherPrefixLabel="Kecamatan lainnya"
              manualInputPlaceholder="KETIK NAMA KECAMATAN..."
              uppercaseOptions={true}
              placeholder="Pilih Kecamatan..."
              onChange={(val, label) => handleRegionChange('sat', 3, val, label)}
            />
          </FormField>
          <FormField label="Kelurahan/Desa Tempat Tugas" required>
            <SearchableSelect
              options={satKel}
              value={form.sat_kel}
              valueLabel={form.sat_kel_nama}
              disabled={readOnly || !form.sat_kec}
              alwaysShowOtherOption={true}
              otherOptionLabel="Kelurahan/Desa lainnya (isi manual)"
              otherPrefixLabel="Kelurahan/Desa lainnya"
              manualInputPlaceholder="KETIK NAMA KELURAHAN/DESA..."
              uppercaseOptions={true}
              placeholder="Pilih Kelurahan/Desa..."
              onChange={(val, label) => handleRegionChange('sat', 4, val, label)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <FormField label="Kode Pos Tempat Tugas" required>
            <Input
              value={form.sat_kodepos}
              maxLength={5}
              onChange={(e) => setField('sat_kodepos', filterDigits(e.target.value, 5))}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="TMT Mengajar di Tempat Tugas Saat Ini" required>
            <Input
              type="date"
              value={form.tmtMengajar}
              onChange={(e) => setField('tmtMengajar', e.target.value)}
              disabled={readOnly}
            />
          </FormField>
          <FormField label="Honor (Rp)" required hint="Otomatis format titik ribuan (mis. 1.000.000)">
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-300 bg-slate-100 text-xs font-bold text-slate-700">
                Rp
              </span>
              <Input
                value={formatHonorDisplay(form.honor)}
                onChange={(e) => setField('honor', e.target.value.replace(/\D/g, ''))}
                placeholder="1.000.000"
                disabled={readOnly}
                className="rounded-l-none"
              />
            </div>
          </FormField>
        </div>

        <SectionHeader>D. RIWAYAT PENDIDIKAN &amp; VALIDASI LINIERITAS</SectionHeader>
        <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-5">
          {/* Sinkronisasi Parameter Linieritas (Tata letak sejajar 3 kolom) */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <FormField label="Bidang Studi PPG Terdaftar">
                <Input value={peserta?.mapel || '-'} disabled className="font-bold text-slate-800 bg-slate-100" />
              </FormField>
              <FormField label="Jenjang Pendidikan Acuan" required>
                <Select
                  value={form.jenjangPendidikan === 'D4' ? 'D4' : 'S1'}
                  onChange={(e) => setField('jenjangPendidikan', e.target.value)}
                  disabled={readOnly}
                >
                  <option value="S1">S1 (Sarjana)</option>
                  <option value="D4">D4 / DIV (Sarjana Terapan)</option>
                </Select>
              </FormField>
              <FormField label="Kategori Perguruan Tinggi" required>
                <Select
                  value={form.jenisPt}
                  onChange={(e) => setField('jenisPt', e.target.value)}
                  disabled={readOnly}
                >
                  <option value="Umum">PTN / PTS Umum</option>
                  <option value="PTKI">PTKI (UIN / IAIN / STAIN / PTAIS)</option>
                  <option value="Ma'had Aly">Ma'had Aly</option>
                </Select>
              </FormField>
            </div>
            <p className="text-[11px] text-slate-500">
              Bidang studi terdaftar mengikuti data peserta dan tidak berubah otomatis. Validasi linieritas otomatis mengacu pada Jenjang (S1/D4), Program Studi, &amp; TMT Mengajar.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-sm text-slate-800 mb-3">Pendidikan S1 / D4 (Wajib)</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Perguruan Tinggi S1 / D4" required>
                <Input value={form.s1Univ} onChange={(e) => setField('s1Univ', e.target.value)} disabled={readOnly} />
              </FormField>
              <FormField
                label="Program Studi Ijazah S1 / D4"
                required
                hint="Pilih dari daftar master atau ketik program studi lainnya jika belum terdaftar."
              >
                <SearchableSelect
                  options={prodiOptions}
                  value={form.s1Prodi}
                  valueLabel={form.s1Prodi}
                  disabled={readOnly}
                  allowManual={true}
                  alwaysShowOtherOption={true}
                  otherOptionLabel="Program studi lainnya"
                  placeholder="Cari atau pilih program studi S1/D4..."
                  onChange={(val) => setField('s1Prodi', val)}
                />
              </FormField>
              <FormField label="Tanggal/Tahun Lulus S1" required>
                <Input type="date" value={form.s1Lulus} onChange={(e) => setField('s1Lulus', e.target.value)} disabled={readOnly} />
              </FormField>
              <FormField label="Nomor Ijazah S1" required>
                <Input value={form.s1NoIjazah} onChange={(e) => setField('s1NoIjazah', e.target.value)} disabled={readOnly} />
              </FormField>
              <div className="md:col-span-2">
                <FileDropzone
                  label="File Ijazah S1 (Riwayat Pendidikan)"
                  required
                  existingUrl={existingData?.riwayatS1File}
                  selectedFile={newFiles.riwayatS1File}
                  disabled={readOnly}
                  onFileSelect={(f) => setNewFiles((p) => ({ ...p, riwayatS1File: f }))}
                  onPreviewExisting={onPreviewFile}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-sm text-slate-800">
                  Apakah Anda Sudah Menempuh Pendidikan Magister (S2)?
                </h4>
                <p className="text-xs text-slate-500">
                  Bagian ini bersifat opsional. Pilih <strong>Sudah</strong> apabila Anda memiliki ijazah S2.
                </p>
              </div>
              <div className="w-full sm:w-48 shrink-0">
                <Select
                  value={sudahS2}
                  disabled={readOnly}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSudahS2(val);
                    if (val === 'Belum') {
                      setForm((p) => ({
                        ...p,
                        s2Univ: '',
                        s2Prodi: '',
                        s2Lulus: '',
                        s2NoIjazah: '',
                      }));
                      setNewFiles((p) => ({ ...p, riwayatS2File: null }));
                    }
                  }}
                >
                  <option value="Belum">Belum</option>
                  <option value="Sudah">Sudah</option>
                </Select>
              </div>
            </div>

            {sudahS2 === 'Sudah' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-white border border-slate-200">
                <FormField label="Perguruan Tinggi S2">
                  <Input value={form.s2Univ} onChange={(e) => setField('s2Univ', e.target.value)} disabled={readOnly} />
                </FormField>
                <FormField label="Program Studi S2">
                  <SearchableSelect
                    options={prodiOptions}
                    value={form.s2Prodi}
                    valueLabel={form.s2Prodi}
                    disabled={readOnly}
                    allowManual={true}
                    alwaysShowOtherOption={true}
                    otherOptionLabel="Program studi lainnya"
                    placeholder="Cari atau pilih program studi S2..."
                    onChange={(val) => setField('s2Prodi', val)}
                  />
                </FormField>
                <FormField label="Tanggal/Tahun Lulus S2">
                  <Input type="date" value={form.s2Lulus} onChange={(e) => setField('s2Lulus', e.target.value)} disabled={readOnly} />
                </FormField>
                <FormField label="Nomor Ijazah S2">
                  <Input value={form.s2NoIjazah} onChange={(e) => setField('s2NoIjazah', e.target.value)} disabled={readOnly} />
                </FormField>
                <div className="md:col-span-2">
                  <FileDropzone
                    label="File Ijazah S2 (Opsional)"
                    existingUrl={existingData?.riwayatS2File}
                    selectedFile={newFiles.riwayatS2File}
                    disabled={readOnly}
                    onFileSelect={(f) => setNewFiles((p) => ({ ...p, riwayatS2File: f }))}
                    onPreviewExisting={onPreviewFile}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Indikator Deteksi Otomatis Linieritas */}
          <div
            className={`p-4 rounded-2xl border-2 transition ${
              liveLinearity.status === 'LINIER'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : liveLinearity.status === 'TIDAK LINIER'
                ? 'bg-rose-50 border-rose-300 text-rose-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                {liveLinearity.status === 'LINIER' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : liveLinearity.status === 'TIDAK LINIER' ? (
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                ) : (
                  <HelpCircle className="w-5 h-5 text-amber-600" />
                )}
                <h4 className="font-extrabold text-sm">
                  Hasil Deteksi Otomatis Linieritas Program Studi
                </h4>
              </div>
              <Badge tone={liveLinearity.tone} className="text-xs font-extrabold">
                {liveLinearity.status}
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] mb-2.5">
              <div className="p-2 rounded-lg bg-white/80 border border-black/5">
                <span className="block text-slate-500">Jenjang</span>
                <strong className="text-slate-900">{form.jenjangPendidikan || 'S1'}</strong>
              </div>
              <div className="p-2 rounded-lg bg-white/80 border border-black/5">
                <span className="block text-slate-500">Program Studi</span>
                <strong className="text-slate-900">{form.s1Prodi || '-'}</strong>
              </div>
              <div className="p-2 rounded-lg bg-white/80 border border-black/5">
                <span className="block text-slate-500">TMT Pendidik</span>
                <strong className="text-slate-900">{form.tmtMengajar || 'Belum diisi'}</strong>
              </div>
              <div className="p-2 rounded-lg bg-white/80 border border-black/5">
                <span className="block text-slate-500">Bidang Terdaftar</span>
                <strong className="text-slate-900">{peserta?.mapel || '-'}</strong>
              </div>
            </div>

            <p className="text-xs font-medium leading-relaxed">{liveLinearity.reason}</p>
          </div>
        </div>

        <SectionHeader>E. UPLOAD BERKAS</SectionHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {[
            {
              key: 'ijazahS1',
              label: 'Ijazah S1',
              required: true,
            },
            {
              key: 'transkripS1',
              label: 'Transkrip S1',
              required: true,
            },
            {
              key: 'izinSekolah',
              label: 'Surat Izin Kepala Sekolah/Madrasah',
              required: true,
            },
            {
              key: 'skGuru',
              label: 'SK Pengangkatan Pertama',
              required: true,
            },
            {
              key: 'paktaIntegritas',
              label: 'Pakta Integritas',
              required: true,
              extraAction: bootstrap.settings?.templatePakta ? (
                <div className="inline-flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onMouseEnter={() => prefetchPreviewUrl(bootstrap.settings.templatePakta)}
                    onFocus={() => prefetchPreviewUrl(bootstrap.settings.templatePakta)}
                    onClick={() =>
                      onPreviewFile?.(bootstrap.settings.templatePakta, 'Pratinjau Template Pakta Integritas', 'auto')
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold ppg-text-primary hover:underline"
                  >
                    <Eye className="w-3 h-3" /> Pratinjau
                  </button>
                  <a
                    href={bootstrap.settings.templatePakta}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold ppg-text-primary hover:underline"
                  >
                    Unduh Template <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ) : null,
            },
            {
              key: 'pasFoto',
              label: 'Pas Foto 4x6 (Background Merah)',
              required: true,
              accept: '.png,.jpg,.jpeg',
              allowedExtensions: ['png', 'jpg', 'jpeg'],
              extraAction: bootstrap.settings?.contohFoto ? (
                <button
                  type="button"
                  onMouseEnter={() => prefetchPreviewUrl(bootstrap.settings.contohFoto)}
                  onFocus={() => prefetchPreviewUrl(bootstrap.settings.contohFoto)}
                  onClick={() =>
                    onPreviewFile?.(bootstrap.settings.contohFoto, 'Contoh Pas Foto 4x6 Background Merah', 'image')
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold ppg-text-primary hover:underline"
                >
                  <Eye className="w-3 h-3" /> Lihat Contoh Pas Foto
                </button>
              ) : null,
            },
            {
              key: 'ktp',
              label: 'KTP',
              required: true,
            },
            {
              key: 'ketSehat',
              label: 'Surat Keterangan Sehat',
              required: true,
            },
          ].map((item) => (
            <div key={item.key} className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200 h-full">
              <FileDropzone
                label={item.label}
                required={item.required}
                accept={item.accept}
                allowedExtensions={item.allowedExtensions}
                existingUrl={existingData?.[item.key]}
                selectedFile={newFiles[item.key]}
                disabled={readOnly}
                onFileSelect={(f) => setNewFiles((p) => ({ ...p, [item.key]: f }))}
                onPreviewExisting={onPreviewFile}
                extraAction={item.extraAction}
              />
            </div>
          ))}
        </div>

        <div className="mt-5">
          <FormField label="Motivasi Mengikuti PPG" required>
            <Input
              value={form.motivasi}
              maxLength={1000}
              placeholder="Tuliskan motivasi mengikuti PPG dalam satu baris"
              onChange={(e) => setField('motivasi', e.target.value)}
              disabled={readOnly}
            />
          </FormField>
        </div>

        {uploadProgress && (
          <div className="mt-4 p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-2 text-xs font-bold ppg-text-primary">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{uploadProgress}</span>
          </div>
        )}

        {!readOnly && (
          <div className="mt-6">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              disabled={!canRevisi}
              icon={Send}
              className="w-full"
            >
              {canRevisi ? 'KIRIM BERKAS LAPOR DIRI' : 'BATAS REVISI TERCAPAI'}
            </Button>
          </div>
        )}
      </form>
    </Card>
  );
}
