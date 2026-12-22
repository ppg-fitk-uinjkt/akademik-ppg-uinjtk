import React from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import PageTransition from '../../components/ui/PageTransition';
import ClosedServiceView from '../../components/shared/ClosedServiceView';

export default function EmbeddedModuleView({ moduleKey, onBack }) {
  const { activePeserta } = useAuth();
  const { bootstrap } = useConfig();

  const mod = (bootstrap.moduls || []).find((m) => m.moduleKey === moduleKey);
  if (!mod) {
    return <ClosedServiceView title="Modul Tidak Ditemukan" message="Menu ini belum terdaftar di konfigurasi." onBack={onBack} />;
  }
  if (mod.statusLayanan === 'Tutup') {
    return <ClosedServiceView title={`${mod.namaMenu} Ditutup`} message={mod.pesanTutup} onBack={onBack} />;
  }
  if (activePeserta?.statusAktif === 'Non-Aktif') {
    return (
      <ClosedServiceView
        title="Akses Dibatasi (Peserta Non-Aktif)"
        message={activePeserta.catatanStatus || 'Status kepesertaan Anda Non-Aktif.'}
        onBack={onBack}
      />
    );
  }

  const sep = mod.targetUrl.includes('?') ? '&' : '?';
  const finalUrl = mod.targetUrl ? `${mod.targetUrl}${sep}id=${encodeURIComponent(activePeserta?.noAkun || '')}` : '';

  return (
    <PageTransition>
      <Card
        title={mod.namaMenu}
        accent="blue"
        headerRight={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" icon={ArrowLeft} onClick={onBack}>
              Profil
            </Button>
            {finalUrl && (
              <a href={finalUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" size="sm" icon={ExternalLink}>
                  Tab Baru
                </Button>
              </a>
            )}
          </div>
        }
        bodyClassName="p-0"
      >
        {finalUrl ? (
          <iframe
            title={mod.namaMenu}
            src={finalUrl}
            className="w-full h-[75vh] border-0 bg-white"
            allow="fullscreen; autoplay"
          />
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">URL modul belum dikonfigurasi.</div>
        )}
      </Card>
    </PageTransition>
  );
}
