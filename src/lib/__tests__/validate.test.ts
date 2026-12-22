import { describe, expect, test } from '@jest/globals';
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
    expect(d.settings.theme).toBe('jandarma');
    expect(d.settings.shiftTimes.NOBET).toEqual({ start: '08:00', end: '08:00' });
    expect(d.settings.shiftTimes.MESAI).toEqual({ start: '09:00', end: '18:00' });
    expect(Object.keys(d.overrides).sort()).toEqual(['2026-12-01', '2026-12-03']);
    expect(d.pattern?.sequence).toEqual(['NOBET', 'MESAI']);
    expect(d.reminders).toHaveLength(1);
  });

  test('eski sürümlerden kalan rütbe, not ve kişi rehberi atılır', () => {
    const d = normalizeAppData({
      schemaVersion: 1,
      settings: { userName: 'Kartal', rank: 'Üsteğmen' },
      overrides: {
        '2026-12-01': {
          kind: 'shift',
          entry: { id: 'a', type: 'NOBET', start: '08:00', end: '08:00', note: 'X karakolu, kuzey devriye' },
        },
      },
      contacts: [{ id: 'c', name: 'Komutan', role: 'Bölük Komutanı', phone: '0555 111 22 33' }],
    }) as unknown as Record<string, unknown>;
    const json = JSON.stringify(d);
    expect(json).not.toContain('Üsteğmen');
    expect(json).not.toContain('karakolu');
    expect(json).not.toContain('0555');
    expect('contacts' in d).toBe(false);
    expect((d.settings as Record<string, unknown>).screenProtection).toBe(true);
  });

  test('kurulum ve hava durumu alanları: eski veride takvim varsa kurulum tamamlanmış sayılır', () => {
    const withPattern = normalizeAppData({
      schemaVersion: 1,
      settings: { theme: 'gunduz' },
      pattern: { enabled: true, startDate: '2026-01-01', sequence: ['NOBET', 'GECE', 'XX'], systemId: '24-48' },
    });
    expect(withPattern.settings.onboardingDone).toBe(true);
    expect(withPattern.settings.weatherEnabled).toBe(false);
    expect(withPattern.settings.theme).toBe('gunduz');
    expect(withPattern.pattern?.sequence).toEqual(['NOBET', 'GECE']);
    expect(withPattern.pattern?.systemId).toBe('24-48');
    expect(normalizeAppData({ schemaVersion: 1 }).settings.onboardingDone).toBe(false);
    expect(normalizeAppData({ schemaVersion: 1, settings: { onboardingDone: true } }).settings.onboardingDone).toBe(
      true,
    );
  });

  test('geçersiz/yeni sürüm veri hata verir', () => {
    expect(() => normalizeAppData(null)).toThrow(DataValidationError);
    expect(() => normalizeAppData({})).toThrow(DataValidationError);
    expect(() => normalizeAppData({ schemaVersion: SCHEMA_VERSION + 1 })).toThrow(/daha yeni/);
  });

  test('internet erişimi kapalıyken hava durumu açık kalamaz', () => {
    const d = normalizeAppData({ schemaVersion: 1, settings: { weatherEnabled: true, offlineMode: true } });
    expect(d.settings.offlineMode).toBe(true);
    expect(d.settings.weatherEnabled).toBe(false);
    expect(normalizeAppData({ schemaVersion: 1, settings: { weatherEnabled: true } }).settings.weatherEnabled).toBe(
      true,
    );
  });

  test('erteleme süresi yalnızca izin verilen değerleri alır', () => {
    const ok = normalizeAppData({ schemaVersion: 1, settings: { notifications: { snoozeMinutes: 15 } } });
    expect(ok.settings.notifications.snoozeMinutes).toBe(15);
    const bad = normalizeAppData({ schemaVersion: 1, settings: { notifications: { snoozeMinutes: 7 } } });
    expect(bad.settings.notifications.snoozeMinutes).toBe(10);
  });

  test('puantaj düzeltmesi ve uzun hatırlatma başlığı korunur', () => {
    const d = normalizeAppData({
      schemaVersion: 1,
      puantajAdjust: { '2026-12-15': 2, bozuk: 3, '2026-11-15': 'x', '2026-10-15': 999 },
      reminders: [{ id: 'r', title: 'a'.repeat(80), at: '2027-01-01T10:00:00.000Z', enabled: true }],
    });
    expect(d.puantajAdjust).toEqual({ '2026-12-15': 2 });
    expect(d.reminders[0].title).toHaveLength(80);
  });
});
