import React from 'react';
import { Eye, Edit3, ArrowLeft } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import { prefetchPreviewUrl } from '../../../components/shared/DrivePreviewModal';

const formatDateId = (val) => {
  if (!val) return '';
  const m = String(val).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(val);
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
};

const formatHonor = (val) => {
  const digits = String(val || '').replace(/\D/g, '');
  return digits ? `Rp ${digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}` : '';
};

export default function LaporDiriSummary({
  data,
  onRequestEdit,
  onBack,
  onPreviewFile,
  readOnly = false,
  backLabel = '',
  footerTitle = '',
  footerSubtitle = '',
}) {
  const d = data || {};
  const region = (nameKey, idKey) => String(d[nameKey] || d[idKey] || '').toUpperCase();

  const Section = ({ title, items, fullWidth = false }) => (
    <Card className="mb-4" bodyClassName="p-5">
      <h4 className="font-extrabold text-emerald-700 text-sm pb-2.5 mb-3.5 border-b border-slate-200">{title}</h4>
      <div className={`grid gap-3 ${fullWidth ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
        {items.map((item) => (
          <div key={item.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="block text-[11px] font-bold text-slate-500 mb-1">{item.label}</span>
            {item.fileUrl !== undefined ? (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className={`text-sm font-semibold ${item.fileUrl ? 'text-slate-800' : 'text-slate-400 italic'}`}>
                  {item.fileUrl ? 'Berkas sudah diunggah' : 'Berkas tidak tersedia'}
                </span>
                {item.fileUrl && (
                  <button
                    type="button"
                    onMouseEnter={() => prefetchPreviewUrl(item.fileUrl)}
                    onFocus={() => prefetchPreviewUrl(item.fileUrl)}
                    onClick={() => onPreviewFile?.(item.fileUrl, item.label)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-emerald-600 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white text-xs font-bold transition"
                  >
                    <Eye className="w-3.5 h-3.5" /> Lihat
                  </button>
                )}
              </div>
            ) : (
              <span className={`block text-sm font-semibold break-words ${item.value ? 'text-slate-900' : 'text-slate-400 italic'}`}>
                {item.value || item.emptyText || 'Belum diisi'}
              </span>
            )}
          </div>
        ))}
      </div>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="text-center py-2">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Rangkuman Data Lapor Diri</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Berikut adalah data terakhir yang telah dikirim (hanya-baca). Revisi dilakukan: <strong>{d.revisiStatus || 0} / 3</strong>.
        </p>
      </div>

      <Section
        title="A. IDENTITAS DIRI"
        items={[
          { label: 'Nomor Akun', value: d.noAkun || d.noPeserta },
          { label: 'Nama Lengkap (Sesuai Ijazah S1/S2)', value: d.namaIjazahS1 },
          { label: 'Tempat Lahir', value: d.tempatlahir },
          { label: 'Tanggal Lahir', value: formatDateId(d.tanggallahir) },
          { label: 'NPK', value: d.npk },
          { label: 'NUPTK', value: d.nuptk },
          { label: 'NISN', value: d.nisn },
          { label: 'Disabilitas', value: d.disabilitas },
          { label: 'Status Guru', value: d.statusGuru },
          { label: 'NIP', value: d.nip },
          { label: 'Status Kawin', value: d.statusKawin },
          { label: 'Email Pribadi', value: d.emailPribadi },
          { label: 'Nama Ayah', value: d.namaAyah },
          { label: 'Nama Ibu', value: d.namaIbu },
        ]}
      />

      <Section
        title="B. ALAMAT & KONTAK"
        items={[
          { label: 'Nomor WhatsApp', value: d.whatsapp },
          { label: 'Nomor Kontak Darurat', value: d.kontakDarurat },
          { label: 'Hubungan Kontak Darurat', value: d.hubDarurat },
          { label: 'Alamat Jalan Domisili', value: d.dom_jalan },
          { label: 'RT Domisili', value: d.dom_rt },
          { label: 'RW Domisili', value: d.dom_rw },
          { label: 'Provinsi Domisili', value: region('dom_prov_nama', 'dom_prov') },
          { label: 'Kabupaten/Kota Domisili', value: region('dom_kab_nama', 'dom_kab') },
          { label: 'Kecamatan Domisili', value: region('dom_kec_nama', 'dom_kec') },
          { label: 'Kelurahan/Desa Domisili', value: region('dom_kel_nama', 'dom_kel') },
          { label: 'Kode Pos Domisili', value: d.dom_kodepos },
        ]}
      />

      <Section
        title="C. DATA TEMPAT TUGAS"
        items={[
          { label: 'Nama Sekolah', value: d.satker_nama },
          { label: 'Jenjang Mengajar', value: d.JenjangMengajar },
          { label: 'Alamat Jalan Tempat Tugas', value: d.sat_jalan },
          { label: 'RT Tempat Tugas', value: d.sat_rt },
          { label: 'RW Tempat Tugas', value: d.sat_rw },
          { label: 'Provinsi Tempat Tugas', value: region('sat_prov_nama', 'sat_prov') },
          { label: 'Kabupaten/Kota Tempat Tugas', value: region('sat_kab_nama', 'sat_kab') },
          { label: 'Kecamatan Tempat Tugas', value: region('sat_kec_nama', 'sat_kec') },
          { label: 'Kelurahan/Desa Tempat Tugas', value: region('sat_kel_nama', 'sat_kel') },
          { label: 'Kode Pos Tempat Tugas', value: d.sat_kodepos },
          { label: 'TMT Mengajar', value: formatDateId(d.tmtMengajar) },
          { label: 'Honor', value: formatHonor(d.honor) },
        ]}
      />

      <Section
        title="D. RIWAYAT PENDIDIKAN & LINIERITAS"
        items={[
          { label: 'Jenjang Pendidikan Acuan', value: d.jenjangPendidikan || 'S1' },
          { label: 'Kategori Perguruan Tinggi', value: d.jenisPt || 'Umum' },
          { label: 'Perguruan Tinggi S1', value: d.s1Univ },
          { label: 'Program Studi S1', value: d.s1Prodi },
          ...(readOnly ? [{ label: 'Status Deteksi Otomatis Linieritas', value: d.autoLinearityStatus || 'Menunggu evaluasi' }] : []),
          { label: 'Tanggal/Tahun Lulus S1', value: formatDateId(d.s1Lulus) },
          { label: 'Nomor Ijazah S1', value: d.s1NoIjazah },
          { label: 'File Ijazah S1 (Riwayat)', fileUrl: d.riwayatS1File || '' },
          { label: 'Perguruan Tinggi S2', value: d.s2Univ, emptyText: 'Tidak menempuh S2 / kosong' },
          { label: 'Program Studi S2', value: d.s2Prodi, emptyText: 'Tidak menempuh S2 / kosong' },
          { label: 'Tanggal/Tahun Lulus S2', value: formatDateId(d.s2Lulus), emptyText: 'Tidak menempuh S2 / kosong' },
          { label: 'Nomor Ijazah S2', value: d.s2NoIjazah, emptyText: 'Tidak menempuh S2 / kosong' },
          { label: 'File Ijazah S2 (Opsional)', fileUrl: d.riwayatS2File || '' },
        ]}
      />

      <Section
        title="E. UPLOAD BERKAS"
        items={[
          { label: 'Ijazah S1', fileUrl: d.ijazahS1 || '' },
          { label: 'Transkrip S1', fileUrl: d.transkripS1 || '' },
          { label: 'Surat Izin Kepala Sekolah/Madrasah', fileUrl: d.izinSekolah || '' },
          { label: 'SK Pengangkatan Pertama', fileUrl: d.skGuru || '' },
          { label: 'Pakta Integritas', fileUrl: d.paktaIntegritas || '' },
          { label: 'Pas Foto 4x6', fileUrl: d.pasFoto || '' },
          { label: 'KTP', fileUrl: d.ktp || '' },
          { label: 'Surat Keterangan Sehat', fileUrl: d.ketSehat || '' },
        ]}
      />

      <Section
        title="MOTIVASI MENGIKUTI PPG"
        fullWidth
        items={[{ label: 'Motivasi', value: d.motivasi }]}
      />

      <Card className="bg-slate-50 border-2 border-slate-200 text-center" bodyClassName="p-6">
        <h4 className="font-extrabold text-slate-900 text-base mb-1">
          {footerTitle || (readOnly ? 'Mode Inspeksi Rangkuman Lapor Diri' : 'Apakah Anda ingin memperbaiki data?')}
        </h4>
        <p className="text-xs sm:text-sm text-slate-500 mb-4">
          {footerSubtitle ||
            (readOnly
              ? 'Anda sedang melihat rangkuman tersimpan milik peserta dalam mode Bypass Preview.'
              : 'Periksa rangkuman di atas. Pilih Perbaiki jika ada data yang perlu diperbarui.')}
        </p>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          {!readOnly && (
            <Button variant="emerald" icon={Edit3} onClick={onRequestEdit}>
              Perbaiki
            </Button>
          )}
          <Button variant="outline" icon={ArrowLeft} onClick={onBack}>
            {backLabel || (readOnly ? 'Kembali ke Profil Peserta' : 'Tidak, kembali ke beranda')}
          </Button>
        </div>
      </Card>
    </div>
  );
}
