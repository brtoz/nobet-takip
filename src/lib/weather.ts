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

const isSnow = (c: number) => (c >= 71 && c <= 77) || c === 85 || c === 86;
const isRain = (c: number) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82);

/** Görev öncesi giyim/hazırlık önerisi: sıcaklığa göre kıyafet + yağışa göre ek uyarı. */
export function weatherTip(temperature: number, code: number): string {
  let wear: string;
  if (temperature <= -5) wear = 'Dondurucu soğuk! Bere, boyunluk, eldiven, termal içlik ve parkanı giy.';
  else if (temperature <= 0) wear = 'Ayaz kesiyor! Bere, boyunluk, eldiven, termal içlik ve parkanı giy.';
  else if (temperature <= 5) wear = 'Hava çok soğuk; içlik, bere ve eldiven giy, parkanı al.';
  else if (temperature <= 10) wear = 'Hava soğuk; içlik giy, parkanı ve boyunluğunu al.';
  else if (temperature <= 16) wear = 'Serin bir gün; üstüne polarını al, akşama parkanı yanına al.';
  else if (temperature <= 24) wear = 'Hava ılıman; rahat bir gün.';
  else if (temperature <= 31) wear = 'Hava sıcak; bol su iç, ince giyin.';
  else wear = 'Çok sıcak! Bol su iç, güneşten korun, şapka tak.';

  let extra = '';
  if (code >= 95) extra = ' Fırtına var; açık alanda dikkatli ol.';
  else if (isSnow(code)) extra = ' Kar yağıyor; yollar kaygan, dikkatli sür.';
  else if (isRain(code)) extra = ' Yağmur var; yağmurluğunu unutma.';
  else if (code === 45 || code === 48) extra = ' Sis var; görüş mesafesi düşük.';
  return wear + extra;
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
