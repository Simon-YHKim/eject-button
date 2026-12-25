import { EjectCall } from '../../modules/eject-call';

/** Android: the user has switched on our calling account, so the phone app can show our calls. */
export const systemScreenReady = () => EjectCall.getPermission('callingAccount') === 'granted';
