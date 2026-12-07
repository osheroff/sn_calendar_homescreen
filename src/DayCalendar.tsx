import {useContext, useEffect, useMemo, useState} from 'react';
import {Calendar} from './Calendar';
import {TokenContext} from './google';

import type {Event} from './Event';
import {StyleSheet, Text, View} from 'react-native';
import {format} from 'date-fns';

export type DayCalendarProps = {
  calendarList?: Calendar[];
};

export function DayCalendar({
  calendarList,
}: DayCalendarProps): React.JSX.Element {
  const [eventList, setEventList] = useState<Event[]>();
  const {accessToken} = useContext(TokenContext);

  async function fetchCalendarEntries(calendar: Calendar) {
    let now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    now.setTime(now.getTime() + 86400);
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const params = new URLSearchParams({
      timeMin: today.toISOString(),
      maxResults: '20',
      singleEvents: 'true',
      orderBy: 'startTime',
    }).toString();

    const resp = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${calendar.id}/events?${params}`,
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + accessToken,
        },
      },
    );

    if (resp.status != 200) {
      return [];
    }

    const json = await resp.json();
    return json.items as Event[];
  }
  function processEventList(events: Event[]) {
    return events.map(e => {
      let newEvent = {...e};
      if (e.start.dateTime) {
        const date = Date.parse(e.start.dateTime);
        newEvent.startTimestamp = date;
        newEvent.startDate = new Date(date).toDateString();
      } else if (e.start.date) {
        const date = new Date(e.start.date);
        newEvent.startTimestamp = date.getTime();
        newEvent.startDate = date.toDateString();
      }
      return newEvent;
    });
  }

  function fetchDayEntries(calendars: Calendar[]) {
    let eventList: Event[] = [];

    const promises = calendars.map(async c => {
      const entries = await fetchCalendarEntries(c);
      eventList = eventList.concat(...entries);
      setEventList(processEventList(eventList));
      console.log(eventList);
    });
  }

  useEffect(() => {
    if (calendarList !== undefined) {
      fetchDayEntries(calendarList);
    }
  }, [calendarList]);

  const sortedEvents = useMemo(() => {
    if (eventList === undefined) return eventList;

    return eventList.toSorted((a, b) => {
      return (a.startTimestamp ?? -1) - (b.startTimestamp ?? -1);
    });
  }, [eventList]);

  const eventsByDay = useMemo(() => {
    if (sortedEvents === undefined) return undefined;

    let day: Event[] | undefined = undefined;
    let days: Event[][] = [];

    sortedEvents.forEach(e => {
      if (e.startDate === undefined) return;

      if (day == undefined) {
        day = [e];
      } else if (day[0].startDate == e.startDate) {
        day.push(e);
      } else {
        days.push(day);
        day = [e];
      }
    });
    if (day) days.push(day);

    return days;
  }, [sortedEvents]);

  return (
    <View>
      {(eventsByDay ?? []).map(day => {
        const e = day[0];
        const dt = new Date(e.startTimestamp ?? 0);
        const dayOfWeek = format(dt, 'EEEE').toUpperCase();
        const dayAndMonth = format(dt, 'd LLLL');

        return (
          <View>
            <View style={styles.header}>
              <Text style={styles.header1}>{dayOfWeek}</Text>
              <Text style={styles.header2}>{dayAndMonth}</Text>
            </View>
            {day.map(e => {
              const thisDt = new Date(e.startTimestamp ?? 0);
              const startTime = format(thisDt, 'HH:mm');
              const length = e.end

              return (
                <View style={styles.event}>
                  <View style={styles.eventTime}>
                    <Text style={styles.eventTimeText}>{startTime}</Text>
                  </View>
                  <View style={styles.eventDescription}>
                    <Text style={styles.eventSummary}>{e.summary}</Text>
                    <Text style={styles.eventDetails}>length</Text>
                  </View>
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  header: {borderBottomWidth: 1, paddingBottom: 40},
  header1: {fontSize: 20, color: '#999'},
  header2: {fontSize: 40, color: '#000', fontWeight: '600'},
  event: {
    flexDirection: 'row',
    paddingTop: 20,
    paddingBottom: 20,
    borderBottomColor: '#bbb',
    borderBottomWidth: 1,
    marginBottom: 20,
  },
  eventTime: {marginRight: 40},
  eventTimeText: {fontFamily: 'monospace', fontSize: 18, color: '#666'},
  eventDescription: {},
  eventSummary: {fontSize: 18, fontWeight: 'semibold'},
  eventDetails: {fontSize: 18, color: '#666'},
});
