import { getLocales } from 'expo-localization';

import type { CustomCaller, Settings } from '../../modules/eject-call';
import type { Translate } from '../i18n';
import { randomNumbers } from './phoneNumbers';
import { getSettings, updateSettings } from './settings';

export type Caller = {
  id: string;
  name: string;
  /** Second line of the call screen. Several entries: one is picked per call. */
  labels: string[];
  /** Set for someone from the phone's contacts. */
  contactNumber: string | null;
  preset: boolean;
};

export const PRESET_IDS = ['mom', 'dad'] as const;

/** The free version keeps this many callers of the user's own. */
export const FREE_CALLERS = 1;

/** The same numbers until the app restarts, so the saved profile does not change all the time. */
export const presetNumbers = randomNumbers(getLocales()[0]?.regionCode, 8);

export function canAddCaller(settings: Settings): boolean {
  return settings.isPremium || settings.hasShared || settings.customCallers.length < FREE_CALLERS;
}

/** Never empty: without anyone left, mom stays. */
export function listCallers(settings: Settings, t: Translate, numbers: string[]): Caller[] {
  const toPreset = (id: (typeof PRESET_IDS)[number]): Caller => ({
    id,
    name: t(id),
    labels: numbers.length ? numbers.map((number) => toLabel(number, t)) : [t('mobile')],
    contactNumber: null,
    preset: true,
  });
  const callers = [
    ...PRESET_IDS.filter((id) => !settings.hiddenPresetIds.includes(id)).map(toPreset),
    ...settings.customCallers.map((caller) => toCaller(caller, t)),
  ];
  return callers.length ? callers : [toPreset('mom')];
}

function toCaller(caller: CustomCaller, t: Translate): Caller {
  return {
    id: caller.id,
    name: caller.name,
    labels: [toLabel(caller.label, t)],
    contactNumber: caller.fromContacts ? caller.label : null,
    preset: false,
  };
}

/** The old app saved labels that already start with a word. Those stay as they are. */
function toLabel(text: string, t: Translate): string {
  if (!text) return t('mobile');
  return /^[+(\d]/.test(text) ? t('phonePrefix') + text : text;
}

/** Falls back to the first caller when the saved one was deleted. */
export function selectedCaller(callers: Caller[], id: string | null): Caller {
  return callers.find((caller) => caller.id === id) ?? callers[0];
}

/** Adds a caller and selects it. */
export function addCaller(name: string, label: string, fromContacts: boolean): void {
  const caller = { id: `custom_${Date.now()}`, name, label, fromContacts };
  updateSettings({
    customCallers: [...getSettings().customCallers, caller],
    selectedCallerId: caller.id,
  });
}

/** Returns a function that brings the caller back. */
export function removeCaller({ id, preset }: Caller): () => void {
  const { customCallers, hiddenPresetIds, selectedCallerId } = getSettings();
  updateSettings(
    preset
      ? { hiddenPresetIds: [...hiddenPresetIds, id] }
      : { customCallers: customCallers.filter((caller) => caller.id !== id) },
  );
  return () => updateSettings({ customCallers, hiddenPresetIds, selectedCallerId });
}
