import React, {useContext, useEffect, useState} from 'react';
import {StyleSheet, Switch, Text, View} from 'react-native';
import {Calendar, getCalendars} from './Calendar';
import {TokenContext} from './google';
import GlobalStyles from './styles';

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
      setCalendarList(await getCalendars(token));
    };

    accessToken && doFetch(accessToken);
  }, [accessToken]);

  if (accessToken === undefined) {
    return <></>;
  }

  return (
    <View>
      <Text style={GlobalStyles.headerText}>Choose your calendars:</Text>
      <View style={{borderBottomWidth: 1, marginLeft: 20, marginRight: 20}} />
      {calendarList &&
        calendarList.map(c => (
          <View style={styles.calendarListItem}>
            <Text style={styles.calendarName}>{c.summary}</Text>
            <Switch></Switch>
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
    flexDirection: "row",
    justifyContent: "space-between"
  },
  calendarName: {fontSize: 24},
});
