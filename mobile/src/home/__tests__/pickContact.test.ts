import {
  presentContactPickerAsync,
  requestPermissionsAsync,
  type ContactsPermissionResponse,
  type ExistingContact,
} from 'expo-contacts/legacy';
import { Platform } from 'react-native';

import { pickContact } from '../pickContact';

jest.mock('expo-contacts/legacy', () => ({
  presentContactPickerAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
}));

const picker = jest.mocked(presentContactPickerAsync);
const permission = jest.mocked(requestPermissionsAsync);
const answer = (granted: boolean) =>
  permission.mockResolvedValue({ granted } as ContactsPermissionResponse);
const pick = (contact: Partial<ExistingContact>) =>
  picker.mockResolvedValue(contact as ExistingContact);

beforeEach(() => jest.clearAllMocks());

test('iOS needs no permission', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  pick({ name: 'Boss', phoneNumbers: [{ number: '4155550123', label: 'mobile' }] });
  expect(await pickContact()).toEqual({ name: 'Boss', number: '4155550123' });
  expect(permission).not.toHaveBeenCalled();

  pick({});
  expect(await pickContact()).toEqual({ name: '', number: '' });
  platform.restore();
});

test('Android asks first and opens no picker without the permission', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'android');
  answer(false);
  expect(await pickContact()).toBe('denied');
  expect(picker).not.toHaveBeenCalled();

  answer(true);
  picker.mockResolvedValue(null);
  expect(await pickContact()).toBeNull();
  expect(picker).toHaveBeenCalledTimes(1);
  platform.restore();
});
