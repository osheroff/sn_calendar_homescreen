/**
 * Simple Plugin
 *
 * @format
 */

import React, {useContext, useEffect, useMemo, useRef, useState} from 'react';
import RNFS from 'react-native-fs';

import ViewShot from 'react-native-view-shot';
import type {ViewShotRef} from 'react-native-view-shot';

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
import {Calendar} from './src/Calendar';
import {getStoredCalendars} from './src/CalendarStore';
import AppSettings from './src/AppSettings';
import {AppState} from './AppState';
import {DayCalendar} from './src/DayCalendar';

type MainViewProps = {
  calendarList?: Calendar[];
  setCalendarList: (calendars?: Calendar[]) => void;
  appState: AppState;
  setAppState: (appState: AppState) => void;
};

/**
 * Plugin View
 * Displays Hello World text in the center of the screen
 */
function MainView({
  calendarList,
  setCalendarList,
  appState,
  setAppState,
}: MainViewProps): React.JSX.Element {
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

  console.log("main view!", appState)
  /*
  const ref = useRef<ViewShotRef>(null);

  useEffect(() => {
    // on mount
    ref &&
      ref.current
        ?.capture()
        .then(uri => {
          console.log('do something with ', uri);
        })
        .catch(console.error);
  }, []);
  */
  return (
    <>
      <View style={styles.mainContainer}>
        {appState == AppState.NeedsLogin && (
          <View style={{flex: 1}}>
            <DeviceAuth onLogin={() => setAppState(AppState.ChooseCalendars)} />
          </View>
        )}
        {appState == AppState.ChooseCalendars && (
          <View style={{flex: 1}}>
            <CalendarChoice
              calendarList={calendarList}
              setCalendarList={setCalendarList}
              close={() => setAppState(AppState.Main)}
            />
          </View>
        )}
        {appState == AppState.Main && (
          <DayCalendar calendarList={calendarList} />
        )}
      </View>
    </>
  );
}

export function App(): React.JSX.Element {
  const [calendarList, setCalendarList] = useState<Calendar[]>();
  const [appState, setAppState] = useState(AppState.Init);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleClose = () => {
    PluginManager.closePluginView();
  };

  const tokenState = useTokenState();

  useEffect(() => {
    const doInit = async () => {
      const storedCalendars = await getStoredCalendars();
      setCalendarList(storedCalendars);

      const creds = await tokenState.initCredentials();
      if (creds && storedCalendars) {
        setAppState(AppState.Main);
      } else if (creds) {
        setAppState(AppState.ChooseCalendars);
      } else {
        setAppState(AppState.NeedsLogin);
      }
    };
    doInit();
  }, []);

  return (
    <TokenContext value={tokenState}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable style={styles.closeButton} onPress={handleClose}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
          <Text style={styles.headerText}>SuperCal</Text>
          {tokenState.refreshToken && (
            <Pressable
              style={styles.settingsButton}
              onPress={() => setSettingsOpen(true)}>
              <Text style={styles.closeText}>☰</Text>
            </Pressable>
          )}
        </View>
        {settingsOpen && (
          <AppSettings
            setAppState={setAppState}
            onClose={() => setSettingsOpen(false)}
          />
        )}
        {appState != AppState.Init && (
          <MainView
            appState={appState}
            setAppState={setAppState}
            calendarList={calendarList}
            setCalendarList={setCalendarList}
          />
        )}
      </View>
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
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000000',
    minHeight: 60,
    padding: 5,
  },
  headerText: {
    fontSize: 35,
    textAlign: 'center',
    flexGrow: 1,
    color: '#ffffff',
  },
  closeButton: {
    marginLeft: 10,
    padding: 5,
    width: 40
  },
  settingsButton: {
    marginRight: 10,
    padding: 5,
    width: 40,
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
