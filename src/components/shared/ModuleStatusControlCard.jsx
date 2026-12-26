import React, { useEffect, useState } from 'react';
import { Eye, Lock, Power, Save } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { FormField, Input, Select, Textarea } from '../ui/Input';

const FORM_CAPABLE_KEYS = ['lapor-diri', 'rpl', 'pra-ukin', 'verifikasi-identitas'];

/**
 * Kontrol tunggal Aktivasi (Buka / Tutup Form / Tutup Akses), Visibilitas Sidebar,
 * Countdown, & Pesan Tutup untuk setiap modul yang memiliki sub-menu Pengaturan.
 * Tersinkronisasi dua arah secara langsung dengan halaman Kelola Menu (`Modul_Config`).
 */
export default function ModuleStatusControlCard({ moduleKey, title, onSaved }) {
  const { getModul, updateModulsLocal } = useConfig();
  const { showToast } = useToast();
  const mod = getModul(moduleKey);

  const [form, setForm] = useState({
    visibilitas: 'Muncul',
    countdownTarget: '',
    pesanTutup: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!mod) return;
    setForm({
      visibilitas: mod.visibilitas || 'Muncul',
      countdownTarget: mod.countdownTarget || '',
      pesanTutup: mod.pesanTutup || '',
    });
  }, [mod]);

  if (!mod) return null;

  const supportsFormClose = FORM_CAPABLE_KEYS.includes(moduleKey);
  const currentStatus = mod.statusLayanan || 'Buka';
  const modIsOpen = currentStatus === 'Buka';
  const modIsFormClosed = currentStatus === 'Tutup Form';

  const commitModuleUpdate = async (patch = {}) => {
    setSaving(true);
    try {
      const payload = {
        ...mod,
        ...form,
        statusLayanan: currentStatus,
        ...patch,
      };
      const res = await callApi('admin.upsertModulConfig', payload);
      if (!res?.ok) throw new Error(res?.message || 'Gagal memperbarui status modul.');
      if (Array.isArray(res.data)) {
        updateModulsLocal(res.data);
      }
      const nextStatusLabel =
        payload.statusLayanan === 'Tutup'
          ? 'Tutup Akses'
          : payload.statusLayanan === 'Tutup Form'
          ? 'Tutup Form (Tampilkan Hasil Isian)'
          : 'Buka (Aktif)';
      showToast(
        'success',
        `Status modul "${mod.namaMenu}" disinkronkan (${nextStatusLabel}) ke Kelola Menu.`
      );
      onSaved?.(payload);
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui status modul.');
    } finally {
      setSaving(false);
    }
  };

  const accentTone = modIsOpen ? 'emerald' : modIsFormClosed ? 'orange' : 'red';
  const badgeTone = modIsOpen ? 'success' : modIsFormClosed ? 'warning' : 'danger';
  const badgeText = modIsOpen
    ? 'Aktif (Buka)'
    : modIsFormClosed
    ? 'Tutup Form (Lihat Hasil)'
    : 'Tutup Akses';

  const targetRole = String(mod.targetRole || 'peserta').toLowerCase();
  const roleBadgeLabel =
    targetRole === 'peserta'
      ? 'Khusus Peserta'
      : targetRole === 'penilai'
      ? 'Verifikator / Penilai / Dosen'
      : targetRole === 'verifikator'
      ? 'Verifikator'
      : targetRole === 'dosen'
      ? 'Dosen / Wali Kelas'
      : targetRole === 'petugas'
      ? 'Petugas'
      : 'Semua Staf / Dosen';
  const roleBadgeTone = targetRole === 'peserta' ? 'info' : 'purple';

  return (
    <Card
      title={title || `Status Aktif & Pengaturan Tampilan (${mod.namaMenu})`}
      accent={accentTone}
      headerRight={
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={roleBadgeTone}>{roleBadgeLabel}</Badge>
          <Badge tone={badgeTone}>{badgeText}</Badge>
          <Badge tone="neutral">{mod.visibilitas || 'Muncul'}</Badge>
          {supportsFormClose ? (
            <div className="inline-flex flex-wrap p-0.5 rounded-xl bg-white/95 border border-slate-200 gap-1">
              <Button
                type="button"
                variant={modIsOpen ? 'emerald' : 'outline'}
                size="sm"
                icon={Power}
                disabled={saving}
                onClick={() => commitModuleUpdate({ statusLayanan: 'Buka' })}
              >
                Buka
              </Button>
              <Button
                type="button"
                variant={modIsFormClosed ? 'orange' : 'outline'}
                size="sm"
                icon={Eye}
                disabled={saving}
                onClick={() => commitModuleUpdate({ statusLayanan: 'Tutup Form' })}
              >
                Tutup Form
              </Button>
              <Button
                type="button"
                variant={currentStatus === 'Tutup' ? 'danger' : 'outline'}
                size="sm"
                icon={Lock}
                disabled={saving}
                onClick={() => commitModuleUpdate({ statusLayanan: 'Tutup' })}
              >
                Tutup Akses
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant={modIsOpen ? 'danger' : 'emerald'}
              size="sm"
              icon={Power}
              loading={saving}
              onClick={() => commitModuleUpdate({ statusLayanan: modIsOpen ? 'Tutup' : 'Buka' })}
            >
              {modIsOpen ? 'Non-Aktifkan (Tutup)' : 'Aktifkan (Buka)'}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {supportsFormClose && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className={`p-3 rounded-xl border ${modIsOpen ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
              <p className="font-extrabold">1. Buka</p>
              <p className="mt-0.5">Peserta dapat mengisi &amp; merevisi formulir atau melihat rangkuman.</p>
            </div>
            <div className={`p-3 rounded-xl border ${modIsFormClosed ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
              <p className="font-extrabold">2. Tutup Form (Lihat Hasil)</p>
              <p className="mt-0.5">Pengisian berakhir; peserta yang sudah isi melihat hasilnya, yang belum isi melihat keterangan belum mengisi.</p>
            </div>
            <div className={`p-3 rounded-xl border ${currentStatus === 'Tutup' ? 'bg-rose-50 border-rose-300 text-rose-900' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
              <p className="font-extrabold">3. Tutup Akses</p>
              <p className="mt-0.5">Seluruh halaman modul terkunci dengan layar pesan tutup &amp; countdown.</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Visibilitas di Sidebar">
            <Select
              value={form.visibilitas}
              onChange={(e) => setForm((p) => ({ ...p, visibilitas: e.target.value }))}
            >
              <option value="Muncul">Muncul</option>
              <option value="Sembunyikan">Sembunyikan</option>
            </Select>
          </FormField>

          <FormField label="Target Countdown Pembukaan (Opsional)">
            <Input
              type="datetime-local"
              value={form.countdownTarget}
              onChange={(e) => setForm((p) => ({ ...p, countdownTarget: e.target.value }))}
            />
          </FormField>
        </div>

        <FormField label="Pesan Redaksi Jika Ditutup">
          <Textarea
            rows={2}
            value={form.pesanTutup}
            onChange={(e) => setForm((p) => ({ ...p, pesanTutup: e.target.value }))}
            placeholder="Mohon maaf, layanan ini sedang ditutup sementara."
          />
        </FormField>

        <div className="flex justify-end pt-1">
          <Button
            type="button"
            variant="primary"
            size="sm"
            icon={Save}
            loading={saving}
            onClick={() => commitModuleUpdate({})}
          >
            Simpan Visibilitas, Countdown &amp; Redaksi
          </Button>
        </div>
      </div>
    </Card>
  );
}
