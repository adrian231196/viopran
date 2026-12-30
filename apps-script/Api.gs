/**
 * =====================================================================
 *  API untuk website PT Nuri Vira Pratama yang di-hosting di GitHub Pages
 * =====================================================================
 *  Dipakai bersama Code.gs di project Apps Script yang sama ("Portal PT Nuri").
 *
 *  - File data di Google Drive tetap sama (NVP_Finance_Data.json).
 *  - File ini hanya berisi doPost; doGet ada di Code.gs.
 *  - Login dicek di server; password disimpan sebagai hash di Script Properties,
 *    TIDAK ada di kode GitHub.
 *  - Sebelum menyimpan, data lama dicadangkan 1x per hari ke folder Drive
 *    "NVP Backup".
 *
 *  AKUN & HAK AKSES
 *  - Admin mengelola akun dari portal: menu "Pengguna" (tambah akun, atur menu
 *    yang boleh dibuka, reset password, hapus akun).
 *  - Role 'admin' : semua menu + kelola pengguna + backup/pulihkan.
 *  - Role 'staff' : hanya menu yang dicentang admin. Server hanya mengirim data
 *    yang dibutuhkan menu tersebut, dan hanya menerima perubahan pada data yang
 *    boleh diubah — data lain dipertahankan apa adanya.
 *
 *  APLIKASI NVP OPERASIONAL (viopran.com/app)
 *  - Akun peran Teknisi / Operation / Administration / Direktur dibuat di menu Pengguna
 *    yang sama, khusus untuk aplikasi (tidak bisa masuk portal keuangan).
 *  - Semua action "ops..." ditangani OpsApi.gs.
 *
 *  BOT WHATSAPP (Fonnte)
 *  - Token Fonnte diisi admin di portal: menu Pengguna → Bot WhatsApp
 *    (disimpan di Script Properties, tidak pernah dikirim balik ke browser).
 *  - Nomor WA tiap akun diisi di form akun. Setiap notifikasi aplikasi juga
 *    dikirim ke WA penerimanya.
 *
 *  LUPA PASSWORD ADMIN?
 *   Isi password di setupNvpUsers() lalu Run sekali. Akun lain (dan menu yang
 *   sudah diatur) tidak berubah. Setelah itu kembalikan teks GANTI-PASSWORD-...
 *
 *  Setiap mengubah file ini: Terapkan > Kelola deployment > (pilih deployment
 *  yang URL-nya ada di config.js) > Edit > Versi: Versi baru > Terapkan.
 */

var NVP_TIMEZONE = 'Asia/Jakarta';
var NVP_ROLES = ['admin', 'staff', 'marketing', 'teknisi', 'operation', 'manager', 'direktur'];   // 'manager' tampil sebagai Administration
// marketing: hanya membuat penawaran miliknya sendiri, harga barang wajib dari Daftar Harga Paten (dibuat admin)
var NVP_ROLES_APLIKASI = ['teknisi', 'operation', 'manager', 'direktur'];
var NVP_BACKUP_FOLDER = 'NVP Backup';

// ---- Daftar menu & data yang dipakai tiap menu (harus sama dengan index.html)
var NVP_MENUS = ['kalender', 'penawaran', 'invoice', 'suratjalan', 'kwitansi', 'bast', 'spj', 'pengeluaran', 'stok', 'labarugi', 'neraca', 'pajak', 'bukubesar', 'datakeu'];
var NVP_STAFF_DEFAULT = ['kalender', 'penawaran', 'invoice', 'suratjalan', 'kwitansi', 'pengeluaran'];
var NVP_DATA_KEYS = ['penawaran', 'invoices', 'expenses', 'suratJalan', 'kwitansi', 'bast', 'spj', 'kopSurat', 'assets', 'cashTx', 'ledger', 'stok', 'hargaPaten', 'tutupBuku', 'dividen'];   // tutupBuku & dividen hanya diubah admin
var NVP_LAPORAN_READ = ['invoices', 'expenses', 'assets', 'cashTx', 'ledger', 'stok', 'dividen'];
var NVP_MENU_DATA = {
  kalender:    { read: ['invoices'],                           write: [] },
  penawaran:   { read: ['penawaran', 'hargaPaten'],            write: ['penawaran'] },   // hargaPaten hanya diubah admin
  invoice:     { read: ['invoices', 'suratJalan', 'kwitansi', 'stok'], write: ['invoices', 'suratJalan', 'kwitansi'] }, // SJ & kwitansi otomatis
  suratjalan:  { read: ['suratJalan'],                         write: ['suratJalan'] },
  kwitansi:    { read: ['kwitansi'],                           write: ['kwitansi'] },
  bast:        { read: ['bast', 'invoices'],                   write: ['bast'] },   // Berita Acara Serah Terima (isi dari invoice)
  spj:         { read: ['spj', 'kopSurat', 'penawaran', 'bast', 'invoices', 'kwitansi', 'suratJalan'], write: ['spj', 'kopSurat'] }, // SPJ: surat dari penawaran + kop; paket ikut invoice, kwitansi, surat jalan, BAST
  pengeluaran: { read: ['expenses', 'stok'],                   write: ['expenses'] },
  stok:        { read: ['stok', 'invoices', 'expenses', 'assets', 'cashTx', 'ledger'], write: ['stok'] },
  labarugi:    { read: NVP_LAPORAN_READ,                       write: [] },
  neraca:      { read: NVP_LAPORAN_READ,                       write: [] },
  pajak:       { read: NVP_LAPORAN_READ,                       write: [] },
  bukubesar:   { read: NVP_LAPORAN_READ,                       write: [] },
  datakeu:     { read: NVP_LAPORAN_READ,                       write: ['ledger', 'assets', 'cashTx', 'invoices'] }
};

/**
 * Darurat / pertama kali: isi password lalu Run SEKALI.
 * Hanya akun yang password-nya diisi yang diperbarui; akun lain tetap.
 */
