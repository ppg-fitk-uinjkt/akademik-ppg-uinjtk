import React, { useEffect, useState } from 'react';
import { Power, Save } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { FormField, Input, Select, Textarea } from '../ui/Input';

/**
 * Kontrol terpusat Aktivasi (Buka/Tutup), Visibilitas Sidebar, Countdown, & Pesan Tutup
 * untuk setiap modul yang memiliki sub-menu Pengaturan.
 * Selalu tersinkronisasi dua arah dengan halaman Kelola Menu & Modul (`Modul_Config`).
 */
export default function ModuleStatusControlCard({ moduleKey, title, onSaved }) {
  const { getModul, updateModulsLocal } = useConfig();
  const { showToast } = useToast();
  const mod = getModul(moduleKey);

  const [form, setForm] = useState({
    statusLayanan: 'Buka',
    visibilitas: 'Muncul',
    countdownTarget: '',
    pesanTutup: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!mod) return;
    setForm({
      statusLayanan: mod.statusLayanan || 'Buka',
      visibilitas: mod.visibilitas || 'Muncul',
      countdownTarget: mod.countdownTarget || '',
      pesanTutup: mod.pesanTutup || '',
    });
  }, [mod]);

  if (!mod) return null;

  const isOpen = (form.statusLayanan || 'Buka') === 'Buka';
  const modIsOpen = (mod.statusLayanan || 'Buka') === 'Buka';

  const commitModuleUpdate = async (patch) => {
    setSaving(true);
    try {
      const payload = {
        ...mod,
        ...form,
        ...patch,
      };
      const res = await callApi('admin.upsertModulConfig', payload);
      if (!res?.ok) throw new Error(res?.message || 'Gagal memperbarui status modul.');
      if (Array.isArray(res.data)) {
        updateModulsLocal(res.data);
      }
      const nextStatus = payload.statusLayanan === 'Tutup' ? 'Tutup (Non-Aktif)' : 'Buka (Aktif)';
      showToast(
        'success',
        `Status modul "${mod.namaMenu}" diubah ke ${nextStatus} & langsung tersinkronisasi dengan Kelola Menu.`
      );
      onSaved?.(payload);
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui status modul.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      title={title || `Status Aktif & Visibilitas Layanan (${mod.namaMenu})`}
      subtitle="Sinkron otomatis dua arah dengan menu Kelola Menu & Modul"
      accent={modIsOpen ? 'emerald' : 'red'}
      headerRight={
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={modIsOpen ? 'success' : 'danger'}>
            {modIsOpen ? 'Aktif (Buka)' : 'Non-Aktif (Tutup)'}
          </Badge>
          <Badge tone="neutral">{mod.visibilitas || 'Muncul'}</Badge>
          <Button
            type="button"
            variant={modIsOpen ? 'danger' : 'emerald'}
            size="sm"
            icon={Power}
            loading={saving}
            onClick={() => {
              const nextStatus = modIsOpen ? 'Tutup' : 'Buka';
              setForm((p) => ({ ...p, statusLayanan: nextStatus }));
              commitModuleUpdate({ statusLayanan: nextStatus });
            }}
          >
            {modIsOpen ? 'Non-Aktifkan (Tutup)' : 'Aktifkan (Buka)'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FormField label="Status Layanan">
            <Select
              value={form.statusLayanan}
              onChange={(e) => setForm((p) => ({ ...p, statusLayanan: e.target.value }))}
            >
              <option value="Buka">Buka (Aktif)</option>
              <option value="Tutup">Tutup (Non-Aktif)</option>
            </Select>
          </FormField>

          <FormField label="Visibilitas di Sidebar Peserta">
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

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-slate-500">
            Status aktif saat disimpan:{' '}
            <strong className={isOpen ? 'text-emerald-700' : 'text-red-700'}>
              {isOpen ? 'Buka (Aktif)' : 'Tutup (Non-Aktif)'}
            </strong>
          </span>
          <Button
            type="button"
            variant="primary"
            size="sm"
            icon={Save}
            loading={saving}
            onClick={() => commitModuleUpdate({})}
          >
            Simpan Status &amp; Sinkron ke Kelola Menu
          </Button>
        </div>
      </div>
    </Card>
  );
}
