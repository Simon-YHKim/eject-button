/**
 * The contract between the app (TypeScript) and the native call engine
 * (Kotlin in ../android, Swift in ../ios). Native owns the call state and all
 * persisted data, because triggers must work while JavaScript is not running.
 * Mounting, unmounting or reloading the UI must never change the call state.
 */

/** `armed` = waiting for a shake or a volume pattern. */
export type Phase = 'idle' | 'armed' | 'countdown' | 'ringing' | 'inCall';

export type BackgroundTrigger = 'shake' | 'volume';
/** `shortcut` = Siri, Shortcuts, Action button or Back Tap on iOS. */
export type Trigger = 'button' | 'shortcut' | BackgroundTrigger;

export type EndReason = 'declined' | 'hungUp' | 'missed' | 'realCall' | 'cancelled' | 'failed';

export type VolumeStep = 'UP' | 'DOWN';

/** Android call screens. `auto` picks the one that matches the phone's maker. */
export type AndroidCallStyle = 'oneui' | 'pixel' | 'hyperos' | 'coloros';
/** iOS always shows the real system call screen, so it has a single style. */
export type CallStyle = 'auto' | AndroidCallStyle | 'system';

export type CallState = {
  phase: Phase;
  trigger: Trigger | null;
  /** Epoch ms when the phone will ring. Only set in `countdown`. */
  firesAt: number | null;
  /** Epoch ms when the call was answered. Only set in `inCall`. */
  answeredAt: number | null;
};

/** Texts drawn by native code, already translated. */
export type CallStrings = {
  incomingCall: string;
  accept: string;
  decline: string;
  endCall: string;
  mute: string;
  speaker: string;
  keypad: string;
  bluetooth: string;
  record: string;
  more: string;
  hold: string;
  addCall: string;
  videoCall: string;
  callAssist: string;
  sendMessage: string;
  swipeUpToAnswer: string;
  callEnded: string;
  /** Neutral on purpose: the notification must not reveal the app. */
  notificationTitle: string;
  notificationText: string;
  overlayMissing: string;
};

/**
 * Who calls, when and how. JavaScript saves it whenever a choice changes;
 * native persists it and every trigger uses the saved copy.
 */
export type CallProfile = {
  callerId: string;
  callerName: string;
  /** Second line, e.g. a phone number. One entry is picked at random per call. */
  callerLabels: string[];
  style: CallStyle;
  delaySeconds: number;
  ringtone: boolean;
  vibration: boolean;
  /** Pattern for the `volume` trigger, 2 to 5 steps. Empty = not set. */
  volumePattern: VolumeStep[];
  strings: CallStrings;
};

export type StartResult =
  | 'ok'
  /** A call or countdown is already running. */
  | 'busy'
  /** Android: "display over other apps" is off. */
  | 'needsOverlay'
  /** `arm('volume')` without a pattern. */
  | 'needsPattern'
  /** The device or platform cannot do this. */
  | 'unsupported';

/**
 * Only `overlay` can block a call. The others make it more reliable and must
 * be offered, never required.
 */
export type Permission = 'overlay' | 'notifications' | 'battery' | 'phoneState' | 'alarm';
/** `unavailable` = this platform or OS version has no such permission. */
export type PermissionStatus = 'granted' | 'denied' | 'unavailable';

export type Capabilities = {
  callStyles: CallStyle[];
  /** What `auto` means on this phone. */
  autoStyle: CallStyle;
  backgroundTriggers: BackgroundTrigger[];
  disguises: Disguise[];
  /** Longest delay in seconds that still ends in a real-looking call screen. */
  maxCallDelaySeconds: number;
};

export type Disguise = 'none' | 'calculator' | 'memo' | 'weather' | 'clock';

export type CustomCaller = {
  id: string;
  name: string;
  /** Phone number or relation. Empty = the localized word for "Mobile". */
  label: string;
};

export type HistoryEntry = {
  id: string;
  callerName: string;
  trigger: Trigger;
  reason: EndReason;
  /** Epoch ms. `null` for entries written by the old app, which had no year. */
  at: number | null;
  /** Ready-to-show date of an old entry. */
  legacyDate: string | null;
  durationSeconds: number;
};

/**
 * Saved settings. On Android this is the SharedPreferences file of the old
 * app (`eject_prefs`), read in place, so updating users keep everything.
 */
export type Settings = {
  theme: 'light' | 'dark' | 'system';
  /** `null` = follow the device. */
  language: string | null;
  ringtone: boolean;
  vibration: boolean;
  callStyle: CallStyle;
  selectedCallerId: string | null;
  delaySeconds: number;
  /** Last custom delay, so the option can show it again. */
  customDelaySeconds: number;
  volumePattern: VolumeStep[];
  customCallers: CustomCaller[];
  hiddenPresetIds: string[];
  introSeen: boolean;
  hasShared: boolean;
  callCount: number;
  reviewRequested: boolean;
  isPremium: boolean;
  adsRemoved: boolean;
};

export type EjectCallEvents = {
  onStateChange: (state: CallState) => void;
  /** A volume key was pressed while recording a pattern. */
  onVolumeStep: (event: { step: VolumeStep }) => void;
  onHistoryChange: () => void;
};

export type CallPreviewProps = {
  style: CallStyle;
  callerName: string;
  callerLabel: string;
  phase: 'ringing' | 'inCall';
  strings: CallStrings;
};
