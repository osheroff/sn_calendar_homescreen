import { useContext } from 'react';
import { TokenContext } from './google';

export type Calendar = {
  summary: string;
  description: string;
  id: string;
  enabled: boolean;
  snEnabled: boolean;
};

export async function getCalendars() {
  const { fetchWithRefresh } = useContext(TokenContext);

  const result = await fetchWithRefresh(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList',
    {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    },
  );

  if (result.status != 200) {
    throw new Error(`error fetching calendars: ${result.status}`);
  }

  const json = await result.json();
  return json.items as Calendar[];
}

export async function getCalendarEntries(
  accessToken: string,
  calendar: Calendar,
) {}
