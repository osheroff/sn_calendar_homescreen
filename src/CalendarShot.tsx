import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import RNFS from 'react-native-fs';
import ViewShot, { ViewShotRef } from 'react-native-view-shot';
import { CalendarStoreContext } from './CalendarStore';
import { DayCalendar } from './DayCalendar';
import { log } from './util';

type CalendarShotProps = {};

export default function CalendarShot({}: CalendarShotProps) {
  const [eventHash, setEventHash] = useState<number>();
  const ref = useRef<ViewShotRef>(undefined);
  const { days } = useContext(CalendarStoreContext);

  const takeSnapshot = useCallback(() => {
    ref.current
      ?.capture()
      .then(async uri => {
        const fileURI = new URL(uri);

        const LockScreenBridge = await import(
          '../specs/NativeLockScreenBridge'
        );
        await RNFS.copyFile(
          fileURI.pathname,
          '/sdcard/MyStyle/test-capture-1.png',
        );

        // @ts-ignore
        const r1 = await LockScreenBridge?.setLockScreen(
          '/sdcard/MyStyle/test-capture-1.png',
        );
      })
      .catch(console.error);
  }, []);

  useEffect(takeSnapshot, [days]);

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

  return (
    <ViewShot ref={ref} style={styles.viewShotContainer}>
      <DayCalendar setEventHash={eventHashCallback} />
    </ViewShot>
  );
}

const styles = StyleSheet.create({
  viewShotContainer: {
    position: 'absolute',
    height: '100%',
    width: '100%',
    left: 400000,
    top: 40000,
    padding: 40,
    backgroundColor: '#ffffff',
  },
});
