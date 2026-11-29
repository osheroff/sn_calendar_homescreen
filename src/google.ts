import { useEffect, useState } from 'react';
import {authorize, refresh} from 'react-native-app-auth';
import * as Keychain from 'react-native-keychain';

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

const [refreshToken, setRefreshToken] = useState<string | undefined>()

export const useRefreshToken = () => refreshToken;

const keychainOptions = {service: 'com.sn_calendar_homescreen'};

useEffect(() => {
  async function fetchFromKeychain() {
    if (refreshToken) return refreshToken;

    const credentials = await Keychain.getGenericPassword(keychainOptions);

    if (credentials) {
      setRefreshToken(credentials.password)
    }
  }
  fetchFromKeychain()
}, [])

useEffect(() => {
  if ( refreshToken ) {
    Keychain.setGenericPassword('session', refreshToken, keychainOptions);
  }
}, [refreshToken])

export async function googleLogin() {
  if ( refreshToken ) {
    return
  }

  const authState = await authorize(config);
  setRefreshToken(authState.refreshToken);


  /*
  const refreshedState = await refresh(config, {
    refreshToken: authState.refreshToken,
  });
  */
}
