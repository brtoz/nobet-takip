import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchWeather, roundCoord, type WeatherNow } from './weather';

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

export async function saveWeatherCache(w: WeatherNow, lat: number, lon: number): Promise<void> {
  const v: CachedWeather = { ...w, lat: roundCoord(lat), lon: roundCoord(lon) };
  await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(v));
}

export async function clearWeatherCache(): Promise<void> {
  await AsyncStorage.removeItem(WEATHER_CACHE_KEY);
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
  try {
    const w = await fetchWeather(c.lat, c.lon);
    const next: CachedWeather = { ...c, ...w, fetchedAt: Date.now() };
    await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(next));
    return next;
  } catch {
    // 6 saatten eski veri gösterilmez
    return Date.now() - c.fetchedAt < 6 * STALE_MS ? c : null;
  }
}
