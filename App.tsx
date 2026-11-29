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
  Image,
} from 'react-native';
import { PluginManager } from 'sn-plugin-lib';
import LockScreenBridge from './specs/NativeLockScreenBridge'
import { log } from './src/util';
import { useRefreshToken } from './src/google';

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

  const logo = require("./assets/sn_calendar_logo.png")

  const refreshToken = useRefreshToken()

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Image src={logo} style={styles.headerImage}></Image>
        <Text style={styles.headerText}>
            Supernote Calendar Lockscreen
        </Text>
      </View>
      <View>
        <Text>Refresh token: {refreshToken}</Text>
      </View>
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
    backgroundColor: '#ffffff',
  },
  header: {
    flex: 1
  },
  headerImage: {
    width: "5em"
  },
  headerText: {
    fontSize: 40,
    fontWeight: "bold",
    textAlign: "center",
    flexGrow: 1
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