function setupNvpUsers() {
  var users = [
    { username: 'admin', password: 'GANTI-PASSWORD-ADMIN', name: 'Administrator', role: 'admin' },
    { username: 'staff', password: 'GANTI-PASSWORD-STAFF', name: 'Staff Finance', role: 'staff' }
  ];
  var list = nvpLoadUsers_(true);
  var changed = [];
  users.forEach(function (u) {
    if (!u.password || u.password.indexOf('GANTI-') === 0) return; // dilewati
    nvpCheckPassword_(u.password);
    var i = nvpFindUser_(list, u.username);
    var rec = i >= 0 ? list[i] : { username: u.username, menus: u.role === 'admin' ? [] : NVP_STAFF_DEFAULT.slice() };
    rec.hash = nvpHash_(u.password);
    rec.name = rec.name || u.name;
    rec.initial = String(rec.name || u.username).charAt(0).toUpperCase();
    rec.role = u.role === 'admin' ? 'admin' : (rec.role || 'staff');
    if (i >= 0) list[i] = rec; else list.push(rec);
    changed.push(u.username);
  });
  if (!changed.length) throw new Error('Ganti minimal satu password GANTI-PASSWORD-... terlebih dahulu.');
  nvpSaveUsers_(list);
  Logger.log('Akun portal tersimpan: ' + changed.join(', '));
}

/** Endpoint API. Body (text/plain JSON): { action, username, password, ... } */
function doPost(e) {
  var out;
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (String(body.action || '').indexOf('ops') === 0) return nvpJson_(opsHandle_(body));
    var user = nvpAuth_(body.username, body.password);
    if (!user) return nvpJson_({ ok: false, error: 'AUTH' });
    if (NVP_ROLES_APLIKASI.indexOf(user.role) >= 0) return nvpJson_({ ok: false, error: 'AKUN_APLIKASI' });
    var access = nvpAccess_(user);

    if (body.action === 'load') {
      var raw = loadDataFromDrive_() || null;
      out = { ok: true, user: user, data: nvpTampilan_(raw, user, access), ver: nvpVersi_(raw) };

    } else if (body.action === 'save') {
      if (!body.data || typeof body.data !== 'object') return nvpJson_({ ok: false, error: 'DATA_TIDAK_VALID' });
      out = nvpWithLock_(function () {
        var current = loadDataFromDrive_();
        var ver = nvpVersi_(current);
        // Cegah data tertimpa tab / perangkat lain yang datanya sudah usang:
        // portal mengirim versi data yang terakhir dimuatnya (base). Bila berbeda, kirim data terbaru untuk digabung.
        if (current && !body.base) return { ok: false, error: 'PORTAL_LAMA' };
        if (current && body.base !== ver) return { ok: false, error: 'KONFLIK', ver: ver, data: nvpTampilan_(current, user, access) };
        // Hanya kunci yang dikirim & boleh diubah yang diganti; kunci lain tetap (tidak terhapus bila tidak dikirim)
        var data = user.role === 'marketing'
          ? nvpSimpanMarketing_(body.data, current, user.username)
          : nvpMergeWrite_(body.data, current, access.write);
        data = opsJagaPengeluaran_(data, current); // pengeluaran dari aplikasi tidak ikut terhapus/terubah
        var jagaTutup = nvpJagaTutupBuku_(data, current);   // data tahun yang sudah tutup buku tidak boleh berubah
        data = jagaTutup.data;
        nvpDailyBackup_();
        var json = JSON.stringify(data);
        saveDataToDrive_(json);
        var hasil = { ok: true, savedAt: new Date().toISOString(), ver: nvpVersi_(json) };
        if (user.role === 'marketing') hasil.data = nvpTampilan_(json, user, access); // nomor & harga ditetapkan server
        if (jagaTutup.dilanggar) { hasil.tutupBukuDitolak = jagaTutup.dilanggar; hasil.data = nvpTampilan_(json, user, access); }
        return hasil;
      });

    } else if (body.action === 'cadanganDaftar' || body.action === 'cadanganAmbil') {
      // Cadangan harian otomatis di folder Drive "NVP Backup" — hanya admin
      if (user.role !== 'admin') return nvpJson_({ ok: false, error: 'TIDAK_DIIZINKAN' });
      out = body.action === 'cadanganDaftar' ? { ok: true, daftar: nvpCadanganDaftar_() } : { ok: true, data: nvpCadanganAmbil_(body.fileId) };

    } else if (body.action === 'changePassword') {
      nvpCheckPassword_(body.newPassword);
      nvpWithLock_(function () {
        var list = nvpLoadUsers_();
        var i = nvpFindUser_(list, user.username);
        list[i].hash = nvpHash_(body.newPassword);
        nvpSaveUsers_(list);
      });
      out = { ok: true };

    } else if (body.action === 'listUsers' || body.action === 'saveUser' || body.action === 'deleteUser') {
      if (user.role !== 'admin') return nvpJson_({ ok: false, error: 'TIDAK_DIIZINKAN' });
      if (body.action === 'saveUser') nvpWithLock_(function () { nvpSaveUserAction_(body.user, !!body.isNew, user.username); });
      if (body.action === 'deleteUser') nvpWithLock_(function () { nvpDeleteUserAction_(body.target, user.username); });
      out = { ok: true, users: nvpLoadUsers_().map(nvpPublicUser_) };

    } else if (body.action === 'waGet' || body.action === 'waSave' || body.action === 'waTest') {
      // Bot WhatsApp (Fonnte) untuk notifikasi aplikasi — hanya admin
      if (user.role !== 'admin') return nvpJson_({ ok: false, error: 'TIDAK_DIIZINKAN' });
      if (body.action === 'waSave') nvpWithLock_(function () { opsWaSimpan_(body.wa || {}); });
      if (body.action === 'waTest') {
        var hasil = opsWaKirim_([{ to: nvpNormWa_(body.target), text: '*Pesan uji Bot WhatsApp*\nJika pesan ini masuk, notifikasi aplikasi NVP Operasional sudah tersambung ke WhatsApp.\n\n_Pesan otomatis PT Nuri Vira Pratama_' }], true);
        out = { ok: hasil.terkirim > 0, error: hasil.terkirim > 0 ? '' : ('Gagal mengirim: ' + (hasil.alasan || 'bot belum aktif / token kosong')), wa: opsWaInfo_() };
      } else out = { ok: true, wa: opsWaInfo_() };

    } else if (body.action === 'berkasSimpan' || body.action === 'berkasAmbil' || body.action === 'berkasHapus') {
      // Lampiran SPJ (faktur pajak) disimpan sebagai berkas di Drive, bukan di dalam data portal
      if (user.role !== 'admin' && (user.menus || []).indexOf('spj') < 0) return nvpJson_({ ok: false, error: 'TIDAK_DIIZINKAN' });
      if (body.action === 'berkasSimpan') out = { ok: true, fileId: nvpBerkasSimpan_(body.data, body.nama) };
      else if (body.action === 'berkasAmbil') out = { ok: true, data: nvpBerkasAmbil_(body.fileId) };
      else { nvpBerkasHapus_(body.fileIds); out = { ok: true }; }

    } else if (body.action === 'bacaGambar') {
      // Baca rincian pesanan (SIPLah / e-Katalog) dari gambar dengan AI Gemini untuk mengisi form invoice
      if (user.role !== 'admin' && (user.menus || []).indexOf('invoice') < 0) return nvpJson_({ ok: false, error: 'TIDAK_DIIZINKAN' });
      out = { ok: true, data: nvpBacaGambar_(body.gambar) };

    } else {
      out = { ok: false, error: 'ACTION_TIDAK_DIKENAL' };
    }
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return nvpJson_(out);
}

