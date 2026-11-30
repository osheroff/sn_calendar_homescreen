/**
 * Simple Plugin
 *
 * @format
 */

import React, {useEffect, useState} from 'react';
import RNFS from 'react-native-fs';

import {
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
  Pressable,
  Button,
  Image,
} from 'react-native';
import {PluginManager} from 'sn-plugin-lib';
import LockScreenBridge from './specs/NativeLockScreenBridge';
import {log} from './src/util';
import {useGoogleLogin, useRefreshToken} from './src/google';

async function getPermissions() {
  const permissions = ['plugin.permission.INTERNET'];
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

/**
 * Plugin View
 * Displays Hello World text in the center of the screen
 */
function App(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';

  const handleClose = () => {
    log('closing');
    PluginManager.closePluginView();
  };

  async function copyPNG() {
    console.log('hey, LockScreenBridge is', LockScreenBridge);
    const r1 = await LockScreenBridge?.setLockScreen('hi there!');
    log(r1 ?? 'Nothing');
    await getPermissions();

    //const result = await RNFS.readDir("/sdcard/MyStyle");
    const result = await RNFS.readDir('/data/user/0/com.ratta.settings/files/');
    console.log('result', result);
    return;

    const pngs = result.filter(f => f.path.endsWith('.png'));
    const randomPNG = pngs[Math.floor(Math.random() * pngs.length)];

    await RNFS.copyFile(randomPNG.path, '/sdcard/MyStyle/test-home.png');
    console.log('file is written');
  }

  const [refreshToken, _] = useRefreshToken();
  const googleLogin = useGoogleLogin();

  const [hasPermissions, setHasPermissions] = useState<boolean | undefined>();

  async function doLogin() {
    const permissions = await getPermissions();
    setHasPermissions(permissions);
    if (!permissions) {
      return;
    }
    await googleLogin();
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.closeButton} onPress={handleClose}>
        <Text
          style={[
            styles.closeText,
            {color: isDarkMode ? '#ffffff' : '#000000'},
          ]}>
          ✕
        </Text>
      </Pressable>
      <View style={styles.header}>
        <Image
          source={require('./assets/sn_calendar_logo.png')}
          style={styles.headerImage}></Image>
        <Text style={styles.headerText}>Supernote Calendar Lockscreen</Text>
      </View>
      <View style={{flex: 1}}>
        <Text>Refresh token: {refreshToken}</Text>
        <View style={{height: 30}}>
          <Button onPress={() => doLogin()} title="Press Me" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 50,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerImage: {
    width: 50,
    height: 50
  },
  headerText: {
    fontSize: 35,
    fontWeight: 'bold',
    textAlign: 'center',
    flexGrow: 1,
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
