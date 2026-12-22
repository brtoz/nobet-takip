/**
 * Hava durumu: Open-Meteo (anahtar gerektirmez). Gizlilik için koordinatlar ~1 km'ye yuvarlanarak
 * gönderilir. Yuvarlanmış son konum yalnızca cihazda tutulur, hava kapatılınca silinir (weatherCache).
 */

export interface WeatherNow {
  temperature: number;
  code: number;
  isDay: boolean;
  /** Konumun yerleşim adı (ters coğrafi kodlama başarısızsa boş) */
  place: string;
  fetchedAt: number;
}

export type WeatherIcon =
  'sunny' | 'moon' | 'partly-sunny' | 'cloudy-night' | 'cloud' | 'rainy' | 'snow' | 'thunderstorm' | 'water';

/** WMO hava kodu → Türkçe açıklama ve ikon. */
export function describeWeatherCode(code: number, isDay = true): { label: string; icon: WeatherIcon } {
  if (code === 0) return { label: 'Açık', icon: isDay ? 'sunny' : 'moon' };
  if (code === 1 || code === 2) return { label: 'Parçalı bulutlu', icon: isDay ? 'partly-sunny' : 'cloudy-night' };
  if (code === 3) return { label: 'Kapalı', icon: 'cloud' };
  if (code === 45 || code === 48) return { label: 'Sisli', icon: 'cloud' };
  if (code >= 51 && code <= 57) return { label: 'Çisenti', icon: 'water' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { label: 'Yağmurlu', icon: 'rainy' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: 'Karlı', icon: 'snow' };
  if (code >= 95) return { label: 'Fırtına', icon: 'thunderstorm' };
  return { label: 'Bilinmiyor', icon: 'cloud' };
}

const isSnow = (c: number) => (c >= 71 && c <= 77) || c === 85 || c === 86;
const isRain = (c: number) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82);

/**
 * Sıcaklık 0° veya altındaysa araç kullanımı için buzlanma (kar bekleniyorsa kar ve buzlanma)
 * uyarısı; değilse null.
 */
export function roadWarning(temperature: number, snow: boolean): string | null {
  if (temperature > 0) return null;
  const risk = snow ? 'Kar ve buzlanma riski' : 'Buzlanma riski';
  return `${risk}: araç kullanırken yavaş git, takip mesafesini artır.`;
}

/** Anlık hava için yol uyarısı (ana ekran kartı). */
export function weatherTip(temperature: number, code: number): string | null {
  return roadWarning(temperature, isSnow(code));
}

/** Koordinatı ~1 km hassasiyete yuvarlar. */
export function roundCoord(v: number): number {
  return Math.round(v * 100) / 100;
}

export function buildWeatherUrl(lat: number, lon: number): string {
  const q = new URLSearchParams({
    latitude: String(roundCoord(lat)),
    longitude: String(roundCoord(lon)),
    current: 'temperature_2m,weather_code,is_day',
    timezone: 'auto',
  });
  return `https://api.open-meteo.com/v1/forecast?${q.toString()}`;
}

export function parseWeatherResponse(json: unknown): Pick<WeatherNow, 'temperature' | 'code' | 'isDay'> {
  const cur = (json as { current?: Record<string, unknown> } | null)?.current;
  const t = cur?.temperature_2m;
  const code = cur?.weather_code;
  if (typeof t !== 'number' || typeof code !== 'number') throw new Error('Hava durumu yanıtı okunamadı.');
  return { temperature: Math.round(t), code, isDay: cur?.is_day !== 0 };
}

const TIMEOUT_MS = 10_000;

