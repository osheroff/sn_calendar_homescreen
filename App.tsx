/**
 * Simple Plugin
 *
 * @format
 */

import React, {useContext, useMemo, useState} from 'react';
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

import {getPermissions, log} from './src/util';
import {TokenContext, useTokenState} from './src/google';
import DeviceAuth from './src/DeviceAuth';
import CalendarChoice from './src/CalendarChoice';

/**
 * Plugin View
 * Displays Hello World text in the center of the screen
 */
function MainView(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';

  const handleClose = () => {
    log('closing');
    PluginManager.closePluginView();
  };

  async function copyPNG() {
    if (process.env['SIMULATOR']) return;

    const LockScreenBridge = await import('./specs/NativeLockScreenBridge');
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

  const {logout, refreshToken} = useContext(TokenContext);
  const [calendarOpen, setCalendarOpen] = useState(true);

  enum AppState {
    NeedsLogin,
    ChooseCalendars,
    Main,
  }

  console.log(refreshToken);
  const appState = useMemo(() => {
    if (refreshToken == undefined) {
      return AppState.NeedsLogin;
    } else if (calendarOpen) {
      return AppState.ChooseCalendars;
    }
  }, [refreshToken]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Supernote Calendar Grace</Text>
        <Image
          source={require('./assets/sn_calendar_logo.png')}
          style={styles.headerImage}></Image>
        <Pressable style={styles.closeButton} onPress={handleClose}>
          <Text style={styles.closeText}>X</Text>
        </Pressable>
      </View>
      <View style={styles.mainContainer}>
        {appState == AppState.NeedsLogin && (
          <View style={{flex: 1}}>
            <DeviceAuth />
          </View>
        )}
        {appState == AppState.ChooseCalendars && (
          <View style={{flex: 1}}>
            <CalendarChoice close={() => setCalendarOpen(false)} />
          </View>
        )}
        {appState != AppState.NeedsLogin && (
          <View style={styles.signOutButtonView}>
            <Button onPress={logout} title="Sign Out" />
          </View>
        )}
      </View>
    </View>
  );
}

export function App(): React.JSX.Element {
  return (
    <TokenContext value={useTokenState()}>
      <MainView />
    </TokenContext>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  mainContainer: {
    padding: 50,
    flex: 1
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000000',
    minHeight: 80,
    padding: 5
  },
  headerImage: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 50,
    height: 50,
  },
  headerText: {
    fontSize: 35,
    textAlign: 'center',
    flexGrow: 1,
    color: '#ffffff',
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  signOutButtonView: {
    position: 'absolute',
    width: 200,
    bottom: 50,
    right: 50
  },
  closeText: {
    fontSize: 40,
    color: '#ffffff',
  },
  helloText: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default App;
