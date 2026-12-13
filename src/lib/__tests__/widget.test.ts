import { describe, expect, test } from '@jest/globals';
import { createDefaultData } from '../defaults';
import { anchorStartDate, findSystem } from '../systems';
import { buildWidgetModel } from '../../widget/model';

function dataWith(systemId: string, todayIndex: number) {
  const d = createDefaultData();
  d.settings.weekend = { noMesai: false, nobetShift: false, nobetStart: '09:00' }; // hafta sonu kuralı ayrı test edilir
  const sys = findSystem(systemId)!;
  d.pattern = {
    enabled: true,
    startDate: anchorStartDate('2026-12-13', todayIndex, sys.seq.length),
    sequence: [...sys.seq],
    systemId,
  };
  d.settings.onboardingDone = true;
  return d;
}

describe('widget modeli', () => {
  test('bugün, yarın ve 7 günlük şerit', () => {
    const m = buildWidgetModel(dataWith('n-i-m', 0), new Date(2026, 11, 13, 14, 0));
    expect(m.dateLabel).toBe('13 Ara Paz');
    expect(m.systemName).toBe('Nöbet – İstirahat – Mesai');
    expect(m.today).toEqual({ type: 'NOBET', range: '08:00 – 08:00', ongoing: true });
    expect(m.tomorrow).toBe('ISTIRAHAT');
    expect(m.week.map((d) => d.type)).toEqual(['NOBET', 'ISTIRAHAT', 'MESAI', 'NOBET', 'ISTIRAHAT', 'MESAI', 'NOBET']);
    expect(m.week[1]).toMatchObject({ weekday: 'Pzt', day: 14 });
  });

  test('sabah dünden taşan nöbet hâlâ gösterilir', () => {
    // 13 Aralık nöbet, 14 Aralık 07:00 → nöbet sürüyor
    const m = buildWidgetModel(dataWith('n-i-m', 0), new Date(2026, 11, 14, 7, 0));
    expect(m.today?.type).toBe('NOBET');
    expect(m.today?.ongoing).toBe(true);
    // 09:00'da istirahat
    const later = buildWidgetModel(dataWith('n-i-m', 0), new Date(2026, 11, 14, 9, 0));
    expect(later.today).toMatchObject({ type: 'ISTIRAHAT', range: 'Dinlenme günü' });
  });

  test('görev yoksa boş', () => {
    const m = buildWidgetModel(createDefaultData(), new Date(2026, 11, 13, 14, 0));
    expect(m.today).toBeNull();
    expect(m.week.every((d) => d.type === null)).toBe(true);
  });
});
