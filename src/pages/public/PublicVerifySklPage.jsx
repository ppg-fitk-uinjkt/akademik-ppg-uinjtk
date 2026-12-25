import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Printer,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';

export default function PublicVerifySklPage({ code = '', noAkun = '' }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    callApi('public.verifySkl', { code, noAkun }, { silent: true })
      .then((res) => {
        if (cancelled) return;
        if (!res?.ok || !res.data) {
          setError(res?.message || 'Dokumen SKL tidak ditemukan atau kode validasi tidak sah.');
          setData(null);
        } else {
          setData(res.data);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Gagal memeriksa keaslian dokumen SKL.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [code, noAkun]);

  const rows = data
    ? [
        { label: 'Nama Lengkap', value: data.namaFinal },
        { label: 'Nomor Akun / Peserta', value: data.noAkun },
        { label: 'NIM PPG', value: data.nim },
        ...(data.nikMasked ? [{ label: 'NIK', value: data.nikMasked }] : []),
        { label: 'Tempat, Tanggal Lahir', value: data.ttlFinal },
        { label: 'Bidang Studi', value: data.bidangStudi },
        { label: 'Kelas', value: data.kelas },
        { label: 'Jenis PPG', value: data.jenisPpg || 'Dalam Jabatan' },
        ...(data.pisn && data.pisn !== '-' ? [{ label: 'PISN', value: data.pisn }] : []),
        ...(data.noRegister && data.noRegister !== '-' ? [{ label: 'Nomor Register', value: data.noRegister }] : []),
        ...(data.noSeri && data.noSeri !== '-' ? [{ label: 'Nomor Seri', value: data.noSeri }] : []),
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 flex flex-col items-center justify-center print:bg-white print:py-0">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden print:shadow-none print:border-0">
        {loading ? (
          <div className="py-20 px-6 text-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-teal-600 mx-auto mb-3" />
            <p className="text-sm font-bold">Memverifikasi keaslian dokumen SKL...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">Dokumen Tidak Ditemukan</h1>
            <p className="text-xs sm:text-sm text-slate-600">{error}</p>
            <a
              href={window.location.origin}
              className="inline-block text-xs font-bold text-slate-600 hover:text-slate-900 underline pt-2 print:hidden"
            >
              Kembali ke Portal PPG UIN Jakarta
            </a>
          </div>
        ) : (
          <div className="p-6 sm:p-8 space-y-5">
            {/* Status Header */}
            <div className="text-center space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold uppercase tracking-wider">
                <CheckCircle2 className="w-3.5 h-3.5" />
                TERVERIFIKASI
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight uppercase">
                SURAT KETERANGAN LULUS (SKL)
              </h1>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-500 flex-wrap">
                <span>Kode Validasi:</span>
                <span className="font-mono font-extrabold text-emerald-700 bg-emerald-50 border border-dashed border-emerald-400 rounded-lg px-2.5 py-1">
                  {data.kodeValidasi}
                </span>
              </div>

              {(data.nomorSuratSkl || data.tanggalTerbitSkl) && (
                <p className="text-[11px] text-slate-500">
                  Nomor Surat Resmi: <strong className="text-slate-700">{data.nomorSuratSkl}</strong>
                  {data.tanggalTerbitSkl ? ` • ${data.tanggalTerbitSkl}` : ''}
                </p>
              )}
            </div>

            {/* Detail Rows */}
            <div className="border-t border-slate-100 divide-y divide-slate-100 text-xs sm:text-sm">
              {rows.map((item) => (
                <div key={item.label} className="py-2.5 flex items-start justify-between gap-4">
                  <span className="text-slate-500 shrink-0">{item.label}</span>
                  <span className="font-bold text-slate-900 text-right break-words">
                    {item.value || '-'}
                  </span>
                </div>
              ))}
            </div>

            {/* Kotak Pernyataan Resmi */}
            <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 border-l-4 border-l-sky-600 text-xs text-slate-700 leading-relaxed">
              <strong>Surat Keterangan Lulus (SKL)</strong> atas nama{' '}
              <strong>{data.namaFinal}</strong> (NIM <strong>{data.nim || '-'}</strong>), Bidang Studi{' '}
              <strong>{data.bidangStudi}</strong>, telah <strong>DIVERIFIKASI</strong> dan tercatat secara resmi dalam sistem Portal PPG Terintegrasi Fakultas Ilmu Tarbiyah dan Keguruan UIN Syarif Hidayatullah Jakarta
              {data.nomorSuratSkl ? (
                <>
                  {' '}dengan Nomor Surat <strong>{data.nomorSuratSkl}</strong>
                </>
              ) : null}
              . Dokumen ini sah dan terdaftar dengan kode validasi{' '}
              <strong className="font-mono">{data.kodeValidasi}</strong>.
            </div>

            {/* Tombol Aksi */}
            <div className="space-y-2.5 pt-1 print:hidden">
              {data.linkPdf && (
                <a
                  href={data.linkPdf}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-sm transition"
                >
                  <Download className="w-4 h-4" />
                  Unduh Dokumen Resmi (PDF)
                </a>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-bold transition"
              >
                <Printer className="w-4 h-4" />
                Cetak Halaman Verifikasi
              </button>
              <div className="text-center pt-1">
                <a
                  href={window.location.origin}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Kembali ke Portal PPG UIN Jakarta
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
