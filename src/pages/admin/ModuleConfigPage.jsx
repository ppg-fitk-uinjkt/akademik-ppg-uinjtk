import React, { useState } from 'react';
import { Edit2, Plus, Power, Trash2 } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { AVAILABLE_ICON_NAMES, resolveIcon } from '../../utils/iconResolver';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import { FormField, Input, Select, Textarea } from '../../components/ui/Input';

const CORE_KEYS = ['dashboard', 'lapor-diri', 'rpl', 'pra-ukin', 'verifikasi-lapor-diri', 'pembagian-kelas'];

export default function ModuleConfigPage() {
  const { bootstrap, updateModulsLocal } = useConfig();
  const { showToast } = useToast();
  const [modal, setModal] = useState({ open: false, isNew: false, form: {} });
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setModal({
      open: true,
      isNew: true,
      form: {
        moduleKey: '',
        namaMenu: '',
        iconName: 'Link2',
        statusLayanan: 'Buka',
        visibilitas: 'Muncul',
        tipe: 'inline',
        targetUrl: '',
        pesanTutup: 'Mohon maaf, layanan ini sedang ditutup sementara.',
        urutan: (bootstrap.moduls?.length || 0) + 1,
      },
    });
  };

  const openEdit = (mod) => {
    setModal({ open: true, isNew: false, form: { ...mod } });
  };

  const saveModule = async (payload) => {
    setSaving(true);
    try {
      const res = await callApi('admin.upsertModulConfig', payload);
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan konfigurasi modul.');
      updateModulsLocal(res.data);
      showToast('success', `Modul "${payload.namaMenu}" diperbarui & tercatat di Log_Update.`);
      setModal({ open: false, isNew: false, form: {} });
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (moduleKey) => {
    try {
      const res = await callApi('admin.deleteModulConfig', { moduleKey });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menghapus modul.');
      updateModulsLocal(res.data);
      showToast('success', 'Menu tambahan berhasil dihapus.');
    } catch (err) {
      showToast('error', err?.message || 'Gagal menghapus.');
    }
  };

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Manajemen Modul &amp; Menu Dinamis</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Aktifkan/nonaktifkan modul, atur visibilitas sidebar, edit redaksi tutup, atau tambah menu baru tanpa deploy ulang.
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={openNew}>
          Tambah Modul / Menu
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(bootstrap.moduls || []).map((mod) => {
          const Icon = resolveIcon(mod.iconName);
          const isOpen = mod.statusLayanan === 'Buka';
          const isCore = CORE_KEYS.includes(mod.moduleKey);
          return (
            <Card key={mod.moduleKey} bodyClassName="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-slate-900 truncate">{mod.namaMenu}</h3>
                    <p className="text-xs text-slate-500 truncate">
                      Key: <code>{mod.moduleKey}</code> • Tipe: <strong>{mod.tipe}</strong> • Urutan: {mod.urutan}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <Badge tone={isOpen ? 'success' : 'danger'}>{mod.statusLayanan}</Badge>
                  <Badge tone="neutral">{mod.visibilitas}</Badge>
                </div>
              </div>

              <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-1">
                <span className="block"><strong>Pesan jika tutup:</strong> {mod.pesanTutup || '-'}</span>
                {mod.countdownTarget && (
                  <span className="block text-amber-700 font-semibold">
                    Countdown buka: {mod.countdownTarget.replace('T', ' ')}
                  </span>
                )}
              </p>

              <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                <Button
                  variant={isOpen ? 'danger' : 'emerald'}
                  size="sm"
                  icon={Power}
                  onClick={() =>
                    saveModule({
                      ...mod,
                      statusLayanan: isOpen ? 'Tutup' : 'Buka',
                    })
                  }
                >
                  {isOpen ? 'Non-Aktifkan (Tutup)' : 'Aktifkan (Buka)'}
                </Button>
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" icon={Edit2} onClick={() => openEdit(mod)}>
                    Edit
                  </Button>
                  {!isCore && (
                    <Button variant="outline" size="sm" icon={Trash2} onClick={() => handleDelete(mod.moduleKey)}>
                      Hapus
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, isNew: false, form: {} })}
        title={modal.isNew ? 'Tambah Modul / Menu Baru' : `Edit Modul: ${modal.form.namaMenu}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setModal({ open: false, isNew: false, form: {} })}>
              Batal
            </Button>
            <Button variant="primary" loading={saving} onClick={() => saveModule(modal.form)}>
              Simpan Modul
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Module Key (unik, tanpa spasi)" required>
            <Input
              disabled={!modal.isNew}
              value={modal.form.moduleKey || ''}
              placeholder="contoh: hasil-verifikasi"
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, moduleKey: e.target.value } }))}
            />
          </FormField>
          <FormField label="Nama Menu di Sidebar" required>
            <Input
              value={modal.form.namaMenu || ''}
              placeholder="Contoh: Hasil Verifikasi"
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, namaMenu: e.target.value } }))}
            />
          </FormField>
          <FormField label="Ikon (Lucide)">
            <Select
              value={modal.form.iconName || 'Link2'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, iconName: e.target.value } }))}
            >
              {AVAILABLE_ICON_NAMES.map((ic) => (
                <option key={ic} value={ic}>{ic}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Tipe Buka">
            <Select
              disabled={!modal.isNew && CORE_KEYS.includes(modal.form.moduleKey)}
              value={modal.form.tipe || 'inline'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, tipe: e.target.value } }))}
            >
              <option value="internal">Internal React Module</option>
              <option value="inline">Inline Frame (di Dashboard)</option>
              <option value="tab">Tab Baru Browser</option>
            </Select>
          </FormField>
          <FormField label="Status Layanan">
            <Select
              value={modal.form.statusLayanan || 'Buka'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, statusLayanan: e.target.value } }))}
            >
              <option value="Buka">Buka (Aktif)</option>
              <option value="Tutup">Tutup (Non-Aktif)</option>
            </Select>
          </FormField>
          <FormField label="Visibilitas Sidebar">
            <Select
              value={modal.form.visibilitas || 'Muncul'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, visibilitas: e.target.value } }))}
            >
              <option value="Muncul">Muncul</option>
              <option value="Sembunyikan">Sembunyikan</option>
            </Select>
          </FormField>
          <FormField label="URL Tujuan (untuk inline/tab)" className="sm:col-span-2">
            <Input
              value={modal.form.targetUrl || ''}
              placeholder="https://..."
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, targetUrl: e.target.value } }))}
            />
          </FormField>
          <FormField label="Urutan Tampil">
            <Input
              type="number"
              value={modal.form.urutan ?? 1}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, urutan: Number(e.target.value) } }))}
            />
          </FormField>
          <FormField label="Target Countdown Pembukaan (opsional)">
            <Input
              type="datetime-local"
              value={modal.form.countdownTarget || ''}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, countdownTarget: e.target.value } }))}
            />
          </FormField>
          <FormField label="Pesan Redaksi Jika Ditutup" className="sm:col-span-2">
            <Textarea
              value={modal.form.pesanTutup || ''}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, pesanTutup: e.target.value } }))}
            />
          </FormField>
        </div>
      </Modal>
    </PageTransition>
  );
}
