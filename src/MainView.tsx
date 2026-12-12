import {StyleSheet, View} from 'react-native';
import {Calendar} from './Calendar';
import DeviceAuth from './DeviceAuth';
import {AppState} from '../AppState';
import CalendarChoice from './CalendarChoice';
import {DayCalendar} from './DayCalendar';

type MainViewProps = {
  calendarList?: Calendar[];
  setCalendarList: (calendars?: Calendar[]) => void;
  appState: AppState;
  setAppState: (appState: AppState) => void;
};

export function MainView({
  calendarList,
  setCalendarList,
  appState,
  setAppState,
}: MainViewProps): React.JSX.Element {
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
          <DayCalendar/>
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
