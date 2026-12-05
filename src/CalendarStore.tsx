import AsyncStorage from '@react-native-async-storage/async-storage';
import { Calendar } from "./Calendar";

export async function getStoredCalendars() {
  const json = await AsyncStorage.getItem("sn-calendars.calendarList")
  if ( json === null )
    return undefined

  console.log("calendar-list", json);
  return JSON.parse(json) as Calendar[]
}

export async function setStoredCalendars(calendars: Calendar[]) {
  await AsyncStorage.setItem("sn-calendars.calendarList", JSON.stringify(calendars))
}
