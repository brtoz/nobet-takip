import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class CanliGorevModule extends NativeModule<{}> {
  supportsLiveUpdates(): boolean;
  canPostPromoted(): boolean;
  setSchedule(itemsJson: string): Promise<void>;
  clear(): Promise<void>;
  setReminders(itemsJson: string, exact: boolean): Promise<number>;
  showReminder(itemJson: string): void;
  vibrate(durationMs: number, amplitude: number): boolean;
  openSettings(): void;
}

/** Yalnızca Android'de bulunur; diğer platformlarda null. */
export default requireOptionalNativeModule<CanliGorevModule>('CanliGorev');
