import { describe, expect, test } from '@jest/globals';
import type { AppData } from '@/types';
import { createDefaultData } from '../defaults';
import {
  shiftTypesFor,
  buildOccurrence,
  buildRepeatDates,
  currentOccurrence,
  monthStats,
  nextOccurrence,
  occurrenceFor,
  occurrencesInRange,
  patternTypeFor,
  shiftDurationMinutes,
} from '../schedule';

function data(partial: Partial<AppData> = {}): AppData {
  return { ...createDefaultData(), ...partial };
}

const entry = (date: string, type: 'NOBET' | 'MESAI' | 'ISTIRAHAT', start: string, end: string) => ({
  kind: 'shift' as const,
  entry: { id: `e-${date}`, date, type, start, end, createdAt: '', updatedAt: '' },
});

describe('süre ve gece yarısı', () => {
  test('shiftDurationMinutes', () => {
    expect(shiftDurationMinutes('08:00', '17:00')).toBe(540);
    expect(shiftDurationMinutes('08:00', '08:00')).toBe(1440);
    expect(shiftDurationMinutes('20:00', '08:00')).toBe(720);
    expect(shiftDurationMinutes('23:30', '00:15')).toBe(45);
  });

  test('gece yarısını geçen görev ertesi gün biter', () => {
    const o = buildOccurrence('2026-12-31', 'NOBET', '20:00', '08:00', 'manual');
    expect(o.start).toEqual(new Date(2026, 11, 31, 20, 0));
    expect(o.end).toEqual(new Date(2027, 0, 1, 8, 0));
  });

  test('24 saatlik nöbet', () => {
    const o = buildOccurrence('2026-02-28', 'NOBET', '08:00', '08:00', 'manual');
    expect(o.end).toEqual(new Date(2026, 2, 1, 8, 0));
  });

  test('aynı gün biten görev', () => {
    const o = buildOccurrence('2026-05-04', 'MESAI', '08:00', '17:30', 'manual');
    expect(o.end).toEqual(new Date(2026, 4, 4, 17, 30));
  });
});

describe('tekrarlayan düzen', () => {
  const pattern = { enabled: true, startDate: '2026-12-01', sequence: ['NOBET', 'ISTIRAHAT', 'ISTIRAHAT'] as const };

  test('döngüsel uygulanır', () => {
    const p = { ...pattern, sequence: [...pattern.sequence] };
    expect(patternTypeFor(p, '2026-11-30')).toBeNull();
    expect(patternTypeFor(p, '2026-12-01')).toBe('NOBET');
    expect(patternTypeFor(p, '2026-12-02')).toBe('ISTIRAHAT');
    expect(patternTypeFor(p, '2026-12-04')).toBe('NOBET');
    expect(patternTypeFor(p, '2027-12-01')).toBe(['NOBET', 'ISTIRAHAT', 'ISTIRAHAT'][365 % 3]);
  });

  test('kapalı düzen ve bitiş tarihi', () => {
    expect(patternTypeFor({ ...pattern, sequence: [...pattern.sequence], enabled: false }, '2026-12-01')).toBeNull();
    const ended = { ...pattern, sequence: [...pattern.sequence], endDate: '2026-12-03' };
    expect(patternTypeFor(ended, '2026-12-03')).toBe('ISTIRAHAT');
    expect(patternTypeFor(ended, '2026-12-04')).toBeNull();
  });

  test('elle girilen görev düzeni ezer, temizlenen gün boş kalır', () => {
    const d = data({
      pattern: { ...pattern, sequence: [...pattern.sequence] },
      overrides: {
        '2026-12-02': entry('2026-12-02', 'MESAI', '09:00', '18:00'),
        '2026-12-03': { kind: 'cleared', updatedAt: '' },
      },
    });
    expect(occurrenceFor(d, '2026-12-01')?.type).toBe('NOBET');
    expect(occurrenceFor(d, '2026-12-01')?.source).toBe('pattern');
    expect(occurrenceFor(d, '2026-12-02')?.type).toBe('MESAI');
    expect(occurrenceFor(d, '2026-12-02')?.startTime).toBe('09:00');
    expect(occurrenceFor(d, '2026-12-03')).toBeNull();
  });

  test('düzen ayarlardaki vardiya saatlerini kullanır', () => {
    const d = data({ pattern: { enabled: true, startDate: '2026-12-01', sequence: ['MESAI'] } });
    d.settings.shiftTimes.MESAI = { start: '07:30', end: '16:00' };
    const o = occurrenceFor(d, '2026-12-10')!;
    expect(o.start).toEqual(new Date(2026, 11, 10, 7, 30));
    expect(o.end).toEqual(new Date(2026, 11, 10, 16, 0));
  });
});

