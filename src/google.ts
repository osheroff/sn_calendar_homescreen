import {useEffect, useState} from 'react';
import * as Keychain from 'react-native-keychain';
import { log } from './util';

export function useRefreshToken(): [
  string | undefined,
  React.Dispatch<React.SetStateAction<string | undefined>>,
] {
  const [refreshToken, setRefreshToken] = useState<string | undefined>();

  useEffect(() => {
    async function fetchFromKeychain() {
      if (refreshToken) return refreshToken;

      const credentials = await Keychain.getGenericPassword(keychainOptions);

      if (credentials) {
        setRefreshToken(credentials.password);
      }
    }
    fetchFromKeychain();
  }, []);

  useEffect(() => {
    if (refreshToken) {
      Keychain.setGenericPassword('session', refreshToken, keychainOptions);
    }
  }, [refreshToken]);

  return [refreshToken, setRefreshToken];
}

const keychainOptions = {service: 'com.sn_calendar_homescreen'};
