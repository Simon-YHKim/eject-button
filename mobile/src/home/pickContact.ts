import {
  presentContactPickerAsync,
  requestPermissionsAsync,
  type ExistingContact,
} from 'expo-contacts/legacy';
import { Platform } from 'react-native';

/**
 * Lets the user choose one contact in the system picker. iOS hands over that
 * contact without a permission. On Android expo-contacts only gets its id and
 * reads the rest from the address book, which needs the permission.
 */
export async function pickContact(): Promise<{ name: string; number: string } | 'denied' | null> {
  if (Platform.OS === 'android' && !(await requestPermissionsAsync()).granted) return 'denied';
  const contact: ExistingContact | null | undefined = await presentContactPickerAsync();
  if (!contact) return null;
  // iOS leaves the name out when the contact has none, although the type says otherwise.
  return { name: contact.name ?? '', number: contact.phoneNumbers?.[0]?.number ?? '' };
}
