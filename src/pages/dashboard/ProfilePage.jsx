import React, { useState } from 'react';
import { Calendar, Info, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import StatusBanner from '../../components/ui/StatusBanner';
import PageTransition from '../../components/ui/PageTransition';
import DrivePreviewModal from '../../components/shared/DrivePreviewModal';

export default function ProfilePage() {
  const { activePeserta } = useAuth();
  const [preview, setPreview] = useState({ open: false, url: '', title: '' });

  if (!activePeserta) return null;

  const isNonAktif = activePeserta.statusAktif === 'Non-Aktif';
  const rows = [
    { label: 'Nomor Akun', value: activePeserta.noAkun },
    { label: 'Kelas / Plotting', value: activePeserta.kelas || '-' },
    { label: 'Tempat, Tanggal Lahir', value: activePeserta.ttl || '-' },
    { label: 'Jenis Kelamin', value: activePeserta.jk || '-' },
    { label: 'Tempat Tugas', value: activePeserta.instansi || '-' },
    { label: 'Mata Pelajaran', value: activePeserta.mapel || '-' },
    { label: 'Email', value: activePeserta.email || '-' },
    { label: 'Nomor Telepon', value: activePeserta.telp || '-' },
  ];

  return (
    <PageTransition className="space-y-5">
      {isNonAktif ? (
        <StatusBanner
          tone="danger"
          title={
            <span>
              Status Kepesertaan:{' '}
              {activePeserta.linkBuktiStatus ? (
                <a
                  href={activePeserta.linkBuktiStatus}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.preventDefault();
                    setPreview({
                      open: true,
                      url: activePeserta.linkBuktiStatus,
                      title: 'Bukti Status Non-Aktif',
                    });
                  }}
                  className="underline decoration-red-700 underline-offset-2 hover:text-red-950 cursor-pointer"
                >
                  Non-Aktif
                </a>
              ) : (
                'Non-Aktif'
              )}{' '}
              (Akses Menu Layanan Dibatasi)
            </span>
          }
        >
          <p className="font-medium">
            {activePeserta.catatanStatus || 'Tidak ada catatan alasan.'}
          </p>
          {activePeserta.statusUpdatedBy && (
            <p className="text-xs opacity-80 mt-1">Diperbarui oleh: {activePeserta.statusUpdatedBy}</p>
          )}
        </StatusBanner>
      ) : (
        <StatusBanner tone="success" title="Status Kepesertaan: AKTIF — Akses SSO Penuh">
          Anda terdaftar aktif pada portal SSO peserta dan dapat mengakses seluruh menu layanan yang dibuka.
        </StatusBanner>
      )}

      <Card
        title="Profil Peserta"
        icon={UserCheck}
        accent="blue"
      >
        {/* Header Profil mempertahankan 0. index.html */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-600 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-800 to-blue-600 text-white flex items-center justify-center text-2xl font-extrabold shadow-md shrink-0">
            {(activePeserta.nama || 'P').charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 break-words">
                {activePeserta.nama}
              </h2>
              {isNonAktif ? (
                <div className="space-y-1">
                  {activePeserta.linkBuktiStatus ? (
                    <a
                      href={activePeserta.linkBuktiStatus}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.preventDefault();
                        setPreview({
                          open: true,
                          url: activePeserta.linkBuktiStatus,
                          title: 'Bukti Status Non-Aktif',
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold border rounded-lg bg-red-50 text-red-700 border-red-200 hover:bg-red-100 underline decoration-red-600 underline-offset-2 cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>Non-Aktif</span>
                    </a>
                  ) : (
                    <Badge tone="danger" icon={ShieldAlert}>Non-Aktif</Badge>
                  )}
                  {activePeserta.catatanStatus && (
                    <p className="text-xs font-medium text-red-700">{activePeserta.catatanStatus}</p>
                  )}
                </div>
              ) : (
                <Badge tone="success" icon={ShieldCheck}>
                  {activePeserta.statusAktif}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 mt-1">
              <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{activePeserta.ttl || '-'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-3">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            Informasi Profil (Data Master SSO • Kelas {activePeserta.kelas || '-'})
          </span>
        </div>

        <div className="border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <tbody className="divide-y divide-slate-200">
              {rows.map((r) => (
                <tr key={r.label} className="flex flex-col sm:table-row hover:bg-slate-50/70">
                  <th className="sm:w-2/5 px-4 py-2.5 sm:py-3 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {r.label}
                  </th>
                  <td className="px-4 pb-3 pt-1 sm:py-3 text-sm font-semibold text-slate-900 break-words">
                    {r.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <DrivePreviewModal
        open={preview.open}
        onClose={() => setPreview({ open: false, url: '', title: '' })}
        url={preview.url}
        title={preview.title}
      />
    </PageTransition>
  );
}
