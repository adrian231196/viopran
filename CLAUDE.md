# Catatan proyek untuk Claude Code — viopran.com (PT Nuri Vira Pratama)

## Aturan utama
- **Selalu balas dalam Bahasa Indonesia** (pemilik proyek: Adrian, tidak nyaman dengan jawaban berbahasa Inggris).
- Jangan pernah menaruh password, token, atau kunci rahasia di kode (repo ini publik & tayang di viopran.com).
- Pembukuan hanya satu: pendapatan non-PPN tetap dicatat, jangan buat fitur "dua buku" / menyembunyikan pendapatan.
- Setelah selesai mengubah, jelaskan singkat apa yang berubah dan apa yang harus dilakukan pemilik (misalnya memperbarui Apps Script).

## Cara rilis
- Website di-hosting **GitHub Pages** (domain di `CNAME`). Setiap push ke `main` otomatis tayang ±1 menit.
- File di `apps-script/` hanya **salinan** kode server. Server sebenarnya ada di Google Apps Script, project "Portal PT Nuri".
  Setelah mengubah file `.gs`: salin isinya ke editor Apps Script → **Terapkan → Kelola deployment → pensil → Versi: Versi baru → Terapkan**.
  **Jangan** pilih "Deployment baru" (URL API di `config.js` akan berubah dan portal/aplikasi putus).

## Susunan file
- `index.html` — website perusahaan + **portal keuangan** (`#portal`). Satu file: React 18 UMD + Babel standalone (JSX dikompilasi di browser) + Tailwind CDN + html2pdf. Kode ada di `<script type="text/babel">`.
- `config.js` — `API_URL` (Web App Apps Script). Dikosongkan = mode lokal (data hanya di browser, untuk uji coba).
- `app/` — aplikasi HP **NVP Operasional** (PWA, viopran.com/app) untuk Teknisi, Manager Operasional, Direktur.
  `app/app.js` adalah hasil build yang sudah dipadatkan (minified). **Kode sumbernya tidak ada di repo.** Bila aplikasi perlu diubah,
  buat ulang dulu kode sumber yang mudah dibaca (mis. `app-src/app.jsx` + skrip build Babel/terser/Tailwind) dari `app.js`, lalu simpan di repo.
  `app/sw.js` memakai `const VERSI` untuk nama cache — ganti nilainya setiap rilis agar HP memasang versi baru otomatis.
- `apps-script/Code.gs` (doGet & penyimpanan Drive), `apps-script/Api.gs` (login, hak akses menu, simpan/muat data portal, Bot WhatsApp),
  `apps-script/OpsApi.gs` (semua action `ops…` untuk aplikasi HP: tugas, laporan kerja, pengajuan gaji/pembayaran, kas keluar, notifikasi push & WhatsApp).

## Data portal (file Drive `NVP_Finance_Data.json`)
- Kunci: `penawaran, invoices, expenses, suratJalan, kwitansi, bast, assets, cashTx, ledger, stok`.
- Menambah jenis data/menu baru harus diselaraskan di tiga tempat:
  1. `index.html`: `MENU_DEF`, state React, `applyLoadedData`, `normalizeDb`, `dataToSave`, backup/pulihkan.
  2. `apps-script/Api.gs`: `NVP_MENUS`, `NVP_DATA_KEYS`, `NVP_MENU_DATA` (hak baca/tulis per menu untuk akun staff).
  3. Admin memperbarui Apps Script (Versi baru).
- Mesin pembukuan ada di antara `//LEDGER-START` dan `//LEDGER-END` di `index.html` (fungsi murni, SAK EMKM basis akrual; PPN 12% × DPP nilai lain 11/12; PPh dipungut/dipotong pembeli; HPP & stok rata-rata).
- Nomor dokumen bersifat **permanen** (tidak dinomori ulang saat ada yang dihapus). Format: `0001/INV-PPN/NVP/APK-SERT/2026`; BAST: `001/NVP/APK/APAR/BAST/2026`.
- Surat jalan, kwitansi, dan BAST dibuat dari invoice (terhubung lewat field `invoiceId`).
- Pengeluaran yang berasal dari aplikasi HP (`sumber: 'NVP Operasional'`) dikunci di portal; hanya bisa diubah/dihapus lewat aplikasi.

## Aplikasi HP (data Drive `NVP_Operasional_Data.json`)
- Peran: `teknisi`, `manager`, `direktur` (akun dibuat admin di portal → menu Pengguna).
- Bisa offline: perubahan disimpan di IndexedDB HP lalu dikirim lewat `opsSync`.
- Bot WhatsApp memakai Fonnte; token disimpan di Script Properties (`NVP_WA`), bukan di kode.

## Saran sebelum mengubah
- Uji perubahan portal dengan membuka `index.html` lewat server lokal (mis. `python3 -m http.server`) dan `API_URL` kosong (mode lokal) — data uji tidak menyentuh data asli.
- Untuk `.gs`, periksa sintaks dengan `node -e "new Function(require('fs').readFileSync('apps-script/Api.gs','utf8'))"`. Apps Script tidak menerima literal BigInt `0n` — pakai `BigInt(0)`.
