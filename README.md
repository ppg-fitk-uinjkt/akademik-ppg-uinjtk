# Portal PPG Terintegrasi — LPTK UIN Syarif Hidayatullah Jakarta

Aplikasi web terintegrasi yang mengonsolidasikan 4 modul Google Apps Script (`Dashboard`, `Lapor Diri`, `RPL`, `Pra UKIN`) menjadi satu platform React.js (`.jsx`) dengan Tailwind CSS v3, Framer Motion, dan Lucide Icons, lengkap dengan:

- **SSO Terpusat & Status Aktif/Non-Aktif Peserta** (perubahan status wajib Catatan + Upload Bukti ke Google Drive).
- **3 Peran Pengguna (RBAC):** Peserta (`user`), Wali Kelas (`wali_kelas`), dan Admin (`admin`).
- **Admin Control Center & Bypass Preview:** Admin dapat melihat seluruh progres peserta dan membuka **Bypass Preview ("Lihat Sebagai Peserta")** tanpa memerlukan NIK peserta.
- **Manajemen Modul Dinamis:** Aktif/nonaktifkan modul (`Buka`/`Tutup`), atur visibilitas, dan tambah menu/modul baru tanpa deploy ulang kode.
- **Backend Apps Script Tertanam:** Endpoint GAS disimpan di Cloudflare Worker Secrets (`GAS_WEBAPP_URL` & `GAS_API_SECRET`), bukan diinput Admin di frontend.
- **Audit Trail (`Log_Update`):** Seluruh pembaruan data otomatis tercatat pada sheet terpisah (`Log_Update`).

---

## 1. Preview Lokal (Langsung Jalan dengan Data Simulasi)

```bash
cd portal-ppg-terintegrasi
npm install
npm run dev
```

Buka URL lokal yang muncul (default `http://localhost:5173`).  
Pada halaman login tersedia tombol **Quick Fill — Preview Lokal** untuk mencoba semua peran:
- **Peserta Aktif (Sudah Isi):** `91000090111440` / NIK `3201011205920001`
- **Peserta Baru (Belum Isi):** `91000090111441` / NIK `3201015408940002`
- **Peserta Non-Aktif (Terkunci + Catatan & Bukti):** `91000090111442` / NIK `3201010303900003`
- **Wali Kelas PAI-A:** `wali_paia` / `wali123`
- **Admin PPG:** `admin` / `admin123`

---

## 2. Setup Backend Google Apps Script Tertanam

1. Buat **1 Google Spreadsheet Master** baru & **1 Folder Google Drive Root**.
2. Buka **Extensions → Apps Script**, salin seluruh file di folder `backend-gas/` (`appsscript.json`, `Code.gs`, `Services_Audit.gs`, `Services_Auth.gs`, `Services_LaporDiri.gs`, `Services_RPL.gs`, `Services_PraUKIN.gs`, `Services_Admin.gs`).
3. Buka **Project Settings → Script Properties**, tambahkan:
   - `SPREADSHEET_ID` = ID Google Spreadsheet Master
   - `ROOT_DRIVE_FOLDER_ID` = ID Folder Google Drive Root
   - `GAS_API_SECRET` = string acak rahasia (min 32 karakter)
   - `TOKEN_SIGNING_SECRET` = string acak rahasia untuk tanda tangan sesi SSO
4. Jalankan fungsi `setupAllSheets()` sekali dari menu **⚙️ Portal PPG Master** di Spreadsheet untuk membuat seluruh sheet (`Data_Peserta`, `Users_Staff`, `Modul_Config`, `System_Settings`, `Data_Lapor_Diri`, `Data_RPL`, `Data_Pra_UKIN`, `Log_Update`).
5. **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Salin URL Web App (`https://script.google.com/macros/s/.../exec`).

---

## 3. Deploy ke GitHub & Cloudflare Workers

1. Push folder `portal-ppg-terintegrasi/` ke repositori GitHub Anda.
2. Pada **Cloudflare Dashboard → Workers & Pages** (atau via Wrangler CLI):
   - Set Environment Variables / Secrets:
     - `VITE_DATA_MODE=gas` (build var)
     - `GAS_WEBAPP_URL` (secret — URL Web App GAS)
     - `GAS_API_SECRET` (secret — harus sama dengan Script Property `GAS_API_SECRET`)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
