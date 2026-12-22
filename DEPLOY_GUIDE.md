# Panduan Deployment & Urutan Eksekusi — Portal PPG Terintegrasi

Dokumen ini menjelaskan **urutan pasti apa yang harus dijalankan duluan** saat menghubungkan aplikasi **React + Cloudflare Workers** ke backend **Google Apps Script + Google Sheets + Google Drive**.

---

## Ringkasan Arsitektur Produksi

```
Browser (Vite Production Build: VITE_DATA_MODE=gas)
   └─ POST /api/gas
        └─ Cloudflare Worker (worker/index.js)
             ├─ Secret: GAS_WEBAPP_URL
             ├─ Secret: GAS_API_SECRET
             └─ Server-to-Server POST JSON
                  └─ Google Apps Script Web App (backend-gas/Code.gs)
                       ├─ Script Property: SPREADSHEET_ID
                       ├─ Script Property: ROOT_DRIVE_FOLDER_ID
                       ├─ Script Property: GAS_API_SECRET
                       └─ Script Property: TOKEN_SIGNING_SECRET
```

> Endpoint Google Apps Script & Secret API **tidak pernah disimpan atau dimasukkan lewat antarmuka frontend/Admin**. Seluruh kredensial hanya hidup di Cloudflare Worker Secrets & GAS Script Properties.

---

## Tahap 1 — Siapkan Google Spreadsheet & Google Drive Root

1. Buat **1 folder baru di Google Drive** (misalnya: `PPG_Batch1_2026_Files`).
   - Buka folder tersebut, salin **Folder ID** dari URL browser: `https://drive.google.com/drive/folders/<ROOT_DRIVE_FOLDER_ID>`.
2. Buat **1 Google Spreadsheet baru** (misalnya: `DB_Portal_PPG_2026`).
   - Salin **Spreadsheet ID** dari URL browser: `https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`.

---

## Tahap 2 — Pasang Backend Google Apps Script & Jalankan `setupAllSheets` Duluan

1. Di Google Spreadsheet master tadi, klik **Extensions → Apps Script** *(atau buat project Apps Script terhubung ke Spreadsheet)*.
2. Aktifkan visibilitas manifest di **Project Settings (ikon roda gigi) → centang "Show 'appsscript.json' manifest file in editor"**, lalu salin isi `backend-gas/appsscript.json`.
3. Tambahkan seluruh file `.gs` berikut dari folder `backend-gas/` (gunakan tipe **Script**, salin persis namanya tanpa ekstensi `.gs`):
   - `Code` (`backend-gas/Code.gs`)
   - `Services_Auth` (`backend-gas/Services_Auth.gs`)
   - `Services_Audit` (`backend-gas/Services_Audit.gs`)
   - `Services_Admin` (`backend-gas/Services_Admin.gs`)
   - `Services_LaporDiri` (`backend-gas/Services_LaporDiri.gs`)
   - `Services_RPL` (`backend-gas/Services_RPL.gs`)
   - `Services_PraUKIN` (`backend-gas/Services_PraUKIN.gs`)
   - `Services_Verifikasi` (`backend-gas/Services_Verifikasi.gs`)
   - `Services_PembagianKelas` (`backend-gas/Services_PembagianKelas.gs`)
4. Buka **Project Settings → Script Properties → Add script property**, masukkan 4 properti wajib berikut:
   - `SPREADSHEET_ID` = `<ID Google Spreadsheet dari Tahap 1>`
   - `ROOT_DRIVE_FOLDER_ID` = `<ID Folder Google Drive dari Tahap 1>`
   - `GAS_API_SECRET` = `<string acak minimal 32 karakter, misalnya hasil generator hex/UUID>`
   - `TOKEN_SIGNING_SECRET` = `<string acak berbeda minimal 32 karakter untuk tanda tangan token sesi>`
5. **WAJIB DIJALANKAN DULUAN SEBELUM DEPLOY:**
   - Buka file `Code.gs` di editor Apps Script.
   - Pada toolbar atas, pilih fungsi **`setupAllSheets`** lalu klik **Run**.
   - Saat diminta izin OAuth Google (*Review permissions → Advanced → Go to ...*), berikan izin akses Google Sheets & Google Drive.
   - Pastikan muncul alert `"Setup Selesai"` dan cek di Google Spreadsheet Anda bahwa ke-10 sheet berikut telah terbentuk dalam kondisi **bersih tanpa data dummy**:
     1. `Data_Peserta`
     2. `Users_Staff` (otomatis terisi **1 akun Admin awal** saja: `ADM-01` — username `admin`, password `admin123`)
     3. `Modul_Config` (otomatis terisi 6 modul inti dalam status `Buka`)
     4. `System_Settings`
     5. `Data_Lapor_Diri` (70 kolom A–BR, kompatibel penuh dengan import 66 kolom A–BN)
     6. `Data_Verifikasi_Lapor_Diri`
     7. `Data_RPL`
     8. `Nilai_RPL`
     9. `Data_Pra_UKIN`
     10. `Log_Update`
   - *(Jika sebelumnya Anda pernah mengisi data dummy/uji coba di Spreadsheet, jalankan menu **⚙️ Portal PPG Master → 🧹 Kosongkan Semua Data (Sisakan 1 Admin)** di Spreadsheet untuk mereset seluruh sheet ke kondisi bersih siap live.)*
