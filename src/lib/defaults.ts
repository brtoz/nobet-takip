import type { AppData, Settings } from '@/types';

export const SCHEMA_VERSION = 1;

export const defaultSettings: Settings = {
  userName: '',
  shiftTimes: {
    NOBET: { start: '08:00', end: '08:00' },
    GUNDUZ: { start: '08:00', end: '20:00' },
    GECE: { start: '20:00', end: '08:00' },
    MESAI: { start: '08:00', end: '17:00' },
    ISTIRAHAT: { start: '08:00', end: '08:00' },
  },
  notifications: {
    enabled: true,
    nobetBefore: true,
    nobetMinutes: 60,
    mesaiBefore: true,
    mesaiMinutes: 30,
    istirahatStart: true,
    customReminders: true,
    dutyBefore: true,
    dutyMinutes: 30,
    exactDelivery: true,
    liveNotification: true,
    liveSeconds: false,
    style: 'standart',
    nobetStyle: 'standart',
    snoozeMinutes: 10,
  },
  theme: 'jandarma',
  screenProtection: true,
  onboardingDone: false,
  deliverySetupDone: false,
  weekend: { noMesai: true, nobetShift: true, nobetStart: '09:00' },
  weatherEnabled: false,
  offlineMode: false,
};

export function createDefaultData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: structuredCloneSafe(defaultSettings),
    overrides: {},
    pattern: null,
    reminders: [],
    duties: [],
    puantajAdjust: {},
    updatedAt: new Date().toISOString(),
  };
}

function structuredCloneSafe<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}
