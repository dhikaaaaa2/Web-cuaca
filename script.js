const PAKAI_PHP = false;        
const INTERVAL = 60;           
const KOTA_POPULER = [
  { nama: "Jakarta", lat: -6.2088, lon: 106.8456 },
  { nama: "Bandung", lat: -6.9175, lon: 107.6191 },
  { nama: "Surabaya", lat: -7.2575, lon: 112.7521 },
  { nama: "Medan", lat: 3.5952, lon: 98.6722 },
  { nama: "Makassar", lat: -5.1477, lon: 119.4327 },
  { nama: "Denpasar", lat: -8.6705, lon: 115.2126 }
];
let lokasi = KOTA_POPULER[0];
let zona = "Asia/Jakarta";
let data = null, aqi = null;
let fahrenheit = localStorage.getItem("unit") === "F";
let sisa = INTERVAL;
let favorit = JSON.parse(localStorage.getItem("favorit") || "[]");

const $ = (id) => document.getElementById(id);
const HUJAN = [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99];
const KODE = {
  0: ["Cerah", "☀️", "🌙"], 1: ["Cerah berawan", "🌤️", "🌙"], 2: ["Berawan sebagian", "⛅", "☁️"], 3: ["Mendung", "☁️", "☁️"],
  45: ["Berkabut", "🌫️", "🌫️"], 48: ["Kabut beku", "🌫️", "🌫️"],
  51: ["Gerimis ringan", "🌦️", "🌧️"], 53: ["Gerimis", "🌦️", "🌧️"], 55: ["Gerimis lebat", "🌧️", "🌧️"],
  61: ["Hujan ringan", "🌦️", "🌧️"], 63: ["Hujan sedang", "🌧️", "🌧️"], 65: ["Hujan lebat", "🌧️", "🌧️"],
  80: ["Hujan lokal", "🌦️", "🌧️"], 81: ["Hujan lokal sedang", "🌧️", "🌧️"], 82: ["Hujan lokal lebat", "⛈️", "⛈️"],
  95: ["Badai petir", "⛈️", "⛈️"], 96: ["Badai petir + es", "⛈️", "⛈️"], 99: ["Badai petir + es", "⛈️", "⛈️"]
};
const info = (kode, siang = 1) => {
  const k = KODE[kode] || ["Tidak diketahui", "❓", "❓"];
  return [k[0], siang ? k[1] : k[2]];
};
const suhu = (c) => Math.round(fahrenheit ? c * 9 / 5 + 32 : c);
const jam = (iso) => iso.slice(11, 16);

async function ambil(url, php) {
  const res = await fetch(PAKAI_PHP ? php : url);
  if (!res.ok) throw new Error("Server cuaca tidak merespons");
  return res.json();
}

function labelAqi(n) {
  if (n == null) return "--";
  const t = n <= 50 ? "Baik" : n <= 100 ? "Sedang" : n <= 150 ? "Sensitif" : n <= 200 ? "Tidak sehat" : "Berbahaya";
  return `${Math.round(n)} (${t})`;
}

