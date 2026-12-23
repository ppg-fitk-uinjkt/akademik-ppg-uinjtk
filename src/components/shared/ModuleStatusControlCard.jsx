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
 * Kontrol tunggal Aktivasi (Buka/Tutup), Visibilitas Sidebar, Countdown, & Pesan Tutup
 * untuk setiap modul yang memiliki sub-menu Pengaturan.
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

  const modIsOpen = (mod.statusLayanan || 'Buka') === 'Buka';

  const commitModuleUpdate = async (patch = {}) => {
    setSaving(true);
    try {
      const payload = {
        ...mod,
        ...form,
        statusLayanan: mod.statusLayanan || 'Buka',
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
        `Status modul "${mod.namaMenu}" disinkronkan (${nextStatus}) ke Kelola Menu.`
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
      title={title || `Status Aktif & Pengaturan Tampilan (${mod.namaMenu})`}
      subtitle="1 kontrol terpusat — otomatis sinkron dua arah dengan Kelola Menu"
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
            onClick={() => commitModuleUpdate({ statusLayanan: modIsOpen ? 'Tutup' : 'Buka' })}
          >
            {modIsOpen ? 'Non-Aktifkan (Tutup)' : 'Aktifkan (Buka)'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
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
