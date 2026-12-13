'use no memo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Platform } from 'react-native';
import { requestWidgetUpdate, type WidgetTaskHandler } from 'react-native-android-widget';
import type { AppData } from '@/types';
import { syncLiveShift } from '@/lib/liveSync';
import { STORAGE_KEY } from '@/lib/storage';
import { normalizeAppData } from '@/lib/validate';
import { buildWidgetModel } from './model';
import { ShiftWidget } from './ShiftWidget';

/** app.json → react-native-android-widget eklentisindeki ad ile aynı olmalı */
export const WIDGET_NAME = 'Vardiya';

/** Kayıtlı veriyi yalnızca okur (bozuksa widget boş görünür; veriye dokunulmaz). */
async function readData(): Promise<AppData | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? normalizeAppData(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function render(data: AppData | null) {
  const model = data?.settings.onboardingDone || data?.pattern ? buildWidgetModel(data, new Date()) : null;
  return <ShiftWidget model={model} />;
}

/** Widget eklendiğinde, periyodik güncellemede ve boyut değişiminde çalışır (uygulama kapalıyken de). */
export const widgetTaskHandler: WidgetTaskHandler = async ({ widgetAction, renderWidget }) => {
  if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return;
  const data = await readData();
  renderWidget(render(data));
  // Periyodik güncellemede canlı bildirim listesini de ileri sarar (uygulama açılmasa bile)
  if (data) await syncLiveShift(data);
};

/** Uygulama içinden veri değişince widget'ı hemen yeniler. */
export function updateWidget(data: AppData): void {
  if (Platform.OS !== 'android') return;
  requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget: () => render(data) }).catch((e) =>
    console.warn('[NöbetTakip] Widget güncellenemedi:', e instanceof Error ? e.message : e),
  );
}
