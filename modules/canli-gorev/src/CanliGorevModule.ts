import { NativeModule, requireOptionalNativeModule } from 'expo';

declare class CanliGorevModule extends NativeModule<{}> {
  supportsLiveUpdates(): boolean;
  canPostPromoted(): boolean;
  setSchedule(itemsJson: string): Promise<void>;
  clear(): Promise<void>;
  openSettings(): void;
}

/** Yalnızca Android'de bulunur; diğer platformlarda null. */
export default requireOptionalNativeModule<CanliGorevModule>('CanliGorev');
