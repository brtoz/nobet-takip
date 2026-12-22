import { describe, expect, test } from '@jest/globals';
import { createDefaultData } from '../defaults';
import { buildLiveItems } from '../liveShift';
import { planNotifications } from '../notifications';

const base = () => {
  const d = createDefaultData();
  d.pattern = { enabled: true, startDate: '2026-12-13', sequence: ['NOBET', 'ISTIRAHAT', 'MESAI'] };
  d.duties = [
    { id: 'a', kind: 'YKN', start: '2026-12-14T13:00', end: '2026-12-14T15:00', createdAt: '' },
    { id: 'eski', kind: 'DEVRIYE', start: '2026-12-01T10:00', end: '2026-12-01T12:00', createdAt: '' },
  ];
  return d;
};
const now = new Date(2026, 11, 13, 9, 0);

describe('canlı bildirim listesi', () => {
  test('devam eden nöbet, görev ve mesai var; istirahat ve geçmiş görev yok', () => {
    const items = buildLiveItems(base(), now);
    expect(items[0].id).toBe('v-2026-12-13');
    expect(items[0].startMs).toBeLessThanOrEqual(now.getTime());
    expect(items.some((i) => i.id === 'g-a' && i.label === 'YKN')).toBe(true);
    expect(items.some((i) => i.id === 'g-eski')).toBe(false);
    expect(items.some((i) => i.id === 'v-2026-12-14')).toBe(false); // istirahat
    expect(items.length).toBeLessThanOrEqual(200);
  });

  test('ayar kapalıysa boş', () => {
    const d = base();
    d.settings.notifications.liveNotification = false;
    expect(buildLiveItems(d, now)).toEqual([]);
  });
});

describe('görev hatırlatmaları', () => {
  test('görev başlamadan dutyMinutes önce', () => {
    const plan = planNotifications(base(), now);
    expect(plan.find((p) => p.id === 'gorev-a')?.at).toEqual(new Date(2026, 11, 14, 12, 30));
    const d = base();
    d.settings.notifications.dutyBefore = false;
    expect(planNotifications(d, now).some((p) => p.id.startsWith('gorev'))).toBe(false);
  });
});
