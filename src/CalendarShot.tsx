import ViewShot, { ViewShotRef } from 'react-native-view-shot';
import {Calendar} from './Calendar';
import {DayCalendar} from './DayCalendar';
import { useCallback, useEffect, useRef } from 'react';
import RNFS from 'react-native-fs';
import { log } from './util';
import { StyleSheet } from 'react-native';

type CalendarShotProps = {
};

export default function CalendarShot({}: CalendarShotProps) {
  const ref = useRef<ViewShotRef>(undefined);

  useEffect(() => {
    const timer = setInterval(async () => {

    })

    takeSnapshot();

  })
  setTimeout(() => {
  }, 5000);


  const takeSnapshot = useCallback(() => {
    log('in takeSnapshot.  ref', ref);
    log('ref.current', ref.current);

    ref.current
      ?.capture()
      .then(async uri => {
        const fileURI = new URL(uri);

        const LockScreenBridge = await import('../specs/NativeLockScreenBridge')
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


  return (
    <ViewShot ref={ref} style={styles.viewShotContainer}>
      <DayCalendar />
    </ViewShot>
  );
}

const styles = StyleSheet.create({
  viewShotContainer: {
    position: 'absolute',
    height: '100%',
    width: '100%',
    top: '100%',
    padding: 40,
    backgroundColor: '#ffffff',
  },
});