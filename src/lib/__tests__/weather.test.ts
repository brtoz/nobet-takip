import { describe, expect, test } from '@jest/globals';
import {
  buildWeatherUrl,
  clothingAdvice,
  describeWeatherCode,
  parseForecastResponse,
  parseWeatherResponse,
  placeName,
  roundCoord,
  shiftWeather,
  weatherTip,
} from '../weather';

describe('hava durumu', () => {
  test('koordinatlar ~1 km hassasiyete yuvarlanır', () => {
    expect(roundCoord(37.912345)).toBe(37.91);
    const url = buildWeatherUrl(37.912345, 28.321987);
    expect(url).toContain('latitude=37.91');
    expect(url).toContain('longitude=28.32');
    expect(url).not.toContain('912345');
  });

  test('WMO kodları', () => {
    expect(describeWeatherCode(0, true)).toEqual({ label: 'Açık', icon: 'sunny' });
    expect(describeWeatherCode(0, false).icon).toBe('moon');
    expect(describeWeatherCode(63).label).toBe('Yağmurlu');
    expect(describeWeatherCode(73).label).toBe('Karlı');
    expect(describeWeatherCode(95).label).toBe('Fırtına');
  });

  test('yanıt ayrıştırma', () => {
    expect(parseWeatherResponse({ current: { temperature_2m: 4.6, weather_code: 0, is_day: 0 } })).toEqual({
      temperature: 5,
      code: 0,
      isDay: false,
    });
    expect(() => parseWeatherResponse({})).toThrow();
  });

  test('öneri', () => {
    expect(weatherTip(-2, 0)).toMatch(/Ayaz.*bere.*boyunluk.*eldiven.*içlik/i);
    expect(weatherTip(8, 63)).toMatch(/içlik.*yağmurluğunu/i);
    expect(weatherTip(-1, 73)).toMatch(/Kar yağıyor/);
    expect(weatherTip(35, 0)).toMatch(/sıcak/);
  });
});

describe('ilçe adı ve tahmin', () => {
  test('ilçe (subregion) gösterilir; "Merkez" il adıyla birleşir', () => {
    expect(placeName({ subregion: 'Örnekilçe', city: 'Örnekil', district: 'Bir Mahallesi', region: 'Örnekil' })).toBe(
      'Örnekilçe',
    );
    expect(placeName({ subregion: 'Merkez', city: 'Örnekil', region: 'Örnekil' })).toBe('Örnekil Merkez');
    expect(placeName({ subregion: 'Örnekil', city: 'Başkailçe', region: 'Örnekil' })).toBe('Başkailçe');
    expect(placeName({ district: 'Bir Mahallesi', region: 'Örnekil' })).toBe('Örnekil');
    expect(placeName(null)).toBe('');
  });

  test('tahmin yanıtı okunur', () => {
    const f = parseForecastResponse({
      hourly: { time: [1000, 4600], temperature_2m: [-2.4, 1], weather_code: [71, 3] },
    });
    expect(f).toEqual({ times: [1_000_000, 4_600_000], temps: [-2.4, 1], codes: [71, 3] });
    expect(() => parseForecastResponse({})).toThrow();
  });

  test('0° altında içlik, parka, eldiven ve bere önerilir', () => {
    expect(clothingAdvice(-1)).toBe('İçlik, parka, eldiven ve bere giy.');
    expect(clothingAdvice(-8)).toContain('boyunluk');
    expect(clothingAdvice(8)).toBe('İçlik giy, parkanı al.');
  });

  test('gündüz görevinde en düşük sıcaklık, kapsam dışında null', () => {
    const t0 = new Date(2026, 11, 14, 0, 0).getTime();
    const f = {
      times: Array.from({ length: 24 }, (_, h) => t0 + h * 3600_000),
      temps: Array.from({ length: 24 }, (_, h) => (h >= 12 ? 9 : 6)),
      codes: Array.from({ length: 24 }, (_, h) => (h === 14 ? 61 : 1)),
    };
    const w = shiftWeather(f, new Date(2026, 11, 14, 13, 0), new Date(2026, 11, 14, 15, 0))!;
    expect(w.line).toBe('En düşük 9° · Yağmurlu');
    expect(w.advice).toBe('İçlik giy, parkanı al. Yağmur bekleniyor; yağmurluğunu al.');
    expect(shiftWeather(f, new Date(2026, 11, 20, 8, 0), new Date(2026, 11, 20, 9, 0))).toBeNull();
    expect(shiftWeather(null, new Date(), new Date())).toBeNull();
  });
});
