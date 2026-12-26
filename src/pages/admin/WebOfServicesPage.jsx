import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Check,
  Code2,
  Copy,
  Database,
  Globe,
  History,
  KeyRound,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { callApi } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatWibDateTime } from '../../utils/dateUtils';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatusBanner from '../../components/ui/StatusBanner';
import PageTransition from '../../components/ui/PageTransition';
import { FormField, Input, Select, Textarea } from '../../components/ui/Input';

const SCOPE_OPTIONS = [
  { key: 'ringkasan', label: 'Ringkasan Statistik', desc: 'Jumlah agregat peserta, lapor diri, RPL, UKIN, SKL, serdik.' },
  { key: 'peserta', label: 'Data Master Peserta', desc: 'No. Akun, NIM, nama, bidang studi, kelas, wali kelas, status.' },
  { key: 'lapor_diri', label: 'Data Lapor Diri', desc: 'Ringkasan isian Lapor Diri, PT S1, prodi S1, status revisi.' },
  { key: 'rpl', label: 'Data & Nilai RPL', desc: 'Link portofolio RPL + nilai LPTK & nilai Pusat.' },
  { key: 'pra_ukin', label: 'Data Pra UKIN', desc: 'Link video/perangkat dan status verifikasi.' },
  { key: 'verif_identitas', label: 'Verifikasi Identitas Serdik', desc: 'Nama & TTL final hasil verifikasi identitas.' },
  { key: 'skl', label: 'Generate SKL', desc: 'PISN, no. register, no. seri, no. surat, link PDF, kode validasi.' },
  { key: 'serdik', label: 'Sertifikat Pendidik', desc: 'NIM dan link sertifikat pendidik.' },
  { key: 'distribusi_serdik', label: 'Distribusi Serdik', desc: 'Metode, status kirim/ambil, nomor resi, konfirmasi.' },
  { key: 'kelas_induksi', label: 'Kelas Induksi', desc: 'Kelas induksi, dosen pengampu, status grup.' },
];

