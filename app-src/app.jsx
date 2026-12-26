"use strict";

const { useState: useState, useEffect: useEffect, useRef: useRef } = React,
  API_URL = (window.NVP_CONFIG && window.NVP_CONFIG.API_URL) || "",
  CACHE_KEY = "nvp_ops_v1",
  APP_VERSI = "20261012-09ad290a",
  PREF_KEY = "nvp_ops_pref",
  ROLES = {
    teknisi: "Teknisi",
    operation: "Operation",
    manager: "Administration",
    direktur: "Direktur",
  };
let USERS = [],
  TOKEN = "";
const TYPE_APAR = [
    "Powder (Dry Chemical ABC)",
    "CO2 (Karbon Dioksida)",
    "Foam AFFF",
    "Clean Agent / Liquid Gas (HCFC-123)",
    "Air (Water Mist)",
    "Wet Chemical (Kelas K)",
  ],
  BERAT_APAR = [
    "1 kg",
    "2 kg",
    "3 kg",
    "3,5 kg",
    "4,5 kg",
    "5 kg",
    "6 kg",
    "6,8 kg",
    "9 kg",
    "12 kg",
    "25 kg (troli)",
    "50 kg (troli)",
    "70 kg (troli)",
  ],
  OPSI = {
    tekanan: ["Normal", "Kurang", "Lebih"],
    selang: ["Baik", "Retak/bocor", "Tidak ada"],
    handle: ["Baik", "Rusak"],
    pin: ["Ada & tersegel", "Hilang/rusak"],
  },
  JENIS_BIAYA = {
    Operasional: [
      "Gaji & upah karyawan",
      "Sewa tempat",
      "Listrik, air & internet",
      "Telepon & pulsa",
      "Transportasi & BBM",
      "Pengiriman / ekspedisi",
      "ATK & perlengkapan kantor",
      "Perawatan & perbaikan",
      "Pemasaran & iklan",
      "Konsumsi & jamuan",
      "Perizinan & sertifikasi usaha",
      "Biaya bank & administrasi",
      "Pajak & retribusi daerah (bukan PPh)",
      "Asuransi",
      "Lain-lain",
    ],
    HPP: [
      "Pembelian tabung APAR",
      "Pembelian media pemadam (powder/CO2/foam)",
      "Sparepart & aksesoris",
      "Jasa uji / sertifikasi pihak ketiga",
      "Ongkos angkut pembelian",
      "Lain-lain",
    ],
  },
  NAMA_KAS = {
    tunai: "Kas Tunai",
    bank: "Kas Bank (Bank DKI)",
  },
  REF_KEY = "nvp_ops_refkeu",
  ST_TUGAS = {
    cek_ops: ["Dicek Operation", "violet"],
    baru: ["Tugas baru", "amber"],
    dikerjakan: ["Dikerjakan", "blue"],
    cek_hasil: ["Hasil dicek Operation", "violet"],
    diteruskan: ["Menunggu Administration", "amber"],
    selesai: ["Selesai", "green"],
  },
  JENIS_TUGAS = {
    pemeriksaan: "Pemeriksaan",
    refilling: "Refilling",
    pengadaan: "Pengadaan",
  },
  KET_JENIS = {
    pemeriksaan: "Cek kelayakan tiap APAR",
    refilling: "Isi ulang APAR",
    pengadaan: "Pengadaan APAR baru",
  },
  TAHAP_TUGAS = ["Dibuat Administration", "Dicek Operation", "Dikerjakan teknisi", "Hasil dicek Operation", "Diperiksa Administration", "Selesai"],
  ST_AJU = {
    cek_manager: ["Diperiksa Administration", "amber"],
    menunggu_direktur: ["Menunggu pembayaran", "blue"],
    dibayar: ["Dibayar", "green"],
    dikembalikan: ["Dikembalikan", "rose"],
    ditolak: ["Ditolak", "slate"],
  },
  TONE = {
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    rose: "bg-rose-50 text-rose-700 border-rose-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    violet: "bg-violet-50 text-violet-700 border-violet-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    slate: "bg-slate-100 text-slate-600 border-slate-200",
  },
  COMPANY = {
    name: "PT NURI VIRA PRATAMA",
    brand: "Viopran Fire Extinguisher",
    address: "Jakarta",
    phone: "0856-7725-758",
  },
  fmt = (e) => "Rp" + new Intl.NumberFormat("id-ID").format(Math.round(Number(e) || 0)),
  pad2 = (e) => String(e).padStart(2, "0"),
  ymd = (e) => `${e.getFullYear()}-${pad2(e.getMonth() + 1)}-${pad2(e.getDate())}`,
  todayStr = () => ymd(new Date()),
  addDays = (e, a) => {
    const t = new Date(e + "T00:00:00");
    return (t.setDate(t.getDate() + a), ymd(t));
  },
  addMonths = (e, a) => {
    const t = new Date(e + "T00:00:00");
    return (t.setMonth(t.getMonth() + a), ymd(t));
  },
  nowIso = () => new Date().toISOString(),
  fmtTime = (e) =>
    new Date(e).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }),
  fmtDate = (e) =>
    e
      ? new Date(e + "T00:00:00").toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "—",
  fmtBulan = (e) =>
    e
      ? new Date(e + "-01T00:00:00").toLocaleDateString("id-ID", {
          month: "long",
          year: "numeric",
        })
      : "—",
  userById = (e) =>
    USERS.find((a) => a.id === e) || {
      id: e,
      name: e || "?",
      role: "teknisi",
    },
  noDok = (e) => (0 === String(e || "").indexOf("tmp-") ? "Menunggu nomor…" : e),
  tmpId = () => "tmp-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
  sum = (e, a) => e.reduce((e, t) => e + (Number(a(t)) || 0), 0),
  uid = () => Math.random().toString(36).slice(2, 10),
  unitTerisi = (e) => !!(e.tekanan && e.kedaluwarsa && e.selang && e.handle && e.pin),
  unitLayak = (e) =>
    unitTerisi(e) &&
    "Normal" === e.tekanan &&
    e.kedaluwarsa >= todayStr() &&
    "Retak/bocor" !== e.selang &&
    "Baik" === e.handle &&
    "Ada & tersegel" === e.pin,
  progres = (e) => {
    if (tugasKerja(e)) {
      const a = Number(e.jumlah) || 0,
        t = e.hasil ? sum(e.hasil.rows || [], (e) => e.jumlah) : 0;
      return {
        n: a,
        d: Math.min(t, a),
        pct: a ? Math.min(100, Math.round((t / a) * 100)) : 0,
      };
    }
    const a = (e.units || []).length,
      t = (e.units || []).filter(unitTerisi).length;
    return {
      n: a,
      d: t,
      pct: a ? Math.round((t / a) * 100) : 0,
    };
  };
const jenisTugas = (e) => (JENIS_TUGAS[e && e.jenis] ? e.jenis : "pemeriksaan"),
  tugasKerja = (e) => "pemeriksaan" !== jenisTugas(e),
  adaOperation = () => USERS.some((e) => "operation" === e.role),
  tahapSelesai = (e) =>
    ({
      cek_ops: 1,
      baru: 2,
      dikerjakan: 2,
      cek_hasil: 3,
      diteruskan: 4,
      selesai: 6,
    })[e.status] || 0;
function buatUnit(e) {
  const a = [];
  return (
    e.forEach((e) => {
      for (let t = 0; t < (Number(e.jumlah) || 0); t++)
        a.push({
          no: a.length + 1,
          lokasi: "",
          type: e.type,
          berat: e.berat,
          tekanan: "",
          kedaluwarsa: "",
          selang: "",
          handle: "",
          pin: "",
          ket: "",
          foto: [],
        });
    }),
    a
  );
}
function resizeImage(e) {
  let a = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : 900;
  return new Promise((t, n) => {
    const r = new FileReader();
    ((r.onerror = n),
      (r.onload = () => {
        const l = new Image();
        ((l.onerror = n),
          (l.onload = () => {
            const n = Math.min(1, a / Math.max(l.width, l.height)),
              r = document.createElement("canvas");
            ((r.width = Math.round(l.width * n)),
              (r.height = Math.round(l.height * n)),
              r.getContext("2d").drawImage(l, 0, 0, r.width, r.height),
              t({
                name: e.name,
                dataUrl: r.toDataURL("image/jpeg", 0.6),
              }));
          }),
          (l.src = r.result));
      }),
      r.readAsDataURL(e));
  });
}
const waktuSekarang = () =>
  new Date().toLocaleString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });
function bubuhkanWatermark(e, a, t, n) {
  const r = Math.min(1, 1280 / Math.max(a, t)),
    l = Math.round(a * r),
    s = Math.round(t * r),
    i = document.createElement("canvas");
  ((i.width = l), (i.height = s));
  const c = i.getContext("2d");
  c.drawImage(e, 0, 0, l, s);
  const m = Math.max(13, Math.round(Math.min(l, 1.4 * s) / 30)),
    o = Math.round(1.38 * m),
    u = Math.round(0.75 * m),
    d = Math.round(0.72 * m),
    p = [
      ["Konsumen", n.konsumen],
      ["Teknisi", n.teknisi],
      ["Waktu", n.waktu],
    ];
  n.keterangan && p.push(["Ket.", n.keterangan]);
  const k = 2 * u + d + Math.round(0.45 * m) + o * p.length;
  ((c.fillStyle = "rgba(0,0,0,0.58)"),
    c.fillRect(0, s - k, l, k),
    (c.fillStyle = "#dc2626"),
    c.fillRect(0, s - k, Math.max(4, Math.round(0.3 * m)), k),
    (c.textBaseline = "top"));
  let g = s - k + u;
  const b = 1.6 * u,
    R = l - b - u;
  return (
    (c.font = `700 ${d}px system-ui, -apple-system, Roboto, sans-serif`),
    (c.fillStyle = "#fca5a5"),
    c.fillText("PT NURI VIRA PRATAMA · VIOPRAN", b, g, R),
    (g += d + Math.round(0.45 * m)),
    p.forEach((e) => {
      let [a, t] = e;
      ((c.font = `600 ${m}px system-ui, -apple-system, Roboto, sans-serif`),
        (c.fillStyle = "#ffffff"),
        c.fillText(`${a}: ${t || "-"}`, b, g, R),
        (g += o));
    }),
    i.toDataURL("image/jpeg", 0.68)
  );
}
function muatGambar(e) {
  return new Promise((a, t) => {
    const n = new FileReader();
    ((n.onerror = t),
      (n.onload = () => {
        const e = new Image();
        ((e.onload = () => a(e)), (e.onerror = t), (e.src = n.result));
      }),
      n.readAsDataURL(e));
  });
}
function Kamera(e) {
  let { info: a, onPakai: t, onTutup: n } = e;
  const r = useRef(null),
    l = useRef(null),
    s = useRef(null),
    [i, c] = useState("environment"),
    [m, o] = useState(!1),
    [u, d] = useState(""),
    [p, k] = useState(null);
  return (
    useEffect(() => {
      let e = !1;
      return (
        o(!1),
        (async () => {
          try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("tidak didukung");
            const a = await navigator.mediaDevices.getUserMedia({
              video: {
                facingMode: {
                  ideal: i,
                },
                width: {
                  ideal: 1920,
                },
                height: {
                  ideal: 1080,
                },
              },
              audio: !1,
            });
            if (e) return void a.getTracks().forEach((e) => e.stop());
            ((l.current = a), (r.current.srcObject = a), await r.current.play(), o(!0), d(""));
          } catch (e) {
            d('Kamera tidak bisa dibuka langsung di sini. Ketuk "Buka kamera HP" — foto tetap diberi watermark.');
          }
        })(),
        () => {
          ((e = !0), l.current && l.current.getTracks().forEach((e) => e.stop()), (l.current = null));
        }
      );
    }, [i]),
    (
      <div
        className="fixed inset-0 z-50 bg-black text-white flex flex-col"
        style={{
          paddingTop: "env(safe-area-inset-top)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        <div className="flex items-center justify-between px-4 h-12 shrink-0">
          <button onClick={n} className="text-sm font-bold">
            Batal
          </button>
          <span className="text-xs font-bold text-slate-300">Kamera dokumentasi</span>
          {!p && m ? (
            <button onClick={() => c("environment" === i ? "user" : "environment")} className="text-sm font-bold">
              Balik
            </button>
          ) : (
            <span className="w-10" />
          )}
        </div>
        <div className="relative flex-1 min-h-0 bg-black">
          {p ? (
            <img src={p.dataUrl} alt="Hasil foto" className="absolute inset-0 w-full h-full object-contain" />
          ) : (
            <React.Fragment>
              <video ref={r} playsInline={!0} muted={!0} className="absolute inset-0 w-full h-full object-contain" />
              {m && (
                <div className="absolute left-0 right-0 bottom-0 bg-black/55 border-l-4 border-red-600 px-3 py-2 text-[12px] leading-snug pointer-events-none">
                  <div className="text-[10px] font-bold text-red-300">PT NURI VIRA PRATAMA · VIOPRAN</div>
                  <div>
                    {"Konsumen: "}
                    {a.konsumen}
                  </div>
                  <div>
                    {"Teknisi: "}
                    {a.teknisi}
                  </div>
                  <div>Waktu: tercatat saat foto diambil</div>
                </div>
              )}
              {u && <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-slate-300">{u}</div>}
            </React.Fragment>
          )}
        </div>
        <div className="shrink-0 px-4 py-4 flex items-center justify-center gap-4">
          {p ? (
            <React.Fragment>
              <button onClick={() => k(null)} className="flex-1 py-3 rounded-2xl border border-white/30 font-bold">
                Ulangi
              </button>
              <button onClick={() => t(p)} className="flex-1 py-3 rounded-2xl bg-red-600 font-black">
                Pakai foto
              </button>
            </React.Fragment>
          ) : m ? (
            <button
              aria-label="Ambil foto"
              onClick={() => {
                const e = r.current;
                e &&
                  e.videoWidth &&
                  k({
                    dataUrl: bubuhkanWatermark(e, e.videoWidth, e.videoHeight, {
                      ...a,
                      waktu: waktuSekarang(),
                    }),
                    waktu: nowIso(),
                  });
              }}
              className="w-[72px] h-[72px] rounded-full border-4 border-white flex items-center justify-center"
            >
              <span className="w-[56px] h-[56px] rounded-full bg-white" />
            </button>
          ) : u ? (
            <button onClick={() => s.current && s.current.click()} className="w-full py-3 rounded-2xl bg-red-600 font-black">
              Buka kamera HP
            </button>
          ) : (
            <span className="text-sm text-slate-400">Membuka kamera…</span>
          )}
        </div>
        <input
          ref={s}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={async (e) => {
            const t = e.target.files && e.target.files[0];
            if (((e.target.value = ""), t))
              try {
                const e = await muatGambar(t);
                k({
                  dataUrl: bubuhkanWatermark(e, e.naturalWidth, e.naturalHeight, {
                    ...a,
                    waktu: waktuSekarang(),
                  }),
                  waktu: nowIso(),
                });
              } catch (e) {
                d("Foto tidak bisa dibaca.");
              }
          }}
        />
      </div>
    )
  );
}
function FotoKamera(e) {
  let { label: a, list: t, setList: n, max: r = 6, info: l, syarat: s } = e;
  const [i, c] = useState(!1),
    [m, o] = useState("");
  return (
    <div>
      <div className="text-xs font-bold text-slate-600 mb-1.5">
        {a}{" "}
        <span className="font-medium text-slate-400">
          {"(kamera, maks. "}
          {r}
          {" foto, ber-watermark)"}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {t.map((e, a) => (
          <div key={a} className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
            <Foto f={e} className="w-full h-full object-cover" />
            <button
              type="button"
              aria-label="Hapus foto"
              onClick={() => n(t.filter((e, t) => t !== a))}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center"
            >
              <Ico d={I.x} size={14} />
            </button>
          </div>
        ))}
        {t.length < r && (
          <button
            type="button"
            onClick={() => {
              s ? o(s) : (o(""), c(!0));
            }}
            className="aspect-[4/3] rounded-xl border-2 border-dashed border-red-300 text-red-600 flex flex-col items-center justify-center text-[11px] font-bold bg-red-50/40"
          >
            <Ico d={I.cam} />
            Ambil foto
          </button>
        )}
      </div>
      {m && <p className="text-xs text-rose-600 font-semibold mt-1.5">{m}</p>}
      {i && (
        <Kamera
          info={l}
          onTutup={() => c(!1)}
          onPakai={(e) => {
            (n(
              [
                ...t,
                {
                  name: `dok-${e.waktu.replace(/[:.]/g, "-")}.jpg`,
                  dataUrl: e.dataUrl,
                  waktu: e.waktu,
                },
              ].slice(0, r),
            ),
              c(!1));
          }}
        />
      )}
    </div>
  );
}
const KOSONG = {
  tugas: [],
  pekerjaan: [],
  aju: [],
  kasKeluar: [],
  notifs: [],
  users: [],
};
async function api(e) {
  let a = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : 60;
  if (!API_URL) throw new Error("API_URL belum diatur (config.js)");
  const t = "undefined" != typeof AbortController ? new AbortController() : null,
    n = t ? setTimeout(() => t.abort(), 1e3 * a) : null;
  try {
    const a = await fetch(API_URL, {
      method: "POST",
      body: JSON.stringify(e),
      signal: t ? t.signal : void 0,
    });
    if (!a.ok) throw new Error("HTTP " + a.status);
    return await a.json();
  } finally {
    n && clearTimeout(n);
  }
}
let _idb = null;
function idbBuka() {
  return (
    _idb ||
      (_idb = new Promise((e, a) => {
        const t = indexedDB.open("nvp-ops", 1);
        ((t.onupgradeneeded = () => t.result.createObjectStore("kv")),
          (t.onsuccess = () => e(t.result)),
          (t.onerror = () => a(t.error)),
          (t.onblocked = () => a(new Error("blocked"))));
      })),
    _idb
  );
}
async function idbGet(e) {
  const a = await idbBuka();
  return new Promise((t, n) => {
    const r = a.transaction("kv").objectStore("kv").get(e);
    ((r.onsuccess = () => t(r.result)), (r.onerror = () => n(r.error)));
  });
}
async function idbSet(e, a) {
  const t = await idbBuka();
  return new Promise((n, r) => {
    const l = t.transaction("kv", "readwrite");
    (l.objectStore("kv").put(a, e), (l.oncomplete = () => n()), (l.onerror = () => r(l.error)), (l.onabort = () => r(l.error)));
  });
}
async function muatAwal() {
  let e = null;
  try {
    e = await Promise.race([idbGet(CACHE_KEY), new Promise((e, a) => setTimeout(() => a(new Error("lambat")), 4e3))]);
  } catch (a) {
    e = null;
  }
  return (e || (e = bacaCache()), e);
}
const TERTUNDA_KEY = "nvp_ops_tertunda",
  BATAS_KIRIM = 25e5,
  ukuran = (e) => JSON.stringify(e).length;
function pecahEntri(e) {
  const a = [];
  if ((Object.keys(e.changes || {}).forEach((t) => (e.changes[t] || []).forEach((e) => a.push([t, e]))), a.length > 1))
    return a.map((t, n) => {
      let [r, l] = t;
      return {
        changes: {
          [r]: [l],
        },
        notifs: (n === a.length - 1 && e.notifs) || [],
        dibaca: (n === a.length - 1 && e.dibaca) || [],
      };
    });
  if (1 === a.length && "tugas" === a[0][0] && (a[0][1].units || []).length > 1) {
    const t = a[0][1],
      n = [];
    let r = [],
      l = 0;
    return (
      t.units.forEach((e, a) => {
        const t = ukuran(e);
        (r.length && l + t > BATAS_KIRIM && (n.push(r), (r = []), (l = 0)), r.push(a), (l += t));
      }),
      r.length && n.push(r),
      n.length < 2
        ? null
        : n.map((a, r) => {
            const l = r === n.length - 1,
              s = {
                ...t,
                units: t.units.map((e, t) => (a.includes(t) ? e : null)),
              };
            return (
              l || ((s.history = []), ["cek_hasil", "diteruskan", "selesai"].includes(s.status) && (s.status = "dikerjakan")),
              {
                changes: {
                  tugas: [s],
                },
                notifs: (l && e.notifs) || [],
                dibaca: (l && e.dibaca) || [],
              }
            );
          })
    );
  }
  return null;
}
function ambilPotongan(e) {
  const a = [];
  let t = 0;
  for (; e.length;) {
    const n = ukuran(e[0]);
    if (!a.length && n > BATAS_KIRIM) {
      const a = pecahEntri(e[0]);
      if (a) {
        e.splice(0, 1, ...a);
        continue;
      }
    }
    if (a.length && t + n > BATAS_KIRIM) break;
    (a.push(e.shift()), (t += n));
  }
  return a;
}
const namaAman = (e) => String(e || "").replace(/[^\w.\-]+/g, "-");
async function simpanBerkas(e, a) {
  try {
    const t = await (await fetch(a)).blob(),
      n = await caches.open("nvp-ops-berkas");
    await n.put(new Request("/__nvp_berkas/" + e), new Response(t));
  } catch (e) {}
}
function simpanFotoSendiri(e, a) {
  const t = (e, a) => {
    e &&
      a &&
      "object" == typeof e &&
      "object" == typeof a &&
      (e.dataUrl && a.fileId
        ? (e.name && namaAman(e.name) !== a.name) || simpanBerkas(a.fileId, e.dataUrl)
        : Array.isArray(e)
          ? e.forEach((e, n) => t(e, a[n]))
          : Object.keys(e).forEach((n) => t(e[n], a[n])));
  };
  e.forEach((e) =>
    Object.keys(e.changes || {}).forEach((n) =>
      (e.changes[n] || []).forEach((e) =>
        t(
          e,
          (a[n] || []).find((a) => a.id === e.id),
        ),
      ),
    ),
  );
}
let _unduhJalan = 0;
async function siapkanOffline(e, a) {
  if (Date.now() - _unduhJalan < 6e5 || !navigator.onLine) return;
  _unduhJalan = Date.now();
  const t = [],
    n = [],
    r = (e) => {
      e && "object" == typeof e && (e.fileId ? t.push(e.fileId) : (Array.isArray(e) ? e : Object.values(e)).forEach(r));
    };
  let l;
  ((e.tugas || [])
    .filter((e) => "selesai" !== e.status || "teknisi" !== a.role)
    .slice(0, 15)
    .forEach((e) => (r(e.units), r(e.hasil && e.hasil.foto))),
    (e.pekerjaan || []).slice(0, 10).forEach((e) => r(e.foto)),
    (e.aju || []).filter((e) => !["dibayar", "ditolak"].includes(e.status)).forEach((e) => r(e.lampiran)),
    (e.aju || []).slice(0, 10).forEach((e) => r(e.bayar && e.bayar.bukti)),
    (e.tugas || [])
      .concat(e.pekerjaan || [])
      .filter((e) => e.pdf)
      .slice(0, 6)
      .forEach((e) => n.push(e.pdf.fileId)));
  try {
    l = await caches.open("nvp-ops-berkas");
  } catch (e) {
    return;
  }
  const s = [];
  for (const e of [...new Set(t.concat(n))]) {
    if (s.length >= 40) break;
    try {
      (await l.match(new Request("/__nvp_berkas/" + e))) || s.push(e);
    } catch (e) {}
  }
  for (let e = 0; e < s.length && navigator.onLine; e += 6)
    try {
      const a = await api(
        {
          action: "opsFiles",
          token: TOKEN,
          fileIds: s.slice(e, e + 6),
        },
        90,
      );
      if (!a.ok) break;
      for (const e of Object.keys(a.files || {})) {
        const t = a.files[e];
        t.ok && (await l.put(new Request("/__nvp_berkas/" + e), new Response(b64Blob(t.b64, t.mime))));
      }
    } catch (e) {
      break;
    }
}
function bacaCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || null;
  } catch (e) {
    return null;
  }
}
function bacaPref() {
  try {
    return JSON.parse(localStorage.getItem(PREF_KEY)) || {};
  } catch (e) {
    return {};
  }
}
const salin = (e) => JSON.parse(JSON.stringify(e)),
  gantiTmp = (e, a) => JSON.parse(JSON.stringify(e).replace(/tmp-[a-z0-9]+/g, (e) => (a && a[e]) || e));
function gabungBatch(e) {
  const a = {
    changes: {},
    notifs: [],
    dibaca: [],
  };
  return (
    e.forEach((e) => {
      (Object.keys(e.changes || {}).forEach((t) => {
        ((a.changes[t] = a.changes[t] || []),
          e.changes[t].forEach((e) => {
            const n = a.changes[t].findIndex((a) => a.id === e.id);
            n < 0
              ? a.changes[t].push(e)
              : (a.changes[t][n] = {
                  ...e,
                  _base: a.changes[t][n]._base,
                });
          }));
      }),
        (a.notifs = a.notifs.concat(e.notifs || [])),
        (a.dibaca = a.dibaca.concat(e.dibaca || [])));
    }),
    a
  );
}
function terapkanAntrian(e, a) {
  const t = salin(e);
  return (
    a.forEach((e) => {
      (Object.keys(e.changes || {}).forEach((a) =>
        (e.changes[a] || []).forEach((e) => {
          const n = {
            ...e,
          };
          if ((delete n._base, n.hapus)) return void (t[a] = t[a].filter((e) => e.id !== n.id));
          const r = t[a].findIndex((e) => e.id === n.id);
          r >= 0
            ? (t[a][r] = {
                ...n,
                rev: t[a][r].rev,
              })
            : t[a].unshift(n);
        }),
      ),
        (e.dibaca || []).forEach((e) => {
          const a = t.notifs.find((a) => a.id === e);
          a && (a.read = !0);
        }));
    }),
    t
  );
}
const _berkas = new Map(),
  b64Blob = (e, a) => {
    const t = atob(e),
      n = new Uint8Array(t.length);
    for (let e = 0; e < t.length; e++) n[e] = t.charCodeAt(e);
    return new Blob([n], {
      type: a,
    });
  },
  _antreUnduh = [];
let _unduhAktif = 0,
  _unduhJadwal = null;
