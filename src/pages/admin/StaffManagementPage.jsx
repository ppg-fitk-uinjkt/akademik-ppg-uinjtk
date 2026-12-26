import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Download,
  Edit2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Plus,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { parseDelimitedText, parseExcelFile } from '../../utils/excelTemplateUtils';
import {
  DEFAULT_PERMS_BY_ROLE,
  collectStaffSystemOptions,
  downloadStaffExportXlsx,
  downloadStaffTemplateXlsx,
  mapRowsToStaffImport,
} from '../../utils/staffExcelUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import StatusBanner from '../../components/ui/StatusBanner';
import SearchableSelect from '../../components/ui/SearchableSelect';
import { FormField, Input, Select, Textarea } from '../../components/ui/Input';

const PERMISSION_OPTIONS = [
  { key: 'lihat_data_umum', label: 'Data Peserta Umum (Lapor Diri, RPL, Pra UKIN, Distribusi)' },
  { key: 'lihat_data_kelas', label: 'Data Per Kelas (Lapor Diri, RPL, Pra UKIN, Distribusi)' },
  { key: 'lihat_kelas_induksi', label: 'Data Kelas Induksi (Umum / Per Kelas)' },
  { key: 'penilaian_rpl', label: 'RPL (Live Penilaian RPL)' },
  { key: 'verifikasi_pra_ukin', label: 'Pra UKIN (Live Verifikasi Pra UKIN)' },
  { key: 'kelola_grup_walas', label: 'Pembagian Kelas (Live Konfirmasi Walas)' },
  { key: 'verifikasi_lapor_diri', label: 'Verifikasi Linieritas Ijazah S1 (Tambahan)' },
  { key: 'isi_distribusi_serdik', label: 'Isi & Monitoring Distribusi Serdik (Tambahan)' },
  { key: 'lihat_monitoring', label: 'Akses Monitoring Lama (Kompatibilitas)' },
];

const MULTI_ROLE_OPTIONS = [
  { key: 'wali_kelas', label: 'Wali Kelas', tone: 'info', permKeys: ['kelola_grup_walas', 'lihat_data_kelas'] },
  { key: 'penilai_rpl', label: 'Penilai RPL', tone: 'purple', permKeys: ['penilaian_rpl'] },
  { key: 'verifikator_ukin', label: 'Verifikator Pra UKIN', tone: 'warning', permKeys: ['verifikasi_pra_ukin'] },
  { key: 'verifikator_linieritas', label: 'Verifikator Linieritas', tone: 'success', permKeys: ['verifikasi_lapor_diri'] },
  { key: 'petugas_serdik', label: 'Petugas Distribusi Serdik', tone: 'emerald', permKeys: ['isi_distribusi_serdik'] },
  { key: 'admin', label: 'Admin Sistem (Akses Penuh)', tone: 'purple', permKeys: ['ALL'] },
];

function deriveActiveRoles(record) {
  if (!record) return ['wali_kelas'];
  if (record.role === 'admin') return ['admin'];
  const perms = Array.isArray(record.permissions) ? record.permissions : [];
  const roles = [];
  if (record.role === 'wali_kelas' || perms.includes('kelola_grup_walas')) roles.push('wali_kelas');
  if (perms.includes('penilaian_rpl')) roles.push('penilai_rpl');
  if (perms.includes('verifikasi_pra_ukin')) roles.push('verifikator_ukin');
  if (perms.includes('verifikasi_lapor_diri')) roles.push('verifikator_linieritas');
  if (record.role === 'petugas' || perms.includes('isi_distribusi_serdik')) roles.push('petugas_serdik');
  if (!roles.length) {
    if (record.role === 'verifikator') return ['verifikator_linieritas'];
    return ['wali_kelas'];
  }
  return Array.from(new Set(roles));
}

function computePrimaryRole(activeRoles = []) {
  if (activeRoles.includes('admin')) return 'admin';
  if (activeRoles.includes('wali_kelas')) return 'wali_kelas';
  if (
    activeRoles.includes('penilai_rpl') ||
    activeRoles.includes('verifikator_ukin') ||
    activeRoles.includes('verifikator_linieritas')
  ) {
    return 'verifikator';
  }
  if (activeRoles.includes('petugas_serdik')) return 'petugas';
  return 'wali_kelas';
}

const DATA_VISIBILITY_PERMISSIONS = [
  { key: 'lihat_rangkuman_lapor_diri', label: 'Bisa Lihat Data Lapor Diri' },
  { key: 'lihat_link_rpl', label: 'Bisa Lihat Data & Link RPL' },
  { key: 'lihat_link_pra_ukin', label: 'Bisa Lihat Data & Link Pra UKIN' },
  { key: 'lihat_distribusi_serdik', label: 'Bisa Lihat Data Konfirmasi Distribusi Serdik' },
];

