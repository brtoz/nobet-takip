/**
 * Hava durumu: Open-Meteo (anahtar gerektirmez). Gizlilik için koordinatlar ~1 km'ye yuvarlanarak
 * gönderilir ve cihazda saklanmaz.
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

/** Görev öncesi kısa giyim/hazırlık önerisi. */
export function weatherTip(temperature: number, code: number): string {
  if (code >= 95) return 'Gök gürültülü fırtına var; açık alanda dikkatli ol.';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Kar yağıyor; kalın giyin, yollarda dikkat.';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'Yağmur var; yağmurluğunu unutma.';
  if (code === 45 || code === 48) return 'Sis var; görüş mesafesi düşük, dikkatli ol.';
  if (temperature <= 0) return 'Ayaz var; parka ve termal içlik giy.';
  if (temperature <= 8) return 'Hava soğuk; kalın bir mont al.';
  if (temperature <= 15) return 'Serin bir gün; üstüne bir şey al.';
  if (temperature >= 33) return 'Çok sıcak; bol su iç, güneşten korun.';
  if (temperature >= 26) return 'Hava sıcak; su içmeyi ihmal etme.';
  return 'Hava ılıman; iyi görevler.';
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

export async function fetchWeather(lat: number, lon: number, signal?: AbortSignal) {
  const res = await fetch(buildWeatherUrl(lat, lon), { signal });
  if (!res.ok) throw new Error(`Hava durumu alınamadı (HTTP ${res.status}).`);
  return parseWeatherResponse(await res.json());
}
