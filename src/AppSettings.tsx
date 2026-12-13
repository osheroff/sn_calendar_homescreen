import { useContext } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppState } from '../AppState';
import { TokenContext } from './google';
import GlobalStyles from './styles';

type AppSettingsProps = {
  onClose: () => void;
  setAppState: (state: AppState) => void;
  takeSnapshot: () => void;
};
type MenuItemProps = {
  onPress: () => void;
  title: string;
  isLast?: boolean;
};

function MenuItem({ onPress, title, isLast }: MenuItemProps) {
  const lastStyle = isLast ? { borderBottomWidth: 0 } : [];
  return (
    <Pressable onPress={onPress}>
      <View style={[GlobalStyles.listItem, styles.menuItem, lastStyle]}>
        <Text style={styles.menuItemText}>{title}</Text>
        <Text style={{ fontSize: 30 }}>→</Text>
      </View>
    </Pressable>
  );
}

export default function AppSettings({
  onClose,
  setAppState,
  takeSnapshot,
}: AppSettingsProps): React.JSX.Element {
  const { logout } = useContext(TokenContext);

  function doLogOut() {
    logout();
    setAppState(AppState.NeedsLogin);
    onClose();
  }

  function chooseCalendars() {
    setAppState(AppState.ChooseCalendars);
    onClose();
  }

  return (
    <>
      <View style={styles.container}>
        <MenuItem title="Choose Calendars" onPress={chooseCalendars} />
        <MenuItem title="Snapshot" onPress={takeSnapshot} />
        <MenuItem title="Log Out" onPress={doLogOut} isLast={true} />
      </View>
      <Pressable onPress={onClose} style={styles.overlay} />
    </>
  );
}

const styles = StyleSheet.create({
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  menuItemText: {
    fontSize: 30,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 4,
  },
  container: {
    position: 'absolute',
    top: 70,
    width: 500,
    right: 0,
    borderColor: '#000',
    borderWidth: 1,
    borderTopWidth: 0,
    zIndex: 5,
    backgroundColor: '#eee',
    borderRadius: 5,
  },
});
