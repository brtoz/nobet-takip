import { describe, expect, test } from '@jest/globals';
import { createDefaultData } from '../defaults';
import { planNotifications } from '../notifications';

describe('bildirim planı', () => {
  const base = () => {
    const d = createDefaultData();
    d.settings.weekend = { noMesai: false, nobetShift: false, nobetStart: '09:00' }; // hafta sonu kuralı ayrı test edilir
    d.pattern = { enabled: true, startDate: '2026-12-13', sequence: ['NOBET', 'ISTIRAHAT', 'MESAI'] };
    return d;
  };
  const now = new Date(2026, 11, 13, 6, 0);

  test('nöbet/mesai öncesi ve istirahat başlangıcı planlanır', () => {
    const plan = planNotifications(base(), now);
    const first = plan[0];
    expect(first.id).toBe('nobet-2026-12-13');
    expect(first.at).toEqual(new Date(2026, 11, 13, 7, 0)); // 60 dk önce
    expect(plan.find((p) => p.id === 'istirahat-2026-12-14')?.at).toEqual(new Date(2026, 11, 14, 8, 0));
    expect(plan.find((p) => p.id === 'mesai-2026-12-15')?.at).toEqual(new Date(2026, 11, 15, 7, 30));
    expect(plan.every((p) => p.at.getTime() > now.getTime())).toBe(true);
    expect(plan.length).toBeLessThanOrEqual(60);
  });

  test('geçmiş zamanlar atlanır', () => {
    const plan = planNotifications(base(), new Date(2026, 11, 13, 7, 30));
    expect(plan.find((p) => p.id === 'nobet-2026-12-13')).toBeUndefined();
  });

  test('ayarlar kapatılınca plan boş/ilgili tür yok', () => {
    const d = base();
    d.settings.notifications.enabled = false;
    expect(planNotifications(d, now)).toEqual([]);
    const d2 = base();
    d2.settings.notifications.nobetBefore = false;
    expect(planNotifications(d2, now).some((p) => p.id.startsWith('nobet'))).toBe(false);
  });

  test('özel hatırlatmalar', () => {
    const d = base();
    d.reminders = [
      { id: 'a', title: 'Eğitim', at: new Date(2026, 11, 13, 9, 0).toISOString(), enabled: true },
      { id: 'b', title: 'Kapalı', at: new Date(2026, 11, 13, 9, 0).toISOString(), enabled: false },
    ];
    const plan = planNotifications(d, now);
    expect(plan.some((p) => p.id === 'ozel-a')).toBe(true);
    expect(plan.some((p) => p.id === 'ozel-b')).toBe(false);
  });
});

describe('bildirim tarzları', () => {
  test('başlıklar kısa ve emojisiz (akıllı saat/bileklik), tür ve tarz atanır', () => {
    const d = createDefaultData();
    d.pattern = { enabled: true, startDate: '2026-12-14', sequence: ['NOBET', 'ISTIRAHAT', 'MESAI'] };
    d.settings.notifications.nobetStyle = 'alarm';
    const plan = planNotifications(d, new Date(2026, 11, 13, 6, 0));
    const nobet = plan.find((p) => p.id === 'nobet-2026-12-14')!;
    expect(nobet).toMatchObject({ title: 'Nöbet 1 saat sonra', kind: 'nobet', style: 'alarm', badge: 'N' });
    expect(nobet.body).toBe('Nöbet 08:00–08:00 (24 saat)');
    expect(plan.find((p) => p.id === 'mesai-2026-12-16')).toMatchObject({ kind: 'mesai', style: 'standart' });
    // Emoji ve sembol yok; başlık bileklik ekranına sığacak uzunlukta
    for (const p of plan) {
      expect(p.title).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(p.title.length).toBeLessThanOrEqual(32);
    }
  });
});
