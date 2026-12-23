import React, { useCallback, useEffect, useState } from 'react';
import { Clock, ExternalLink, MessageCircle, Phone, UsersRound } from 'lucide-react';
import { callApi } from '../../../services/apiClient';
import { useAuth } from '../../../context/AuthContext';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../../context/ToastContext';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import StatusBanner from '../../../components/ui/StatusBanner';
import PageTransition from '../../../components/ui/PageTransition';
import ClosedServiceView from '../../../components/shared/ClosedServiceView';

export default function PembagianKelasPage({ onNavigate }) {
  const { activePeserta, isBypassMode, devPreviewMode, isPesertaNonAktif } = useAuth();
  const { getModul } = useConfig();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const modConfig = getModul('pembagian-kelas');

  const fetchKelas = useCallback(async () => {
    if (!activePeserta?.noAkun) return;
    setLoading(true);
    try {
      const res = await callApi('kelas.getMhs', { noAkun: activePeserta.noAkun });
      if (!res?.ok) throw new Error(res?.message || 'Gagal memuat informasi kelas.');
      setData(res.data);
    } catch (err) {
      showToast('error', err?.message || 'Gagal memuat informasi pembagian kelas.');
    } finally {
      setLoading(false);
    }
  }, [activePeserta?.noAkun, showToast]);

  useEffect(() => {
    fetchKelas();
  }, [fetchKelas]);

  if (!isBypassMode && !devPreviewMode && (modConfig?.statusLayanan === 'Tutup' || (data && data.isOpen === false))) {
    return (
      <ClosedServiceView
        title="Pengumuman Pembagian Kelas Ditutup"
        message={modConfig?.pesanTutup || 'Pengumuman pembagian kelas dan wali kelas saat ini ditutup sementara.'}
        countdownTarget={modConfig?.countdownTarget}
        onBack={() => onNavigate('/dashboard')}
      />
    );
  }

  if (isPesertaNonAktif) {
    return (
      <PageTransition className="space-y-4">
        <StatusBanner
          tone="danger"
          title="Layanan Terkunci (Status Kepesertaan: Non-Aktif)"
        >
          Peserta berstatus Non-Aktif tidak diplot ke dalam kelas perwalian. Catatan: {activePeserta?.catatanStatus || '-'}
        </StatusBanner>
        <Button variant="outline" onClick={() => onNavigate('/dashboard')}>Kembali ke Profil Dashboard</Button>
      </PageTransition>
    );
  }

  const isPendingPlotting = !data?.kelas && !data?.dosen;

  return (
    <PageTransition className="space-y-5">
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <UsersRound className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">Pembagian Kelas &amp; Dosen Wali</h2>
              <p className="text-xs sm:text-sm text-emerald-100 mt-0.5">
                Informasi kelompok kelas, nama Wali Kelas / Dosen Wali, serta tautan resmi Grup WhatsApp kelas.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="neutral" className="bg-white/20 text-white border-0">
              No Akun: {activePeserta?.noAkun} · {activePeserta?.nama} · {activePeserta?.mapel || '-'}
            </Badge>
          </div>
        </div>
      </div>

      {loading ? (
        <Card><p className="text-sm text-slate-500">Memuat informasi pembagian kelas Anda...</p></Card>
      ) : isPendingPlotting ? (
        <Card className="text-center py-10 space-y-4 border-2 border-amber-200 bg-amber-50/60">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500 text-white flex items-center justify-center">
            <Clock className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h3 className="text-lg font-extrabold text-amber-900">
              KELAS DAN WALI KELAS ANDA SEDANG DALAM PROSES
            </h3>
            <p className="text-xs sm:text-sm text-amber-800">
              Admin LPTK sedang melakukan finalisasi plotting peserta aktif ke masing-masing kelas. Silakan periksa kembali halaman ini secara berkala.
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card title="Detail Penempatan Kelas" icon={UsersRound} accent="emerald" className="lg:col-span-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs font-semibold text-slate-500">Nama Mahasiswa</p>
                <p className="font-extrabold text-slate-900 mt-1">{data?.nama || activePeserta?.nama}</p>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                <p className="text-xs font-semibold text-emerald-700">Grup Kelas</p>
                <p className="font-extrabold text-emerald-900 text-lg mt-1">{data?.kelas || '-'}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs font-semibold text-slate-500">Dosen Wali / Wali Kelas</p>
                <p className="font-bold text-slate-900 mt-1">{data?.dosen || '-'}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-xs font-semibold text-slate-500">Nomor WhatsApp Dosen Wali</p>
                <p className="font-bold text-slate-900 font-mono mt-1">{data?.waDosenDisplay || '-'}</p>
              </div>
            </div>

            {data?.statusGrup && (
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">Status Keikutsertaan Grup Kelas:</span>
                <Badge tone={data.statusGrup.toLowerCase().includes('sudah') ? 'success' : 'warning'}>
                  {data.statusGrup}
                </Badge>
              </div>
            )}
          </Card>

          <Card title="Tautan Komunikasi Resmi" icon={MessageCircle} accent="blue">
            <div className="space-y-3">
              {data?.linkGrup ? (
                <a
                  href={data.linkGrup}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition shadow-sm"
                >
                  <UsersRound className="w-4 h-4" />
                  Gabung Grup Kelas (WhatsApp)
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  Link Grup WA kelas belum dibagikan oleh Dosen Wali.
                </div>
              )}

              {data?.waDosenFormatted ? (
                <a
                  href={`https://wa.me/${data.waDosenFormatted}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition shadow-sm"
                >
                  <Phone className="w-4 h-4" />
                  Hubungi Dosen Wali
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : null}

              <p className="text-xs text-slate-500 leading-relaxed pt-1">
                Pastikan Anda segera bergabung ke Grup WhatsApp kelas dan melaporkan kepada Dosen Wali apabila mengalami kendala akses.
              </p>
            </div>
          </Card>
        </div>
      )}
    </PageTransition>
  );
}
