import { useContext, useEffect, useMemo, useState } from 'react';

import { Canvas, Image, SkImage, useCanvasSize } from 'react-native-skia';
import { CalendarStoreContext } from './CalendarStore';
import drawOffscreen, { eventsByDay } from './DrawOffscreen';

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
  const byDay = useMemo(() => eventsByDay(days ?? [], height), [days, height]);

  const [image, setImage] = useState<SkImage>();

  useEffect(() => {
    if (width == 0 || height == 0) {
      return;
    }

    let hashString = '';

    byDay.forEach(day => {
      day.forEach(e => {
        const toHash = [e.summary, e.end.date, e.startTimestamp];
        hashString += toHash.map(c => (c ?? '').toString()).join(':');
      });
    });

    if (hashString != '') {
      const image = drawOffscreen(byDay ?? [], width, height);
      setImage(image);
    }
  }, [byDay, setEventHash, width, height]);

  return (
    <Canvas style={{ flex: 1 }} onLayout={onLayout}>
      {image && (
        <Image image={image} width={width} height={height} x={0} y={0} />
      )}
    </Canvas>
  );
}
