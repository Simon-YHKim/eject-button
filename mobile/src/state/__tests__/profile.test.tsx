import { act, renderHook } from '@testing-library/react-native';

import { EjectCall, type CustomCaller } from '../../../modules/eject-call';
import { translate, type Translate } from '../../i18n';
import {
  addCaller,
  canAddCaller,
  listCallers,
  presetNumbers,
  removeCaller,
  selectedCaller,
} from '../callers';
import { buildProfile, useCallProfile } from '../profile';
import { getSettings, updateSettings } from '../settings';

const en: Translate = (key, values) => translate('en', key, values);
const ko: Translate = (key, values) => translate('ko', key, values);
const sam: CustomCaller = { id: 'sam', name: 'Sam', label: '', fromContacts: false };
const ids = () => listCallers(getSettings(), en, []).map(({ id }) => id);

beforeEach(() =>
  updateSettings({
    customCallers: [],
    hiddenPresetIds: [],
    selectedCallerId: null,
    delaySeconds: 0,
    language: 'en',
    isPremium: false,
    hasShared: false,
  }),
);

describe('callers', () => {
  test('one own caller is free, premium or sharing lifts the limit', () => {
    expect(canAddCaller(getSettings())).toBe(true);
    updateSettings({ customCallers: [sam] });
    expect(canAddCaller(getSettings())).toBe(false);
    expect(canAddCaller({ ...getSettings(), isPremium: true })).toBe(true);
    expect(canAddCaller({ ...getSettings(), hasShared: true })).toBe(true);
  });

  test('a new caller is selected', () => {
    addCaller('Sam', '', false);
    const selected = selectedCaller(
      listCallers(getSettings(), en, []),
      getSettings().selectedCallerId,
    );
    expect(selected).toMatchObject({ name: 'Sam', labels: ['Mobile'], preset: false });
  });

  test('removed callers come back with undo, in their place and selected', () => {
    updateSettings({ customCallers: [sam], selectedCallerId: 'mom' });
    const [mom, , own] = listCallers(getSettings(), en, []);

    const undoMom = removeCaller(mom);
    expect(ids()).toEqual(['dad', 'sam']);
    undoMom();
    expect(ids()).toEqual(['mom', 'dad', 'sam']);
    expect(getSettings().selectedCallerId).toBe('mom');

    const undoOwn = removeCaller(own);
    expect(ids()).toEqual(['mom', 'dad']);
    undoOwn();
    expect(ids()).toEqual(['mom', 'dad', 'sam']);
  });

  test('someone is always left, also with the data of the old app', () => {
    updateSettings({ hiddenPresetIds: ['mom', 'dad'] });
    expect(ids()).toEqual(['mom']);
  });

  test('numbers get the Korean prefix, saved texts do not', () => {
    const labels = (label: string) =>
      listCallers({ ...getSettings(), customCallers: [{ ...sam, label }] }, ko, ['010-1234-5678'])
        .filter(({ id }) => id !== 'dad')
        .map((caller) => caller.labels[0]);
    expect(labels('010-1484-1120')).toEqual(['폰 010-1234-5678', '폰 010-1484-1120']);
    expect(labels('폰 010-1484-1120')[1]).toBe('폰 010-1484-1120');
    expect(labels('')[1]).toBe('휴대전화');
  });
});

describe('profile', () => {
  const lastProfile = () => jest.mocked(EjectCall.setProfile).mock.lastCall?.[0];

  test('contains the caller, the choices and the translated texts', () => {
    updateSettings({ customCallers: [{ ...sam, label: 'Boss' }], selectedCallerId: 'sam' });
    expect(buildProfile({ ...getSettings(), delaySeconds: 10 }, 'ko')).toMatchObject({
      callerId: 'sam',
      callerName: 'Sam',
      callerLabels: ['Boss'],
      delaySeconds: 10,
      strings: { accept: '수락' },
    });
  });

  test('a preset caller has several numbers of the region of the phone', () => {
    // jest-expo reports an American phone.
    expect(presetNumbers).toHaveLength(8);
    expect(buildProfile(getSettings(), 'en').callerLabels).toEqual(presetNumbers);
  });

  test('is saved at the start and after every change', async () => {
    await renderHook(useCallProfile);
    expect(lastProfile()).toMatchObject({ callerName: 'Mom', delaySeconds: 0 });
    await act(() => updateSettings({ delaySeconds: 60, selectedCallerId: 'dad' }));
    expect(lastProfile()).toMatchObject({ callerName: 'Dad', delaySeconds: 60 });
    await act(() => updateSettings({ language: 'ko' }));
    expect(lastProfile()).toMatchObject({ callerName: '아빠', strings: { accept: '수락' } });
  });
});
