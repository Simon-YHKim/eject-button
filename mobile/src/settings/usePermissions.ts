import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { EjectCall, type Permission } from '../../modules/eject-call';
import { getSettings } from '../state/settings';

/** The only one that can block a call comes first. */
const ORDER: Permission[] = [
  'overlay',
  'callingAccount',
  'notifications',
  'battery',
  'phoneState',
  'alarm',
];

const read = () =>
  ORDER.map((permission) => ({ permission, status: EjectCall.getPermission(permission) })).filter(
    ({ permission, status }) =>
      status !== 'unavailable' &&
      // Of no interest to someone who uses a screen that we draw.
      (permission !== 'callingAccount' || getSettings().callStyle === 'system'),
  );

/** The permissions this phone has, up to date after a visit to the system settings. */
export function usePermissions() {
  const [permissions, setPermissions] = useState(read);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setPermissions(read());
    });
    return () => subscription.remove();
  }, []);

  const request = async (permission: Permission) => {
    await EjectCall.requestPermission(permission);
    setPermissions(read());
  };

  return { permissions, request };
}