/** Süre sınırlı istek: takılan ağda sonsuza dek beklemez; `signal` ile dışarıdan da iptal edilir. */
async function getJson(url: string, what: string, signal?: AbortSignal): Promise<unknown> {
  if (signal?.aborted) throw new Error(`${what} iptal edildi.`);
  const ctl = new AbortController();
  const cancel = () => ctl.abort();
  const timer = setTimeout(cancel, TIMEOUT_MS);
  signal?.addEventListener('abort', cancel);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error(`${what} alınamadı (HTTP ${res.status}).`);
    return await res.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

export async function fetchWeather(lat: number, lon: number, signal?: AbortSignal) {
  return parseWeatherResponse(await getJson(buildWeatherUrl(lat, lon), 'Hava durumu', signal));
}

/** Ters coğrafi kodlama sonucundan ilçe adını seçer (Android: subregion = ilçe, region = il). */
export function placeName(
  g:
    | {
        subregion?: string | null;
        city?: string | null;
        district?: string | null;
        region?: string | null;
      }
    | null
    | undefined,
): string {
  if (!g) return '';
  const clean = (s?: string | null) => (s ?? '').replace(/\s+(ilçesi|merkez ilçesi)$/i, '').trim();
  const isMerkez = (s: string) => /^merkez$/i.test(s);
  const region = clean(g.region);
  for (const cand of [clean(g.subregion), clean(g.city)]) {
    if (!cand) continue;
    // "Merkez" tek başına bilgi vermez: "Bolu Merkez" gibi gösterilir
    if (isMerkez(cand)) return region ? `${region} Merkez` : cand;
    // İl adı ilçe yerine gelmişse sonraki adaya bak
    if (cand.toLocaleLowerCase('tr-TR') === region.toLocaleLowerCase('tr-TR')) continue;
    return cand;
  }
  // district Türkiye'de genelde mahalledir; ilçe bulunamazsa il gösterilir
  return region || clean(g.district);
}

/** Saatlik tahmin (zamanlar epoch ms). */
export interface HourlyForecast {
  times: number[];
  temps: number[];
  codes: number[];
}

export function buildForecastUrl(lat: number, lon: number): string {
  const q = new URLSearchParams({
    latitude: String(roundCoord(lat)),
    longitude: String(roundCoord(lon)),
    hourly: 'temperature_2m,weather_code',
    forecast_days: '8',
    timeformat: 'unixtime',
    timezone: 'auto',
  });
  return `https://api.open-meteo.com/v1/forecast?${q.toString()}`;
}

export function parseForecastResponse(json: unknown): HourlyForecast {
  const h = (json as { hourly?: Record<string, unknown> } | null)?.hourly;
  const time = h?.time;
  const temp = h?.temperature_2m;
  const code = h?.weather_code;
  if (!Array.isArray(time) || !Array.isArray(temp) || !Array.isArray(code)) {
    throw new Error('Hava tahmini yanıtı okunamadı.');
  }
  const out: HourlyForecast = { times: [], temps: [], codes: [] };
  time.forEach((t, i) => {
    if (typeof t === 'number' && typeof temp[i] === 'number') {
      out.times.push(t * 1000);
      out.temps.push(temp[i] as number);
      out.codes.push(typeof code[i] === 'number' ? (code[i] as number) : 0);
    }
  });
  return out;
}

export async function fetchForecast(lat: number, lon: number, signal?: AbortSignal): Promise<HourlyForecast> {
  return parseForecastResponse(await getJson(buildForecastUrl(lat, lon), 'Hava tahmini', signal));
}

/** Yağış/fırtına önceliği: büyük olan daha önemli. */
function severity(code: number): number {
  if (code >= 95) return 5;
  if (isSnow(code)) return 4;
  if (isRain(code)) return 3;
  if (code === 45 || code === 48) return 2;
  return 0;
}

const isNightHour = (ms: number) => {
  const h = new Date(ms).getHours();
  return h >= 20 || h < 7;
};

export interface ShiftWeather {
  /** Kısa satır: "Gece -4° · Karlı" */
  line: string;
  /** 0° ve altında buzlanma/kar uyarısı; yoksa null */
  advice: string | null;
  /** Hesaplanan en düşük sıcaklık */
  min: number;
}

/**
 * Görev aralığı için tahmini özetler. Aralık gece saatlerini kapsıyorsa gecenin en düşük
 * sıcaklığı esas alınır. Tahmin aralığı kapsamıyorsa null.
 */
export function shiftWeather(f: HourlyForecast | null, start: Date, end: Date): ShiftWeather | null {
  if (!f) return null;
  const s = start.getTime() - 30 * 60000;
  const e = end.getTime();
  const idx = f.times.map((t, i) => (t >= s && t < e ? i : -1)).filter((i) => i >= 0);
  if (idx.length === 0) return null;
  const night = idx.filter((i) => isNightHour(f.times[i]));
  const basis = night.length > 0 ? night : idx;
  const min = Math.round(Math.min(...basis.map((i) => f.temps[i])));
  let worst = f.codes[idx[0]];
  for (const i of idx) if (severity(f.codes[i]) > severity(worst)) worst = f.codes[i];
  const cond = severity(worst) > 0 ? describeWeatherCode(worst).label : '';
  const label = night.length > 0 ? `Gece ${min}°` : `En düşük ${min}°`;
  const snow = idx.some((i) => isSnow(f.codes[i]));
  return { line: cond ? `${label} · ${cond}` : label, advice: roadWarning(min, snow), min };
}
