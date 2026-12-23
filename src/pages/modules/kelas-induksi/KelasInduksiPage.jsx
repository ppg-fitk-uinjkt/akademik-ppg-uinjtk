import React, { useCallback, useEffect, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { callApi } from '../../../services/apiClient';
import { useAuth } from '../../../context/AuthContext';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../../context/ToastContext';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import StatusBanner from '../../../components/ui/StatusBanner';
import PageTransition from '../../../components/ui/PageTransition';
import ClosedServiceView from '../../../components/shared/ClosedServiceView';

function formatWaHref(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `https://wa.me/62${digits.slice(1)}`;
  if (digits.startsWith('62')) return `https://wa.me/${digits}`;
  return `https://wa.me/62${digits}`;
}

export default function KelasInduksiPage({ onBack }) {
  const { activePeserta, isBypassMode, devPreviewMode } = useAuth();
  const { bootstrap } = useConfig();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [info, setInfo] = useState(null);

  const modConfig = (bootstrap.moduls || []).find((m) => m.moduleKey === 'kelas-induksi');

  const fetchInduksi = useCallback(async () => {
    if (!activePeserta?.noAkun) return;
    setLoading(true);
    try {
      const res = await callApi('induksi.getMhs', { noAkun: activePeserta.noAkun });
      if (res?.ok) setInfo(res.data);
    } finally {
      setLoading(false);
    }
  }, [activePeserta?.noAkun]);

  useEffect(() => {
    fetchInduksi();
  }, [fetchInduksi]);

  if (!isBypassMode && !devPreviewMode && modConfig?.statusLayanan === 'Tutup') {
    return (
      <ClosedServiceView
        title="Mohon Maaf, Layanan Kelas Induksi Sedang Ditutup"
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
        message={activePeserta.catatanStatus || 'Status kepesertaan Anda Non-Aktif. Hubungi Admin PPG.'}
        onBack={onBack}
      />
    );
  }

  const updateGroupStatus = async (status) => {
    setSaving(true);
    try {
      const res = await callApi('induksi.updateMhsGroupStatus', {
        noAkun: activePeserta.noAkun,
        status,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal memperbarui status grup.');
      setInfo((prev) => ({ ...(prev || {}), statusGrup: status }));
      showToast('success', `Status keikutsertaan grup Kelas Induksi diperbarui: ${status}`);
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui status.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin ppg-text-primary mx-auto mb-2" />
        <p className="text-sm font-semibold">Memuat informasi Kelas Induksi...</p>
      </div>
    );
  }

  const statusGrup = info?.statusGrup || 'BELUM MASUK GRUP';
  const waHref = formatWaHref(info?.waDosen);

  return (
    <PageTransition className="space-y-5">
      <div className="ppg-header-grad rounded-2xl p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <BookMarked className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">Kelas Induksi PPG</h2>
              <p className="text-xs sm:text-sm text-white/80">
                Informasi penempatan Kelas Induksi, Dosen/Pengampu, dan tautan Grup WhatsApp Induksi.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={fetchInduksi} className="bg-white text-slate-800 border-white">
            Refresh Data
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title="Identitas & Kelas Induksi">
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-[11px] font-bold uppercase text-slate-400">Nama Peserta &amp; Nomor Akun</p>
              <p className="font-extrabold text-slate-900 text-base">{info?.nama || activePeserta?.nama}</p>
              <p className="font-mono text-xs text-slate-500">{info?.noAkun || activePeserta?.noAkun}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-400">Bidang Studi</p>
                <p className="font-bold text-slate-800">{info?.bidang || '-'}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-400">Kelas Induksi</p>
                <Badge tone={info?.kelasInduksi === 'BELUM DIPLOT' ? 'warning' : 'info'}>
                  {info?.kelasInduksi || 'BELUM DIPLOT'}
                </Badge>
              </div>
            </div>
          </div>
        </Card>

        <Card title="Dosen Pengampu Induksi & Grup WhatsApp">
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-[11px] font-bold uppercase text-slate-400">Nama Dosen / Pengampu</p>
              <p className="font-extrabold text-slate-900">{info?.dosenInduksi || 'BELUM DITENTUKAN'}</p>
              {info?.waDosen ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 mt-1 text-xs font-bold text-emerald-700 hover:underline font-mono"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {info.waDosen} (Chat WhatsApp)
                </a>
              ) : (
                <p className="text-xs text-slate-400 mt-1">Nomor WhatsApp belum tercantum</p>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-[11px] font-bold uppercase text-slate-400">Grup WhatsApp Kelas Induksi</p>
              {info?.linkGrup ? (
                <a
                  href={info.linkGrup}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl ppg-btn-theme text-xs font-bold shadow-sm transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Gabung Grup WhatsApp Induksi
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <StatusBanner tone="warning" title="Tautan Grup Belum Tersedia">
                  Link grup WhatsApp Kelas Induksi sedang disiapkan oleh Admin LPTK.
                </StatusBanner>
              )}
            </div>
          </div>
        </Card>
      </div>

      <Card
        title="Konfirmasi Keikutsertaan Grup Induksi"
        subtitle="Tandai status Anda setelah berhasil bergabung ke grup WhatsApp Kelas Induksi."
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Status Anda Saat Ini:</span>
            <Badge
              tone={
                statusGrup === 'SUDAH MASUK GRUP'
                  ? 'success'
                  : statusGrup === 'PROSES PENGAJUAN'
                  ? 'warning'
                  : 'neutral'
              }
            >
              {statusGrup}
            </Badge>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={statusGrup === 'SUDAH MASUK GRUP' ? 'emerald' : 'primary'}
              size="sm"
              icon={CheckCircle2}
              loading={saving}
              disabled={isBypassMode}
              onClick={() => updateGroupStatus('SUDAH MASUK GRUP')}
            >
              Saya Sudah Masuk Grup
            </Button>
            <Button
              variant="outline"
              size="sm"
              loading={saving}
              disabled={isBypassMode}
              onClick={() => updateGroupStatus('PROSES PENGAJUAN')}
            >
              Proses Pengajuan
            </Button>
          </div>
        </div>
      </Card>
    </PageTransition>
  );
}
