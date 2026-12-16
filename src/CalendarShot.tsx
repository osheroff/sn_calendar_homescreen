import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import {
  drawOffscreen,
  makeOffscreenSurface,
} from 'react-native-skia/lib/commonjs/headless';
import { ViewShotRef } from 'react-native-view-shot';
import { CalendarStoreContext } from './CalendarStore';
import { DayCalendar } from './DayCalendar';

import { Skia as Foo } from 'react-native-skia';
import { generateHash, log } from './util';
type CalendarShotProps = {};

var Skia;
export default function CalendarShot({}: CalendarShotProps) {
  const [eventHash, setEventHash] = useState<number>();
  const ref = useRef<ViewShotRef>(undefined);
  const { days } = useContext(CalendarStoreContext);

  const { width, height } = useWindowDimensions();
  const takeSnapshot = useCallback(async () => {
    try {
      if (!Skia) {
        Skia = Foo;
      }
      const surface = makeOffscreenSurface(width, height);
      const image = await drawOffscreen(surface, <DayCalendar />);

      console.log(await image.encodeToBase64());

      debugger;
      /*
      const lockScreen = '/sdcard/MyStyle/test-capture-1.png';
      await RNFS.copyFile(fileURI.pathname, lockScreen);

      // @ts-ignore
      const r1 = await NativeLockScreenBridge.setLockScreen(lockScreen); */
    } catch (err) {
      console.log(err);
    }
  }, [width, height, eventHash]);

  useEffect(() => {
    let hashString = '';
    days?.forEach(day => {
      day.forEach(e => {
        const toHash = [e.summary, e.end.date, e.startTimestamp];
        hashString += toHash.map(c => (c ?? '').toString()).join(':');
      });
    });

    if (hashString != '') {
      const hash = generateHash(hashString);
      log('event hash changed, taking snapshot...');
      takeSnapshot();
      setEventHash(hash);
    }
  }, [days, eventHash]);

  const eventHashCallback = useCallback(
    (hash: number) => {
      if (hash != eventHash) {
        log('event hash changed, taking snapshot...');
        takeSnapshot();
        setEventHash(hash);
      }
    },
    [eventHash, takeSnapshot],
  );

  return <></>;
}
