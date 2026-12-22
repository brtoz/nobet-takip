'use no memo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Platform } from 'react-native';
import { requestWidgetUpdate, type WidgetTaskHandler } from 'react-native-android-widget';
import type { AppData } from '@/types';
import { syncLiveShift } from '@/lib/liveSync';
import type { WeatherNow } from '@/lib/weather';
import { displayable, freshWeatherForWidget, readWeatherCache } from '@/lib/weatherCache';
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

function render(data: AppData | null, weather: WeatherNow | null = null) {
  const model = data?.settings.onboardingDone || data?.pattern ? buildWidgetModel(data, new Date(), weather) : null;
  return <ShiftWidget model={model} />;
}

/** Widget eklendiğinde, periyodik güncellemede ve boyut değişiminde çalışır (uygulama kapalıyken de). */
export const widgetTaskHandler: WidgetTaskHandler = async ({ widgetAction, renderWidget }) => {
  if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return;
  const data = await readData();
  const weather = data?.settings.weatherEnabled ? await freshWeatherForWidget() : null;
  renderWidget(render(data, weather));
  // Periyodik güncellemede canlı bildirim listesini de ileri sarar (uygulama açılmasa bile)
  if (data && widgetAction !== 'WIDGET_RESIZED') await syncLiveShift(data);
};

/** Uygulama içinden veri değişince widget'ı hemen yeniler. */
export function updateWidget(data: AppData): void {
  if (Platform.OS !== 'android') return;
  requestWidgetUpdate({
    widgetName: WIDGET_NAME,
    renderWidget: async () => render(data, data.settings.weatherEnabled ? displayable(await readWeatherCache()) : null),
  }).catch((e) => console.warn('[NöbetTakip] Widget güncellenemedi:', e instanceof Error ? e.message : e));
}
