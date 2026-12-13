import { describe, expect, test } from '@jest/globals';
import { buildWeatherUrl, describeWeatherCode, parseWeatherResponse, roundCoord, weatherTip } from '../weather';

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
