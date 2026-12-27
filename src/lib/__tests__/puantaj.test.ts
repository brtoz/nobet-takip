import { describe, expect, test } from '@jest/globals';
import type { Duty, DutyKind } from '@/types';
import { createDefaultData } from '../defaults';
import { nextAdjust, previousPeriod, puantajFor, puantajPeriod, serviceDay } from '../puantaj';

let n = 0;
const duty = (kind: DutyKind, start: string, end: string): Duty => ({ id: `d${n++}`, kind, start, end, createdAt: '' });
/** Vardiya düzeni olmayan veri: görevler kendi gününe yazılır */
const src = (duties: Duty[], puantajAdjust: Record<string, number> = {}) => ({
  ...createDefaultData(),
  duties,
  puantajAdjust,
});
const P = puantajPeriod('2026-12-20');
const NOW = new Date(2026, 11, 22, 12, 0);

describe('puantaj', () => {
  test('dönem ayın 15inden sonraki ayın 14üne kadar', () => {
    expect(P).toEqual({ start: '2026-12-15', end: '2027-01-14' });
    expect(puantajPeriod('2026-12-15').start).toBe('2026-12-15');
    expect(puantajPeriod('2026-12-14')).toEqual({ start: '2026-11-15', end: '2026-12-14' });
    expect(puantajPeriod('2027-01-14')).toEqual(P);
    expect(previousPeriod(P)).toEqual({ start: '2026-11-15', end: '2026-12-14' });
    expect(puantajPeriod('2027-03-01')).toEqual({ start: '2027-02-15', end: '2027-03-14' });
  });

  test('biten devriye ve YKN sayılır, aynı gün bir kez', () => {
    const duties = [
      duty('DEVRIYE', '2026-12-16T10:00', '2026-12-16T12:00'),
      duty('YKN', '2026-12-16T15:00', '2026-12-16T17:00'),
      duty('YKN', '2026-12-18T22:00', '2026-12-19T02:00'), // başladığı güne yazılır
      duty('NIZAMIYE', '2026-12-17T10:00', '2026-12-17T12:00'),
      duty('DIGER', '2026-12-20T10:00', '2026-12-20T12:00'),
      duty('DEVRIYE', '2026-12-14T10:00', '2026-12-14T12:00'), // önceki dönem
      duty('DEVRIYE', '2026-12-22T11:00', '2026-12-22T13:00'), // sürüyor
      duty('YKN', '2026-12-25T11:00', '2026-12-25T13:00'), // planlı
    ];
    const p = puantajFor(src(duties), P, NOW);
    expect(p).toMatchObject({ count: 2, auto: 2, projected: 4, byKind: { DEVRIYE: 1, YKN: 2 } });
    expect(puantajFor(src(duties), previousPeriod(P), NOW).count).toBe(1);
  });

  test('okul nöbeti sayılır, aynı günkü devriyeyle birlikte bir kez', () => {
    const duties = [
      duty('OKUL', '2026-12-21T07:30', '2026-12-21T15:30'),
      duty('DEVRIYE', '2026-12-21T17:00', '2026-12-21T19:00'),
      duty('OKUL', '2026-12-18T07:30', '2026-12-18T15:30'),
    ];
    expect(puantajFor(src(duties), P, NOW)).toMatchObject({ count: 2, byKind: { OKUL: 2, DEVRIYE: 1 } });
  });

  test('dönem sınırını geçen gece görevi başladığı döneme yazılır', () => {
    const duties = [duty('YKN', '2026-12-14T22:00', '2026-12-15T02:00')];
    expect(puantajFor(src(duties), P, NOW).count).toBe(0);
    expect(puantajFor(src(duties), previousPeriod(P), NOW).count).toBe(1);
  });

  test('en fazla 20; elle düzeltme sınırda da görünen sayıyı bir değiştirir', () => {
    const p2 = puantajPeriod('2026-10-20');
    const duties = Array.from({ length: 24 }, (_, i) => {
      const d = `2026-10-${String(i + 15).padStart(2, '0')}`;
      return i < 17 ? duty('YKN', `${d}T10:00`, `${d}T12:00`) : null;
    }).filter((d): d is Duty => d !== null);
    for (let i = 1; i <= 6; i++) duties.push(duty('DEVRIYE', `2026-11-0${i}T10:00`, `2026-11-0${i}T12:00`));
    const p = puantajFor(src(duties), p2, NOW);
    expect(p).toMatchObject({ auto: 23, count: 20 });
    expect(nextAdjust(p, 1)).toBeNull();
    const adj = nextAdjust(p, -1)!;
    expect(puantajFor(src(duties, { [p2.start]: adj }), p2, NOW).count).toBe(19);
    const empty = puantajFor(src([]), P, NOW);
    expect(nextAdjust(empty, -1)).toBeNull();
    expect(nextAdjust(empty, 1)).toBe(1);
  });

  describe('tek nöbetin görevleri', () => {
    // 15 Aralık salı nöbet, 16 istirahat, 17 mesai, 18 nöbet, 19 istirahat (cumartesi)…
    const withPattern = (duties: Duty[]) => {
      const d = createDefaultData();
      d.pattern = { enabled: true, startDate: '2026-12-15', sequence: ['NOBET', 'ISTIRAHAT', 'MESAI'] };
      return { ...d, duties };
    };
    test('gece ve ertesi sabah devriyesi tek puantaj', () => {
      const duties = [
        duty('DEVRIYE', '2026-12-15T22:00', '2026-12-16T00:00'),
        duty('YKN', '2026-12-16T01:00', '2026-12-16T03:00'),
        duty('DEVRIYE', '2026-12-16T06:00', '2026-12-16T08:00'),
      ];
      expect(puantajFor(withPattern(duties), P, NOW)).toMatchObject({ count: 1, byKind: { DEVRIYE: 1, YKN: 1 } });
    });
    test('yalnızca ertesi sabahki görev nöbet gününe yazılır; dönem sınırında da', () => {
      const d = withPattern([duty('DEVRIYE', '2026-12-16T06:00', '2026-12-16T08:00')]);
      expect(serviceDay(d, '2026-12-16T06:00')).toBe('2026-12-15');
      d.pattern!.startDate = '2026-12-14'; // nöbet 14 Aralık, sabah devriyesi 15 Aralık: önceki dönem
      d.duties = [duty('DEVRIYE', '2026-12-15T06:00', '2026-12-15T08:00')];
      expect(puantajFor(d, P, NOW).count).toBe(0);
      expect(puantajFor(d, previousPeriod(P), NOW).count).toBe(1);
    });
    test('nöbet bittikten sonraki görev ayrı gündür', () => {
      const duties = [
        duty('DEVRIYE', '2026-12-15T22:00', '2026-12-16T00:00'),
        duty('DEVRIYE', '2026-12-16T08:00', '2026-12-16T10:00'),
        duty('YKN', '2026-12-17T10:00', '2026-12-17T12:00'), // mesai günü
      ];
      expect(puantajFor(withPattern(duties), P, NOW).count).toBe(3);
    });
    test('09:00da biten hafta sonu nöbetinin son saati nöbete dahil', () => {
      const d = withPattern([]);
      d.pattern!.startDate = '2026-12-19'; // cumartesi nöbet 09:00–09:00
      expect(serviceDay(d, '2026-12-20T08:30')).toBe('2026-12-19');
      expect(serviceDay(d, '2026-12-20T09:00')).toBe('2026-12-20');
    });
  });
});
