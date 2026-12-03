import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Button, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {getPermissions, log} from './util';
import QRCode from 'react-qr-code';

type DeviceAuthProps = {
  refreshToken?: string;
  setRefreshToken: (token: string) => void;
};

type DeviceOAuthResponse = {
  device_code: string;
  expires_in: number;
  interval: number;
  user_code: string;
  verification_url: string;
};

type DeviceAuthBodyProps = {
  isLoading: boolean;
  refreshToken?: string;
  deviceResponse?: DeviceOAuthResponse;
  doLogin: () => void;
};

const GOOGLE_OAUTH_APP_GUID = '234957463934-mlvh9qf06lrnad6taj1g0csuo5u3j7br';
const config = {
  issuer: 'https://accounts.google.com',
  clientId: `${GOOGLE_OAUTH_APP_GUID}.apps.googleusercontent.com`,
  clientSecret: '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',
  scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
};

// 10 minutes
const POLL_AUTH_TIMEOUT = 10 * 60 * 1000;

function DeviceAuthBody({
  isLoading,
  refreshToken,
  deviceResponse,
  doLogin,
}: DeviceAuthBodyProps) {
  if (refreshToken) {
    return <Text>{refreshToken}</Text>;
  } else if (deviceResponse === undefined) {
    return (
      <TouchableOpacity onPress={doLogin} style={styles.button}>
        <Text style={styles.buttonText}>
          {isLoading ? '...' : 'Login to Google Calendar'}
        </Text>
      </TouchableOpacity>
    );
  } else {
    return (
      <>
        <Text style={styles.headerText}>Login with this QR</Text>
        <QRCode value={deviceResponse.verification_url} />
        <Text style={styles.headerText}>Code: {deviceResponse.user_code}</Text>
      </>
    );
  }
}

export default function DeviceAuth({
  refreshToken,
  setRefreshToken,
}: DeviceAuthProps): React.JSX.Element {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>();

  const [deviceResponse, setDeviceResponse] = useState<
    DeviceOAuthResponse | undefined
  >();

  const onError = (error: string) => {
    setDeviceResponse(undefined);
    console.log(error);
    setError(error);
  }

  const pollForToken = async (firstPoll: number, deviceResponse: DeviceOAuthResponse) => {
    if (deviceResponse === undefined) {
      return;
    }

    if (Date.now() - firstPoll > POLL_AUTH_TIMEOUT) {
      setError('Timed out waiting for login');
      setDeviceResponse(undefined);
      return;
    }

    const result = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        device_code: deviceResponse?.device_code,
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      }),
    });

    if (result.status != 200 && result.status != 428) {
      onError("Network or other error");
      return;
    }

    const json = await result.json();

    if (json['error'] == 'authorization_pending') {
      setTimeout(() => pollForToken(firstPoll, deviceResponse), deviceResponse.interval * 1000);
    } else if (json['error']) {
      onError(json['error_description'])
    } else {
      log('got refresh token!', json['refresh_token']);
      setRefreshToken(json['refresh_token']);
      setDeviceResponse(undefined);
    }
  };

  const doLogin = async () => {
    const permissions = await getPermissions();
    if (!permissions) {
      return;
    }

    setIsLoading(true);
    setError(undefined);
    setDeviceResponse(undefined);

    try {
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
      setDeviceResponse(json);
      pollForToken(Date.now(), json);
    } catch (e) {
      log(e);
    }

    setIsLoading(false);
  };

  return (
    <View style={{padding: 16, height: '33%', alignItems: 'center'}}>
      <DeviceAuthBody
        isLoading={isLoading}
        doLogin={doLogin}
        deviceResponse={deviceResponse}
        refreshToken={refreshToken}
      />
      <Text style={styles.errorText}>{error}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerText: {
    fontSize: 40,
    margin: 20,
  },
  button: {
    height: 100,
    width: 500,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#666',
    borderRadius: 10,
  },
  buttonText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  errorText: {
    marginTop: 30,
    fontSize: 30,
  },
});