// ---------------------------------------------------------------------
// Berkas lampiran portal (faktur pajak SPJ) — folder Drive "NVP Berkas Portal"
// ---------------------------------------------------------------------
var NVP_BERKAS_FOLDER = 'NVP Berkas Portal';
function nvpBerkasFolder_() {
  var it = DriveApp.getFoldersByName(NVP_BERKAS_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(NVP_BERKAS_FOLDER);
}
function nvpBerkasSimpan_(dataUrl, nama) {
  var m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(dataUrl || ''));
  if (!m) throw new Error('Berkas harus berupa gambar.');
  var bytes = Utilities.base64Decode(m[2]);
  if (bytes.length > 4 * 1024 * 1024) throw new Error('Berkas terlalu besar (maks. 4 MB per halaman).');
  var n = String(nama || 'berkas.jpg').replace(/[^\w.\-]+/g, '-').slice(0, 80) || 'berkas.jpg';
  return nvpBerkasFolder_().createFile(Utilities.newBlob(bytes, m[1], n)).getId();
}
/** Hanya berkas di folder lampiran portal yang boleh dibaca / dibuang. */
function nvpBerkasDiFolder_(fileId) {
  var f = DriveApp.getFileById(String(fileId || ''));
  var folderId = nvpBerkasFolder_().getId();
  var p = f.getParents();
  while (p.hasNext()) if (p.next().getId() === folderId) return f;
  throw new Error('Berkas tidak ditemukan.');
}
function nvpBerkasAmbil_(fileId) {
  var b = nvpBerkasDiFolder_(fileId).getBlob();
  return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
}
function nvpBerkasHapus_(ids) {
  (ids || []).slice(0, 20).forEach(function (id) { try { nvpBerkasDiFolder_(id).setTrashed(true); } catch (e) {} });
}

// ---------------------------------------------------------------------
// Baca gambar pesanan (SIPLah / e-Katalog) dengan AI Google Gemini → rincian untuk invoice.
// API key disimpan di Properti skrip NVP_GEMINI_KEY (bukan di kode). Opsional: NVP_GEMINI_MODEL.
// Gambar hanya dikirim ke Gemini untuk dibaca, tidak disimpan di Drive.
// ---------------------------------------------------------------------
// Urutan pilihan model (yang tidak tersedia di akun dilewati tanpa mengirim gambar — daftar model dicek dulu & disimpan 6 jam)
// Kuota gratis tiap model terpisah (mis. Flash ±20/hari, Flash-Lite ±500/hari, Gemma ±14.400/hari): bila satu model kuotanya habis (429),
// model itu dilewati sampai kuotanya pulih dan model berikutnya langsung dicoba.
var NVP_GEMINI_MODELS = ['gemini-flash-latest'];   // lalu model "flash" terbaru (non-lite), lalu flash-lite, lalu Gemma, terakhir cadangan di bawah
var NVP_GEMINI_CADANGAN = ['gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemma-3-27b-it'];
var NVP_GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/';
var NVP_BACA_PROMPT = [
  'Anda membaca tangkapan layar / foto / PDF dokumen pesanan pengadaan (umumnya SIPLah atau e-Katalog) milik penyedia PT Nuri Vira Pratama,',
  'untuk dibuatkan invoice. Kembalikan HANYA JSON dengan bentuk persis berikut:',
  '{"pembeli": "", "tanggal": "YYYY-MM-DD", "nomorPesanan": "", "items": [{"nama": "", "qty": 0, "hargaSatuan": 0, "jumlah": 0}],',
  ' "ongkir": 0, "subtotal": 0, "ppn": 0, "pph": 0, "potonganLain": 0, "total": 0, "diterimaBersih": 0,',
  ' "hargaTermasukPpn": false, "ppnDipungutPembeli": false, "catatan": ""}',
  'Aturan:',
  '- Semua nominal rupiah ditulis sebagai bilangan bulat tanpa "Rp", titik, atau koma. qty berupa angka.',
  '- pembeli = nama sekolah / instansi / perusahaan pembeli. tanggal = tanggal pesanan (kosongkan jika tidak ada).',
  '- items hanya barang/jasa yang dibeli, tulis nama produk selengkap yang tertulis (termasuk ukuran, mis. "APAR Powder 3 kg").',
  '  Jangan masukkan ongkos kirim, pajak, atau potongan sebagai item.',
  '- hargaSatuan & jumlah = angka persis seperti tertulis di dokumen.',
  '- ppn = nilai PPN; pph = nilai PPh yang dipotong (mis. PPh 22 1,5%); potonganLain = potongan lain selain pajak.',
  '- total = total nilai pesanan / tagihan sebelum potongan pajak.',
  '- diterimaBersih = nominal bersih yang diterima penyedia setelah potongan pajak (di SIPLah biasanya "Total diterima penyedia",',
  '  "Dana yang diterima", "Nilai bersih", atau "Total transfer ke penyedia"). Isi 0 jika tidak tertulis.',
  '- hargaTermasukPpn = true jika harga barang yang tertulis sudah termasuk PPN.',
  '- ppnDipungutPembeli = true jika PPN dipungut/dipotong oleh pembeli (bendahara) sehingga tidak dibayarkan ke penyedia.',
  '- Jangan menebak angka yang tidak terbaca; isi 0 atau "". catatan = hal penting lain secara singkat (boleh kosong).'
].join('\n');

function nvpCache_() { try { return CacheService.getScriptCache(); } catch (e) { return null; } }

