import type { CallState, Settings } from './modules/eject-call';

/** Tests run without native code. This stands in for the call engine; override per test. */
jest.mock('./modules/eject-call', () => {
  const settings: Settings = {
    theme: 'light',
    language: 'en',
    ringtone: true,
    ringtoneSound: null,
    vibration: true,
    callStyle: 'auto',
    callPhoto: null,
    selectedCallerId: null,
    delaySeconds: 0,
    customDelaySeconds: 30,
    volumePattern: [],
    customCallers: [],
    hiddenPresetIds: [],
    introSeen: true,
    hasShared: false,
    callCount: 0,
    reviewRequested: false,
    isPremium: false,
    adsRemoved: false,
  };
  let saved = settings;
  const idle: CallState = { phase: 'idle', trigger: null, firesAt: null, answeredAt: null };
  return {
    CallPreview: 'CallPreview',
    EjectCall: {
      addListener: jest.fn(() => ({ remove: jest.fn() })),
      getState: jest.fn(() => idle),
      getCapabilities: jest.fn(() => ({
        callStyles: ['auto', 'system', 'oneui', 'pixel', 'pixelTap'],
        autoStyle: 'pixel',
        backgroundTriggers: ['shake', 'volume'],
        disguises: ['none', 'calculator', 'memo', 'weather', 'clock'],
        maxCallDelaySeconds: 9999,
        ringtones: ['bell', 'digital'],
        ringtoneSources: ['phone', 'file'],
      })),
      setProfile: jest.fn(),
      startCall: jest.fn(async () => 'ok'),
      arm: jest.fn(async () => 'ok'),
      answer: jest.fn(),
      cancel: jest.fn(),
      setVolumeRecording: jest.fn(),
      getPermission: jest.fn(() => 'granted'),
      requestPermission: jest.fn(async () => 'granted'),
      getSettings: jest.fn(() => saved),
      updateSettings: jest.fn((patch: Partial<Settings>) => {
        saved = { ...saved, ...patch };
      }),
      pickCallPhoto: jest.fn(async () => null),
      pickRingtone: jest.fn(async () => null),
      getRingtoneName: jest.fn(() => null),
      playRingtone: jest.fn(),
      stopRingtone: jest.fn(),
      getHistory: jest.fn(() => []),
      clearHistory: jest.fn(),
      getDisguise: jest.fn(() => 'none'),
      setDisguise: jest.fn(async () => undefined),
      setAnalyticsEnabled: jest.fn(),
      logEvent: jest.fn(),
    },
  };
});
