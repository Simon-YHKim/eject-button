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

/**
 * `system` = the phone's own call screen: CallKit on iOS, the phone app on
 * Android. iOS uses CallKit only when the app is not active. On Android it needs the
 * `callingAccount` permission; without it native code falls back to `auto`.
 * We draw the others: `oneui` as Samsung does on this Android version, `pixel`
 * and `pixelTap` as Google does with a slider or with two buttons. `auto` picks
 * one for the phone app that is installed.
 */
export type CallStyle = 'auto' | 'system' | 'oneui' | 'pixel' | 'pixelTap';

export type CallState = {
  phase: Phase;
  /** iOS only: the app shows this call itself. */
  inApp?: boolean;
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
  hide: string;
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
  /** Number of a caller from the phone's contacts, so that the phone app can find the name. */
  contactNumber: string | null;
  style: CallStyle;
  delaySeconds: number;
  ringtone: boolean;
  ringtoneSound: string | null;
  vibration: boolean;
  /** Pattern for the `volume` trigger, 2 to 5 steps. Empty = not set. */
  volumePattern: VolumeStep[];
  /** Android: the phone app shows it next to a call in the `system` style. Must not reveal the app. */
  accountName: string;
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
 * Only `overlay` can block a call, and only one that we draw ourselves. The
 * others make calls more reliable and must be offered, never required.
 * `callingAccount` is the switch that lets the phone app show our calls.
 */
export type Permission =
  'overlay' | 'callingAccount' | 'notifications' | 'battery' | 'phoneState' | 'alarm';
/**
 * `undetermined`: iOS has not asked yet. After that, only its Settings app can change the answer.
 * `unavailable`: this platform or OS version has no such permission.
 */
export type PermissionStatus = 'granted' | 'denied' | 'undetermined' | 'unavailable';

export type Capabilities = {
  callStyles: CallStyle[];
  /** What `auto` means on this phone. */
  autoStyle: CallStyle;
  backgroundTriggers: BackgroundTrigger[];
  disguises: Disguise[];
  /** Longest delay in seconds that still ends in a real-looking call screen. */
  maxCallDelaySeconds: number;
  /** Names of the sounds that the app brings. */
  ringtones: string[];
  /** Where the user can take other sounds from, with `pickRingtone`. */
  ringtoneSources: RingtoneSource[];
};

/** `phone`: the ringtones of the phone. `music`: the songs in the Music app of iOS. */
export type RingtoneSource = 'phone' | 'music' | 'file';

export type Disguise = 'none' | 'calculator' | 'memo' | 'weather' | 'clock';

export type CustomCaller = {
  id: string;
  name: string;
  /** Phone number or relation. Empty = the localized word for "Mobile". */
  label: string;
  /** `label` is the number of someone in the phone's contacts. */
  fromContacts: boolean;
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
  /**
   * `null` = the ringtone of the phone on Android, and a sound of the app on iOS. Else one of
   * `Capabilities.ringtones` or an address from `pickRingtone`.
   */
  ringtoneSound: string | null;
  vibration: boolean;
  callStyle: CallStyle;
  /**
   * Path of the picture behind a call that we draw, from `pickCallPhoto`. `null` = the background
   * of the style. No app may read the one that is set in the phone app. A call that is waiting
   * takes the picture that is set when it rings.
   */
  callPhoto: string | null;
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
  photo: string | null;
  phase: 'ringing' | 'inCall';
  strings: CallStrings;
};
