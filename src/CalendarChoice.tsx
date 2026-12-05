import React, {useCallback, useContext, useEffect, useState} from 'react';
import {StyleSheet, Switch, Text, View} from 'react-native';
import {Calendar, getCalendars} from './Calendar';
import {TokenContext} from './google';
import GlobalStyles from './styles';
import SNSwitch from './SNSwitch';

type CalendarChoiceProps = {
  close: () => void;
};

export default function CalendarChoice({
  close,
}: CalendarChoiceProps): React.JSX.Element {
  const {accessToken} = useContext(TokenContext);
  const [isLoading, setIsLoading] = useState();
  const [calendarList, setCalendarList] = useState<Calendar[]>();

  useEffect(() => {
    const doFetch = async (token: string) => {
      const calendars = await getCalendars(token);
      setCalendarList(calendars.map(c => ({...c, snEnabled: false})));
    };

    accessToken && doFetch(accessToken);
  }, [accessToken]);


  const flipCalendar = useCallback((flip: Calendar) => {
    if ( calendarList === undefined )
      return;

    const newList = calendarList.map(c => {
      if ( c.id === flip.id ) {
        return { ...flip, snEnabled: !flip.snEnabled }
      } else {
        return c
      }
    })
    setCalendarList(newList)
  },[calendarList])

  if (accessToken === undefined) {
    return <></>;
  }

  return (
    <View style={{paddingTop: 70}}>
      <Text style={GlobalStyles.headerText}>Choose your calendars:</Text>
      <View style={{borderBottomWidth: 1, marginLeft: 20, marginRight: 20}} />
      {calendarList &&
        calendarList.map(c => (
          <View style={styles.calendarListItem} key={c.id}>
            <Text style={styles.calendarName}>{c.summary}</Text>
            <SNSwitch value={c.snEnabled} onToggle={() => flipCalendar(c)} />
          </View>
        ))}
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
});
