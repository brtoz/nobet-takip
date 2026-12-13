import { describe, expect, test } from '@jest/globals';
import { parseBackup, serializeBackup } from '../backup';
import { createDefaultData, SCHEMA_VERSION } from '../defaults';
import { DataValidationError, normalizeAppData } from '../validate';

describe('veri doğrulama', () => {
  test('varsayılan veri kendini doğrular', () => {
    const d = createDefaultData();
    expect(normalizeAppData(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });

  test('bozuk kayıtları atlar, geçerlileri korur', () => {
    const raw = {
      schemaVersion: 1,
      settings: {
        userName: 'Ali',
        theme: 'yok',
        shiftTimes: { NOBET: { start: '25:00', end: '08:00' }, MESAI: { start: '09:00', end: '18:00' } },
      },
      overrides: {
        '2026-12-01': { kind: 'shift', entry: { id: 'a', type: 'NOBET', start: '08:00', end: '08:00' } },
        '2026-12-02': { kind: 'shift', entry: { id: 'b', type: 'BILINMEYEN', start: '08:00', end: '08:00' } },
        'tarih-degil': { kind: 'cleared' },
        '2026-12-03': { kind: 'cleared', updatedAt: 'x' },
      },
      pattern: { startDate: '2026-12-01', sequence: ['NOBET', 'X', 'MESAI'] },
      reminders: [
        { id: 'r', title: 'Test', at: '2026-12-20T10:00:00.000Z' },
        { title: '', at: 'x' },
      ],
      contacts: [{ id: 'c', name: 'Komutan', phone: '0555 111 22 33' }, { name: 'Numarasız' }],
    };
    const d = normalizeAppData(raw);
    expect(d.settings.userName).toBe('Ali');
    expect(d.settings.theme).toBe('gece');
    expect(d.settings.shiftTimes.NOBET).toEqual({ start: '08:00', end: '08:00' });
    expect(d.settings.shiftTimes.MESAI).toEqual({ start: '09:00', end: '18:00' });
    expect(Object.keys(d.overrides).sort()).toEqual(['2026-12-01', '2026-12-03']);
    expect(d.pattern?.sequence).toEqual(['NOBET', 'MESAI']);
    expect(d.reminders).toHaveLength(1);
    expect(d.contacts).toHaveLength(1);
  });

  test('geçersiz/yeni sürüm veri hata verir', () => {
    expect(() => normalizeAppData(null)).toThrow(DataValidationError);
    expect(() => normalizeAppData({})).toThrow(DataValidationError);
    expect(() => normalizeAppData({ schemaVersion: SCHEMA_VERSION + 1 })).toThrow(/daha yeni/);
  });

  test('yedek gidiş-dönüş', () => {
    const d = createDefaultData();
    d.settings.userName = 'Mehmet';
    d.pattern = { enabled: true, startDate: '2026-12-01', sequence: ['NOBET', 'ISTIRAHAT'] };
    expect(parseBackup(serializeBackup(d))).toEqual(d);
    expect(() => parseBackup('{bozuk')).toThrow(/JSON/);
    expect(() => parseBackup('{"app":"baska"}')).toThrow(/Nöbet Takip yedeği değil/);
  });
});
