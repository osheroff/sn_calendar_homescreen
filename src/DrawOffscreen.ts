import { format } from 'date-fns';
import { matchFont, Skia } from 'react-native-skia';
import { CalendarDay } from './CalendarStore';
import { formatEventLength } from './Event';
import { log } from './util';

const fontFamily = 'Helvetica';
const s = {
  dayOfWeek: {
    fontFamily,
    fontSize: 20,
    color: '#999',
  },
  dateHeader: {
    fontFamily,
    fontSize: 36,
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

function eventsByDay(days: CalendarDay[], pageHeight: number) {
  if (days === undefined) return days;
  const dayHeight =
    s.dayOfWeek.fontSize +
    s.dateHeader.fontSize +
    s.dateHeader.marginTop +
    s.dateHeader.marginBottom;
  const eventHeight = s.eventTime.fontSize * 2 + s.eventTime.marginTop;
  const allDayHeight = eventHeight - s.eventTime.fontSize;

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

  const events = eventsByDay(days, height);

  const paint = Skia.Paint();
  const [lightGray, white, black, darkGray] = [
    Skia.Color('#999999'),
    Skia.Color('#ffffff'),
    Skia.Color('#000000'),
    Skia.Color('#666666'),
  ];

  // white background
  paint.setColor(white);
  canvas.drawRect({ x: 0, y: 0, width: width, height: height }, paint);

  let nextHeight = 0;

  const dayOfWeekFont = matchFont(s.dayOfWeek);
  const dateFont = matchFont(s.dateHeader);
  const eventTimeFont = matchFont(s.eventTime);
  const eventSummaryFont = matchFont(s.eventSummary);

  events.forEach((day, index) => {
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

    paint.setColor(lightGray);
    canvas.drawText(
      dayOfWeek,
      0,
      bumpY(s.dayOfWeek.fontSize),
      paint,
      dayOfWeekFont,
    );

    paint.setColor(black);
    canvas.drawText(
      dayAndMonth,
      0,
      bumpY(s.dateHeader.fontSize, s.dateHeader.marginTop),
      paint,
      dateFont,
    );

    paint.setColor(darkGray);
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

      paint.setColor(black);
      canvas.drawText(
        startTime,
        0,
        bumpY(s.eventTime.marginTop, s.eventTime.fontSize),
        paint,
        eventTimeFont,
      );

      canvas.drawText(e.summary, 160, bumpY(0), paint, eventSummaryFont);

      if (length) {
        paint.setColor(darkGray);
        canvas.drawText(
          length,
          160,
          bumpY(s.eventDetails.fontSize, s.eventDetails.marginTop),
          paint,
          eventSummaryFont,
        );
      }

      if (index < day.length - 1) {
        paint.setColor(lightGray);
        canvas.drawLine(0, bumpY(30), width, bumpY(0), paint);
      }
    });
  });
  surface?.flush();
  return surface?.makeImageSnapshot();
}
