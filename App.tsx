/**
 * Simple Plugin
 *
 * @format
 */

import React from 'react';
import RNFS from 'react-native-fs';

import {
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
  Pressable,
  Button,
} from 'react-native';
import { PluginManager } from 'sn-plugin-lib';
import LockScreenBridge from './specs/NativeLockScreenBridge'
import { authorize, refresh } from 'react-native-app-auth';

function log(message: string, object?: any) {
  console.log(`sn_calendar_homescreen ${message}`, object)
}


/**
 * Plugin View
 * Displays Hello World text in the center of the screen
 */
function App(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';

  const handleClose = () => {
    log("closing")
    PluginManager.closePluginView();
  };

  async function getPermissions() {
    const permissions = [
      'plugin.permission.FILE:READ',
      'plugin.permission.FILE:WRITE',
    ];
    for (const permission of permissions) {
      const status = await PluginManager.hasPermission(permission);
      if (status == 0) {
        await PluginManager.requestPermission(permission, 'gimme perms');
      }
    }
  }

  async function googleLogin() {
    const GOOGLE_OAUTH_APP_GUID = '234957463934-e8q3vqkcdat69fqld2n9i2v5do8len4o';
    const config = {
      issuer: 'https://accounts.google.com',
      clientId: `${GOOGLE_OAUTH_APP_GUID}.apps.googleusercontent.com`,
      redirectUrl: `com.googleusercontent.apps.${GOOGLE_OAUTH_APP_GUID}:/oauth2redirect/google`,
      scopes: ['openid', 'profile', 'https://www.googleapis.com/auth/calendar.readonly'],
    };

    // Log in to get an authentication token
    const authState = await authorize(config);

    /*
    const refreshedState = await refresh(config, {
      refreshToken: authState.refreshToken,
    });
    */

    return authState.refreshToken
  }


  async function copyPNG() {
    console.log("hey, LockScreenBridge is", LockScreenBridge)
    const r1 = await LockScreenBridge?.setLockScreen("hi there!")
    log(r1 ?? "Nothing")
    await getPermissions()

    //const result = await RNFS.readDir("/sdcard/MyStyle");
    const result = await RNFS.readDir("/data/user/0/com.ratta.settings/files/");
    console.log("result", result)
    return

    const pngs = result.filter(f => f.path.endsWith(".png"));
    const randomPNG = pngs[Math.floor(Math.random() * pngs.length)];

    await RNFS.copyFile(randomPNG.path, "/sdcard/MyStyle/test-home.png")
    console.log('file is written');
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.closeButton} onPress={handleClose}>
        <Text style={[styles.closeText, {color: isDarkMode ? '#ffffff' : '#000000'}]}>✕</Text>
      </Pressable>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={isDarkMode ? '#000000' : '#ffffff'}
      />
      <Pressable onPress={() => copyPNG()}>
        <Text style={[styles.closeText, {color: isDarkMode ? '#ffffff' : '#000000'}]}>Press this</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  closeText: {
    fontSize: 18,
    fontWeight: '600',
  },
  helloText: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default App;
