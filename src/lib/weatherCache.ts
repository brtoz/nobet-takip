import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchForecast, fetchWeather, roundCoord, type HourlyForecast, type WeatherNow } from './weather';

/**
 * Widget için son hava durumu. Widget arka planda konum isteyemediğinden uygulamanın aldığı
 * son değer ve ~1 km'ye yuvarlanmış konum yalnızca bu cihazda saklanır.
 */
export const WEATHER_CACHE_KEY = '@nobet-takip/hava';
const STALE_MS = 60 * 60 * 1000;

export interface CachedWeather extends WeatherNow {
  lat: number;
  lon: number;
}

/**
 * Hava durumu ya da internet kapatıldığında artar. Süren işler her adımda bunu denetler:
 * kapatıldıktan sonra ağ isteği yapılmaz ve silinen konum yeniden yazılmaz.
 */
let generation = 0;
let abort = new AbortController();
export const weatherGeneration = () => generation;
export const weatherSignal = () => abort.signal;

export async function saveWeatherCache(w: WeatherNow, lat: number, lon: number): Promise<void> {
  const v: CachedWeather = { ...w, lat: roundCoord(lat), lon: roundCoord(lon) };
  await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(v));
}

export async function clearWeatherCache(): Promise<void> {
  generation++;
  abort.abort();
  abort = new AbortController();
  await AsyncStorage.multiRemove([WEATHER_CACHE_KEY, '@nobet-takip/tahmin']);
}

export async function readWeatherCache(): Promise<CachedWeather | null> {
  try {
    const raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as CachedWeather;
    return typeof v.temperature === 'number' && typeof v.fetchedAt === 'number' ? v : null;
  } catch {
    return null;
  }
}

/** Önbellek 1 saatten eskiyse aynı (yuvarlanmış) konum için yeniler; başarısızsa eskisini döner. */
export async function freshWeatherForWidget(): Promise<CachedWeather | null> {
  const c = await readWeatherCache();
  if (!c) return null;
  if (Date.now() - c.fetchedAt < STALE_MS) return c;
  const gen = generation;
  try {
    const w = await fetchWeather(c.lat, c.lon, abort.signal);
    if (gen !== generation) return null;
    const next: CachedWeather = { ...c, ...w, fetchedAt: Date.now() };
    await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return displayable(c);
  }
}

/** 6 saatten eski sıcaklık "şu anki" gibi gösterilmez. */
export function displayable(c: CachedWeather | null, now = Date.now()): CachedWeather | null {
  return c && now - c.fetchedAt < 6 * STALE_MS ? c : null;
}

/** Bildirimler için saatlik tahmin önbelleği (yalnızca bu cihazda). */
export const FORECAST_CACHE_KEY = '@nobet-takip/tahmin';
const FORECAST_FRESH_MS = 3 * 60 * 60 * 1000;
const FORECAST_MAX_AGE_MS = 24 * 60 * 60 * 1000;

interface CachedForecast extends HourlyForecast {
  lat: number;
  lon: number;
  fetchedAt: number;
}

async function readForecast(): Promise<{ w: CachedWeather | null; f: CachedForecast | null }> {
  const w = await readWeatherCache();
  if (!w) return { w: null, f: null };
  try {
    const raw = await AsyncStorage.getItem(FORECAST_CACHE_KEY);
    const f = raw ? (JSON.parse(raw) as CachedForecast) : null;
    return { w, f: f && f.lat === w.lat && f.lon === w.lon ? f : null };
  } catch {
    return { w, f: null };
  }
}

const usable = (f: CachedForecast | null) => (f && Date.now() - f.fetchedAt < FORECAST_MAX_AGE_MS ? f : null);

/** Ağ kullanmadan eldeki tahmin (24 saatten eskiyse null). */
export async function cachedForecast(): Promise<HourlyForecast | null> {
  return usable((await readForecast()).f);
}

/**
 * Uygulamanın son konumu için saatlik tahmini döner (3 saatte bir yenilenir).
 * Konum hiç alınmamışsa ya da ağ yoksa ve önbellek 24 saatten eskiyse null.
 */
export async function forecastForNotifications(): Promise<HourlyForecast | null> {
  const gen = generation;
  const { w, f: cached } = await readForecast();
  if (!w || gen !== generation) return null;
  if (cached && Date.now() - cached.fetchedAt < FORECAST_FRESH_MS) return cached;
  try {
    const f = await fetchForecast(w.lat, w.lon, abort.signal);
    if (gen !== generation) return null;
    const next: CachedForecast = { ...f, lat: w.lat, lon: w.lon, fetchedAt: Date.now() };
    await AsyncStorage.setItem(FORECAST_CACHE_KEY, JSON.stringify(next));
    return f;
  } catch {
    return usable(cached);
  }
}
