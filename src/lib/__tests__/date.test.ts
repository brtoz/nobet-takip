import { describe, expect, test } from '@jest/globals';
import {
  addDays,
  diffDays,
  formatCountdown,
  isValidDateKey,
  isValidTime,
  monthGrid,
  toDateKey,
  weekdayIndex,
  fromDateKey,
} from '../date';

describe('date', () => {
  test('toDateKey yerel tarihi kullanır', () => {
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toDateKey(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05');
  });

  test('addDays ay/yıl sınırlarını ve artık yılı geçer', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    // Yaz saati geçiş haftası boyunca gün atlamaz
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addDays('2026-10-24', 3)).toBe('2026-10-27');
  });

  test('diffDays', () => {
    expect(diffDays('2026-01-01', '2026-12-31')).toBe(364);
    expect(diffDays('2026-03-29', '2026-03-28')).toBe(-1);
  });

  test('doğrulayıcılar', () => {
    expect(isValidDateKey('2026-02-29')).toBe(false);
    expect(isValidDateKey('2028-02-29')).toBe(true);
    expect(isValidDateKey('2026-1-1')).toBe(false);
    expect(isValidTime('23:59')).toBe(true);
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('7:00')).toBe(false);
  });

  test('monthGrid pazartesi ile başlar', () => {
    // 1 Aralık 2026 Salı
    const g = monthGrid(2026, 11);
    expect(g[0].key).toBe('2026-11-30');
    expect(weekdayIndex(fromDateKey(g[0].key))).toBe(0);
    expect(g[1]).toEqual({ key: '2026-12-01', inMonth: true });
    expect(g.length % 7).toBe(0);
    expect(g.filter((c) => c.inMonth)).toHaveLength(31);
  });

  test('Şubat 2027 pazartesi başlıyor ve 4 hafta + boş satır kırpılır', () => {
    const g = monthGrid(2027, 1);
    expect(g[0].key).toBe('2027-02-01');
    expect(g.length).toBe(35);
  });

  test('formatCountdown', () => {
    expect(formatCountdown(0)).toBe('00:00:00');
    expect(formatCountdown(-5000)).toBe('00:00:00');
    expect(formatCountdown(3_661_000)).toBe('01:01:01');
    expect(formatCountdown(90_061_000)).toBe('1g 01:01:01');
  });
});