6. *(Opsional)* Lakukan **Test `doGet`** di editor Apps Script atau setelah deploy untuk memastikan tidak ada error sintaks.

---

## Tahap 3 — Deploy Google Apps Script Web App

1. Di editor Apps Script, klik **Deploy → New deployment**.
2. Pilih ikon roda gigi → **Web app**.
3. Isi konfigurasi **wajib persis seperti ini**:
   - **Description:** `Portal PPG API v2.0`
   - **Execute as:** **`Me`** (`USER_DEPLOYING` — agar user publik/peserta tidak perlu login Google saat mengunggah file ke Drive institusi)
   - **Who has access:** **`Anyone`** (`ANYONE_ANONYMOUS` — Cloudflare Worker tetap aman karena `doPost` wajib memeriksa `GAS_API_SECRET`)
4. Klik **Deploy**, lalu salin **Web app URL** (`https://script.google.com/macros/s/.../exec`).

> **Penting:** Setiap kali Anda mengubah kode `.gs` di Apps Script, selalu pilih **Deploy → Manage deployments → Edit (ikon pensil) → New version → Deploy** agar URL Web App tidak berubah dan perubahan langsung aktif!

---

## Tahap 4 — Deploy Frontend + Worker ke Cloudflare Workers

Pastikan di folder `portal-ppg-terintegrasi/` file `.env.production` sudah berisi `VITE_DATA_MODE=gas` (sudah tersedia). File ini otomatis aktif saat menjalankan `npm run build` (mode production), sedangkan `npm run dev` tetap memakai mode simulasi lokal (`mock`) untuk pengembangan.

### Opsi A — Deploy via Wrangler CLI (Direkomendasikan)

Jalankan perintah berikut secara berurutan di dalam folder `portal-ppg-terintegrasi/`:

```bash
# 1. Install dependencies
npm install

# 2. Login ke akun Cloudflare (jika belum login)
npx wrangler login

# 3. Simpan Secret GAS ke Cloudflare Worker (jalankan sekali di awal / saat rotasi secret)
npx wrangler secret put GAS_WEBAPP_URL
# -> Tempel URL Web App GAS: https://script.google.com/macros/s/.../exec

npx wrangler secret put GAS_API_SECRET
# -> Tempel nilai GAS_API_SECRET yang PERSIS SAMA dengan Script Property di GAS

# 4. Build production (otomatis membaca .env.production: VITE_DATA_MODE=gas) & deploy
npm run cf:deploy
```

### Opsi B — Hubungkan GitHub ke Cloudflare Workers & Pages

1. Push folder `portal-ppg-terintegrasi/` ke repositori GitHub.
2. Di **Cloudflare Dashboard → Workers & Pages → Create**:
   - Root directory: `portal-ppg-terintegrasi` (jika repo berisi folder induk)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
3. Di menu **Settings → Variables and Secrets** Worker/Pages Anda:
   - Tambahkan Build/Environment Variable: `VITE_DATA_MODE` = `gas`
   - Tambahkan **Secrets**:
     - `GAS_WEBAPP_URL` = URL Web App Apps Script
     - `GAS_API_SECRET` = Secret yang sama persis dengan GAS Script Properties
4. Trigger **Retry deployment** agar build terbaru memakai variabel tersebut.

---

## Tahap 5 — Verifikasi Pasca-Deploy & Urutan Pengisian Data Awal

1. Cek endpoint kesehatan Worker di browser:
   `https://<domain-anda>.workers.dev/api/health`
   Pastikan respons JSON menampilkan:
   ```json
   { "ok": true, "gasConfigured": true, "timestamp": "..." }
   ```
   *(Jika `gasConfigured: false`, ulangi langkah `wrangler secret put`.)*
2. Buka portal `https://<domain-anda>.workers.dev/`, klik tombol **Login Staf / Admin**:
   - Login Admin bawaan: username **`admin`** / password **`admin123`**.
   - Buka menu **Staf & Verifikator → Ubah Username & Password Admin** untuk segera mengganti username dan password Admin, lalu buat akun **Wali Kelas / Verifikator / Penilai RPL** sesuai kebutuhan.
3. **Urutan pengisian data operasional dari Admin:**
   1. **Master Data Peserta:** Buka **Manajemen Peserta → Pusat Template Excel & Plotting → 1. DB Peserta**, unduh `Template_Master_Database_Peserta.xlsx`, isi data peserta awal, lalu upload & simpan (`admin.importPesertaBatch`).
   2. **Import / Pengisian Lapor Diri:** Jika sudah ada data rekap Lapor Diri sebelumnya, buka **Admin Lapor Diri → Template & Import Lapor Diri (.xlsx)** (format 66 kolom A–BN persis Excel Lapor Diri), uji tautan Drive via pop-up, lalu upload & simpan (`admin.importLaporDiriBatch`).
   3. **Plotting Petugas & Pembagian Kelas:** Gunakan tab terpisah **3. Kelas**, **4. Linieritas**, **5. RPL**, **6. Pra UKIN** untuk memplot kelas, Wali Kelas, Verifikator Linieritas, Penilai RPL, dan Penilai Pra UKIN khusus peserta **Aktif**.
   4. **Pengaturan & Tema:** Sesuaikan nama batch, logo & favicon kustom, warna tema, dan status buka/tutup modul atau countdown penutupan portal di **Pengaturan & Tema** serta **Manajemen Modul**.
