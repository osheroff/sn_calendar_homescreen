import React, {useCallback, useContext, useEffect, useState} from 'react';
import {Button, StyleSheet, Switch, Text, View} from 'react-native';
import {Calendar, getCalendars} from './Calendar';
import {TokenContext} from './google';
import GlobalStyles from './styles';
import SNSwitch from './SNSwitch';
import {getStoredCalendars, setStoredCalendars} from './CalendarStore';

type CalendarChoiceProps = {
  close: () => void;
  calendarList?: Calendar[];
  setCalendarList: (calendars?: Calendar[]) => void;
};

export default function CalendarChoice({
  close,
  calendarList,
  setCalendarList
}: CalendarChoiceProps): React.JSX.Element {
  const {accessToken} = useContext(TokenContext);
  const [isLoading, setIsLoading] = useState();

  async function persistCalendarList(list: Calendar[]) {
    setCalendarList(list);
    await setStoredCalendars(list);
  }

  useEffect(() => {
    const doFetch = async (token: string) => {
      const storedCalendars = await getStoredCalendars();
      setCalendarList(storedCalendars);

      const enabledMap = Object.fromEntries(
        (storedCalendars || []).map(c => {
          return [c.id, c.snEnabled];
        }),
      );

      const calendars = await getCalendars(token);

      await persistCalendarList(
        calendars.map(c => ({...c, snEnabled: enabledMap[c.id]})),
      );
    };

    accessToken && doFetch(accessToken);
  }, [accessToken]);

  const flipCalendar = useCallback(
    (flip: Calendar) => {
      if (calendarList === undefined) return;

      const newList = calendarList.map(c => {
        if (c.id === flip.id) {
          return {...flip, snEnabled: !flip.snEnabled};
        } else {
          return c;
        }
      });
      persistCalendarList(newList);
    },
    [calendarList],
  );

  if (accessToken === undefined) {
    return <></>;
  }

  return (
    <View>
      <Text style={GlobalStyles.headerText}>Choose your calendars:</Text>
      <View style={{borderBottomWidth: 1, marginLeft: 20, marginRight: 20}} />
      {calendarList &&
        calendarList.map(c => (
          <View style={styles.calendarListItem} key={c.id}>
            <Text style={styles.calendarName}>{c.summary}</Text>
            <SNSwitch value={c.snEnabled} onToggle={() => flipCalendar(c)} />
          </View>
        ))}
      <View style={{flexDirection: 'row', justifyContent: 'flex-end'}}>
        <View style={styles.doneButton}>
          <Button title="Done" onPress={close} disabled={calendarList?.filter(c=>c.snEnabled).length == 0}/>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  calendarListItem: {
    marginLeft: 20,
    marginRight: 20,
    paddingTop: 30,
    paddingBottom: 30,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  calendarName: {fontSize: 36},
  doneButton: {
    marginRight: 20,
    marginTop: 30,
    width: 100,
  },
});
