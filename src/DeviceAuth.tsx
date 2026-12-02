import React, {useCallback, useEffect, useState} from 'react';
import {Button, StyleSheet, Text, View} from 'react-native';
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

const GOOGLE_OAUTH_APP_GUID = '234957463934-mlvh9qf06lrnad6taj1g0csuo5u3j7br';
const config = {
  issuer: 'https://accounts.google.com',
  clientId: `${GOOGLE_OAUTH_APP_GUID}.apps.googleusercontent.com`,
  clientSecret: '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',
  scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
};

// 10 minutes
const POLL_AUTH_TIMEOUT = 10 * 60 * 1000;


export default function DeviceAuth({
  refreshToken,
  setRefreshToken,
}: DeviceAuthProps): React.JSX.Element {
  const [isLoading, setIsLoading] = useState(false);
  const [firstPoll, setFirstPoll] = useState<number>();
  const [error, setError] = useState<string>();

  const [deviceResponse, setDeviceResponse] = useState<
    DeviceOAuthResponse | undefined
  >();

  const doPoll = async () => {
    if (deviceResponse === undefined) {
      return;
    }

    if (firstPoll === undefined) {
      setFirstPoll(new Date().getMilliseconds());
    } else if (new Date().getMilliseconds() - firstPoll > POLL_AUTH_TIMEOUT) {
      setError('Timed out waiting for auth');
      setDeviceResponse(undefined);
      return;
    }

    log('polling...');
    const results = await fetch('https://oauth2.googleapis.com/token', {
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

    const json = await results.json();

    if (json['error'] == 'authorization_pending') {
      setTimeout(doPoll, deviceResponse.interval * 1000);
    } else if (json['error']) {
      setError(json['error_description']);
      setFirstPoll(undefined);
      setDeviceResponse(undefined);
    } else {
      log('got refresh token!', json['refresh_token']);
      setRefreshToken(json['refresh_token']);
      setDeviceResponse(undefined);
      setFirstPoll(undefined);
    }
  };

  const pollForAuth = useEffect(() => {
    if (!deviceResponse || refreshToken || firstPoll) {
      return;
    }

    log('enter polling loop ');
    doPoll();
  }, [deviceResponse, refreshToken, firstPoll]);

  const doLogin = useCallback(async () => {
    const permissions = await getPermissions();
    if (!permissions) {
      return;
    }

    setIsLoading(true);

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
    } catch (e) {
      log(e);
    }

    setIsLoading(false);
  }, [setRefreshToken]);

  if (isLoading) {
    return (
      <View>
        <Text>Loading...</Text>
      </View>
    );
  } else if (refreshToken) {
    return (
      <View>
        <Text>{refreshToken}</Text>
      </View>
    );
  } else if (deviceResponse === undefined) {
    return (
      <View style={styles.button}>
        <Button onPress={() => doLogin()} title="Authorize Access to Google Calendar" />
      </View>
    );
  } else {
    return (
      <View style={{padding: 16, height: '33%', alignItems: 'center'}}>
        <Text style={styles.headerText}>Scan this QR code</Text>
        <QRCode value={deviceResponse.verification_url} />
        <Text style={styles.headerText}>
          And enter the code: {deviceResponse.user_code}
        </Text>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  headerText: {
    fontSize: 40,
    margin: 20
  },
  button: {
    height: 100,
    width: 500,
    flex: 1,
    alignItems: 'center'
  },
});
