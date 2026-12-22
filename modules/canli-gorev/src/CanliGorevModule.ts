import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class CanliGorevModule extends NativeModule<{}> {
  supportsLiveUpdates(): boolean;
  canPostPromoted(): boolean;
  setSchedule(itemsJson: string): Promise<void>;
  clear(): Promise<void>;
  setReminders(itemsJson: string, exact: boolean, validIds: string[]): Promise<number>;
  showReminder(itemJson: string): void;
  openSettings(): void;
  batteryUnrestricted(): boolean;
}

/** Yalnızca Android'de bulunur; diğer platformlarda null. */
export default requireOptionalNativeModule<CanliGorevModule>('CanliGorev');