describe('anlık durum ve sonraki görev', () => {
  const d = data({
    overrides: {
      '2026-12-12': entry('2026-12-12', 'NOBET', '08:00', '08:00'),
      '2026-12-13': entry('2026-12-13', 'ISTIRAHAT', '08:00', '08:00'),
      '2026-12-15': entry('2026-12-15', 'MESAI', '08:00', '17:00'),
    },
  });
  const list = occurrencesInRange(d, '2026-12-11', 10);

  test('dünden taşan nöbet bugün sabah hâlâ aktif', () => {
    const now = new Date(2026, 11, 13, 7, 59, 59);
    expect(currentOccurrence(list, now)?.type).toBe('NOBET');
    expect(nextOccurrence(list, now)?.type).toBe('ISTIRAHAT');
  });

  test('bitiş anında sıradaki göreve geçer', () => {
    const now = new Date(2026, 11, 13, 8, 0, 0);
    expect(currentOccurrence(list, now)?.type).toBe('ISTIRAHAT');
  });

  test('türe göre sonraki görev', () => {
    const now = new Date(2026, 11, 13, 12, 0);
    expect(nextOccurrence(list, now, 'MESAI')?.date).toBe('2026-12-15');
    expect(nextOccurrence(list, now, 'NOBET')).toBeNull();
  });

  test('boş günde aktif görev yok', () => {
    expect(currentOccurrence(list, new Date(2026, 11, 14, 12, 0))).toBeNull();
  });
});

describe('aylık istatistik', () => {
  test('sayılar, saatler ve geçen gün', () => {
    const d = data({ pattern: { enabled: true, startDate: '2026-12-01', sequence: ['NOBET', 'ISTIRAHAT', 'MESAI'] } });
    d.settings.weekend = { noMesai: false, nobetShift: false, nobetStart: '09:00' };
    const s = monthStats(d, 2026, 11, new Date(2026, 11, 13, 10));
    expect(s.totalDays).toBe(31);
    expect(s.elapsedDays).toBe(13);
    expect(s.counts).toEqual({ NOBET: 11, GUNDUZ: 0, GECE: 0, ISTIRAHAT: 10, MESAI: 10 });
    expect(s.elapsedCounts.NOBET + s.elapsedCounts.MESAI + s.elapsedCounts.ISTIRAHAT).toBe(13);
    expect(s.hours.NOBET).toBe(11 * 24);
    expect(s.hours.MESAI).toBe(10 * 9);
    expect(s.assignedDays).toBe(31);
    expect(monthStats(d, 2026, 10, new Date(2026, 11, 13)).elapsedDays).toBe(30);
    expect(monthStats(d, 2027, 0, new Date(2026, 11, 13)).elapsedDays).toBe(0);
  });
});

test('buildRepeatDates', () => {
  expect(buildRepeatDates('2026-12-30', 'none', 5)).toEqual(['2026-12-30']);
  expect(buildRepeatDates('2026-12-30', 'every2', 3)).toEqual(['2026-12-30', '2027-01-01', '2027-01-03']);
  expect(buildRepeatDates('2026-12-30', 'weekly', 2)).toEqual(['2026-12-30', '2027-01-06']);
});

