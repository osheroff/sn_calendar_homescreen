/**
 * Simple Plugin
 *
 * @format
 */

import React, { useEffect, useState } from 'react';

import { StyleSheet, View } from 'react-native';

import { AppState } from './AppState';
import {
  CalendarStoreContext,
  getStoredCalendars,
  useCalendarStoreState,
} from './src/CalendarStore';
import { TokenContext, useTokenState } from './src/google';
import { getPermissions, log } from './src/util';

import CalendarShot from './src/CalendarShot';
import Header from './src/Header';
import MainView from './src/MainView';

const REFRESH_INTERVAL_MINUTES = 1;

export function App(): React.JSX.Element {
  const [appState, setAppState] = useState(AppState.Init);
  const [hideAllUI, setHideAllUI] = useState(false);

  const tokenState = useTokenState();
  const calendarStoreState = useCalendarStoreState(tokenState);

  const handleClose = () => {
    setHideAllUI(true);
  };

  useEffect(() => {
    const doInit = async () => {
      const creds = await tokenState.initCredentials();

      const storedCalendars = await getStoredCalendars();
      calendarStoreState.setCalendarList(storedCalendars);

      await getPermissions();

      if (creds && storedCalendars) {
        setAppState(AppState.Main);
      } else if (creds) {
        setAppState(AppState.ChooseCalendars);
      } else {
        console.log('needs login');
        setAppState(AppState.NeedsLogin);
      }
    };
    doInit();
  }, []);

  useEffect(() => {
    if (tokenState.loggedIn && !calendarStoreState.calendarList) {
      setAppState(AppState.ChooseCalendars);
    }
  }, [calendarStoreState.calendarList, tokenState.loggedIn]);

  useEffect(() => {
    const timer = setInterval(() => {
      log('attempting refresh...');
      calendarStoreState.refresh();
    }, REFRESH_INTERVAL_MINUTES * 60 * 1000);
    return () => {
      log('clearing timer');
      clearInterval(timer);
    };
  }, [calendarStoreState.refresh]);

  return (
    <TokenContext value={tokenState}>
      <CalendarStoreContext value={calendarStoreState}>
        {appState == AppState.Main && <CalendarShot />}
        <View style={styles.appContainer}>
          <Header
            setAppState={setAppState}
            handleClose={handleClose}
            takeSnapshot={() => {}}
          />
          {appState != AppState.Init && (
            <MainView appState={appState} setAppState={setAppState} />
          )}
        </View>
      </CalendarStoreContext>
    </TokenContext>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});

export default App;
