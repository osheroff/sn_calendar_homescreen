import { useContext, useEffect, useMemo, useState } from 'react';

import { format } from 'date-fns';
import { Platform, StyleSheet, View } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import { Canvas, Line, matchFont, Text } from 'react-native-skia';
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
  const [pageWidth, setPageWidth] = useState<number>(1404);
  const [maxPageHeight, setMaxPageHeight] = useState<number>(1872);

  const { days, refresh } = useContext(CalendarStoreContext);

  useEffect(() => {
    async function getMaxHeight() {
      if (await DeviceInfo.isEmulator()) {
        return;
      }

      const res = await PluginCommAPI.getPageDisplaySize();
      if (res && res.result) {
        setMaxPageHeight(res.result.height / 2);
        setPageWidth(res.result.width / 2);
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

  const fontFamily = Platform.select({
    ios: 'Helvetica',
    default: 'Helvetica',
  });

  const styles = {
    dayOfWeek: {
      fontFamily,
      fontSize: 20,
      color: '#999',
    },
    dateHeader: {
      fontFamily,
      fontSize: 36,
      color: '#999',
      fontWeight: 600,
      marginTop: 5,
      marginBottom: 20,
    },
    eventTime: {
      fontFamily: 'monospace',
      fontSize: 24,
      color: '#666',
      marginTop: 30,
    },
    eventSummary: { fontFamily, fontSize: 24, fontWeight: 400 },
    eventDetails: { fontFamily, fontSize: 24, color: '#666' },
  };

  const dayOfWeekFont = matchFont(styles.dayOfWeek);
  const dateHeaderFont = matchFont(styles.dateHeader);
  const eventTimeFont = matchFont(styles.eventTime);
  const eventSummaryFont = matchFont(styles.eventSummary);
  const eventDetailsFont = matchFont(styles.eventDetails);

  let nextHeight = 0;
  const marginX = 30;

  return (
    <Canvas width={pageWidth} height={maxPageHeight}>
      {eventsByDay &&
        eventsByDay.map(day => {
          const headerY = nextHeight;
          const e = day[0];
          const dt = new Date(e.startTimestamp ?? 0);
          const dayOfWeek = format(dt, 'EEEE').toUpperCase();
          const dayAndMonth = format(dt, 'd LLLL');

          const bumpY = (...h: number[]) => {
            nextHeight += h.reduce((a, b) => a + b, 0);
            return nextHeight;
          };

          nextHeight +=
            styles.dateHeader.fontSize +
            styles.dateHeader.marginTop +
            styles.dateHeader.marginBottom +
            styles.dayOfWeek.fontSize;

          return (
            <View>
              <Text
                x={marginX}
                y={bumpY(0)}
                font={dayOfWeekFont}
                text={dayOfWeek}
                color={styles.dayOfWeek.color}
              />
              <Text
                x={marginX}
                y={bumpY(
                  styles.dateHeader.fontSize,
                  styles.dateHeader.marginTop,
                )}
                font={dateHeaderFont}
                text={dayAndMonth}
              />
              <Line
                p1={{
                  x: marginX,
                  y: bumpY(
                    styles.dateHeader.marginBottom,
                    styles.dateHeader.fontSize,
                  ),
                }}
                p2={{
                  x: 800,
                  y: nextHeight,
                }}
              />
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
                  <>
                    <Text
                      x={marginX}
                      y={bumpY(styles.eventTime.marginTop)}
                      font={eventTimeFont}
                      text={startTime}
                    />
                    {/*
                    <View style={styles.eventDescription}>
                      <Text style={styles.eventSummary}>{e.summary}</Text>
                      <Text style={styles.eventDetails}>{length}</Text>
                    </View> */}
                  </>
                );
              })}
            </View>
          );
        })}
    </Canvas>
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
