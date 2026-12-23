import React, { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Edit2, Eye, EyeOff, KeyRound, Plus, ShieldCheck } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import StatusBanner from '../../components/ui/StatusBanner';
import { FormField, Input, Select } from '../../components/ui/Input';

const PERMISSION_OPTIONS = [
  { key: 'penilaian_rpl', label: 'Penilaian RPL (Laman Penilai RPL)' },
  { key: 'verifikasi_lapor_diri', label: 'Verifikasi Linieritas Ijazah S1' },
  { key: 'verifikasi_pra_ukin', label: 'Verifikasi Pra UKIN' },
  { key: 'isi_distribusi_serdik', label: 'Isi & Monitoring Distribusi Serdik' },
  { key: 'lihat_monitoring', label: 'Lihat Monitoring Peserta' },
  { key: 'kelola_grup_walas', label: 'Kelola Grup WA & Perwalian' },
];

const DEFAULT_PERMS_BY_ROLE = {
  admin: ['ALL'],
  wali_kelas: ['lihat_monitoring', 'verifikasi_pra_ukin', 'kelola_grup_walas'],
  verifikator: ['verifikasi_lapor_diri'],
  petugas: ['isi_distribusi_serdik'],
};

export default function StaffManagementPage() {
  const { user, refreshSession } = useAuth();
  const { showToast } = useToast();
  const { staff, forceRefresh: loadStaff } = useMonitoringData();
  const [modal, setModal] = useState({ open: false, isEdit: false, form: {} });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleRoleChange = (nextRole) => {
    setModal((p) => {
      const defaults = DEFAULT_PERMS_BY_ROLE[nextRole] || [];
      return {
        ...p,
        form: {
          ...p.form,
          role: nextRole,
          kelasBinaan: nextRole === 'wali_kelas' ? (p.form.kelasBinaan && p.form.kelasBinaan !== 'ALL' ? p.form.kelasBinaan : 'PAI-A') : 'ALL',
          scopeBidang: nextRole === 'verifikator' ? (p.form.scopeBidang || 'ALL') : (nextRole === 'admin' ? 'ALL' : ''),
          permissions: defaults,
        },
      };
    });
  };

  const togglePermission = (permKey) => {
    setModal((p) => {
      const cur = Array.isArray(p.form.permissions) ? p.form.permissions : [];
      const next = cur.includes(permKey) ? cur.filter((x) => x !== permKey) : [...cur, permKey];
      return { ...p, form: { ...p.form, permissions: next } };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const cleanForm = { ...modal.form };
      const res = await callApi('admin.upsertStaff', cleanForm);
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan staf.');
      showToast('success', 'Akun staf / admin disimpan & tercatat di Log_Update.');
      const isSelfEdit = modal.form.staffId && modal.form.staffId === user?.staffId;
      setModal({ open: false, isEdit: false, form: {} });
      setShowPassword(false);
      await loadStaff();
      if (isSelfEdit) await refreshSession?.();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'staffId', label: 'ID' },
    { key: 'username', label: 'Username' },
    { key: 'nama', label: 'Nama Staf' },
    {
      key: 'role',
      label: 'Peran',
      render: (r) => {
        if (r.role === 'admin') return <Badge tone="purple" icon={ShieldCheck}>Admin</Badge>;
        if (r.role === 'verifikator') return <Badge tone="success" icon={BadgeCheck}>Verifikator</Badge>;
        if (r.role === 'petugas') return <Badge tone="warning" icon={BadgeCheck}>Petugas Serdik</Badge>;
        return <Badge tone="info" icon={ShieldCheck}>Wali Kelas</Badge>;
      },
    },
    {
      key: 'lingkup',
      label: 'Kelas / Lingkup Dinamis',
      render: (r) => (
        <div className="text-xs">
          {r.role === 'verifikator' ? (
            <span className="font-semibold text-emerald-700">Bidang: {r.scopeBidang || 'ALL'}</span>
          ) : (
            <span className="font-semibold text-slate-700">Kelas: {r.kelasBinaan || '-'}</span>
          )}
          {Array.isArray(r.permissions) && r.permissions.length > 0 && r.role !== 'admin' && (
            <p className="text-[11px] text-slate-500 mt-0.5">
              Izin: {r.permissions.join(', ')}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'statusAkun',
      label: 'Status',
      render: (r) =>
        r.statusAkun === 'Aktif' ? (
          <Badge tone="success">Aktif</Badge>
        ) : r.statusAkun === 'Belum Aktivasi' ? (
          <Badge tone="warning">Belum Aktivasi</Badge>
        ) : (
          <Badge tone="danger">{r.statusAkun || 'Non-Aktif'}</Badge>
        ),
    },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (r) => {
        const isPendingAccount = r.statusAkun === 'Belum Aktivasi';
        return (
          <Button
            variant={isPendingAccount ? 'primary' : 'outline'}
            size="sm"
            icon={Edit2}
            onClick={() => {
              setShowPassword(false);
              const isDraftUsername = String(r.username || '').startsWith('draft_');
              setModal({
                open: true,
                isEdit: true,
                form: {
                  ...r,
                  username: isDraftUsername ? '' : r.username,
                  password: '',
                  statusAkun: isPendingAccount ? 'Aktif' : r.statusAkun,
                  scopeBidang: r.scopeBidang || 'ALL',
                  permissions: Array.isArray(r.permissions) && r.permissions.length
                    ? r.permissions
                    : (DEFAULT_PERMS_BY_ROLE[r.role] || []),
                },
              });
            }}
          >
            {isPendingAccount ? 'Buat Akun' : 'Edit'}
          </Button>
        );
      },
    },
  ];

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Manajemen Admin, Wali Kelas &amp; Verifikator Dinamis</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Kelola akun Admin, Wali Kelas, dan Verifikator secara dinamis beserta plot kelas/bidang studi &amp; hak aksesnya.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="emerald"
            icon={BadgeCheck}
            onClick={() => {
              setShowPassword(false);
              setModal({
                open: true,
                isEdit: false,
                form: {
                  username: '',
                  password: '',
                  nama: '',
                  role: 'verifikator',
                  kelasBinaan: 'ALL',
                  scopeBidang: 'ALL',
                  permissions: ['verifikasi_lapor_diri'],
                  statusAkun: 'Aktif',
                },
              });
            }}
          >
            Tambah Verifikator
          </Button>
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => {
              setShowPassword(false);
              setModal({
                open: true,
                isEdit: false,
                form: {
                  username: '',
                  password: '',
                  nama: '',
                  role: 'wali_kelas',
                  kelasBinaan: 'PAI-A',
                  scopeBidang: '',
                  permissions: DEFAULT_PERMS_BY_ROLE.wali_kelas,
                  statusAkun: 'Aktif',
                },
              });
            }}
          >
            Tambah Wali / Admin
          </Button>
        </div>
      </div>

      {staff.some((s) => s.statusAkun === 'Belum Aktivasi') && (
        <StatusBanner tone="warning" title="Penilai RPL dari Plotting Menunggu Pembuatan Akun">
          Terdapat{' '}
          <strong>{staff.filter((s) => s.statusAkun === 'Belum Aktivasi').length}</strong>{' '}
          nama penilai hasil impor plotting RPL yang sudah terdaftar di sistem namun belum memiliki Username/Password aktif. Klik tombol{' '}
          <strong>Buat Akun</strong> pada baris berstatus <em>Belum Aktivasi</em> di bawah ini.
        </StatusBanner>
      )}

      {(() => {
        const myAdmin = staff.find((s) => s.staffId === user?.staffId) || staff.find((s) => s.role === 'admin');
        if (!myAdmin) return null;
        return (
          <Card bodyClassName="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl ppg-header-grad text-white flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-slate-900">
                  Akun Admin Utama ({myAdmin.staffId}) — Username: <code className="text-blue-700">{myAdmin.username}</code>
                </p>
                <p className="text-xs text-slate-500">
                  Ubah username atau password Admin sebelum digunakan peserta secara live.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={Edit2}
              onClick={() => {
                setShowPassword(false);
                setModal({
                  open: true,
                  isEdit: true,
                  form: {
                    ...myAdmin,
                    password: '',
                    scopeBidang: myAdmin.scopeBidang || 'ALL',
                    permissions: Array.isArray(myAdmin.permissions) && myAdmin.permissions.length ? myAdmin.permissions : ['ALL'],
                  },
                });
              }}
            >
              Ubah Username &amp; Password Admin
            </Button>
          </Card>
        );
      })()}

      <DataTable columns={columns} data={staff} searchKeys={['username', 'nama', 'kelasBinaan', 'scopeBidang', 'role']} />

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, isEdit: false, form: {} })}
        title={modal.isEdit ? 'Edit Akun Staf / Verifikator' : 'Tambah Akun Staf / Verifikator'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModal({ open: false, isEdit: false, form: {} })}>
              Batal
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSave}>
              Simpan Akun
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Username" required>
            <Input
              value={modal.form.username || ''}
              placeholder="Contoh: admin_ppg"
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, username: e.target.value } }))}
            />
          </FormField>
          <FormField label={modal.isEdit ? 'Password Baru (opsional)' : 'Password'} required={!modal.isEdit}>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                value={modal.form.password || ''}
                placeholder={modal.isEdit ? 'Kosongkan jika tidak ubah' : 'Masukkan password'}
                className="pr-10"
                onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, password: e.target.value } }))}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Lihat atau sembunyikan password"
                title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </FormField>
          <FormField label="Nama Lengkap" required className="sm:col-span-2">
            <Input
              value={modal.form.nama || ''}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, nama: e.target.value } }))}
            />
          </FormField>
          <FormField label="Peran Akun">
            <Select
              value={modal.form.role || 'wali_kelas'}
              onChange={(e) => handleRoleChange(e.target.value)}
            >
              <option value="verifikator">Verifikator (Linieritas / Pra UKIN)</option>
              <option value="wali_kelas">Wali Kelas (Perwalian &amp; Pra UKIN)</option>
              <option value="petugas">Petugas (Isi Distribusi Serdik)</option>
              <option value="admin">Admin Sistem</option>
            </Select>
          </FormField>
          <FormField label="Status Akun">
            <Select
              value={modal.form.statusAkun || 'Aktif'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, statusAkun: e.target.value } }))}
            >
              <option value="Aktif">Aktif</option>
              <option value="Belum Aktivasi">Belum Aktivasi (Draft)</option>
              <option value="Non-Aktif">Non-Aktif</option>
            </Select>
          </FormField>

          {(modal.form.role === 'wali_kelas' || modal.form.role === 'verifikator') && (
            <FormField label="Plot Kelas (untuk Wali Kelas / Penilai Pra UKIN, isi PAI-A atau ALL)" className="sm:col-span-2">
              <Input
                value={modal.form.kelasBinaan || ''}
                placeholder="PAI-A atau ALL"
                onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, kelasBinaan: e.target.value } }))}
              />
            </FormField>
          )}

          {(modal.form.role === 'verifikator' || (modal.form.permissions || []).includes('verifikasi_lapor_diri')) && (
            <FormField
              label="Plot Bidang Studi (untuk Verifikasi Linieritas: ALL atau Pendidikan Agama Islam)"
              className="sm:col-span-2"
            >
              <Input
                value={modal.form.scopeBidang || ''}
                placeholder="ALL atau Pendidikan Agama Islam"
                onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, scopeBidang: e.target.value } }))}
              />
            </FormField>
          )}

          {modal.form.role !== 'admin' && (
            <div className="sm:col-span-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <p className="text-xs font-bold text-slate-800">Hak Akses Fitur Dinamis:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PERMISSION_OPTIONS.map((perm) => {
                  const checked = Array.isArray(modal.form.permissions) && modal.form.permissions.includes(perm.key);
                  return (
                    <label
                      key={perm.key}
                      className="flex items-start gap-2 text-xs p-2 rounded-lg border bg-white border-slate-200 cursor-pointer hover:border-blue-300"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePermission(perm.key)}
                        className="mt-0.5 rounded border-slate-300 text-blue-600"
                      />
                      <span>
                        <strong className="block text-slate-800">{perm.label}</strong>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </PageTransition>
  );
}
