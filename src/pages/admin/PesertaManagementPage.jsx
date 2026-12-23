import React, { useCallback, useEffect, useState } from 'react';
import { Download, Edit2, Eye, FileSpreadsheet, Plus, Power, RotateCcw } from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useMonitoringData } from '../../services/monitoringStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { downloadIntegratedRekapCsv } from '../../utils/excelTemplateUtils';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import PageTransition from '../../components/ui/PageTransition';
import { FormField, Input, Select } from '../../components/ui/Input';
import StatusChangeModal from '../../components/shared/StatusChangeModal';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';
import MasterAndPlottingModal from '../../components/shared/MasterAndPlottingModal';
import StatusKeaktifanCell from '../../components/shared/StatusKeaktifanCell';

export default function PesertaManagementPage({ onNavigate }) {
  const { enterBypassPreview } = useAuth();
  const { showToast } = useToast();

  const {
    peserta,
    staff,
    loading: loadingMonitoring,
    refreshing: refreshingMonitoring,
    forceRefresh: refreshMonitoring,
  } = useMonitoringData();
  const [verifikasiRecords, setVerifikasiRecords] = useState([]);
  const [formModal, setFormModal] = useState({ open: false, isEdit: false, data: {} });
  const [statusTarget, setStatusTarget] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetModul, setResetModul] = useState('lapor-diri');
  const [resetCatatan, setResetCatatan] = useState('');
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });
  const [templateModal, setTemplateModal] = useState({ open: false, mode: 'master' });
  const [saving, setSaving] = useState(false);

  const loadVerif = useCallback(async () => {
    const verRes = await callApi('verifikasi.list');
    if (verRes?.ok && verRes.data?.records) {
      setVerifikasiRecords(verRes.data.records);
    }
  }, []);

  const loadData = useCallback(async () => {
    await Promise.all([refreshMonitoring(), loadVerif()]);
  }, [refreshMonitoring, loadVerif]);

  useEffect(() => {
    loadVerif();
  }, [loadVerif]);

  const openAdd = () => {
    setFormModal({
      open: true,
      isEdit: false,
      data: { noAkun: '', nik: '', nim: '', nama: '', jk: 'Laki-laki', instansi: '', mapel: 'Pendidikan Agama Islam', email: '', telp: '', kelas: 'PAI-A' },
    });
  };

  const openEdit = (row) => {
    setFormModal({ open: true, isEdit: true, data: { ...row } });
  };

  const ActionIconButton = ({ icon: Icon, label, onClick, className = 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100' }) => (
    <div className="relative group inline-flex">
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        title={label}
        className={`w-8 h-8 rounded-xl border inline-flex items-center justify-center transition shadow-sm cursor-pointer ${className}`}
      >
        <Icon className="w-4 h-4" />
      </button>
      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold whitespace-nowrap shadow-md z-30">
        {label}
      </span>
    </div>
  );

  const handleSavePeserta = async () => {
    setSaving(true);
    try {
      const res = await callApi('admin.upsertPeserta', {
        ...formModal.data,
        isNew: !formModal.isEdit,
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menyimpan peserta.');
      showToast('success', 'Data peserta disimpan & tercatat di Log_Update.');
      setFormModal({ open: false, isEdit: false, data: {} });
      loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetRevisi = async () => {
    setSaving(true);
    try {
      const res = await callApi('admin.resetRevisi', {
        noAkun: resetTarget.noAkun,
        modul: resetModul,
        catatan: resetCatatan || 'Reset kuota revisi oleh Admin',
      });
      if (!res?.ok) throw new Error(res?.message || 'Gagal reset revisi.');
      showToast('success', `Kuota revisi ${resetModul} untuk ${resetTarget.nama} direset ke 0.`);
      setResetTarget(null);
      setResetCatatan('');
      loadData();
    } catch (err) {
      showToast('error', err?.message || 'Gagal reset.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'noAkun',
      label: 'Nomor Akun',
      render: (r) => <span className="font-mono font-bold text-slate-900">{r.noAkun}</span>,
    },
    {
      key: 'nim',
      label: 'NIM',
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-slate-700">
          {r.nim && r.nim !== '-' ? r.nim : <span className="text-slate-400 italic">Kosong</span>}
        </span>
      ),
    },
    {
      key: 'nama',
      label: 'Nama, Bidang Studi & Instansi',
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.nama}</p>
          <p className="text-[11px] font-semibold ppg-text-primary">{r.mapel || '-'}</p>
          <p className="text-xs text-slate-500">{r.instansi}</p>
        </div>
      ),
    },
    {
      key: 'kelas',
      label: 'Kelas',
      render: (r) => <Badge tone="info">{r.kelas}</Badge>,
    },
    {
      key: 'status',
      label: 'Status & Alasan',
      render: (r) => (
        <StatusKeaktifanCell
          peserta={r}
          showReasonForAktif
          onPreviewBukti={(row) =>
            setPreview({ open: true, url: row.linkBuktiStatus, title: `Bukti Non-Aktif: ${row.nama}` })
          }
        />
      ),
    },
    {
      key: 'actions',
      label: 'Aksi',
      render: (r) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <ActionIconButton
            icon={Eye}
            label="Bypass Preview"
            className="border-blue-600 ppg-btn-theme border-transparent"
            onClick={async () => {
              const res = await enterBypassPreview(r.noAkun);
              if (res?.ok) onNavigate('/dashboard');
            }}
          />
          <ActionIconButton
            icon={Power}
            label="Ubah Status Aktif / Non-Aktif"
            className="border-slate-200 bg-white text-amber-700 hover:bg-amber-50"
            onClick={() => setStatusTarget(r)}
          />
          <ActionIconButton
            icon={Edit2}
            label="Edit Data Peserta"
            className="border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            onClick={() => openEdit(r)}
          />
          <ActionIconButton
            icon={RotateCcw}
            label="Reset Kuota Revisi"
            className="border-slate-200 bg-white text-rose-700 hover:bg-rose-50"
            onClick={() => setResetTarget(r)}
          />
        </div>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Manajemen Peserta &amp; Status SSO</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Kelola master data peserta, upload NIM, plotting kelas, serta aktivasi/non-aktivasi dengan catatan &amp; bukti.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="emerald"
            icon={Download}
            onClick={async () => {
              const total = await downloadIntegratedRekapCsv(peserta, verifikasiRecords);
              showToast('success', `Rekap Terpadu (.xlsx) berhasil diekspor (${total} peserta).`);
            }}
          >
            Ekspor Rekap (.xlsx)
          </Button>
          <Button
            variant="primary"
            icon={FileSpreadsheet}
            onClick={() => setTemplateModal({ open: true, mode: 'nim_io' })}
          >
            Template &amp; Upload NIM
          </Button>
          <Button
            variant="danger"
            icon={Power}
            onClick={() => setTemplateModal({ open: true, mode: 'status_io' })}
          >
            Template Non-Aktif (.xlsx)
          </Button>
          <Button
            variant="outline"
            icon={FileSpreadsheet}
            onClick={() => setTemplateModal({ open: true, mode: 'master' })}
          >
            Pusat Template &amp; Plotting
          </Button>
          <Button variant="primary" icon={Plus} onClick={openAdd}>
            Tambah Peserta
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={peserta}
        loading={loadingMonitoring || refreshingMonitoring}
        loadingText="Sedang mengambil & menyinkronkan data peserta dari server..."
        searchKeys={['noAkun', 'nim', 'nama', 'mapel', 'kelas', 'instansi']}
        searchPlaceholder="Cari nomor akun, NIM, nama, bidang studi, kelas..."
      />

      {/* Modal Tambah / Edit Peserta */}
      <Modal
        open={formModal.open}
        onClose={() => setFormModal({ open: false, isEdit: false, data: {} })}
        title={formModal.isEdit ? 'Edit Data Peserta' : 'Tambah Peserta Baru'}
        footer={
          <>
            <Button variant="outline" onClick={() => setFormModal({ open: false, isEdit: false, data: {} })}>
              Batal
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSavePeserta}>
              Simpan
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Nomor Akun" required>
            <Input
              disabled={formModal.isEdit}
              value={formModal.data.noAkun || ''}
              onChange={(e) => setFormModal((p) => ({ ...p, data: { ...p.data, noAkun: e.target.value } }))}
            />
          </FormField>
          <FormField label="NIM PPG (opsional)">
            <Input
              value={formModal.data.nim || ''}
              placeholder="Kosongkan jika belum ada"
              onChange={(e) => setFormModal((p) => ({ ...p, data: { ...p.data, nim: e.target.value } }))}
            />
          </FormField>
          {!formModal.isEdit && (
            <FormField label="NIK (Password SSO)" required className="sm:col-span-2">
              <Input
                value={formModal.data.nik || ''}
                onChange={(e) => setFormModal((p) => ({ ...p, data: { ...p.data, nik: e.target.value } }))}
              />
            </FormField>
          )}
          <FormField label="Nama Lengkap" required className="sm:col-span-2">
            <Input
              value={formModal.data.nama || ''}
              onChange={(e) => setFormModal((p) => ({ ...p, data: { ...p.data, nama: e.target.value } }))}
            />
          </FormField>
          <FormField label="Kelas (Plotting)">
            <Input
              value={formModal.data.kelas || ''}
              onChange={(e) => setFormModal((p) => ({ ...p, data: { ...p.data, kelas: e.target.value } }))}
            />
          </FormField>
          <FormField
            label="Bidang Studi (Permanen)"
            hint={formModal.isEdit ? 'Bidang studi bersifat permanen dan tidak dapat diubah setelah disimpan.' : 'Pilih atau ketik sesuai SK/akun peserta; bersifat permanen.'}
          >
            <Input
              disabled={formModal.isEdit}
              value={formModal.data.mapel || ''}
              onChange={(e) => setFormModal((p) => ({ ...p, data: { ...p.data, mapel: e.target.value } }))}
            />
          </FormField>
          <FormField label="Tempat Tugas / Sekolah" className="sm:col-span-2">
            <Input
              value={formModal.data.instansi || ''}
              onChange={(e) => setFormModal((p) => ({ ...p, data: { ...p.data, instansi: e.target.value } }))}
            />
          </FormField>
          <FormField label="Email">
            <Input
              value={formModal.data.email || ''}
              onChange={(e) => setFormModal((p) => ({ ...p, data: { ...p.data, email: e.target.value } }))}
            />
          </FormField>
          <FormField label="Telepon">
            <Input
              value={formModal.data.telp || ''}
              onChange={(e) => setFormModal((p) => ({ ...p, data: { ...p.data, telp: e.target.value } }))}
            />
          </FormField>
        </div>
      </Modal>

      {/* Modal Reset Revisi */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset Kuota Revisi"
        subtitle={resetTarget ? `${resetTarget.nama} (${resetTarget.noAkun})` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetTarget(null)}>Batal</Button>
            <Button variant="orange" loading={saving} onClick={handleResetRevisi}>Reset ke 0</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Pilih Modul">
            <Select value={resetModul} onChange={(e) => setResetModul(e.target.value)}>
              <option value="lapor-diri">Lapor Diri</option>
              <option value="rpl">RPL</option>
            </Select>
          </FormField>
          <FormField label="Catatan Audit Reset">
            <Input
              value={resetCatatan}
              onChange={(e) => setResetCatatan(e.target.value)}
              placeholder="Alasan reset kuota revisi..."
            />
          </FormField>
        </div>
      </Modal>

      <StatusChangeModal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        peserta={statusTarget}
        onSuccess={loadData}
      />

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />

      <MasterAndPlottingModal
        key={templateModal.mode + String(templateModal.open)}
        open={templateModal.open}
        initialMode={templateModal.mode}
        peserta={peserta}
        staff={staff}
        verifikasiRecords={verifikasiRecords}
        onClose={() => setTemplateModal({ open: false, mode: 'master' })}
        onSuccess={loadData}
      />
    </PageTransition>
  );
}
