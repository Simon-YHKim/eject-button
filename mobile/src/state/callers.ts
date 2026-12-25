import type { CustomCaller, Settings } from '../../modules/eject-call';
import type { Translate } from '../i18n';

export type Caller = {
  id: string;
  name: string;
  /** Second line of the call screen. Several entries: one is picked per call. */
  labels: string[];
  preset: boolean;
};

export const PRESET_IDS = ['mom', 'dad'] as const;

/** The free version keeps this many callers of the user's own. */
export const FREE_CALLERS = 1;

export function canAddCaller(settings: Settings): boolean {
  return settings.isPremium || settings.hasShared || settings.customCallers.length < FREE_CALLERS;
}

export function listCallers(settings: Settings, t: Translate, randomLabels: string[]): Caller[] {
  const presets = PRESET_IDS.filter((id) => !settings.hiddenPresetIds.includes(id)).map((id) => ({
    id,
    name: t(id),
    labels: randomLabels,
    preset: true,
  }));
  return [...presets, ...settings.customCallers.map((caller) => toCaller(caller, t))];
}

function toCaller(caller: CustomCaller, t: Translate): Caller {
  return {
    id: caller.id,
    name: caller.name,
    labels: [caller.label || t('mobile')],
    preset: false,
  };
}

/** Falls back to the first caller when the saved one was deleted. */
export function selectedCaller(callers: Caller[], id: string | null): Caller | undefined {
  return callers.find((caller) => caller.id === id) ?? callers[0];
}