export default function WebOfServicesPage() {
  const { showToast } = useToast();

  const [tab, setTab] = useState('tokens'); // 'tokens' | 'tester' | 'logs' | 'guide'
  const [tokens, setTokens] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal Create/Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState('');
  const [form, setForm] = useState({
    namaAplikasi: '',
    deskripsi: '',
    scopes: ['ringkasan', 'peserta'],
    expiresAt: '',
    allowedOrigin: '*',
  });
  const [saving, setSaving] = useState(false);

  // One-time token reveal modal
  const [revealedToken, setRevealedToken] = useState({ open: false, nama: '', token: '' });
  const [copiedKey, setCopiedKey] = useState('');

  // Sandbox Tester
  const [testDataset, setTestDataset] = useState('ringkasan');
  const [testSearch, setTestSearch] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [snippetLang, setSnippetLang] = useState('js'); // 'js' | 'curl' | 'php' | 'gas'

  const baseEndpoint = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}/api/service`;
    }
    return 'https://portal-anda.pages.dev/api/service';
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, lRes] = await Promise.all([
        callApi('wos.listTokens'),
        callApi('wos.getLogs', { limit: 60 }),
      ]);
      if (tRes?.ok && Array.isArray(tRes.data)) setTokens(tRes.data);
      if (lRes?.ok && Array.isArray(lRes.data)) setLogs(lRes.data);
    } catch (err) {
      showToast('error', err?.message || 'Gagal memuat data Web Of Services.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast('success', 'Berhasil disalin ke clipboard.');
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      showToast('error', 'Gagal menyalin teks.');
    }
  };

  const openCreate = () => {
    setEditId('');
    setForm({
      namaAplikasi: '',
      deskripsi: '',
      scopes: ['ringkasan', 'peserta'],
      expiresAt: '',
      allowedOrigin: '*',
    });
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditId(t.tokenId);
    setForm({
      namaAplikasi: t.namaAplikasi || '',
      deskripsi: t.deskripsi || '',
      scopes: Array.isArray(t.scopes) ? [...t.scopes] : [],
      expiresAt: t.expiresAt || '',
      allowedOrigin: t.allowedOrigin || '*',
    });
    setModalOpen(true);
  };

  const toggleScope = (key) => {
    setForm((prev) => {
      const exists = prev.scopes.includes(key);
      return {
        ...prev,
        scopes: exists ? prev.scopes.filter((s) => s !== key) : [...prev.scopes, key],
      };
    });
  };

  const handleSubmitToken = async (e) => {
    e.preventDefault();
    if (!form.namaAplikasi.trim()) {
      showToast('error', 'Nama aplikasi tujuan wajib diisi.');
      return;
    }
    if (!form.scopes.length) {
      showToast('error', 'Pilih minimal 1 scope dataset.');
      return;
    }
    setSaving(true);
    try {
      if (editId) {
        const res = await callApi('wos.updateToken', { tokenId: editId, ...form });
        if (!res?.ok) throw new Error(res?.message || 'Gagal memperbarui token.');
        showToast('success', 'Pengaturan Service Token diperbarui.');
        setModalOpen(false);
        loadAll();
      } else {
        const res = await callApi('wos.createToken', form);
        if (!res?.ok) throw new Error(res?.message || 'Gagal membuat token.');
        setModalOpen(false);
        setRevealedToken({
          open: true,
          nama: res.data?.namaAplikasi || form.namaAplikasi,
          token: res.data?.plainToken || '',
        });
        loadAll();
      }
    } catch (err) {
      showToast('error', err?.message || 'Gagal menyimpan token.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (t) => {
    const nextStatus = t.status === 'Aktif' ? 'Non-Aktif' : 'Aktif';
    try {
      const res = await callApi('wos.updateToken', { tokenId: t.tokenId, status: nextStatus });
      if (!res?.ok) throw new Error(res?.message || 'Gagal mengubah status.');
      showToast('success', `Token "${t.namaAplikasi}" diubah menjadi ${nextStatus}.`);
      loadAll();
    } catch (err) {
      showToast('error', err?.message || 'Gagal mengubah status.');
    }
  };

  const handleRegenerate = async (t) => {
    if (!window.confirm(`Rotasi token untuk "${t.namaAplikasi}"? Token lama akan langsung tidak berlaku.`)) return;
    try {
      const res = await callApi('wos.updateToken', { tokenId: t.tokenId, regenerate: true });
      if (!res?.ok) throw new Error(res?.message || 'Gagal merotasi token.');
      setRevealedToken({
        open: true,
        nama: t.namaAplikasi,
        token: res.data?.plainToken || '',
      });
      loadAll();
    } catch (err) {
      showToast('error', err?.message || 'Gagal merotasi token.');
    }
  };

  const handleDelete = async (t) => {
    if (!window.confirm(`Hapus permanen token "${t.namaAplikasi}"? Aplikasi tujuan tidak lagi bisa mengakses data.`)) return;
    try {
      const res = await callApi('wos.deleteToken', { tokenId: t.tokenId });
      if (!res?.ok) throw new Error(res?.message || 'Gagal menghapus token.');
      showToast('success', 'Service Token dihapus.');
      loadAll();
    } catch (err) {
      showToast('error', err?.message || 'Gagal menghapus token.');
    }
  };

  const runPreviewTest = async () => {
    setTesting(true);
    try {
      const res = await callApi('wos.adminPreview', {
        dataset: testDataset,
        search: testSearch,
        limit: 5,
      });
      setTestResult(res);
    } catch (err) {
      setTestResult({ ok: false, message: err?.message || 'Gagal menguji dataset.' });
    } finally {
      setTesting(false);
    }
  };

  const stats = useMemo(() => {
    const activeCount = tokens.filter((t) => t.status === 'Aktif').length;
    const totalReq = tokens.reduce((sum, t) => sum + Number(t.requestCount || 0), 0);
    return { activeCount, totalReq, totalTokens: tokens.length, totalLogs: logs.length };
  }, [tokens, logs]);

  const codeSnippets = useMemo(() => {
    const sampleToken = revealedToken.token || 'WOS-TEMPEL_TOKEN_ANDA_DI_SINI';
    const url = `${baseEndpoint}?dataset=${testDataset}&limit=50`;
    return {
      js: `// JavaScript / React / Next.js (disarankan lewat backend/proxy agar token aman)
