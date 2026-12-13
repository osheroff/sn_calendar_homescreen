import { useCallback, useContext, useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import RNFS from 'react-native-fs';
import ViewShot, { ViewShotRef } from 'react-native-view-shot';
import { CalendarStoreContext } from './CalendarStore';
import { DayCalendar } from './DayCalendar';

type CalendarShotProps = {};

export default function CalendarShot({}: CalendarShotProps) {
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
