import AsyncStorage from '@react-native-async-storage/async-storage';
import {Calendar} from './Calendar';
import type {Event} from './Event';
import {createContext, useCallback, useContext, useMemo, useState} from 'react';
import {TokenContext, TokenProps} from './google';
import {log} from './util';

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
};

export const CalendarStoreContext = createContext<CalendarStoreContextProps>({
  refresh: async () => {},
  days: [],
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

async function fetchAllEntries(
  calendars: Calendar[],
  fetchWithRefresh: any,
  setEventList: any,
) {
  if (fetchWithRefresh === undefined) return;

  const promises = calendars.map(async c => {
    return await fetchCalendarEntries(c, fetchWithRefresh);
  });

  const eventList = (await Promise.all(promises)).flatMap(e => e);
  setEventList(processEventList(eventList));
}

export function useCalendarStoreState(
  tokenState: TokenProps,
  calendarList?: Calendar[],
): CalendarStoreContextProps {
  const [eventList, setEventList] = useState<Event[]>();

  const fetchWithRefresh = tokenState.fetchWithRefresh;

  const refresh = useCallback(() => {
    if (calendarList && fetchWithRefresh)
      fetchAllEntries(calendarList, fetchWithRefresh, setEventList);
  }, [fetchWithRefresh, calendarList]);

  const sortedEvents = useMemo(() => {
    if (eventList === undefined) return eventList;

    return [...eventList].sort((a, b) => {
      return (a.startTimestamp ?? -1) - (b.startTimestamp ?? -1);
    });
  }, [eventList]);

  console.log('sortedEvents', sortedEvents);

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

  console.log('eventsByDay', eventsByDay);
  return {refresh, days: eventsByDay};
}
