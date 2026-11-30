import {useCallback, useEffect, useState} from 'react';
import {authorize, refresh} from 'react-native-app-auth';
import * as Keychain from 'react-native-keychain';
import { log } from './util';

const GOOGLE_OAUTH_APP_GUID = '234957463934-e8q3vqkcdat69fqld2n9i2v5do8len4o';

const config = {
  issuer: 'https://accounts.google.com',
  clientId: `${GOOGLE_OAUTH_APP_GUID}.apps.googleusercontent.com`,
  redirectUrl: `com.googleusercontent.apps.${GOOGLE_OAUTH_APP_GUID}:/oauth2redirect/google`,
  scopes: [
    'openid',
    'profile',
    'https://www.googleapis.com/auth/calendar.readonly',
  ],
};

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

export function useGoogleLogin() {
  const [refreshToken, setRefreshToken] = useRefreshToken();

  const doLogin = async () => {
    if (refreshToken) {
      log("refreshToken exists, exiting")
      return;
    }

    log("entering authorize...")
    try {
      const authState = await authorize(config);
      log("exit authorize", authState)
      setRefreshToken(authState.refreshToken);
    } catch(err) {
      log("error in authorize", err);
    }

  }
  return doLogin
}
