import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { AppData, CustomReminder, DateKey, Duty, RotationPattern, Settings, ShiftType, TimeString } from '@/types';
import { createDefaultData } from '@/lib/defaults';
import { showAlert } from '@/lib/dialog';
import { createId } from '@/lib/id';
import { rescheduleAll } from '@/lib/notifications';
import { patternTypeFor } from '@/lib/schedule';
import { clearData, loadData, saveData } from '@/lib/storage';
import { updateWidget } from '@/widget';

export interface ShiftInput {
  type: ShiftType;
  start: TimeString;
  end: TimeString;
}

type Action =
  | { type: 'hydrate'; data: AppData }
  | { type: 'setShift'; date: DateKey; input: ShiftInput }
  | { type: 'setShiftRange'; dates: DateKey[]; input: ShiftInput }
  | { type: 'deleteShift'; date: DateKey }
  | { type: 'setPattern'; pattern: RotationPattern | null }
  | { type: 'updateSettings'; patch: Partial<Settings> }
  | { type: 'upsertReminder'; reminder: CustomReminder }
  | { type: 'deleteReminder'; id: string }
  | { type: 'addDuties'; duties: Duty[] }
  | { type: 'deleteDuty'; id: string }
  | { type: 'setPuantajAdjust'; period: DateKey; value: number }
  | { type: 'replace'; data: AppData };

function touch(data: AppData): AppData {
  return { ...data, updatedAt: new Date().toISOString() };
}

function applyShift(overrides: AppData['overrides'], date: DateKey, input: ShiftInput): AppData['overrides'] {
  const now = new Date().toISOString();
  const prev = overrides[date];
  const prevEntry = prev?.kind === 'shift' ? prev.entry : undefined;
  return {
    ...overrides,
    [date]: {
      kind: 'shift',
      entry: {
        id: prevEntry?.id ?? createId('e'),
        date,
        type: input.type,
        start: input.start,
        end: input.end,
        createdAt: prevEntry?.createdAt ?? now,
        updatedAt: now,
      },
    },
  };
}

function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'hydrate':
    case 'replace':
      return action.data;
    case 'setShift':
      return touch({ ...state, overrides: applyShift(state.overrides, action.date, action.input) });
    case 'setShiftRange': {
      let overrides = state.overrides;
      for (const d of action.dates) overrides = applyShift(overrides, d, action.input);
      return touch({ ...state, overrides });
    }
    case 'deleteShift': {
      const overrides = { ...state.overrides };
      if (patternTypeFor(state.pattern, action.date)) {
        // Düzen bu güne görev üretiyor: silmeyi kalıcı kılmak için "temizlendi" işareti koy
        overrides[action.date] = { kind: 'cleared', updatedAt: new Date().toISOString() };
      } else {
        delete overrides[action.date];
      }
      return touch({ ...state, overrides });
    }
    case 'setPattern':
      return touch({ ...state, pattern: action.pattern });
    case 'updateSettings':
      return touch({ ...state, settings: { ...state.settings, ...action.patch } });
    case 'upsertReminder': {
      const others = state.reminders.filter((r) => r.id !== action.reminder.id);
      const reminders = [...others, action.reminder].sort((a, b) => a.at.localeCompare(b.at));
      return touch({ ...state, reminders });
    }
    case 'deleteReminder':
      return touch({ ...state, reminders: state.reminders.filter((r) => r.id !== action.id) });
    case 'addDuties': {
      // Aynı tür ve saatteki görev tekrar eklenmez; 13 aydan eski görevler temizlenir (puantaj geçmişi için)
      const cutoff = new Date(Date.now() - 400 * 86400000).toISOString().slice(0, 16);
      const key = (d: Duty) => `${d.kind}|${d.start}|${d.end}`;
      const seen = new Set(state.duties.map(key));
      const fresh = action.duties.filter((d) => !seen.has(key(d)));
      const duties = [...state.duties, ...fresh]
        .filter((d) => d.end >= cutoff)
        .sort((a, b) => a.start.localeCompare(b.start));
      return touch({ ...state, duties });
    }
    case 'deleteDuty':
      return touch({ ...state, duties: state.duties.filter((d) => d.id !== action.id) });
    case 'setPuantajAdjust': {
      const puantajAdjust = { ...state.puantajAdjust };
      if (action.value === 0) delete puantajAdjust[action.period];
      else puantajAdjust[action.period] = action.value;
      return touch({ ...state, puantajAdjust });
    }
    default:
      return state;
  }
}

export interface AppStore {
  data: AppData;
  ready: boolean;
  /** Kayıtlı veri okunamadı: hiçbir şey kaydedilmez, eski veri korunur */
  loadFailed: string | null;
  retryLoad: () => void;
  setShift: (date: DateKey, input: ShiftInput) => void;
  setShiftRange: (dates: DateKey[], input: ShiftInput) => void;
  deleteShift: (date: DateKey) => void;
  /** O günün düzen dışı değişikliğini kaldırıp tekrarlayan düzene döndürür. */
  restorePatternDay: (date: DateKey) => void;
  setPattern: (pattern: RotationPattern | null) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  upsertReminder: (reminder: CustomReminder) => void;
  deleteReminder: (id: string) => void;
  addDuties: (duties: Duty[]) => void;
  deleteDuty: (id: string) => void;
  /** Puantaj döneminin elle düzeltmesini ayarlar (0: düzeltme yok). */
  setPuantajAdjust: (period: DateKey, value: number) => void;
  replaceData: (data: AppData) => void;
  resetData: () => Promise<void>;
  /** Bildirimleri hemen yeniden planlar; planlanan adedi döner. */
  rescheduleNow: () => Promise<number>;
}

const Ctx = createContext<AppStore | null>(null);

