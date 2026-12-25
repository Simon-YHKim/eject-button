import { NativeModule, requireNativeModule } from 'expo';

import type {
  BackgroundTrigger,
  CallProfile,
  CallState,
  Capabilities,
  Disguise,
  EjectCallEvents,
  HistoryEntry,
  Permission,
  PermissionStatus,
  Settings,
  StartResult,
} from './types';

declare class EjectCallModule extends NativeModule<EjectCallEvents> {
  getState(): CallState;
  getCapabilities(): Capabilities;

  /** Persists the profile. Has no effect on a call that is already running. */
  setProfile(profile: CallProfile): void;
  /** Rings after `profile.delaySeconds` (0 = now). */
  startCall(): Promise<StartResult>;
  arm(trigger: BackgroundTrigger): Promise<StartResult>;
  /** Ends whatever is running: armed trigger, countdown or call. */
  cancel(): void;

  /** While true, volume keys emit `onVolumeStep` instead of changing the volume. */
  setVolumeRecording(enabled: boolean): void;

  getPermission(permission: Permission): PermissionStatus;
  /** Shows the system prompt or opens the matching settings page. */
  requestPermission(permission: Permission): Promise<PermissionStatus>;

  getSettings(): Settings;
  updateSettings(patch: Partial<Settings>): void;

  getHistory(): HistoryEntry[];
  clearHistory(): void;

  getDisguise(): Disguise;
  setDisguise(disguise: Disguise): Promise<void>;

  /** Off until the user has agreed. Also stops what native code collects by itself. */
  setAnalyticsEnabled(enabled: boolean): void;
  /** Never pass names or phone numbers. */
  logEvent(name: string, params: Record<string, string | number | boolean>): void;
}

export default requireNativeModule<EjectCallModule>('EjectCall');
