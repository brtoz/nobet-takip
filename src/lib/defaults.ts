import type { AppData, Settings } from '@/types';

export const SCHEMA_VERSION = 1;

export const defaultSettings: Settings = {
  userName: '',
  rank: '',
  shiftTimes: {
    NOBET: { start: '08:00', end: '08:00' },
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
  },
  theme: 'gece',
  haptics: true,
};

export function createDefaultData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: structuredCloneSafe(defaultSettings),
    overrides: {},
    pattern: null,
    reminders: [],
    contacts: [],
    updatedAt: new Date().toISOString(),
  };
}

function structuredCloneSafe<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}