function reportError(title: string, e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  console.error(`[NöbetTakip] ${title}:`, e);
  showAlert(title, msg);
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, createDefaultData);
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const dataRef = useRef(data);
  // Zamanlayıcı ve olay işleyicileri en güncel veriyi okusun diye
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Açılışta yükle
  useEffect(() => {
    let alive = true;
    loadData()
      .then(({ data: loaded, warning }) => {
        if (!alive) return;
        dispatch({ type: 'hydrate', data: loaded });
        setLoadFailed(null);
        setReady(true);
        if (warning) showAlert('Veri uyarısı', warning);
      })
      .catch((e) => {
        // Okuma geçici olarak başarısız olabilir: varsayılanları kaydedip gerçek veriyi ezme
        console.error('[NöbetTakip] Veriler yüklenemedi:', e);
        if (alive) setLoadFailed(e instanceof Error ? e.message : String(e));
      });
    return () => {
      alive = false;
    };
  }, [attempt]);
  const retryLoad = useCallback(() => setAttempt((n) => n + 1), []);

  // Değişiklikleri kaydet (kısa gecikmeyle toplu yazım)
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      saveData(data)
        .then(() => updateWidget(data))
        .catch((e) => reportError('Veriler kaydedilemedi', e));
    }, 250);
    return () => clearTimeout(t);
  }, [data, ready]);

  // Bildirimleri yalnızca takvimi etkileyen veriler değişince planla
  const scheduleKey = useMemo(
    () =>
      JSON.stringify([
        data.overrides,
        data.pattern,
        data.reminders,
        data.duties,
        data.settings.shiftTimes,
        data.settings.notifications,
        data.settings.weatherEnabled,
        data.settings.weekend,
      ]),
    [
      data.overrides,
      data.pattern,
      data.reminders,
      data.duties,
      data.settings.shiftTimes,
      data.settings.notifications,
      data.settings.weatherEnabled,
      data.settings.weekend,
    ],
  );
  const lastScheduled = useRef(0);
  const lastZone = useRef(new Date().getTimezoneOffset());
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      lastScheduled.current = Date.now();
      rescheduleAll(dataRef.current).catch((e) => reportError('Bildirimler planlanamadı', e));
    }, 1200);
    return () => clearTimeout(t);
  }, [scheduleKey, ready]);
  // Uygulama öne geldiğinde hava tahmini eskidiyse bildirim metinlerini tazele (en fazla 3 saatte bir)
  useEffect(() => {
    if (!ready) return;
    const sub = AppState.addEventListener('change', (st) => {
      const zone = new Date().getTimezoneOffset();
      const moved = zone !== lastZone.current; // saat dilimi değişti: yerel saatler yeniden hesaplanmalı
      if (st !== 'active' || (!moved && Date.now() - lastScheduled.current < 3 * 60 * 60 * 1000)) return;
      lastZone.current = zone;
      lastScheduled.current = Date.now();
      rescheduleAll(dataRef.current).catch((e) => reportError('Bildirimler planlanamadı', e));
    });
    return () => sub.remove();
  }, [ready]);

  const setShift = useCallback((date: DateKey, input: ShiftInput) => dispatch({ type: 'setShift', date, input }), []);
  const setShiftRange = useCallback(
    (dates: DateKey[], input: ShiftInput) => dispatch({ type: 'setShiftRange', dates, input }),
    [],
  );
  const deleteShift = useCallback((date: DateKey) => dispatch({ type: 'deleteShift', date }), []);
  const restorePatternDay = useCallback((date: DateKey) => {
    const cur = dataRef.current;
    const overrides = { ...cur.overrides };
    delete overrides[date];
    dispatch({ type: 'replace', data: touch({ ...cur, overrides }) });
  }, []);
  const setPattern = useCallback((pattern: RotationPattern | null) => dispatch({ type: 'setPattern', pattern }), []);
  const updateSettings = useCallback((patch: Partial<Settings>) => dispatch({ type: 'updateSettings', patch }), []);
  const upsertReminder = useCallback((reminder: CustomReminder) => dispatch({ type: 'upsertReminder', reminder }), []);
  const deleteReminder = useCallback((id: string) => dispatch({ type: 'deleteReminder', id }), []);
  const addDuties = useCallback((duties: Duty[]) => dispatch({ type: 'addDuties', duties }), []);
  const deleteDuty = useCallback((id: string) => dispatch({ type: 'deleteDuty', id }), []);
  const setPuantajAdjust = useCallback(
    (period: DateKey, value: number) => dispatch({ type: 'setPuantajAdjust', period, value }),
    [],
  );
  const replaceData = useCallback((next: AppData) => dispatch({ type: 'replace', data: touch(next) }), []);
  const resetData = useCallback(async () => {
    await clearData();
    dispatch({ type: 'replace', data: createDefaultData() });
  }, []);
  const rescheduleNow = useCallback(() => rescheduleAll(dataRef.current), []);

  const value = useMemo<AppStore>(
    () => ({
      data,
      ready,
      loadFailed,
      retryLoad,
      setShift,
      setShiftRange,
      deleteShift,
      restorePatternDay,
      setPattern,
      updateSettings,
      upsertReminder,
      deleteReminder,
      addDuties,
      deleteDuty,
      setPuantajAdjust,
      replaceData,
      resetData,
      rescheduleNow,
    }),
    [
      data,
      ready,
      loadFailed,
      retryLoad,
      setShift,
      setShiftRange,
      deleteShift,
      restorePatternDay,
      setPattern,
      updateSettings,
      upsertReminder,
      deleteReminder,
      addDuties,
      deleteDuty,
      setPuantajAdjust,
      replaceData,
      resetData,
      rescheduleNow,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppStore(): AppStore {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppStore, AppStoreProvider içinde kullanılmalı');
  return v;
}
