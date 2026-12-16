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
- `app/` — aplikasi HP **NVP Operasional** (PWA, viopran.com/app) untuk Administration, Operation, Teknisi, Direktur.
  `app/app.js` dan `app/styles.css` adalah **hasil build** — jangan diedit langsung. Kode sumber: **`app-src/app.jsx`** (React 18 UMD, Tailwind 3).
  Setelah mengubah `app-src/app.jsx`: `cd app-src && npm install` (sekali), lalu `bash app-src/build.sh` → menulis `app/app.js`, `app/styles.css`,
  dan mengganti `const VERSI` di `app/sw.js` (nama cache) agar HP memasang versi baru otomatis.
- `apps-script/Code.gs` (doGet & penyimpanan Drive), `apps-script/Api.gs` (login, hak akses menu, simpan/muat data portal, Bot WhatsApp),
  `apps-script/OpsApi.gs` (semua action `ops…` untuk aplikasi HP: tugas, laporan kerja, pengajuan gaji/pembayaran, kas keluar, notifikasi push & WhatsApp).

## Data portal (file Drive `NVP_Finance_Data.json`)
- Kunci: `penawaran, invoices, expenses, suratJalan, kwitansi, bast, spj, kopSurat, assets, cashTx, ledger, stok, hargaPaten`.
- Menambah jenis data/menu baru harus diselaraskan di tiga tempat:
  1. `index.html`: `MENU_DEF`, state React, `applyLoadedData`, `normalizeDb`, `dataToSave`, backup/pulihkan.
  2. `apps-script/Api.gs`: `NVP_MENUS`, `NVP_DATA_KEYS`, `NVP_MENU_DATA` (hak baca/tulis per menu untuk akun staff).
  3. Admin memperbarui Apps Script (Versi baru).
- Mesin pembukuan ada di antara `//LEDGER-START` dan `//LEDGER-END` di `index.html` (fungsi murni, SAK EMKM basis akrual; PPN 12% × DPP nilai lain 11/12; PPh dipungut/dipotong pembeli; HPP & stok rata-rata).
- Nomor dokumen bersifat **permanen** (tidak dinomori ulang saat ada yang dihapus). Format: `0001/INV-PPN/NVP/APK-SERT/2026`; BAST: `001/NVP/APK/APAR/BAST/2026`.
- Surat jalan, kwitansi, dan BAST dibuat dari invoice (terhubung lewat field `invoiceId`).
- SPJ (`spj`) dibuat dari penawaran (`penawaranId`): 6 surat berurutan (permintaan penawaran, negosiasi, SPK, pemesanan + lampiran, pemeriksaan, BAST). Kop unggahan disimpan di `kopSurat` (gambar JPEG terkompres) dan dirujuk lewat `kopId`; kop yang tidak dipakai SPJ mana pun dibuang otomatis saat simpan/hapus. Cetak/PDF memakai kertas F4 (215×330 mm) kecuali dipilih A4.
- Paket SPJ (unduh dari menu SPJ) berurutan: permintaan penawaran, penawaran (`penawaranId`), negosiasi, SPK, pemesanan+lampiran, pemeriksaan, BAST SPJ, invoice (`invoiceId`), kwitansi & surat jalan (ikut `invoiceId`), faktur pajak, BAST menu (`bastId`, kosong = ikut invoice). Faktur pajak diunggah sebagai gambar per halaman ke folder Drive "NVP Berkas Portal" (action `berkasSimpan/berkasAmbil/berkasHapus` di Api.gs); data SPJ hanya menyimpan `fileId`.
- Form invoice bisa diisi dari gambar/PDF pesanan SIPLah / e-Katalog: action `bacaGambar` (Api.gs) memanggil AI Google Gemini; API key di Properti skrip `NVP_GEMINI_KEY` (opsional `NVP_GEMINI_MODEL`). Harga di invoice = DPP; potongan PPh diatur agar "diterima di rekening" sama dengan nominal bersih di gambar (`bacaanKeInvoice` di index.html).
- Akun portal `marketing`: hanya menu Penawaran, hanya penawaran miliknya (`dibuatOleh`). Barang & harga wajib dari `hargaPaten` (`{id, nama, satuan, rendah, menengah, tinggi}`, harga sebelum PPN, diisi admin lewat tombol "Daftar Harga"); item penawaran menyimpan `patenId` + `tingkat`. Server (`nvpSimpanMarketing_` di Api.gs) menetapkan harga, nilai PPN, dan nomor penawaran marketing; barang lama tetap memakai harga saat dibuat. Admin & staff bebas mengetik harga.
- Simpan memakai versi data (`base`/`ver`, MD5). Bila `KONFLIK`, portal menggabungkan per baris (`gabungDaftar`): baris yang diubah di tab ini menang, baris pengguna lain tetap, nomor bentrok diberi nomor berikutnya.
- Pengeluaran yang berasal dari aplikasi HP (`sumber: 'NVP Operasional'`) dikunci di portal; hanya bisa diubah/dihapus lewat aplikasi.

## Aplikasi HP (data Drive `NVP_Operasional_Data.json`)
- Peran (kode → nama tampil): `manager` → **Administration**, `operation` → **Operation**, `teknisi` → Teknisi, `direktur` → Direktur.
  Akun dibuat admin di portal → menu Pengguna. Kode `manager` sengaja dipertahankan agar akun & data lama tetap berjalan.
- Tugas (`tugas`) punya `jenis`: `pemeriksaan` (tabel per unit `units`) atau `refilling`/`pengadaan` (rencana `rows`, hasil teknisi `hasil {tgl, rows, foto, catatan}`).
- Alur status tugas: `cek_ops` (dibuat Administration, dicek Operation) → `baru` (teknisi ditunjuk Operation) → `dikerjakan` → `cek_hasil`
  (hasil dicek Operation) → `diteruskan` (diperiksa Administration) → `selesai`. Dikembalikan: `cek_hasil`→`dikerjakan`, `diteruskan`→`cek_hasil`.
  Aturan transisi di `OPS_TRANSISI_TUGAS` (OpsApi.gs). Bila belum ada akun Operation, Administration mengambil langkah Operation dan hasil teknisi langsung `diteruskan`.
  Administration & Direktur memantau seluruh alur (Beranda “Pantau alur tugas” + “Alur tugas” di detail).
- Laporan kerja on job teknisi (`pekerjaan`, tombol Lapor Kerja) tetap terpisah dari tugas.
- Bisa offline: perubahan disimpan di IndexedDB HP lalu dikirim lewat `opsSync`.
- Bot WhatsApp memakai Fonnte; token disimpan di Script Properties (`NVP_WA`), bukan di kode.

## Saran sebelum mengubah
- Uji perubahan portal dengan membuka `index.html` lewat server lokal (mis. `python3 -m http.server`) dan `API_URL` kosong (mode lokal) — data uji tidak menyentuh data asli.
- Untuk `.gs`, periksa sintaks dengan `node -e "new Function(require('fs').readFileSync('apps-script/Api.gs','utf8'))"`. Apps Script tidak menerima literal BigInt `0n` — pakai `BigInt(0)`.
