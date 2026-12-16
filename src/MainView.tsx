import { StyleSheet, View } from 'react-native';
import { AppState } from '../AppState';
import CalendarChoice from './CalendarChoice';
import DeviceAuth from './DeviceAuth';
import { NewDayCalendar } from './NewDayCalendar';

type MainViewProps = {
  appState: AppState;
  setAppState: (appState: AppState) => void;
};

export function MainView({
  appState,
  setAppState,
}: MainViewProps): React.JSX.Element {
  return (
    <>
      <View style={styles.mainContainer}>
        {appState == AppState.NeedsLogin && (
          <View style={{ flex: 1 }}>
            <DeviceAuth onLogin={() => setAppState(AppState.ChooseCalendars)} />
          </View>
        )}
        {appState == AppState.ChooseCalendars && (
          <View style={{ flex: 1 }}>
            <CalendarChoice close={() => setAppState(AppState.Main)} />
          </View>
        )}
        {appState == AppState.Main && (
          <View style={{ flex: 1 }}>
            <NewDayCalendar />
          </View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    padding: 50,
    flex: 1,
  },
});

export default MainView;
