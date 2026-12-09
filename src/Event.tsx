
type EventPerson = {
    email: string;
    displayName: string;
}

type EventDate = {
    date: string;
    dateTime: string;
    timeZone: string
}

export type Event = {
  id: string;
  summary: string;
  description: string;
  location: string;
  organizer: EventPerson;
  start: EventDate;
  end: EventDate;
  startTimestamp?: number;
  startDate?: string;
  atendees: EventPerson[];
}

export function formatEventLength(lengthSeconds: number) {
  let arr = [];

  const lengthDays = Math.floor(lengthSeconds / 86400);

  if (lengthDays) {
    arr.push(`${lengthDays} ${lengthDays == 1 ? 'day' : 'days'}`);
  }

  const lengthHours = Math.floor((lengthSeconds % 86400) / 3600);
  if (lengthHours) {
    arr.push(`${lengthHours} ${lengthHours == 1 ? 'hour' : 'hours'}`);
  }

  const lengthMinutes = Math.floor((lengthSeconds % 3600) / 60);
  if (lengthMinutes) {
    arr.push(`${lengthMinutes} minutes`);
  }
  return arr.join(',');
}

