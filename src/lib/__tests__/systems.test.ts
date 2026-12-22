import { describe, expect, test } from '@jest/globals';
import type { DateKey, ShiftType } from '@/types';
import { addDays } from '../date';
import { patternTypeFor } from '../schedule';
import {
  SHIFT_SYSTEMS,
  anchorStartDate,
  cycleDayLabels,
  detectSystems,
  findSystem,
  latestCycleStart,
  patternName,
} from '../systems';

const TODAY = '2026-12-13';

/** Verilen sistemi bugün `idx`. günde olacak şekilde son `days` günü işaretler. */
function marksFor(seq: ShiftType[], idx: number, days: number): Record<DateKey, ShiftType> {
  const n = seq.length;
  const out: Record<DateKey, ShiftType> = {};
  for (let i = 0; i < days; i++) out[addDays(TODAY, -i)] = seq[(((idx - i) % n) + n) % n];
  return out;
}

describe('hazır sistemler', () => {
  test('kimlikler benzersiz', () => {
    expect(new Set(SHIFT_SYSTEMS.map((s) => s.id)).size).toBe(SHIFT_SYSTEMS.length);
  });

  test('başlangıç tarihi seçilen günü doğru sıraya oturtur ve geçmişi de doldurur', () => {
    const sys = findSystem('n-i-m')!;
    // 13 Aralık döngünün 2. günü (İstirahat) seçildi
    const start = anchorStartDate(TODAY, 1, sys.seq.length);
    const p = { enabled: true, startDate: start, sequence: sys.seq };
    expect(patternTypeFor(p, TODAY)).toBe('ISTIRAHAT');
    expect(patternTypeFor(p, addDays(TODAY, 1))).toBe('MESAI');
    expect(patternTypeFor(p, addDays(TODAY, -1))).toBe('NOBET');
    expect(patternTypeFor(p, addDays(TODAY, -300))).not.toBeNull();
    expect(start < addDays(TODAY, -365)).toBe(true);
  });

  test('latestCycleStart bugüne en yakın döngü başını verir', () => {
    const start = anchorStartDate(TODAY, 2, 3);
    const latest = latestCycleStart(start, 3, TODAY);
    expect(latest).toBe(addDays(TODAY, -2));
    expect(latestCycleStart('2027-01-05', 3, TODAY)).toBe('2027-01-05');
  });

  test('gün etiketleri tekrar eden türleri numaralar', () => {
    expect(cycleDayLabels(['NOBET', 'ISTIRAHAT', 'ISTIRAHAT'])).toEqual([
      'Nöbet',
      'İstirahat (1. gün)',
      'İstirahat (2. gün)',
    ]);
  });

  test('sistem adı', () => {
    expect(patternName(null)).toBe('Tanımlı değil');
    expect(patternName({ enabled: true, startDate: TODAY, sequence: ['NOBET'], systemId: '24-48' })).toBe('24/48');
    expect(patternName({ enabled: true, startDate: TODAY, sequence: ['NOBET', 'MESAI'] })).toBe('Özel döngü (2 gün)');
  });
});

describe('sistemimi bul', () => {
  test('yeterli işaretle 2 Gündüz 2 Gece 2 İstirahat tek sonuç olarak bulunur', () => {
    const seq = findSystem('2g-2gc-2i')!.seq;
    const res = detectSystems(marksFor(seq, 3, 6), TODAY);
    expect(res).toHaveLength(1);
    expect(res[0].system.id).toBe('2g-2gc-2i');
    expect(res[0].todayIndex).toBe(3);
  });

  test('her hazır sistem kendi işaretlerinden bulunur', () => {
    for (const sys of SHIFT_SYSTEMS) {
      for (let idx = 0; idx < sys.seq.length; idx++) {
        const res = detectSystems(marksFor(sys.seq, idx, sys.seq.length * 2), TODAY);
        expect(res.some((m) => m.system.id === sys.id && m.todayIndex === idx)).toBe(true);
      }
    }
  });

  test('aralıklı (ardışık olmayan) işaretlerle de çalışır', () => {
    const seq = findSystem('24-48')!.seq;
    const all = marksFor(seq, 0, 12);
    const sparse = Object.fromEntries(Object.entries(all).filter((_, i) => i % 2 === 0));
    expect(detectSystems(sparse, TODAY).some((m) => m.system.id === '24-48' && m.todayIndex === 0)).toBe(true);
  });

  test('uyumsuz işaretlerde sonuç yok', () => {
    const marks: Record<DateKey, ShiftType> = {
      [TODAY]: 'NOBET',
      [addDays(TODAY, -1)]: 'NOBET',
      [addDays(TODAY, -2)]: 'GECE',
    };
    expect(detectSystems(marks, TODAY)).toEqual([]);
    expect(detectSystems({}, TODAY)).toEqual([]);
  });
});

describe('hafta sonu mesai kuralıyla sistem bulma', () => {
  test('hafta sonuna denk gelen mesai istirahat işaretlense de N-İ-M bulunur', () => {
    // 2026-12-19 cumartesi = mesai günü (istirahat sayılır)
    const marks = {
      '2026-12-17': 'NOBET',
      '2026-12-18': 'ISTIRAHAT',
      '2026-12-19': 'ISTIRAHAT',
      '2026-12-20': 'NOBET',
      '2026-12-21': 'ISTIRAHAT',
      '2026-12-22': 'MESAI',
    } as const;
    const seq = (m: ReturnType<typeof detectSystems>) => m[0]?.system.seq.join('-');
    expect(detectSystems(marks, '2026-12-22')).toEqual([]);
    expect(seq(detectSystems(marks, '2026-12-22', true))).toBe('NOBET-ISTIRAHAT-MESAI');
  });
  test('birebir uyan sistem önce gelir', () => {
    const marks = { '2026-12-17': 'NOBET', '2026-12-18': 'ISTIRAHAT', '2026-12-19': 'ISTIRAHAT' } as const;
    expect(detectSystems(marks, '2026-12-19', true)[0].system.seq.join('-')).toBe('NOBET-ISTIRAHAT-ISTIRAHAT');
  });
});
