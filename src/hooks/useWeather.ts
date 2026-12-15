import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { fetchWeather, placeName, roundCoord, type WeatherNow } from '@/lib/weather';
import { saveWeatherCache } from '@/lib/weatherCache';

const REFRESH_MS = 30 * 60 * 1000;

// Uygulama açıkken ekranlar arası paylaşılan önbellek (kalıcı olarak saklanmaz)
let cache: WeatherNow | null = null;
let inflight: Promise<WeatherNow | null> | null = null;
const listeners = new Set<(w: WeatherNow | null) => void>();

/** Konum iznini ister; izin verildiyse true. */
export async function requestWeatherPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const cur = await Location.getForegroundPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  return (await Location.requestForegroundPermissionsAsync()).granted;
}

async function load(): Promise<WeatherNow | null> {
  if (Platform.OS === 'web') return null;
  const perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted) return null;
  // Düşük hassasiyet yeterli; önce son bilinen konum (pil dostu, hiçbir pencere açmaz)
  let pos = await Location.getLastKnownPositionAsync({ maxAge: 3 * 60 * 60 * 1000 });
  if (!pos) {
    // Konum (GPS) kapalıyken getCurrentPositionAsync Android'de "Konumu aç" penceresini açar;
    // "Hayır, teşekkürler" denince uygulama yeniden öne gelir ve pencere tekrar açılırdı.
    // Konum kapalıysa sessizce atlanır; açıldığında bir sonraki yenilemede hava gelir.
    if (!(await Location.hasServicesEnabledAsync())) return null;
    pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
  }
  const { latitude, longitude } = pos.coords;
  const w = await fetchWeather(latitude, longitude);
  let place = '';
  try {
    // Yer adı servisine de yalnızca ~1 km'ye yuvarlanmış konum gönderilir
    const [g] = await Location.reverseGeocodeAsync({
      latitude: roundCoord(latitude),
      longitude: roundCoord(longitude),
    });
    place = placeName(g);
  } catch {
    // Yer adı alınamazsa yalnızca sıcaklık gösterilir
  }
  const result = { ...w, place, fetchedAt: Date.now() };
  // Widget aynı değeri gösterebilsin (yalnızca bu cihazda)
  saveWeatherCache(result, latitude, longitude).catch(() => undefined);
  return result;
}

function refresh(force = false) {
  if (inflight) return;
  if (!force && cache && Date.now() - cache.fetchedAt < REFRESH_MS) return;
  inflight = load()
    .then((w) => {
      if (w) cache = w;
      return w;
    })
    .catch((e) => {
      console.warn('[NöbetTakip] Hava durumu alınamadı:', e instanceof Error ? e.message : e);
      return null;
    })
    .finally(() => {
      inflight = null;
      listeners.forEach((l) => l(cache));
    });
}

/** Etkinse güncel hava durumunu döner; 30 dakikada bir ve uygulama öne geldiğinde yenilenir. */
export function useWeather(enabled: boolean): WeatherNow | null {
  const [w, setW] = useState<WeatherNow | null>(cache);
  useEffect(() => {
    if (!enabled) return;
    listeners.add(setW);
    refresh();
    const timer = setInterval(() => refresh(), REFRESH_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => {
      listeners.delete(setW);
      clearInterval(timer);
      sub.remove();
    };
  }, [enabled]);
  return enabled ? w : null;
}

/** İzin yeni verildiğinde hemen yüklemek için. */
export function refreshWeatherNow() {
  refresh(true);
}