function mintaBerkas(e) {
  return new Promise((a, t) => {
    (_antreUnduh.push({
      fileId: e,
      res: a,
      rej: t,
    }),
      _unduhJadwal || (_unduhJadwal = setTimeout(prosesUnduh, 40)));
  });
}
async function prosesUnduh() {
  for (_unduhJadwal = null; _antreUnduh.length && _unduhAktif < 2;) {
    const e = _antreUnduh.splice(0, 6);
    (_unduhAktif++,
      (async () => {
        try {
          const a = await api(
            {
              action: "opsFiles",
              token: TOKEN,
              fileIds: e.map((e) => e.fileId),
            },
            90,
          );
          if (!a.ok) throw new Error(a.error);
          e.forEach((e) => {
            const t = a.files && a.files[e.fileId];
            t && t.ok ? e.res(t) : e.rej(new Error((t && t.error) || "gagal"));
          });
        } catch (a) {
          e.forEach((e) => e.rej(a));
        } finally {
          (_unduhAktif--, _antreUnduh.length && prosesUnduh());
        }
      })());
  }
}
async function ambilBerkas(e) {
  if (_berkas.has(e)) return _berkas.get(e);
  const a = (async () => {
    const a = new Request("/__nvp_berkas/" + e);
    try {
      const e = await caches.open("nvp-ops-berkas"),
        t = await e.match(a);
      if (t) return URL.createObjectURL(await t.blob());
    } catch (e) {}
    const t = await mintaBerkas(e),
      n = b64Blob(t.b64, t.mime);
    try {
      const e = await caches.open("nvp-ops-berkas");
      await e.put(a, new Response(n));
    } catch (e) {}
    return URL.createObjectURL(n);
  })();
  return (_berkas.set(e, a), a.catch(() => _berkas.delete(e)), a);
}
function Foto(e) {
  let { f: a, className: t = "", alt: n = "" } = e;
  const [r, l] = useState(a && a.dataUrl ? a.dataUrl : ""),
    [s, i] = useState(!1);
  return (
    useEffect(() => {
      let e = !0;
      return (
        a && a.dataUrl
          ? l(a.dataUrl)
          : a &&
            a.fileId &&
            ambilBerkas(a.fileId)
              .then((a) => {
                e && l(a);
              })
              .catch(() => {
                e && i(!0);
              }),
        () => {
          e = !1;
        }
      );
    }, [a && (a.fileId || a.dataUrl)]),
    r ? (
      <img src={r} alt={n || (a && a.name) || ""} className={t} />
    ) : (
      <div className={`${t} bg-slate-200 flex items-center justify-center text-[10px] text-slate-500`}>
        {s ? (!1 === navigator.onLine ? "Foto tampil saat online" : "Foto belum bisa dimuat") : "Memuat…"}
      </div>
    )
  );
}
async function bukaBerkas(e, a, t) {
  const n = window.open("", "_blank");
  try {
    t && t("Membuka PDF…");
    const r = await ambilBerkas(e);
    if (n) n.location.href = r;
    else {
      const e = document.createElement("a");
      ((e.href = r), (e.download = a || "laporan.pdf"), document.body.appendChild(e), e.click(), e.remove());
    }
  } catch (e) {
    (n && n.close(),
      t && t(!1 === navigator.onLine ? "PDF ini belum tersimpan di HP — buka saat ada internet." : "PDF belum bisa dibuka — coba lagi."));
  }
}
const b64ToBytes = (e) => {
    const a = "=".repeat((4 - (e.length % 4)) % 4),
      t = atob((e + a).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(t, (e) => e.charCodeAt(0));
  },
  bytesToB64 = (e) =>
    btoa(String.fromCharCode(...new Uint8Array(e)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
async function daftarPush(e) {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return "tidak-didukung";
  if ("undefined" == typeof Notification || "granted" !== Notification.permission) return "belum-izin";
  const a = await navigator.serviceWorker.ready,
    t =
      e.pushKey ||
      (
        await api({
          action: "opsPushKey",
        })
      ).key;
  let n = await a.pushManager.getSubscription();
  (n && n.options && n.options.applicationServerKey && bytesToB64(n.options.applicationServerKey) !== t && (await n.unsubscribe(), (n = null)),
    n ||
      (n = await a.pushManager.subscribe({
        userVisibleOnly: !0,
        applicationServerKey: b64ToBytes(t),
      })));
  const r = await api({
    action: "opsSubscribe",
    token: e.token,
    sub: n.toJSON(),
  });
  if (!r.ok) return "gagal";
  const l = await caches.open("nvp-ops-meta");
  return (
    await l.put(
      new Request("/__nvp_meta"),
      new Response(
        JSON.stringify({
          api: API_URL,
          pushToken: r.pushToken,
          key: t,
        }),
      ),
    ),
    "ok"
  );
}
async function lepasPush(e) {
  try {
    const a = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration()),
      t = a && a.pushManager && (await a.pushManager.getSubscription());
    (await api({
      action: "opsUnsubscribe",
      token: e.token,
      endpoint: t ? t.endpoint : "",
      logout: !0,
    }),
      t && (await t.unsubscribe()));
    const n = await caches.open("nvp-ops-meta");
    await n.delete(new Request("/__nvp_meta"));
  } catch (e) {}
}
const Ico = (e) => {
    let { d: a, size: t = 20, className: n = "" } = e;
    return (
      <svg
        width={t}
        height={t}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={n}
      >
        {a}
      </svg>
    );
  },
  I = {
    home: (
      <React.Fragment>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
      </React.Fragment>
    ),
    clip: (
      <React.Fragment>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4h6v3H9zM9 12l2 2 4-4" />
      </React.Fragment>
    ),
    plus: (
      <React.Fragment>
        <path d="M12 5v14M5 12h14" />
      </React.Fragment>
    ),
    wallet: (
      <React.Fragment>
        <rect x="3" y="6" width="18" height="14" rx="2" />
        <path d="M3 10h18M16 15h2" />
      </React.Fragment>
    ),
    user: (
      <React.Fragment>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </React.Fragment>
    ),
    bell: (
      <React.Fragment>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
        <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
      </React.Fragment>
    ),
    back: (
      <React.Fragment>
        <path d="M15 18l-6-6 6-6" />
      </React.Fragment>
    ),
    check: (
      <React.Fragment>
        <path d="M20 6 9 17l-5-5" />
      </React.Fragment>
    ),
    x: (
      <React.Fragment>
        <path d="M18 6 6 18M6 6l12 12" />
      </React.Fragment>
    ),
    cam: (
      <React.Fragment>
        <path d="M4 7h3l2-3h6l2 3h3v13H4z" />
        <circle cx="12" cy="13" r="4" />
      </React.Fragment>
    ),
    galeri: (
      <React.Fragment>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="2" />
        <path d="M21 17l-5-5-9 8" />
      </React.Fragment>
    ),
    folder: (
      <React.Fragment>
        <path d="M3 6h6l2 2h10v11H3z" />
      </React.Fragment>
    ),
    file: (
      <React.Fragment>
        <path d="M6 2h9l5 5v15H6z" />
        <path d="M14 2v6h6" />
      </React.Fragment>
    ),
    wrench: (
      <React.Fragment>
        <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />
      </React.Fragment>
    ),
    send: (
      <React.Fragment>
        <path d="M22 2 11 13" />
        <path d="M22 2 15 22l-4-9-9-4z" />
      </React.Fragment>
    ),
    trash: (
      <React.Fragment>
        <path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15" />
      </React.Fragment>
    ),
    cash: (
      <React.Fragment>
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <circle cx="12" cy="12" r="3" />
      </React.Fragment>
    ),
    chev: (
      <React.Fragment>
        <path d="M9 18l6-6-6-6" />
      </React.Fragment>
    ),
    inbox: (
      <React.Fragment>
        <path d="M22 12h-6l-2 3h-4l-2-3H2" />
        <path d="M5.5 5h13L22 12v7H2v-7z" />
      </React.Fragment>
    ),
    history: (
      <React.Fragment>
        <path d="M3 3v5h5" />
        <path d="M3.05 13A9 9 0 1 0 6 5.3L3 8" />
        <path d="M12 7v5l3 3" />
      </React.Fragment>
    ),
    calendar: (
      <React.Fragment>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </React.Fragment>
    ),
    approve: (
      <React.Fragment>
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </React.Fragment>
    ),
    help: (
      <React.Fragment>
        <circle cx="12" cy="12" r="10" />
        <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
        <path d="M12 17h.01" />
      </React.Fragment>
    ),
    alert: (
      <React.Fragment>
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
        <path d="M12 9v4M12 17h.01" />
      </React.Fragment>
    ),
    team: (
      <React.Fragment>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21a7 7 0 0 1 14 0" />
        <path d="M16 3.1a4 4 0 0 1 0 7.8M22 21a7 7 0 0 0-4-6.3" />
      </React.Fragment>
    ),
  },
  Badge = (e) => {
    let { map: a, status: t } = e;
    const n = a[t] || ["?", "slate"];
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${TONE[n[1]]}`}>{n[0]}</span>
    );
  },
  Kosong = (e) => {
    let { teks: a } = e;
    return <div className="bg-white/60 border border-dashed border-slate-300 rounded-2xl p-6 text-center text-sm text-slate-500">{a}</div>;
  },
  Seksi = (e) => {
    let { judul: a, children: t, aksi: n } = e;
    return (
      <section className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">{a}</h3>
          {n}
        </div>
        {t}
      </section>
    );
  },
  Baris = (e) => {
    let { k: a, v: t } = e;
    return (
      <div className="flex justify-between gap-4 py-1.5 text-sm border-b border-slate-100 last:border-0">
        <span className="text-slate-500 shrink-0">{a}</span>
        <span className="text-right font-semibold break-words min-w-0">{t}</span>
      </div>
    );
  },
  Bar = (e) => {
    let { pct: a, tone: t = "bg-red-600" } = e;
    return (
      <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
        <div
          className={`h-2 rounded-full ${100 === a ? "bg-emerald-500" : t}`}
          style={{
            width: `${a}%`,
          }}
        />
      </div>
    );
  },
  Kembali = (e) => {
    let { onClick: a, teks: t = "Kembali" } = e;
    return (
      <button
        onClick={a}
        className="inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-sm font-bold text-slate-600 shadow-sm active:bg-slate-50"
      >
        <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
          <Ico d={I.back} size={16} />
        </span>
        {t}
      </button>
    );
  },
  inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-500",
  Lab = (e) => {
    let { t: a, hint: t, children: n } = e;
    return (
      <label className="block">
        <span className="text-xs font-bold text-slate-600">{a}</span>
        {t && (
          <span className="text-[11px] text-slate-400">
            {" — "}
            {t}
          </span>
        )}
        <div className="mt-1">{n}</div>
      </label>
    );
  },
  btnUtama = "w-full py-3.5 rounded-2xl bg-red-600 text-white font-black flex items-center justify-center gap-2 disabled:opacity-40",
  btnGaris = "w-full py-3 rounded-2xl border border-slate-300 text-slate-700 font-bold text-sm";
function Segmen(e) {
  let { value: a, options: t, onChange: n, label: r } = e;
  return (
    <div role="group" aria-label={r} className="flex flex-wrap gap-1.5">
      {t.map((e) => {
        const t = a === e,
          r = !["Normal", "Baik", "Ada & tersegel"].includes(e);
        return (
          <button
            key={e}
            type="button"
            onClick={() => n(e)}
            className={
              "px-3 py-2 rounded-lg text-xs font-bold border " +
              (t
                ? r
                  ? "bg-rose-600 text-white border-rose-600"
                  : "bg-emerald-600 text-white border-emerald-600"
                : "bg-white text-slate-600 border-slate-200")
            }
          >
            {e}
          </button>
        );
      })}
    </div>
  );
}
function FotoInput(e) {
  // galeri: tampilkan juga tombol "Galeri" (pilih foto/tangkapan layar yang sudah ada di HP, mis. bukti transfer)
  let { label: a, list: t, setList: n, max: r = 6, galeri: g } = e;
  const l = useRef(null),
    lg = useRef(null);
  const tambah = async (e) => {
    const a = Array.from(e.target.files || []);
    e.target.value = "";
    const l = [];
    for (const e of a.slice(0, r - t.length))
      try {
        l.push(await resizeImage(e));
      } catch (e) {}
    n([...t, ...l].slice(0, r));
  };
  return (
    <div>
      <div className="text-xs font-bold text-slate-600 mb-1.5">
        {a}{" "}
        <span className="font-medium text-slate-400">
          {"(maks. "}
          {r}
          {" foto)"}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {t.map((e, a) => (
          <div key={a} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200">
            <Foto f={e} className="w-full h-full object-cover" />
            <button
              type="button"
              aria-label="Hapus foto"
              onClick={() => n(t.filter((e, t) => t !== a))}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center"
            >
              <Ico d={I.x} size={14} />
            </button>
          </div>
        ))}
        {t.length < r && (
          <button
            type="button"
            onClick={() => l.current && l.current.click()}
            className="aspect-square rounded-xl border-2 border-dashed border-slate-300 text-slate-500 flex flex-col items-center justify-center text-[11px] font-bold"
          >
            <Ico d={I.cam} />
            {g ? "Kamera" : "Foto"}
          </button>
        )}
        {g && t.length < r && (
          <button
            type="button"
            onClick={() => lg.current && lg.current.click()}
            className="aspect-square rounded-xl border-2 border-dashed border-slate-300 text-slate-500 flex flex-col items-center justify-center text-[11px] font-bold"
          >
            <Ico d={I.galeri} />
            Galeri
          </button>
        )}
      </div>
      <input ref={l} type="file" accept="image/*" capture="environment" multiple={!0} className="hidden" onChange={tambah} />
      {g && <input ref={lg} type="file" accept="image/*" multiple={!0} className="hidden" aria-label={a + " dari galeri"} onChange={tambah} />}
    </div>
  );
}
function BarisApar(e) {
  let { rows: a, setRows: t } = e;
  const n = (e, n, r) =>
    t(
      a.map((a, t) =>
        t === e
          ? {
              ...a,
              [n]: r,
            }
          : a,
      ),
    );
  return (
    <div className="space-y-2.5">
      {a.map((e, r) => (
        <div key={r} className="bg-slate-50 rounded-xl p-2.5 space-y-2">
          <div className="flex gap-2">
            <select aria-label={`Type APAR ${r + 1}`} value={e.type} onChange={(e) => n(r, "type", e.target.value)} className={inp}>
              <option value="">— Type APAR —</option>
              {TYPE_APAR.map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
            {a.length > 1 && (
              <button type="button" aria-label="Hapus baris" onClick={() => t(a.filter((e, a) => a !== r))} className="px-2 text-slate-400">
                <Ico d={I.trash} size={18} />
              </button>
            )}
          </div>
          <div className="grid grid-cols-[1fr_96px] gap-2">
            <select aria-label={`Berat ${r + 1}`} value={e.berat} onChange={(e) => n(r, "berat", e.target.value)} className={inp}>
              <option value="">— Berat —</option>
              {BERAT_APAR.map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
            <input
              aria-label={`Jumlah ${r + 1}`}
              type="number"
              inputMode="numeric"
              min="1"
              value={e.jumlah}
              onChange={(e) => n(r, "jumlah", e.target.value)}
              placeholder="Jumlah"
              className={inp}
            />
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          t([
            ...a,
            {
              type: "",
              berat: "",
              jumlah: "",
            },
          ])
        }
        className="text-sm font-bold text-red-600"
      >
        + Tambah type/berat lain
      </button>
    </div>
  );
}
function App(e) {
  let { awal: a } = e;
  const t = useRef(a || {}).current,
    [n, r] = useState(t.sesi || null),
    [l, s] = useState(t.data || KOSONG),
    [i, c] = useState(bacaPref),
    [m, o] = useState({
      status: "ok",
      antri: (t.antrian || []).length,
    }),
    [u, d] = useState({
      name: "home",
    }),
    [p, k] = useState(null),
    [g, b] = useState(""),
    [R, E] = useState(null),
    [f, h] = useState("undefined" != typeof Notification ? Notification.permission : "unsupported"),
    [x, N] = useState(!1 !== navigator.onLine),
    [y, v] = useState(!1),
    j = useRef(null),
    w = useRef(l),
    P = useRef(n),
    T = useRef(t.antrian || []),
    S = useRef(!1),
    A = useRef(null),
    D = useRef([]),
    C = useRef(t.ver || ""),
    B = useRef(null);
  ((w.current = l), (P.current = n), (j.current = u), (USERS = l.users || []), (TOKEN = n ? n.token : ""));
  const K = n
      ? {
          ...n.user,
          id: n.user.username,
        }
      : null,
    L = () => {
      (clearTimeout(B.current), (B.current = null));
      const e = {
        sesi: P.current,
        data: w.current,
        ver: C.current,
        antrian: D.current.concat(T.current),
      };
      return idbSet(CACHE_KEY, salin(e))
        .then(() => {
          try {
            localStorage.removeItem(CACHE_KEY);
          } catch (e) {}
        })
        .catch(() => {
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(e));
          } catch (e) {
            b("Memori HP penuh — sambungkan internet agar foto segera terkirim.");
          }
        });
    };
  (useEffect(() => {
    (clearTimeout(B.current), (B.current = setTimeout(L, 250)));
  }, [l, n, m]),
    useEffect(() => {
      const e = () => {
          B.current && L();
        },
        a = () => {
          "hidden" === document.visibilityState && e();
        };
      return (
        document.addEventListener("visibilitychange", a),
        window.addEventListener("pagehide", e),
        () => {
          (document.removeEventListener("visibilitychange", a), window.removeEventListener("pagehide", e));
        }
      );
    }, []),
    useEffect(() => {
      try {
        localStorage.setItem(PREF_KEY, JSON.stringify(i));
      } catch (e) {}
    }, [i]),
    useEffect(() => {
      if (!g) return;
      const e = setTimeout(() => b(""), 3500);
      return () => clearTimeout(e);
    }, [g]));
  const M = (e, a) => {
      (d({
        name: e,
        ...(a || {}),
      }),
        location.hash && history.replaceState(null, "", location.pathname),
        window.scrollTo(0, 0));
    },
    $ = async (e) => {
      if (S.current || !P.current) return;
      if (!T.current.length && !e) return;
      S.current = !0;
      const a = ambilPotongan(T.current);
      ((D.current = a),
        o({
          status: "sync",
          antri: a.length + T.current.length,
        }));
      try {
        const e = await api(
          {
            action: "opsSync",
            token: P.current.token,
            ver: a.length ? "" : C.current,
            ...gabungBatch(a),
          },
          120,
        );
        if (!e.ok) {
          if ("AUTH" === e.error) return ((T.current = a.concat(T.current)), void z());
          throw new Error(e.error || "respon tidak valid");
        }
        if (e.same)
          return (
            o({
              status: "ok",
              antri: T.current.length,
              waktu: Date.now(),
            }),
            void N(!0)
          );
        C.current = e.ver || "";
        const t = e.idMap || {};
        (simpanFotoSendiri(
          a.map((e) => gantiTmp(e, t)),
          e.data,
        ),
          (T.current = T.current.map((e) => gantiTmp(e, t))));
        const n = terapkanAntrian(e.data, T.current);
        ((w.current = n),
          s(n),
          d((e) =>
            e.id && t[e.id]
              ? {
                  ...e,
                  id: t[e.id],
                }
              : e.dari && t[e.dari]
                ? {
                    ...e,
                    dari: t[e.dari],
                  }
                : e,
          ),
          e.conflicts && e.conflicts.length && b(e.conflicts[0].pesan),
          o({
            status: "ok",
            antri: T.current.length,
            waktu: Date.now(),
          }),
          N(!0),
          T.current.length || setTimeout(() => siapkanOffline(w.current, P.current.user).catch(() => {}), 1500));
      } catch (e) {
        ((T.current = a.concat(T.current)),
          o({
            status: "offline",
            antri: T.current.length,
          }),
          !1 === navigator.onLine && N(!1),
          clearTimeout(A.current),
          (A.current = setTimeout(() => $(!0), 2e4)));
      } finally {
        ((D.current = []), (S.current = !1), T.current.length && _() && setTimeout(() => $(), 200));
      }
    },
    _ = () => !1 !== navigator.onLine;
  useEffect(() => {
    const e = (e) => {
      (e.preventDefault(), E(e));
    };
    window.addEventListener("beforeinstallprompt", e);
    const a = () => {
      const e = /^#\/(tugas|aju|pekerjaan)\/(.+)$/.exec(location.hash);
      e &&
        d({
          name: e[1],
          id: decodeURIComponent(e[2]),
        });
    };
    (a(), window.addEventListener("hashchange", a));
    const t = (e) => {
      if ((e.data && "refresh" === e.data.type && $(!0), e.data && e.data.open)) {
        const t = e.data.open.replace(/^.*#/, "#");
        (location.hash !== t ? (location.hash = t) : a(), $(!0));
      }
    };
    navigator.serviceWorker && navigator.serviceWorker.addEventListener("message", t);
    const n = !(!navigator.serviceWorker || !navigator.serviceWorker.controller),
      r = () => {
        if (!n) return;
        const e = j.current || {};
        ["buatTugas", "uploadPekerjaan", "formAju", "formKas"].includes(e.name) ||
        (e.id && ["tugas", "aju"].includes(e.name)) ||
        document.querySelector("video")
          ? v(!0)
          : L().finally(() => location.reload());
      };
    navigator.serviceWorker && navigator.serviceWorker.addEventListener("controllerchange", r);
    const l = () => {
        navigator.serviceWorker &&
          navigator.serviceWorker
            .getRegistration()
            .then((e) => e && e.update())
            .catch(() => {});
      },
      s = setInterval(l, 18e5),
      i = () => {
        (N(!0), $(!0));
      },
      c = () => N(!1);
    window.addEventListener("offline", c);
    const m = () => {
      "visible" === document.visibilityState && ($(!0), l());
    };
    (window.addEventListener("online", i), document.addEventListener("visibilitychange", m));
    const o = setInterval(() => {
      "visible" === document.visibilityState && $(!0);
    }, 45e3);
    return (
      P.current && ($(!0), "undefined" != typeof Notification && "granted" === Notification.permission && daftarPush(P.current).catch(() => {})),
      () => {
        (window.removeEventListener("beforeinstallprompt", e),
          window.removeEventListener("hashchange", a),
          navigator.serviceWorker && navigator.serviceWorker.removeEventListener("message", t),
          window.removeEventListener("online", i),
          window.removeEventListener("offline", c),
          document.removeEventListener("visibilitychange", m),
          clearInterval(o),
          clearInterval(s),
          navigator.serviceWorker && navigator.serviceWorker.removeEventListener("controllerchange", r));
      }
    );
  }, []);
  const F = (e, a) => {
      const t = w.current,
        n = salin(t),
        r = e(n) || [],
        l = {};
      (["tugas", "pekerjaan", "aju", "kasKeluar"].forEach((e) => {
        const a = new Map(t[e].map((e) => [e.id, e])),
          r = n[e]
            .filter((e) => JSON.stringify(a.get(e.id)) !== JSON.stringify(e))
            .map((e) => ({
              ...e,
              _base: (a.get(e.id) || {}).rev || 0,
            }));
        r.length && (l[e] = r);
      }),
        Object.keys(l).forEach((e) => {
          ((l[e] = l[e].filter((a) => {
            for (const t of T.current) {
              const n = (t.changes || {})[e] || [],
                r = n.findIndex((e) => e.id === a.id);
              if (r >= 0)
                return (
                  (n[r] = {
                    ...a,
                    _base: n[r]._base,
                  }),
                  !1
                );
            }
            return !0;
          })),
            l[e].length || delete l[e]);
        }),
        (Object.keys(l).length || r.length) &&
          T.current.push({
            changes: l,
            notifs: r.map((e) => ({
              ...e,
              dari: K.id,
              cid: tmpId(),
            })),
            dibaca: [],
          }),
        ["tugas", "aju", "kasKeluar"].forEach((e) => {
          n[e] = n[e].filter((e) => !e.hapus);
        }),
        (w.current = n),
        s(n),
        L(),
        o((e) => ({
          ...e,
          antri: T.current.length,
        })),
        $(),
        a && b(!1 === navigator.onLine ? "Tersimpan di HP (offline) — dikirim otomatis saat ada internet" : a));
    },
    U = (e) => {
      if (!e.length) return;
      T.current.push({
        changes: {},
        notifs: [],
        dibaca: e,
      });
      const a = {
        ...w.current,
        notifs: w.current.notifs.map((a) =>
          e.includes(a.id)
            ? {
                ...a,
                read: !0,
              }
            : a,
        ),
      };
      ((w.current = a), s(a), $());
    },
    O = (e, a, t) => {
      e.history = [
        ...(e.history || []),
        {
          t: nowIso(),
          by: K.id,
          action: a,
          note: t || "",
        },
      ];
    },
    H = (e) => {
      const a = Math.round(Number(e.amount) || 0) + Math.round(Number(e.ppn) || 0),
        t = "kas" === e.sumber ? a : "campuran" === e.sumber ? Math.round(Number(e.bayarKas) || 0) : 0;
      return {
        total: a,
        nominal: t,
        talangan: ["talangan", "campuran"].includes(e.sumber) ? a - t : 0,
        utang: "utang" === e.sumber ? a : 0,
      };
    },
    J = () => {
      ((T.current = []),
        (C.current = ""),
        (P.current = null),
        (w.current = KOSONG),
        r(null),
        s(KOSONG),
        d({
          name: "home",
        }));
      try {
        caches.delete("nvp-ops-berkas");
      } catch (e) {}
      (_berkas.clear(), location.hash && history.replaceState(null, "", location.pathname));
    },
    z = () => {
      const e = T.current;
      (e.length &&
        P.current &&
        idbSet(TERTUNDA_KEY, {
          username: P.current.user.username,
          antrian: salin(e),
        }).catch(() => {}),
        b(
          e.length
            ? "Sesi berakhir. Masuk lagi dengan akun yang sama — pekerjaan yang belum terkirim akan dikirim otomatis."
            : "Sesi berakhir (password diganti atau akun dihapus). Silakan masuk lagi.",
        ),
        J());
    };
  if (!K)
    return (
      <Login
        onMasuk={async (e, a) => {
          let t;
          try {
            t = await api({
              action: "opsLogin",
              username: e,
              password: a,
            });
          } catch (e) {
            return !1 === navigator.onLine
              ? "Tidak ada internet. Masuk pertama kali butuh internet."
              : "Tidak dapat terhubung ke server. Periksa koneksi internet.";
          }
          if (!t.ok)
            return "AUTH" === t.error
              ? "Username atau password salah."
              : "BUKAN_AKUN_APLIKASI" === t.error
                ? "Akun ini untuk portal keuangan di website, bukan untuk aplikasi."
                : "Server: " + t.error;
          const n = {
            token: t.token,
            user: t.user,
            pushKey: t.pushKey,
          };
          C.current = "";
          let l = [];
          try {
            const e = await idbGet(TERTUNDA_KEY);
            e && e.username === t.user.username && Array.isArray(e.antrian) && (l = e.antrian);
          } catch (e) {}
          ((T.current = l), (P.current = n));
          const i = l.length ? terapkanAntrian(t.data, l) : t.data;
          ((w.current = i),
            r(n),
            s(i),
            d({
              name: "home",
            }),
            o({
              status: "ok",
              antri: l.length,
              waktu: Date.now(),
            }),
            L());
          try {
            navigator.storage && navigator.storage.persist && navigator.storage.persist();
          } catch (e) {}
          return (
            l.length &&
              (idbSet(TERTUNDA_KEY, null).catch(() => {}),
              setTimeout(() => {
                ($(), b(`${l.length} pekerjaan yang belum terkirim sedang dikirim`));
              }, 300)),
            "undefined" != typeof Notification && "granted" === Notification.permission && daftarPush(n).catch(() => {}),
            ""
          );
        }}
      />
    );
  if (p) return <Laporan doc={p} st={l} onTutup={() => k(null)} />;
  const G = (l.notifs || []).filter((e) => e.toRole === K.role && (!e.toUser || e.toUser === K.id)),
    W = G.filter((e) => !e.read).length,
    Y = async () => {
      if ("undefined" == typeof Notification || !("serviceWorker" in navigator))
        return void b("HP/browser ini belum mendukung notifikasi. Di iPhone, pasang aplikasi ke Layar Utama dulu.");
      const e = await Notification.requestPermission();
      if ((h(e), "granted" === e))
        try {
          const e = await daftarPush(P.current);
          b("ok" === e ? "Notifikasi HP aktif — muncul juga saat layar terkunci" : "Notifikasi belum bisa didaftarkan (" + e + ").");
        } catch (e) {
          b("Gagal mendaftarkan notifikasi: " + e.message);
        }
      else b("Notifikasi tidak diizinkan.");
    },
    V = !(i.panduanTutup || {})[K.id],
    q = {
      sinkron: m,
      kirim: $,
      tesNotif: async () => {
        try {
          "granted" !== Notification.permission && (await Y());
          const e = await api({
            action: "opsTestPush",
            token: P.current.token,
          });
          b(
            e.ok
              ? e.devices
                ? `Notifikasi uji dikirim ke ${e.devices} perangkat — kunci layar HP untuk melihatnya`
                : "Belum ada HP terdaftar untuk akun ini — tekan Izinkan notifikasi dulu"
              : "Gagal: " + e.error,
          );
        } catch (e) {
          b("Tidak dapat terhubung ke server.");
        }
      },
      panduanTampil: V,
      tutupPanduan: () =>
        c((e) => ({
          ...e,
          panduanTutup: {
            ...(e.panduanTutup || {}),
            [K.id]: !0,
          },
        })),
      st: l,
      me: K,
      go: M,
      setLaporan: k,
      setToast: b,
      simpanPekerjaan: (e) =>
        F((a) => {
          const t = tmpId();
          (a.pekerjaan.unshift({
            ...e,
            id: t,
            teknisiId: K.id,
            createdAt: nowIso(),
            taskId: null,
          }),
            setTimeout(
              () =>
                M("pekerjaan", {
                  id: t,
                }),
              0,
            ));
          const n = sum(e.rows, (e) => e.jumlah);
          return (adaOperation() ? ["manager", "operation"] : ["manager"]).map((a) => ({
            toRole: a,
            title: `Pekerjaan ${e.jenis.toLowerCase()} baru`,
            body: `${K.name}: ${e.konsumen} · ${n} APAR — siap dijadwalkan pemeriksaan`,
            link: "pekerjaan/" + t,
          }));
        }, "Laporan kerja dikirim — PDF dokumentasi dibuat otomatis di Drive"),
      simpanTugas: (e) =>
        F(
          (a) => {
            const t = tmpId(),
              ops = adaOperation(),
              langsung = !ops && e.usulanIds.length > 0,
              nama = JENIS_TUGAS[jenisTugas(e)].toLowerCase();
            if (
              (a.tugas.unshift({
                ...e,
                id: t,
                status: langsung ? "baru" : "cek_ops",
                teknisiIds: langsung ? e.usulanIds : [],
                catatanOps: "",
                operationId: null,
                dibuatOleh: K.id,
                history: [
                  {
                    t: nowIso(),
                    by: K.id,
                    action: (e.sumber ? "Tugas dibuat dari " + e.sumber : "Tugas dibuat") + (langsung ? ", dikirim ke teknisi" : ", dikirim ke Operation"),
                    note: e.catatan || "",
                  },
                ],
              }),
              e.sumber)
            ) {
              const n = a.pekerjaan.find((a) => a.id === e.sumber);
              n && (n.taskId = t);
            }
            setTimeout(
              () =>
                M("tugas", {
                  id: t,
                }),
              0,
            );
            const n = `${e.tempat} · ${e.jumlah} APAR · mulai ${fmtDate(e.tglMulai)}`;
            return langsung
              ? e.usulanIds.map((a) => ({
                  toRole: "teknisi",
                  toUser: a,
                  title: `Tugas ${nama} baru`,
                  body: n,
                  link: "tugas/" + t,
                }))
              : [
                  {
                    toRole: ops ? "operation" : "manager",
                    title: `Tugas ${nama} perlu dicek`,
                    body: n + " — tunjuk teknisi",
                    link: "tugas/" + t,
                  },
                ];
          },
          adaOperation() ? "Tugas dikirim ke Operation" : "Tugas dikirim ke teknisi",
        ),
      tunjukTeknisi: (e, x) =>
        F((a) => {
          const t = a.tugas.find((a) => a.id === e);
          if (!t) return [];
          (Object.assign(t, {
            teknisiIds: x.teknisiIds,
            tglMulai: x.tglMulai,
            tglSelesai: x.tglSelesai,
            catatanOps: x.catatanOps || "",
            operationId: K.id,
            status: "baru",
          }),
            O(t, `Dicek ${ROLES[K.role]}, teknisi ditunjuk`, x.teknisiIds.map((e) => userById(e).name).join(", ") + (x.catatanOps ? " — " + x.catatanOps : "")));
          const nama = JENIS_TUGAS[jenisTugas(t)].toLowerCase(),
            n = `${t.tempat} · ${t.jumlah} APAR · mulai ${fmtDate(t.tglMulai)}`;
          return [
            ...x.teknisiIds.map((a) => ({
              toRole: "teknisi",
              toUser: a,
              title: `Tugas ${nama} baru`,
              body: n,
              link: "tugas/" + e,
            })),
            ...("operation" === K.role
              ? [
                  {
                    toRole: "manager",
                    title: "Teknisi sudah ditunjuk",
                    body: `${t.tempat}: ${x.teknisiIds.map((e) => userById(e).name).join(", ")} — oleh ${K.name}`,
                    link: "tugas/" + e,
                  },
                ]
              : []),
          ];
        }, "Tugas dikirim ke teknisi"),
      terimaTugas: (e) =>
        F((a) => {
          const t = a.tugas.find((a) => a.id === e),
            n = t.operationId && "operation" === userById(t.operationId).role;
          return (
            (t.status = "dikerjakan"),
            O(t, "Tugas diterima teknisi"),
            [
              {
                toRole: n ? "operation" : "manager",
                ...(n
                  ? {
                      toUser: t.operationId,
                    }
                  : {}),
                title: "Tugas diterima",
                body: `${K.name}: ${t.tempat}`,
                link: "tugas/" + e,
              },
            ]
          );
        }, "Tugas diterima"),
      simpanUnit: (e, a, t) =>
        F(
          (n) => (
            (n.tugas.find((a) => a.id === e).units[a] = {
              ...t,
              t: Date.now(),
              by: K.id,
            }),
            []
          ),
        ),
      kirimHasil: (e, h) =>
        F((a) => {
          const t = a.tugas.find((a) => a.id === e);
          if (!t) return [];
          const ops = adaOperation();
          (h &&
            (t.hasil = {
              ...h,
              oleh: K.id,
            }),
            (t.status = ops ? "cek_hasil" : "diteruskan"),
            (t.dikirimAt = nowIso()));
          let n;
          if (tugasKerja(t)) n = `${sum(t.hasil.rows, (e) => e.jumlah)} dari ${t.jumlah} APAR dikerjakan`;
          else {
            const e = t.units.filter(unitLayak).length;
            n = `${e} layak, ${t.units.length - e} tidak layak`;
          }
          O(t, ops ? "Hasil dikirim ke Operation" : "Hasil dikirim ke Administration", n);
          const r = ops && t.operationId && "operation" === userById(t.operationId).role;
          return [
            {
              toRole: ops ? "operation" : "manager",
              ...(r
                ? {
                    toUser: t.operationId,
                  }
                : {}),
              title: `Hasil ${JENIS_TUGAS[jenisTugas(t)].toLowerCase()} masuk`,
              body: `${K.name} · ${t.tempat}: ${n}`,
              link: "tugas/" + e,
            },
          ];
        }, "Hasil terkirim — laporan PDF dibuat otomatis di Drive"),
      teruskanTugas: (e, c) =>
        F((a) => {
          const t = a.tugas.find((a) => a.id === e);
          return t
            ? ((t.status = "diteruskan"),
              O(t, "Hasil diteruskan ke Administration", c),
              [
                {
                  toRole: "manager",
                  title: `Tugas ${JENIS_TUGAS[jenisTugas(t)].toLowerCase()} siap diselesaikan`,
                  body: `${t.tempat} — sudah dicek ${K.name}${c ? ": " + c : ""}`,
                  link: "tugas/" + e,
                },
              ])
            : [];
        }, "Diteruskan ke Administration"),
      kembalikanTugas: (e, c) =>
        F((a) => {
          const t = a.tugas.find((a) => a.id === e);
          if (!t) return [];
          const keTeknisi = "cek_hasil" === t.status || !adaOperation(),
            nama = JENIS_TUGAS[jenisTugas(t)].toLowerCase();
          return keTeknisi
            ? ((t.status = "dikerjakan"),
              O(t, "Dikembalikan ke teknisi", c),
              t.teknisiIds.map((a) => ({
                toRole: "teknisi",
                toUser: a,
                title: `Hasil ${nama} dikembalikan`,
                body: `${t.tempat}${c ? ": " + c : ""} — perbaiki lalu kirim ulang`,
                link: "tugas/" + e,
              })))
            : ((t.status = "cek_hasil"),
              O(t, "Dikembalikan ke Operation", c),
              [
                {
                  toRole: "operation",
                  title: `Hasil ${nama} dikembalikan Administration`,
                  body: `${t.tempat}${c ? ": " + c : ""}`,
                  link: "tugas/" + e,
                },
              ]);
        }, "Tugas dikembalikan"),
      selesaikanTugas: (e) =>
        F((a) => {
          const t = a.tugas.find((a) => a.id === e);
          if (!t) return [];
          ((t.status = "selesai"), (t.selesaiAt = nowIso()), O(t, "Tugas diselesaikan"));
          const n = JENIS_TUGAS[jenisTugas(t)];
          return [
            {
              toRole: "direktur",
              title: `${n} selesai`,
              body: `${t.tempat} · ${t.jumlah} APAR — laporan PDF di Drive`,
              link: "tugas/" + e,
            },
          ];
        }, "Tugas selesai"),
      hapusTugas: (e) =>
        F((a) => {
          const t = a.tugas.find((a) => a.id === e);
          return t
            ? ((t.hapus = !0),
              a.pekerjaan.forEach((a) => {
                a.taskId === e && (a.taskId = null);
              }),
              setTimeout(() => M("tugas"), 0),
              "selesai" === t.status
                ? []
                : t.teknisiIds.map((e) => ({
                    toRole: "teknisi",
                    toUser: e,
                    title: `Tugas ${JENIS_TUGAS[jenisTugas(t)].toLowerCase()} dibatalkan`,
                    body: `${t.tempat} · ${fmtDate(t.tglMulai)} — dihapus oleh ${K.name}`,
                    link: "",
                  })))
            : [];
        }, "Tugas dihapus"),
      simpanAju: (e, a) =>
        F((t) => {
          const n = sum(e.rincian, (e) => e.jumlah);
          if (a) {
            const r = t.aju.find((e) => e.id === a);
            return (
              Object.assign(r, e, {
                total: n,
                status: "teknisi" === K.role ? "cek_manager" : "menunggu_direktur",
              }),
              O(r, "Direvisi & diajukan ulang"),
              setTimeout(
                () =>
                  M("aju", {
                    id: a,
                  }),
                0,
              ),
              [
                "teknisi" === K.role
                  ? {
                      toRole: "manager",
                      title: "Revisi pengajuan gaji",
                      body: `${K.name} · ${fmt(n)}`,
                      link: "aju/" + a,
                    }
                  : {
                      toRole: "direktur",
                      title: "Revisi pengajuan pembayaran",
                      body: `${r.keperluan} · ${fmt(n)}`,
                      link: "aju/" + a,
                    },
              ]
            );
          }
          const r = tmpId(),
            l = {
              ...e,
              id: r,
              total: n,
              pemohonId: K.id,
              createdAt: nowIso(),
              status: "teknisi" === K.role ? "cek_manager" : "menunggu_direktur",
              history: [
                {
                  t: nowIso(),
                  by: K.id,
                  action: "gaji" === e.jenis ? "Mengajukan gaji" : "Mengajukan pembayaran",
                  note: "",
                },
              ],
            };
          return (
            t.aju.unshift(l),
            setTimeout(
              () =>
                M("aju", {
                  id: r,
                }),
              0,
            ),
            "teknisi" === K.role
              ? [
                  {
                    toRole: "manager",
                    title: "Pengajuan gaji perlu diperiksa",
                    body: `${K.name} · ${l.keperluan} · ${fmt(n)}`,
                    link: "aju/" + r,
                  },
                ]
              : [
                  {
                    toRole: "direktur",
                    title: "Pengajuan pembayaran baru",
                    body: `${l.keperluan} · ${fmt(n)}`,
                    link: "aju/" + r,
                  },
                ]
          );
        }, "Pengajuan terkirim"),
      hapusAju: (e) =>
        F((a) => {
          const t = a.aju.find((a) => a.id === e);
          if (!t) return [];
          if (((t.hapus = !0), setTimeout(() => M("aju"), 0), String(e).startsWith("tmp-"))) return [];
          const n = [];
          return (
            ["cek_manager", "menunggu_direktur"].includes(t.status) &&
              n.push({
                toRole: "manager",
                title: "Pengajuan gaji dibatalkan",
                body: `${K.name} menghapus ${t.keperluan} · ${fmt(t.total)}`,
                link: "",
              }),
            "menunggu_direktur" === t.status &&
              n.push({
                toRole: "direktur",
                title: "Pengajuan gaji dibatalkan",
                body: `${K.name} menghapus ${t.keperluan} · ${fmt(t.total)}`,
                link: "",
              }),
            n
          );
        }, "Pengajuan gaji dihapus"),
      teruskan: (e, a) =>
        F((t) => {
          const n = t.aju.find((a) => a.id === e);
          return (
            (n.status = "menunggu_direktur"),
            O(n, "Diperiksa Administration, diteruskan ke Direktur", a),
            [
              {
                toRole: "direktur",
                title: "Pengajuan gaji menunggu pembayaran",
                body: `${userById(n.pemohonId).name} · ${n.keperluan} · ${fmt(n.total)}`,
                link: "aju/" + e,
              },
              {
                toRole: "teknisi",
                toUser: n.pemohonId,
                title: "Gaji diteruskan ke Direktur",
                body: n.keperluan,
                link: "aju/" + e,
              },
            ]
          );
        }, "Diteruskan ke Direktur"),
      kembalikan: (e, a) =>
        F((t) => {
          const n = t.aju.find((a) => a.id === e);
          return (
            (n.status = "dikembalikan"),
            O(n, `Dikembalikan ${ROLES[K.role]}`, a),
            [
              {
                toRole: userById(n.pemohonId).role,
                toUser: n.pemohonId,
                title: "Pengajuan dikembalikan",
                body: `${n.keperluan}: ${a}`,
                link: "aju/" + e,
              },
            ]
          );
        }, "Dikembalikan ke pemohon"),
      tolak: (e, a) =>
        F((t) => {
          const n = t.aju.find((a) => a.id === e);
          ((n.status = "ditolak"), O(n, "Ditolak Direktur", a));
          const r = [
            {
              toRole: userById(n.pemohonId).role,
              toUser: n.pemohonId,
              title: "Pengajuan ditolak",
              body: `${n.keperluan}: ${a}`,
              link: "aju/" + e,
            },
          ];
          return (
            "manager" !== userById(n.pemohonId).role &&
              r.push({
                toRole: "manager",
                title: "Pengajuan ditolak Direktur",
                body: `${n.keperluan}: ${a}`,
                link: "aju/" + e,
              }),
            r
          );
        }, "Pengajuan ditolak"),
      bayar: (e, a) =>
        F((t) => {
          const n = t.aju.find((a) => a.id === e),
            r =
              "talangan" === a.sumber
                ? `dana talangan ${a.talanganDari}`
                : "campuran" === a.sumber
                  ? `${"tunai" === a.akun ? "Kas Tunai" : "Kas Bank"} ${fmt(a.bayarKas)} + talangan ${a.talanganDari} ${fmt(n.total - a.bayarKas)}`
                  : "tunai" === a.akun
                    ? "Kas Tunai"
                    : "Kas Bank";
          ((n.status = "dibayar"), (n.bayar = a), O(n, "Dibayar Direktur", `${a.metode} · ${r}${a.ref ? " · ref " + a.ref : ""}`));
          const l = [
            {
              toRole: userById(n.pemohonId).role,
              toUser: n.pemohonId,
              title: "Pembayaran sudah dilakukan",
              body: `${n.keperluan} · ${fmt(n.total)}`,
              link: "aju/" + e,
            },
          ];
          return (
            "manager" !== userById(n.pemohonId).role &&
              l.push({
                toRole: "manager",
                title: "Pengajuan dibayar",
                body: `${n.keperluan} · ${fmt(n.total)}`,
                link: "aju/" + e,
              }),
            l
          );
        }, "Dibayar — otomatis tercatat di Kas Keluar & Pengeluaran portal"),
      ingatkanDirektur: () => {
        const e = l.aju.filter((e) => "menunggu_direktur" === e.status);
        e.length
          ? F(
              () => [
                {
                  toRole: "direktur",
                  title: `Pengingat: ${e.length} pengajuan menunggu pembayaran`,
                  body: `Total ${fmt(sum(e, (e) => e.total))} — mohon segera ditindaklanjuti (dari ${K.name})`,
                  link: "aju/" + e[0].id,
                },
              ],
              "Pengingat dikirim ke HP Direktur",
            )
          : b("Tidak ada pengajuan yang menunggu Direktur.");
      },
      catatPengeluaran: (e) =>
        F((a) => {
          const t = tmpId();
          return (
            a.kasKeluar.unshift({
              ...e,
              ...H(e),
              id: t,
              manual: !0,
              dibuatOleh: K.id,
              createdAt: nowIso(),
              sinkron: !1,
            }),
            setTimeout(
              () =>
                M("kas", {
                  id: t,
                }),
              0,
            ),
            []
          );
        }, "Pengeluaran dicatat — otomatis masuk ke portal (menu Pengeluaran)"),
      hapusPengeluaran: (e) =>
        F((a) => {
          const t = a.kasKeluar.find((a) => a.id === e);
          return (t && (t.hapus = !0), setTimeout(() => M("kas"), 0), []);
        }, "Pengeluaran dihapus dari Kas Keluar & portal"),
      lunasiPengeluaran: (e, a, t) =>
        F((n) => {
          const r = n.kasKeluar.find((a) => a.id === e);
          return r
            ? ((r.lunas = {
                tgl: a,
                akun: t,
              }),
              (r.paidDate = a),
              (r.akun = t),
              [])
            : [];
        }, "Utang ditandai lunas — portal ikut diperbarui"),
      perm: f,
      mintaIzin: Y,
      installEvt: R,
      pasang: async () => {
        if (R) {
          R.prompt();
          try {
            await R.userChoice;
          } catch (e) {}
          E(null);
        }
      },
    };
  let Q;
  const Z = u.name;
  Q =
    "tugas" === Z && u.id ? (
      <DetailTugas ctx={q} id={u.id} />
    ) : "tugas" === Z ? (
      <DaftarTugas ctx={q} jenis={u.jenis} key={"daftar-" + (u.jenis || "")} />
    ) : "buatTugas" === Z ? (
      <FormTugas ctx={q} dari={u.dari} jenis={u.jenis} key={"form-" + (u.jenis || "") + (u.dari || "")} />
    ) : "pekerjaan" === Z && u.id ? (
      <DetailPekerjaan ctx={q} id={u.id} />
    ) : "pekerjaan" === Z ? (
      <DaftarPekerjaan ctx={q} />
    ) : "uploadPekerjaan" === Z ? (
      <FormPekerjaan ctx={q} />
    ) : "aju" === Z && u.id ? (
      <DetailAju ctx={q} id={u.id} />
    ) : "aju" === Z ? (
      <DaftarAju ctx={q} />
    ) : "formAju" === Z ? (
      <FormAju ctx={q} jenis={u.jenis} editId={u.editId} />
    ) : "kas" === Z && u.id ? (
      <DetailKas ctx={q} id={u.id} />
    ) : "kas" === Z ? (
      <KasKeluar ctx={q} />
    ) : "formKas" === Z && "direktur" === K.role ? (
      <FormPengeluaran ctx={q} />
    ) : "arsip" === Z ? (
      <Arsip ctx={q} />
    ) : "notif" === Z ? (
      <Notifikasi
        list={G}
        buka={(e) => {
          e.read || U([e.id]);
          const a = /^(tugas|aju|pekerjaan)\/(.+)$/.exec(e.link || "");
          a &&
            M(a[1], {
              id: a[2],
            });
        }}
        bacaSemua={() => U(G.filter((e) => !e.read).map((e) => e.id))}
      />
    ) : "profil" === Z ? (
      <Profil
        ctx={q}
        keluar={async () => {
          (P.current && (await lepasPush(P.current)), J());
        }}
      />
    ) : "teknisi" === K.role ? (
      <BerandaTeknisi ctx={q} />
    ) : "operation" === K.role ? (
      <BerandaOperation ctx={q} />
    ) : "manager" === K.role ? (
      <BerandaManager ctx={q} />
    ) : (
      <BerandaDirektur ctx={q} />
    );
  const X = {
      teknisi: [
        ["home", "Beranda", I.home],
        ["tugas", "Tugas Saya", I.clip],
        ["uploadPekerjaan", "Lapor Kerja", I.plus, !0],
        ["aju", "Gaji", I.wallet],
        ["profil", "Akun", I.user],
      ],
      operation: [
        ["home", "Beranda", I.home],
        ["tugas", "Tugas", I.clip],
        ["pekerjaan", "Pekerjaan", I.wrench],
        ["arsip", "Arsip", I.folder],
        ["profil", "Akun", I.user],
      ],
      manager: [
        ["home", "Beranda", I.home],
        ["tugas", "Tugas", I.clip],
        ["buatTugas", "Buat Tugas", I.plus, !0],
        ["aju", "Persetujuan", I.approve],
        ["profil", "Akun", I.user],
      ],
      direktur: [
        ["home", "Beranda", I.home],
        ["aju", "Pembayaran", I.wallet],
        ["tugas", "Tugas", I.clip],
        ["kas", "Kas Keluar", I.cash],
        ["profil", "Akun", I.user],
      ],
    }[K.role],
    ee = {
      home: "Beranda",
      tugas: u.id ? "Detail tugas" : "teknisi" === K.role ? "Tugas Saya" : "Tugas",
      buatTugas: "Buat Tugas",
      pekerjaan: u.id ? "Detail pekerjaan" : "teknisi" === K.role ? "Riwayat Kerja" : "Pekerjaan Teknisi",
      uploadPekerjaan: "Lapor Kerja",
      aju: u.id
        ? "Detail pengajuan"
        : {
            teknisi: "Pengajuan Gaji",
            manager: "Persetujuan",
            direktur: "Pembayaran",
          }[K.role],
      formAju: "Formulir pengajuan",
      kas: u.id ? "Detail kas keluar" : "Kas Keluar",
      formKas: "Catat pengeluaran",
      arsip: "Arsip PDF",
      notif: "Notifikasi",
      profil: "Akun Saya",
    },
    ae = "direktur" === K.role ? l.aju.filter((e) => "menunggu_direktur" === e.status).length : 0;
  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header
        className="sticky top-0 z-30 bg-ink text-white"
        style={{
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        <div className="max-w-lg mx-auto flex items-center justify-between px-4 h-14">
          <button onClick={() => M("home")} className="flex items-center gap-2.5 text-left">
            <img src="icons/icon-192.png" alt="" className="w-8 h-8 rounded-lg" />
            <div className="leading-tight">
              <div className="text-[15px] font-black">{ee[Z] || "NVP Operasional"}</div>
              <div className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5">
                <span className="text-red-300">{ROLES[K.role]}</span>
                {"sync" === m.status ? (
                  <span className="text-amber-300 normal-case tracking-normal">· menyimpan…</span>
                ) : m.antri > 0 ? (
                  <span className="text-amber-300 normal-case tracking-normal">
                    {"· "}
                    {m.antri}
                    {" belum terkirim"}
                  </span>
                ) : null}
              </div>
            </div>
          </button>
          <div className="flex items-center gap-1">
            <button onClick={() => M("notif")} aria-label="Notifikasi" className="relative p-2 rounded-full hover:bg-white/10">
              <Ico d={I.bell} size={22} />
              {W > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] leading-[18px] text-center font-bold">
                  {W}
                </span>
              )}
            </button>
            <button onClick={() => M("profil")} className="w-8 h-8 rounded-full bg-red-600 font-black text-sm">
              {K.name[0]}
            </button>
          </div>
        </div>
        <div className="hazard h-1" />
      </header>
      {(!x || "offline" === m.status) && (
        <div
          role="status"
          className="sticky z-20 bg-amber-100 border-b border-amber-300 text-amber-900"
          style={{
            top: "calc(3.75rem + env(safe-area-inset-top))",
          }}
        >
          <div className="max-w-lg mx-auto px-4 py-2 text-xs font-semibold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
            <span>
              <b>Mode offline</b>
              {" — aplikasi tetap bisa dipakai. "}
              {m.antri > 0 ? `${m.antri} perubahan tersimpan di HP, ` : "Data baru "}dikirim otomatis saat ada internet.
            </span>
          </div>
        </div>
      )}
      {y && (
        <div className="max-w-lg mx-auto px-4 pt-3">
          <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-2">
            <span className="flex-1">Versi baru aplikasi sudah siap. Selesaikan isian ini, lalu ketuk Perbarui.</span>
            <button
              onClick={() => {
                L().finally(() => location.reload());
              }}
              className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold"
            >
              Perbarui
            </button>
          </div>
        </div>
      )}
      <main className="max-w-lg mx-auto px-4 pt-4 pb-28">{Q}</main>
      <nav
        className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200"
        style={{
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        <div className="max-w-lg mx-auto grid grid-cols-5">
          {X.map((e) => {
            let [a, t, n, r] = e;
            const l =
              Z === a ||
              ("aju" === a && "formAju" === Z) ||
              ("kas" === a && "formKas" === Z) ||
              ("tugas" === a && "teknisi" !== K.role && "buatTugas" === Z && !X.some((e) => "buatTugas" === e[0]));
            return r ? (
              <button key={a} aria-label={t} onClick={() => M(a)} className="flex flex-col items-center justify-center -mt-5">
                <span className="w-14 h-14 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-600/30 border-4 border-white">
                  <Ico d={n} size={26} />
                </span>
                <span className="text-[10px] font-bold text-slate-700 mt-0.5 whitespace-nowrap">{t}</span>
              </button>
            ) : (
              <button
                key={a}
                onClick={() => M(a)}
                aria-current={l ? "page" : void 0}
                className={
                  "relative flex flex-col items-center justify-center pt-2 pb-2.5 text-[10px] font-bold " + (l ? "text-red-700" : "text-slate-500")
                }
              >
                <span className={"w-12 h-7 rounded-full flex items-center justify-center " + (l ? "bg-red-100" : "")}>
                  <Ico d={n} size={21} />
                </span>
                <span className="mt-0.5 whitespace-nowrap">{t}</span>
                {"aju" === a && ae > 0 && (
                  <span className="absolute top-1.5 right-[20%] min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] leading-[18px] text-center">
                    {ae}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
      {g && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 bottom-24 z-40 bg-slate-900 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xl max-w-[90vw] text-center"
        >
          {g}
        </div>
      )}
    </div>
  );
}
function Login(e) {
  let { onMasuk: a } = e;
  const [t, n] = useState({
      username: "",
      password: "",
    }),
    [r, l] = useState(""),
    [s, i] = useState(!1),
    [c, m] = useState(!1),
    o =
      "w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:ring-2 focus:ring-red-500";
  return (
    <div className="min-h-screen bg-ink text-white flex flex-col">
      <div className="hazard h-1.5" />
      <div className="flex-1 max-w-sm w-full mx-auto px-5 py-12">
        <img src="icons/icon-192.png" alt="" className="w-16 h-16 rounded-2xl" />
        <h1 className="text-3xl font-black mt-5 leading-tight">NVP Operasional</h1>
        <p className="text-slate-400 mt-1 text-sm">PT Nuri Vira Pratama · Viopran Fire Extinguisher</p>
        <form
          onSubmit={async (e) => {
            if ((e.preventDefault(), !t.username.trim() || !t.password)) return void l("Isi username dan password.");
            (l(""), m(!0));
            const n = await a(t.username.trim().toLowerCase(), t.password);
            (m(!1), n && l(n));
          }}
          className="mt-8 space-y-3"
        >
          <label className="block">
            <span className="text-xs font-bold text-slate-300">Username</span>
            <input
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              value={t.username}
              onChange={(e) =>
                n({
                  ...t,
                  username: e.target.value,
                })
              }
              className={o + " mt-1"}
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-slate-300">Password</span>
            <div className="relative mt-1">
              <input
                name="password"
                type={s ? "text" : "password"}
                autoComplete="current-password"
                value={t.password}
                onChange={(e) =>
                  n({
                    ...t,
                    password: e.target.value,
                  })
                }
                className={o + " pr-16"}
              />
              <button type="button" onClick={() => i(!s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                {s ? "Sembunyi" : "Lihat"}
              </button>
            </div>
          </label>
          {r && (
            <p role="alert" className="text-sm text-rose-300 font-semibold">
              {r}
            </p>
          )}
          <button type="submit" disabled={c} className="w-full py-3.5 rounded-xl bg-red-600 font-black disabled:opacity-60">
            {c ? "Memeriksa…" : "Masuk"}
          </button>
        </form>
        {!1 === navigator.onLine && (
          <p className="mt-4 text-xs text-amber-300 font-semibold">
            Tidak ada internet. Masuk pertama kali butuh internet — setelah itu aplikasi bisa dipakai tanpa internet.
          </p>
        )}
        <p className="mt-4 text-xs text-slate-500">Akun dibuat oleh admin di portal viopran.com (menu Pengguna). Lupa password? Hubungi admin.</p>
      </div>
    </div>
  );
}
const salamWaktu = () => {
    const e = new Date().getHours();
    return e < 11 ? "Selamat pagi" : e < 15 ? "Selamat siang" : e < 18 ? "Selamat sore" : "Selamat malam";
  },
  hariIni = () =>
    new Date().toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  WARNA = {
    red: "bg-red-50 text-red-600",
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
    slate: "bg-slate-100 text-slate-600",
  };
function Sambutan(e) {
  let { me: a, angka: t } = e;
  return (
    <section className="rounded-3xl bg-ink text-white p-5 relative overflow-hidden">
      <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-red-600/25" />
      <div className="relative">
        <div className="text-xs text-slate-400">{hariIni()}</div>
        <h2 className="text-2xl font-black mt-1 leading-tight">
          {salamWaktu()}
          {", "}
          {a.name.split(" ")[0]}
        </h2>
        <span className="inline-block mt-2 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-bold tracking-wide">{ROLES[a.role]}</span>
        {t && t.length > 0 && (
          <div className={"grid gap-3 mt-4 " + (3 === t.length ? "grid-cols-3" : "grid-cols-2")}>
            {t.map((e) => {
              let [a, t] = e;
              return (
                <div key={a} className="bg-white/5 border border-white/10 rounded-2xl px-3 py-2.5">
                  <div className="text-lg font-black tabular-nums leading-tight">{t}</div>
                  <div className="text-[10px] font-semibold text-slate-400 leading-tight mt-0.5">{a}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
function Tindakan(e) {
  let { items: a } = e;
  const [t, n] = useState(!1);
  return (
    <section>
      <h3 className="text-sm font-black text-slate-800 mb-2">Perlu tindakan Anda</h3>
      {0 === a.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Ico d={I.check} />
          </span>
          <div>
            <b className="text-sm block">Semua beres</b>
            <span className="text-xs text-slate-500">Tidak ada yang menunggu Anda saat ini.</span>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {a.slice(0, t ? a.length : 5).map((e, a) => (
            <button key={a} onClick={e.onClick} className="w-full flex items-center gap-3 p-3.5 text-left active:bg-slate-50">
              <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${WARNA[e.warna || "red"]}`}>
                <Ico d={e.ikon || I.alert} size={20} />
              </span>
              <span className="flex-1 min-w-0">
                <b className="block text-sm leading-snug">{e.judul}</b>
                {e.sub && <span className="block text-xs text-slate-500 truncate">{e.sub}</span>}
              </span>
              <span className="text-xs font-bold text-red-600 shrink-0">{e.aksi || "Buka"}</span>
              <Ico d={I.chev} size={16} className="text-slate-300 shrink-0" />
            </button>
          ))}
          {a.length > 5 && (
            <button onClick={() => n(!t)} className="w-full p-3 text-center text-xs font-bold text-slate-600">
              {t ? "Tampilkan lebih sedikit" : `Tampilkan ${a.length - 5} lainnya`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
function MenuUtama(e) {
  let { items: a } = e;
  return (
    <section>
      <h3 className="text-sm font-black text-slate-800 mb-2">Menu</h3>
      <div className="grid grid-cols-2 gap-3">
        {a.map((e) => (
          <button
            key={e.judul}
            onClick={e.onClick}
            className="relative text-left bg-white rounded-2xl border border-slate-200 p-4 active:bg-slate-50 shadow-sm"
          >
            <span className={`w-11 h-11 rounded-xl flex items-center justify-center ${WARNA[e.warna]}`}>
              <Ico d={e.ikon} size={22} />
            </span>
            <b className="block text-[15px] mt-3 leading-tight">{e.judul}</b>
            <span className="block text-[11px] text-slate-500 mt-1 leading-snug">{e.ket}</span>
            {e.badge > 0 && (
              <span className="absolute top-3 right-3 min-w-[22px] h-[22px] px-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold leading-[22px] text-center">
                {e.badge}
              </span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
const PANDUAN = {
  teknisi: [
    ["Terima tugas", "Buka Tugas Saya, pilih tugas baru, tekan “Terima tugas”. Tugas dibuat Administration dan dicek Operation."],
    [
      "Kerjakan",
      "Pemeriksaan: isi tekanan, masa berlaku, selang, handle, pin, dan foto tiap APAR. Refilling/pengadaan: tekan “Isi hasil pekerjaan”, isi jumlah dan foto.",
    ],
    ["Kirim hasil", "Tekan “Kirim hasil ke Operation”. Jika dikembalikan, perbaiki lalu kirim ulang."],
    ["Lapor kerja", "Pekerjaan on job tanpa tugas? Tekan tombol merah “Lapor Kerja” di bawah, isi data dan foto."],
    ["Ajukan gaji", "Tiap bulan lewat menu Gaji. Status bisa dipantau sampai dibayar."],
  ],
  operation: [
    ["Cek tugas", "Tugas dari Administration masuk ke menu Tugas dengan status “Dicek Operation”."],
    ["Tunjuk teknisi", "Buka tugas, pilih teknisi (usulan Administration ditandai), atur jadwal, lalu tekan “Kirim ke teknisi”."],
    ["Pantau", "Progres tiap tugas terlihat di menu Tugas dan di Beranda."],
    ["Periksa hasil", "Hasil teknisi masuk dengan status “Hasil dicek Operation”. Periksa, lalu “Teruskan ke Administration” atau “Kembalikan ke teknisi”."],
  ],
  manager: [
    ["Buat tugas", "Tombol merah “Buat Tugas”: pilih jenis (pemeriksaan, refilling, atau pengadaan), isi tempat, tanggal, dan APAR. Tugas masuk ke Operation."],
    ["Laporan on job", "Laporan kerja teknisi masuk ke “Pekerjaan Teknisi”. Tekan “Jadwalkan” untuk membuat tugas pemeriksaan."],
    ["Pantau alur", "Bagian “Pantau alur tugas” di Beranda dan detail tiap tugas menunjukkan posisi tugas dari awal sampai selesai."],
    ["Selesaikan", "Hasil yang sudah dicek Operation berstatus “Menunggu Administration”. Periksa laporannya lalu tekan “Tugas selesai”."],
    ["Periksa gaji", "Di menu Persetujuan, periksa gaji teknisi lalu “Teruskan ke Direktur” atau “Kembalikan”."],
    ["Ingatkan Direktur", "Jika pembayaran tertunda, tekan “Ingatkan Direktur” — HP Direktur berbunyi."],
  ],
  direktur: [
    ["Cek pembayaran", "Menu Pembayaran berisi gaji dan pembayaran yang sudah diperiksa Administration."],
    ["Bayar", "Buka pengajuan, isi tanggal & referensi, foto bukti, lalu “Tandai dibayar”."],
    ["Otomatis tercatat", "Pembayaran langsung masuk Kas Keluar dan dikirim ke portal viopran.com."],
    [
      "Catat pengeluaran",
      "Belanja atau biaya tanpa pengajuan? Menu “Catat Pengeluaran” — isinya sama dengan menu Pengeluaran di portal dan langsung tercatat di sana.",
    ],
    ["Pantau", "Alur semua tugas (pemeriksaan, refilling, pengadaan) dan arsip laporan PDF per klien bisa dipantau kapan saja."],
  ],
};
function Panduan(e) {
  let { role: a, onTutup: t } = e;
  return (
    <section className="bg-white rounded-2xl border-2 border-red-100 p-4">
      <div className="flex items-center gap-2">
        <span className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center">
          <Ico d={I.help} size={18} />
        </span>
        <b className="text-sm">Cara memakai aplikasi ({ROLES[a]})</b>
      </div>
      <ol className="mt-3 space-y-2.5">
        {PANDUAN[a].map((e, a) => {
          let [t, n] = e;
          return (
            <li key={t} className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-black flex items-center justify-center shrink-0">
                {a + 1}
              </span>
              <span className="text-sm leading-snug">
                <b>{t}.</b> <span className="text-slate-600">{n}</span>
              </span>
            </li>
          );
        })}
      </ol>
      {t && (
        <button onClick={t} className="mt-4 w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold">
          Mengerti, sembunyikan panduan
        </button>
      )}
    </section>
  );
}
function AjakNotif(e) {
  let { ctx: a } = e;
  return "default" === a.perm || a.installEvt ? (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex gap-3 items-start">
      <span className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
        <Ico d={I.bell} />
      </span>
      <div className="flex-1 text-sm">
        <b>Aktifkan pemberitahuan</b>
        <p className="text-slate-500 text-xs mt-0.5">Agar HP berbunyi saat ada tugas, pengajuan, atau pembayaran baru.</p>
        <div className="flex flex-wrap gap-2 mt-2.5">
          {"default" === a.perm && (
            <button onClick={a.mintaIzin} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold">
              Izinkan notifikasi
            </button>
          )}
          {a.installEvt && (
            <button onClick={a.pasang} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold">
              Pasang aplikasi
            </button>
          )}
        </div>
      </div>
    </div>
  ) : null;
}
const Kartu = (e) => {
    let { judul: a, nilai: t, sub: n, onClick: r, tone: l } = e;
    return (
      <button onClick={r} className="text-left bg-white rounded-2xl border border-slate-200 p-4 active:bg-slate-50">
        <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{a}</div>
        <div className={`text-xl font-black mt-1.5 tabular-nums ${l || ""}`}>{t}</div>
        {n && <div className="text-[11px] text-slate-500 mt-0.5">{n}</div>}
      </button>
    );
  },
  PanduanBeranda = (e) => {
    let { ctx: a } = e;
    return a.panduanTampil ? <Panduan role={a.me.role} onTutup={a.tutupPanduan} /> : null;
  },
  Bagian = (e) => {
    let { judul: a, aksi: t, children: n } = e;
    return (
      <section>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-black text-slate-800">{a}</h3>
          {t}
        </div>
        {n}
      </section>
    );
  },
  LinkKecil = (e) => {
    let { onClick: a, children: t } = e;
    return (
      <button onClick={a} className="text-xs font-bold text-red-600">
        {t}
      </button>
    );
  };
function BerandaTeknisi(e) {
  let { ctx: a } = e;
  const { st: t, me: n, go: r } = a,
    l = t.tugas.filter((e) => e.teknisiIds.includes(n.id)),
    s = l.filter((e) => "baru" === e.status),
    i = l.filter((e) => "dikerjakan" === e.status),
    c = t.aju.filter((e) => e.pemohonId === n.id),
    m = c.filter((e) => "dikembalikan" === e.status),
    o = t.pekerjaan.filter((e) => e.teknisiId === n.id),
    u = [
      ...s.map((e) => ({
        judul: `Tugas baru: ${e.tempat}`,
        sub: `${JENIS_TUGAS[jenisTugas(e)]} · ${e.jumlah} APAR · mulai ${fmtDate(e.tglMulai)}`,
        aksi: "Terima",
        warna: "amber",
        ikon: I.inbox,
        onClick: () =>
          r("tugas", {
            id: e.id,
          }),
      })),
      ...i.map((e) => {
        const a = progres(e);
        return {
          judul: `Lanjutkan: ${e.tempat}`,
          sub: tugasKerja(e)
            ? `${JENIS_TUGAS[jenisTugas(e)]} ${e.jumlah} APAR · isi hasil & foto · selesai ${fmtDate(e.tglSelesai)}`
            : `${a.d} dari ${a.n} APAR sudah diperiksa · selesai ${fmtDate(e.tglSelesai)}`,
          aksi: "Lanjut",
          warna: "blue",
          ikon: I.clip,
          onClick: () =>
            r("tugas", {
              id: e.id,
            }),
        };
      }),
      ...m.map((e) => ({
        judul: "Pengajuan gaji dikembalikan",
        sub: e.keperluan,
        aksi: "Perbaiki",
        warna: "red",
        ikon: I.wallet,
        onClick: () =>
          r("aju", {
            id: e.id,
          }),
      })),
    ],
    d = c.filter((e) => ["cek_manager", "menunggu_direktur"].includes(e.status)).length;
  return (
    <div className="space-y-5">
      <Sambutan
        me={n}
        angka={[
          ["Tugas baru", s.length],
          ["Sedang dikerjakan", i.length],
          ["Gaji diproses", d],
        ]}
      />
      <AjakNotif ctx={a} />
      <Tindakan items={u} />
      <MenuUtama
        items={[
          {
            judul: "Tugas Saya",
            ket: "Pemeriksaan, refilling & pengadaan",
            ikon: I.clip,
            warna: "blue",
            badge: s.length,
            onClick: () => r("tugas"),
          },
          {
            judul: "Lapor Kerja",
            ket: "Refilling / pengadaan + foto",
            ikon: I.wrench,
            warna: "red",
            onClick: () => r("uploadPekerjaan"),
          },
          {
            judul: "Riwayat Kerja",
            ket: `${o.length} laporan pekerjaan Anda`,
            ikon: I.history,
            warna: "slate",
            onClick: () => r("pekerjaan"),
          },
          {
            judul: "Pengajuan Gaji",
            ket: "Ajukan & pantau status gaji",
            ikon: I.wallet,
            warna: "green",
            badge: m.length,
            onClick: () => r("aju"),
          },
        ]}
      />
      <PanduanBeranda ctx={a} />
    </div>
  );
}
function BerandaManager(e) {
  let { ctx: a } = e;
  const { st: t, me: n, go: r } = a,
    l = t.tugas.filter((e) => "selesai" !== e.status),
    s = l.filter((e) => e.tglSelesai < todayStr()),
    i = t.pekerjaan.filter((e) => !e.taskId),
    c = t.aju.filter((e) => "cek_manager" === e.status),
    m = t.aju.filter((e) => "menunggu_direktur" === e.status),
    dt = t.tugas.filter((e) => "diteruskan" === e.status),
    gantiOps = adaOperation() ? [] : t.tugas.filter((e) => ["cek_ops", "cek_hasil"].includes(e.status)),
    o = [
      ...dt.map((e) => ({
        judul: `Selesaikan: ${e.tempat}`,
        sub: `${JENIS_TUGAS[jenisTugas(e)]} · ${progres(e).d}/${progres(e).n} APAR · ${adaOperation() ? "sudah dicek Operation" : "hasil teknisi masuk"}`,
        aksi: "Periksa",
        warna: "green",
        ikon: I.check,
        onClick: () =>
          r("tugas", {
            id: e.id,
          }),
      })),
      ...gantiOps.map((e) => ({
        judul: `${"cek_ops" === e.status ? "Tunjuk teknisi" : "Periksa hasil"}: ${e.tempat}`,
        sub: `${JENIS_TUGAS[jenisTugas(e)]} · belum ada akun Operation`,
        aksi: "Buka",
        warna: "violet",
        ikon: I.inbox,
        onClick: () =>
          r("tugas", {
            id: e.id,
          }),
      })),
      ...c.map((e) => ({
        judul: `Periksa gaji ${userById(e.pemohonId).name}`,
        sub: `${e.keperluan} · ${fmt(e.total)}`,
        aksi: "Periksa",
        warna: "amber",
        ikon: I.approve,
        onClick: () =>
          r("aju", {
            id: e.id,
          }),
      })),
      ...i.map((e) => ({
        judul: `Jadwalkan pemeriksaan: ${e.konsumen}`,
        sub: `${e.jenis} ${sum(e.rows, (e) => e.jumlah)} APAR · oleh ${userById(e.teknisiId).name}`,
        aksi: "Jadwalkan",
        warna: "red",
        ikon: I.calendar,
        onClick: () =>
          r("buatTugas", {
            dari: e.id,
          }),
      })),
      ...s.map((e) => ({
        judul: `Lewat jadwal: ${e.tempat}`,
        sub: `Target ${fmtDate(e.tglSelesai)} · ${progres(e).d}/${progres(e).n} APAR`,
        aksi: "Lihat",
        warna: "red",
        ikon: I.alert,
        onClick: () =>
          r("tugas", {
            id: e.id,
          }),
      })),
    ];
  return (
    m.length &&
      o.push({
        judul: `${m.length} pengajuan menunggu Direktur`,
        sub: `Total ${fmt(sum(m, (e) => e.total))} — kirim pengingat ke HP Direktur`,
        aksi: "Ingatkan",
        warna: "violet",
        ikon: I.send,
        onClick: a.ingatkanDirektur,
      }),
    (
      <div className="space-y-5">
        <Sambutan
          me={n}
          angka={[
            ["Tugas aktif", l.length],
            ["Menunggu Anda", dt.length + gantiOps.length],
            ["Gaji perlu diperiksa", c.length],
          ]}
        />
        <AjakNotif ctx={a} />
        <Tindakan items={o} />
        <MenuUtama
          items={[
            {
              judul: "Tugas Pemeriksaan",
              ket: "Buat & pantau pemeriksaan APAR",
              ikon: I.clip,
              warna: "blue",
              badge: l.filter((e) => !tugasKerja(e) && e.tglSelesai < todayStr()).length,
              onClick: () =>
                r("tugas", {
                  jenis: "pemeriksaan",
                }),
            },
            {
              judul: "Tugas Refill / Pengadaan",
              ket: "Perintah refilling & pengadaan",
              ikon: I.wrench,
              warna: "red",
              badge: dt.length,
              onClick: () =>
                r("tugas", {
                  jenis: "kerja",
                }),
            },
            {
              judul: "Pekerjaan Teknisi",
              ket: "Laporan kerja on job teknisi",
              ikon: I.history,
              warna: "amber",
              badge: i.length,
              onClick: () => r("pekerjaan"),
            },
            {
              judul: "Persetujuan",
              ket: "Gaji teknisi & pengajuan bayar",
              ikon: I.approve,
              warna: "green",
              badge: c.length,
              onClick: () => r("aju"),
            },
            {
              judul: "Ajukan Pembayaran",
              ket: "Pengadaan & biaya operasional",
              ikon: I.cash,
              warna: "violet",
              onClick: () =>
                r("formAju", {
                  jenis: "pembayaran",
                }),
            },
            {
              judul: "Arsip PDF",
              ket: "Laporan per klien (Google Drive)",
              ikon: I.folder,
              warna: "slate",
              onClick: () => r("arsip"),
            },
          ]}
        />
        <PantauAlur st={t} go={r} />
        <PanduanBeranda ctx={a} />
        <Bagian judul="Tugas aktif" aksi={<LinkKecil onClick={() => r("tugas")}>Lihat semua</LinkKecil>}>
          {0 === l.length ? (
            <Kosong teks="Tidak ada tugas aktif." />
          ) : (
            <div className="space-y-2.5">
              {l.slice(0, 3).map((e) => (
                <KartuTugas
                  key={e.id}
                  t={e}
                  onClick={() =>
                    r("tugas", {
                      id: e.id,
                    })
                  }
                />
              ))}
            </div>
          )}
        </Bagian>
      </div>
    )
  );
}
function BerandaDirektur(e) {
  let { ctx: a } = e;
  const { st: t, me: n, go: r } = a,
    l = t.aju.filter((e) => "menunggu_direktur" === e.status),
    s = todayStr().slice(0, 7),
    i = t.kasKeluar.filter((e) => !e.hapus && e.tgl.startsWith(s)),
    c = t.tugas.filter((e) => "selesai" !== e.status),
    m = l.map((e) => ({
      judul: `Bayar: ${e.keperluan}`,
      sub: `${userById(e.pemohonId).name} · ${fmt(e.total)}`,
      aksi: "Bayar",
      warna: "red",
      ikon: I.cash,
      onClick: () =>
        r("aju", {
          id: e.id,
        }),
    }));
  return (
    <div className="space-y-5">
      <Sambutan
        me={n}
        angka={[
          ["Perlu dibayar", fmt(sum(l, (e) => e.total))],
          ["Kas keluar bulan ini", fmt(sum(i, (e) => e.nominal))],
        ]}
      />
      <AjakNotif ctx={a} />
      <Tindakan items={m} />
      <MenuUtama
        items={[
          {
            judul: "Pembayaran",
            ket: "Gaji & pengajuan yang perlu dibayar",
            ikon: I.wallet,
            warna: "red",
            badge: l.length,
            onClick: () => r("aju"),
          },
          {
            judul: "Catat Pengeluaran",
            ket: "Belanja/biaya langsung masuk portal",
            ikon: I.plus,
            warna: "red",
            onClick: () => r("formKas"),
          },
          {
            judul: "Kas Keluar",
            ket: "Tercatat otomatis ke portal",
            ikon: I.cash,
            warna: "green",
            onClick: () => r("kas"),
          },
          {
            judul: "Pantau Tugas",
            ket: "Pemeriksaan, refilling & pengadaan",
            ikon: I.clip,
            warna: "blue",
            onClick: () => r("tugas"),
          },
          {
            judul: "Arsip PDF",
            ket: "Laporan per klien (Google Drive)",
            ikon: I.folder,
            warna: "slate",
            onClick: () => r("arsip"),
          },
        ]}
      />
      <PantauAlur st={t} go={r} />
      <PanduanBeranda ctx={a} />
      <Bagian judul="Tugas aktif" aksi={<LinkKecil onClick={() => r("tugas")}>Lihat semua</LinkKecil>}>
        {0 === c.length ? (
          <Kosong teks="Tidak ada tugas aktif." />
        ) : (
          <div className="space-y-2.5">
            {c.slice(0, 3).map((e) => (
              <KartuTugas
                key={e.id}
                t={e}
                onClick={() =>
                  r("tugas", {
                    id: e.id,
                  })
                }
              />
            ))}
          </div>
        )}
      </Bagian>
    </div>
  );
}
// Ringkasan alur tugas untuk Administration & Direktur
function PantauAlur(e) {
  let { st: a, go: t } = e;
  const bulan = todayStr().slice(0, 7),
    n = (f) => a.tugas.filter(f).length,
    d = [
      ["Dicek Operation", n((x) => "cek_ops" === x.status), "violet"],
      ["Di teknisi", n((x) => ["baru", "dikerjakan"].includes(x.status)), "blue"],
      ["Hasil dicek Operation", n((x) => "cek_hasil" === x.status), "violet"],
      ["Menunggu Administration", n((x) => "diteruskan" === x.status), "amber"],
      ["Selesai bulan ini", n((x) => "selesai" === x.status && String(x.selesaiAt || x.tglSelesai || "").slice(0, 7) === bulan), "green"],
    ];
  return (
    <Bagian judul="Pantau alur tugas" aksi={<LinkKecil onClick={() => t("tugas")}>Lihat semua</LinkKecil>}>
      <div className="grid grid-cols-5 gap-1.5">
        {d.map((e) => {
          let [k, v, w] = e;
          return (
            <button key={k} onClick={() => t("tugas")} className={"rounded-xl border px-1 py-2 text-center " + TONE[w]}>
              <div className="text-lg font-black tabular-nums leading-none">{v}</div>
              <div className="text-[9px] font-bold leading-tight mt-1">{k}</div>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-slate-400 mt-1.5">Administration → Operation → Teknisi → Operation → Administration → Selesai</p>
    </Bagian>
  );
}
function BerandaOperation(e) {
  let { ctx: a } = e;
  const { st: t, me: n, go: r } = a,
    buka = (x) => () => r("tugas", { id: x.id }),
    cek = t.tugas.filter((x) => "cek_ops" === x.status),
    hasil = t.tugas.filter((x) => "cek_hasil" === x.status),
    jalan = t.tugas.filter((x) => ["baru", "dikerjakan"].includes(x.status)),
    telat = jalan.filter((x) => x.tglSelesai < todayStr()),
    items = [
      ...cek.map((x) => ({
        judul: `Cek & tunjuk teknisi: ${x.tempat}`,
        sub: `${JENIS_TUGAS[jenisTugas(x)]} · ${x.jumlah} APAR · mulai ${fmtDate(x.tglMulai)}`,
        aksi: "Cek",
        warna: "violet",
        ikon: I.inbox,
        onClick: buka(x),
      })),
      ...hasil.map((x) => ({
        judul: `Periksa hasil: ${x.tempat}`,
        sub: `${JENIS_TUGAS[jenisTugas(x)]} · ${x.teknisiIds.map((u) => userById(u).name).join(", ")}`,
        aksi: "Periksa",
        warna: "amber",
        ikon: I.approve,
        onClick: buka(x),
      })),
      ...telat.map((x) => ({
        judul: `Lewat jadwal: ${x.tempat}`,
        sub: `Target ${fmtDate(x.tglSelesai)} · ${progres(x).d}/${progres(x).n} APAR`,
        aksi: "Lihat",
        warna: "red",
        ikon: I.alert,
        onClick: buka(x),
      })),
    ];
  return (
    <div className="space-y-5">
      <Sambutan
        me={n}
        angka={[
          ["Tugas perlu dicek", cek.length],
          ["Di teknisi", jalan.length],
          ["Hasil perlu dicek", hasil.length],
        ]}
      />
      <AjakNotif ctx={a} />
      <Tindakan items={items} />
      <MenuUtama
        items={[
          {
            judul: "Tugas",
            ket: "Cek tugas & periksa hasil teknisi",
            ikon: I.clip,
            warna: "blue",
            badge: cek.length + hasil.length,
            onClick: () => r("tugas"),
          },
          {
            judul: "Pekerjaan Teknisi",
            ket: "Laporan kerja on job teknisi",
            ikon: I.wrench,
            warna: "amber",
            onClick: () => r("pekerjaan"),
          },
          {
            judul: "Arsip PDF",
            ket: "Laporan per klien (Google Drive)",
            ikon: I.folder,
            warna: "slate",
            onClick: () => r("arsip"),
          },
        ]}
      />
      <PanduanBeranda ctx={a} />
      <Bagian judul="Sedang dikerjakan teknisi" aksi={<LinkKecil onClick={() => r("tugas")}>Lihat semua</LinkKecil>}>
        {0 === jalan.length ? (
          <Kosong teks="Tidak ada tugas yang sedang dikerjakan." />
        ) : (
          <div className="space-y-2.5">
            {jalan.slice(0, 3).map((x) => (
              <KartuTugas key={x.id} t={x} onClick={buka(x)} />
            ))}
          </div>
        )}
      </Bagian>
    </div>
  );
}
const KartuTugas = (e) => {
    let { t: a, onClick: t } = e;
    const n = progres(a),
      kerja = tugasKerja(a);
    return (
      <button onClick={t} className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 active:bg-slate-50">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-400">
              {noDok(a.id)}
              {" · "}
              <span className={kerja ? "text-orange-600" : "text-blue-600"}>{JENIS_TUGAS[jenisTugas(a)]}</span>
            </div>
            <div className="font-bold leading-snug truncate">{a.tempat}</div>
            <div className="text-[11px] text-slate-500">
              {fmtDate(a.tglMulai)}
              {" – "}
              {fmtDate(a.tglSelesai)}
              {" · "}
              {a.teknisiIds.length ? a.teknisiIds.map((e) => userById(e).name.split(" ")[0]).join(", ") : "teknisi belum ditunjuk"}
            </div>
          </div>
          <Badge map={ST_TUGAS} status={a.status} />
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex-1">
            <Bar pct={n.pct} />
          </div>
          <span className="text-xs font-bold tabular-nums text-slate-600">
            {n.d}/{n.n}
            {" APAR"}
          </span>
        </div>
      </button>
    );
  },
  KartuPekerjaan = (e) => {
    let { p: a, onClick: t } = e;
    return (
      <button onClick={t} className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 active:bg-slate-50">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-400">
              {noDok(a.id)}
              {" · "}
              {userById(a.teknisiId).name}
            </div>
            <div className="font-bold truncate">{a.konsumen}</div>
            <div className="text-[11px] text-slate-500">
              {a.jenis}
              {" · "}
              {fmtDate(a.tanggal)}
              {" · "}
              {sum(a.rows, (e) => e.jumlah)}
              {" APAR"}
            </div>
          </div>
          {a.taskId ? (
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${TONE.green}`}>Dijadwalkan</span>
          ) : (
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${TONE.rose}`}>Belum dijadwalkan</span>
          )}
        </div>
      </button>
    );
  },
  KartuAju = (e) => {
    let { a: a, onClick: t } = e;
    return (
      <button onClick={t} className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 active:bg-slate-50">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-400">
              {noDok(a.id)}
              {" · "}
              {"gaji" === a.jenis ? "Gaji" : "Pembayaran"}
              {" · "}
              {userById(a.pemohonId).name}
            </div>
            <div className="font-bold truncate">{a.keperluan}</div>
          </div>
          <div className="font-black tabular-nums shrink-0">{fmt(a.total)}</div>
        </div>
        <div className="mt-2">
          <Badge map={ST_AJU} status={a.status} />
        </div>
      </button>
    );
  };
function DaftarTugas(e) {
  let { ctx: a, jenis: awal } = e;
  const { st: t, me: n, go: r } = a,
    tek = "teknisi" === n.role,
    [l, s] = useState("aktif"),
    [f, setF] = useState("kerja" === awal || "pemeriksaan" === awal ? awal : "semua"),
    aktifTek = (x) => ["baru", "dikerjakan"].includes(x.status),
    i = (tek ? t.tugas.filter((e) => e.teknisiIds.includes(n.id)) : t.tugas)
      .filter((e) => ("semua" === f ? !0 : "kerja" === f ? tugasKerja(e) : !tugasKerja(e)))
      .filter((e) => (tek ? ("aktif" === l ? aktifTek(e) : !aktifTek(e)) : "aktif" === l ? "selesai" !== e.status : "selesai" === e.status)),
    judul = tek ? "Tugas Saya" : "kerja" === f ? "Tugas Refill / Pengadaan" : "pemeriksaan" === f ? "Tugas Pemeriksaan" : "Semua Tugas",
    ket = tek
      ? "Ketuk tugas untuk menerima, mengerjakan, lalu mengirim hasil."
      : "operation" === n.role
        ? "Cek tugas dari Administration, tunjuk teknisi, lalu periksa hasilnya."
        : "Pantau posisi setiap tugas dari dibuat sampai selesai.";
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-black">{judul}</h2>
          <p className="text-xs text-slate-500">{ket}</p>
        </div>
        {"manager" === n.role && (
          <button
            onClick={() => r("buatTugas", "kerja" === f ? { jenis: "refilling" } : {})}
            className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold shrink-0"
          >
            + Buat tugas
          </button>
        )}
      </div>
      <div className="flex gap-1.5 flex-wrap" role="group" aria-label="Jenis tugas">
        {[
          ["semua", "Semua"],
          ["pemeriksaan", "Pemeriksaan"],
          ["kerja", "Refill / Pengadaan"],
        ].map((e) => {
          let [k, v] = e;
          return (
            <button
              key={k}
              aria-pressed={f === k}
              onClick={() => setF(k)}
              className={"px-3 py-1.5 rounded-full text-xs font-bold border " + (f === k ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200")}
            >
              {v}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 bg-slate-200 rounded-xl p-1 text-sm font-bold">
        {[
          ["aktif", tek ? "Perlu dikerjakan" : "Aktif"],
          ["selesai", tek ? "Terkirim / selesai" : "Selesai"],
        ].map((e) => {
          let [a, t] = e;
          return (
            <button key={a} onClick={() => s(a)} className={"py-1.5 rounded-lg " + (l === a ? "bg-white shadow-sm" : "text-slate-500")}>
              {t}
            </button>
          );
        })}
      </div>
      {0 === i.length ? (
        <Kosong teks="Tidak ada tugas." />
      ) : (
        <div className="space-y-2.5">
          {i.map((e) => (
            <KartuTugas
              key={e.id}
              t={e}
              onClick={() =>
                r("tugas", {
                  id: e.id,
                })
              }
            />
          ))}
        </div>
      )}
      {["manager", "operation"].includes(n.role) && (
        <button onClick={() => r("pekerjaan")} className={btnGaris}>
          Lihat laporan kerja on job teknisi
        </button>
      )}
    </div>
  );
}
function FormTugas(e) {
  let { ctx: a, dari: t, jenis: awalJenis } = e;
  const { st: n, go: r } = a,
    l = t ? n.pekerjaan.find((e) => e.id === t) : null,
    ops = adaOperation(),
    s = l
      ? l.rows.map((e) => ({
          ...e,
        }))
      : [
          {
            type: "",
            berat: "",
            jumlah: "",
          },
        ],
    [jenis, setJenis] = useState(l ? "pemeriksaan" : JENIS_TUGAS[awalJenis] ? awalJenis : "pemeriksaan"),
    [i, c] = useState({
      tempat: l ? l.konsumen : "",
      alamat: (l && l.alamat) || "",
      tglMulai: addDays(todayStr(), 1),
      tglSelesai: addDays(todayStr(), 1),
      usulanIds: l ? [l.teknisiId] : [],
      catatan: "",
    }),
    [m, o] = useState(s),
    [u, d] = useState(""),
    p = (e, a) =>
      c((t) => ({
        ...t,
        [e]: a,
      })),
    k = USERS.filter((e) => "teknisi" === e.role),
    g = sum(m, (e) => e.jumlah),
    nama = JENIS_TUGAS[jenis].toLowerCase(),
    kerja = "pemeriksaan" !== jenis;
  return (
    <div className="space-y-4">
      <Kembali onClick={() => r(l ? "pekerjaan" : "tugas", l ? { id: l.id } : {})} teks="Batal" />
      <div>
        <h2 className="text-xl font-black">Buat tugas {nama}</h2>
        <p className="text-xs text-slate-500">
          {ops
            ? "Tugas dikirim ke Operation untuk dicek dan ditunjuk teknisinya. Hasil kerja dicek Operation lalu diteruskan kembali ke Anda."
            : "Belum ada akun Operation — tugas langsung dikirim ke teknisi yang Anda pilih."}
          {l && ` Diisi otomatis dari ${l.jenis.toLowerCase()} ${l.id}.`}
        </p>
      </div>
      <Seksi judul="Jenis tugas">
        <div className="grid grid-cols-3 gap-2">
          {Object.keys(JENIS_TUGAS).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={jenis === k}
              onClick={() => setJenis(k)}
              className={"rounded-xl border-2 p-2.5 text-left " + (jenis === k ? "border-red-500 bg-red-50" : "border-slate-200 bg-white")}
            >
              <b className="block text-sm">{JENIS_TUGAS[k]}</b>
              <span className="text-[10px] text-slate-500 leading-tight block">{KET_JENIS[k]}</span>
            </button>
          ))}
        </div>
      </Seksi>
      <Seksi judul={"Langkah 1 · Lokasi & jadwal"}>
        <div className="space-y-3">
          <Lab t={kerja ? "Konsumen / tempat" : "Tempat pemeriksaan"}>
            <input value={i.tempat} onChange={(e) => p("tempat", e.target.value)} placeholder="Nama perusahaan / instansi" className={inp} />
          </Lab>
          <Lab t="Alamat" hint="opsional">
            <input value={i.alamat} onChange={(e) => p("alamat", e.target.value)} className={inp} />
          </Lab>
          <div className="grid grid-cols-2 gap-2">
            <Lab t="Tanggal mulai">
              <input type="date" value={i.tglMulai} onChange={(e) => p("tglMulai", e.target.value)} className={inp} />
            </Lab>
            <Lab t="Target selesai">
              <input type="date" value={i.tglSelesai} onChange={(e) => p("tglSelesai", e.target.value)} className={inp} />
            </Lab>
          </div>
        </div>
      </Seksi>
      <Seksi judul={"Langkah 2 · " + (kerja ? `APAR yang di${"refilling" === jenis ? "isi ulang" : "adakan"}` : "APAR yang diperiksa")}>
        <BarisApar rows={m} setRows={o} />
        <div className="flex justify-between items-center pt-3 mt-3 border-t border-slate-100">
          <span className="font-bold">Jumlah APAR</span>
          <span className="text-xl font-black tabular-nums">{g}</span>
        </div>
      </Seksi>
      <Seksi judul={ops ? "Langkah 3 · Usulan teknisi & catatan" : "Langkah 3 · Teknisi yang ditugaskan"}>
        {ops && <p className="text-[11px] text-slate-500 mb-2">Opsional — Operation yang menentukan teknisi akhirnya.</p>}
        <div className="space-y-2">
          {k.map((e) => (
            <label key={e.id} className="flex items-center gap-3 text-sm bg-slate-50 rounded-xl p-3">
              <input
                type="checkbox"
                className="w-5 h-5 accent-red-600"
                checked={i.usulanIds.includes(e.id)}
                onChange={(a) => p("usulanIds", a.target.checked ? [...i.usulanIds, e.id] : i.usulanIds.filter((a) => a !== e.id))}
              />
              {e.name}
            </label>
          ))}
          {0 === k.length && <p className="text-sm text-slate-500">Belum ada akun teknisi.</p>}
        </div>
        <div className="mt-3">
          <Lab t={ops ? "Catatan untuk Operation & teknisi" : "Catatan untuk teknisi"} hint="opsional">
            <textarea rows="2" value={i.catatan} onChange={(e) => p("catatan", e.target.value)} className={inp} />
          </Lab>
        </div>
      </Seksi>
      {u && <p className="text-sm text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl p-3">{u}</p>}
      <button
        onClick={() => {
          const e = m
            .filter((e) => e.type || e.berat || e.jumlah)
            .map((e) => ({
              ...e,
              jumlah: Number(e.jumlah) || 0,
            }));
          if (!i.tempat.trim()) return d(kerja ? "Isi nama konsumen / tempat." : "Isi tempat pemeriksaan.");
          if (!i.tglMulai || !i.tglSelesai || i.tglSelesai < i.tglMulai) return d("Target selesai tidak boleh sebelum tanggal mulai.");
          if (!e.length || e.some((e) => !e.type || !e.berat || e.jumlah < 1)) return d("Lengkapi type, berat, dan jumlah APAR.");
          if (g > 300) return d("Maksimal 300 APAR per tugas — pecah menjadi beberapa tugas.");
          if (!ops && !i.usulanIds.length) return d("Pilih minimal satu teknisi.");
          d("");
          a.simpanTugas({
            ...i,
            jenis: jenis,
            tempat: i.tempat.trim(),
            jumlah: g,
            type: e[0].type,
            berat: e[0].berat,
            rows: e,
            units: kerja ? [] : buatUnit(e),
            hasil: null,
            sumber: l ? l.id : null,
          });
        }}
        className={btnUtama}
      >
        <Ico d={I.send} />
        {ops ? " Kirim ke Operation" : " Kirim tugas ke teknisi"}
      </button>
    </div>
  );
}
// Alur tugas (dipantau Administration & Direktur): titik selesai / aktif per tahap, dengan waktu dari riwayat
function AlurTugas(e) {
  let { t: a } = e;
  const n = tahapSelesai(a),
    cari = (re) => [...(a.history || [])].reverse().find((h) => re.test(h.action)),
    info = [
      cari(/dibuat/i),
      cari(/^Dicek .*teknisi/i),
      cari(/Hasil dikirim|selesai, laporan/i),
      cari(/diteruskan ke Administration/i),
      cari(/diselesaikan/i),
      cari(/diselesaikan/i),
    ];
  return (
    <ol className="space-y-0" aria-label="Alur tugas">
      {TAHAP_TUGAS.map((label, i) => {
        const done = i < n,
          aktif = i === n && "selesai" !== a.status,
          h = info[i];
        return (
          <li key={label} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={
                  "w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 " +
                  (done ? "bg-emerald-500 text-white" : aktif ? "bg-red-600 text-white ring-4 ring-red-100" : "bg-slate-200 text-slate-500")
                }
              >
                {done ? <Ico d={I.check} size={14} /> : i + 1}
              </span>
              {i < TAHAP_TUGAS.length - 1 && <span className={"w-0.5 flex-1 min-h-[14px] " + (done ? "bg-emerald-300" : "bg-slate-200")} />}
            </div>
            <div className="pb-3 min-w-0">
              <div className={"text-sm leading-6 " + (aktif ? "font-black text-red-700" : done ? "font-bold" : "text-slate-500")}>
                {label}
                {aktif && <span className="ml-1.5 text-[10px] font-bold uppercase tracking-wide">· sekarang</span>}
              </div>
              {done && h && (
                <div className="text-[11px] text-slate-500">
                  {userById(h.by).name}
                  {" · "}
                  {fmtTime(h.t)}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
// Teknisi mengisi hasil tugas refilling / pengadaan
function FormHasilKerja(e) {
  let { ctx: a, t: s, onBatal: batal } = e;
  const h = s.hasil || {},
    [rows, setRows] = useState(() => (h.rows && h.rows.length ? h.rows : s.rows).map((x) => ({ ...x }))),
    [tgl, setTgl] = useState(h.tgl || todayStr()),
    [foto, setFoto] = useState(h.foto || []),
    [catatan, setCatatan] = useState(h.catatan || ""),
    [err, setErr] = useState(""),
    total = sum(rows, (x) => x.jumlah);
  return (
    <div className="space-y-4">
      <Kembali onClick={batal} />
      <div>
        <div className="text-[11px] font-bold text-slate-400">{noDok(s.id)}</div>
        <h2 className="text-xl font-black">Hasil {JENIS_TUGAS[jenisTugas(s)].toLowerCase()}</h2>
        <p className="text-xs text-slate-500">
          {s.tempat}
          {" · rencana "}
          {s.jumlah}
          {" APAR"}
        </p>
      </div>
      <Seksi judul="Langkah 1 · Tanggal pengerjaan">
        <input type="date" aria-label="Tanggal pengerjaan" value={tgl} onChange={(e) => setTgl(e.target.value)} className={inp} />
      </Seksi>
      <Seksi judul="Langkah 2 · APAR yang dikerjakan">
        <BarisApar rows={rows} setRows={setRows} />
        <div className="flex justify-between items-center pt-3 mt-3 border-t border-slate-100">
          <span className="font-bold">Total dikerjakan</span>
          <span className={"text-xl font-black tabular-nums " + (total !== s.jumlah ? "text-amber-600" : "")}>
            {total}
            <span className="text-sm text-slate-400"> / {s.jumlah}</span>
          </span>
        </div>
        {total !== s.jumlah && total > 0 && <p className="text-[11px] text-amber-700 mt-1">Berbeda dari rencana — jelaskan di catatan.</p>}
      </Seksi>
      <Seksi judul="Langkah 3 · Foto & catatan">
        <FotoKamera
          label="Foto pengerjaan"
          list={foto}
          setList={setFoto}
          max={6}
          info={{
            konsumen: s.tempat,
            teknisi: a.me.name,
            keterangan: `${JENIS_TUGAS[jenisTugas(s)]} APAR · ${noDok(s.id)}`,
          }}
        />
        <div className="mt-3">
          <Lab t="Catatan" hint="opsional">
            <textarea rows="2" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="mis. 2 tabung tidak bisa diisi ulang" className={inp} />
          </Lab>
        </div>
      </Seksi>
      {err && <p className="text-sm text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl p-3">{err}</p>}
      <button
        onClick={() => {
          const r = rows.filter((x) => x.type || x.berat || x.jumlah).map((x) => ({ ...x, jumlah: Number(x.jumlah) || 0 }));
          if (!tgl) return setErr("Isi tanggal pengerjaan.");
          if (!r.length || r.some((x) => !x.type || !x.berat || x.jumlah < 1)) return setErr("Lengkapi type, berat, dan jumlah APAR yang dikerjakan.");
          if (!foto.length) return setErr("Tambahkan minimal satu foto pengerjaan.");
          if (!confirm(adaOperation() ? "Kirim hasil ke Operation untuk dicek?" : "Kirim hasil ke Administration?")) return;
          setErr("");
          a.kirimHasil(s.id, { tgl, rows: r, foto, catatan: catatan.trim() });
          batal();
        }}
        className={btnUtama}
      >
        <Ico d={I.send} />
        {adaOperation() ? " Kirim hasil ke Operation" : " Kirim hasil ke Administration"}
      </button>
    </div>
  );
}
function DetailTugas(e) {
  let { ctx: a, id: t } = e;
  const { st: n, me: r, go: l } = a,
    s = n.tugas.find((e) => e.id === t),
    [i, c] = useState(null),
    [m, o] = useState(!1),
    [isiHasil, setIsiHasil] = useState(!1),
    [pilih, setPilih] = useState(null),
    [catatan, setCatatan] = useState(""),
    [errOps, setErrOps] = useState("");
  if (!s)
    return (
      <div className="space-y-4">
        <Kembali onClick={() => l("tugas")} />
        <Kosong teks="Tugas tidak ditemukan (mungkin sudah dihapus)." />
      </div>
    );
  const u = progres(s),
    kerja = tugasKerja(s),
    d = kerja ? 0 : s.units.filter(unitLayak).length,
    p = "teknisi" === r.role && s.teknisiIds.includes(r.id),
    k = p && "dikerjakan" === s.status && !kerja,
    ops = adaOperation(),
    sebagaiOps = "operation" === r.role || ("manager" === r.role && !ops),
    tunjuk = pilih || {
      teknisiIds: s.teknisiIds.length ? s.teknisiIds : s.usulanIds || [],
      tglMulai: s.tglMulai,
      tglSelesai: s.tglSelesai,
    },
    setTunjuk = (k2, v) => setPilih({ ...tunjuk, [k2]: v }),
    sudahKirim = ["cek_hasil", "diteruskan", "selesai"].includes(s.status),
    namaJenis = JENIS_TUGAS[jenisTugas(s)],
    dikembalikan = "dikerjakan" === s.status && /dikembalikan/i.test(((s.history || []).slice(-1)[0] || {}).action || ""),
    catatanKembali = dikembalikan ? (s.history || []).slice(-1)[0].note : "";
  if (null !== i)
    return (
      <FormUnit
        t={s}
        idx={i}
        me={r}
        onBatal={() => c(null)}
        onSimpan={(e, t) => {
          a.simpanUnit(s.id, i, e);
          const n = t ? s.units.findIndex((e, a) => a > i && !unitTerisi(e)) : -1;
          (c(n >= 0 ? n : null), n < 0 && window.scrollTo(0, 0));
        }}
      />
    );
  if (isiHasil) return <FormHasilKerja ctx={a} t={s} onBatal={() => (setIsiHasil(!1), window.scrollTo(0, 0))} />;
  const kotakCatatan = (
    <Lab t="Catatan" hint="opsional">
      <textarea rows="2" value={catatan} onChange={(e) => setCatatan(e.target.value)} className={inp} />
    </Lab>
  );
  return (
    <div className="space-y-4">
      <Kembali onClick={() => l("tugas")} />
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-400">
              {noDok(s.id)}
              {" · "}
              <span className={kerja ? "text-orange-600" : "text-blue-600"}>{namaJenis}</span>
            </div>
            <h2 className="text-lg font-black leading-snug">{s.tempat}</h2>
            {s.alamat && <div className="text-xs text-slate-500">{s.alamat}</div>}
          </div>
          <Badge map={ST_TUGAS} status={s.status} />
        </div>
        <div className="mt-3">
          <Baris k="Jadwal" v={`${fmtDate(s.tglMulai)} – ${fmtDate(s.tglSelesai)}`} />
          <Baris k="Jumlah APAR" v={s.jumlah} />
          <Baris k="Type / berat" v={`${s.type} · ${s.berat}${(s.rows || []).length > 1 ? " + lainnya" : ""}`} />
          <Baris k="Teknisi" v={s.teknisiIds.length ? s.teknisiIds.map((e) => userById(e).name).join(", ") : "Belum ditunjuk"} />
          {s.operationId && <Baris k="Dicek Operation" v={userById(s.operationId).name} />}
          <Baris k="Dibuat oleh" v={userById(s.dibuatOleh).name} />
          {s.catatan && <Baris k="Catatan" v={s.catatan} />}
          {s.catatanOps && <Baris k="Catatan Operation" v={s.catatanOps} />}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex-1">
            <Bar pct={u.pct} />
          </div>
          <span className="text-xs font-bold tabular-nums">
            {u.d}/{u.n}
            {kerja ? " dikerjakan" : " diperiksa"}
          </span>
        </div>
        {!kerja && u.d > 0 && (
          <p className="text-xs text-slate-500 mt-1.5">
            <b className="text-emerald-700">
              {d}
              {" layak"}
            </b>
            {" · "}
            <b className="text-rose-600">
              {u.d - d}
              {" tidak layak"}
            </b>
          </p>
        )}
      </div>
      {dikembalikan && p && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-sm text-rose-800">
          <b>Dikembalikan untuk diperbaiki.</b>
          {catatanKembali ? ` “${catatanKembali}”` : ""}
        </div>
      )}
      {sebagaiOps && "cek_ops" === s.status && (
        <Seksi judul={"manager" === r.role ? "Tunjuk teknisi (pengganti Operation)" : "Cek tugas & tunjuk teknisi"}>
          <div className="space-y-3">
            <div className="space-y-2">
              {USERS.filter((x) => "teknisi" === x.role).map((x) => (
                <label key={x.id} className="flex items-center gap-3 text-sm bg-slate-50 rounded-xl p-3">
                  <input
                    type="checkbox"
                    className="w-5 h-5 accent-red-600"
                    checked={tunjuk.teknisiIds.includes(x.id)}
                    onChange={(ev) => setTunjuk("teknisiIds", ev.target.checked ? [...tunjuk.teknisiIds, x.id] : tunjuk.teknisiIds.filter((y) => y !== x.id))}
                  />
                  <span className="flex-1">{x.name}</span>
                  {(s.usulanIds || []).includes(x.id) && <span className="text-[10px] font-bold text-slate-400">usulan Administration</span>}
                </label>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Lab t="Tanggal mulai">
                <input type="date" value={tunjuk.tglMulai} onChange={(e) => setTunjuk("tglMulai", e.target.value)} className={inp} />
              </Lab>
              <Lab t="Target selesai">
                <input type="date" value={tunjuk.tglSelesai} onChange={(e) => setTunjuk("tglSelesai", e.target.value)} className={inp} />
              </Lab>
            </div>
            <Lab t="Catatan untuk teknisi" hint="opsional">
              <textarea rows="2" value={catatan} onChange={(e) => setCatatan(e.target.value)} className={inp} />
            </Lab>
            {errOps && <p className="text-sm text-rose-600 font-semibold">{errOps}</p>}
            <button
              onClick={() => {
                if (!tunjuk.teknisiIds.length) return setErrOps("Pilih minimal satu teknisi.");
                if (!tunjuk.tglMulai || !tunjuk.tglSelesai || tunjuk.tglSelesai < tunjuk.tglMulai) return setErrOps("Target selesai tidak boleh sebelum tanggal mulai.");
                setErrOps("");
                a.tunjukTeknisi(s.id, { ...tunjuk, catatanOps: catatan.trim() });
                setCatatan("");
              }}
              className={btnUtama}
            >
              <Ico d={I.send} />
              {" Kirim ke teknisi"}
            </button>
          </div>
        </Seksi>
      )}
      {sebagaiOps && "cek_hasil" === s.status && (
        <Seksi judul="Periksa hasil teknisi">
          <div className="space-y-3">
            <p className="text-xs text-slate-500">Periksa {kerja ? "hasil pekerjaan dan foto" : "tabel pemeriksaan"} di bawah, lalu teruskan ke Administration atau kembalikan ke teknisi.</p>
            {kotakCatatan}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => (a.kembalikanTugas(s.id, catatan.trim()), setCatatan(""))} className="py-3 rounded-2xl border border-rose-300 text-rose-700 font-bold text-sm">
                Kembalikan ke teknisi
              </button>
              <button onClick={() => (a.teruskanTugas(s.id, catatan.trim()), setCatatan(""))} className="py-3 rounded-2xl bg-red-600 text-white font-black text-sm">
                Teruskan ke Administration
              </button>
            </div>
          </div>
        </Seksi>
      )}
      {"manager" === r.role && "diteruskan" === s.status && (
        <Seksi judul="Selesaikan tugas">
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              {ops ? "Sudah dicek Operation." : "Hasil dikirim teknisi."} Periksa laporan, lalu selesaikan atau kembalikan.
            </p>
            {kotakCatatan}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => (a.kembalikanTugas(s.id, catatan.trim()), setCatatan(""))} className="py-3 rounded-2xl border border-rose-300 text-rose-700 font-bold text-sm">
                {ops ? "Kembalikan ke Operation" : "Kembalikan ke teknisi"}
              </button>
              <button onClick={() => a.selesaikanTugas(s.id)} className="py-3 rounded-2xl bg-emerald-600 text-white font-black text-sm">
                Tugas selesai
              </button>
            </div>
          </div>
        </Seksi>
      )}
      {p && "baru" === s.status && (
        <button onClick={() => a.terimaTugas(s.id)} className={btnUtama}>
          <Ico d={I.check} />
          {" Terima tugas"}
        </button>
      )}
      {p && "dikerjakan" === s.status && kerja && (
        <button onClick={() => (setIsiHasil(!0), window.scrollTo(0, 0))} className={btnUtama}>
          <Ico d={I.wrench} />
          {s.hasil ? " Ubah & kirim hasil pekerjaan" : " Isi hasil pekerjaan"}
        </button>
      )}
      {k && u.d < u.n && (
        <button onClick={() => c(s.units.findIndex((e) => !unitTerisi(e)))} className={btnUtama}>
          <Ico d={I.clip} />
          {" Periksa APAR berikutnya (no. "}
          {s.units.find((e) => !unitTerisi(e)).no})
        </button>
      )}
      {k && u.d === u.n && (
        <button
          onClick={() => {
            confirm(ops ? "Kirim hasil pemeriksaan ke Operation dan buat laporan PDF?" : "Kirim hasil pemeriksaan ke Administration dan buat laporan PDF?") && a.kirimHasil(s.id);
          }}
          className={btnUtama}
        >
          <Ico d={I.file} />
          {ops ? " Kirim hasil ke Operation" : " Kirim hasil ke Administration"}
        </button>
      )}
      {sudahKirim &&
        (s.pdf ? (
          <button onClick={() => bukaBerkas(s.pdf.fileId, s.pdf.name, a.setToast)} className={btnUtama}>
            <Ico d={I.file} />
            {" Buka laporan PDF (Drive)"}
          </button>
        ) : (
          <button onClick={() => a.setLaporan({ jenis: kerja ? "kerja" : "pemeriksaan", id: s.id })} className={btnUtama}>
            <Ico d={I.file} />
            {" Lihat laporan "}
            {0 === String(s.id).indexOf("tmp-") || a.sinkron.antri ? "(PDF dibuat saat terkirim)" : ""}
          </button>
        ))}
      {["manager", "direktur", "operation"].includes(r.role) && (
        <Seksi judul="Alur tugas">
          <AlurTugas t={s} />
        </Seksi>
      )}
      {kerja ? (
        <React.Fragment>
          <Seksi judul="Rencana APAR">
            <table className="w-full text-sm">
              <tbody>
                {s.rows.map((e, a) => (
                  <tr key={a} className="border-b border-slate-100 last:border-0">
                    <td className="py-2">
                      {e.type}
                      <div className="text-[11px] text-slate-400">{e.berat}</div>
                    </td>
                    <td className="py-2 text-right font-black">
                      {e.jumlah}
                      {" unit"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Seksi>
          {s.hasil && (
            <Seksi
              judul="Hasil pekerjaan"
              aksi={
                <button onClick={() => a.setLaporan({ jenis: "kerja", id: s.id })} className="text-xs font-bold text-red-600">
                  Pratinjau PDF
                </button>
              }
            >
              <Baris k="Tanggal pengerjaan" v={fmtDate(s.hasil.tgl)} />
              {s.hasil.rows.map((e, a) => (
                <Baris key={a} k={`${e.type.split(" (")[0]} · ${e.berat}`} v={`${e.jumlah} unit`} />
              ))}
              <Baris k="Total dikerjakan" v={`${sum(s.hasil.rows, (x) => x.jumlah)} dari ${s.jumlah} APAR`} />
              {s.hasil.catatan && <Baris k="Catatan teknisi" v={s.hasil.catatan} />}
              {(s.hasil.foto || []).length > 0 && (
                <div className="grid grid-cols-2 gap-2 mt-3">
                  {s.hasil.foto.map((f, i) => (
                    <Foto key={i} f={f} className="w-full aspect-[4/3] object-contain bg-slate-900 rounded-xl border border-slate-200" />
                  ))}
                </div>
              )}
            </Seksi>
          )}
        </React.Fragment>
      ) : (
        <Seksi
          judul="Tabel pemeriksaan"
          aksi={
            !["cek_ops", "baru"].includes(s.status) && (
              <button
                onClick={() =>
                  a.setLaporan({
                    jenis: "pemeriksaan",
                    id: s.id,
                  })
                }
                className="text-xs font-bold text-red-600"
              >
                Pratinjau PDF
              </button>
            )
          }
        >
          <div className="overflow-x-auto -mx-4 px-4">
            <table className="w-full text-xs min-w-[520px]">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wide text-slate-500 border-b border-slate-200">
                  <th className="py-2 pr-2">No</th>
                  <th className="pr-2">Lokasi</th>
                  <th className="pr-2">Tekanan</th>
                  <th className="pr-2">Masa berlaku</th>
                  <th className="pr-2">Selang</th>
                  <th className="pr-2">Handle</th>
                  <th className="pr-2">Pin</th>
                  <th>Hasil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {s.units.map((e, a) => {
                  const t = unitTerisi(e);
                  return (
                    <tr key={a} onClick={() => k && c(a)} className={k ? "cursor-pointer active:bg-slate-50" : ""}>
                      <td className="py-2 pr-2 font-bold">{e.no}</td>
                      <td className="pr-2">
                        {e.lokasi || <span className="text-slate-300">—</span>}
                        <div className="text-[10px] text-slate-400">
                          {e.type.split(" ")[0]} {e.berat}
                        </div>
                      </td>
                      <td className="pr-2">{e.tekanan || "—"}</td>
                      <td className={"pr-2 " + (e.kedaluwarsa && e.kedaluwarsa < todayStr() ? "text-rose-600 font-bold" : "")}>
                        {e.kedaluwarsa ? fmtDate(e.kedaluwarsa) : "—"}
                      </td>
                      <td className="pr-2">{e.selang || "—"}</td>
                      <td className="pr-2">{e.handle || "—"}</td>
                      <td className="pr-2">{e.pin ? ("Ada & tersegel" === e.pin ? "Ada" : "Hilang") : "—"}</td>
                      <td>
                        {t ? (
                          unitLayak(e) ? (
                            <span className="font-bold text-emerald-700">Layak</span>
                          ) : (
                            <span className="font-bold text-rose-600">Tidak layak</span>
                          )
                        ) : (
                          <span className="text-slate-400">Belum</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {k && <p className="text-[11px] text-slate-500 mt-2">Ketuk baris untuk mengisi atau mengubah.</p>}
        </Seksi>
      )}
      <Seksi judul="Riwayat">
        <Riwayat list={s.history} />
      </Seksi>
      {["manager", "direktur"].includes(r.role) && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <p className="text-[11px] text-slate-500">
            {"selesai" === s.status
              ? "Menghapus tugas tidak menghapus laporan PDF yang sudah tersimpan di Google Drive."
              : "Teknisi yang ditugaskan akan menerima pemberitahuan bahwa tugas ini dibatalkan."}
          </p>
          {m ? (
            <div className="space-y-2">
              <p className="text-sm font-bold text-rose-700">
                {'Yakin hapus tugas "'}
                {s.tempat}
                {'"? Data tugas di aplikasi ikut terhapus.'}
              </p>
              <div className="flex gap-2">
                <button onClick={() => o(!1)} className="flex-1 py-3 rounded-xl border border-slate-300 font-bold text-sm">
                  Batal
                </button>
                <button onClick={() => a.hapusTugas(s.id)} className="flex-1 py-3 rounded-xl bg-rose-600 text-white font-black text-sm">
                  Ya, hapus tugas
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => o(!0)} className={btnGaris + " flex items-center justify-center gap-2 text-rose-700"}>
              <Ico d={I.trash} size={16} />
              {" Hapus tugas"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
function FormUnit(e) {
  let { t: a, idx: t, me: n, onBatal: r, onSimpan: l } = e;
  const [s, i] = useState(() => ({
      ...a.units[t],
      foto: a.units[t].foto || [],
    })),
    c = (e, a) =>
      i((t) => ({
        ...t,
        [e]: a,
      })),
    m = unitTerisi(s),
    o = a.units.filter((e, a) => a !== t && !unitTerisi(e)).length;
  return (
    <div className="space-y-4">
      <Kembali onClick={r} teks="Kembali ke tabel" />
      <div>
        <div className="text-[11px] font-bold text-slate-400">{a.tempat}</div>
        <h2 className="text-xl font-black">
          {"APAR no. "}
          {s.no}{" "}
          <span className="text-sm font-bold text-slate-400">
            {"dari "}
            {a.units.length}
          </span>
        </h2>
      </div>
      <Seksi judul="Langkah 1 · Identitas APAR">
        <div className="space-y-3">
          <Lab t="Lokasi penempatan">
            <input value={s.lokasi} onChange={(e) => c("lokasi", e.target.value)} placeholder="mis. Lobi lantai 1" className={inp} />
          </Lab>
          <div className="grid grid-cols-2 gap-2">
            <Lab t="Type">
              <select value={s.type} onChange={(e) => c("type", e.target.value)} className={inp}>
                {TYPE_APAR.map((e) => (
                  <option key={e}>{e}</option>
                ))}
              </select>
            </Lab>
            <Lab t="Berat">
              <select value={s.berat} onChange={(e) => c("berat", e.target.value)} className={inp}>
                {BERAT_APAR.map((e) => (
                  <option key={e}>{e}</option>
                ))}
              </select>
            </Lab>
          </div>
        </div>
      </Seksi>
      <Seksi judul="Langkah 2 · Hasil pemeriksaan">
        <div className="space-y-4">
          <div>
            <div className="text-xs font-bold text-slate-600 mb-1.5">Tekanan tabung (manometer)</div>
            <Segmen label="Tekanan" value={s.tekanan} options={OPSI.tekanan} onChange={(e) => c("tekanan", e)} />
          </div>
          <Lab t="Masa berlaku isi" hint="tanggal kedaluwarsa pada label">
            <input type="date" aria-label="Masa berlaku" value={s.kedaluwarsa} onChange={(e) => c("kedaluwarsa", e.target.value)} className={inp} />
          </Lab>
          {s.kedaluwarsa && s.kedaluwarsa < todayStr() && (
            <p className="text-xs text-rose-600 font-bold -mt-2">Sudah kedaluwarsa — perlu isi ulang.</p>
          )}
          <div>
            <div className="text-xs font-bold text-slate-600 mb-1.5">Selang / horn</div>
            <Segmen label="Selang" value={s.selang} options={OPSI.selang} onChange={(e) => c("selang", e)} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-600 mb-1.5">Handle / tuas</div>
            <Segmen label="Handle" value={s.handle} options={OPSI.handle} onChange={(e) => c("handle", e)} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-600 mb-1.5">{"Pin pengaman & segel"}</div>
            <Segmen label="Pin" value={s.pin} options={OPSI.pin} onChange={(e) => c("pin", e)} />
          </div>
          <Lab t="Keterangan" hint="opsional">
            <input value={s.ket} onChange={(e) => c("ket", e.target.value)} placeholder="mis. Perlu isi ulang, label pudar" className={inp} />
          </Lab>
          <FotoKamera
            label="Foto APAR"
            list={s.foto}
            setList={(e) => c("foto", e)}
            max={2}
            info={{
              konsumen: a.tempat,
              teknisi: n ? n.name : "-",
              keterangan: `APAR no. ${s.no}${s.lokasi ? " · " + s.lokasi : ""}`,
            }}
          />
        </div>
      </Seksi>
      {m && (
        <div
          className={
            "rounded-2xl p-3 text-sm font-bold text-center " +
            (unitLayak(s) ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-rose-50 text-rose-700 border border-rose-200")
          }
        >
          {"Hasil: "}
          {unitLayak(s) ? "LAYAK" : "TIDAK LAYAK"}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button disabled={!m} onClick={() => l(s, !1)} className="py-3 rounded-2xl border border-slate-300 font-bold text-sm disabled:opacity-40">
          Simpan
        </button>
        <button disabled={!m} onClick={() => l(s, !0)} className="py-3 rounded-2xl bg-red-600 text-white font-black text-sm disabled:opacity-40">
          {o ? "Simpan & berikutnya" : "Simpan"}
        </button>
      </div>
    </div>
  );
}
function FormPekerjaan(e) {
  let { ctx: a } = e;
  const { go: t } = a,
    [n, r] = useState({
      tanggal: todayStr(),
      jenis: "Refilling",
      konsumen: "",
      alamat: "",
    }),
    [l, s] = useState([
      {
        type: "",
        berat: "",
        jumlah: "",
      },
    ]),
    [i, c] = useState([]),
    [m, o] = useState(""),
    u = (e, a) =>
      r((t) => ({
        ...t,
        [e]: a,
      }));
  return (
    <div className="space-y-4">
      <Kembali onClick={() => t("home")} teks="Batal" />
      <div>
        <h2 className="text-xl font-black">Lapor kerja</h2>
        <p className="text-xs text-slate-500">
          Isi setelah selesai refilling atau pengadaan. Laporan otomatis masuk ke Administration (dan Operation) untuk dijadwalkan pemeriksaan.
        </p>
      </div>
      <Seksi judul="Langkah 1 · Data pekerjaan">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {["Refilling", "Pengadaan"].map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => u("jenis", e)}
                className={"rounded-xl border-2 p-3 text-left " + (n.jenis === e ? "border-red-500 bg-red-50" : "border-slate-200 bg-white")}
              >
                <b className="block text-sm">{e}</b>
                <span className="text-[11px] text-slate-500">{"Refilling" === e ? "isi ulang APAR" : "APAR baru"}</span>
              </button>
            ))}
          </div>
          <Lab t="Tanggal pengerjaan">
            <input type="date" value={n.tanggal} onChange={(e) => u("tanggal", e.target.value)} className={inp} />
          </Lab>
          <Lab t="Nama perusahaan / instansi / konsumen">
            <input value={n.konsumen} onChange={(e) => u("konsumen", e.target.value)} className={inp} />
          </Lab>
          <Lab t="Alamat" hint="opsional">
            <input value={n.alamat} onChange={(e) => u("alamat", e.target.value)} className={inp} />
          </Lab>
        </div>
      </Seksi>
      <Seksi judul="Langkah 2 · APAR yang dikerjakan">
        <BarisApar rows={l} setRows={s} />
      </Seksi>
      <Seksi judul="Langkah 3 · Foto dokumentasi">
        <FotoKamera
          label="Foto pengerjaan"
          list={i}
          setList={c}
          max={6}
          info={{
            konsumen: n.konsumen.trim(),
            teknisi: a.me.name,
            keterangan: `${n.jenis} APAR`,
          }}
          syarat={n.konsumen.trim() ? "" : "Isi nama perusahaan / konsumen dulu — dipakai untuk watermark foto."}
        />
      </Seksi>
      {m && <p className="text-sm text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl p-3">{m}</p>}
      <button
        onClick={() => {
          const e = l
            .filter((e) => e.type || e.berat || e.jumlah)
            .map((e) => ({
              ...e,
              jumlah: Number(e.jumlah) || 0,
            }));
          return n.tanggal
            ? n.konsumen.trim()
              ? !e.length || e.some((e) => !e.type || !e.berat || e.jumlah < 1)
                ? o("Lengkapi type, berat, dan jumlah APAR.")
                : i.length
                  ? (o(""),
                    void a.simpanPekerjaan({
                      ...n,
                      konsumen: n.konsumen.trim(),
                      rows: e,
                      foto: i,
                    }))
                  : o("Tambahkan minimal satu foto dokumentasi pengerjaan.")
              : o("Isi nama perusahaan / instansi / konsumen.")
            : o("Isi tanggal pengerjaan.");
        }}
        className={btnUtama}
      >
        <Ico d={I.send} />
        {" Simpan pekerjaan"}
      </button>
    </div>
  );
}
function DaftarPekerjaan(e) {
  let { ctx: a } = e;
  const { st: t, me: n, go: r } = a,
    l = "teknisi" === n.role ? t.pekerjaan.filter((e) => e.teknisiId === n.id) : t.pekerjaan;
  return (
    <div className="space-y-3">
      <Kembali onClick={() => r("teknisi" === n.role ? "home" : "tugas")} />
      <h2 className="text-xl font-black">{"Pekerjaan refilling & pengadaan"}</h2>
      {0 === l.length ? (
        <Kosong teks="Belum ada pekerjaan." />
      ) : (
        <div className="space-y-2.5">
          {l.map((e) => (
            <KartuPekerjaan
              key={e.id}
              p={e}
              onClick={() =>
                r("pekerjaan", {
                  id: e.id,
                })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
function DetailPekerjaan(e) {
  let { ctx: a, id: t } = e;
  const { st: n, me: r, go: l } = a,
    s = n.pekerjaan.find((e) => e.id === t);
  return s ? (
    <div className="space-y-4">
      <Kembali onClick={() => l("pekerjaan")} />
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="text-[11px] font-bold text-slate-400">{noDok(s.id)}</div>
        <h2 className="text-lg font-black">{s.konsumen}</h2>
        <div className="mt-2">
          <Baris k="Jenis" v={s.jenis} />
          <Baris k="Tanggal" v={fmtDate(s.tanggal)} />
          <Baris k="Teknisi" v={userById(s.teknisiId).name} />
          {s.alamat && <Baris k="Alamat" v={s.alamat} />}
          <Baris k="Pemeriksaan" v={s.taskId ? `Dijadwalkan · ${noDok(s.taskId)}` : "Belum dijadwalkan"} />
        </div>
      </div>
      {"manager" === r.role && !s.taskId && (
        <button
          onClick={() =>
            l("buatTugas", {
              dari: s.id,
            })
          }
          className={btnUtama}
        >
          <Ico d={I.clip} />
          {" Jadwalkan tugas pemeriksaan"}
        </button>
      )}
      {s.pdf && (
        <button onClick={() => bukaBerkas(s.pdf.fileId, s.pdf.name, a.setToast)} className={btnUtama}>
          <Ico d={I.file} />
          {" Buka PDF dokumentasi (Drive)"}
        </button>
      )}
      {s.taskId && (
        <button
          onClick={() =>
            l("tugas", {
              id: s.taskId,
            })
          }
          className={btnGaris}
        >
          {"Buka tugas "}
          {noDok(s.taskId)}
        </button>
      )}
      <Seksi judul="APAR">
        <table className="w-full text-sm">
          <tbody>
            {s.rows.map((e, a) => (
              <tr key={a} className="border-b border-slate-100 last:border-0">
                <td className="py-2">
                  {e.type}
                  <div className="text-[11px] text-slate-400">{e.berat}</div>
                </td>
                <td className="py-2 text-right font-black">
                  {e.jumlah}
                  {" unit"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Seksi>
      <Seksi
        judul="Dokumentasi"
        aksi={
          <button
            onClick={() =>
              a.setLaporan({
                jenis: "pekerjaan",
                id: s.id,
              })
            }
            className="text-xs font-bold text-red-600"
          >
            Pratinjau PDF
          </button>
        }
      >
        {s.foto.length ? (
          <div className="grid grid-cols-2 gap-2">
            {s.foto.map((e, a) => (
              <Foto key={a} f={e} className="w-full aspect-[4/3] object-contain bg-slate-900 rounded-xl border border-slate-200" />
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">Tidak ada foto.</p>
        )}
      </Seksi>
    </div>
  ) : (
    <Kosong teks="Pekerjaan tidak ditemukan." />
  );
}
function DaftarAju(e) {
  let { ctx: a } = e;
  const { st: t, me: n, go: r } = a,
    [l, s] = useState("proses"),
    i = ("teknisi" === n.role ? t.aju.filter((e) => e.pemohonId === n.id) : t.aju).filter((e) =>
      "proses" === l ? !["dibayar", "ditolak"].includes(e.status) : ["dibayar", "ditolak"].includes(e.status),
    ),
    c = {
      teknisi: "Pengajuan Gaji",
      manager: "Persetujuan",
      direktur: "Pembayaran",
    }[n.role];
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black">{c}</h2>
        {"teknisi" === n.role && (
          <button
            onClick={() =>
              r("formAju", {
                jenis: "gaji",
              })
            }
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold"
          >
            + Ajukan gaji
          </button>
        )}
        {"manager" === n.role && (
          <button
            onClick={() =>
              r("formAju", {
                jenis: "pembayaran",
              })
            }
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold"
          >
            + Ajukan pembayaran
          </button>
        )}
      </div>
      {"manager" === n.role && t.aju.some((e) => "menunggu_direktur" === e.status) && (
        <button
          onClick={a.ingatkanDirektur}
          className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center gap-2"
        >
          <Ico d={I.send} size={16} />
          {" Ingatkan Direktur ("}
          {t.aju.filter((e) => "menunggu_direktur" === e.status).length}
          {" menunggu)"}
        </button>
      )}
      <div className="grid grid-cols-2 bg-slate-200 rounded-xl p-1 text-sm font-bold">
        {[
          ["proses", "Dalam proses"],
          ["selesai", "Selesai"],
        ].map((e) => {
          let [a, t] = e;
          return (
            <button key={a} onClick={() => s(a)} className={"py-1.5 rounded-lg " + (l === a ? "bg-white shadow-sm" : "text-slate-500")}>
              {t}
            </button>
          );
        })}
      </div>
      {0 === i.length ? (
        <Kosong teks="Tidak ada pengajuan." />
      ) : (
        <div className="space-y-2.5">
          {i.map((e) => (
            <KartuAju
              key={e.id}
              a={e}
              onClick={() =>
                r("aju", {
                  id: e.id,
                })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
function FormAju(e) {
  let { ctx: a, jenis: t, editId: n } = e;
  const { st: r, me: l, go: s } = a,
    i = n ? r.aju.find((e) => e.id === n) : null,
    c = i ? i.jenis : t,
    m = addMonths(todayStr(), -1).slice(0, 7),
    [o, u] = useState(() =>
      i
        ? {
            ...i,
            rincian: i.rincian.map((e) => ({
              ...e,
            })),
          }
        : "gaji" === c
          ? {
              jenis: "gaji",
              periode: m,
              keperluan: "",
              kategori: "Operasional",
              jenisBiaya: "Gaji & upah karyawan",
              rincian: [
                {
                  desc: "Gaji pokok",
                  jumlah: "",
                },
                {
                  desc: "Lembur",
                  jumlah: "",
                },
                {
                  desc: "Uang makan & transport",
                  jumlah: "",
                },
              ],
              bank: "",
              rekening: "",
              atasNama: l.name,
              lampiran: [],
              catatan: "",
            }
          : {
              jenis: "pembayaran",
              keperluan: "",
              kategori: "HPP",
              jenisBiaya: "",
              rincian: [
                {
                  desc: "",
                  jumlah: "",
                },
              ],
              bank: "",
              rekening: "",
              atasNama: "",
              lampiran: [],
              catatan: "",
            },
    ),
    [d, p] = useState(""),
    k = (e, a) =>
      u((t) => ({
        ...t,
        [e]: a,
      })),
    g = (e, a, t) =>
      u((n) => ({
        ...n,
        rincian: n.rincian.map((n, r) =>
          r === e
            ? {
                ...n,
                [a]: t,
              }
            : n,
        ),
      })),
    b = sum(o.rincian, (e) => e.jumlah);
  return (
    <div className="space-y-4">
      <Kembali
        onClick={() =>
          s(
            "aju",
            n
              ? {
                  id: n,
                }
              : {},
          )
        }
        teks="Batal"
      />
      <div>
        <h2 className="text-xl font-black">{"gaji" === c ? "Pengajuan gaji" : "Pengajuan pembayaran"}</h2>
        <p className="text-xs text-slate-500">
          {"gaji" === c ? "Diperiksa Administration, lalu dibayar Direktur." : "Langsung ke Direktur untuk dibayar."}
        </p>
      </div>
      <Seksi judul={"gaji" === c ? "Langkah 1 · Periode gaji" : "Langkah 1 · Keperluan"}>
        {"gaji" === c ? (
          <Lab t="Bulan">
            <input type="month" value={o.periode} onChange={(e) => k("periode", e.target.value)} className={inp} />
          </Lab>
        ) : (
          <div className="space-y-3">
            <Lab t="Keperluan">
              <input
                value={o.keperluan}
                onChange={(e) => k("keperluan", e.target.value)}
                placeholder="mis. Pembelian 20 tabung APAR 6 kg"
                className={inp}
              />
            </Lab>
            <Lab t="Kategori">
              <select
                value={o.kategori}
                onChange={(e) =>
                  u((a) => ({
                    ...a,
                    kategori: e.target.value,
                    jenisBiaya: "",
                  }))
                }
                className={inp}
              >
                <option value="HPP">Pembelian barang (HPP)</option>
                <option value="Operasional">Beban operasional</option>
              </select>
            </Lab>
            <Lab t="Jenis biaya">
              <select aria-label="Jenis biaya" value={o.jenisBiaya} onChange={(e) => k("jenisBiaya", e.target.value)} className={inp}>
                <option value="">— Pilih —</option>
                {JENIS_BIAYA[o.kategori].map((e) => (
                  <option key={e}>{e}</option>
                ))}
              </select>
            </Lab>
          </div>
        )}
      </Seksi>
      <Seksi judul="Langkah 2 · Rincian jumlah">
        <div className="space-y-2">
          {o.rincian.map((e, a) => (
            <div key={a} className="grid grid-cols-[1fr_130px_auto] gap-2 items-center">
              <input
                aria-label={`Uraian ${a + 1}`}
                value={e.desc}
                onChange={(e) => g(a, "desc", e.target.value)}
                placeholder="Uraian"
                className={inp}
              />
              <input
                aria-label={`Jumlah rupiah ${a + 1}`}
                type="number"
                inputMode="numeric"
                min="0"
                value={e.jumlah}
                onChange={(e) => g(a, "jumlah", e.target.value)}
                placeholder="Rp"
                className={inp}
              />
              <button
                type="button"
                aria-label="Hapus baris"
                onClick={() =>
                  u((e) => ({
                    ...e,
                    rincian: e.rincian.filter((e, t) => t !== a),
                  }))
                }
                className="text-slate-400"
              >
                <Ico d={I.trash} size={18} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              u((e) => ({
                ...e,
                rincian: [
                  ...e.rincian,
                  {
                    desc: "",
                    jumlah: "",
                  },
                ],
              }))
            }
            className="text-sm font-bold text-red-600"
          >
            + Tambah baris
          </button>
          <div className="flex justify-between items-center pt-2 border-t border-slate-100">
            <span className="font-bold">Total</span>
            <span className="text-xl font-black tabular-nums">{fmt(b)}</span>
          </div>
        </div>
      </Seksi>
      <Seksi judul="Langkah 3 · Rekening tujuan">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Lab t="Bank">
              <input value={o.bank} onChange={(e) => k("bank", e.target.value)} className={inp} />
            </Lab>
            <Lab t="No. rekening">
              <input inputMode="numeric" value={o.rekening} onChange={(e) => k("rekening", e.target.value)} className={inp} />
            </Lab>
          </div>
          <Lab t="Atas nama">
            <input value={o.atasNama} onChange={(e) => k("atasNama", e.target.value)} className={inp} />
          </Lab>
        </div>
      </Seksi>
      <Seksi judul="Langkah 4 · Lampiran">
        <FotoInput
          label={"gaji" === c ? "Foto absensi / slip lembur" : "Foto penawaran / invoice"}
          list={o.lampiran || []}
          setList={(e) => k("lampiran", e)}
          max={4}
        />
      </Seksi>
      {d && <p className="text-sm text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl p-3">{d}</p>}
      <button
        onClick={() => {
          const e = o.rincian
            .filter((e) => String(e.desc).trim() && Number(e.jumlah) > 0)
            .map((e) => ({
              desc: String(e.desc).trim(),
              jumlah: Number(e.jumlah),
            }));
          return "gaji" !== c || o.periode
            ? "gaji" === c || o.keperluan.trim()
              ? "gaji" === c || o.jenisBiaya
                ? e.length
                  ? o.bank.trim() && o.rekening.trim() && o.atasNama.trim()
                    ? (p(""),
                      void a.simpanAju(
                        {
                          ...o,
                          keperluan: "gaji" === c ? `Gaji ${fmtBulan(o.periode)}` : o.keperluan.trim(),
                          rincian: e,
                          bank: o.bank.trim(),
                          rekening: o.rekening.trim(),
                          atasNama: o.atasNama.trim(),
                        },
                        n,
                      ))
                    : p("Lengkapi bank, nomor rekening, dan atas nama.")
                  : p("Isi minimal satu rincian dengan jumlah lebih dari 0.")
                : p("Pilih jenis biaya.")
              : p("Isi keperluan pembayaran.")
            : p("Pilih periode gaji.");
        }}
        className={btnUtama}
      >
        <Ico d={I.send} /> {n ? "Ajukan ulang" : "Kirim pengajuan"}
      </button>
    </div>
  );
}
function DetailAju(e) {
  let { ctx: a, id: t } = e;
  const { st: n, me: r, go: l } = a,
    s = n.aju.find((e) => e.id === t),
    [i, c] = useState(""),
    [m, o] = useState(""),
    [u, d] = useState({
      tgl: todayStr(),
      metode: "Transfer bank",
      akun: "bank",
      sumber: "kas",
      bayarKas: "",
      talanganDari: "",
      ref: "",
      bukti: [],
    }),
    [p, k] = useState(!1);
  if (!s)
    return (
      <div className="space-y-4">
        <Kembali onClick={() => l("aju")} />
        <Kosong teks="Pengajuan tidak ditemukan (mungkin sudah dihapus)." />
      </div>
    );
  const g = "teknisi" === r.role && s.pemohonId === r.id && "gaji" === s.jenis && "dibayar" !== s.status,
    b = userById(s.pemohonId),
    R = "gaji" === s.jenis ? ["Diajukan", "Diperiksa Administration", "Dibayar Direktur"] : ["Diajukan", "Dibayar Direktur"],
    E = {
      cek_manager: 1,
      menunggu_direktur: "gaji" === s.jenis ? 2 : 1,
      dibayar: 99,
    }[s.status],
    f = (e) => {
      i.trim() ? (o(""), e()) : o("Tulis alasannya dulu.");
    },
    h = s.kasKeluarId ? n.kasKeluar.find((e) => e.id === s.kasKeluarId) : null;
  return (
    <div className="space-y-4">
      <Kembali onClick={() => l("aju")} />
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-400">
              {noDok(s.id)}
              {" · "}
              {"gaji" === s.jenis ? "Gaji" : "Pembayaran"}
            </div>
            <h2 className="text-lg font-black leading-snug">{s.keperluan}</h2>
            <div className="text-xs text-slate-500">
              {b.name}
              {" · "}
              {ROLES[b.role]}
            </div>
          </div>
          <Badge map={ST_AJU} status={s.status} />
        </div>
        <div className="text-3xl font-black mt-3 tabular-nums">{fmt(s.total)}</div>
        {E && (
          <ol className={"grid gap-1.5 mt-4 " + (3 === R.length ? "grid-cols-3" : "grid-cols-2")}>
            {R.map((e, a) => {
              const t = E > a,
                n = E === a;
              return (
                <li key={e} className="text-center">
                  <div className={"h-1.5 rounded-full " + (t ? "bg-emerald-500" : n ? "bg-red-600" : "bg-slate-200")} />
                  <div className={"text-[11px] font-bold mt-1.5 " + (t ? "text-emerald-700" : n ? "text-red-700" : "text-slate-400")}>{e}</div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {"manager" === r.role && "cek_manager" === s.status && (
        <div className="bg-white rounded-2xl border-2 border-red-200 p-4 space-y-3">
          <div className="text-xs font-black uppercase tracking-widest text-red-600">Tindakan Anda</div>
          <p className="text-sm">Periksa rincian gaji dengan absensi dan lembur, lalu teruskan ke Direktur.</p>
          <textarea rows="2" value={i} onChange={(e) => c(e.target.value)} placeholder="Catatan (wajib jika dikembalikan)" className={inp} />
          {m && <p className="text-sm text-rose-600 font-semibold">{m}</p>}
          <div className="flex gap-2">
            <button onClick={() => f(() => a.kembalikan(s.id, i))} className="flex-1 py-3 rounded-xl border border-slate-300 font-bold text-sm">
              Kembalikan
            </button>
            <button onClick={() => a.teruskan(s.id, i)} className="flex-1 py-3 rounded-xl bg-red-600 text-white font-black text-sm">
              Teruskan ke Direktur
            </button>
          </div>
        </div>
      )}
      {"manager" === r.role && "menunggu_direktur" === s.status && (
        <button onClick={a.ingatkanDirektur} className={btnGaris + " flex items-center justify-center gap-2"}>
          <Ico d={I.send} size={16} />
          {" Ingatkan Direktur"}
        </button>
      )}
      {"dikembalikan" === s.status && s.pemohonId === r.id && (
        <button
          onClick={() =>
            l("formAju", {
              editId: s.id,
            })
          }
          className={btnUtama}
        >
          {"Perbaiki & ajukan ulang"}
        </button>
      )}
      {"direktur" === r.role && "menunggu_direktur" === s.status && (
        <div className="bg-white rounded-2xl border-2 border-red-200 p-4 space-y-3">
          <div className="text-xs font-black uppercase tracking-widest text-red-600">Bayar pengajuan</div>
          <div className="bg-slate-50 rounded-xl p-3 text-sm">
            <Baris k="Ke" v={`${s.bank} ${s.rekening}`} />
            <Baris k="Atas nama" v={s.atasNama} />
            <Baris k="Nominal" v={fmt(s.total)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Lab t="Tanggal bayar">
              <input
                type="date"
                value={u.tgl}
                onChange={(e) =>
                  d({
                    ...u,
                    tgl: e.target.value,
                  })
                }
                className={inp}
              />
            </Lab>
            <Lab t="Metode">
              <select
                value={u.metode}
                onChange={(e) =>
                  d({
                    ...u,
                    metode: e.target.value,
                  })
                }
                className={inp}
              >
                <option>Transfer bank</option>
                <option>Tunai</option>
              </select>
            </Lab>
          </div>
          <div>
            <span className="text-xs font-bold text-slate-600">Sumber dana</span>
            <div className="grid grid-cols-1 gap-1.5 mt-1" role="radiogroup" aria-label="Sumber dana">
              {[
                ["kas", "Seluruhnya dari kas PT"],
                ["campuran", "Sebagian kas + sebagian dana talangan"],
                ["talangan", "Seluruhnya dana talangan pihak ketiga"],
              ].map((e) => {
                let [a, t] = e;
                return (
                  <label
                    key={a}
                    className={
                      "flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-semibold " +
                      (u.sumber === a ? "border-red-400 bg-red-50 text-red-800" : "border-slate-200 text-slate-700")
                    }
                  >
                    <input
                      type="radio"
                      name="sumberDana"
                      value={a}
                      checked={u.sumber === a}
                      onChange={() =>
                        d({
                          ...u,
                          sumber: a,
                        })
                      }
                    />
                    {t}
                  </label>
                );
              })}
            </div>
          </div>
          {"talangan" !== u.sumber && (
            <Lab t={"campuran" === u.sumber ? "Bagian kas diambil dari" : "Dibayar dari kas"}>
              <select
                aria-label="Dibayar dari kas"
                value={u.akun}
                onChange={(e) =>
                  d({
                    ...u,
                    akun: e.target.value,
                  })
                }
                className={inp}
              >
                <option value="bank">Kas Bank — Bank DKI 50308011105 (PT Nuri Vira Pratama)</option>
                <option value="tunai">Kas Tunai</option>
              </select>
            </Lab>
          )}
          {"campuran" === u.sumber && (
            <Lab t="Nominal dari kas (Rp)" hint={`total ${fmt(s.total)}`}>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                aria-label="Nominal dari kas"
                value={u.bayarKas}
                onChange={(e) =>
                  d({
                    ...u,
                    bayarKas: e.target.value,
                  })
                }
                className={inp}
              />
            </Lab>
          )}
          {"kas" !== u.sumber && (
            <React.Fragment>
              <Lab t="Nama pihak ketiga yang menalangi">
                <input
                  aria-label="Nama pihak ketiga"
                  value={u.talanganDari}
                  onChange={(e) =>
                    d({
                      ...u,
                      talanganDari: e.target.value,
                    })
                  }
                  placeholder="mis. CV Mitra Jaya / Bapak Andi"
                  className={inp}
                />
              </Lab>
              <div className="bg-violet-50 border border-violet-200 rounded-xl p-3 text-xs text-violet-900 space-y-1">
                <div className="flex justify-between">
                  <span>Dari kas PT</span>
                  <b className="tabular-nums" data-testid="porsi-kas">
                    {fmt("campuran" === u.sumber ? Math.max(0, Number(u.bayarKas) || 0) : 0)}
                  </b>
                </div>
                <div className="flex justify-between">
                  <span>Dari dana talangan (jadi utang PT)</span>
                  <b className="tabular-nums" data-testid="porsi-talangan">
                    {fmt("campuran" === u.sumber ? Math.max(0, s.total - (Number(u.bayarKas) || 0)) : s.total)}
                  </b>
                </div>
                <p className="pt-1">
                  {"Bagian talangan tercatat di portal sebagai "}
                  <b>utang dana talangan</b>. Saat PT mengganti, tandai di portal → Pengeluaran → Dana talangan.
                </p>
              </div>
            </React.Fragment>
          )}
          {"Transfer bank" === u.metode && (
            <Lab t="No. referensi transfer">
              <input
                value={u.ref}
                onChange={(e) =>
                  d({
                    ...u,
                    ref: e.target.value,
                  })
                }
                placeholder="mis. IB-123456"
                className={inp}
              />
            </Lab>
          )}
          <FotoInput
            galeri
            label="Bukti pembayaran"
            list={u.bukti}
            setList={(e) =>
              d({
                ...u,
                bukti: e,
              })
            }
            max={2}
          />
          <p className="text-[11px] text-slate-500">
            Setelah dibayar, transaksi otomatis tercatat di Kas Keluar portal viopran.com ({s.kategori}
            {" · "}
            {s.jenisBiaya}).
          </p>
          <textarea rows="2" value={i} onChange={(e) => c(e.target.value)} placeholder="Alasan (wajib jika menolak)" className={inp} />
          {m && <p className="text-sm text-rose-600 font-semibold">{m}</p>}
          <div className="flex gap-2">
            <button onClick={() => f(() => a.tolak(s.id, i))} className="flex-1 py-3 rounded-xl border border-slate-300 font-bold text-sm">
              Tolak
            </button>
            <button
              disabled={
                !u.bukti.length ||
                ("Transfer bank" === u.metode && !u.ref.trim()) ||
                ("kas" !== u.sumber && !u.talanganDari.trim()) ||
                ("campuran" === u.sumber && !((Number(u.bayarKas) || 0) > 0 && (Number(u.bayarKas) || 0) < s.total))
              }
              onClick={() =>
                a.bayar(s.id, {
                  ...u,
                  ref: u.ref.trim(),
                  talanganDari: "kas" === u.sumber ? "" : u.talanganDari.trim(),
                  bayarKas: "campuran" === u.sumber ? Math.round(Number(u.bayarKas) || 0) : "kas" === u.sumber ? s.total : 0,
                })
              }
              className="flex-1 py-3 rounded-xl bg-red-600 text-white font-black text-sm disabled:opacity-40"
            >
              Tandai dibayar
            </button>
          </div>
        </div>
      )}
      <Seksi judul="Rincian">
        <table className="w-full text-sm">
          <tbody>
            {s.rincian.map((e, a) => (
              <tr key={a} className="border-b border-slate-100 last:border-0">
                <td className="py-2">{e.desc}</td>
                <td className="py-2 text-right font-bold tabular-nums">{fmt(e.jumlah)}</td>
              </tr>
            ))}
            <tr>
              <td className="pt-2 font-black">Total</td>
              <td className="pt-2 text-right font-black tabular-nums">{fmt(s.total)}</td>
            </tr>
          </tbody>
        </table>
      </Seksi>
      <Seksi judul="Rekening">
        <Baris k="Bank" v={s.bank} />
        <Baris k="No. rekening" v={s.rekening} />
        <Baris k="Atas nama" v={s.atasNama} />
        <Baris k="Kategori" v={`${s.kategori} · ${s.jenisBiaya}`} />
      </Seksi>
      {s.bayar && (
        <Seksi judul="Pembayaran">
          <Baris k="Tanggal" v={fmtDate(s.bayar.tgl)} />
          <Baris k="Metode" v={s.bayar.metode} />
          {"talangan" === s.bayar.sumber ? (
            <Baris k="Sumber dana" v={`Dana talangan · ${s.bayar.talanganDari}`} />
          ) : "campuran" === s.bayar.sumber ? (
            <React.Fragment>
              <Baris k="Dari kas" v={`${"tunai" === s.bayar.akun ? "Kas Tunai" : "Kas Bank (Bank DKI)"} · ${fmt(s.bayar.bayarKas)}`} />
              <Baris k="Dana talangan" v={`${s.bayar.talanganDari} · ${fmt(s.total - s.bayar.bayarKas)}`} />
            </React.Fragment>
          ) : (
            <Baris k="Dibayar dari" v={"tunai" === s.bayar.akun ? "Kas Tunai" : "Kas Bank (Bank DKI)"} />
          )}
          {s.bayar.ref && <Baris k="Referensi" v={s.bayar.ref} />}
          {h && <Baris k="Kas Keluar" v={`${h.id} · ${h.sinkron ? "tersinkron ke portal" : "menunggu sinkron"}`} />}
          {s.bayar.bukti && s.bayar.bukti.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mt-2">
              {s.bayar.bukti.map((e, a) => (
                <Foto key={a} f={e} className="aspect-square object-cover rounded-xl border" />
              ))}
            </div>
          )}
        </Seksi>
      )}
      {s.lampiran && s.lampiran.length > 0 && (
        <Seksi judul="Lampiran">
          <div className="grid grid-cols-3 gap-2">
            {s.lampiran.map((e, a) => (
              <Foto key={a} f={e} className="aspect-square object-cover rounded-xl border" />
            ))}
          </div>
        </Seksi>
      )}
      <Seksi judul="Riwayat">
        <Riwayat list={s.history} />
      </Seksi>
      {g && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <p className="text-[11px] text-slate-500">
            Salah mengajukan? Pengajuan gaji yang belum dibayar bisa dihapus. Administration{"menunggu_direktur" === s.status ? " dan Direktur" : ""}
            {" akan diberi tahu."}
          </p>
          {p ? (
            <div className="space-y-2">
              <p className="text-sm font-bold text-rose-700">
                {'Yakin hapus pengajuan "'}
                {s.keperluan}
                {'"?'}
              </p>
              <div className="flex gap-2">
                <button onClick={() => k(!1)} className="flex-1 py-3 rounded-xl border border-slate-300 font-bold text-sm">
                  Batal
                </button>
                <button onClick={() => a.hapusAju(s.id)} className="flex-1 py-3 rounded-xl bg-rose-600 text-white font-black text-sm">
                  Ya, hapus
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => k(!0)} className={btnGaris + " flex items-center justify-center gap-2 text-rose-700"}>
              <Ico d={I.trash} size={16} />
              {" Hapus pengajuan gaji"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
const Riwayat = (e) => {
  let { list: a } = e;
  return (
    <ol className="relative border-l-2 border-slate-200 ml-1.5 space-y-3">
      {(a || []).map((e, a) => (
        <li key={a} className="pl-4 relative">
          <span className="absolute -left-[7px] top-1 w-3 h-3 rounded-full bg-white border-2 border-red-500" />
          <div className="text-sm font-bold">{e.action}</div>
          <div className="text-[11px] text-slate-500">
            {userById(e.by).name}
            {" · "}
            {fmtTime(e.t)}
          </div>
          {e.note && <div className="text-xs text-slate-600 mt-0.5">“{e.note}”</div>}
        </li>
      ))}
    </ol>
  );
};
function KasKeluar(e) {
  let { ctx: a } = e;
  const { st: t, go: n } = a,
    r = todayStr().slice(0, 7),
    l = t.kasKeluar.filter((e) => !e.hapus);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-black">Kas keluar</h2>
        <button
          onClick={() => n("formKas")}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 text-white text-sm font-black shadow-sm"
        >
          <Ico d={I.plus} size={18} />
          {" Catat pengeluaran"}
        </button>
      </div>
      <p className="text-xs text-slate-500">
        {"Pembayaran pengajuan dan pengeluaran yang Anda catat di sini otomatis masuk ke portal viopran.com → menu "}
        <b>Pengeluaran</b>. Nominal merah = uang yang keluar dari kas PT; bagian dana talangan dan utang dicatat sebagai kewajiban.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Kartu
          judul="Bulan ini"
          nilai={fmt(
            sum(
              l.filter((e) => e.tgl.startsWith(r)),
              (e) => e.nominal,
            ),
          )}
        />
        <Kartu judul="Transaksi" nilai={l.length} sub="semua" />
      </div>
      {0 === l.length ? (
        <Kosong teks="Belum ada kas keluar." />
      ) : (
        l.map((e) => (
          <button
            key={e.id}
            onClick={() =>
              e.manual
                ? n("kas", {
                    id: e.id,
                  })
                : n("aju", {
                    id: e.pengajuanId,
                  })
            }
            className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4"
          >
            <div className="flex justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-400">
                  {String(e.id).startsWith("tmp-") ? "Baru" : e.id}
                  {" · "}
                  {fmtDate(e.tgl)}
                  {e.manual ? " · dicatat manual" : ""}
                </div>
                <div className="font-bold text-sm">{e.deskripsi}</div>
                <div className="text-[11px] text-slate-500">
                  {e.kategori}
                  {" · "}
                  {e.jenisBiaya}
                  {e.nominal > 0 ? " · " + ("tunai" === e.akun ? "Kas Tunai" : "Kas Bank (DKI)") : ""}
                </div>
                {e.talangan > 0 && (
                  <div className="text-[11px] font-bold text-violet-700">
                    {"+ dana talangan "}
                    {fmt(e.talangan)}
                    {" · "}
                    {e.talanganDari}
                  </div>
                )}
                {e.utang > 0 && (
                  <div className={"text-[11px] font-bold " + (e.paidDate ? "text-emerald-700" : "text-amber-700")}>
                    {e.paidDate
                      ? `Utang dilunasi ${fmtDate(e.paidDate)} · ${"tunai" === e.akun ? "Kas Tunai" : "Kas Bank"}`
                      : `Belum dibayar (utang) ${fmt(e.utang)}`}
                  </div>
                )}
              </div>
              <div className="font-black text-rose-600 tabular-nums shrink-0">−{fmt(e.nominal)}</div>
            </div>
            <div className={"mt-2 text-[11px] font-bold " + (e.sinkron ? "text-emerald-700" : "text-amber-700")}>
              {e.sinkron ? "✓ Tercatat di portal (Pengeluaran)" : "… Menunggu terkirim ke server"}
            </div>
          </button>
        ))
      )}
    </div>
  );
}
function FormPengeluaran(e) {
  let { ctx: a } = e;
  const { go: t } = a,
    [n, r] = useState(() => {
      try {
        return (
          JSON.parse(localStorage.getItem(REF_KEY)) || {
            stok: [],
            pihak: [],
          }
        );
      } catch (e) {
        return {
          stok: [],
          pihak: [],
        };
      }
    });
  useEffect(() => {
    let e = !1;
    return (
      api(
        {
          action: "opsRefKeu",
          token: TOKEN,
        },
        30,
      )
        .then((a) => {
          if (!e && a && a.ok) {
            const e = {
              stok: a.stok || [],
              pihak: a.pihak || [],
            };
            r(e);
            try {
              localStorage.setItem(REF_KEY, JSON.stringify(e));
            } catch (e) {}
          }
        })
        .catch(() => {}),
      () => {
        e = !0;
      }
    );
  }, []);
  const [l, s] = useState({
      tgl: todayStr(),
      deskripsi: "",
      kategori: "Operasional",
      jenisBiaya: "",
      amount: "",
      ppn: "",
      stokItem: "",
      stokQty: "",
      bayar: "kas:bank",
      bayarKas: "",
      akunKembali: "bank",
      talanganDari: "",
      paidDate: "",
      ref: "",
      bukti: [],
      nonDeductible: !1,
    }),
    [i, c] = useState(""),
    m = (e, a) =>
      s((t) => ({
        ...t,
        [e]: a,
      })),
    [o, u] = l.bayar.split(":"),
    d = Math.round(Number(l.amount) || 0) + Math.round(Number(l.ppn) || 0),
    p = "campuran" === o ? Math.max(0, Math.round(Number(l.bayarKas) || 0)) : 0,
    k = n.stok.find((e) => e.id === l.stokItem);
  return (
    <div className="space-y-4">
      <Kembali onClick={() => t("kas")} teks="Batal" />
      <div>
        <h2 className="text-xl font-black">Catat pengeluaran</h2>
        <p className="text-xs text-slate-500">
          Isinya sama dengan menu Pengeluaran di portal viopran.com dan langsung tercatat di sana — tanpa perlu diketik ulang.
        </p>
      </div>
      <Seksi judul="Langkah 1 · Beban">
        <div className="space-y-3">
          <Lab t="Tanggal">
            <input type="date" aria-label="Tanggal" value={l.tgl} onChange={(e) => m("tgl", e.target.value)} className={inp} />
          </Lab>
          <Lab t="Deskripsi beban">
            <input
              aria-label="Deskripsi beban"
              value={l.deskripsi}
              onChange={(e) => m("deskripsi", e.target.value)}
              placeholder="mis. Bensin mobil operasional"
              className={inp}
            />
          </Lab>
          <Lab t="Kategori akuntansi">
            <select
              aria-label="Kategori"
              value={l.kategori}
              onChange={(e) =>
                s((a) => ({
                  ...a,
                  kategori: e.target.value,
                  jenisBiaya: "",
                  stokItem: "",
                }))
              }
              className={inp}
            >
              <option value="Operasional">Beban Operasional (gaji, sewa, listrik, transport, dll.)</option>
              <option value="HPP">Pembelian Barang/Bahan untuk Dijual (HPP)</option>
            </select>
          </Lab>
          <Lab t="Jenis biaya">
            <select aria-label="Jenis biaya" value={l.jenisBiaya} onChange={(e) => m("jenisBiaya", e.target.value)} className={inp}>
              <option value="">— Pilih jenis biaya —</option>
              {JENIS_BIAYA[l.kategori].map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </Lab>
          <div className="grid grid-cols-2 gap-2">
            <Lab t="Nominal (Rp)">
              <input
                type="number"
                inputMode="numeric"
                min="0"
                aria-label="Nominal"
                value={l.amount}
                onChange={(e) => m("amount", e.target.value)}
                className={inp}
              />
            </Lab>
            <Lab t="PPN masukan (Rp)">
              <input
                type="number"
                inputMode="numeric"
                min="0"
                aria-label="PPN masukan"
                value={l.ppn}
                onChange={(e) => m("ppn", e.target.value)}
                placeholder="0"
                className={inp}
              />
            </Lab>
          </div>
          <div className="flex justify-between items-center bg-slate-50 rounded-xl px-3 py-2">
            <span className="text-sm font-bold">Total dibayar</span>
            <span className="text-lg font-black tabular-nums" data-testid="total-bayar">
              {fmt(d)}
            </span>
          </div>
          {"HPP" === l.kategori && (
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 space-y-2">
              <Lab t="Masuk ke stok bahan">
                <select aria-label="Masuk ke stok" value={l.stokItem} onChange={(e) => m("stokItem", e.target.value)} className={inp}>
                  <option value="">Tidak masuk stok (langsung jadi HPP)</option>
                  {n.stok.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nama}
                    </option>
                  ))}
                </select>
              </Lab>
              {k && (
                <Lab t={`Jumlah (${k.satuan})`}>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    aria-label="Jumlah masuk stok"
                    value={l.stokQty}
                    onChange={(e) => m("stokQty", e.target.value)}
                    className={inp}
                  />
                </Lab>
              )}
              {k && Number(l.stokQty) > 0 && (
                <p className="text-xs text-orange-900">
                  {"Harga per "}
                  {k.satuan}
                  {": "}
                  <b>{fmt((Number(l.amount) || 0) / Number(l.stokQty))}</b>
                  {" (nominal sebelum PPN ÷ jumlah)"}
                </p>
              )}
              {!n.stok.length && <p className="text-[11px] text-orange-900">Daftar barang stok dimuat saat ada internet.</p>}
            </div>
          )}
        </div>
      </Seksi>
      <Seksi judul="Langkah 2 · Pembayaran">
        <div className="space-y-3">
          <Lab t="Sumber pembayaran">
            <select
              aria-label="Sumber pembayaran"
              value={"campuran" === o ? "campuran" : l.bayar}
              onChange={(e) => m("bayar", "campuran" === e.target.value ? "campuran:" + (u || "bank") : e.target.value)}
              className={inp}
            >
              <option value="kas:tunai">Lunas — dari Kas Tunai</option>
              <option value="kas:bank">Lunas — dari Kas Bank</option>
              <option value="campuran">Sebagian dari kas + sebagian dana talangan</option>
              <option value="utang">Belum dibayar (utang ke pemasok)</option>
              <option value="talangan">Seluruhnya dana talangan pihak ketiga (otomatis jadi utang)</option>
            </select>
          </Lab>
          {"campuran" === o && (
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Lab t="Dari kas">
                  <select aria-label="Kas yang dipakai" value={l.bayar} onChange={(e) => m("bayar", e.target.value)} className={inp}>
                    <option value="campuran:tunai">Kas Tunai</option>
                    <option value="campuran:bank">Kas Bank</option>
                  </select>
                </Lab>
                <Lab t="Nominal dari kas (Rp)">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    aria-label="Nominal dari kas"
                    value={l.bayarKas}
                    onChange={(e) => m("bayarKas", e.target.value)}
                    className={inp}
                  />
                </Lab>
              </div>
              <div className="flex justify-between gap-3 text-sm bg-white border border-violet-200 rounded-lg px-3 py-2">
                <span className="font-semibold text-violet-800">Sisa dari dana talangan (jadi utang)</span>
                <b className="tabular-nums text-violet-800 shrink-0" data-testid="sisa-talangan">
                  {fmt(Math.max(0, d - p))}
                </b>
              </div>
            </div>
          )}
          {["talangan", "campuran"].includes(o) && (
            <div className="bg-violet-50 border border-violet-200 rounded-xl p-3 space-y-2">
              <Lab t="Nama pihak ketiga yang membayar">
                <input
                  list="pihakTalangan"
                  aria-label="Nama pihak ketiga"
                  value={l.talanganDari}
                  onChange={(e) => m("talanganDari", e.target.value)}
                  placeholder="mis. CV Mitra Jaya / Bapak Andi"
                  className={inp}
                />
              </Lab>
              <datalist id="pihakTalangan">
                {n.pihak.map((e) => (
                  <option key={e} value={e} />
                ))}
              </datalist>
              <p className="text-[11px] text-violet-900">
                {"Beban tetap masuk laba rugi penuh. Bagian yang ditalangi "}
                <b>tidak mengurangi kas PT</b>
                {" dan dicatat sebagai "}
                <b>utang dana talangan</b>
                {" sampai dikembalikan."}
              </p>
            </div>
          )}
          {"kas" !== o && (
            <div className="grid grid-cols-2 gap-2">
              <Lab t={"utang" === o ? "Tanggal pelunasan" : "Talangan dikembalikan tgl"} hint="kosongkan jika belum">
                <input
                  type="date"
                  aria-label="Tanggal pelunasan"
                  value={l.paidDate}
                  onChange={(e) => m("paidDate", e.target.value)}
                  className={inp}
                />
              </Lab>
              {l.paidDate && (
                <Lab t={"utang" === o ? "Dilunasi dari" : "Dikembalikan dari"}>
                  <select aria-label="Kas pelunasan" value={l.akunKembali} onChange={(e) => m("akunKembali", e.target.value)} className={inp}>
                    <option value="bank">Kas Bank</option>
                    <option value="tunai">Kas Tunai</option>
                  </select>
                </Lab>
              )}
            </div>
          )}
        </div>
      </Seksi>
      <Seksi judul="Langkah 3 · Bukti (opsional)">
        <div className="space-y-3">
          <Lab t="No. nota / referensi transfer" hint="opsional">
            <input value={l.ref} onChange={(e) => m("ref", e.target.value)} placeholder="mis. INV-123 / IB-456789" className={inp} />
          </Lab>
          <FotoInput galeri label="Foto nota / bukti bayar" list={l.bukti} setList={(e) => m("bukti", e)} max={3} />
          <label className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
            <input
              type="checkbox"
              aria-label="Tidak dapat dikurangkan pajak"
              checked={l.nonDeductible}
              onChange={(e) => m("nonDeductible", e.target.checked)}
              className="w-4 h-4 mt-0.5"
            />
            <span className="text-xs text-slate-600">
              <b className="text-slate-800 block text-sm">Tidak dapat dikurangkan secara pajak</b>Contoh: sumbangan, denda pajak, biaya pribadi,
              jamuan tanpa daftar nominatif.
            </span>
          </label>
        </div>
      </Seksi>
      {i && <p className="text-sm text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl p-3">{i}</p>}
      <button
        onClick={() => {
          if (!l.tgl) return c("Tanggal wajib diisi.");
          if (!l.deskripsi.trim()) return c("Deskripsi beban wajib diisi.");
          if (!JENIS_BIAYA[l.kategori].includes(l.jenisBiaya)) return c("Pilih jenis biaya.");
          if (!(Number(l.amount) > 0)) return c("Nominal harus lebih dari 0.");
          if (Number(l.ppn) < 0) return c("PPN masukan tidak boleh negatif.");
          if ("HPP" === l.kategori && k && !(Number(l.stokQty) > 0)) return c("Isi jumlah barang yang masuk ke stok.");
          if ("campuran" === o && !(p > 0 && p < d))
            return c(`Isi nominal dari kas: lebih dari 0 dan kurang dari total ${fmt(d)}. Jika seluruhnya dari kas, pilih "Lunas".`);
          if (["talangan", "campuran"].includes(o) && !l.talanganDari.trim()) return c("Isi nama pihak ketiga yang menalangi pembayaran.");
          if ("kas" !== o && l.paidDate && l.paidDate < l.tgl)
            return c(
              "utang" === o
                ? "Tanggal pelunasan tidak boleh sebelum tanggal pengeluaran."
                : "Tanggal pengembalian tidak boleh sebelum tanggal pengeluaran.",
            );
          c("");
          const e = "HPP" === l.kategori && k;
          a.catatPengeluaran({
            tgl: l.tgl,
            deskripsi: l.deskripsi.trim(),
            kategori: l.kategori,
            jenisBiaya: l.jenisBiaya,
            amount: Math.round(Number(l.amount)),
            ppn: Math.round(Number(l.ppn) || 0),
            sumber: o,
            akun: "kas" === o ? u : "utang" === o ? l.akunKembali : ("campuran" === o && u) || "bank",
            akunKembali: l.akunKembali,
            bayarKas: "campuran" === o ? p : 0,
            talanganDari: ["talangan", "campuran"].includes(o) ? l.talanganDari.trim() : "",
            paidDate: "kas" === o ? "" : l.paidDate,
            stokItem: e ? k.id : "",
            stokQty: e ? Number(l.stokQty) : 0,
            stokNama: e ? k.nama : "",
            stokSatuan: e ? k.satuan : "",
            ref: l.ref.trim(),
            bukti: l.bukti,
            nonDeductible: l.nonDeductible,
          });
        }}
        className={btnUtama}
      >
        <Ico d={I.send} />
        {" Simpan pengeluaran"}
      </button>
    </div>
  );
}
function DetailKas(e) {
  let { ctx: a, id: t } = e;
  const { st: n, go: r } = a,
    l = n.kasKeluar.find((e) => e.id === t && !e.hapus),
    [s, i] = useState(!1),
    [c, m] = useState({
      buka: !1,
      tgl: todayStr(),
      akun: "bank",
    }),
    [o, u] = useState("");
  if (!l)
    return (
      <div className="space-y-4">
        <Kembali onClick={() => r("kas")} />
        <Kosong teks="Kas keluar tidak ditemukan." />
      </div>
    );
  const d =
    {
      kas: "Lunas dari kas",
      campuran: "Sebagian kas + dana talangan",
      talangan: "Seluruhnya dana talangan",
      utang: "Belum dibayar (utang)",
    }[l.sumber] || l.sumber;
  return (
    <div className="space-y-4">
      <Kembali onClick={() => r("kas")} />
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="text-[11px] font-bold text-slate-400">
          {String(l.id).startsWith("tmp-") ? "Belum bernomor" : l.id}
          {" · dicatat manual"}
        </div>
        <h2 className="text-lg font-black leading-snug">{l.deskripsi}</h2>
        <div className="text-xs text-slate-500">
          {l.kategori}
          {" · "}
          {l.jenisBiaya}
        </div>
        <div className="text-3xl font-black mt-3 tabular-nums">{fmt(l.total)}</div>
        <div className={"mt-2 text-[11px] font-bold " + (l.sinkron ? "text-emerald-700" : "text-amber-700")}>
          {l.sinkron ? "✓ Tercatat di portal → Pengeluaran" : "… Menunggu terkirim ke server"}
        </div>
      </div>
      <Seksi judul="Rincian">
        <Baris k="Tanggal" v={fmtDate(l.tgl)} />
        <Baris k="Nominal" v={fmt(l.amount)} />
        {l.ppn > 0 && <Baris k="PPN masukan" v={fmt(l.ppn)} />}
        <Baris k="Pembayaran" v={d} />
        {l.nominal > 0 && <Baris k="Dari kas" v={`${NAMA_KAS[l.akun] || l.akun} · ${fmt(l.nominal)}`} />}
        {l.talangan > 0 && <Baris k="Dana talangan" v={`${l.talanganDari} · ${fmt(l.talangan)}`} />}
        {l.utang > 0 && <Baris k="Utang" v={l.paidDate ? `Lunas ${fmtDate(l.paidDate)} · ${NAMA_KAS[l.akun]}` : fmt(l.utang)} />}
        {l.talangan > 0 && l.paidDate && <Baris k="Talangan dikembalikan" v={`${fmtDate(l.paidDate)} · ${NAMA_KAS[l.akunKembali] || ""}`} />}
        {l.stokItem && <Baris k="Masuk stok" v={`+${l.stokQty} ${l.stokSatuan} ${l.stokNama}`} />}
        {l.ref && <Baris k="Referensi" v={l.ref} />}
        {l.nonDeductible && <Baris k="Pajak" v="Tidak dapat dikurangkan" />}
        {l.bukti && l.bukti.length > 0 && (
          <div className="grid grid-cols-3 gap-2 mt-2">
            {l.bukti.map((e, a) => (
              <Foto key={a} f={e} className="w-full aspect-square object-cover rounded-xl border" />
            ))}
          </div>
        )}
      </Seksi>
      {"utang" === l.sumber && !l.paidDate && !String(l.id).startsWith("tmp-") && (
        <div className="bg-white rounded-2xl border-2 border-amber-200 p-4 space-y-3">
          <div className="text-xs font-black uppercase tracking-widest text-amber-700">Utang ke pemasok</div>
          {c.buka ? (
            <React.Fragment>
              <div className="grid grid-cols-2 gap-2">
                <Lab t="Tanggal pelunasan">
                  <input
                    type="date"
                    aria-label="Tanggal lunas"
                    value={c.tgl}
                    onChange={(e) =>
                      m({
                        ...c,
                        tgl: e.target.value,
                      })
                    }
                    className={inp}
                  />
                </Lab>
                <Lab t="Dibayar dari">
                  <select
                    aria-label="Kas lunas"
                    value={c.akun}
                    onChange={(e) =>
                      m({
                        ...c,
                        akun: e.target.value,
                      })
                    }
                    className={inp}
                  >
                    <option value="bank">Kas Bank</option>
                    <option value="tunai">Kas Tunai</option>
                  </select>
                </Lab>
              </div>
              {o && <p className="text-sm text-rose-600 font-semibold">{o}</p>}
              <button
                onClick={() => {
                  !c.tgl || c.tgl < l.tgl
                    ? u("Tanggal pelunasan tidak boleh sebelum tanggal pengeluaran.")
                    : (a.lunasiPengeluaran(l.id, c.tgl, c.akun),
                      m({
                        ...c,
                        buka: !1,
                      }));
                }}
                className="w-full py-3 rounded-xl bg-amber-600 text-white font-black text-sm"
              >
                Simpan pelunasan
              </button>
            </React.Fragment>
          ) : (
            <button
              onClick={() =>
                m({
                  ...c,
                  buka: !0,
                })
              }
              className={btnGaris}
            >
              Tandai sudah dilunasi
            </button>
          )}
        </div>
      )}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
        <p className="text-[11px] text-slate-500">
          Salah input? Hapus lalu catat ulang. Pengeluaran ini terkunci di portal agar sama dengan catatan di aplikasi.
        </p>
        {s ? (
          <div className="flex gap-2">
            <button onClick={() => i(!1)} className="flex-1 py-3 rounded-xl border border-slate-300 font-bold text-sm">
              Batal
            </button>
            <button onClick={() => a.hapusPengeluaran(l.id)} className="flex-1 py-3 rounded-xl bg-rose-600 text-white font-black text-sm">
              Ya, hapus
            </button>
          </div>
        ) : (
          <button onClick={() => i(!0)} className={btnGaris + " flex items-center justify-center gap-2 text-rose-700"}>
            <Ico d={I.trash} size={16} />
            {" Hapus pengeluaran"}
          </button>
        )}
      </div>
    </div>
  );
}
function Arsip(e) {
  let { ctx: a } = e;
  const { st: t, go: n } = a,
    r = {},
    l = (e, a) => {
      (r[e] = r[e] || []).push(a);
    };
  (t.tugas
    .filter((e) => "selesai" === e.status || e.pdf)
    .forEach((e) =>
      l(e.tempat, {
        nama: e.pdf ? e.pdf.name : `Laporan ${JENIS_TUGAS[jenisTugas(e)]} ${noDok(e.id)}`,
        pdf: e.pdf,
        doc: {
          jenis: tugasKerja(e) ? "kerja" : "pemeriksaan",
          id: e.id,
        },
        tgl: e.selesaiAt || e.tglSelesai,
      }),
    ),
    t.pekerjaan.forEach((e) =>
      l(e.konsumen, {
        nama: e.pdf ? e.pdf.name : `Dokumentasi ${e.jenis} ${noDok(e.id)}`,
        pdf: e.pdf,
        doc: {
          jenis: "pekerjaan",
          id: e.id,
        },
        tgl: e.tanggal,
      }),
    ));
  const s = Object.keys(r).sort();
  return (
    <div className="space-y-3">
      <Kembali onClick={() => n("home")} />
      <h2 className="text-xl font-black">Arsip PDF</h2>
      <p className="text-xs text-slate-500">
        {"Setiap laporan pemeriksaan dan dokumentasi pekerjaan otomatis disimpan sebagai PDF di Google Drive perusahaan: "}
        <b>{"NVP Operasional / <nama klien> / Laporan"}</b>. Ketuk file untuk membuka.
      </p>
      {0 === s.length ? (
        <Kosong teks="Belum ada arsip." />
      ) : (
        s.map((e) => (
          <Seksi key={e} judul={e} aksi={<Ico d={I.folder} size={16} className="text-amber-500" />}>
            {r[e].map((e, t) => (
              <button
                key={t}
                onClick={() => (e.pdf ? bukaBerkas(e.pdf.fileId, e.pdf.name, a.setToast) : a.setLaporan(e.doc))}
                className="w-full flex items-center gap-2.5 py-2 text-left text-sm border-b border-slate-100 last:border-0"
              >
                <Ico d={I.file} size={18} className={(e.pdf ? "text-red-600" : "text-slate-400") + " shrink-0"} />
                <span className="flex-1 min-w-0">
                  <span className="block truncate">{e.nama}</span>
                  <span className="block text-[11px] text-slate-400">
                    {e.pdf ? "Tersimpan di Drive" : "PDF sedang dibuat — ketuk untuk pratinjau"}
                  </span>
                </span>
              </button>
            ))}
          </Seksi>
        ))
      )}
    </div>
  );
}
function Laporan(e) {
  let { doc: a, st: t, onTutup: n } = e;
  const r = (e, a) => (
    <div className="flex justify-between items-end border-b-[3px] border-slate-900 pb-3 mb-4">
      <div className="flex items-center gap-3">
        <img src="icons/icon-192.png" alt="" className="w-12 h-12 rounded-lg" />
        <div>
          <div className="font-black text-base leading-tight">{COMPANY.name}</div>
          <div className="text-[10px] text-slate-600">
            {COMPANY.brand}
            {" · "}
            {COMPANY.address}
            {" · "}
            {COMPANY.phone}
          </div>
        </div>
      </div>
      <div className="text-right">
        <div className="font-black text-sm">{e}</div>
        <div className="text-[10px] text-slate-600">{a}</div>
      </div>
    </div>
  );
  let l = null,
    s = "";
  if ("pemeriksaan" === a.jenis) {
    const e = t.tugas.find((e) => e.id === a.id),
      n = e.units.filter(unitLayak).length,
      i = e.units.filter(unitTerisi).length;
    s = `Laporan Pemeriksaan ${e.tempat}`;
    const c = e.units.flatMap((e) =>
      (e.foto || []).map((a) => ({
        ...a,
        no: e.no,
      })),
    );
    l = (
      <React.Fragment>
        {r("LAPORAN PEMERIKSAAN APAR", e.id)}
        <table className="w-full text-[11px] mb-3">
          <tbody>
            <tr>
              <td className="w-36 py-0.5 text-slate-600">Tempat pemeriksaan</td>
              <td className="font-bold">
                {e.tempat}
                {e.alamat ? ` — ${e.alamat}` : ""}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 text-slate-600">Tanggal</td>
              <td className="font-bold">
                {fmtDate(e.tglMulai)}
                {" s.d. "}
                {fmtDate(e.tglSelesai)}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 text-slate-600">Teknisi</td>
              <td className="font-bold">{e.teknisiIds.map((e) => userById(e).name).join(", ")}</td>
            </tr>
            <tr>
              <td className="py-0.5 text-slate-600">Hasil</td>
              <td className="font-bold">
                {e.units.length}
                {" APAR · "}
                {n}
                {" layak · "}
                {i - n}
                {" tidak layak"}
                {i < e.units.length ? ` · ${e.units.length - i} belum diperiksa` : ""}
              </td>
            </tr>
          </tbody>
        </table>
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full text-[10px] border-collapse min-w-[640px] print:min-w-0">
            <thead>
              <tr className="bg-slate-100">
                {["No", "Lokasi", "Type", "Berat", "Tekanan", "Masa berlaku", "Selang", "Handle", "Pin & segel", "Hasil", "Keterangan"].map((e) => (
                  <th key={e} className="border border-slate-400 px-1 py-1 text-left">
                    {e}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {e.units.map((e) => (
                <tr key={e.no} className="avoid-break">
                  <td className="border border-slate-300 px-1 py-0.5 text-center">{e.no}</td>
                  <td className="border border-slate-300 px-1">{e.lokasi}</td>
                  <td className="border border-slate-300 px-1">{e.type.split(" (")[0]}</td>
                  <td className="border border-slate-300 px-1 whitespace-nowrap">{e.berat}</td>
                  <td className="border border-slate-300 px-1">{e.tekanan}</td>
                  <td className="border border-slate-300 px-1 whitespace-nowrap">{e.kedaluwarsa ? fmtDate(e.kedaluwarsa) : ""}</td>
                  <td className="border border-slate-300 px-1">{e.selang}</td>
                  <td className="border border-slate-300 px-1">{e.handle}</td>
                  <td className="border border-slate-300 px-1">{e.pin}</td>
                  <td
                    className={
                      "border border-slate-300 px-1 font-bold " + (unitTerisi(e) ? (unitLayak(e) ? "text-emerald-700" : "text-rose-700") : "")
                    }
                  >
                    {unitTerisi(e) ? (unitLayak(e) ? "Layak" : "Tidak layak") : "-"}
                  </td>
                  <td className="border border-slate-300 px-1">{e.ket}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[9px] text-slate-500 mt-1.5">
          {"Kriteria layak: tekanan normal, masa berlaku isi belum lewat, selang/horn tidak retak, handle baik, pin pengaman & segel ada."}
        </p>
        {c.length > 0 && (
          <React.Fragment>
            <div className="font-black text-[11px] mt-4 mb-2">Dokumentasi</div>
            <div className="grid grid-cols-3 gap-2">
              {c.map((e, a) => (
                <figure key={a} className="avoid-break">
                  <Foto f={e} className="w-full h-auto border" />
                  <figcaption className="text-[9px] text-center">
                    {"APAR no. "}
                    {e.no}
                  </figcaption>
                </figure>
              ))}
            </div>
          </React.Fragment>
        )}
      </React.Fragment>
    );
  } else if ("kerja" === a.jenis) {
    const e = t.tugas.find((e) => e.id === a.id),
      h = e.hasil || {
        rows: [],
        foto: [],
      },
      nama = JENIS_TUGAS[jenisTugas(e)],
      gab = {};
    (e.rows || []).forEach((x) => {
      const k = x.type + "|" + x.berat;
      ((gab[k] = gab[k] || { type: x.type, berat: x.berat, r: 0, d: 0 }), (gab[k].r += Number(x.jumlah) || 0));
    });
    (h.rows || []).forEach((x) => {
      const k = x.type + "|" + x.berat;
      ((gab[k] = gab[k] || { type: x.type, berat: x.berat, r: 0, d: 0 }), (gab[k].d += Number(x.jumlah) || 0));
    });
    const baris = Object.values(gab),
      totD = sum(baris, (x) => x.d);
    s = `Laporan ${nama} ${e.tempat}`;
    l = (
      <React.Fragment>
        {r(`LAPORAN ${nama.toUpperCase()} APAR`, e.id)}
        <table className="w-full text-[11px] mb-3">
          <tbody>
            <tr>
              <td className="w-36 py-0.5 text-slate-600">Konsumen</td>
              <td className="font-bold">
                {e.tempat}
                {e.alamat ? ` — ${e.alamat}` : ""}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 text-slate-600">Jadwal</td>
              <td className="font-bold">
                {fmtDate(e.tglMulai)}
                {" s.d. "}
                {fmtDate(e.tglSelesai)}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 text-slate-600">Tanggal pengerjaan</td>
              <td className="font-bold">{fmtDate(h.tgl)}</td>
            </tr>
            <tr>
              <td className="py-0.5 text-slate-600">Teknisi</td>
              <td className="font-bold">{e.teknisiIds.map((e) => userById(e).name).join(", ")}</td>
            </tr>
            {e.operationId && (
              <tr>
                <td className="py-0.5 text-slate-600">Dicek Operation</td>
                <td className="font-bold">{userById(e.operationId).name}</td>
              </tr>
            )}
            <tr>
              <td className="py-0.5 text-slate-600">Hasil</td>
              <td className="font-bold">
                {totD}
                {" dari "}
                {e.jumlah}
                {" APAR dikerjakan"}
              </td>
            </tr>
          </tbody>
        </table>
        <table className="w-full text-[11px] border-collapse">
          <thead>
            <tr className="bg-slate-100">
              {["No", "Type APAR", "Berat", "Rencana", "Dikerjakan"].map((e) => (
                <th key={e} className="border border-slate-400 px-2 py-1 text-left">
                  {e}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {baris.map((x, i) => (
              <tr key={i}>
                <td className="border border-slate-300 px-2 py-1">{i + 1}</td>
                <td className="border border-slate-300 px-2">{x.type}</td>
                <td className="border border-slate-300 px-2">{x.berat}</td>
                <td className="border border-slate-300 px-2">{x.r} unit</td>
                <td className={"border border-slate-300 px-2 font-bold " + (x.d !== x.r ? "text-amber-700" : "")}>{x.d} unit</td>
              </tr>
            ))}
            <tr className="font-bold">
              <td colSpan="3" className="border border-slate-300 px-2 py-1 text-right">
                Total
              </td>
              <td className="border border-slate-300 px-2">{sum(baris, (x) => x.r)} unit</td>
              <td className="border border-slate-300 px-2">{totD} unit</td>
            </tr>
          </tbody>
        </table>
        {h.catatan && (
          <p className="text-[11px] mt-2">
            <b>Catatan teknisi:</b> {h.catatan}
          </p>
        )}
        {e.catatanOps && (
          <p className="text-[11px] mt-1">
            <b>Catatan Operation:</b> {e.catatanOps}
          </p>
        )}
        <div className="font-black text-[11px] mt-4 mb-2">Foto pengerjaan</div>
        {(h.foto || []).length ? (
          <div className="grid grid-cols-2 gap-3">
            {h.foto.map((e, a) => (
              <Foto key={a} f={e} className="w-full h-auto border avoid-break" />
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-slate-500">Tidak ada foto.</p>
        )}
      </React.Fragment>
    );
  } else {
    const e = t.pekerjaan.find((e) => e.id === a.id);
    ((s = `Dokumentasi ${e.jenis} ${e.konsumen}`),
      (l = (
        <React.Fragment>
          {r(`DOKUMENTASI ${e.jenis.toUpperCase()} APAR`, e.id)}
          <table className="w-full text-[11px] mb-3">
            <tbody>
              <tr>
                <td className="w-36 py-0.5 text-slate-600">Konsumen</td>
                <td className="font-bold">
                  {e.konsumen}
                  {e.alamat ? ` — ${e.alamat}` : ""}
                </td>
              </tr>
              <tr>
                <td className="py-0.5 text-slate-600">Tanggal pengerjaan</td>
                <td className="font-bold">{fmtDate(e.tanggal)}</td>
              </tr>
              <tr>
                <td className="py-0.5 text-slate-600">Teknisi</td>
                <td className="font-bold">{userById(e.teknisiId).name}</td>
              </tr>
            </tbody>
          </table>
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-slate-100">
                {["No", "Type APAR", "Berat", "Jumlah"].map((e) => (
                  <th key={e} className="border border-slate-400 px-2 py-1 text-left">
                    {e}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {e.rows.map((e, a) => (
                <tr key={a}>
                  <td className="border border-slate-300 px-2 py-1">{a + 1}</td>
                  <td className="border border-slate-300 px-2">{e.type}</td>
                  <td className="border border-slate-300 px-2">{e.berat}</td>
                  <td className="border border-slate-300 px-2">
                    {e.jumlah}
                    {" unit"}
                  </td>
                </tr>
              ))}
              <tr className="font-bold">
                <td colSpan="3" className="border border-slate-300 px-2 py-1 text-right">
                  Total
                </td>
                <td className="border border-slate-300 px-2">
                  {sum(e.rows, (e) => e.jumlah)}
                  {" unit"}
                </td>
              </tr>
            </tbody>
          </table>
          <div className="font-black text-[11px] mt-4 mb-2">Foto pengerjaan</div>
          {e.foto.length ? (
            <div className="grid grid-cols-2 gap-3">
              {e.foto.map((e, a) => (
                <Foto key={a} f={e} className="w-full h-auto border avoid-break" />
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">Tidak ada foto.</p>
          )}
        </React.Fragment>
      )));
  }
  return (
    useEffect(() => {
      const e = document.title;
      return (
        (document.title = s),
        () => {
          document.title = e;
        }
      );
    }, [s]),
    (
      <div className="min-h-screen bg-slate-300 py-4 overflow-x-hidden">
        <div className="no-print max-w-[800px] mx-auto px-4 mb-3 flex gap-2">
          <button onClick={n} className="px-4 py-2.5 rounded-xl bg-slate-800 text-white font-bold text-sm">
            Tutup
          </button>
          <button onClick={() => window.print()} className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white font-black text-sm">
            Cetak / Simpan PDF
          </button>
        </div>
        <div className="print-page max-w-[800px] mx-auto bg-white p-6 text-slate-900 shadow-lg">
          {l}
          <div className="mt-8 flex justify-end text-[11px] avoid-break">
            <div className="text-center w-48">
              <p className="mb-12 text-slate-600">
                {"Jakarta, "}
                {fmtDate(todayStr())}
              </p>
              <p className="font-bold border-b border-slate-800 pb-0.5">{" "}</p>
              <p className="text-[9px] text-slate-500 font-bold mt-1 uppercase">Administration</p>
            </div>
          </div>
        </div>
      </div>
    )
  );
}
function Notifikasi(e) {
  let { list: a, buka: t, bacaSemua: n } = e;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black">Notifikasi</h2>
        {a.some((e) => !e.read) && (
          <button onClick={n} className="text-xs font-bold text-red-600">
            Tandai semua dibaca
          </button>
        )}
      </div>
      {0 === a.length ? (
        <Kosong teks="Belum ada notifikasi untuk peran ini." />
      ) : (
        a.map((e) => (
          <button
            key={e.id}
            onClick={() => t(e)}
            className={"w-full text-left rounded-2xl border p-4 flex gap-3 " + (e.read ? "bg-white border-slate-200" : "bg-red-50/60 border-red-200")}
          >
            <span className={"w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 " + (e.read ? "bg-slate-300" : "bg-red-600")} />
            <span className="min-w-0">
              <span className="block font-bold text-sm">{e.title}</span>
              <span className="block text-xs text-slate-600 mt-0.5 break-words">{e.body}</span>
              <span className="block text-[11px] text-slate-400 mt-1">{fmtTime(e.t)}</span>
            </span>
          </button>
        ))
      )}
    </div>
  );
}
function Profil(e) {
  let { ctx: a, keluar: t } = e;
  const [n, r] = useState(!1),
    [l, s] = useState(!1),
    { me: i, perm: c, sinkron: m } = a,
    o = /iphone|ipad|ipod/i.test(navigator.userAgent),
    u = /android/i.test(navigator.userAgent),
    d = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || !0 === navigator.standalone,
    p =
      "sync" === m.status
        ? "Menyimpan ke server…"
        : "offline" === m.status
          ? `Tidak ada internet — ${m.antri} perubahan menunggu`
          : m.antri > 0
            ? `${m.antri} perubahan menunggu`
            : "Semua data tersimpan di server";
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-black">{"Akun & pengaturan"}</h2>
      <section className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
        <span className="w-12 h-12 rounded-full bg-red-600 text-white flex items-center justify-center font-black text-lg">{i.name[0]}</span>
        <div className="flex-1 min-w-0">
          <div className="font-black truncate">{i.name}</div>
          <div className="text-xs text-slate-500">
            {ROLES[i.role]}
            {" · "}
            <span className="font-mono">{i.username}</span>
          </div>
        </div>
      </section>
      <Seksi judul="Notifikasi HP">
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span>
              {"Status: "}
              <b className={"granted" === c ? "text-emerald-700" : "text-rose-600"}>
                {"granted" === c ? "Aktif" : "denied" === c ? "Diblokir" : "unsupported" === c ? "Belum didukung" : "Belum diizinkan"}
              </b>
            </span>
            {"granted" !== c && "denied" !== c && (
              <button
                onClick={async () => {
                  !o || d ? await a.mintaIzin() : a.setToast("Di iPhone, pasang aplikasi ke Layar Utama dulu, lalu buka dari ikon NVP Ops.");
                }}
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold"
              >
                Izinkan notifikasi
              </button>
            )}
          </div>
          <p className="text-xs text-slate-600">
            {"Jika aktif, pemberitahuan (tugas baru, pengajuan, pembayaran) "}
            <b>muncul di layar HP walau HP terkunci atau aplikasi ditutup</b>, lengkap dengan suara/getar.
          </p>
          {"denied" === c && (
            <p className="text-xs text-rose-600">
              {"Notifikasi diblokir. Buka "}
              <b>Pengaturan HP → Aplikasi → NVP Ops (atau Chrome) → Notifikasi</b>
              {" lalu izinkan, kemudian buka aplikasi lagi."}
            </p>
          )}
          {"granted" === c && (
            <button
              onClick={async () => {
                (s(!0), await a.tesNotif(), s(!1));
              }}
              disabled={l}
              className={btnGaris}
            >
              {l ? "Mengirim…" : "Kirim notifikasi uji ke HP ini"}
            </button>
          )}
          {"granted" === c && (
            <p className="text-[11px] text-slate-500">Setelah menekan tombol uji, kunci layar HP — notifikasi akan muncul dalam beberapa detik.</p>
          )}
          {u && (
            <p className="text-[11px] text-slate-500">
              <b>Tips Android:</b>
              {" agar notifikasi tidak terlambat, buka Pengaturan → Baterai → pilih "}
              <b>Chrome</b>
              {" (dan NVP Ops) → "}
              <b>Tidak dibatasi / Jangan optimalkan</b>.
            </p>
          )}
          {o && (
            <p className="text-[11px] text-slate-500">
              <b>iPhone:</b>
              {" notifikasi hanya bekerja jika aplikasi dipasang ke Layar Utama dan dibuka dari ikonnya (iOS 16.4 ke atas)."}
            </p>
          )}
        </div>
      </Seksi>
      <Seksi judul="Pasang di HP">
        {d ? (
          <p className="text-sm text-emerald-700 font-semibold">✓ Aplikasi sudah terpasang di HP ini.</p>
        ) : a.installEvt ? (
          <button onClick={a.pasang} className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm">
            Pasang aplikasi
          </button>
        ) : (
          <p className="text-sm text-slate-600">
            {o ? (
              <React.Fragment>
                {"Buka "}
                <b>viopran.com/app</b>
                {" di "}
                <b>Safari</b>
                {" → tombol "}
                <b>Bagikan</b>
                {" (kotak dengan panah) → "}
                <b>Tambah ke Layar Utama</b>.
              </React.Fragment>
            ) : (
              <React.Fragment>
                {"Chrome: menu "}
                <b>⋮</b>
                {" → "}
                <b>Instal aplikasi</b>
                {" / "}
                <b>Tambahkan ke layar utama</b>.
              </React.Fragment>
            )}
          </p>
        )}
      </Seksi>
      <Seksi judul="Data">
        <p className="text-sm">
          <b className={"offline" === m.status || m.antri ? "text-amber-700" : "text-emerald-700"}>{p}</b>
        </p>
        {m.waktu && (
          <p className="text-[11px] text-slate-500 mt-0.5">
            {"Terakhir diperbarui "}
            {new Date(m.waktu).toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        )}
        <p className="text-[11px] text-slate-500 mt-1.5">
          {
            "Data disimpan di server perusahaan dan tersambung dengan portal viopran.com. Tanpa sinyal pun semua menu tetap bisa dipakai: tugas, pemeriksaan, foto kamera, laporan kerja, pengajuan dan pembayaran tersimpan di HP lalu dikirim otomatis begitu internet kembali. Foto & PDF terbaru juga disimpan di HP agar bisa dibuka saat offline."
          }
        </p>
        <button onClick={() => a.kirim(!0)} className={btnGaris + " mt-2"}>
          Muat ulang data
        </button>
      </Seksi>
      <button onClick={() => r(!n)} className="w-full flex items-center gap-3 bg-white rounded-2xl border border-slate-200 p-4 text-left">
        <span className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
          <Ico d={I.help} />
        </span>
        <span className="flex-1">
          <b className="block text-sm">Panduan penggunaan</b>
          <span className="text-xs text-slate-500">
            {"Langkah kerja untuk "}
            {ROLES[i.role]}
          </span>
        </span>
        <Ico d={I.chev} className={"text-slate-400 " + (n ? "rotate-90" : "")} />
      </button>
      {n && <Panduan role={i.role} />}
      <button
        onClick={() => {
          const e =
            m.antri > 0
              ? `Masih ada ${m.antri} perubahan yang belum terkirim dan akan hilang. Tetap keluar?`
              : "Keluar dari akun ini? HP ini tidak akan menerima notifikasi akun ini lagi.";
          confirm(e) && t();
        }}
        className="w-full py-3 rounded-2xl border border-rose-300 text-rose-700 font-bold text-sm"
      >
        Keluar
      </button>
      <p className="text-center text-[11px] text-slate-400">
        {"NVP Operasional · PT Nuri Vira Pratama · versi "}
        {APP_VERSI}
        <br />
        Pembaruan aplikasi terpasang otomatis saat dibuka dengan internet.
      </p>
    </div>
  );
}
(muatAwal().then((e) => ReactDOM.createRoot(document.getElementById("root")).render(<App awal={e} />)),
  "serviceWorker" in navigator &&
    window.addEventListener("load", () =>
      navigator.serviceWorker
        .register("sw.js", {
          updateViaCache: "none",
        })
        .catch(() => {}),
    ));
