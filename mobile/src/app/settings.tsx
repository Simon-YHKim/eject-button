import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { EjectCall, type Disguise } from '../../modules/eject-call';
import { LANGUAGES, useT, type TextKey } from '../i18n';
import { openAdPrivacy, useAdPrivacyRequired } from '../services/ads';
import { usePremium } from '../services/billing';
import { openPrivacyPolicy, rateApp, shareApp } from '../services/growth';
import { STYLE_NAMES } from '../settings/callStyles';
import { DisguiseIcon } from '../settings/DisguiseIcon';
import { PickerRow } from '../settings/PickerRow';
import { updateSettings, useSettings } from '../state/settings';
import { Group, Row, Screen, SwitchRow } from '../ui/components';

const DISGUISE_NAMES: Record<Disguise, TextKey> = {
  none: 'disguiseNone',
  calculator: 'disguiseCalculator',
  memo: 'disguiseMemo',
  weather: 'disguiseWeather',
  clock: 'disguiseClock',
};

export default function SettingsScreen() {
  const t = useT();
  const settings = useSettings();
  const { isPremium } = usePremium();
  const adPrivacyRequired = useAdPrivacyRequired();
  const [{ autoStyle, disguises }] = useState(() => EjectCall.getCapabilities());
  const isSystem = autoStyle === 'system';
  const [disguise, setDisguise] = useState(() => EjectCall.getDisguise());

  const changeDisguise = async (next: Disguise) => {
    // When the system refuses, the row keeps showing the icon that is really set.
    await EjectCall.setDisguise(next).catch(() => undefined);
    setDisguise(EjectCall.getDisguise());
  };

  return (
    <Screen title={t('settings')}>
      <Group>
        <Row
          label={t('callScreen')}
          note={isSystem ? undefined : t('callScreenBody')}
          value={t(STYLE_NAMES[isSystem ? 'system' : settings.callStyle])}
          onPress={() => router.push('/call-style')}
        />
        {settings.hiddenPresetIds.length > 0 && (
          <Row
            label={t('restorePresets', { mom: t('mom'), dad: t('dad') })}
            onPress={() => updateSettings({ hiddenPresetIds: [] })}
          />
        )}
      </Group>

      {/* The phone app of Android rings as its own settings say. */}
      {(isSystem || settings.callStyle !== 'system') && (
        <Group title={t('sound')}>
          <SwitchRow
            label={t('ringtone')}
            value={settings.ringtone}
            onChange={(ringtone) => updateSettings({ ringtone })}
          />
          {/* iOS follows its own setting. */}
          {!isSystem && (
            <SwitchRow
              label={t('vibration')}
              value={settings.vibration}
              onChange={(vibration) => updateSettings({ vibration })}
            />
          )}
        </Group>
      )}

      <Group title={t('lookAndLanguage')}>
        {disguises.length > 1 && (
          <PickerRow
            label={t('disguise')}
            note={t(Platform.OS === 'ios' ? 'disguiseBodyIos' : 'disguiseBody')}
            options={disguises.map((value) => ({
              value,
              label: t(DISGUISE_NAMES[value]),
              icon: <DisguiseIcon disguise={value} />,
            }))}
            value={disguise}
            onChange={changeDisguise}
          />
        )}
        <PickerRow
          label={t('theme')}
          options={[
            { value: 'system', label: t('themeSystem') },
            { value: 'light', label: t('themeLight') },
            { value: 'dark', label: t('themeDark') },
          ]}
          value={settings.theme}
          onChange={(theme) => updateSettings({ theme })}
        />
        <PickerRow
          label={t('language')}
          options={[
            { value: null, label: t('languageSystem') },
            ...LANGUAGES.map(({ code, name }) => ({ value: code, label: name })),
          ]}
          value={settings.language}
          onChange={(language) => updateSettings({ language })}
        />
      </Group>

      <Group>
        <Row
          label={t('premium')}
          value={isPremium ? t('permissionOn') : undefined}
          onPress={() => router.push('/premium')}
        />
        <Row label={t('history')} onPress={() => router.push('/history')} />
        <Row label={t('help')} onPress={() => router.push('/help')} />
      </Group>

      <Group title={t('about')}>
        <Row label={t('shareApp')} onPress={() => shareApp(t)} />
        <Row label={t('rateApp')} onPress={rateApp} />
        <Row label={t('privacyPolicy')} onPress={openPrivacyPolicy} />
        {adPrivacyRequired && <Row label={t('adPrivacy')} onPress={openAdPrivacy} />}
        <Row label={t('version', { version: Constants.expoConfig?.version ?? '' })} />
      </Group>
    </Screen>
  );
}
