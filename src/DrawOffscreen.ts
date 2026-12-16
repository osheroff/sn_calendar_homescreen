import { format } from 'date-fns';
import { matchFont, SkFont, Skia } from 'react-native-skia';
import { CalendarDay } from './CalendarStore';
import { formatEventLength } from './Event';
import { log } from './util';

const fontFamily = 'Helvetica';
const s = {
  dayOfWeek: {
    fontFamily,
    fontSize: 20,
    color: '#999999',
  },
  dateHeader: {
    fontFamily,
    fontSize: 36,
    fontWeight: 600,
    marginTop: 15,
    marginBottom: 8,
    color: '#000000',
  },
  eventTime: {
    fontFamily: 'monospace',
    fontSize: 24,
    color: '#666666',
    marginTop: 20,
  },
  eventSummary: { fontFamily, fontSize: 24, color: '#000', marginTop: 20 },
  eventDetails: { fontFamily, fontSize: 24, color: '#666', marginTop: 10 },
};

type FontClass = {
  fontFamily: string;
  fontSize: number;
  color: string;
  marginTop?: number;
  marginBottom?: number;
  font?: SkFont;
};

function calcHeight(f: FontClass): number {
  return f.fontSize + (f.marginTop ?? 0) + (f.marginBottom ?? 0);
}

export function eventsByDay(days: CalendarDay[], pageHeight: number) {
  if (days === undefined) return days;

  const dayHeight = calcHeight(s.dayOfWeek) + calcHeight(s.dateHeader) + 40;
  const eventHeight = calcHeight(s.eventTime) + calcHeight(s.eventDetails);
  const allDayHeight = calcHeight(s.eventTime);

  let totalHeight = 40;

  return days
    .map(day =>
      day.filter((event, index) => {
        let height = 20;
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
}

export default function drawOffscreen(
  days: CalendarDay[],
  width: number,
  height: number,
) {
  const surface = Skia.Surface.MakeOffscreen(width, height);
  const canvas = surface?.getCanvas();
  if (canvas === undefined) {
    log("couldn't get canvas!");
    return;
  }

  const fonts = Object.fromEntries(
    Object.entries(s).map(([key, dict]) => {
      const newDict = { ...dict, font: matchFont(dict) };
      return [key, newDict];
    }),
  );

  const paint = Skia.Paint();

  // white background
  paint.setColor(Skia.Color('#ffffff'));
  canvas.drawRect({ x: 0, y: 0, width: width, height: height }, paint);

  let nextHeight = 0;

  days.forEach((day, index) => {
    const e = day[0];
    const dt = new Date(e.startTimestamp ?? 0);
    const dayOfWeek = format(dt, 'EEEE').toUpperCase();
    const dayAndMonth = format(dt, 'd LLLL');

    const bumpY = (...h: number[]) => {
      nextHeight += h.reduce((a, b) => a + b, 0);
      return nextHeight;
    };

    const drawText = (
      text: string,
      font: FontClass,
      x?: number,
      saveY?: boolean,
    ) => {
      if (!font.font) {
        return;
      }
      const savedY = nextHeight;
      paint.setColor(Skia.Color(font.color));
      canvas.drawText(
        text,
        x ?? 0,
        bumpY(font.marginTop ?? 0, font.fontSize),
        paint,
        font.font,
      );

      bumpY(font.marginBottom ?? 0);
      if (saveY) nextHeight = savedY;
    };

    if (index > 0) {
      bumpY(40);
    }

    drawText(dayOfWeek, fonts.dayOfWeek);
    drawText(dayAndMonth, fonts.dateHeader);

    paint.setColor(Skia.Color('#666666'));
    canvas.drawLine(
      0,
      bumpY(s.dateHeader.marginBottom),
      width,
      nextHeight,
      paint,
    );

    day.forEach((e, index) => {
      const thisDt = new Date(e.startTimestamp ?? 0);
      let startTime: string;
      let length = '';

      if (e.end.date) {
        startTime = 'All Day';
      } else {
        startTime = format(thisDt, 'HH:mm');
        if (e.end.dateTime && e.startTimestamp) {
          const lengthSeconds =
            (Date.parse(e.end.dateTime) - e.startTimestamp) / 1000;
          length = formatEventLength(lengthSeconds);
        }
      }

      if (index == 0) {
        bumpY(20);
      }

      drawText(startTime, fonts.eventTime, 0, true);
      drawText(e.summary, fonts.eventSummary, 160);

      if (length) {
        paint.setColor(Skia.Color('#666666'));

        drawText(length, fonts.eventDetails, 160);
      }

      if (index < day.length - 1) {
        paint.setColor(Skia.Color('#999999'));
        canvas.drawLine(0, bumpY(30), width, bumpY(0), paint);
      }
    });
  });

  surface?.flush();
  return surface?.makeImageSnapshot();
}