export default function StaffManagementPage() {
  const { user, refreshSession } = useAuth();
  const { showToast } = useToast();
  const { peserta, staff, forceRefresh: loadStaff } = useMonitoringData();
  const [modal, setModal] = useState({ open: false, isEdit: false, form: {} });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [batchTarget, setBatchTarget] = useState('ROLE:wali_kelas');
  const [batchMenuPerms, setBatchMenuPerms] = useState({});
  const [batchDataPerms, setBatchDataPerms] = useState({
    lihat_rangkuman_lapor_diri: false,
    lihat_link_rpl: false,
    lihat_link_pra_ukin: false,
    lihat_distribusi_serdik: false,
  });
  const [applyingBatchPerms, setApplyingBatchPerms] = useState(false);

  // Import/Export Excel state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [parsedRows, setParsedRows] = useState([]);
  const [rawText, setRawText] = useState('');
  const [importing, setImporting] = useState(false);

  const sysOptions = useMemo(
    () => collectStaffSystemOptions(peserta, staff),
    [peserta, staff]
  );

  const kelasSelectOptions = useMemo(
    () =>
      sysOptions.kelas.map((k) => ({
        value: k,
        label: k === 'ALL' ? 'ALL (Semua Kelas)' : k,
      })),
    [sysOptions.kelas]
  );

  const bidangSelectOptions = useMemo(
    () =>
      sysOptions.bidang.map((b) => ({
        value: b,
        label: b === 'ALL' ? 'ALL (Semua Bidang Studi)' : b,
      })),
    [sysOptions.bidang]
  );

  const importSourceRows = useMemo(() => {
    if (parsedRows.length > 0) return parsedRows;
    if (!rawText.trim()) return [];
    return parseDelimitedText(rawText).rows;
  }, [parsedRows, rawText]);

  const importPreview = useMemo(
    () => (importSourceRows.length ? mapRowsToStaffImport(importSourceRows, staff) : []),
    [importSourceRows, staff]
  );

  const validImportRows = useMemo(
    () => importPreview.filter((r) => r.__statusTag !== 'GANDA_FILE'),
    [importPreview]
  );

  const toggleMultiRole = (roleKey) => {
    setModal((p) => {
      const curPerms = Array.isArray(p.form.permissions) ? p.form.permissions.filter((x) => x !== 'ALL') : [];
      const curRoles = Array.isArray(p.form.activeRoles) && p.form.activeRoles.length
        ? p.form.activeRoles
        : deriveActiveRoles(p.form);

      if (roleKey === 'admin') {
        const nextIsAdmin = !curRoles.includes('admin');
        if (nextIsAdmin) {
          return {
            ...p,
            form: {
              ...p.form,
              role: 'admin',
              activeRoles: ['admin'],
              kelasBinaan: 'ALL',
              scopeBidang: 'ALL',
              permissions: ['ALL'],
            },
          };
        }
        return {
          ...p,
          form: {
            ...p.form,
            role: 'wali_kelas',
            activeRoles: ['wali_kelas'],
            permissions: DEFAULT_PERMS_BY_ROLE.wali_kelas,
          },
        };
      }

      const baseRoles = curRoles.filter((r) => r !== 'admin');
      const exists = baseRoles.includes(roleKey);
      const nextRoles = exists ? baseRoles.filter((r) => r !== roleKey) : [...baseRoles, roleKey];
      const safeNextRoles = nextRoles.length ? nextRoles : [roleKey];
      const meta = MULTI_ROLE_OPTIONS.find((o) => o.key === roleKey);
      let nextPerms = [...curPerms];
      if (meta) {
        if (exists && nextRoles.length > 0) {
          nextPerms = nextPerms.filter((k) => !meta.permKeys.includes(k));
        } else if (!exists) {
          nextPerms = Array.from(new Set([...nextPerms, ...meta.permKeys]));
        }
      }
      const nextPrimaryRole = computePrimaryRole(safeNextRoles);
      const defaultKelas = sysOptions.kelas.find((k) => k !== 'ALL') || 'PAI-A';
      return {
        ...p,
        form: {
          ...p.form,
          role: nextPrimaryRole,
          activeRoles: safeNextRoles,
          kelasBinaan:
            safeNextRoles.includes('wali_kelas') || safeNextRoles.includes('verifikator_ukin')
              ? p.form.kelasBinaan && p.form.kelasBinaan !== ''
                ? p.form.kelasBinaan
                : (safeNextRoles.includes('wali_kelas') ? defaultKelas : 'ALL')
              : 'ALL',
          scopeBidang:
            safeNextRoles.includes('verifikator_linieritas')
              ? p.form.scopeBidang || 'ALL'
              : (p.form.scopeBidang || 'ALL'),
          permissions: nextPerms,
        },
      };
    });
  };

  const togglePermission = (permKey) => {
    setModal((p) => {
      const cur = Array.isArray(p.form.permissions) ? p.form.permissions : [];
      const next = cur.includes(permKey) ? cur.filter((x) => x !== permKey) : [...cur, permKey];
      const nextActiveRoles = deriveActiveRoles({ role: p.form.role, permissions: next });
      return {
        ...p,
        form: {
          ...p.form,
          permissions: next,
          activeRoles: p.form.role === 'admin' ? ['admin'] : nextActiveRoles,
          role: p.form.role === 'admin' ? 'admin' : computePrimaryRole(nextActiveRoles),
        },
      };
    });
  };

  const walasKelasTargets = useMemo(() => {
    const set = new Set();
    staff
      .filter((s) => s.role !== 'admin' && s.kelasBinaan && String(s.kelasBinaan).toUpperCase() !== 'ALL')
      .forEach((s) => set.add(String(s.kelasBinaan).trim()));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  }, [staff]);

  const getBatchTargets = React.useCallback(
    (targetKey) => {
      const nonAdmin = staff.filter((s) => s.role !== 'admin');
      if (targetKey === 'ALL_NON_ADMIN') return nonAdmin;
      if (targetKey.startsWith('ROLE:')) {
        const targetRole = targetKey.replace('ROLE:', '');
        return nonAdmin.filter((s) => s.role === targetRole);
      }
      if (targetKey.startsWith('KELAS:')) {
        const k = targetKey.replace('KELAS:', '');
        return nonAdmin.filter((s) => String(s.kelasBinaan || '').trim() === k);
      }
      return [];
    },
    [staff]
  );

  const currentBatchTargets = useMemo(
    () => getBatchTargets(batchTarget),
    [getBatchTargets, batchTarget]
  );

  React.useEffect(() => {
    const targets = getBatchTargets(batchTarget);
    if (!targets.length) {
      setBatchMenuPerms({});
      setBatchDataPerms({
        lihat_rangkuman_lapor_diri: false,
        lihat_link_rpl: false,
        lihat_link_pra_ukin: false,
        lihat_distribusi_serdik: false,
      });
      return;
    }
    const nextMenu = {};
    PERMISSION_OPTIONS.forEach((opt) => {
      nextMenu[opt.key] = targets.every(
        (s) => Array.isArray(s.permissions) && s.permissions.includes(opt.key)
      );
    });
    setBatchMenuPerms(nextMenu);

    const nextData = {};
    DATA_VISIBILITY_PERMISSIONS.forEach((opt) => {
      nextData[opt.key] = targets.every(
        (s) => Array.isArray(s.permissions) && s.permissions.includes(opt.key)
      );
    });
    setBatchDataPerms(nextData);
  }, [batchTarget, getBatchTargets]);

  const roleFilterCounts = useMemo(() => {
    const c = {
      ALL: staff.length,
      admin: 0,
      wali_kelas: 0,
      verifikator: 0,
      petugas: 0,
      multi: 0,
      pending: 0,
    };
    staff.forEach((s) => {
      const roles = deriveActiveRoles(s);
      if (s.role === 'admin') c.admin++;
      if (roles.includes('wali_kelas')) c.wali_kelas++;
      if (
        roles.includes('penilai_rpl') ||
        roles.includes('verifikator_ukin') ||
        roles.includes('verifikator_linieritas')
      ) {
        c.verifikator++;
      }
      if (roles.includes('petugas_serdik')) c.petugas++;
      if (s.role !== 'admin' && roles.length > 1) c.multi++;
      if (s.statusAkun === 'Belum Aktivasi') c.pending++;
    });
    return c;
  }, [staff]);

  const filteredStaff = useMemo(() => {
    if (roleFilter === 'ALL') return staff;
    if (roleFilter === 'pending') return staff.filter((s) => s.statusAkun === 'Belum Aktivasi');
    if (roleFilter === 'multi') return staff.filter((s) => s.role !== 'admin' && deriveActiveRoles(s).length > 1);
    if (roleFilter === 'admin') return staff.filter((s) => s.role === 'admin');
    if (roleFilter === 'wali_kelas') return staff.filter((s) => s.role !== 'admin' && deriveActiveRoles(s).includes('wali_kelas'));
    if (roleFilter === 'petugas') return staff.filter((s) => s.role !== 'admin' && deriveActiveRoles(s).includes('petugas_serdik'));
    if (roleFilter === 'verifikator') {
      return staff.filter((s) => {
        const rs = deriveActiveRoles(s);
        return s.role !== 'admin' && (rs.includes('penilai_rpl') || rs.includes('verifikator_ukin') || rs.includes('verifikator_linieritas'));
      });
    }
    return staff.filter((s) => s.role === roleFilter);
  }, [staff, roleFilter]);

  const handleApplyBatchPerms = async () => {
    const targets = getBatchTargets(batchTarget);
    if (!targets.length) {
      showToast('error', 'Tidak ditemukan akun staf pada kelompok target yang dipilih.');
      return;
    }
    setApplyingBatchPerms(true);
    try {
      const enabledPerms = [
        ...PERMISSION_OPTIONS.filter((o) => Boolean(batchMenuPerms[o.key])).map((o) => o.key),
        ...DATA_VISIBILITY_PERMISSIONS.filter((o) => Boolean(batchDataPerms[o.key])).map((o) => o.key),
      ];
      const rowsPayload = targets.map((s) => ({
        staffId: s.staffId,
        username: s.username,
        password: '',
        nama: s.nama,
        role: s.role,
        statusAkun: s.statusAkun || 'Aktif',
        kelasBinaan: s.kelasBinaan || 'ALL',
        scopeBidang: s.scopeBidang || 'ALL',
        permissions: Array.from(new Set(enabledPerms)),
      }));
      const res = await callApi('admin.importStaffBatch', { rows: rowsPayload });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menerapkan hak akses massal.');
      showToast(
        'success',
        `Hak akses menu & izin lihat data diterapkan ke ${targets.length} akun terpilih.`
      );
      await loadStaff();
    } catch (err) {
      showToast('error', err?.message || 'Gagal memperbarui hak akses massal.');
    } finally {
      setApplyingBatchPerms(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { activeRoles, ...cleanForm } = modal.form;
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

  const handleImportFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        const { rows } = await parseExcelFile(file);
        setParsedRows(rows);
        setRawText('');
        showToast('info', `File Excel "${file.name}" terbaca (${rows.length} baris).`);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          setParsedRows([]);
          setRawText(String(reader.result || ''));
          showToast('info', `File "${file.name}" terbaca.`);
        };
        reader.readAsText(file);
      }
    } catch (err) {
      showToast('error', err?.message || 'Gagal membaca file Excel.');
    }
  };

  const handleExecuteImport = async () => {
    if (!validImportRows.length) {
      showToast('error', 'Belum ada baris akun valid untuk diimpor.');
      return;
    }
    setImporting(true);
    try {
      const cleanPayloadRows = validImportRows.map(({ __statusTag, ...rest }) => rest);
      const res = await callApi('admin.importStaffBatch', { rows: cleanPayloadRows });
      if (!res?.ok) throw new Error(res?.message || 'Gagal mengimpor akun & petugas.');
      const d = res.data || {};
      showToast(
        'success',
        `Import Akun & Petugas selesai: ${d.inserted || 0} baru, ${d.updated || 0} diperbarui${
          d.skipped ? `, ${d.skipped} dilewati` : ''
        }.`
      );
      setImportModalOpen(false);
      setParsedRows([]);
      setRawText('');
      await loadStaff();
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengimpor akun & petugas.');
    } finally {
      setImporting(false);
    }
  };

  const columns = [
    { key: 'staffId', label: 'ID' },
    { key: 'username', label: 'Username' },
    { key: 'nama', label: 'Nama Staf' },
    {
      key: 'role',
      label: 'Peran (Bisa Ganda)',
      render: (r) => {
        if (r.role === 'admin') return <Badge tone="purple" icon={ShieldCheck}>Admin</Badge>;
        const activeRoles = deriveActiveRoles(r);
        return (
          <div className="flex flex-wrap gap-1">
            {activeRoles.map((rk) => {
              const meta = MULTI_ROLE_OPTIONS.find((o) => o.key === rk);
              if (!meta) return null;
              return (
                <Badge key={rk} tone={meta.tone} icon={rk === 'wali_kelas' ? ShieldCheck : BadgeCheck}>
                  {meta.label}
                </Badge>
              );
            })}
          </div>
        );
      },
    },
    {
      key: 'lingkup',
      label: 'Kelas / Lingkup Dinamis',
      render: (r) => {
        const rs = deriveActiveRoles(r);
        const showKelas = rs.includes('wali_kelas') || rs.includes('verifikator_ukin') || (r.kelasBinaan && r.kelasBinaan !== 'ALL');
        const showBidang = rs.includes('verifikator_linieritas');
        return (
          <div className="text-xs space-y-0.5">
            {showKelas && (
              <span className="font-semibold text-slate-700 block">Kelas: {r.kelasBinaan || '-'}</span>
            )}
            {showBidang && (
              <span className="font-semibold text-emerald-700 block">Bidang: {r.scopeBidang || 'ALL'}</span>
            )}
            {!showKelas && !showBidang && r.role !== 'admin' && (
              <span className="font-semibold text-slate-500 block">Lintas Kelas / ALL</span>
            )}
            {Array.isArray(r.permissions) && r.permissions.length > 0 && r.role !== 'admin' && (
              <p className="text-[11px] text-slate-500">
                Izin: {r.permissions.join(', ')}
              </p>
            )}
          </div>
        );
      },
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
                  activeRoles: deriveActiveRoles({
                    ...r,
                    permissions: Array.isArray(r.permissions) && r.permissions.length
                      ? r.permissions
                      : (DEFAULT_PERMS_BY_ROLE[r.role] || []),
                  }),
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
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={async () => {
              await downloadStaffTemplateXlsx(peserta, staff);
              showToast('success', 'Template Import Akun & Petugas (.xlsx) beserta dropdown Referensi Sistem diunduh.');
            }}
          >
            Template Import (.xlsx)
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={async () => {
              const total = await downloadStaffExportXlsx(staff, peserta);
              showToast('success', `Export Akun & Petugas (.xlsx) diunduh (${total} akun).`);
            }}
          >
            Export Akun (.xlsx)
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={FileSpreadsheet}
            onClick={() => {
              setParsedRows([]);
              setRawText('');
              setImportModalOpen(true);
            }}
          >
            Import Excel
          </Button>
          <Button
            variant="emerald"
            size="sm"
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
                  activeRoles: ['verifikator_linieritas'],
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
            size="sm"
            icon={Plus}
            onClick={() => {
              setShowPassword(false);
              const defaultKelas = sysOptions.kelas.find((k) => k !== 'ALL') || 'PAI-A';
              setModal({
                open: true,
                isEdit: false,
                form: {
                  username: '',
                  password: '',
                  nama: '',
                  role: 'wali_kelas',
                  activeRoles: ['wali_kelas'],
                  kelasBinaan: defaultKelas,
                  scopeBidang: 'ALL',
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
          <strong>Buat Akun</strong> pada baris berstatus <em>Belum Aktivasi</em> atau gunakan <strong>Import Excel</strong>.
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

      <Card bodyClassName="p-4 sm:p-5 bg-white border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Pengaturan Massal Hak Akses Menu &amp; Izin Lihat Data Peserta
            </h3>
            <p className="text-xs text-slate-500">
              Pilih kelompok target di bawah, centang menu &amp; izin data yang diinginkan, lalu terapkan sekaligus ke {currentBatchTargets.length} akun.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            icon={CheckCircle2}
            loading={applyingBatchPerms}
            disabled={!currentBatchTargets.length}
            onClick={handleApplyBatchPerms}
          >
            Terapkan ke {currentBatchTargets.length} Akun Terpilih
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <FormField label="Target Kelompok Akun">
            <Select
              value={batchTarget}
              onChange={(e) => setBatchTarget(e.target.value)}
            >
              <optgroup label="Berdasarkan Peran">
                <option value="ROLE:wali_kelas">Semua Wali Kelas ({roleFilterCounts.wali_kelas})</option>
                <option value="ROLE:verifikator">Semua Verifikator / Penilai ({roleFilterCounts.verifikator})</option>
                <option value="ROLE:petugas">Semua Petugas Serdik ({roleFilterCounts.petugas})</option>
                <option value="ALL_NON_ADMIN">Semua Akun Non-Admin ({staff.filter((s) => s.role !== 'admin').length})</option>
              </optgroup>
              {walasKelasTargets.length > 0 && (
                <optgroup label="Berdasarkan Kelas Binaan">
                  {walasKelasTargets.map((k) => (
                    <option key={k} value={`KELAS:${k}`}>
                      Kelas {k}
                    </option>
                  ))}
                </optgroup>
              )}
            </Select>
          </FormField>
          <div className="md:col-span-2 flex flex-wrap gap-2 items-center pb-0.5">
            <Button
              type="button"
              variant="cyan"
              size="sm"
              onClick={() => {
                setBatchMenuPerms({
                  lihat_data_umum: true,
                  lihat_kelas_induksi: true,
                  penilaian_rpl: true,
                });
                setBatchDataPerms({
                  lihat_rangkuman_lapor_diri: false,
                  lihat_link_rpl: true,
                  lihat_link_pra_ukin: false,
                  lihat_distribusi_serdik: false,
                });
              }}
            >
              Preset Penilai RPL
            </Button>
            <Button
              type="button"
              variant="emerald"
              size="sm"
              onClick={() => {
                setBatchMenuPerms({
                  lihat_data_umum: true,
                  lihat_kelas_induksi: true,
                  verifikasi_pra_ukin: true,
                  verifikasi_lapor_diri: true,
                });
                setBatchDataPerms({
                  lihat_rangkuman_lapor_diri: true,
                  lihat_link_rpl: false,
                  lihat_link_pra_ukin: true,
                  lihat_distribusi_serdik: false,
                });
              }}
            >
              Preset Verifikator
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const nextM = {};
                PERMISSION_OPTIONS.forEach((o) => { nextM[o.key] = true; });
                const nextD = {};
                DATA_VISIBILITY_PERMISSIONS.forEach((o) => { nextD[o.key] = true; });
                setBatchMenuPerms(nextM);
                setBatchDataPerms(nextD);
              }}
            >
              Centang Semua
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setBatchMenuPerms({});
                setBatchDataPerms({
                  lihat_rangkuman_lapor_diri: false,
                  lihat_link_rpl: false,
                  lihat_link_pra_ukin: false,
                  lihat_distribusi_serdik: false,
                });
              }}
            >
              Kosongkan Semua
            </Button>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-800">Hak Akses Menu &amp; Tugas Peran:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {PERMISSION_OPTIONS.map((perm) => {
                const checked = Boolean(batchMenuPerms[perm.key]);
                return (
                  <label
                    key={perm.key}
                    className={`flex items-center gap-2.5 text-xs px-3 py-2.5 rounded-lg border cursor-pointer transition ${
                      checked
                        ? 'border-blue-500 bg-blue-50/70 text-blue-900'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-blue-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setBatchMenuPerms((prev) => ({ ...prev, [perm.key]: !prev[perm.key] }))
                      }
                      className="rounded border-slate-300 text-blue-600 shrink-0"
                    />
                    <strong className="leading-snug">{perm.label}</strong>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-2">
            <p className="text-xs font-bold text-slate-800">
              Izin Melihat Data Isian Peserta (Menu Daftar Mahasiswa):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {DATA_VISIBILITY_PERMISSIONS.map((perm) => {
                const checked = Boolean(batchDataPerms[perm.key]);
                return (
                  <label
                    key={perm.key}
                    className={`flex items-center gap-2.5 text-xs px-3 py-2.5 rounded-lg border cursor-pointer transition ${
                      checked
                        ? 'border-blue-500 bg-blue-50/70 text-blue-900'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-blue-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setBatchDataPerms((prev) => ({ ...prev, [perm.key]: !prev[perm.key] }))
                      }
                      className="rounded border-slate-300 text-blue-600 shrink-0"
                    />
                    <strong className="leading-snug">{perm.label}</strong>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Filter Kelompok Akun */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'ALL', label: `Semua (${roleFilterCounts.ALL})` },
          { id: 'admin', label: `Admin (${roleFilterCounts.admin})` },
          { id: 'wali_kelas', label: `Wali Kelas (${roleFilterCounts.wali_kelas})` },
          { id: 'verifikator', label: `Verifikator / Penilai (${roleFilterCounts.verifikator})` },
          { id: 'petugas', label: `Petugas (${roleFilterCounts.petugas})` },
          { id: 'multi', label: `Multi-Peran (${roleFilterCounts.multi})` },
          ...(roleFilterCounts.pending > 0
            ? [{ id: 'pending', label: `Belum Aktivasi (${roleFilterCounts.pending})` }]
            : []),
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setRoleFilter(f.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition ${
              roleFilter === f.id
                ? 'ppg-header-grad text-white border-transparent shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <DataTable columns={columns} data={filteredStaff} searchKeys={['username', 'nama', 'kelasBinaan', 'scopeBidang', 'role']} />

      {/* Modal Tambah / Edit Staf dengan Dropdown Trigger Terdata di Sistem */}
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
          <FormField
            label="Peran Akun (Bisa Pilih Ganda / Lebih dari Satu)"
            className="sm:col-span-2"
            hint="Contoh: centang Wali Kelas sekaligus Penilai RPL agar akun memiliki dua tugas & menu sekaligus."
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-0.5">
              {MULTI_ROLE_OPTIONS.map((opt) => {
                const activeRoles = Array.isArray(modal.form.activeRoles) && modal.form.activeRoles.length
                  ? modal.form.activeRoles
                  : deriveActiveRoles(modal.form);
                const checked = activeRoles.includes(opt.key);
                return (
                  <label
                    key={opt.key}
                    className={`flex items-center gap-2.5 text-xs px-3 py-2.5 rounded-xl border cursor-pointer transition ${
                      checked
                        ? 'border-blue-500 bg-blue-50/80 text-blue-900 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMultiRole(opt.key)}
                      className="rounded border-slate-300 text-blue-600 shrink-0"
                    />
                    <strong className="leading-snug">{opt.label}</strong>
                  </label>
                );
              })}
            </div>
          </FormField>
          <FormField label="Status Akun" className="sm:col-span-2">
            <Select
              value={modal.form.statusAkun || 'Aktif'}
              onChange={(e) => setModal((p) => ({ ...p, form: { ...p.form, statusAkun: e.target.value } }))}
            >
              <option value="Aktif">Aktif</option>
              <option value="Belum Aktivasi">Belum Aktivasi (Draft)</option>
              <option value="Non-Aktif">Non-Aktif</option>
            </Select>
          </FormField>

          {(() => {
            const rs = Array.isArray(modal.form.activeRoles) && modal.form.activeRoles.length
              ? modal.form.activeRoles
              : deriveActiveRoles(modal.form);
            const needKelas = rs.includes('wali_kelas') || rs.includes('verifikator_ukin') || rs.includes('penilai_rpl');
            return needKelas && modal.form.role !== 'admin';
          })() && (
            <FormField
              label="Plot Kelas (Pilih kelas yang terdata di sistem, ALL, atau ketik manual)"
              className="sm:col-span-2"
            >
              <SearchableSelect
                options={kelasSelectOptions}
                value={modal.form.kelasBinaan || ''}
                valueLabel={modal.form.kelasBinaan || ''}
                onChange={(val) => setModal((p) => ({ ...p, form: { ...p.form, kelasBinaan: val } }))}
                placeholder="Pilih kelas yang sudah terdata atau ALL..."
                allowManual={true}
                alwaysShowOtherOption={true}
                otherOptionLabel="Kelas lainnya (ketik manual)"
                otherPrefixLabel="Kelas manual"
                manualInputPlaceholder="Contoh: PAI-A atau SKI-B..."
              />
            </FormField>
          )}

          {(() => {
            const rs = Array.isArray(modal.form.activeRoles) && modal.form.activeRoles.length
              ? modal.form.activeRoles
              : deriveActiveRoles(modal.form);
            return modal.form.role !== 'admin' && (rs.includes('verifikator_linieritas') || (modal.form.permissions || []).includes('verifikasi_lapor_diri'));
          })() && (
            <FormField
              label="Plot Bidang Studi (Pilih bidang studi di sistem, ALL, atau ketik manual)"
              className="sm:col-span-2"
            >
              <SearchableSelect
                options={bidangSelectOptions}
                value={modal.form.scopeBidang || ''}
                valueLabel={modal.form.scopeBidang || ''}
                onChange={(val) => setModal((p) => ({ ...p, form: { ...p.form, scopeBidang: val } }))}
                placeholder="Pilih bidang studi yang terdata atau ALL..."
                allowManual={true}
                alwaysShowOtherOption={true}
                otherOptionLabel="Bidang studi lainnya (ketik manual)"
                otherPrefixLabel="Bidang studi"
                manualInputPlaceholder="Contoh: Pendidikan Agama Islam..."
              />
            </FormField>
          )}

          {modal.form.role !== 'admin' && (
            <div className="sm:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-800">Hak Akses Menu &amp; Tugas Peran:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PERMISSION_OPTIONS.map((perm) => {
                    const checked = Array.isArray(modal.form.permissions) && modal.form.permissions.includes(perm.key);
                    return (
                      <label
                        key={perm.key}
                        className="flex items-center gap-2.5 text-xs px-3 py-2.5 rounded-lg border bg-white border-slate-200 cursor-pointer hover:border-blue-300"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePermission(perm.key)}
                          className="rounded border-slate-300 text-blue-600 shrink-0"
                        />
                        <strong className="text-slate-800 leading-snug">{perm.label}</strong>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-2">
                <p className="text-xs font-bold text-slate-800">
                  Izin Melihat Data Isian Peserta (Menu Daftar Mahasiswa):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {DATA_VISIBILITY_PERMISSIONS.map((perm) => {
                    const checked = Array.isArray(modal.form.permissions) && modal.form.permissions.includes(perm.key);
                    return (
                      <label
                        key={perm.key}
                        className="flex items-center gap-2 text-xs px-3 py-2.5 rounded-lg border bg-white border-slate-200 cursor-pointer hover:border-blue-300"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePermission(perm.key)}
                          className="rounded border-slate-300 text-blue-600 shrink-0"
                        />
                        <strong className="text-slate-800 leading-snug">{perm.label}</strong>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Modal Import & Export Akun & Petugas */}
      <Modal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title="Import & Export Akun & Petugas (.XLSX)"
        subtitle="Dilengkapi 3 baris contoh & dropdown pilihan terdata di sistem (Peran, Status, Plot Kelas, Plot Bidang Studi)."
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setImportModalOpen(false)}>
              Tutup
            </Button>
            <Button
              variant="primary"
              icon={CheckCircle2}
              loading={importing}
              disabled={!validImportRows.length}
              onClick={handleExecuteImport}
            >
              Simpan {validImportRows.length} Akun ke Database
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <StatusBanner tone="info" title="Template Excel dengan Dropdown Referensi Sistem Tertanam">
            Template dan Export Akun &amp; Petugas sudah menyertakan sheet <code>Referensi_Sistem</code> dan dropdown otomatis di kolom{' '}
            <strong>Peran Akun</strong>, <strong>Status Akun</strong>, <strong>Plot Kelas</strong> ({sysOptions.kelas.length} opsi terdata), serta{' '}
            <strong>Plot Bidang Studi</strong> ({sysOptions.bidang.length} opsi terdata).
          </StatusBanner>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                onClick={async () => {
                  await downloadStaffTemplateXlsx(peserta, staff);
                  showToast('success', 'Template Import Akun & Petugas (3 Contoh + Dropdown Sistem) diunduh.');
                }}
              >
                Unduh Template (3 Contoh + Dropdown)
              </Button>
              <Button
                variant="emerald"
                size="sm"
                icon={Download}
                onClick={async () => {
                  const total = await downloadStaffExportXlsx(staff, peserta);
                  showToast('success', `Export Akun & Petugas (.xlsx) diunduh (${total} baris).`);
                }}
              >
                Export Semua Akun (.xlsx)
              </Button>
            </div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl ppg-btn-theme text-xs font-bold cursor-pointer transition shadow-sm">
              <Upload className="w-3.5 h-3.5" />
              Upload File Excel (.xlsx)
              <input type="file" accept=".xlsx,.xls,.csv,.tsv" className="hidden" onChange={handleImportFileUpload} />
            </label>
          </div>

          {parsedRows.length === 0 && (
            <FormField label="Atau Copy-Paste Tabel dari Excel (termasuk Header)">
              <Textarea
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Tempel langsung sel dari Microsoft Excel atau unggah file .xlsx di atas..."
                className="font-mono text-xs"
              />
            </FormField>
          )}

          {importPreview.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-50 px-3 py-2 border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-700">Pratinjau Data Terbaca</span>
                <Badge tone="success">{validImportRows.length} akun siap diproses</Badge>
              </div>
              <div className="max-h-60 overflow-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2">Username</th>
                      <th className="px-3 py-2">Nama Lengkap</th>
                      <th className="px-3 py-2">Peran &amp; Status</th>
                      <th className="px-3 py-2">Plot Kelas &amp; Bidang</th>
                      <th className="px-3 py-2">Aksi Impor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {importPreview.slice(0, 50).map((row, idx) => (
                      <tr key={`${row.username}-${idx}`}>
                        <td className="px-3 py-2 font-mono">{row.username}</td>
                        <td className="px-3 py-2 font-semibold text-slate-900">{row.nama}</td>
                        <td className="px-3 py-2">
                          <Badge tone="info">{row.role}</Badge>{' '}
                          <Badge tone={row.statusAkun === 'Aktif' ? 'success' : 'warning'}>{row.statusAkun}</Badge>
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          Kelas: <strong>{row.kelasBinaan}</strong> · Bidang: <strong>{row.scopeBidang}</strong>
                        </td>
                        <td className="px-3 py-2">
                          <Badge
                            tone={
                              row.__statusTag === 'GANDA_FILE'
                                ? 'danger'
                                : row.__statusTag === 'AKTIVASI'
                                ? 'warning'
                                : row.__statusTag === 'UPDATE'
                                ? 'info'
                                : 'success'
                            }
                          >
                            {row.__statusTag}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </PageTransition>
  );
}