/** Nama model Gemini yang benar-benar tersedia untuk API key ini (disimpan 6 jam). null = tidak bisa dicek. */
function nvpGeminiTersedia_(key) {
  var cache = nvpCache_(), c = cache && cache.get('NVP_GEMINI_DAFTAR');
  if (c) { try { return JSON.parse(c); } catch (e) {} }
  var res = UrlFetchApp.fetch(NVP_GEMINI_API + 'models?pageSize=1000', { method: 'get', headers: { 'x-goog-api-key': key }, muteHttpExceptions: true });
  var code = res.getResponseCode(), teks = res.getContentText() || '';
  if ((code === 400 || code === 401 || code === 403) && /API[ _]?key/i.test(teks)) throw new Error('API key Gemini ditolak (salah atau belum aktif). Periksa NVP_GEMINI_KEY di Properti skrip.');
  if (code !== 200) return null;
  var daftar = [];
  try {
    (JSON.parse(teks).models || []).forEach(function (m) {
      if (m && m.name && (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0) daftar.push(String(m.name).replace(/^models\//, ''));
    });
  } catch (e) { return null; }
  if (!daftar.length) return null;
  if (cache) cache.put('NVP_GEMINI_DAFTAR', JSON.stringify(daftar), 21600);
  return daftar;
}

/** Urutan model yang dicoba: pilihan admin → model yang terakhir berhasil → daftar pilihan → model "flash" terbaru yang tersedia. */
function nvpUrutanModel_(key) {
  var props = PropertiesService.getScriptProperties(), cache = nvpCache_();
  var urut = [], tambah = function (m) { if (m && urut.indexOf(m) < 0) urut.push(m); };
  tambah(props.getProperty('NVP_GEMINI_MODEL'));
  var ada = nvpGeminiTersedia_(key);
  if (!ada) { tambah(cache && cache.get('NVP_GEMINI_OK')); NVP_GEMINI_MODELS.forEach(tambah); NVP_GEMINI_CADANGAN.forEach(tambah); return urut; }
  NVP_GEMINI_MODELS.forEach(tambah);   // model terbaik dulu; yang kuotanya habis dilewati otomatis
  var lite = function (m) { return /lite/i.test(m) ? 1 : 0; };
  ada.filter(function (m) { return /flash/i.test(m) && !/(image|tts|live|audio|embed|exp|preview)/i.test(m); })
    .sort(function (a, b) { return lite(a) - lite(b) || b.localeCompare(a, 'en', { numeric: true }); })
    .forEach(tambah);
  NVP_GEMINI_CADANGAN.slice(0, 3).forEach(tambah);
  // Gemma (kuota gratis paling besar): versi terbaru & ukuran terbesar dulu
  var ukuran = function (m) { var x = /-e?(\d+)b\b/i.exec(m); return x ? Number(x[1]) - (/-e\d+b/i.test(m) ? 1000 : 0) : 0; };
  var versi = function (m) { var x = /^gemma-(\d+)/i.exec(m); return x ? Number(x[1]) : 0; };
  ada.filter(function (m) { return /^gemma-/i.test(m) && !/(embed|tts|audio)/i.test(m); })
    .sort(function (a, b) { return versi(b) - versi(a) || ukuran(b) - ukuran(a) || a.localeCompare(b); })
    .forEach(tambah);
  NVP_GEMINI_CADANGAN.forEach(tambah);
  var pilihan = props.getProperty('NVP_GEMINI_MODEL');
  return urut.filter(function (m) { return m === pilihan || ada.indexOf(m) >= 0; });
}

/** Mode berpikir AI dibuat rendah agar cepat (membaca dokumen tidak butuh penalaran panjang). */
function nvpPikirCepat_(model) {
  if (/gemini-2\.5-flash/i.test(model)) return { thinkingBudget: 0 };
  if (/gemini-2\.|gemini-1\./i.test(model) || /pro/i.test(model)) return null;
  return { thinkingLevel: 'low' };
}

/** Model Gemma: tidak mendukung mode JSON, pengaturan berpikir, maupun PDF (PDF diubah ke gambar oleh portal). */
function nvpGemma_(model) { return /^gemma-/i.test(model); }

/** Lama (detik) model dilewati setelah kuotanya habis: kuota harian → sampai pulih (tengah malam waktu Pasifik, maks 6 jam disimpan); per menit → sesuai retryDelay. */
function nvpLamaHabis_(teks) {
  var t = String(teks || '');
  if (/PerDay/i.test(t)) {
    var now = new Date(), bln = now.getUTCMonth();
    var offset = (bln >= 3 && bln <= 9) ? 7 : 8;   // PDT (Apr–Okt) / PST
    var pt = new Date(now.getTime() - offset * 3600000);
    var sisa = 86400 - (pt.getUTCHours() * 3600 + pt.getUTCMinutes() * 60 + pt.getUTCSeconds());
    return Math.max(60, Math.min(21600, sisa + 60));
  }
  var d = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(t);
  return Math.max(30, Math.min(3600, d ? Math.ceil(Number(d[1])) + 5 : 60));
}

function nvpBacaGambar_(gambar) {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('NVP_GEMINI_KEY');
  if (!key) throw new Error('Kunci AI Gemini belum diatur. Di Apps Script buka Setelan project (ikon roda gigi) → Properti skrip → tambahkan NVP_GEMINI_KEY berisi API key dari aistudio.google.com.');
  var parts = [{ text: NVP_BACA_PROMPT }];
  (gambar || []).slice(0, 4).forEach(function (g) {
    var m = /^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,(.+)$/.exec(String(g || ''));
    if (m && m[2].length < 8000000) parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
  });
  if (parts.length < 2) throw new Error('Gambar tidak valid. Gunakan JPG, PNG, atau PDF.');
  var cache = nvpCache_();
  var models = nvpUrutanModel_(key);
  var gagal = [], habis = 0, perluGambar = false;
  var adaPdf = parts.some(function (p) { return p.inlineData && p.inlineData.mimeType === 'application/pdf'; });
  for (var i = 0; i < models.length; i++) {
    var model = models[i], gemma = nvpGemma_(model);
    if (cache && cache.get('NVP_GEMINI_HABIS_' + model)) { habis++; continue; }   // kuota model ini masih habis → lewati tanpa mengirim
    if (gemma && adaPdf) { perluGambar = true; continue; }
    var pikir = gemma || (cache && cache.get('NVP_GEMINI_TANPA_PIKIR_' + model)) ? null : nvpPikirCepat_(model);
    for (var coba = 0; coba < 2; coba++) {
      var gc = gemma ? { temperature: 0 } : { responseMimeType: 'application/json', temperature: 0 };
      if (pikir) gc.thinkingConfig = pikir;
      var res = UrlFetchApp.fetch(NVP_GEMINI_API + 'models/' + encodeURIComponent(model) + ':generateContent',
        { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify({ contents: [{ role: 'user', parts: parts }], generationConfig: gc }), muteHttpExceptions: true });
      var code = res.getResponseCode(), teks = res.getContentText() || '';
      if (code === 400 && pikir && /think/i.test(teks)) {   // model ini tidak mengenal pengaturan berpikir → ulangi tanpa itu
        if (cache) cache.put('NVP_GEMINI_TANPA_PIKIR_' + model, '1', 21600);
        pikir = null; continue;
      }
      break;
    }
    if (code === 429) {   // kuota model ini habis → catat & coba model berikutnya (kuota tiap model terpisah)
      if (cache) cache.put('NVP_GEMINI_HABIS_' + model, '1', nvpLamaHabis_(teks));
      habis++; continue;
    }
    if ((code === 400 || code === 401 || code === 403) && /API[ _]?key/i.test(teks)) throw new Error('API key Gemini ditolak (salah atau belum aktif). Periksa NVP_GEMINI_KEY di Properti skrip.');
    if (code !== 200) { gagal.push(model + ' (' + code + ')'); continue; }   // model tidak tersedia → coba model berikutnya
    if (cache) cache.put('NVP_GEMINI_OK', model, 21600);
    var j = JSON.parse(teks);
    var cand = (j.candidates || [])[0];
    var isi = ((cand && cand.content && cand.content.parts) || []).filter(function (p) { return p && p.text && !p.thought; }).map(function (p) { return p.text; }).join('');
    if (!isi) throw new Error('AI tidak bisa membaca gambar ini. Coba gambar yang lebih jelas / tidak terpotong.');
    return nvpRapikanBacaan_(nvpParseJson_(isi));
  }
  if (perluGambar) throw new Error('Gambar tidak valid untuk model AI cadangan (PDF) — portal akan mengubah PDF menjadi gambar.');
  if (habis) throw new Error('Kuota AI gratis untuk semua model sudah habis hari ini. Kuota pulih otomatis sekitar pukul 14.00–15.00 WIB. Sementara itu isi invoice secara manual, atau aktifkan penagihan (billing) API key di aistudio.google.com agar kuota jauh lebih besar.');
  throw new Error('Model AI Gemini tidak tersedia' + (gagal.length ? ': ' + gagal.join(', ') : '') + '. Isi Properti skrip NVP_GEMINI_MODEL dengan nama model yang aktif (lihat di aistudio.google.com).');
}
function nvpParseJson_(teks) {
  var s = String(teks || '').replace(/```(?:json)?/gi, '');
  var a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('Jawaban AI tidak bisa dibaca. Coba lagi.');
  return JSON.parse(s.slice(a, b + 1));
}
function nvpAngka_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  var s = String(v == null ? '' : v).replace(/[^\d,.\-]/g, '');
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');      // 1.234,50
  else s = s.replace(/[.,](?=\d{3}(?:\D|$))/g, '');                         // 1.234.567 atau 1,234,567
  var n = parseFloat(s);
  return isFinite(n) ? n : 0;
}
function nvpRapikanBacaan_(d) {
  d = d || {};
  var str = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n); };
  var items = (Array.isArray(d.items) ? d.items : []).slice(0, 60).map(function (it) {
    it = it || {};
    return { nama: str(it.nama, 200), qty: nvpAngka_(it.qty), hargaSatuan: nvpAngka_(it.hargaSatuan), jumlah: nvpAngka_(it.jumlah) };
  }).filter(function (it) { return it.nama; });
  return {
    pembeli: str(d.pembeli, 150), tanggal: /^\d{4}-\d{2}-\d{2}$/.test(String(d.tanggal || '')) ? String(d.tanggal) : '', nomorPesanan: str(d.nomorPesanan, 80),
    items: items, ongkir: nvpAngka_(d.ongkir), subtotal: nvpAngka_(d.subtotal), ppn: nvpAngka_(d.ppn), pph: nvpAngka_(d.pph),
    potonganLain: nvpAngka_(d.potonganLain), total: nvpAngka_(d.total), diterimaBersih: nvpAngka_(d.diterimaBersih),
    hargaTermasukPpn: d.hargaTermasukPpn === true, ppnDipungutPembeli: d.ppnDipungutPembeli === true, catatan: str(d.catatan, 300)
  };
}

// ---------------------------------------------------------------------
// Pengguna
// ---------------------------------------------------------------------
function nvpLoadUsers_(allowEmpty) {
  var raw = PropertiesService.getScriptProperties().getProperty('NVP_USERS');
  if (!raw) {
    if (allowEmpty) return [];
    throw new Error('Akun belum diatur. Jalankan setupNvpUsers() di Apps Script.');
  }
  return JSON.parse(raw);
}
function nvpSaveUsers_(list) {
  PropertiesService.getScriptProperties().setProperty('NVP_USERS', JSON.stringify(list));
}
function nvpFindUser_(list, username) {
  for (var i = 0; i < list.length; i++) if (list[i].username === String(username)) return i;
  return -1;
}
function nvpRole_(u) { return u.role || (u.username === 'admin' ? 'admin' : 'staff'); }
function nvpMenus_(u) {
  if (nvpRole_(u) === 'admin') return NVP_MENUS.slice();
  if (nvpRole_(u) === 'marketing') return ['penawaran'];
  if (nvpRole_(u) !== 'staff') return [];
  var m = Array.isArray(u.menus) ? u.menus : NVP_STAFF_DEFAULT;
  return NVP_MENUS.filter(function (k) { return m.indexOf(k) >= 0; });
}
function nvpPublicUser_(u) {
  return { username: u.username, name: u.name, initial: u.initial, role: nvpRole_(u), menus: nvpMenus_(u), wa: u.wa || '' };
}
/** Nomor WhatsApp → format 62xxxxxxxxxx (0812… / 812… / +62 812… diterima). Kosong = tanpa WA. */
function nvpNormWa_(s) {
  var d = String(s || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.charAt(0) === '0') d = '62' + d.slice(1);
  else if (d.charAt(0) === '8') d = '62' + d;
  if (!/^62\d{8,13}$/.test(d)) throw new Error('Nomor WhatsApp tidak valid (contoh: 0812 3456 7890).');
  return d;
}
function nvpCheckPassword_(p) {
  if (typeof p !== 'string' || p.length < 8) throw new Error('Password minimal 8 karakter.');
}

function nvpSaveUserAction_(u, isNew, actor) {
  if (!u || typeof u !== 'object') throw new Error('Data akun tidak valid.');
  var username = String(u.username || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new Error('Username 3–30 karakter: huruf kecil, angka, titik, - atau _.');
  var name = String(u.name || '').trim().slice(0, 60);
  if (!name) throw new Error('Nama wajib diisi.');
  var role = NVP_ROLES.indexOf(u.role) >= 0 ? u.role : 'staff';
  var menus = NVP_MENUS.filter(function (k) { return Array.isArray(u.menus) && u.menus.indexOf(k) >= 0; });

  var list = nvpLoadUsers_();
  var i = nvpFindUser_(list, username);
  if (isNew && i >= 0) throw new Error('Username "' + username + '" sudah dipakai.');
  if (!isNew && i < 0) throw new Error('Akun tidak ditemukan.');
  if (isNew || u.password) nvpCheckPassword_(u.password);
  if (!isNew && username === actor && role !== 'admin') throw new Error('Anda tidak bisa menurunkan peran akun Anda sendiri.');

  var rec = i >= 0 ? list[i] : { username: username };
  rec.name = name;
  rec.initial = name.charAt(0).toUpperCase();
  rec.role = role;
  rec.menus = role === 'staff' ? menus : [];
  if (u.password) rec.hash = nvpHash_(u.password);
  if (u.wa !== undefined) rec.wa = nvpNormWa_(u.wa);
  if (i >= 0) list[i] = rec; else list.push(rec);
  if (!list.some(function (x) { return nvpRole_(x) === 'admin'; })) throw new Error('Minimal harus ada satu admin.');
  nvpSaveUsers_(list);
}

function nvpDeleteUserAction_(target, actor) {
  var list = nvpLoadUsers_();
  var i = nvpFindUser_(list, target);
  if (i < 0) throw new Error('Akun tidak ditemukan.');
  if (list[i].username === actor) throw new Error('Anda tidak bisa menghapus akun Anda sendiri.');
  list.splice(i, 1);
  if (!list.some(function (x) { return nvpRole_(x) === 'admin'; })) throw new Error('Minimal harus ada satu admin.');
  nvpSaveUsers_(list);
}

function nvpAuth_(username, password) {
  if (!username || !password) return null;
  var users = nvpLoadUsers_();
  var hash = nvpHash_(password);
  for (var i = 0; i < users.length; i++) {
    if (users[i].username === String(username) && users[i].hash === hash) return nvpPublicUser_(users[i]);
  }
  Utilities.sleep(1000); // perlambat percobaan tebak password
  return null;
}

// ---------------------------------------------------------------------
// Hak akses data
// ---------------------------------------------------------------------
function nvpAccess_(user) {
  if (user.role === 'admin') return { read: NVP_DATA_KEYS.slice(), write: NVP_DATA_KEYS.slice() };
  if (user.role === 'marketing') return { read: ['penawaran', 'hargaPaten'], write: ['penawaran'] };
  var read = {}, write = {};
  user.menus.forEach(function (m) {
    var d = NVP_MENU_DATA[m]; if (!d) return;
    d.read.forEach(function (k) { read[k] = true; });
    d.write.forEach(function (k) { write[k] = true; read[k] = true; });
  });
  if (Object.keys(read).length) read.tutupBuku = true;   // staf perlu tahu tahun yang sudah ditutup buku (kunci data)
  return { read: Object.keys(read), write: Object.keys(write) };
}

/** Kirim ke browser hanya data yang boleh dibaca. */
function nvpFilterRead_(raw, readKeys) {
  if (!raw) return raw;
  var d;
  try { d = JSON.parse(raw); } catch (e) { return raw; }
  NVP_DATA_KEYS.forEach(function (k) { if (readKeys.indexOf(k) < 0) delete d[k]; });
  return JSON.stringify(d);
}

/** Data yang dikirim ke browser: admin semua; marketing hanya penawaran buatannya + daftar harga paten. */
function nvpTampilan_(raw, user, access) {
  if (!raw || user.role === 'admin') return raw;
  if (user.role !== 'marketing') return nvpFilterRead_(raw, access.read);
  var d;
  try { d = JSON.parse(raw); } catch (e) { return raw; }
  return JSON.stringify({
    penawaran: (Array.isArray(d.penawaran) ? d.penawaran : []).filter(function (p) { return p && p.dibuatOleh === user.username; }),
    hargaPaten: Array.isArray(d.hargaPaten) ? d.hargaPaten : []
  });
}

// ---------------------------------------------------------------------
// Penawaran akun marketing — harga & nomor ditetapkan server
// ---------------------------------------------------------------------
var NVP_TINGKAT_HARGA = ['rendah', 'menengah', 'tinggi'];
var NVP_DOC_ID_RE = /^(\d{4})\/([A-Z]+(?:-[A-Z]+)?)\/NVP\/APK-SERT\/(\d{4})$/;

function nvpTeks_(v, maks) { return String(v == null ? '' : v).slice(0, maks || 200); }
function nvpTanggal_(v) { var s = String(v || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; }

/** Hitung nilai penawaran persis seperti hitungPPN di portal. */
function nvpNilaiPenawaran_(items, usePpn) {
  var sub = 0;
  items.forEach(function (it) { sub += it.qty * it.price; });
  var dpp = Math.round(sub);
  if (!usePpn) return { subtotal: dpp, dppNilaiLain: 0, ppn: 0, total: dpp };
  var dppNilaiLain = Math.round(dpp * 11 / 12);
  var ppn = Math.round(dppNilaiLain * 0.12);
  return { subtotal: dpp, dppNilaiLain: dppNilaiLain, ppn: ppn, total: dpp + ppn };
}

function nvpSimpanMarketing_(incoming, currentRaw, me) {
  var cur = {};
  try { cur = currentRaw ? JSON.parse(currentRaw) : {}; } catch (e) { throw new Error('Data di Drive tidak dapat dibaca; penyimpanan dibatalkan.'); }
  var semua = Array.isArray(cur.penawaran) ? cur.penawaran : [];
  var paten = {};
  (Array.isArray(cur.hargaPaten) ? cur.hargaPaten : []).forEach(function (h) { if (h && h.id) paten[h.id] = h; });
  var milikLama = {};
  semua.forEach(function (p) { if (p && p.dibuatOleh === me) milikLama[p.id] = p; });
  var hasil = semua.filter(function (p) { return !(p && p.dibuatOleh === me); });   // penawaran akun lain tetap
  var masuk = Array.isArray(incoming && incoming.penawaran) ? incoming.penawaran : [];
  var dipakai = {};
  hasil.forEach(function (p) { if (p && p.id) dipakai[p.id] = true; });

  masuk.forEach(function (p) {
    if (!p || typeof p !== 'object') return;
    var tanggal = nvpTanggal_(p.date);
    if (!tanggal) throw new Error('Tanggal penawaran wajib diisi.');
    var customer = nvpTeks_(p.customer, 150).trim();
    if (!customer) throw new Error('Nama pelanggan wajib diisi.');
    var usePpn = p.usePpn !== false;
    // Barang yang sudah ada di penawaran lama (barang & kategori sama) memakai harga saat penawaran itu dibuat,
    // agar penawaran yang sudah diterbitkan tidak berubah ketika admin memperbarui daftar harga.
    var lama = (milikLama[p.id] && Array.isArray(milikLama[p.id].items)) ? milikLama[p.id].items.slice() : [];
    var items = (Array.isArray(p.items) ? p.items : []).map(function (it) {
      var tingkat = it && it.tingkat;
      var qty = Number(it && it.qty);
      if (!(qty > 0) || qty > 1000000) throw new Error('Qty harus lebih dari 0.');
      for (var j = 0; j < lama.length; j++) {
        var o = lama[j];
        var sama = o && it && (it.patenId
          ? (o.patenId === it.patenId && o.tingkat === tingkat)
          : (!o.patenId && String(o.desc) === String(it.desc) && Number(o.price) === Number(it.price)));   // baris yang ditambahkan admin
        if (sama) {
          lama.splice(j, 1);
          var tetap = { desc: o.desc, qty: qty, price: o.price };
          if (o.patenId) { tetap.patenId = o.patenId; tetap.tingkat = o.tingkat; }
          return tetap;
        }
      }
      var h = it && paten[it.patenId];
      if (!h || NVP_TINGKAT_HARGA.indexOf(tingkat) < 0) throw new Error('Setiap barang harus dipilih dari daftar harga paten.');
      var harga = Math.round(Number(h[tingkat]) || 0);
      if (!(harga > 0)) throw new Error('Harga "' + h.nama + '" untuk kategori ini belum diisi admin.');
      return { desc: nvpTeks_(h.nama, 200), qty: qty, price: harga, patenId: h.id, tingkat: tingkat };
    });
    if (!items.length) throw new Error('Tambahkan minimal satu barang.');
    var rec = {
      date: tanggal, validUntil: nvpTanggal_(p.validUntil), customer: customer, usePpn: usePpn, items: items,
      signerName: nvpTeks_(p.signerName, 80), signerRole: nvpTeks_(p.signerRole, 80), notes: nvpTeks_(p.notes, 2000),
      dibuatOleh: me
    };
    var nilai = nvpNilaiPenawaran_(items, usePpn);
    Object.keys(nilai).forEach(function (k) { rec[k] = nilai[k]; });
    // Nomor: tetap bila milik sendiri & awalan/tahun sama; selain itu nomor berikutnya
    var awalan = 'PNW-' + (usePpn ? 'PPN' : 'NON'), tahun = tanggal.slice(0, 4);
    var m = NVP_DOC_ID_RE.exec(String(p.id || ''));
    if (milikLama[p.id] && m && m[2] === awalan && m[3] === tahun && !dipakai[p.id]) {
      rec.id = p.id;
    } else {
      var maks = 0;
      semua.concat(hasil).forEach(function (d) {
        var x = NVP_DOC_ID_RE.exec(String((d && d.id) || ''));
        if (x && x[2] === awalan && x[3] === tahun) maks = Math.max(maks, Number(x[1]));
      });
      rec.id = ('000' + (maks + 1)).slice(-4) + '/' + awalan + '/NVP/APK-SERT/' + tahun;
    }
    dipakai[rec.id] = true;
    hasil.push(rec);
  });
  // urutkan terbaru dulu (sama seperti portal)
  hasil.sort(function (a, b) { return String((b && b.date) || '').localeCompare(String((a && a.date) || '')); });
  var out = {};
  Object.keys(cur).forEach(function (k) { out[k] = cur[k]; });
  out.penawaran = hasil;
  return out;
}

// ---------------------------------------------------------------------
// Tutup buku: data keuangan tahun yang sudah ditutup dikunci (aturan sama dengan jagaTutupBuku di index.html)
// ---------------------------------------------------------------------
var NVP_KUNCI_TUTUP = [['invoices', 'date', ['paidDate', 'bayarKe']], ['expenses', 'date', ['paidDate', 'akunKas', 'cicilanTalangan']], ['assets', 'date', []], ['cashTx', 'date', []], ['dividen', 'date', ['bayar', 'setorPph']]];
function nvpStabil_(v) {
  if (Array.isArray(v)) return '[' + v.map(nvpStabil_).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(function (k) { return v[k] !== undefined && v[k] !== null; }).sort().map(function (k) { return JSON.stringify(k) + ':' + nvpStabil_(v[k]); }).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function nvpTahunTutup_(list) {
  var out = {};
  (Array.isArray(list) ? list : []).forEach(function (t) { if (t && /^\d{4}$/.test(String(t.tahun))) out[String(t.tahun)] = true; });
  return out;
}
/** Bagian pelunasan yang bertanggal di tahun tertutup (pelunasan, cicilan talangan, pembayaran & setoran PPh dividen) — tidak boleh berubah. */
function nvpBagianKunci_(x, kena) {
  var di = function (arr) { return (Array.isArray(arr) ? arr : []).filter(function (c) { return c && kena(c.tgl); }); };
  return nvpStabil_({ p: kena(x.paidDate) ? [x.paidDate, x.akunKas || '', x.bayarKe || ''] : '', c: di(x.cicilanTalangan), b: di(x.bayar), s: x.setorPph && kena(x.setorPph.tgl) ? x.setorPph : '' });
}
function nvpJagaTutupBuku_(data, currentRaw) {
  var cur;
  try { cur = currentRaw ? JSON.parse(currentRaw) : null; } catch (e) { cur = null; }
  if (!cur || !data) return { data: data, dilanggar: 0 };
  var a = nvpTahunTutup_(cur.tutupBuku), b = nvpTahunTutup_(data.tutupBuku), kunci = {};
  Object.keys(a).forEach(function (y) { if (b[y]) kunci[y] = true; });   // tahun yang dibuka kembali boleh diubah
  if (!Object.keys(kunci).length) return { data: data, dilanggar: 0 };
  var kena = function (d) { return !!d && !!kunci[String(d).slice(0, 4)]; };
  var n = 0;
  var tanpa = function (r, f) { var o = {}; Object.keys(r).forEach(function (k) { if (f.indexOf(k) < 0) o[k] = r[k]; }); return nvpStabil_(o); };
  var jagaList = function (lama, kini, tf, bayar) {
    lama = Array.isArray(lama) ? lama : []; kini = Array.isArray(kini) ? kini : [];
    var mLama = {}; lama.forEach(function (r) { if (r && r.id) mLama[r.id] = r; });
    var ada = {}, hasil = [];
    kini.forEach(function (r) {
      if (!r || !r.id) { hasil.push(r); return; }
      ada[r.id] = true;
      var o = mLama[r.id];
      if (!o) { if (kena(r[tf])) { n++; return; } hasil.push(r); return; }
      if (!kena(o[tf]) && !kena(r[tf])) { hasil.push(r); return; }
      if (nvpStabil_(o) === nvpStabil_(r)) { hasil.push(r); return; }
      if (kena(o[tf]) && kena(r[tf]) && bayar.length && tanpa(o, bayar) === tanpa(r, bayar) && nvpBagianKunci_(o, kena) === nvpBagianKunci_(r, kena)) { hasil.push(r); return; }
      n++; hasil.push(o);
    });
    lama.forEach(function (o) { if (o && o.id && !ada[o.id] && kena(o[tf])) { n++; hasil.push(o); } });
    return hasil;
  };
  var urut = function (arr) { return arr.sort(function (x, y) { return String((y && y.date) || '').localeCompare(String((x && x.date) || '')); }); };
  var out = {};
  Object.keys(data).forEach(function (k) { out[k] = data[k]; });
  NVP_KUNCI_TUTUP.forEach(function (d) {
    if (!Array.isArray(data[d[0]])) return;
    var sebelum = n, h = jagaList(cur[d[0]], data[d[0]], d[1], d[2]);
    out[d[0]] = n > sebelum ? urut(h) : h;
  });
  if (data.stok && typeof data.stok === 'object') {
    var st = {}; Object.keys(data.stok).forEach(function (k) { st[k] = data.stok[k]; });
    st.mutasi = jagaList(cur.stok && cur.stok.mutasi, data.stok.mutasi, 'tgl', []);
    out.stok = st;
  }
  if (data.ledger && cur.ledger) {
    var L = {}; Object.keys(data.ledger).forEach(function (k) { L[k] = data.ledger[k]; });
    var angka = function (o) { var r = {}; Object.keys(o || {}).forEach(function (k) { if (Number(o[k])) r[k] = Number(o[k]); }); return nvpStabil_(r); };
    if (angka(cur.ledger.opening) !== angka(L.opening)) { n++; L.opening = cur.ledger.opening; }
    ['closingInventory', 'saldoBank'].forEach(function (f) {
      var ob = {}; Object.keys(L[f] || {}).forEach(function (k) { ob[k] = L[f][k]; });
      var od = cur.ledger[f] || {};
      Object.keys(kunci).forEach(function (y) { if (nvpStabil_(ob[y]) !== nvpStabil_(od[y])) { n++; if (od[y] === undefined) delete ob[y]; else ob[y] = od[y]; } });
      L[f] = ob;
    });
    out.ledger = L;
  }
  return { data: out, dilanggar: n };
}

/** Terima perubahan hanya pada data yang boleh diubah; sisanya tetap dari Drive. */
function nvpMergeWrite_(incoming, currentRaw, writeKeys) {
  var cur = {};
  try { cur = currentRaw ? JSON.parse(currentRaw) : {}; } catch (e) { throw new Error('Data di Drive tidak dapat dibaca; penyimpanan dibatalkan.'); }
  var out = {};
  Object.keys(cur).forEach(function (k) { out[k] = cur[k]; });
  writeKeys.forEach(function (k) { if (incoming[k] !== undefined) out[k] = incoming[k]; });
  return out;
}

// ---------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------
function nvpWithLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function nvpHash_(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'nvp:' + text, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

/** Versi data = MD5 isi file data (berubah setiap kali file diubah oleh siapa pun). */
function nvpVersi_(raw) {
  if (!raw) return '';
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, raw, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

/** Daftar cadangan harian (terbaru dulu) beserta jumlah data per menu. */
function nvpCadanganDaftar_() {
  var it = DriveApp.getFoldersByName(NVP_BACKUP_FOLDER);
  if (!it.hasNext()) return [];
  var files = [], fi = it.next().getFiles();
  while (fi.hasNext()) { var f = fi.next(); if (!f.isTrashed() && /^nvp-backup-.*\.json$/.test(f.getName())) files.push(f); }
  files.sort(function (a, b) { return a.getName() < b.getName() ? 1 : a.getName() > b.getName() ? -1 : 0; });
  return files.slice(0, 20).map(function (f) {
    var jumlah = {};
    try {
      var d = JSON.parse(f.getBlob().getDataAsString());
      ['penawaran', 'invoices', 'expenses', 'suratJalan', 'kwitansi', 'bast', 'spj', 'kopSurat'].forEach(function (k) { jumlah[k] = Array.isArray(d[k]) ? d[k].length : 0; });
    } catch (e) { jumlah = null; }
    return { id: f.getId(), nama: f.getName(), ukuran: f.getSize(), jumlah: jumlah };
  });
}
function nvpCadanganAmbil_(fileId) {
  var f = DriveApp.getFileById(String(fileId || ''));
  var it = DriveApp.getFoldersByName(NVP_BACKUP_FOLDER), ok = false;
  if (it.hasNext()) { var id = it.next().getId(), p = f.getParents(); while (p.hasNext()) if (p.next().getId() === id) ok = true; }
  if (!ok) throw new Error('File cadangan tidak ditemukan.');
  return f.getBlob().getDataAsString();
}

function nvpDailyBackup_() {
  var props = PropertiesService.getScriptProperties();
  var today = Utilities.formatDate(new Date(), NVP_TIMEZONE, 'yyyy-MM-dd');
  if (props.getProperty('NVP_LAST_BACKUP') === today) return;
  var current = loadDataFromDrive_();
  if (!current) return;
  var folders = DriveApp.getFoldersByName(NVP_BACKUP_FOLDER);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(NVP_BACKUP_FOLDER);
  folder.createFile('nvp-backup-' + today + '.json', current, MimeType.PLAIN_TEXT);
  props.setProperty('NVP_LAST_BACKUP', today);
}

function nvpJson_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
