import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';

export default function LaporDiriSuccess({ result, onViewSummary, onBack }) {
  const revisiSudah = result?.status ?? 0;
  const maxRevisi = result?.maxRevisi ?? 3;
  const sisaRevisi = result?.sisaRevisi ?? 0;

  return (
    <div className="max-w-lg mx-auto py-4">
      <Card className="border-2 border-slate-200 text-center" bodyClassName="p-7 sm:p-9">
        <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Terima Kasih!</h2>
        <p className="text-sm text-slate-600 mb-6">
          Data atau revisi Anda berhasil disimpan dan sedang diproses oleh sistem.
        </p>

        <div className="bg-slate-50 rounded-2xl px-5 py-1 mb-6 text-left divide-y divide-slate-200 border border-slate-100">
          <div className="py-3 flex justify-between text-sm">
            <span className="font-semibold text-slate-600">Revisi Dilakukan</span>
            <span className="font-bold text-slate-900">{revisiSudah} kali</span>
          </div>
          <div className="py-3 flex justify-between text-sm">
            <span className="font-semibold text-slate-600">Batas Maksimal Revisi</span>
            <span className="font-bold text-slate-900">{maxRevisi} kali</span>
          </div>
          <div className="py-3 flex justify-between text-sm">
            <span className="font-semibold text-slate-600">Total Kuota / Sisa</span>
            <span className="font-extrabold text-violet-700">{sisaRevisi} kali tersisa</span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="purple" onClick={onViewSummary}>
            Lihat Rangkuman Data
          </Button>
          <Button variant="outline" onClick={onBack}>
            Kembali ke Beranda
          </Button>
        </div>
      </Card>
    </div>
  );
}