const res = await fetch("${url}", {
  method: "GET",
  headers: {
    "X-Service-Token": "${sampleToken}"
  }
});
const json = await res.json();
console.log(json.meta, json.data);`,
      curl: `curl -X GET "${url}" \\
  -H "X-Service-Token: ${sampleToken}"`,
      php: `<?php
// PHP / Laravel
$ch = curl_init("${url}");
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => [
    "X-Service-Token: ${sampleToken}"
  ]
]);
$response = json_decode(curl_exec($ch), true);
curl_close($ch);`,
      gas: `// Google Apps Script (Web Lain)
function tarikDataPpg() {
  const res = UrlFetchApp.fetch("${url}", {
    method: "get",
    headers: { "X-Service-Token": "${sampleToken}" },
    muteHttpExceptions: true
  });
  const json = JSON.parse(res.getContentText());
  Logger.log(json.meta);
  return json.data;
}`,
    };
  }, [baseEndpoint, testDataset, revealedToken.token]);

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-slate-900">Web Of Services</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl gap-1">
            {[
              { id: 'tokens', label: 'Token API', icon: KeyRound },
              { id: 'tester', label: 'Uji & Kode', icon: Code2 },
              { id: 'logs', label: 'Log Akses', icon: History },
              { id: 'guide', label: 'Panduan', icon: BookOpen },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                    tab === item.id ? 'bg-white ppg-text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
          <Button variant="primary" size="sm" icon={Plus} onClick={openCreate}>
            Buat Service Token
          </Button>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><ShieldCheck className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Token Aktif</p><p className="text-xl font-extrabold text-emerald-700">{stats.activeCount}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Activity className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Total Request API</p><p className="text-xl font-extrabold text-slate-900">{stats.totalReq}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center"><Database className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Dataset Tersedia</p><p className="text-xl font-extrabold text-purple-700">{SCOPE_OPTIONS.length}</p></div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Globe className="w-5 h-5" /></div>
            <div><p className="text-xs font-semibold text-slate-500">Log Terbaru</p><p className="text-xl font-extrabold text-amber-700">{stats.totalLogs}</p></div>
          </div>
        </Card>
      </div>

      {/* Endpoint Card */}
      <Card accent="cyan">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Base Endpoint Integrasi Lintas Web</p>
            <code className="block text-xs sm:text-sm font-mono font-bold text-cyan-900 bg-cyan-50 border border-cyan-200 rounded-xl px-3 py-2 truncate">
              {baseEndpoint}
            </code>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={copiedKey === 'endpoint' ? Check : Copy}
            onClick={() => copyText(baseEndpoint, 'endpoint')}
          >
            {copiedKey === 'endpoint' ? 'Tersalin' : 'Salin URL'}
          </Button>
        </div>
      </Card>

      {tab === 'tokens' && (
        <Card title="Daftar Service Token Lintas Web">
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Aplikasi / Web Tujuan</th>
                    <th className="px-4 py-3">Prefix Token</th>
                    <th className="px-4 py-3">Izin Dataset (Scope)</th>
                    <th className="px-4 py-3">Masa Berlaku</th>
                    <th className="px-4 py-3 text-center">Request</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Memuat daftar token...</td></tr>
                  ) : tokens.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        Belum ada Service Token. Klik <strong>Buat Service Token</strong> untuk menghubungkan web lain.
                      </td>
                    </tr>
                  ) : (
                    tokens.map((t) => (
                      <tr key={t.tokenId} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{t.namaAplikasi}</p>
                          {t.deskripsi && <p className="text-[11px] text-slate-500">{t.deskripsi}</p>}
                          <p className="text-[10px] font-mono text-slate-400 mt-0.5">{t.tokenId}</p>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-slate-700 whitespace-nowrap">{t.tokenPrefix}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1 max-w-[260px]">
                            {(t.scopes || []).map((sc) => (
                              <Badge key={sc} tone="info">{sc}</Badge>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                          {t.expiresAt || 'Tanpa Batas'}
                        </td>
                        <td className="px-4 py-3 text-center font-mono font-bold">
                          {t.requestCount || 0}
                          {t.lastUsedAt && (
                            <p className="text-[10px] font-normal text-slate-400">{formatWibDateTime(t.lastUsedAt, { withSeconds: false })}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={t.status === 'Aktif' ? 'success' : 'danger'}>{t.status}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <Button variant="outline" size="sm" onClick={() => handleToggleStatus(t)}>
                              {t.status === 'Aktif' ? 'Non-Aktifkan' : 'Aktifkan'}
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => openEdit(t)}>
                              Edit
                            </Button>
                            <Button variant="outline" size="sm" icon={RefreshCw} onClick={() => handleRegenerate(t)}>
                              Rotasi
                            </Button>
                            <Button variant="danger" size="sm" icon={Trash2} onClick={() => handleDelete(t)} />
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}

      {tab === 'tester' && (
        <div className="space-y-5">
          <Card title="Uji Coba Dataset Live (Preview JSON)">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-4">
                <FormField label="Pilih Dataset">
                  <Select value={testDataset} onChange={(e) => setTestDataset(e.target.value)}>
                    <option value="ping">ping (Cek Koneksi)</option>
                    {SCOPE_OPTIONS.map((sc) => (
                      <option key={sc.key} value={sc.key}>{sc.key} — {sc.label}</option>
                    ))}
                  </Select>
                </FormField>
              </div>
              <div className="sm:col-span-5">
                <FormField label="Filter Cari (Opsional)">
                  <Input value={testSearch} onChange={(e) => setTestSearch(e.target.value)} placeholder="No. akun, NIM, nama, atau bidang studi..." />
                </FormField>
              </div>
              <div className="sm:col-span-3">
                <Button variant="primary" className="w-full" icon={Play} loading={testing} onClick={runPreviewTest}>
                  Tes Ambil Data
                </Button>
              </div>
            </div>
            {testResult && (
              <pre className="mt-4 p-4 rounded-xl bg-slate-900 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-80">
                {JSON.stringify(testResult, null, 2)}
              </pre>
            )}
          </Card>

          <Card
            title="Contoh Kode Integrasi Lintas Web"
            headerRight={
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'js', label: 'JS / React' },
                  { id: 'curl', label: 'cURL' },
                  { id: 'php', label: 'PHP / Laravel' },
                  { id: 'gas', label: 'Apps Script' },
                ].map((lg) => (
                  <button
                    key={lg.id}
                    type="button"
                    onClick={() => setSnippetLang(lg.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      snippetLang === lg.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {lg.label}
                  </button>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  icon={copiedKey === 'snippet' ? Check : Copy}
                  onClick={() => copyText(codeSnippets[snippetLang], 'snippet')}
                >
                  Salin
                </Button>
              </div>
            }
          >
            <pre className="p-4 rounded-xl bg-slate-900 text-sky-200 text-xs font-mono overflow-x-auto leading-relaxed">
              {codeSnippets[snippetLang]}
            </pre>
          </Card>
        </div>
      )}

      {tab === 'logs' && (
        <Card
          title="Log Akses API Web Of Services"
          headerRight={<Button variant="outline" size="sm" icon={RefreshCw} onClick={loadAll}>Muat Ulang</Button>}
        >
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Waktu (WIB)</th>
                    <th className="px-4 py-3">Aplikasi</th>
                    <th className="px-4 py-3">Dataset</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-center">Jumlah Data</th>
                    <th className="px-4 py-3">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Belum ada log akses eksternal.</td></tr>
                  ) : (
                    logs.map((l, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-mono whitespace-nowrap">{formatWibDateTime(l.timestamp)}</td>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{l.namaAplikasi}</td>
                        <td className="px-4 py-2.5 font-mono">{l.dataset}</td>
                        <td className="px-4 py-2.5">
                          <Badge tone={l.status === 'OK' ? 'success' : l.status === 'FORBIDDEN' ? 'warning' : 'danger'}>
                            {l.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-center font-mono">{l.rowCount}</td>
                        <td className="px-4 py-2.5 text-slate-600">{l.catatan || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}

      {tab === 'guide' && (
        <div className="space-y-4">
          <StatusBanner tone="info" title="Cara Menghubungkan Web Lain ke Portal PPG Terintegrasi">
            Web eksternal cukup mengirim request ke <code>{baseEndpoint}</code> dengan header <code>X-Service-Token: WOS-...</code>. Secret server (<code>GAS_API_SECRET</code>) dan sesi Admin <strong>tidak pernah dibagikan</strong>.
          </StatusBanner>
          <Card title="Langkah Penggunaan">
            <ol className="list-decimal list-inside space-y-2 text-xs text-slate-700 leading-relaxed">
              <li>Klik tombol <strong>Buat Service Token</strong>, isi nama web tujuan (mis. <em>Web Absensi / Web Alumni</em>), lalu centang hanya dataset yang dibutuhkan.</li>
              <li><strong>Segera salin token <code>WOS-...</code></strong> saat muncul — demi keamanan, sistem hanya menyimpan hash SHA-256 sehingga token utuh hanya ditampilkan 1 kali.</li>
              <li>Pada web tujuan, simpan token di <strong>Environment Variable / Secret Backend</strong> (mis. Cloudflare Secret / <code>.env</code>), jangan diletakkan langsung di HTML publik.</li>
              <li>Gunakan parameter query opsional: <code>dataset</code>, <code>limit</code> (maks 5000), <code>offset</code>, <code>search</code>, <code>kelas</code>, atau <code>noAkun</code>.</li>
              <li>Jika token bocor atau proyek selesai, cukup klik <strong>Rotasi</strong> atau <strong>Non-Aktifkan / Hapus</strong> dari tabel Token API.</li>
            </ol>
          </Card>
          <Card title="Daftar Dataset & Scope">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {SCOPE_OPTIONS.map((sc) => (
                <div key={sc.key} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <code className="text-xs font-mono font-bold text-blue-800">{sc.key}</code>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">{sc.label}</p>
                  <p className="text-[11px] text-slate-600">{sc.desc}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Modal Create/Edit */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? 'Edit Service Token' : 'Buat Service Token Baru'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button variant="primary" loading={saving} onClick={handleSubmitToken}>
              {editId ? 'Simpan Perubahan' : 'Buat Token'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmitToken} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Nama Aplikasi / Web Tujuan">
              <Input
                value={form.namaAplikasi}
                onChange={(e) => setForm((p) => ({ ...p, namaAplikasi: e.target.value }))}
                placeholder="cth. Web Alumni PPG"
                required
              />
            </FormField>
            <FormField label="Masa Berlaku (Opsional)">
              <Input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm((p) => ({ ...p, expiresAt: e.target.value }))}
              />
            </FormField>
          </div>
          <FormField label="Deskripsi / PIC (Opsional)">
            <Textarea
              rows={2}
              value={form.deskripsi}
              onChange={(e) => setForm((p) => ({ ...p, deskripsi: e.target.value }))}
              placeholder="Tujuan integrasi & nama penanggung jawab..."
            />
          </FormField>
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700">Izin Dataset (Read-Only Scope):</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              {SCOPE_OPTIONS.map((sc) => {
                const checked = form.scopes.includes(sc.key);
                return (
                  <label
                    key={sc.key}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                      checked ? 'border-blue-500 bg-blue-50/60' : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleScope(sc.key)}
                      className="mt-0.5 rounded border-slate-300 text-blue-600"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{sc.label} <code className="text-[10px] text-blue-700">({sc.key})</code></p>
                      <p className="text-[10px] text-slate-500 leading-snug">{sc.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal Reveal Token Once */}
      <Modal
        open={revealedToken.open}
        onClose={() => setRevealedToken({ open: false, nama: '', token: '' })}
        title={`Token Berhasil Dibuat — ${revealedToken.nama}`}
        size="md"
        footer={
          <Button variant="primary" onClick={() => setRevealedToken({ open: false, nama: '', token: '' })}>
            Saya Sudah Menyalin Token
          </Button>
        }
      >
        <div className="space-y-3">
          <StatusBanner tone="warning" title="Simpan Token Ini Sekarang (Tampil 1 Kali)">
            Demi keamanan, sistem hanya menyimpan hash SHA-256. Setelah jendela ini ditutup, token utuh tidak dapat dilihat kembali (harus rotasi baru jika lupa).
          </StatusBanner>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs font-mono font-bold bg-slate-900 text-emerald-300 px-3 py-2.5 rounded-xl break-all">
              {revealedToken.token}
            </code>
            <Button
              variant="emerald"
              size="sm"
              icon={copiedKey === 'plain' ? Check : Copy}
              onClick={() => copyText(revealedToken.token, 'plain')}
            >
              Salin
            </Button>
          </div>
        </div>
      </Modal>
    </PageTransition>
  );
}
