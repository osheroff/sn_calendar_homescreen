import { useContext, useEffect, useMemo, useState } from 'react';

import { format } from 'date-fns';
import { StyleSheet, Text, View } from 'react-native';
import { PluginCommAPI } from 'sn-plugin-lib';
import { CalendarStoreContext } from './CalendarStore';
import { formatEventLength } from './Event';
import { generateHash } from './util';

export type DayCalendarProps = {
  setEventHash?: (hash: number) => void;
};

export function DayCalendar({
  setEventHash,
}: DayCalendarProps): React.JSX.Element {
  const [maxPageHeight, setMaxPageHeight] = useState<number>(936);

  const { days, refresh } = useContext(CalendarStoreContext);

  useEffect(() => {
    async function getMaxHeight() {
      const res = await PluginCommAPI.getPageDisplaySize();
      if (res && res.result) {
        setMaxPageHeight(res.result.height / 2);
      }
    }

    getMaxHeight();
  }, []);

  const eventsByDay = useMemo(() => {
    if (days === undefined) return days;

    let totalHeight = 100;

    return days
      .map(day =>
        day.filter((event, index) => {
          let height = 0;
          if (index == 0) height += dayHeight;
          if (event.end.date) {
            height += allDayHeight;
          } else {
            height += eventHeight;
          }
          totalHeight += height;
          return totalHeight < maxPageHeight;
        }),
      )
      .filter(d => d.length > 0);
  }, [days, maxPageHeight]);

  useEffect(() => {
    if (!setEventHash) return;

    let hashString = '';
    eventsByDay?.forEach(day => {
      day.forEach(e => {
        const toHash = [e.summary, e.end.date, e.startTimestamp];
        hashString += toHash.map(c => (c ?? '').toString()).join(':');
      });
    });
    if (hashString != '') {
      setEventHash(generateHash(hashString));
    }
  }, [eventsByDay, setEventHash]);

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
                      length = formatEventLength(lengthSeconds);
                    }
                  }

                  return (
                    <View
                      style={[
                        styles.event,
                        { borderBottomWidth: index == day.length - 1 ? 0 : 1 },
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
  header: { paddingBottom: 30 },
  header1: { fontSize: 20, color: '#999' },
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
  eventTime: { marginRight: 40, width: 120 },
  eventTimeText: { fontFamily: 'monospace', fontSize: 24, color: '#666' },
  eventDescription: {},
  eventSummary: { fontSize: 24, fontWeight: 'semibold' },
  eventDetails: { fontSize: 24, color: '#666' },
});

const dayHeight = styles.header1.fontSize + styles.header.paddingBottom;
const eventHeight =
  styles.eventTimeText.fontSize * 2 +
  styles.event.paddingTop +
  styles.event.paddingBottom;
const allDayHeight = eventHeight - styles.eventTimeText.fontSize;
