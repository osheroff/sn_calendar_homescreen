import {useContext, useEffect, useMemo, useState} from 'react';
import {Calendar} from './Calendar';
import {TokenContext} from './google';

import {formatEventLength, type Event} from './Event';
import {StyleSheet, Text, View} from 'react-native';
import {format} from 'date-fns';
import {PluginCommAPI} from 'sn-plugin-lib';
import {log} from './util';

export type DayCalendarProps = {
  calendarList?: Calendar[];
};

export function DayCalendar({
  calendarList,
}: DayCalendarProps): React.JSX.Element {
  const [eventList, setEventList] = useState<Event[]>();
  const [maxPageHeight, setMaxPageHeight] = useState<number>(936);
  const {accessToken, fetchWithRefresh} = useContext(TokenContext);

  useEffect(() => {
    async function getMaxHeight() {
      const res = await PluginCommAPI.getPageDisplaySize();
      if ( res && res.result ) {
        setMaxPageHeight(res.result.height / 2)
      }
    }

    getMaxHeight();
  }, []);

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

  function fetchAllEntries(calendars: Calendar[], fetchWithRefresh: any) {
    let eventList: Event[] = [];

    calendars.map(async c => {
      const entries = await fetchCalendarEntries(c, fetchWithRefresh);
      eventList = eventList.concat(...entries);
      setEventList(processEventList(eventList));
    });
  }

  const [fetchCount, setFetchCount] = useState(0);

  useEffect(() => {
    if (fetchCount == 0 && calendarList !== undefined) {
      setFetchCount(1);
      fetchAllEntries(calendarList, fetchWithRefresh);
    }
  }, [calendarList, fetchWithRefresh, fetchCount]);

  const sortedEvents = useMemo(() => {
    if (eventList === undefined) return eventList;

    return [...eventList].sort((a, b) => {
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

    if (days.length == 0) return [];

    const heights = days.map(
      day =>
        dayHeight +
        day.reduce(
          (sum, e) => sum + (e.end.date ? allDayHeight : eventHeight),
          0,
        ),
    );

    let totalHeight = 100; // from header, footer, etc
    let fittedDays = [days[0]];

    heights.slice(1).forEach((height, index) => {
      if (height + totalHeight < maxPageHeight) {
        fittedDays.push(days[index + 1]);
        totalHeight += height;
        days[index + 1].totalHeight = totalHeight
      } else {
        // if Wednesday don't fit, don't push thursday
        totalHeight = maxPageHeight;
      }
    });

    return fittedDays;
  }, [sortedEvents, maxPageHeight]);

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
                <Text style={styles.header1}>{dayOfWeek} {day.totalHeight}</Text>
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
                      length = formatEventLength(lengthSeconds);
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
  header: {paddingBottom: 30},
  header1: {fontSize: 20, color: '#999'},
  header2: {
    fontSize: 36,
    color: '#000',
    fontWeight: '600',
    marginTop: 5,
    marginBottom: 20,
    borderBottomWidth: 1,
  },
  event: {
    flexDirection: 'row',
    paddingTop: 15,
    paddingBottom: 35,
    borderBottomColor: '#bbb',
  },
  eventTime: {marginRight: 40, width: 120},
  eventTimeText: {fontFamily: 'monospace', fontSize: 24, color: '#666'},
  eventDescription: {},
  eventSummary: {fontSize: 24, fontWeight: 'semibold'},
  eventDetails: {fontSize: 24, color: '#666'},
});

const dayHeight = styles.header1.fontSize + styles.header.paddingBottom;
const eventHeight = (styles.eventTimeText.fontSize * 2) + styles.event.paddingTop + styles.event.paddingBottom;
const allDayHeight = eventHeight - styles.eventTimeText.fontSize;