import { PluginManager } from 'sn-plugin-lib';

export function log(message?: any, ...optionalParams: any[]) {
  console.log(`sn_calendar_homescreen ${message}`, ...optionalParams);
}

export async function getPermissions() {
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
