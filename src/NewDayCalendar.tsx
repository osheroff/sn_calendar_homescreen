import { useContext, useEffect, useMemo, useState } from 'react';

import { Platform, StyleSheet } from 'react-native';
import { Canvas, Image, SkImage, useCanvasSize } from 'react-native-skia';
import { CalendarStoreContext } from './CalendarStore';
import drawOffscreen from './DrawOffscreen';

export type DayCalendarProps = {
  setEventHash?: (hash: number) => void;
};

export function NewDayCalendar({
  setEventHash,
}: DayCalendarProps): React.JSX.Element {
  const {
    size: { width, height },
    onLayout,
  } = useCanvasSize();

  const { days, refresh } = useContext(CalendarStoreContext);
  const eventsByDay = useMemo(() => {
    if (days === undefined) return days;

    let totalHeight = 100;

    return days
      .map(day =>
        day.filter((event, index) => {
          let h = 0;
          if (index == 0) h += dayHeight;
          if (event.end.date) {
            h += allDayHeight;
          } else {
            h += eventHeight;
          }
          totalHeight += h;
          return totalHeight < height;
        }),
      )
      .filter(d => d.length > 0);
  }, [days, height]);

  const [image, setImage] = useState<SkImage>();

  useEffect(() => {
    console.log({ width, height });
    if (width == 0 || height == 0) {
      return;
    }

    let hashString = '';

    eventsByDay?.forEach(day => {
      day.forEach(e => {
        const toHash = [e.summary, e.end.date, e.startTimestamp];
        hashString += toHash.map(c => (c ?? '').toString()).join(':');
      });
    });
    if (hashString != '') {
      const image = drawOffscreen(eventsByDay ?? [], width, height);
      console.log(image?.encodeToBytes());
      setImage(image);
    }
  }, [eventsByDay, setEventHash, width, height]);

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

  return (
    <Canvas style={{ flex: 1 }} onLayout={onLayout}>
      {image && (
        <Image image={image} width={width} height={height} x={0} y={0} />
      )}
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
