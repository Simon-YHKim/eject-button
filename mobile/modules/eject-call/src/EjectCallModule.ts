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
  RingtoneSource,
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
  /** iOS: answers a call that rings in the app. */
  answer(): void;
  /** Ends whatever is running: armed trigger, countdown or call. */
  cancel(): void;

  /** While true, volume keys emit `onVolumeStep` instead of changing the volume. */
  setVolumeRecording(enabled: boolean): void;

  getPermission(permission: Permission): PermissionStatus;
  /** Shows the system prompt or opens the matching settings page. */
  requestPermission(permission: Permission): Promise<PermissionStatus>;

  getSettings(): Settings;
  updateSettings(patch: Partial<Settings>): void;

  /**
   * Opens the photo picker of the system and copies the picture, for `Settings.callPhoto`. `null` if
   * the user chose none. Fails if this phone cannot read the picture. If Android closes the app
   * behind the picker, the choice is lost. On iOS the copy is already dark enough for white text.
   */
  pickCallPhoto(): Promise<string | null>;

  /**
   * Lets the user choose a sound outside the app. Songs and files are copied, and a new copy
   * replaces the last one. `null` if the user changed nothing. Fails if this phone cannot play the
   * sound, and with the code `ERR_NO_MUSIC_ACCESS` if the user does not let the app see the songs.
   */
  pickRingtone(
    source: RingtoneSource,
  ): Promise<Pick<Settings, 'ringtone' | 'ringtoneSound'> | null>;
  /** The name of a sound from `pickRingtone`. `null` if it is gone. */
  getRingtoneName(sound: string): string | null;
  /** Plays a sound for the settings, `null` for the default. */
  playRingtone(sound: string | null): void;
  stopRingtone(): void;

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
