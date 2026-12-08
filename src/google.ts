import {createContext, useEffect, useMemo, useState} from 'react';
import * as Keychain from 'react-native-keychain';
import {log} from './util';

const keychainOptions = {service: 'com.sn_calendar_homescreen'};

export type TokenProps = {
  accessToken?: string;
  refreshToken?: string;
  afterLogin: (
    accessToken: string,
    refreshToken: string,
    expiresIn: number,
  ) => void;
  logout: () => void;
  initCredentials: () => Promise<string | undefined>;
  fetchWithRefresh: (
    input: string | URL | Request,
    init: RequestInit,
  ) => Promise<Response>;
};

export type TokenResponse = {
  isError: false;
  access_token: string;
  expires_in: number;
  scope: string;
  token_type: string;
  refresh_token: string;
};

export type DeviceCodeResponse = {
  isError: false;
  device_code: string;
  expires_in: number;
  interval: number;
  user_code: string;
  verification_url: string;
};

export type ErrorResponse = {
  isError: true;
  status: number;
  error: string;
};

const GOOGLE_OAUTH_APP_GUID = '234957463934-mlvh9qf06lrnad6taj1g0csuo5u3j7br';
const config = {
  issuer: 'https://accounts.google.com',
  clientId: `${GOOGLE_OAUTH_APP_GUID}.apps.googleusercontent.com`,
  clientSecret: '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',
  scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
};

export async function fetchToken(refreshToken?: string, deviceCode?: string) {
  if (!refreshToken && !deviceCode) {
    return {
      isError: true,
      status: -1,
      error: 'please specify a refreshToken or deviceCode',
    } as ErrorResponse;
  }

  const grantType = refreshToken
    ? 'refresh_token'
    : 'urn:ietf:params:oauth:grant-type:device_code';

  let body: any = {
    client_id: config.clientId,
    client_secret: config.clientSecret,
    grant_type: grantType,
  };

  if (deviceCode) {
    body.device_code = deviceCode;
  }
  if (refreshToken) {
    body.refresh_token = refreshToken;
  }

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const responseBody = await resp.json();
  if (resp.status == 200) {
    return {
      isError: false,
      ...responseBody,
    } as TokenResponse;
  } else {
    return {
      isError: true,
      status: resp.status,
      error: responseBody.error,
    } as ErrorResponse;
  }
}

export async function fetchDeviceCode() {
  const result = await fetch('https://oauth2.googleapis.com/device/code', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: config.clientId,
      scope: config.scopes.join(','),
    }),
  });

  const json = await result.json();
  if (result.status == 200) {
    return {isError: false, ...json} as ErrorResponse;
  } else {
    return {isError: true, ...json} as DeviceCodeResponse;
  }
}

export function useTokenState(): TokenProps {
  //const [refreshToken, setRefreshToken] = useState<string | undefined>(
    //'1//033xtLUAwO9HPCgYIARAAGAMSSQF-L9IrwmnRBS104eAY8Wqkp0BOZe3-0RwOYGuqKpsNss3R7HndF-IvQpu3P2wx7kV1M1qEYWykhEORify4Xl7MLLwAMqRxHKc',
  //);
  const [refreshToken, setRefreshToken] = useState<string | undefined>();
  const [accessToken, setAccessToken] = useState<string | undefined>();

  async function exchangeRefreshToken(token: string) {
    const tokenResponse = await fetchToken(token);
    if (!tokenResponse.isError) {
      setAccessToken(tokenResponse.access_token);
      return tokenResponse.access_token;
    } else {
      return undefined;
    }
  }

  const fetchWithRefresh = useMemo(() => {
    return async (
      input: string | URL | Request,
      init: RequestInit,
    ): Promise<Response> => {
      console.log(`sn-calendar-debug fetched ${input}`)
      const resp = await fetch(input, init);
      if (resp.status == 401 && refreshToken) {
        const token = await exchangeRefreshToken(refreshToken);
        if (token !== undefined) {
          const headers = {
            Authorization: `Bearer: ${token}`,
            ...(init.headers ?? {}),
          };
          return fetch(input, {headers, ...init});
        }
      }
      return resp;
    };
  }, [refreshToken]);

  async function initCredentials() {
    try {
      const credentials = await Keychain.getGenericPassword(keychainOptions);

      if (credentials) {
        setRefreshToken(credentials.password);
        exchangeRefreshToken(credentials.password);
        return credentials.password;
      }
    } catch (error) {
      log(error);
      return refreshToken;
    }
  }

  useEffect(() => {
    if (!refreshToken) {
      return;
    }

    exchangeRefreshToken(refreshToken);

    try {
      Keychain.setGenericPassword('session', refreshToken, keychainOptions);
    } catch {}

    if (!accessToken) {
      exchangeRefreshToken(refreshToken);
    }
  }, [refreshToken]);

  function afterLogin(
    accessToken: string,
    refreshToken: string,
    expiresIn: number,
  ) {
    setAccessToken(accessToken);
    setRefreshToken(refreshToken);
  }

  function logout() {
    setAccessToken(undefined);
    setRefreshToken(undefined);
  }

  return {
    accessToken,
    initCredentials,
    refreshToken,
    afterLogin,
    logout,
    fetchWithRefresh,
  };
}

export const TokenContext = createContext<TokenProps>({
  afterLogin: () => {},
  logout: () => {},
  initCredentials: async () => {},
  fetchWithRefresh: async (
    input: string | URL | Request,
    init: RequestInit,
  ) => {
    return new Response();
  },
});
