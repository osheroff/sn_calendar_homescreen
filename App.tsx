/**
 * Simple Plugin
 *
 * @format
 */

import React, {useEffect, useState} from 'react';

import {StyleSheet, View} from 'react-native';

import {getPermissions} from './src/util';
import {TokenContext, useTokenState} from './src/google';
import {Calendar} from './src/Calendar';
import {
  CalendarStoreContext,
  getStoredCalendars,
  useCalendarStoreState,
} from './src/CalendarStore';
import {AppState} from './AppState';

import MainView from './src/MainView';
import Header from './src/Header';

export function App(): React.JSX.Element {
  const [calendarList, setCalendarList] = useState<Calendar[]>();
  const [appState, setAppState] = useState(AppState.Init);
  const [hideAllUI, setHideAllUI] = useState(false);

  const tokenState = useTokenState();
  const calendarStoreState = useCalendarStoreState(tokenState, calendarList);

  const handleClose = () => {
    setHideAllUI(true);
  };

  useEffect(() => {
    const doInit = async () => {
      const storedCalendars = await getStoredCalendars();
      setCalendarList(storedCalendars);

      await getPermissions();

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

  if (hideAllUI) {
    return <></>;
  }

  return (
    <TokenContext value={tokenState}>
      <CalendarStoreContext value={calendarStoreState}>
        <View style={styles.appContainer}>
          <Header
            setAppState={setAppState}
            handleClose={handleClose}
            takeSnapshot={() => {}}
          />
          {appState != AppState.Init && (
            <MainView
              appState={appState}
              setAppState={setAppState}
              calendarList={calendarList}
              setCalendarList={setCalendarList}
            />
          )}
        </View>
        {/* {appState == AppState.Main && (<CalendarShot/>) */}
      </CalendarStoreContext>
    </TokenContext>
  );
}

const styles = StyleSheet.create({
  viewShotContainer: {
    position: 'absolute',
    height: '100%',
    width: '100%',
    top: '100%',
    padding: 40,
    backgroundColor: '#ffffff',
  },
  appContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});

export default App;
