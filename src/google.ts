import { createContext, useCallback, useRef, useState } from 'react';
import * as Keychain from 'react-native-keychain';
import { log } from './util';

const keychainOptions = { service: 'com.sn_calendar_homescreen' };

export type TokenProps = {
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
  loggedIn: boolean;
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

export type FetchFunction = (
  input: string | URL | Request,
  init: RequestInit,
) => Promise<Response>;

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
    return { isError: false, ...json } as ErrorResponse;
  } else {
    return { isError: true, ...json } as DeviceCodeResponse;
  }
}

export function useTokenState(): TokenProps {
  const refreshToken = useRef<string | undefined>(undefined);
  const accessToken = useRef<string | undefined>(undefined);
  const tokenExchange = useRef<
    Promise<TokenResponse | ErrorResponse> | undefined
  >(undefined);
  const [loggedIn, setLoggedIn] = useState(false);

  async function exchangeRefreshToken() {
    if (tokenExchange.current === undefined) {
      tokenExchange.current = fetchToken(refreshToken.current);
    }

    log(`awaiting refresh token`);
    const tokenResponse = await tokenExchange.current;
    tokenExchange.current = undefined;

    if (!tokenResponse.isError) {
      log(`received access token`);
      accessToken.current = tokenResponse.access_token;
      return tokenResponse.access_token;
    } else {
      log(`error refreshing access token`);
      refreshToken.current = undefined;
      accessToken.current = undefined;
      return undefined;
    }
  }

  const fetchWithRefresh = useCallback(
    async (
      input: string | URL | Request,
      init: RequestInit,
    ): Promise<Response> => {
      if (refreshToken.current === undefined) {
        return new Response();
      }

      if (accessToken.current === undefined) {
        await exchangeRefreshToken();
      }

      let headers = {
        ...(init.headers ?? {}),
        Authorization: `Bearer ${accessToken.current}`,
      };

      const resp = await fetch(input, { ...init, headers });
      log(`fetched ${input}`, resp.status);

      if (resp.status == 401 && refreshToken.current) {
        const token = await exchangeRefreshToken();

        if (token !== undefined) {
          headers['Authorization'] = `Bearer ${token}`;
          return fetch(input, { ...init, headers });
        }
      }
      return resp;
    },
    [],
  );

  async function initCredentials() {
    let storedToken: string | null = null;

    try {
      const credentials = await Keychain.getGenericPassword({
        ...keychainOptions,
      });
      if (credentials) {
        log('fetched refresh token out of keychain', credentials.password);
        storedToken = credentials.password;
      }
    } catch (error) {
      if (localStorage) {
        storedToken = localStorage.getItem('sn-calendar-refresh-token');
        log('fetched refresh token out of localStorage');
      }
    }

    if (storedToken) {
      refreshToken.current = storedToken;
      const accessToken = await exchangeRefreshToken();
      setLoggedIn(!!accessToken);
      return accessToken;
    }
  }

  function persistRefreshToken(token: string | undefined) {
    try {
      Keychain.setGenericPassword('session', token ?? '', {
        ...keychainOptions,
      });
    } catch (err) {
      debugger;
      console.log(err);
      localStorage.setItem('sn-calendar-refresh-token', token ?? '');
    }
  }
  function afterLogin(access: string, refresh: string, expiresIn: number) {
    accessToken.current = access;
    refreshToken.current = refresh;
    setLoggedIn(true);
    persistRefreshToken(refreshToken.current);
  }

  function logout() {
    accessToken.current = undefined;
    refreshToken.current = undefined;
    persistRefreshToken(undefined);
    setLoggedIn(false);
  }

  return {
    initCredentials,
    afterLogin,
    logout,
    fetchWithRefresh,
    loggedIn,
  };
}

export const TokenContext = createContext<TokenProps>({
  afterLogin: () => {},
  logout: () => {},
  initCredentials: async () => {},
  fetchWithRefresh: async (input: string | URL | Request, init: RequestInit) =>
    new Response(),
  loggedIn: false,
});
