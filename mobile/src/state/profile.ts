import { useEffect } from 'react';

import { EjectCall, type CallProfile, type Settings } from '../../modules/eject-call';
import { callStrings, getLanguage, translate, useT, type Language, type Translate } from '../i18n';
import { listCallers, presetNumbers, selectedCaller, type Caller } from './callers';
import { useSettings } from './settings';

/** Everyone who can call, and the one who will. */
export function useCallers(): { callers: Caller[]; selected: Caller } {
  const settings = useSettings();
  const callers = listCallers(settings, useT(), presetNumbers);
  return { callers, selected: selectedCaller(callers, settings.selectedCallerId) };
}

export function buildProfile(settings: Settings, language: Language): CallProfile {
  const t: Translate = (key, values) => translate(language, key, values);
  const callers = listCallers(settings, t, presetNumbers);
  const caller = selectedCaller(callers, settings.selectedCallerId);
  return {
    callerId: caller.id,
    callerName: caller.name,
    callerLabels: caller.labels,
    contactNumber: caller.contactNumber,
    style: settings.callStyle,
    delaySeconds: settings.delaySeconds,
    ringtone: settings.ringtone,
    ringtoneSound: settings.ringtoneSound,
    vibration: settings.vibration,
    volumePattern: settings.volumePattern,
    accountName: t('mobile'),
    strings: callStrings(language),
  };
}

/** Keeps the copy that native code uses for every call up to date. */
export function useCallProfile(): void {
  const settings = useSettings();
  useEffect(() => {
    EjectCall.setProfile(buildProfile(settings, getLanguage()));
  }, [settings]);
}
