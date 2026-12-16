import { useContext, useEffect, useMemo } from 'react';

import { format } from 'date-fns';
import { Platform, StyleSheet, useWindowDimensions } from 'react-native';
import { Canvas, Fill, Line, matchFont, Text } from 'react-native-skia';
import { CalendarStoreContext } from './CalendarStore';
import { formatEventLength } from './Event';
import { generateHash } from './util';

export type DayCalendarProps = {
  setEventHash?: (hash: number) => void;
};

export function DayCalendar({
  setEventHash,
}: DayCalendarProps): React.JSX.Element {
  const { height: pageHeight, width } = useWindowDimensions();

  const { days, refresh } = useContext(CalendarStoreContext);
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
          return totalHeight < pageHeight;
        }),
      )
      .filter(d => d.length > 0);
  }, [days, pageHeight]);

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
      color: '#000',
      fontWeight: 600,
      marginTop: 15,
      marginBottom: 8,
    },
    eventTime: {
      fontFamily: 'monospace',
      fontSize: 24,
      color: '#666',
      marginTop: 20,
    },
    eventSummary: { fontFamily, fontSize: 24, color: '#000' },
    eventDetails: { fontFamily, fontSize: 24, color: '#666', marginTop: 10 },
  };

  const dayOfWeekFont = matchFont(styles.dayOfWeek);
  const dateHeaderFont = matchFont(styles.dateHeader);
  const eventTimeFont = matchFont(styles.eventTime);
  const eventSummaryFont = matchFont(styles.eventSummary);
  const eventDetailsFont = matchFont(styles.eventDetails);

  let nextHeight = 0;
  const marginX = 0;

  return (
    <Canvas style={{ width: width, height: pageHeight - 40 }}>
      <Fill color="white" />

      {eventsByDay &&
        eventsByDay.map((day, index) => {
          const e = day[0];
          const dt = new Date(e.startTimestamp ?? 0);
          const dayOfWeek = format(dt, 'EEEE').toUpperCase();
          const dayAndMonth = format(dt, 'd LLLL');

          const bumpY = (...h: number[]) => {
            nextHeight += h.reduce((a, b) => a + b, 0);
            return nextHeight;
          };

          if (index > 0) {
            bumpY(40);
          }

          return (
            <>
              <Text
                x={marginX}
                y={bumpY(styles.dayOfWeek.fontSize)}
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
                color={styles.dateHeader.color}
              />
              <Line
                p1={{
                  x: marginX,
                  y: bumpY(styles.dateHeader.marginBottom),
                }}
                p2={{
                  x: width - 100,
                  y: bumpY(0),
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
                if (index == 0) {
                  bumpY(20);
                }

                return (
                  <>
                    <Text
                      x={marginX}
                      y={bumpY(
                        styles.eventTime.marginTop,
                        styles.eventTime.fontSize,
                      )}
                      font={eventTimeFont}
                      text={startTime}
                      color={styles.eventTime.color}
                    />
                    <Text
                      x={marginX + 160}
                      y={bumpY(0)}
                      font={eventSummaryFont}
                      text={e.summary}
                      color={styles.eventTime.color}
                    />
                    <Text
                      x={marginX + 160}
                      y={bumpY(
                        styles.eventDetails.fontSize,
                        styles.eventDetails.marginTop,
                      )}
                      color={styles.eventDetails.color}
                      font={eventDetailsFont}
                      text={length}
                    />
                    {index < day.length - 1 && (
                      <Line
                        p1={{ x: marginX, y: bumpY(30) }}
                        p2={{ x: width - 100, y: bumpY(0) }}
                        color="#aaa"
                      />
                    )}
                  </>
                );
              })}
            </>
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

const dayHeight = styles.header1.fontSize + styles.header.paddingBottom;
const eventHeight =
  styles.eventTimeText.fontSize * 2 +
  styles.event.paddingTop +
  styles.event.paddingBottom;
const allDayHeight = eventHeight - styles.eventTimeText.fontSize;