function buatSaran(c, uv, peluangHujan) {
  const s = [];
  if (peluangHujan >= 50 || HUJAN.includes(c.weather_code)) s.push("Bawa payung atau jas hujan.");
  if (c.temperature_2m >= 32) s.push("Cuaca panas, perbanyak minum air.");
  else if (c.temperature_2m <= 20) s.push("Cukup dingin, pakai jaket.");
  if (uv >= 8) s.push("UV sangat tinggi, pakai tabir surya dan topi.");
  else if (uv >= 6) s.push("UV tinggi, hindari terik tengah hari.");
  if (c.wind_speed_10m >= 30) s.push("Angin kencang, hati-hati di luar ruangan.");
  return s.length ? s.join(" ") : "Cuaca nyaman, cocok untuk beraktivitas di luar.";
}
async function muatCuaca() {
  sisa = INTERVAL;
  try {
    const q = `latitude=${lokasi.lat}&longitude=${lokasi.lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,cloud_cover,is_day` +
      `&hourly=temperature_2m,weather_code,precipitation_probability` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max` +
      `&timezone=auto&forecast_days=6`;
    data = await ambil(`https://api.open-meteo.com/v1/forecast?${q}`, `api.php?${q}`);
    zona = data.timezone;

    // kualitas udara: jika gagal, fitur lain tetap jalan
    try {
      const a = `latitude=${lokasi.lat}&longitude=${lokasi.lon}&current=us_aqi`;
      aqi = (await ambil(`https://air-quality-api.open-meteo.com/v1/air-quality?${a}`, `api.php?aq=1&${a}`)).current.us_aqi;
    } catch { aqi = null; }

    $("status").textContent = "";
    $("update").textContent = new Date().toLocaleTimeString("id-ID");
    tampil();
  } catch {
    $("status").textContent = "Data tidak bisa dimuat. Periksa koneksi internet lalu coba lagi.";
  }
}
function tampil() {
  if (!data) return;
  const c = data.current, d = data.daily;
  const [teks, ikon] = info(c.weather_code, c.is_day);

  $("kota").textContent = lokasi.nama;
  $("suhu").textContent = suhu(c.temperature_2m);
  $("satuan").textContent = fahrenheit ? "°F" : "°C";
  $("btnUnit").textContent = fahrenheit ? "°F" : "°C";
  $("kondisi").textContent = teks;
  $("ikon").textContent = ikon;

  $("terasa").textContent = suhu(c.apparent_temperature) + "°";
  $("lembap").textContent = c.relative_humidity_2m + "%";
  $("angin").textContent = c.wind_speed_10m + " km/j";
  $("tekanan").textContent = Math.round(c.surface_pressure) + " hPa";
  $("hujan").textContent = d.precipitation_probability_max[0] + "%";
  $("awan").textContent = c.cloud_cover + "%";
  $("uv").textContent = d.uv_index_max[0];
  $("aqi").textContent = labelAqi(aqi);
  $("terbit").textContent = jam(d.sunrise[0]);
  $("terbenam").textContent = jam(d.sunset[0]);
  $("saran").textContent = "💡 " + buatSaran(c, d.uv_index_max[0], d.precipitation_probability_max[0]);

  document.body.dataset.tema = HUJAN.includes(c.weather_code) ? "hujan" : (c.is_day ? "siang" : "malam");

  // per jam: mulai dari jam saat ini, 24 jam
  const mulai = Math.max(0, data.hourly.time.findIndex((t) => t >= c.time.slice(0, 13) + ":00"));
  $("perJam").innerHTML = data.hourly.time.slice(mulai, mulai + 24).map((t, i) => {
    const n = mulai + i;
    return `<div class="jam"><div>${i === 0 ? "Kini" : jam(t)}</div>
      <div class="e">${info(data.hourly.weather_code[n])[1]}</div>
      <div><b>${suhu(data.hourly.temperature_2m[n])}°</b></div>
      <div class="t">💧${data.hourly.precipitation_probability[n]}%</div></div>`;
  }).join("");

  
  $("harian").innerHTML = d.time.slice(1).map((t, i) => {
    const n = i + 1;
    const hari = new Date(t + "T12:00").toLocaleDateString("id-ID", { weekday: "short", day: "numeric" });
    return `<div class="hari"><div>${hari}</div><div class="e">${info(d.weather_code[n])[1]}</div>
      <div class="t">${suhu(d.temperature_2m_min[n])}° / ${suhu(d.temperature_2m_max[n])}°</div>
      <div class="t">💧${d.precipitation_probability_max[n]}%</div></div>`;
  }).join("");

  ["kartu", "saran", "detail", "subJam", "perJam", "subHari", "harian"].forEach((id) => $(id).hidden = false);
  perbaruiFav();
}

const sama = (a, b) => a.nama === b.nama;
function perbaruiFav() {
  const sudah = favorit.some((f) => sama(f, lokasi));
  $("btnFav").textContent = sudah ? "★ Hapus dari favorit" : "☆ Simpan kota";
}
function gambarChips() {
  const semua = [...favorit, ...KOTA_POPULER.filter((k) => !favorit.some((f) => sama(f, k)))];
  $("chips").innerHTML = semua.map((k, i) =>
    `<button type="button" class="chip" data-i="${i}">${favorit.some((f) => sama(f, k)) ? "★ " : ""}${k.nama}</button>`).join("");
  $("chips").querySelectorAll(".chip").forEach((b) =>
    b.addEventListener("click", () => { lokasi = semua[b.dataset.i]; muatCuaca(); }));
}

$("btnFav").addEventListener("click", () => {
  favorit = favorit.some((f) => sama(f, lokasi)) ? favorit.filter((f) => !sama(f, lokasi)) : [...favorit, lokasi];
  localStorage.setItem("favorit", JSON.stringify(favorit));
  gambarChips(); perbaruiFav();
});
$("formCari").addEventListener("submit", async (e) => {
  e.preventDefault();
  const nama = $("inputKota").value.trim();
  if (!nama) return;
  $("status").textContent = "Mencari kota…";
  try {
    const g = await ambil(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nama)}&count=1&language=id`, `api.php?q=${encodeURIComponent(nama)}`);
    if (!g.results) { $("status").textContent = `Kota "${nama}" tidak ditemukan. Cek ejaan lalu coba lagi.`; return; }
    const r = g.results[0];
    lokasi = { nama: r.country ? `${r.name}, ${r.country}` : r.name, lat: r.latitude, lon: r.longitude };
    muatCuaca();
  } catch { $("status").textContent = "Pencarian gagal. Coba lagi sebentar."; }
});

$("btnLokasi").addEventListener("click", () => {
  if (!navigator.geolocation) { $("status").textContent = "Browser tidak mendukung lokasi."; return; }
  navigator.geolocation.getCurrentPosition(
    (p) => { lokasi = { nama: "Lokasi saya", lat: p.coords.latitude, lon: p.coords.longitude }; muatCuaca(); },
    () => { $("status").textContent = "Izin lokasi ditolak. Aktifkan izin lokasi di browser."; }
  );
});

$("btnUnit").addEventListener("click", () => {
  fahrenheit = !fahrenheit;
  localStorage.setItem("unit", fahrenheit ? "F" : "C");
  tampil();
});
$("btnRefresh").addEventListener("click", muatCuaca);

//realtime
setInterval(() => {
  $("waktu").textContent = new Date().toLocaleString("id-ID", {
    timeZone: zona, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", second: "2-digit"
  });
  sisa--;
  $("hitung").textContent = Math.max(sisa, 0);
  if (sisa <= 0) muatCuaca();
}, 1000);

gambarChips();
muatCuaca();