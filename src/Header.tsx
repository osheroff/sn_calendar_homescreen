import {useContext, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {TokenContext, useTokenState} from './google';
import {AppState} from '../AppState';
import AppSettings from './AppSettings';

type HeaderProps = {
  handleClose: () => void;
  takeSnapshot: () => void;
  setAppState: (state: AppState) => void;
};

export function Header({handleClose, takeSnapshot, setAppState}: HeaderProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const tokenState = useContext(TokenContext);

  return (
    <>
      <View style={styles.header}>
        <Pressable style={styles.closeButton} onPress={handleClose}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <Text style={styles.headerText}>SuperCal</Text>
        <Pressable
          style={styles.settingsButton}
          onPress={() => setSettingsOpen(true)}>
          {tokenState.refreshToken && <Text style={styles.closeText}>☰</Text>}
        </Pressable>
      </View>
      {settingsOpen && (
        <AppSettings
          takeSnapshot={takeSnapshot}
          setAppState={setAppState}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000000',
    minHeight: 60,
    padding: 5,
  },
  headerText: {
    fontSize: 35,
    textAlign: 'center',
    flexGrow: 1,
    color: '#ffffff',
  },
  closeButton: {
    marginLeft: 10,
    padding: 5,
    width: 40,
  },
  settingsButton: {
    marginRight: 10,
    padding: 5,
    width: 40,
  },
  closeText: {
    fontSize: 40,
    color: '#ffffff',
  },
});

export default Header;
