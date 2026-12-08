import {useContext, useEffect, useMemo, useState} from 'react';
import {Calendar} from './Calendar';
import {TokenContext} from './google';

import type {Event} from './Event';
import {StyleSheet, Text, View} from 'react-native';
import {format} from 'date-fns';

export type DayCalendarProps = {
  calendarList?: Calendar[];
};

function formatLength(lengthSeconds: number) {
  let arr = [];

  const lengthDays = Math.floor(lengthSeconds / 86400);

  if (lengthDays) {
    arr.push(`${lengthDays} ${lengthDays == 1 ? 'day' : 'days'}`);
  }

  const lengthHours = Math.floor((lengthSeconds % 86400) / 3600);
  if (lengthHours) {
    arr.push(`${lengthHours} ${lengthHours == 1 ? 'hour' : 'hours'}`);
  }

  const lengthMinutes = Math.floor((lengthSeconds % 3600) / 60);
  if (lengthMinutes) {
    arr.push(`${lengthMinutes} minutes`);
  }
  return arr.join(',');
}

export function DayCalendar({
  calendarList,
}: DayCalendarProps): React.JSX.Element {
  const [eventList, setEventList] = useState<Event[]>();
  const {accessToken, fetchWithRefresh} = useContext(TokenContext);

  async function fetchCalendarEntries(
    calendar: Calendar,
    fetchWithRefresh: any,
  ) {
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

    const resp = await fetchWithRefresh(
      `https://www.googleapis.com/calendar/v3/calendars/${calendar.id}/events?${params}`,
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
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

  function fetchDayEntries(calendars: Calendar[], fetchWithRefresh: any) {
    let eventList: Event[] = [];

    const promises = calendars.map(async c => {
      const entries = await fetchCalendarEntries(c, fetchWithRefresh);
      eventList = eventList.concat(...entries);
      setEventList(processEventList(eventList));
    });
  }

  const [fetchCount, setFetchCount] = useState(0);
  useEffect(() => {
    if (fetchCount == 0 && calendarList !== undefined) {
      setFetchCount(1);
      fetchDayEntries(calendarList, fetchWithRefresh);
    }
  }, [calendarList, fetchWithRefresh, fetchCount]);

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

  let renderedHeight = 0;
  return (
    <View>
      {eventsByDay &&
        eventsByDay.map(day => {
          const e = day[0];
          const dt = new Date(e.startTimestamp ?? 0);
          const dayOfWeek = format(dt, 'EEEE').toUpperCase();
          const dayAndMonth = format(dt, 'd LLLL');

          return (
            <View>
              <View style={styles.header}>
                <Text style={styles.header1}>{dayOfWeek}</Text>
                <Text style={styles.header2}>{dayAndMonth}</Text>
                {day.map((e, index) => {
                  const thisDt = new Date(e.startTimestamp ?? 0);
                  let startTime: string;
                  let length = '';
                  if (e.end.date) {
                    startTime = 'All Day';
                  } else {
                    startTime = format(thisDt, 'HH:mm');
                    if (e.end.dateTime && e.startTimestamp) {
                      let arr = [];
                      const lengthSeconds =
                        (Date.parse(e.end.dateTime) - e.startTimestamp) / 1000;
                      length = formatLength(lengthSeconds);
                    }
                  }

                  return (
                    <View
                      style={[
                        styles.event,
                        {borderBottomWidth: index == day.length - 1 ? 0 : 1},
                      ]}>
                      <View style={styles.eventTime}>
                        <Text style={styles.eventTimeText}>{startTime}</Text>
                      </View>
                      <View style={styles.eventDescription}>
                        <Text style={styles.eventSummary}>{e.summary}</Text>
                        <Text style={styles.eventDetails}>{length}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
    </View>
  );
}
const styles = StyleSheet.create({
  header: {paddingBottom: 40},
  header1: {fontSize: 20, color: '#999'},
  header2: {
    fontSize: 40,
    color: '#000',
    fontWeight: '600',
    marginTop: 5,
    marginBottom: 30,
    borderBottomWidth: 1,
  },
  event: {
    flexDirection: 'row',
    paddingTop: 15,
    paddingBottom: 15,
    borderBottomColor: '#bbb',
    marginBottom: 20,
  },
  eventTime: {marginRight: 40, width: 120},
  eventTimeText: {fontFamily: 'monospace', fontSize: 26, color: '#666'},
  eventDescription: {},
  eventSummary: {fontSize: 26, fontWeight: 'semibold'},
  eventDetails: {fontSize: 26, color: '#666'},
});
