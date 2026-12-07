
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