describe('hafta sonu kuralları', () => {
  // 12 Aralık 2026 cumartesi, 13 Aralık pazar, 14 Aralık pazartesi
  const d = data({
    pattern: { enabled: true, startDate: '2026-12-11', sequence: ['MESAI', 'MESAI', 'NOBET', 'NOBET'] },
  });

  test('cumartesi/pazar mesai olmaz, istirahat sayılır', () => {
    expect(occurrenceFor(d, '2026-12-11')?.type).toBe('MESAI'); // cuma
    expect(occurrenceFor(d, '2026-12-12')?.type).toBe('ISTIRAHAT'); // cumartesi
  });

  test('hafta sonu nöbeti 09:00 başlar, süre aynı kalır', () => {
    const sun = occurrenceFor(d, '2026-12-13')!;
    expect([sun.type, sun.startTime, sun.endTime]).toEqual(['NOBET', '09:00', '09:00']);
    expect(sun.end.getTime() - sun.start.getTime()).toBe(24 * 3600 * 1000);
    const mon = occurrenceFor(d, '2026-12-14')!;
    expect([mon.type, mon.startTime]).toEqual(['NOBET', '08:00']); // hafta içi normal
  });

  test('ayar kapalıysa kural uygulanmaz; elle girilen gün etkilenmez', () => {
    const off = data({
      ...d,
      settings: { ...d.settings, weekend: { noMesai: false, nobetShift: false, nobetStart: '09:00' } },
    });
    expect(occurrenceFor(off, '2026-12-12')?.type).toBe('MESAI');
    expect(occurrenceFor(off, '2026-12-13')?.startTime).toBe('08:00');
    const manual = data({
      ...d,
      overrides: {
        '2026-12-12': {
          kind: 'shift',
          entry: {
            id: 'x',
            date: '2026-12-12',
            type: 'MESAI',
            start: '08:00',
            end: '17:00',
            createdAt: '',
            updatedAt: '',
          },
        },
      },
    });
    expect(occurrenceFor(manual, '2026-12-12')?.type).toBe('MESAI');
  });
});

describe('seçim ekranındaki görev türleri', () => {
  test('Gündüz ve Gece yalnızca düzende kullanılıyorsa görünür', () => {
    const base = {
      pattern: { enabled: true, startDate: '2026-12-01', sequence: ['NOBET', 'ISTIRAHAT', 'MESAI'] },
    } as Pick<AppData, 'pattern'>;
    expect(shiftTypesFor(base)).toEqual(['NOBET', 'MESAI', 'ISTIRAHAT']);
    expect(shiftTypesFor({ pattern: null })).toEqual(['NOBET', 'MESAI', 'ISTIRAHAT']);
    const twelve = {
      pattern: { enabled: true, startDate: '2026-12-01', sequence: ['GUNDUZ', 'GECE', 'ISTIRAHAT'] },
    } as Pick<AppData, 'pattern'>;
    expect(shiftTypesFor(twelve)).toEqual(['NOBET', 'GUNDUZ', 'GECE', 'MESAI', 'ISTIRAHAT']);
    // Düzenlenen gün Gündüz ise listede kalır
    expect(shiftTypesFor(base, 'GUNDUZ')).toEqual(['NOBET', 'GUNDUZ', 'MESAI', 'ISTIRAHAT']);
  });
});

describe('hafta sonu nöbeti sonrası istirahat', () => {
  test('istirahat 09:00da biten nöbetten sonra başlar', () => {
    const d = createDefaultData();
    d.pattern = { enabled: true, startDate: '2026-12-19', sequence: ['NOBET', 'ISTIRAHAT', 'MESAI'] }; // cumartesi
    const list = occurrencesInRange(d, '2026-12-19', 2);
    expect(list[1].startTime).toBe('09:00');
    expect(currentOccurrence(list, new Date(2026, 11, 20, 8, 30))?.type).toBe('NOBET');
    expect(currentOccurrence(list, new Date(2026, 11, 20, 9, 0))?.type).toBe('ISTIRAHAT');
    // Hafta içi değişmez
    expect(occurrencesInRange(d, '2026-12-22', 2)[1].startTime).toBe('08:00');
  });
});
