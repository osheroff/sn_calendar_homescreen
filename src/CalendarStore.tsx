import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Calendar } from './Calendar';
import type { Event } from './Event';
import { TokenProps } from './google';
import { log } from './util';

export async function getStoredCalendars() {
  const json = await AsyncStorage.getItem('sn-calendars.calendarList');
  if (json === null) return undefined;

  return JSON.parse(json) as Calendar[];
}

export async function setStoredCalendars(calendars: Calendar[]) {
  await AsyncStorage.setItem(
    'sn-calendars.calendarList',
    JSON.stringify(calendars),
  );
}

export type CalendarDay = Event[];

export type CalendarStoreContextProps = {
  refresh: () => void;
  days?: CalendarDay[];
  calendarList?: Calendar[];
  setCalendarList: (calendars?: Calendar[]) => void;
};

export const CalendarStoreContext = createContext<CalendarStoreContextProps>({
  refresh: async () => {},
  days: [],
  calendarList: undefined,
  setCalendarList: c => {},
});

async function fetchCalendarEntries(calendar: Calendar, fetchWithRefresh: any) {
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
    let newEvent = { ...e };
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

async function fetchAllEntries(
  calendars: Calendar[],
  fetchWithRefresh: any,
  setEventList: any,
) {
  if (fetchWithRefresh === undefined) return;

  const promises = calendars
    .filter(c => c.snEnabled)
    .map(async c => {
      return await fetchCalendarEntries(c, fetchWithRefresh);
    });

  const eventList = (await Promise.all(promises)).flatMap(e => e);
  setEventList(processEventList(eventList));
}

export function useCalendarStoreState(
  tokenState: TokenProps,
): CalendarStoreContextProps {
  const [calendarList, setCalendarList] = useState<Calendar[]>();
  const [eventList, setEventList] = useState<Event[]>();

  const fetchWithRefresh = tokenState.fetchWithRefresh;

  const refresh = useCallback(() => {
    log('enter refresh', {
      calendarListLength: calendarList?.length,
      fetchWithRefresh,
    });

    if (calendarList && fetchWithRefresh)
      fetchAllEntries(calendarList, fetchWithRefresh, setEventList);
  }, [fetchWithRefresh, calendarList]);

  useEffect(() => refresh(), [calendarList]);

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

    return days;
  }, [sortedEvents]);

  return { refresh, days: eventsByDay, calendarList, setCalendarList };
}
