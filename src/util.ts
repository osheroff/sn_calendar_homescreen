import DeviceInfo from 'react-native-device-info';
import { PluginManager } from 'sn-plugin-lib';

export function log(message?: any, ...optionalParams: any[]) {
  console.log(`sn_calendar_homescreen ${message}`, ...optionalParams);
}

export async function getPermissions() {
  if (await DeviceInfo.isEmulator()) {
    return true;
  }

  const permissions = [
    'plugin.permission.INTERNET',
    'plugin.permission.FILE:WRITE',
  ];
  for (const permission of permissions) {
    const status = await PluginManager.hasPermission(permission);
    if (status == 0) {
      const request = await PluginManager.requestPermission(
        permission,
        'gimme perms',
      );
      if (request == 0) return false;
    }
  }
  return true;
}

export function generateHash(string: string) {
  let hash = 0;
  for (const char of string) {
    hash = (hash << 5) - hash + char.charCodeAt(0);
    hash |= 0; // Constrain to 32bit integer
  }
  return hash;
}
