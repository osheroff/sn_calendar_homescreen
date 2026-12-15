import React, { useCallback, useContext, useEffect } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { Calendar, getCalendars } from './Calendar';
import {
  CalendarStoreContext,
  getStoredCalendars,
  setStoredCalendars,
} from './CalendarStore';
import { TokenContext } from './google';
import SNSwitch from './SNSwitch';
import GlobalStyles from './styles';

type CalendarChoiceProps = {
  close: () => void;
};

export default function CalendarChoice({
  close,
}: CalendarChoiceProps): React.JSX.Element {
  const { loggedIn, fetchWithRefresh } = useContext(TokenContext);
  const { calendarList, setCalendarList } = useContext(CalendarStoreContext);

  async function persistCalendarList(list: Calendar[]) {
    console.log('persisting', list);
    setCalendarList(list);
    await setStoredCalendars(list);
  }

  useEffect(() => {
    const doFetch = async () => {
      const storedCalendars = await getStoredCalendars();
      setCalendarList(storedCalendars);

      const enabledMap = Object.fromEntries(
        (storedCalendars || []).map(c => {
          return [c.id, c.snEnabled];
        }),
      );

      const calendars = await getCalendars(fetchWithRefresh);

      await persistCalendarList(
        calendars.map(c => ({ ...c, snEnabled: enabledMap[c.id] })),
      );
    };

    loggedIn && doFetch();
  }, [loggedIn]);

  const flipCalendar = useCallback(
    (flip: Calendar) => {
      if (calendarList === undefined) return;

      const newList = calendarList.map(c => {
        if (c.id === flip.id) {
          return { ...flip, snEnabled: !flip.snEnabled };
        } else {
          return c;
        }
      });
      persistCalendarList(newList);
    },
    [calendarList],
  );

  return (
    <View>
      <Text style={GlobalStyles.headerText}>Choose your calendars:</Text>
      <View style={{ borderBottomWidth: 1, marginLeft: 20, marginRight: 20 }} />
      {calendarList &&
        calendarList.map(c => (
          <View style={GlobalStyles.listItem} key={c.id}>
            <Text style={styles.calendarName}>{c.summary}</Text>
            <SNSwitch value={c.snEnabled} onToggle={() => flipCalendar(c)} />
          </View>
        ))}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <View style={styles.doneButton}>
          <Button
            title="Done"
            onPress={close}
            disabled={calendarList?.filter(c => c.snEnabled).length == 0}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  calendarName: { fontSize: 36 },
  doneButton: {
    marginRight: 20,
    marginTop: 30,
    width: 100,
  },
});
